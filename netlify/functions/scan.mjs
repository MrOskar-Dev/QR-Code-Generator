import {accountConfig} from './account.mjs'
import {destination} from '../../dynamic-url.js'

export const config = {path:'/r/:code'}
const headers = {'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store',
  'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}

export async function scan(request, env, send = fetch) {
  const fail = (status, message) => new Response(request.method==='HEAD'?null:message,{status,headers})
  const missing = () => fail(404,'This MakeItQR code is no longer available. Contact the person who shared it.')
  const unavailable = () => fail(503,'MakeItQR is temporarily unavailable. Please try again shortly.')
  if (!['GET','HEAD'].includes(request.method)) return fail(405,'Method not allowed.')
  const match = /^\/r\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/?$/.exec(new URL(request.url).pathname)
  if (!match) return missing()
  const {ready,url,key} = accountConfig(env)
  if (!ready) return unavailable()
  let target
  try {
    const result = await send(new URL('/rest/v1/rpc/resolve_dynamic_qr',url),{
      method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
      body:JSON.stringify({code:match[1]}),signal:AbortSignal.timeout(5000),redirect:'error'
    })
    if (!result.ok) return unavailable()
    target = await result.json()
  } catch { return unavailable() }
  if (target==='suspended') return fail(403,'This MakeItQR code is temporarily suspended. For help, email contact@makeitqr.com.')
  if (typeof target !== 'string' || !target.startsWith('https://')) return missing()
  try {
    return new Response(null,{status:302,headers:{...headers,Location:destination(target)}})
  } catch { return missing() }
}
export default request => scan(request,process.env)
