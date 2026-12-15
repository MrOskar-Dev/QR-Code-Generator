import {findPatch,findPrintedArea} from './placement.js'
import QRCode from 'qrcode'
import { drawThemedCode, signTheme } from './sign-theme.js'
import Mask from 'qrcode/lib/core/mask-pattern.js'
import Alignment from 'qrcode/lib/core/alignment-pattern.js'
import EC from 'qrcode/lib/core/error-correction-code.js'
import Utils from 'qrcode/lib/core/utils.js'

export function encodeArt(value, level='H') {
  if (new TextEncoder().encode(value).length > 320)
    throw Error('Use up to 320 bytes for art, or switch to Classic for longer content.')
  return QRCode.create([{data:value, mode:'byte'}], {errorCorrectionLevel:level})
}

// Read an aligned, single byte-mode symbol. Every module must match, even
// if a phone scanner could repair errors using the correction blocks.
export function readArt(qr, sample) {
  const { modules, version, errorCorrectionLevel, maskPattern } = qr
  const n = modules.size
  const bits = modules.data.slice()
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const tone = sample(x, y)
    if (!Number.isFinite(tone) || (modules.get(y,x) ? tone > 115 : tone < 140))
      throw Error('QR contrast check failed. Try the Bold style.')
    bits[y*n+x] = Number(tone < 128)
  }
  Mask.applyMask(maskPattern, {
    size:n, isReserved:modules.isReserved.bind(modules),
    xor(y,x,mask) { bits[y*n+x] ^= mask }
  })
  const stream = []
  let up = true
  for (let right=n-1; right>0; right-=2) {
    if (right === 6) right--
    for (let i=0; i<n; i++) {
      const y = up ? n-1-i : i
      for (const x of [right,right-1])
        if (!modules.isReserved(y,x)) stream.push(bits[y*n+x])
    }
    up = !up
  }
  const count = Utils.getSymbolTotalCodewords(version) - EC.getTotalCodewordsCount(version,errorCorrectionLevel)
  const blocks = EC.getBlocksCount(version,errorCorrectionLevel)
  const short = Math.floor(count / blocks)
  const data = []
  for (let block=0; block<blocks; block++) {
    for (let row=0; row<short; row++) data.push((row*blocks+block)*8)
    if (block >= blocks-count%blocks) data.push((count-blocks+block)*8)
  }
  let pos=0
  function take(length) {
    let value=0
    while (length--) {
      value = value*2 + stream[data[pos>>3]+pos%8]
      pos++
    }
    return value
  }
  if (take(4)!==4) throw Error('Unexpected QR format.')
  const length = take(version < 10 ? 8 : 16)
  return new TextDecoder().decode(Uint8Array.from({length}, () => take(8)))
}

// Bridge light blemishes only when surrounded by white in both directions.
// Never fill an opening connected to the outer edge of the card.
function cardMask(pixels,n) {
  const mask=new Uint8Array(n*n)
  for (let i=0;i<mask.length;i++) {
    const p=i*4
    const min=Math.min(pixels[p],pixels[p+1],pixels[p+2])
    if (pixels[p+3]>240 && min>225) mask[i]=1
    else if (min>=155 || pixels[p+3]<200) mask[i]=2
  }
  const limit=Math.round(n*.2)
  function bridge(start,step,bit) {
    let last=-1
    for (let j=0;j<n;j++) {
      const index=start+j*step
      if (!mask[index]) last=-1
      else if (mask[index]===1) {
        if (last>=0 && j-last<=limit)
          for (let k=last+1;k<j;k++) mask[start+k*step]|=bit
        last=j
      }
    }
  }
  for (let i=0;i<n;i++) {
    bridge(i*n,1,4)
    bridge(i,n,8)
  }
  return mask
}

