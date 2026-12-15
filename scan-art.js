import jsQR from 'jsqr'

// Scan the complete composition, without giving the decoder the QR coordinates.
// White paper is the reference surface for transparent frames.
export function readComposite(canvas,size=896,blur=false) {
  const sample=document.createElement('canvas')
  const ctx=sample.getContext('2d',{willReadFrequently:true})
  try {
    sample.width=sample.height=size
    ctx.fillStyle='white'
    ctx.fillRect(0,0,size,size)
    ctx.imageSmoothingQuality='high'
    const scale=size/Math.max(canvas.width,canvas.height)
    const w=canvas.width*scale, h=canvas.height*scale
    ctx.drawImage(canvas,(size-w)/2,(size-h)/2,w,h)
    const pixels=ctx.getImageData(0,0,size,size).data
    if (blur) {
      // Cross-shaped blur works on browsers without canvas filter support.
      const src=pixels.slice(), stride=size*4
      for (let i=stride+4;i<src.length-stride-4;i+=4) {
        if (i%stride===0 || i%stride===stride-4) continue
        for (let j=i;j<i+3;j++)
          pixels[j]=(4*src[j]+src[j-4]+src[j+4]+src[j-stride]+src[j+stride])/8
      }
    }
    return jsQR(pixels,size,size,{inversionAttempts:'dontInvert'})?.data
  } catch {
    // Unsupported or damaged input must not prevent a manual check.
    return undefined
  } finally {
    sample.width=0
  }
}

export function scanArt(canvas,expected) {
  const result=readComposite(canvas)
  if (!result || result!==expected) return 0
  return readComposite(canvas,512,true)===expected ? 2 : 1
}

export function verifiedArt(render,expected,report,scan=scanArt) {
  const original=render(false)
  const score=scan(original,expected)
  if (score<2) {
    let stronger
    let retry=0
    try {
      stronger=render(true)
      retry=scan(stronger,expected)
    } catch { /* Retain the original artwork if the alternative cannot render. */ }
    if (retry>score) {
      report(retry,true,stronger)
      original.width=0
      return stronger
    }
    if (stronger) stronger.width=0
  }
  report(score,false,original)
  return original
}
