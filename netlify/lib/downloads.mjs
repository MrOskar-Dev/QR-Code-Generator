import {getStore} from '@netlify/blobs'
import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto'

export const downloads = () => getStore({name:'qr-downloads',consistency:'strong'})
const maxBytes = 4_000_000
const lifetime = 300_000
const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"}
const fail = status => new Response(status===410?'Link expired. Return to QR Studio and tap Download again.':'Download unavailable.',{status,headers})
const keyFor = id => id.slice(0,13)+'-'+createHash('sha256').update(id).digest('hex')

function valid(data,format) {
  if (format==='png') return data.length>44 && data.subarray(0,16).toString('hex')==='89504e470d0a1a0a0000000d49484452'
    && data.subarray(-12).toString('hex')==='0000000049454e44ae426082'
  const svg = data.toString('utf8').trim()
  return svg.startsWith('<svg ') && svg.endsWith('</svg>') &&
    !/<(?!\/?(?:svg|g|defs|path|circle|ellipse|rect|image|text|linearGradient|radialGradient|stop)(?=[\s/>]))|\son\w+\s*=|javascript:|\bhref\s*=\s*["'](?!data:image\/(?:png|jpeg|webp);base64,)|url\(\s*[^#]/i.test(svg)
}

export async function handleDownload(request,store,now=Date.now()) {
  const url = new URL(request.url)
  if (request.method==='POST') {
    if (request.headers.get('origin')!==url.origin || request.headers.get('x-qr-export')!=='1') return fail(403)
    const format = {'image/png':'png','image/svg+xml':'svg'}[request.headers.get('content-type')?.split(';')[0]]
    if (format!=='png' && format!=='svg') return fail(415)
    if (Number(request.headers.get('content-length'))>maxBytes) return fail(413)
    const data = Buffer.from(await request.arrayBuffer())
    if (data.length>maxBytes) return fail(413)
    if (!valid(data,format)) return fail(400)
    const secret = randomBytes(32)
    const id = (now+lifetime)+'-'+secret.toString('hex')+'.'+format
    // The store gets only ciphertext and a hash. The random key travels in the short-lived link.
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm',secret,iv)
    const body = Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()])
    await store.set(keyFor(id),new Blob([body]))
    return Response.json({id},{headers})
  }
  if (!['GET','HEAD'].includes(request.method)) return fail(405)
  const id = url.searchParams.get('id') || ''
  const parts = /^(\d{13})-([a-f0-9]{64})\.(png|svg)$/.exec(id)
  if (!parts || Number(parts[1])>now+lifetime) return fail(404)
  if (Number(parts[1])<=now) return fail(410)
  const stored = await store.get(keyFor(id),{type:'arrayBuffer'})
  if (!stored) return fail(404)
  const bytes = Buffer.from(stored)
  const decipher = createDecipheriv('aes-256-gcm',Buffer.from(parts[2],'hex'),bytes.subarray(0,12))
  decipher.setAuthTag(bytes.subarray(-16))
  const file = Buffer.concat([decipher.update(bytes.subarray(12,-16)),decipher.final()])
  return new Response(request.method==='HEAD'?null:file,{headers:{...headers,
    'Content-Type':parts[3]==='png'?'image/png':'application/octet-stream',
    'Content-Disposition':'attachment; filename="qrcode.'+parts[3]+'"','Content-Length':String(file.length)}})
}

export async function cleanup(store,now=Date.now()) {
  for await (const page of store.list({paginate:true})) {
    const expired = page.blobs.filter(({key})=>Number(key.slice(0,13))<=now)
    for (let i=0;i<expired.length;i+=10)
      await Promise.all(expired.slice(i,i+10).map(({key})=>store.delete(key)))
  }
}