// Search the whole image. The legacy anchor only breaks near-ties.
export function findSign(pixels,n,anchor=.5) {
  const mask=cardMask(pixels,n)
  const rows = [new Uint16Array(n+1),new Uint16Array(n+1)]
  const lightAt = (x,y) => {
    if (x<0 || y<0 || x>=n || y>=n) return true
    const cell=mask[y*n+x]
    return cell===1 || cell===14
  }
  // A large white background alone is not a card. Look for a contrasting
  // rim just beyond the candidate, allowing one side to blend into the art.
  function hasRim(x,y,side) {
    const left=x-side+1, top=y-side+1
    const gap=Math.ceil(side*.115)
    function edge(dx,dy) {
      let hits=0
      for (let i=1;i<=5;i++) {
        const d=Math.floor(i*side/6)
        const a=dx>0 ? x : dx<0 ? left : left+d
        const b=dy>0 ? y : dy<0 ? top : top+d
        for (let k=1;k<=gap;k++) {
          if (!lightAt(a+dx*k,b+dy*k)) { hits++; break }
        }
      }
      return hits>=3
    }
    return [edge(-1,0),edge(1,0),edge(0,-1),edge(0,1)].filter(Boolean).length>=3
  }
  let best = null, score = 0
  for (let y=0;y<n;y++) {
    const row = rows[y%2], prev = rows[1-y%2]
    for (let x=0;x<n;x++) {
      const light = lightAt(x,y)
      row[x+1] = light ? 1+Math.min(prev[x],prev[x+1],row[x]) : 0
      const side = row[x+1]
      if (side<n*.18) continue
      const cx = (x+1-side/2)/n, cy = (y+1-side/2)/n
      const distance = Math.hypot(cx-.5,cy-anchor)
      const rank = side/n-.025*distance
      if (rank>score && hasRim(x,y,side)) {
        best = {x:cx-.5,y:cy-.5,scale:side/n*.98}
        score = rank
      }
    }
  }
  return best
}

export function locateSign(image,anchor,auto=false) {
  const canvas = document.createElement('canvas')
  const n=auto?512:320
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image,0,0,n,n)
  const pixels=ctx.getImageData(0,0,n,n).data
  if (auto) {
    const patch=findPatch(pixels,n) || findPrintedArea(pixels,n)
    if (patch) return patch
  }
  return findSign(pixels,n,anchor)
}

// The detected square is the boundary for the whole QR, including its quiet zone.
export function fitToSign(bounds,position) {
  const scale = Math.min(bounds.scale,Math.max(0,position.scale))
  const room = (bounds.scale-scale)/2
  const limit = axis => Math.max(bounds[axis]-room,Math.min(bounds[axis]+room,position[axis]))
  return {x:limit('x'),y:limit('y'),scale}
}

export function signPixels(bounds,position,width) {
  if (!bounds) throw Error('No clear space detected. Choose a frame with a blank white card.')
  const fitted = fitToSign(bounds,position)
  // Round the usable area inward so even a fractional offset stays on the card.
  const min = axis=>Math.ceil(width*(.5+bounds[axis]-bounds.scale/2))
  const max = axis=>Math.floor(width*(.5+bounds[axis]+bounds.scale/2))
  const size = Math.min(Math.round(width*fitted.scale),max('x')-min('x'),max('y')-min('y'))
  const start = axis=>Math.max(min(axis),Math.min(max(axis)-size,Math.round((.5+fitted[axis])*width-size/2)))
  return {left:start('x'),top:start('y'),size}
}

function paintSign(value,image,style,width,pos,prompt,pad) {
  const theme = signTheme(prompt || '')
  let qr = encodeArt(value,theme || style==='bold'?'H':'M')
  if (theme && qr.version<4)
    qr = QRCode.create([{data:value,mode:'byte'}],{version:4,errorCorrectionLevel:'H'})
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  ctx.imageSmoothingQuality = 'high'
  if (style==='mono') ctx.filter = 'grayscale(1)'
  if (image) ctx.drawImage(image,0,0,width,width)
  ctx.filter = 'none'
  const n = qr.modules.size
  const size = Math.round(width*pos.scale)
  const unit = size/(n+2*pad)
  const edge = i=>Math.round((i+pad)*unit)
  const start = v=>Math.max(0,Math.min(width-size,Math.round((.5+v)*width-size/2)))
  const left = start(pos.x), top = start(pos.y)
  ctx.fillStyle = 'white'
  ctx.fillRect(left,top,size,size)
  if (theme) {
    if (unit<4) throw Error('Increase the PNG size or enlarge the QR to keep the patterned code readable.')
    drawThemedCode(ctx,qr,theme,style,left,top,unit,pad)
    return checkedPNG(canvas,qr,value,unit,pad,left,top,.16)
  }
  ctx.fillStyle = style==='colour' ? '#11182c' : '#000'
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    if (qr.modules.get(y,x)) ctx.fillRect(left+edge(x),top+edge(y),edge(x+1)-edge(x),edge(y+1)-edge(y))
  }
  return checkedPNG(canvas,qr,value,unit,pad,left,top,.23)
}

