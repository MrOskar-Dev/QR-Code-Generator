import test from 'node:test'
import assert from 'node:assert/strict'
import {designQR, shapes} from './designer.js'
import {readArt} from './art.js'

const defaults = {ink:'#17172b',paper:'#ffffff',accent:'#6941da',
  frame:'Corners',eyes:'Soft',shape:'Flow',mask:'auto'}

test('all eight masks change the pattern and preserve the same message', () => {
  const value = 'https://example.org/'
  const patterns = new Set()
  for (let mask=0;mask<8;mask++) {
    const {qr} = designQR(value, {...defaults,mask:String(mask)}, 512)
    assert.equal(qr.maskPattern,mask)
    patterns.add(qr.modules.data.join(''))
    assert.equal(readArt(qr,(x,y)=>qr.modules.get(y,x)?0:255),value)
  }
  assert.equal(patterns.size,8)
})

test('distinct shapes, quiet margin and logo in Designer', () => {
  const images = shapes.map(shape=>designQR('Example', {...defaults,shape},1024,'data:image/png;base64,AAAA'))
  assert.equal(new Set(images.map(image=>image.svg)).size,shapes.length)
  for (const {svg,offset} of images) {
    assert.ok(offset >= 4)
    assert.match(svg,/<image /)
  }
})

test('only the motif changes colour and Plain ignores the motif ink', () => {
  const fields = {...defaults,motif:'Heart'}
  const base = designQR('test',fields,512)
  const red = designQR('test',{...fields,accent:'#a61226'},512)
  assert.match(red.svg,/<path d="[^"]+" fill="#a61226"\/>/)
  assert.doesNotMatch(red.svg,/gradient|url\(#g\)/i)
  assert.equal(red.svg.replace('#a61226',defaults.accent),base.svg)
  assert.deepEqual(red.qr.modules.data,base.qr.modules.data)
  assert.doesNotMatch(designQR('test',{...defaults,motif:'None'},512).svg,/#6941da/)
})

test('moving and scaling a motif changes the print, preserving all QR bits', () => {
  const fields = {...defaults,motif:'Heart'}
  const base = designQR('example.com',fields,512)
  for (const position of [{x:.2,y:-.1},{scale:.65}]) {
    const changed = designQR('example.com',{...fields,position},512)
    assert.notEqual(changed.svg,base.svg)
    assert.deepEqual(changed.qr.modules.data,base.qr.modules.data)
    assert.equal(changed.side,base.side)
  }
})
test('moving a logo snaps to data cells without covering reserved QR marks', () => {
  const {svg,qr} = designQR('example.com',{...defaults,position:{x:-.33,y:-.33}},512,'data:image/png;base64,AAAA')
  const [,x,y,w] = svg.match(/<image x="([.\d]+)" y="([.\d]+)" width="(\d+)"/).map(Number)
  for(let i=0;i<=w;i++) for(let j=0;j<=w;j++)
    assert.equal(qr.modules.isReserved(y-4.5+i,x-4.5+j),0)
})

test('caption is escaped and individual marker settings preserve the data',()=>{
  const {svg,qr}=designQR('test',{...defaults,caption:'Custom',customCaption:'A & <B>',eye0:'Round',override0:'on',ink0:'#001122'},512)
  assert.match(svg,/A &amp; &lt;B&gt;/)
  assert.equal(svg.split('#001122').length,2)
  assert.deepEqual(qr.modules.data,designQR('test',defaults,512).qr.modules.data)
})
test('logo palette excludes transparent pixels and darkens pale ink',async()=>{
  const {logoColours,darkInk}=await import('./designer.js')
  const {colourWarning}=await import('./qr.js')
  assert.deepEqual(logoColours([255,255,255,255,0,0,0,0,255,128,0,255]),['#ff8000'])
  assert.equal(colourWarning(darkInk('#ffcc00'),'#ffffff'),'')
})

test('eight themes offer ten distinct illustrations each',async()=>{
  const {themes,wraps}=await import('./wraps.js')
  assert.equal(Object.keys(themes).length,8)
  for(const theme of Object.values(themes)) assert.equal(Object.keys(theme).length,10)
  assert.equal(new Set(Object.values(wraps).map(box=>box.art)).size,80)
  for(const box of Object.values(wraps)) assert.doesNotMatch(box.art,/undefined|NaN|Infinity/)
})
test('illustrated frames keep the entire original QR and caption inside the artwork',async()=>{
  const {wraps}=await import('./wraps.js')
  for(const [wrapper,box] of Object.entries(wraps)) {
    for(const caption of ['None','SCAN ME']){
      const fields = {...defaults,caption}
      const plain=designQR('example.org',fields,1024)
      const result=designQR('example.org',{...fields,wrapper},1024)
      assert.deepEqual(result.qr.modules.data,plain.qr.modules.data)
      assert.ok(result.svg.includes(plain.svg.slice(plain.svg.indexOf('>')+1,-6)))
      assert.ok(box.x>=0 && box.y>=0 && box.x+box.size<=600 && box.y+box.size<=600)
      assert.ok(Math.abs(result.symbolScale-box.size/600*plain.symbolScale)<1e-12)
    }
  }
})
