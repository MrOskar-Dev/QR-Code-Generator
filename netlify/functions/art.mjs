import {fold, frameBrief, placedQR} from '../../art-intent.js'
import {config,services,paidGeneration} from '../lib/credits.mjs'
import {ownerEnabled,ownerPost,signedIn} from '../lib/owner.mjs'


const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store' }
})
const fail = (error, status = 400) => reply({ error }, status)
const imageModel = env => env.QR_IMAGE_MODEL || 'gpt-image-2.5-flare'

// Keep the upstream status and diagnostic identifiers, never the raw error
// (it can contain the original prompt or part of a credential).
async function imageFailure(result) {
  const body = await result.json().catch(()=>null)
  const error = body?.error
  const safe = value => typeof value==='string' && /^[a-z][a-z0-9_.-]{0,70}$/i.test(value) && !/^sk-/i.test(value) ? value : ''
  const code = safe(error?.code) || safe(error?.type)
  const param = safe(error?.param)
  const id = safe(result.headers?.get('x-request-id'))
  const info = [error?.code,error?.type,error?.message].join(' ')
  const status = result.status
  let message
  if (/billing|insufficient_quota|credit balance|hard.limit/i.test(info))
    message = 'Check the API project billing, credit balance and spending limit.'
  else if (/moderation|content.policy|safety.system|safety.violat/i.test(info))
    message = 'The image safety check rejected this request. Review the description or reference image.'
  else if (/verif(y|ied|ication)/i.test(info) && /organi[sz]ation/i.test(info))
    message = 'OpenAI requires organisation verification for this request.'
  else if (status===401) message = 'OpenAI rejected the server API key.'
  else if (status===403 || status===404 || code==='model_not_found')
    message = 'Check whether this API project can generate images with the configured model.'
  else if (status===429) message = 'OpenAI request limit reached. Wait before retrying.'
  else if (status>=500) message = 'The image service returned a server error. Try again later.'
  else if (status===413) message = 'The image service rejected the upload size.'
  else if (param) message = 'OpenAI rejected the image parameter "'+param+'".'
  else message = 'OpenAI rejected the image request.'
  const details = ['OpenAI HTTP '+status,code,id].filter(Boolean).join(' · ')
  return fail(message+' ('+details+')',status===429 ? 429 : 502)
}

// Decide from the description only. The QR payload never leaves the browser.
export function frameAnchor(prompt) {
  const s = fold(prompt)
  if (/\b(?:no|without|remove|bez|usun)\s+(?:a |the )?(?:frame|border|ramk\w*|obramowani\w*)\b/.test(s)) return null
  const qr = /\bqr(?:[- ]?code)?\b|\bkod(?:em|u)?\b/.test(s)
  const holding = /\b(?:hold\w*|carr(?:y|ies)\w*|hug\w*|biting|in (?:its |his |her )?mouth|trzym\w*|niesie|zlap\w*|w pys\w*|w lap\w*|przytul\w*)\b/.test(s)
  const sign = /\b(?:placard|sign|board|card|paper|poster|banner|kartk\w*|tablic\w*|plakat\w*|szyld\w*|baner\w*)\b/.test(s)
  if (holding && (qr || sign) || sign && qr || /\b(?:mikolaj\w*|santa)\b/.test(s) && (qr || sign)) return .63
  if (/\b(?:frames?|ramk\w*|obramowani\w*|opraw[aye]\w*|opakowani\w*)\b/.test(s) ||
      qr && /\b(?:around|border|surround\w*|inside|cloud|bubble|wokol|dookola|otacz\w*|srodku|wewnatrz|chmur\w*|dym\w*|miejsce|na kod|z kodem)\b/.test(s)) return .5
  return null
}

// Local launcher only. Check authentication without generating billable artwork.
export async function checkConnection(env, send = fetch) {
  if (!env.OPENAI_API_KEY) return {ready:false, message:'No API key. Restart Start-QR-AI.cmd to connect.'}
  const model = imageModel(env)
  try {
    const response = await send('https://api.openai.com/v1/models/' + encodeURIComponent(model), {
      headers:{Authorization:'Bearer ' + env.OPENAI_API_KEY},
      redirect:'error', signal:AbortSignal.timeout(10000)
    })
    if (response.ok && (await response.json()).id === model)
      return {ready:true, message:'Connected to OpenAI. Model verified: ' + model + '.'}
    if (response.status === 401)
      return {ready:false, message:'API key rejected. Restart Start-QR-AI.cmd with a valid key.'}
    if (response.status === 403)
      return {ready:true, message:'Model access could not be verified. Check the API key permissions.'}
    if (response.status === 404)
      return {ready:false, message:'Model unavailable for this project: ' + model + '.'}
    if (response.status === 429)
      return {ready:false, message:'OpenAI request limit reached. Check your quota and reload.'}
  } catch {
    return {ready:false, message:'Cannot reach api.openai.com. Check your connection and reload.'}
  }
  return {ready:false, message:'Model check failed. Reload to retry.'}
}

