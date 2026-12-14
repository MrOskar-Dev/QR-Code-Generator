import {services,config,reply} from '../lib/credits.mjs'

export async function checkout(request,env,api) {
  const uid = await api.identify(request)
  if (!uid) return reply({error:'Sign in to continue.'},401)
  const balance = await api.wallet(uid,'balance')
  if (request.method === 'GET') return reply({balance})
  if (request.method !== 'POST') return reply({},405)
  const site = new URL(env.QR_SITE_URL).origin
  const session = await api.stripe.checkout.sessions.create({
    mode:'payment',payment_method_types:['card'],client_reference_id:uid,
    metadata:{product:'qr_credits_20'},
    line_items:[{quantity:1,price_data:{currency:'gbp',unit_amount:199,
      product_data:{name:'QR Studio · 20 AI credits'}}}],
    success_url:site+'/?checkout=return#art',cancel_url:site+'/?checkout=cancel#art'
  })
  return reply({url:session.url})
}
export default async request => {
  const env = process.env
  if (!config(env).ready) return reply({},503)
  try { return await checkout(request,env,services(env)) }
  catch { return reply({error:'Payments unavailable. Try again later.'},503) }
}
