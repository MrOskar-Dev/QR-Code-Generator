import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareExport} from './export.js'

test('SVG download keeps the original vector data without rasterisation',async()=>{
  const {blob}=await prepareExport('<svg/>','svg',4096)
  assert.equal(blob.type,'image/svg+xml')
  assert.equal(await blob.text(),'<svg/>')
})
test('PNG keeps full resolution when available and releases canvas memory',async()=>{
  const bitmap={toBlob:cb=>cb(new Blob(['PNG']))}
  const result=await prepareExport('sample','png',4096,()=>bitmap)
  assert.equal(result.width,4096)
  assert.equal(bitmap.width,0)
  assert.equal(bitmap.height,0)
})
test('PNG retries allocation failures and null encodes at smaller sizes',async()=>{
  const sizes=[]
  const {width}=await prepareExport('sample','png',4096,(_,size)=>{
    sizes.push(size)
    if(size===4096) throw Error('memory')
    return {toBlob:cb=>cb(size===2048?null:new Blob(['PNG']))}
  })
  assert.deepEqual(sizes,[4096,2048,1024])
  assert.equal(width,1024)
  await assert.rejects(prepareExport('sample','png',4096,()=>({toBlob:cb=>cb(null)})),/export failed/)
})
