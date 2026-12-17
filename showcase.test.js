import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {registerViolet,examples,exampleSettings} from './showcase.js'
import {themes} from './wraps.js'
import {designQR} from './designer.js'
import {readComposite} from './scan-art.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
registerViolet('data:image/webp;base64,'+readFileSync('violet.webp','base64'))
for (const item of examples) {
  test(item.name+' is selectable in Designer and scans at phone and desktop sizes',async()=>{
    assert.ok(themes[item.theme][item.name])
    const url='https://makeitqr.com/'
    const {svg}=designQR(url,exampleSettings(item),960)
    const canvas=createCanvas(960,960)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=item.tint
    ctx.fillRect(0,0,960,960)
    ctx.drawImage(await loadImage(Buffer.from(svg)),0,0)
    for (const size of [320,480,960]) assert.equal(readComposite(canvas,size),url)
  })
}