export function paintArt(value, image, style, width, settings = {}) {
  return renderCode(value,image,style,width,settings).toDataURL('image/png')
}

// Compose independent layers at export resolution. Imported codes remain local.
export function composeArt(frame,position,width,code,bounds) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  if (frame) ctx.drawImage(frame,0,0,width,width)
  if (code) {
    if (frame) {
      const area=signPixels(bounds,bounds,width)
      ctx.fillStyle='white'
      ctx.fillRect(area.left,area.top,area.size,area.size)
    }
    const {left,top,size} = frame ? signPixels(bounds,position,width) : {left:0,top:0,size:width}
    let layer = code.upload
    if (layer) {
      ctx.fillStyle = 'white'
      ctx.fillRect(left,top,size,size)
      const ratio = size/Math.max(layer.width,layer.height)
      const w = Math.round(layer.width*ratio), h = Math.round(layer.height*ratio)
      ctx.drawImage(layer,left+Math.floor((size-w)/2),top+Math.floor((size-h)/2),w,h)
    } else {
      layer = renderCode(code.value,code.image,code.style,size,code.settings,frame && !code.settings.safeMargin ? 1 : 4)
      ctx.drawImage(layer,left,top)
      layer.width=0
    }
  }
  return canvas
}

function renderCode(value,image,style,width,settings,pad=4) {
  if (settings.sign) return paintSign(value,image,style,width,settings.position,settings.prompt,pad)
  if (settings.mode === 'clear' || settings.mode === 'corner') return paintClear(value,image,style,width,settings,pad)
  if (settings.mode === 'shape') return paintShape(value, image, style, width, settings,pad)
  const qr = encodeArt(value)
  const n = qr.modules.size
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d', {willReadFrequently:true})
  const unit = width/(n+2*(pad+2))
  const edge = i => Math.round((i+pad+2)*unit)
  const crop = Math.min(image.width,image.height)
  const {x=0,y=0,scale=1} = settings.position || {}
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,width,width)
  const ratio = width*scale/crop
  ctx.drawImage(image,width*(.5+x)-image.width*ratio/2,width*(.5+y)-image.height*ratio/2,image.width*ratio,image.height*ratio)
  if (style === 'mono') {
    ctx.filter = 'grayscale(1)'
    ctx.drawImage(canvas,0,0)
    ctx.filter = 'none'
  }
  // Keep the photo outside the selected light border.
  ctx.fillStyle = 'rgba(255,255,255,.86)'
  ctx.beginPath()
  ctx.rect(edge(-pad),edge(-pad),edge(n+pad)-edge(-pad),edge(n+pad)-edge(-pad))
  ctx.rect(edge(0),edge(0),edge(n)-edge(0),edge(n)-edge(0))
  ctx.fill('evenodd')
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const reserved = qr.modules.isReserved(y,x)
    const dark = qr.modules.get(y,x)
    ctx.fillStyle = dark ? '#08091a' : '#ffffff'
    ctx.globalAlpha = reserved ? .96 : style === 'bold' ? .82 : .61
    ctx.fillRect(edge(x),edge(y),edge(x+1)-edge(x),edge(y+1)-edge(y))
  }
  ctx.globalAlpha = 1
  return checkedPNG(canvas,qr,value,unit,pad+2)
}

function checkedPNG(canvas,qr,value,unit,pad,left=0,top=0,area=0) {
  const width = canvas.width
  const pixels = canvas.getContext('2d').getImageData(0,0,width,width).data
  const decoded = readArt(qr,(x,y) => {
    const cx = Math.floor(left+(x+pad+.5)*unit)
    const cy = Math.floor(top+(y+pad+.5)*unit)
    const r = Math.floor(unit*area)
    let total = 0
    for (let j=cy-r;j<=cy+r;j++) for (let i=cx-r;i<=cx+r;i++) {
      const p = 4*(j*width+i)
      total += .299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2]
    }
    return total / ((2*r+1)**2)
  })
  if (decoded !== value) throw Error('The exported data did not match. Try a shorter message.')
  return canvas
}

