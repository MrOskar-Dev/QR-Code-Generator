import {createHmac, createHash, timingSafeEqual} from 'node:crypto'
import {config, reply} from './credits.mjs'

const cookie = '__Host-qr-owner'
const lifetime = 7 * 86400
const digest = value => createHash('sha256').update(value).digest()
const matches = (a,b) => timingSafeEqual(digest(a),digest(b))
const sign = (env,expiry) => createHmac('sha256',env.QR_OWNER_PASSWORD)
  .update('qr-owner-v1:'+expiry).digest('base64url')

export function ownerEnabled(env,request) {
  // Netlify provides URL at runtime. Keep owner access on the primary origin only.
  if (!env.URL || (env.CONTEXT && env.CONTEXT !== 'production')) return false
  try {
    const site = new URL(env.URL)
    if (site.protocol !== 'https:' || new URL(request.url).origin !== site.origin) return false
  } catch { return false }
  return !!env.OPENAI_API_KEY?.trim() &&
    env.QR_OWNER_PASSWORD?.trim().length >= 24 && !config(env).ready
}

export function signedIn(request,env) {
  const value = request.headers.get('cookie')?.split(/;\s*/).find(item=>item.startsWith(cookie+'='))
  const parts = value?.slice(cookie.length+1).match(/^(\d{10})\.([\w-]{43})$/)
  return !!parts && Number(parts[1]) > Date.now()/1000 && matches(parts[2],sign(env,parts[1]))
}

export function ownerPost(request) {
  return request.method === 'POST' && request.headers.get('x-qr-owner') === '1' &&
    request.headers.get('origin') === new URL(request.url).origin
}

export async function login(request,env) {
  if (!ownerEnabled(env,request) || !ownerPost(request)) return reply({error:'Access denied.'},403)
  const data = await request.json().catch(()=>null)
  const logout = data?.logout === true
  if (!logout && (typeof data?.password !== 'string' || !matches(data.password,env.QR_OWNER_PASSWORD)))
    return reply({error:'Incorrect password.'},401)
  const expiry = Math.floor(Date.now()/1000)+lifetime
  const value = logout ? '' : expiry+'.'+sign(env,expiry)
  const response = reply({signedIn:!logout})
  response.headers.set('Set-Cookie',cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(logout?0:lifetime))
  return response
}
