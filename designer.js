import QRCode from 'qrcode'
import { logoBadge, colourWarning } from './qr.js'
import { stencilFor } from './motifs.js'
import { wraps, wrapCode } from './wraps.js'

export const shapes = ['Flow','Dots','Rounded','Diamond','Hex','Square']

export function logoColours(rgba) {
  const buckets = new Map()
  for (let i=0;i<rgba.length;i+=4) {
    if (rgba[i+3]<160 || Math.min(rgba[i],rgba[i+1],rgba[i+2])>240) continue
    const key = (rgba[i]>>5)*64+(rgba[i+1]>>5)*8+(rgba[i+2]>>5)
    const bucket = buckets.get(key) || [0,0,0,0]
    for (let j=0;j<3;j++) bucket[j]+=rgba[i+j]
    bucket[3]++
    buckets.set(key,bucket)
  }
  const result = []
  for (const [r,g,b,count] of [...buckets.values()].sort((a,b)=>b[3]-a[3])) {
    const rgb = [r,g,b].map(v=>Math.round(v/count))
    if (result.every(c=>Math.hypot(...rgb.map((v,i)=>v-c[i]))>60)) result.push(rgb)
    if (result.length===5) break
  }
  return result.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''))
}

export function darkInk(hex) {
  while (colourWarning(hex,'#ffffff')) {
    hex = '#'+hex.slice(1).match(/../g).map(v=>Math.floor(parseInt(v,16)*.9).toString(16).padStart(2,'0')).join('')
  }
  return hex
}

// Coordinates relative to the centre of the data area.
function silhouette(name,x,y) {
  if (name === 'Heart') {
    const u = x*1.16, v = .18-y*1.18
    return y > -.52 - 1.3*Math.abs(x) && (u*u+v*v-1)**3 < u*u*v**3
  }
  if (name === 'Paw') {
    const u = Math.abs(x)
    return ((u-.26)/.2)**2+((y+.63)/.32)**2 < 1 ||
      ((u-.73)/.19)**2+((y+.24)/.28)**2 < 1 ||
      (x/.45)**2+((y-.35)/.46)**2 < 1 ||
      ((u-.32)/.34)**2+((y-.57)/.31)**2 < 1
  }
  if (name === 'Star') {
    const angle = Math.acos(Math.cos(5*Math.atan2(x,-y)))/5
    return Math.hypot(x,y)*(Math.cos(angle)+2.16*Math.sin(angle)) < 1.05
  }
  return false
}

function dot(x,y) {
  return `M${x+.5} ${y+.15}a.35 .35 0 1 1 0 .7a.35 .35 0 1 1 0-.7Z`
}

export function tile(shape, x, y, has) {
  const start = `M${x} ${y}`
  switch (shape) {
    case 'Dots': return start+'m.5 .03a.47 .47 0 1 1 0 .94a.47 .47 0 1 1 0-.94Z'
    case 'Diamond': return start+'m.5 0 .5 .5-.5 .5-.5-.5Z'
    case 'Hex': return start+'m.5 0 .46 .25v.5l-.46 .25-.46-.25v-.5Z'
    case 'Rounded': return start+'m.25 .04h.5q.21 0 .21 .21v.5q0 .21-.21 .21h-.5q-.21 0-.21-.21v-.5q0-.21 .21-.21Z'
    case 'Flow': {
      const up = has(x,y-1), down = has(x,y+1), left = has(x-1,y), right = has(x+1,y)
      const a = up || left ? 0 : .45, b = up || right ? 0 : .45
      const c = down || right ? 0 : .45, d = down || left ? 0 : .45
      return `M${x+a} ${y}H${x+1-b}Q${x+1} ${y} ${x+1} ${y+b}V${y+1-c}Q${x+1} ${y+1} ${x+1-c} ${y+1}H${x+d}Q${x} ${y+1} ${x} ${y+1-d}V${y+a}Q${x} ${y} ${x+a} ${y}Z`
    }
    default: return start+'h1v1h-1Z'
  }
}

export function designQR(value, fields, pixels, logo) {
  const result = drawSymbol(value,fields,pixels,logo)
  const layout = wraps[fields.wrapper]
  if (layout) result.svg = wrapCode(fields.wrapper,pixels,result.svg,result.side,fields.extras)
  result.symbolScale = (layout ? layout.size/600 : 1)*(result.qr.modules.size+2*result.offset)/result.side
  return result
}

