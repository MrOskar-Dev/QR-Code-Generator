import {services,reply,config} from '../lib/credits.mjs'

export async function webhook(request,env,api) {
  if (request.method !== 'POST') return reply({},405)
  let event
  try {
    event = api.stripe.webhooks.constructEvent(await request.text(),request.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET)
  } catch { return reply({},400) }
  if (event.livemode !== !config(env).sandbox) return reply({},400)
  if (event.type !== 'checkout.session.completed') return reply({})
  const s = event.data.object
  if (s.metadata?.product !== 'qr_credits_20' || s.payment_status !== 'paid' ||
      s.mode !== 'payment' || s.amount_total !== 199 || s.currency !== 'gbp' ||
      !s.id || !s.client_reference_id) return reply({})
  await api.wallet(s.client_reference_id,'purchase',s.id)
  return reply({received:true})
}
export default async request => {
  if (!config(process.env).ready) return reply({},503)
  try { return await webhook(request,process.env,services(process.env)) }
  catch { return reply({},503) }
}
