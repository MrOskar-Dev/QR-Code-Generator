import {accountConfig} from './account.mjs'
import {destination} from '../../dynamic-url.js'
import {createHash} from 'node:crypto'
import {domainWarning} from '../../domain-warning.mjs'

export const config = {path:'/r/:code'}
const headers = {'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store',
  'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow',
  'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}

function preview(code,url,stamp,changed,warning){
  const report=`<a href="/report/#${code}">Report suspicious QR code</a>`
  const address=url.href.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  return `<!doctype html>
<html lang="en-GB"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no">
<title>${warning?'Possible lookalike address':'Check the destination'} | MakeItQR</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:16px;background:#f4f6fb;color:#131e34;font:1rem/1.5 "Segoe UI",Arial,sans-serif}
main{width:min(100%,440px);min-width:0;background:white;border:1px solid #dce2ee;border-radius:22px;padding:clamp(20px,6vw,36px);box-shadow:0 12px 42px #23355e0c}
header{display:flex;align-items:center;gap:8px;font-size:1.2rem;font-weight:700;letter-spacing:-.04em;margin-bottom:28px}
header b,a{color:#6900be}
p{color:#506078;margin:0 0 6px}
h1{font-size:clamp(1.45rem,6vw,1.9rem);line-height:1.2;letter-spacing:-.025em;margin:0 0 10px}
h1,div{overflow-wrap:anywhere;direction:ltr}
div{font-size:.94rem;color:#506078}
summary,a,button{cursor:pointer;min-height:44px;padding:10px 0}
summary{font-size:.95rem}
form{margin:20px 0 8px}
button{font:inherit;font-weight:650;width:100%;border:0;border-radius:12px;padding:14px;background:#7300cf;color:white}
a{display:block;text-align:center;text-underline-offset:3px}
strong{display:block;padding:12px;margin-bottom:18px;border-radius:10px;background:#fff2ce;color:#653500}
aside{margin:12px 0;padding:16px;border-radius:12px;background:#fff2ce;color:#653500;overflow-wrap:anywhere}
aside b{display:block;margin-bottom:6px}
aside+a{font-weight:650}
aside~form button{background:transparent;color:inherit;border:1px solid #8794ab}
:focus-visible{outline:3px solid #9970ff;outline-offset:3px}
@media(prefers-color-scheme:dark){body{background:#101520;color:#f3f5ff}main{background:#1a2232;border-color:#37435b}header b,a{color:#dbb7ff}p,div{color:#c1cce0}}
</style></head>
<body><main>
<header><img src="/qr-192.png" width="36" height="36" alt=""><span>MakeIt<b>QR</b></span></header>
${changed?'<strong>The destination has changed. Check the new address before continuing.</strong>':''}
<p>You’re about to visit</p>
<h1 dir="ltr">${url.hostname}</h1>
${warning?`<aside><b>Check this address carefully</b>This address looks similar to <bdi>${warning}</bdi> but is on a different domain. If you’re unsure, close this page and use the official app or website.</aside>
${report}`:''}
<details${changed?' open':''}><summary>Full website address</summary><div dir="ltr">${address}</div></details>
${warning?'':'<p>MakeItQR manages this link. Continue only if this is the website you expected.</p>'}
<form method="post" action="/r/${code}">
<button type="submit" name="confirm" value="${stamp}">${warning?'Continue anyway':'Continue to website'}</button>
</form>
${warning?'':report}
</main></body></html>`
}

export async function scan(request, env, send = fetch) {
  const fail = (status, message) => new Response(request.method==='HEAD'?null:message,{status,headers})
  const missing = () => fail(404,'This MakeItQR code is no longer available. Contact the person who shared it.')
  const unavailable = () => fail(503,'MakeItQR is temporarily unavailable. Please try again shortly.')
  if (!['GET','HEAD','POST'].includes(request.method)) return fail(405,'Method not allowed.')
  const source=new URL(request.url)
  const match = /^\/r\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/?$/.exec(source.pathname)
  if (!match) return missing()
  let confirmation
  if(request.method==='POST'){
    if(request.headers.get('origin')!==source.origin) return fail(403,'Open the QR code again to check the destination.')
    if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type')||'') ||
      Number(request.headers.get('content-length'))>128) return fail(400,'Invalid confirmation.')
    try { confirmation=/^confirm=([a-f0-9]{64})$/.exec(await request.text())?.[1] } catch {}
    if(!confirmation) return fail(400,'Open the QR code again to check the destination.')
  }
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
  let current
  try { current=new URL(destination(target)) } catch { return missing() }
  // Only the fresh database value can become Location. Bind the click to the entire URL.
  const warning=domainWarning(current)
  const stamp=createHash('sha256').update(match[1]+'\n'+current.href+(warning?'\n'+warning:'')).digest('hex')
  if(confirmation===stamp) return new Response(null,{status:303,headers:{...headers,Location:current.href}})
  return new Response(request.method==='HEAD'?null:preview(match[1],current,stamp,!!confirmation,warning),{
    headers:{...headers,'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'same-origin',
      'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https:"}
  })
}
export default request => scan(request,process.env)