function drawSymbol(value, fields, pixels, logo) {
  const {ink, paper, accent, gradient, shape, eyes, frame, mask} = fields
  const end = gradient === 'Solid' ? ink : accent
  const stencil = stencilFor(fields.motif)
  const pictorial = !!stencil || ['Heart','Paw','Star'].includes(fields.motif)
  const options = {errorCorrectionLevel:'H', maskPattern:mask === 'auto' ? undefined : Number(mask)}
  const segments = [{data:value, mode:'byte'}]
  let qr
  try {
    qr = QRCode.create(segments, options)
    if (pictorial && qr.version < 6) qr = QRCode.create(segments, {...options,version:6})
  } catch { throw Error('Shorten the content or switch to Classic QR.') }
  const m = qr.modules, n = m.size
  const pad = frame === 'None' ? 0 : 2
  const side = n+8+2*pad
  const {x:dx=0,y:dy=0,scale=1} = fields.position || {}
  const cx = (n-1)/2 + dx*side
  const cy = (n-1)/2 + dy*side
  const r = (n-10)/2 * scale
  const has = (x,y) => x>=0 && y>=0 && x<n && y<n && m.get(y,x)
  let path = ''
  let holes = ''
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    if ((y<7 && (x<7 || x>=n-7)) || (x<7 && y>=n-7)) continue
    const dark = has(x,y)
    if (pictorial && !m.isReserved(y,x)) {
      // Vary ink coverage around the centre, keeping the centre bit intact.
      const u = (x-cx)/r, v = (y-cy)/r
      if (stencil ? stencil(u,v) : silhouette(fields.motif,u,v)) {
        path += tile('Square',x,y)
        if (!dark) holes += dot(x,y)
      } else if (dark) path += dot(x,y)
    } else if (dark) path += tile(m.isReserved(y,x) ? 'Square' : shape,x,y,has)
  }
  const corners = [[0,0],[n-7,0],[0,n-7]].map(([x,y],i) => {
    const radius = {Square:0,Soft:.85,Round:1.4}[fields['eye'+i] || eyes]
    const fill = fields['override'+i] ? fields['ink'+i] : fields.cornerMode==='Custom' ? fields.cornerInk : 'url(#g)'
    return `<g transform="translate(${x} ${y})" fill="${fill}"><rect width="7" height="7" rx="${radius}"/><rect x="1" y="1" width="5" height="5" rx="${Math.max(0,radius-1)}" fill="${paper}"/><rect x="2" y="2" width="3" height="3" rx="${radius*.94}"/></g>`
  }).join('')
  const stops = `<stop stop-color="${ink}"/><stop offset="1" stop-color="${end}"/>`
  const paint = gradient === 'Radial'
    ? `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${n/2}" cy="${n/2}" r="${n*.67}">${stops}</radialGradient>`
    : `<linearGradient id="g" gradientUnits="userSpaceOnUse" x2="${n}" y2="${n}">${stops}</linearGradient>`
  let border = ''
  if (pad) {
    const len = side-2
    const dash = frame === 'Corners' ? `stroke-dasharray="${len*.34} ${len*.66}" stroke-dashoffset="${len*.17}"` : ''
    border = `<rect x="-5" y="-5" width="${len}" height="${len}" rx="${frame==='Soft'?3:0}" fill="none" stroke="url(#g)" stroke-width="1" ${dash}/>`
  }
  const cutouts = holes ? `<path d="${holes}" fill="${paper}"/>` : ''
  const badge = pictorial ? '' : logoBadge(m,logo,{x:dx*side,y:dy*side})
  const content = `<defs>${paint}</defs><g transform="translate(${pad+4} ${pad+4})" fill="url(#g)">${border}<path d="${path}"/>${cutouts}${corners}</g><g transform="translate(${pad} ${pad})">${badge}</g>`
  const caption = fields.caption==='Custom' ? fields.customCaption.trim() || 'SCAN ME' : fields.caption
  const wrap = (size,body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${size} ${size}"><rect width="100%" height="100%" fill="${paper}"/>${body}</svg>`
  if (!caption || caption==='None') return {svg:wrap(side,content),qr,side,offset:pad+4}
  const safe = caption.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const height = side*.16
  const total = side+height
  const font = Math.min(side*.085,side*.9/Array.from(caption).length)
  const labelled = wrap(total,`<g transform="translate(${height/2} 0)">${content}<rect y="${side}" width="${side}" height="${height*.94}" rx="${height*.25}" fill="${ink}"/><text x="${side/2}" y="${side+height*.47+font*.34}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="${font}" fill="${paper}">${safe}</text></g>`)
  return {svg:labelled,qr,side:total,offset:pad+4}
}
