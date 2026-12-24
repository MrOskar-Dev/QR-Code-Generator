import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {scan} from './netlify/functions/scan.mjs'
import {scanId,mountModeration} from './moderation.js'

test('Moderation is admin-only, reversible and bound to the reviewed revision',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  const user=n=>'00000000-0000-0000-0000-00000000000'+n
  await db.exec(`create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${user(1)}'),('${user(2)}');
    create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;`)
  const sql=name=>db.exec(readFileSync('supabase/'+name+'.sql','utf8'))
  await sql('projects')
  await sql('dynamic')
  const as=n=>db.exec(n?`reset role;set role authenticated;set app.uid='${user(n)}'`:'reset role;set role anon')
  await as(1)
  const {rows:[{id}]}=await db.query("insert into qr_projects(name,project,destination) values ('menu','{}','https://example.org/menu') returning id")
  await db.exec('reset role')
  await sql('moderation')
  const {rows:[legacy]}=await db.query("insert into qr_projects(owner_id,name,project,destination) values ($1,'legacy','{}','https://app.local/') returning id",[user(1)])
  await sql('validate-destination')
  await db.exec("insert into qr_moderation.admins values ('"+user(2)+"')")
  const value=async(q,args=[])=> (await db.query('select '+q+' as v',args)).rows[0].v
  await as(2)
  assert.equal(await value("qr_moderate($1,0,true,'Other abuse')",[legacy.id]),true)
  await assert.rejects(value("qr_moderate($1,1,false,'Issue resolved')",[legacy.id]),{code:'23514'})
  await as(0)
  assert.equal(await value('resolve_dynamic_qr($1)',[legacy.id]),'suspended')
  await as(1)
  await db.query("update qr_projects set destination='https://example.org/fixed' where id=$1",[legacy.id])
  await as(0)
  assert.equal(await value('resolve_dynamic_qr($1)',[legacy.id]),'suspended')
  await as(2)
  assert.equal(await value("qr_moderate($1,2,false,'Issue resolved')",[legacy.id]),true)
  await as(0)
  assert.equal(await value('resolve_dynamic_qr($1)',[legacy.id]),'https://example.org/fixed')
  await as(1)
  await db.query('delete from qr_projects where id=$1',[legacy.id])
  const decide=(rev,pause,reason=pause?'Phishing':'Issue resolved')=>value('qr_moderate($1,$2,$3,$4)',[id,rev,pause,reason])
  const review=()=>value('qr_review($1)',[id])
  const denied={code:'42501'}
  const link='https://makeitqr.com/r/'+id
  assert.equal(scanId(link),id)
  assert.equal(scanId('https://example.org/r/'+id),undefined)
  const check=async(status,target=null)=>{
    await as(0)
    const env={SUPABASE_URL:'https://sample.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock'}
    for(const method of ['GET','HEAD']){
      const res=await scan(new Request(link,{method}),env,async()=>Response.json(await value('resolve_dynamic_qr($1)',[id])))
      assert.equal(res.status,status)
      assert.equal(res.headers.get('location'),null)
      assert.match(res.headers.get('cache-control'),/no-store/)
      const body=await res.text()
      if(method==='HEAD') assert.equal(body,'')
      else if(target) assert.ok(body.includes(target))
      else if(status===403){assert.match(body,/suspended/);assert.doesNotMatch(body,/example.org|Phishing/)}
    }
  }
  await check(200,'https://example.org/menu')
  await assert.rejects(decide(0,true),denied)
  await as(1)
  assert.equal(await value('qr_is_admin()'),false)
  for(const target of ['http://example.org/', 'javascript:bad', 'https://app.local/',
      'https://example..org/', 'https://-test.example.org/', 'https://example.org/a\\b',
      'https://makeitqr.com/r/'+id, 'https://host.home.arpa/', 'https://@example.org/']){
    await assert.rejects(db.query("insert into qr_projects(name,project,destination) values ('bad','{}',$1)",[target]),{code:'23514'})
    await assert.rejects(db.query('update qr_projects set destination=$1 where id=$2',[target,id]),{code:'23514'})
  }
  await assert.rejects(review(),denied)
  await assert.rejects(decide(0,true),denied)
  await assert.rejects(db.exec('update qr_projects set suspended=true'),denied)
  await assert.rejects(db.exec('select * from qr_moderation.events'),denied)
  const {rows:[other]}=await db.query("insert into qr_projects(name,project) values ('static','{}') returning id")
  await as(2)
  assert.equal(await value('qr_is_admin()'),true)
  assert.equal(await value('qr_review($1)',[other.id]),null)
  assert.equal((await review()).revision,0)
  await assert.rejects(decide(0,true,'Unknown'),/Invalid decision/)
  assert.equal(await decide(0,true),true)
  assert.equal((await review()).reason,'Phishing')
  await check(403)
  await as(1)
  await assert.rejects(decide(1,false),denied)
  await assert.rejects(db.exec('update qr_projects set suspended=false'),denied)
  await db.query("update qr_projects set destination='https://example.org/new' where id=$1",[id])
  await check(403)
  await as(2)
  assert.equal(await decide(1,false),false)
  assert.equal(await decide(2,false),true)
  assert.equal(await decide(0,true),false)
  await check(200,'https://example.org/new')
  await db.exec('reset role')
  assert.equal(await value('(select count(*)::int from qr_moderation.events)'),2)
  await db.exec('delete from qr_moderation.admins')
  await as(2)
  await assert.rejects(decide(3,true),denied)
  await as(1)
  await db.query('delete from qr_projects where id=$1',[id])
  await check(404)
  await db.exec('reset role')
  assert.equal(await value('(select count(*)::int from qr_moderation.events)'),0)
})

test('admin panel requires review, clears changed input and handles stale decisions',async t=>{
  const elements={}
  const get=id=>elements[id]??={value:'',dataset:{},focus(){},showModal(){this.open=true},
    close(){this.open=false},replaceChildren(){this.value=''}}
  globalThis.document={getElementById:get}
  globalThis.Option=class {}
  t.after(()=>{delete globalThis.document;delete globalThis.Option})
  const id='11111111-1111-4111-8111-111111111111'
  let admin=false,change,refreshed=0
  const client={async rpc(fn,args){
    if(fn==='qr_is_admin')return {data:admin}
    if(fn==='qr_review')return {data:{destination:'https://example.org/',revision:5,suspended:true}}
    change=args
    return {data:false}
  }}
  const ui=mountModeration(async()=>({client,owner:'admin'}),()=>refreshed++)
  await ui.show(client,'admin')
  assert.equal(get('moderateQR').hidden,true)
  admin=true
  await ui.show(client,'admin')
  assert.equal(get('moderateQR').hidden,false)
  get('moderateQR').onclick()
  const submit=name=>get(name).onsubmit({preventDefault(){}})
  get('reviewCode').value=id
  await submit('reviewForm')
  assert.equal(get('reviewApply').textContent,'Restore code')
  get('reviewCode').oninput()
  assert.equal(get('decisionForm').hidden,true)
  await submit('reviewForm')
  get('reviewReason').value='Issue resolved'
  await submit('decisionForm')
  assert.equal(change,undefined)
  get('reviewConfirm').checked=true
  await submit('decisionForm')
  assert.deepEqual(change,{p_code:id,p_revision:5,p_suspend:false,p_reason:'Issue resolved'})
  assert.match(get('reviewStatus').textContent,/changed/)
  assert.equal(refreshed,1)
  ui.hide()
  assert.equal(get('moderateQR').hidden,true)
  assert.equal(get('reviewTarget').textContent,'')
})
