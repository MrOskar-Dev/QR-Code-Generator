import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {artworkHistory} from './artwork-history.js'

test('unavailable browser storage keeps artwork in memory and omits QR content and reference',async()=>{
  globalThis.document={createElement:()=>createCanvas(1,1)}
  const warnings=[]
  const library=artworkHistory(message=>warnings.push(message))
  const tiles=await library.list()
  const image=createCanvas(64,64)
  const first=await library.save(image,{src:'one',mode:'clear',value:'private',reference:'private'})
  const second=await library.save(image,{src:'two',mode:'photo',bounds:{x:0,y:0,scale:.5}})
  assert.match(warnings[0],/only available in this tab/)
  assert.equal(tiles.size,2)
  const record=await library.load(first)
  assert.equal(record.src,'one')
  assert.ok(!('value' in record) && !('reference' in record))
  await library.remove(first)
  assert.equal(tiles.size,1)
  assert.equal((await library.load(second)).src,'two')
})
