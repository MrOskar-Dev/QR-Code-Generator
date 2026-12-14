import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'

export const reply = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export function config(env) {
  const sandbox = /^sk_test_/.test(env.STRIPE_SECRET_KEY)
  const live = /^sk_live_/.test(env.STRIPE_SECRET_KEY) && env.QR_LIVE_PAYMENTS === 'true' &&
    env.BRANCH !== 'test/ai-credits' && env.CONTEXT === 'production' && !!env.OPENAI_API_KEY
  const ready = (sandbox || live) && /^sb_publishable_/.test(env.SUPABASE_PUBLISHABLE_KEY) && ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY',
    'STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','QR_SITE_URL'].every(key=>!!env[key])
  return ready ? {ready,paid:true,sandbox,google:env.QR_GOOGLE_LOGIN==="true",url:env.SUPABASE_URL,key:env.SUPABASE_PUBLISHABLE_KEY}
    : {ready:false,paid:true,message:'AI purchases are currently unavailable.'}
}
export function services(env) {
  const db = createClient(env.SUPABASE_URL,env.SUPABASE_SECRET_KEY,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  })
  return {
    async identify(request) {
      const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
      if (!token) return null
      const {data,error} = await db.auth.getUser(token)
      return !error && data?.user?.email_confirmed_at ? data.user.id : null
    },
    async wallet(uid,action,ref=null) {
      const {data,error} = await db.rpc('qr_wallet',{uid,action,ref,sandbox:config(env).sandbox})
      if (error || !Number.isInteger(data)) throw Error('Wallet unavailable')
      return data
    },
    stripe:new Stripe(env.STRIPE_SECRET_KEY)
  }
}

export async function paidGeneration(request, api, generate) {
  const uid = await api.identify(request)
  if (!uid) return reply({error:'Sign in to generate.'},401)
  const ref = request.headers.get('x-generation-id')
  if (!/^[a-f0-9-]{36}$/i.test(ref || '')) return reply({error:'Missing generation ID.'},400)
  const remaining = await api.wallet(uid,'reserve',ref)
  if (remaining === -1) return reply({error:'Buy credits to generate.'},402)
  if (remaining < 0) return reply({error:'Generation already requested or busy. Please wait.'},429)
  let result
  try {
    result = await generate()
  } finally {
    await api.wallet(uid,result?.ok ? 'spent' : 'failed',ref)
  }
  return result
}