// A mask changes the distribution of dark cells without changing the message.
export function matchPattern(value, version, tones, level='H') {
  let best, highest = -Infinity
  for (let maskPattern=0; maskPattern<8; maskPattern++) {
    const candidate = QRCode.create([{data:value,mode:'byte'}], {
      version, errorCorrectionLevel:level, maskPattern
    })
    const m = candidate.modules
    let score = 0
    for (let i=0; i<m.data.length; i++) {
      if (!m.reservedBit[i]) score += (m.data[i] ? 1 : -1) * (128-tones[i])
    }
    if (score > highest) { best = candidate; highest = score }
  }
  return best
}

const clamp = x => Math.max(0, Math.min(1,x))

export function photoRect(image, width, margin, position={}, fit='fill') {
  const side = width-2*margin
  const fill = fit !== 'fit'
  const base = fill ? Math.min(image.width,image.height) : Math.max(image.width,image.height)
  const ratio = side*Math.max(fill ? 1 : .45,position.scale ?? 1)/base
  const w = image.width*ratio, h = image.height*ratio
  const limit = length => Math.abs(length-side)/(2*width)
  const offset = (v,max) => Math.max(-max, Math.min(max,v || 0))
  const x = offset(position.x,limit(w)), y = offset(position.y,limit(h))
  return {x,y,w,h,left:width*(.5+x)-w/2,top:width*(.5+y)-h/2}
}

function cornerCode(canvas,ctx,qr,value,corner) {
  const width = canvas.width
  const n = qr.modules.size
  const unit = Math.max(4,Math.round(.29*width/(n+8)))
  const side = unit*(n+8)
  const inset = Math.round(width*.025)
  if (side+2*inset>width) throw Error('Increase the export size or enlarge the QR in your frame.')
  const left = corner?.includes('left') ? inset : width-side-inset
  const top = corner?.includes('top') ? inset : width-side-inset
  ctx.fillStyle = 'white'
  ctx.fillRect(left,top,side,side)
  ctx.fillStyle = 'black'
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    if (qr.modules.get(y,x)) ctx.fillRect(left+(x+4)*unit,top+(y+4)*unit,unit,unit)
  }
  return checkedPNG(canvas,qr,value,unit,4,left,top,.23)
}

// Retain the full-resolution photograph. Change only pixels that need a
// luminance correction around the centre of each data cell.
function paintClear(value,image,style,width,settings,pad) {
  const corner = settings.mode === 'corner'
  const level = corner && style !== 'bold' ? 'M' : 'H'
  const base = encodeArt(value,level)
  // A 33-cell grid leaves more room between the three large finder patterns.
  const version = corner ? base.version : Math.max(4,base.version)
  const n = 17+4*version
  const unit = width/(n+2*pad)
  const edge = i => Math.round((i+pad)*unit)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,width,width)
  const margin = corner ? 0 : edge(0)
  const rect = photoRect(image,width,margin,settings.position,settings.fit)
  settings.onCrop?.(rect)
  ctx.save()
  ctx.beginPath()
  ctx.rect(margin,margin,width-2*margin,width-2*margin)
  ctx.clip()
  if (style === 'mono') ctx.filter = 'grayscale(1)'
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image,rect.left,rect.top,rect.w,rect.h)
  ctx.restore()
  if (corner) return cornerCode(canvas,ctx,base,value,settings.corner)

  const rgba = ctx.getImageData(0,0,width,width).data
  const brightness = p => .299*rgba[p]+.587*rgba[p+1]+.114*rgba[p+2]
  const tones = new Uint8ClampedArray(n*n)
  for (let row=0; row<n; row++) for (let col=0; col<n; col++) {
    let sum = 0
    for (const dy of [.3,.5,.7]) for (const dx of [.3,.5,.7])
      sum += brightness(4*(Math.floor((row+pad+dy)*unit)*width+Math.floor((col+pad+dx)*unit)))
    tones[row*n+col] = sum/9
  }
  const qr = matchPattern(value,version,tones,level)
  // Keep the picture intact between dots. Only the finder and alignment
  // patterns need solid squares. Timing and format bits use the same dots.
  const bold = style === 'bold'
  const diameter = bold ? 1 : Math.max(.44,Math.min(.9,(settings.visibility ?? 50)/100))
  const ink = style === 'mono' ? '#161616' : photoInk(rgba)
  const alignmentCells = new Uint8Array(n*n)
  for (const [row,col] of Alignment.getPositions(version)) {
    for (let j=row-2;j<=row+2;j++) alignmentCells.fill(1,j*n+col-2,j*n+col+3)
  }
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const dark = qr.modules.get(y,x)
    const finder = (x<8 && (y<8 || y>=n-8)) || (x>=n-8 && y<8)
    const alignment = alignmentCells[y*n+x]
    ctx.fillStyle = dark ? ink : 'white'
    if (finder || alignment || bold) {
      ctx.globalAlpha = finder || alignment ? 1 : .8
      ctx.fillRect(edge(x),edge(y),edge(x+1)-edge(x),edge(y+1)-edge(y))
    } else {
      ctx.globalAlpha = dark ? 1 : .8
      ctx.beginPath()
      ctx.arc((x+pad+.5)*unit,(y+pad+.5)*unit,unit*diameter/2,0,Math.PI*2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  return checkedPNG(canvas,qr,value,unit,pad,0,0,bold ? .23 : diameter*.25)
}

// Tint the dark dots and locators using shadow colours from the picture.
function photoInk(pixels) {
  const sums = [0,0,0]
  let count = 0
  for (let p=0;p<pixels.length;p+=4*17) {
    if (.299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2]>95) continue
    for (let c=0;c<3;c++) sums[c]+=pixels[p+c]
    count++
  }
  if (!count) return '#252c34'
  const scale = Math.max(count,...sums.map(total=>total/76))
  return 'rgb('+sums.map(total=>Math.round(total/scale)).join(',')+')'
}

