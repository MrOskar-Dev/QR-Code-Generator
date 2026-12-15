import {fold} from './art-intent.js'
import { stencilFor } from './motifs.js'

// Keep styling local so edits to the QR do not require another image generation.
export function signTheme(prompt) {
  const s = fold(prompt)
  const detail = s.split(/(?:kod(?:em|u)?\s+)?qr(?:\s*code)?\s+(?:zrob|ma byc|w stylu|powinien|should|with|in the style of|itself)/).pop()
  if (/\b(?:plain|classic|standard|zwykl\w*|klasycz\w*|bez wzoru|black and white|czarno.bial\w*)\b/.test(detail.replace(/\b(?:nie(?: taki)?|not(?: a)?) (?:zwykl\w*|plain|classic|standard)\b/g,''))) return null
  const holiday = /\b(?:christmas|xmas|swiatecz\w*|bozonarodzeni\w*|choink\w*)\b/.test(detail) || /\b(?:mikolaj\w*|santa)\b/.test(s)
  const snow = /snowflake|snow flake|platk\w* snieg|sniezyn|snieg|snowy/.test(detail)
  const motifs = [
    ['Sleigh',/\b(?:sanek|sanki|sanie|sani|saniach|sleigh|sled)\b/],
    ['Tree',/choink|christmas tree|fir tree|pine tree|drzew/],
    ['Flower',/kwiat|flower|floral/], ['Butterfly',/motyl|butterfl/],
    ['Music',/nutk|muzycz|music/], ['Crown',/koron|crown/],
    ['Moon',/ksiezyc|moon/], ['Cat',/kotek|kotka|\bcat\b/]
  ]
  const motif = motifs.find(([,pattern])=>pattern.test(detail))?.[0] || (holiday?'Tree':null)
  const red = /czerwon|\bred\b/.test(detail)
  const green = /zielon|\bgreen\b/.test(detail)
  const purple = /fiolet|purple|violet/.test(detail)
  const blue = /niebiesk|blue/.test(detail)
  if (!holiday && !snow && !motif && !red && !green && !blue && !purple) return null
  return {motif,snow:snow || holiday,holiday,colour:red?'#a60b31':green?'#006047':blue?'#17478e':purple?'#6506a8':null}
}

function flake(ctx,x,y,r) {
  ctx.save()
  ctx.translate(x,y)
  ctx.lineWidth = r*.24
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i=0;i<6;i++) {
    ctx.moveTo(0,0)
    ctx.lineTo(0,-r)
    ctx.moveTo(-r*.27,-r*.83)
    ctx.lineTo(0,-r*.55)
    ctx.lineTo(r*.27,-r*.83)
    ctx.rotate(Math.PI/3)
  }
  ctx.stroke()
  ctx.restore()
}

// Work in module coordinates. Every cell keeps the correct light or dark
// centre, including the ones inside the illustration.
export function drawThemedCode(ctx,qr,theme,style,left,top,unit,pad=4) {
  const m=qr.modules, n=m.size
  const mono=style==='mono', bold=style==='bold'
  const ink=mono?'#111':theme.colour || (theme.holiday?'#004932':'#173464')
  const accent=mono?'#111':theme.holiday?'#af1134':ink
  const stencil=stencilFor(theme.motif)
  ctx.save()
  ctx.translate(left+pad*unit,top+pad*unit)
  ctx.scale(unit,unit)
  const flakes = [[.14,.39,.108],[.86,.39,.108],[.84,.65,.086],[.14,.65,.077]]
  if (!stencil) flakes.push([.5,.5,.29])
  function dot(x,y,r,colour) {
    ctx.fillStyle=colour
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const dark=m.get(y,x)
    const finder=(x<7 && (y<7 || y>=n-7)) || (y<7 && x>=n-7)
    if(m.isReserved(y,x)) {
      ctx.fillStyle=dark?(finder?accent:ink):'white'
      ctx.fillRect(x-.02,y-.02,1.04,1.04)
      continue
    }
    const u=((x+.5)/n-.5)/.305, v=((y+.5)/n-.51)/.37
    if(stencil?.(u,v)) {
      ctx.fillStyle=ink
      ctx.fillRect(x-.025,y-.025,1.05,1.05)
      if(!dark) dot(x+.5,y+.5,bold?.44:.365,'white')
      else if(theme.holiday && (x*17+y*31)%7===0) dot(x+.5,y+.5,.44,accent)
    } else if(dark) {
      const frost=theme.snow && flakes.some(([cx,cy,r])=>Math.hypot((x+.5)/n-cx,(y+.5)/n-cy)<r+.02)
      dot(x+.5,y+.5,bold?.49:.37,frost && !mono?'#104367':ink)
    }
  }
  if (theme.snow) {
    ctx.strokeStyle=mono?'#888':'#41b9ff'
    ctx.globalAlpha=.4
    for (const [x,y,r] of flakes) flake(ctx,n*x,n*y,n*r)
  }
  ctx.restore()
}