export async function handleArt(request, env, send = fetch) {
  if (!env.OPENAI_API_KEY) return fail('AI is not configured on this server.',503)
  if (request.method !== 'POST') return fail('POST required.',405)
  if (request.headers.get('content-type') !== 'application/json') return fail('JSON required.',415)
  const raw = await request.text()
  if (raw.length > 2800000) return fail('Image too large.', 413)
  let input
  try { input = JSON.parse(raw) } catch { return fail('Invalid input.') }
  const { prompt, image } = input || {}
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1600)
    return fail('Enter a description up to 1,600 characters.')
  const direction = input.mode === 'shape'
    ? 'Create a square graphic of one distinctive subject isolated on pure white. Use the requested art style and colours. Preserve the silhouette of any supplied subject. Fit the entire subject inside the central 85% of the square, with clean negative space, a bold dark outline, clear large shapes and strong tonal separation readable at 60 pixels. No tiny details, cast shadows, scenery, text, QR codes, dots, barcodes or borders. '
    : 'Square, full bleed artwork for a printed design. Keep important features near the centre. No text, QR codes, barcodes or borders. '
  // An explicit selection wins over words like "frame" in the artwork prompt.
  const anchor = input.target === 'code' ? null : input.target === 'frame'
    ? frameAnchor(prompt) || (/hold|trzym|pysku|niesie/i.test(prompt) ? .63 : .5)
    : frameAnchor(input.target==='auto' ? frameBrief(prompt).scene : prompt) ||
      (input.target==='auto' && (input.place || placedQR(prompt)) ? .5 : null)
  const brief = frameBrief(prompt)
  const transparent = brief.cutout || (!!anchor && !brief.backdrop)
  const layout = anchor ? 'Create a square illustration for this brief: '+(brief.scene || 'A simple decorative frame')+
    '\nFollow the requested pose, position of the frame relative to the subject, and exact number of hands in contact with it. If held with one hand, keep the other hand free. Adjust framing and subject scale to fit the entire sign and the requested pose inside the picture. '+
    (input.target==='auto'
      ? 'At the exact intended QR location, including on clothing or in a reflection if requested, paint ONE solid opaque bright magenta (#ff00ff) square as a temporary placeholder. Use at least 15% of the canvas width. Keep all its edges horizontal and vertical. Do not paint any QR pattern, symbols, texture or text in it. Do not add a separate sign unless requested. Use this colour nowhere else. Software replaces this square with the functional QR. '
      : 'The sign or framed card itself must contain a large, fully opaque, pure white EMPTY square. Software will insert the QR later. Keep this square front-facing and axis aligned, with a contrasting rim outside it. Keep fingers and decorations on the outer rim only. No shadows, gradients, text, transparency or marks inside the white square. ')+
    (image ? 'Preserve the identity and appearance of the reference subject. Change the original pose as needed to follow the brief.' : '') : ''
  const guidance = transparent ? direction.replace('on pure white','on a transparent background') : direction
  const illustration = anchor && transparent ? layout+'\nIsolate the complete subject as a single cutout on a truly transparent alpha background. Keep the QR placeholder and interior white details opaque. No scenery, floor, drop shadow, simulated checkerboard or background fill.' : layout
  const params = {
    model: imageModel(env),
    prompt: illustration || (image ? prompt : guidance + prompt),
    size: '1024x1024', quality: 'medium', output_format: transparent ? 'png' : 'jpeg',
    ...(transparent ? {background:'transparent'} : {})
  }
  const headers = { Authorization: 'Bearer ' + env.OPENAI_API_KEY }
  let body
  if (image) {
    const png = typeof image==='string' && image.startsWith('data:image/png;')
    if (typeof image !== 'string' || !/^data:image\/(?:jpeg;base64,\/9j\/|png;base64,iVBORw0KGgo)[a-zA-Z0-9+/]+={0,2}$/.test(image))
      return fail('Invalid reference image.')
    body = new FormData()
    for (const [key, value] of Object.entries(params)) body.append(key, value)
    body.append('image', new Blob([Buffer.from(image.split(',')[1], 'base64')], {type:png?'image/png':'image/jpeg'}), png?'reference.png':'reference.jpg')
  } else {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(params)
  }
  try {
    const result = await send('https://api.openai.com/v1/images/' + (image ? 'edits' : 'generations'),
      { method: 'POST', headers, body, signal: AbortSignal.timeout(120000) })
    if (!result.ok) return await imageFailure(result)
    const base64 = (await result.json()).data?.[0]?.b64_json
    if (!base64) return fail('No image returned.', 502)
    return reply({ image: 'data:image/'+params.output_format+';base64,' + base64, ...(anchor ? {anchor,qrStyle:brief.style} : {}) })
  } catch {
    return fail('Could not reach the image service or the request timed out.', 502)
  }
}

// Test payments must never trigger a billable image call.
export function sandboxImage() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" rx="120" fill="#214dbf"/><circle cx="144" cy="138" r="62" fill="#ffc945"/><circle cx="872" cy="888" r="75" fill="#26ceba"/><rect x="192" y="192" width="640" height="640" fill="white"/><text x="512" y="115" fill="white" text-anchor="middle" font-family="sans-serif" font-size="60">MakeItQR · TEST</text></svg>'
  return reply({image:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),anchor:0.5})
}

export default request => serveArt(request,process.env)
export async function serveArt(request,env,send=fetch) {
  const info = config(env)
  if (ownerEnabled(env,request)) {
    const authenticated = signedIn(request,env)
    if (request.method === 'GET') return reply({ready:true,paid:false,owner:true,signedIn:authenticated})
    if (!ownerPost(request) || !authenticated) return fail('Sign in to generate.',401)
    return handleArt(request,env,send)
  }
  if (request.method === 'GET') return reply(info)
  if (request.method !== 'POST') return fail('POST required.',405)
  if (!info.ready) return fail(info.message,503)
  try {
    return await paidGeneration(request,services(env),info.sandbox ? sandboxImage : ()=>handleArt(request,env))
  } catch { return fail('Credit service unavailable. Check your balance before retrying.',503) }
}