function paintShape(value, image, style, width, settings,pad) {
  const version = Math.max(encodeArt(value).version, Number(settings.detail) || 11)
  const n = 17 + version*4
  const sample = document.createElement('canvas')
  sample.width = sample.height = n
  const source = sample.getContext('2d')
  source.fillStyle = 'white'
  source.fillRect(0,0,n,n)
  const position = settings.position || {x:0,y:0,scale:1}
  const scale = (n-4)*position.scale/Math.max(image.width,image.height)
  const w = image.width*scale, h = image.height*scale
  source.imageSmoothingQuality = 'high'
  source.drawImage(image,(n-w)/2+position.x*(n+8),(n-h)/2+position.y*(n+8),w,h)
  const data = source.getImageData(0,0,n,n).data
  const tones = new Uint8ClampedArray(n*n)
  const shift = Number(settings.balance) || 0
  for (let i=0; i<tones.length; i++) {
    const j = i*4
    const luma = .299*data[j]+.587*data[j+1]+.114*data[j+2]
    const light = settings.invert ? 255-luma : luma
    tones[i] = (light-128)*(style==='bold'?2.6:1.35)+128-shift
  }
  const qr = matchPattern(value,version,tones)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,width,width)
  const unit = width/(n+2*pad)
  const edge = x => Math.round((pad+x)*unit)
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = y*n+x, j = i*4
    const dark = qr.modules.get(y,x)
    const left = edge(x), top = edge(y)
    const dx = edge(x+1)-left, dy = edge(y+1)-top
    if (qr.modules.isReserved(y,x)) {
      ctx.fillStyle = dark ? '#121221' : 'white'
      ctx.fillRect(left,top,dx,dy)
      continue
    }
    // Each cell is drawn from scratch. Its surrounding ink follows the
    // image, while the centre stays on the correct side of the QR threshold.
    const light = tones[i]/255
    const colour = (k) => style==='mono' ? 0 : data[j+k]-(.299*data[j]+.587*data[j+1]+.114*data[j+2])
    const rgb = (level,sat) => 'rgb('+[0,1,2].map(k=>Math.round(255*clamp(level+sat*colour(k)/255))).join(',')+')'
    ctx.fillStyle = rgb(light, Math.min(1.4,light*4,(1-light)*4))
    ctx.fillRect(left,top,dx,dy)
    const strength = dark ? 1-light : light
    const radius = unit*((style==='bold'?.40:.345)+.15*strength)
    ctx.fillStyle = dark ? rgb(.135+.12*light,.32) : rgb(.83+.17*light,.13)
    ctx.beginPath()
    ctx.arc((x+pad+.5)*unit,(y+pad+.5)*unit,radius,0,2*Math.PI)
    ctx.fill()
  }
  return checkedPNG(canvas,qr,value,unit,pad)
}
