import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import Stripe from 'stripe'
import art, {sandboxImage} from './netlify/functions/art.mjs'
import {checkout} from './netlify/functions/credits.mjs'
import {webhook} from './netlify/functions/stripe-webhook.mjs'
import {config,paidGeneration} from './netlify/lib/credits.mjs'

const testEnv = {SUPABASE_URL:'https://example.supabase.co',SUPABASE_SECRET_KEY:'mock',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock',
  STRIPE_SECRET_KEY:'sk_test_mock',STRIPE_WEBHOOK_SECRET:'whsec_test',QR_SITE_URL:'https://studio.test'}
test('test checkout is isolated from paid image generation',async()=>{
  assert.equal(config(testEnv).sandbox,true)
  assert.match((await sandboxImage().json()).image,/^data:image\/svg/)
  const live={...testEnv,STRIPE_SECRET_KEY:'sk_live_mock',OPENAI_API_KEY:'mock',CONTEXT:'production'}
  assert.equal(config(live).ready,false)
  assert.equal(config({...live,QR_LIVE_PAYMENTS:'true',BRANCH:'test/ai-credits'}).ready,false)
  assert.equal(config({...live,QR_LIVE_PAYMENTS:'true',BRANCH:'master'}).ready,true)
})
const uid=randomUUID()
const request=(id=randomUUID())=>new Request('https://qr.test/',{method:'POST',headers:{'x-generation-id':id}})
test('missing settings disable public AI even with a legacy shared code', async()=>{
  assert.equal(config({OPENAI_API_KEY:'abc',QR_ACCESS_CODE:'old-code-123456789'}).ready,false)
  assert.ok([401,503].includes((await art(request())).status))
})
test('checkout uses a verified user, one pack, GBP 199 pence and a trusted return URL',async()=>{
  let params
  const api={identify:()=>uid,wallet:()=>0,stripe:{checkout:{sessions:{create:p=>{params=p;return {url:'payment'}}}}}}
  const env={QR_SITE_URL:'https://studio.test'}
  await checkout(request(),env,api)
  assert.equal(params.client_reference_id,uid)
  assert.equal(params.mode,'payment')
  assert.equal(params.line_items[0].quantity,1)
  assert.equal(params.line_items[0].price_data.currency,'gbp')
  assert.equal(params.line_items[0].price_data.unit_amount,199)
  assert.equal(new URL(params.success_url).origin,env.QR_SITE_URL)
  api.identify=()=>null
  assert.equal((await checkout(request(),env,api)).status,401)
})
test('wallet, verified Stripe webhook, duplicate delivery, reservation and refund',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role;')
  await db.exec(readFileSync('supabase/credits.sql','utf8'))
  await db.query('insert into auth.users values ($1)',[uid])
  const wallet=async(owner,action,ref=null,sandbox=true)=>(await db.query('select public.qr_wallet($1,$2,$3,$4) as credits',[owner,action,ref,sandbox])).rows[0].credits
  const stripe=new Stripe('sk_test_mock')
  const api={identify:()=>uid,wallet,stripe}
  const secret='whsec_test'
  const session={id:'cs_1',metadata:{product:'qr_credits_20'},payment_status:'paid',client_reference_id:uid,amount_total:199,currency:'gbp',mode:'payment'}
  function deliver(changes={},key=secret) {
    const payload=JSON.stringify({livemode:false,type:'checkout.session.completed',data:{object:{...session,...changes}}})
    const signature=stripe.webhooks.generateTestHeaderString({payload,secret:key})
    return webhook(new Request('https://qr.test',{method:'POST',body:payload,headers:{'stripe-signature':signature}}),testEnv,api)
  }
  let calls=0
  const generate=async()=>{calls++;return Response.json({image:'ok'})}
  assert.equal((await paidGeneration(request(),api,generate)).status,402)
  assert.equal((await paidGeneration(request(),{identify:()=>null},generate)).status,401)
  assert.equal(calls,0)
  assert.equal((await deliver({},'fake')).status,400)
  await deliver({amount_total:1})
  await deliver({payment_status:'unpaid'})
  assert.equal(await wallet(uid,'balance'),0)
  await Promise.all([deliver(),deliver()])
  assert.equal(await wallet(uid,'balance'),20)
  assert.equal(await wallet(uid,'balance',null,false),0)
  const req=request()
  await paidGeneration(req,api,generate)
  assert.equal((await paidGeneration(req,api,generate)).status,429)
  await paidGeneration(request(),api,()=>Response.json({},{status:502}))
  assert.equal(await wallet(uid,'balance'),19)
  const a=await wallet(uid,'reserve','a')
  assert.equal(a,18)
  assert.equal(await wallet(uid,'reserve','b'),-2)
  await db.exec("update public.qr_credits set created_at=now()-interval '10 minutes' where state='pending'")
  assert.equal(await wallet(uid,'balance'),19)
  await deliver({id:'cs_2'})
  assert.equal(await wallet(uid,'balance'),39)
  await db.exec('set role authenticated')
  await assert.rejects(wallet(uid,'purchase','fake'),/permission denied/)
  await assert.rejects(db.exec('select * from public.qr_credits'),/permission denied/)
})
