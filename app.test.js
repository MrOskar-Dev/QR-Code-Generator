import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('standalone app has correctly sized local icons',()=>{
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest','utf8'))
  assert.equal(manifest.name,'MakeItQR')
  assert.equal(manifest.short_name,'MakeItQR')
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.start_url,'/')
  for (const icon of manifest.icons) {
    const png = readFileSync('public'+icon.src)
    assert.equal(icon.sizes,png.readUInt32BE(16)+'x'+png.readUInt32BE(20))
  }
})

test('offline navigation uses the public shell and never caches private requests',async()=>{
  const origin='https://qr-studio-test.netlify.app'
  const handlers={}
  const files=['/index.html','/assets/qr.js']
  const cache={match:path=>path==='/'?'home':files.includes(path)?path:null}
  runInNewContext(readFileSync('worker.js','utf8'),{
    self:{location:{origin},addEventListener:(name,handler)=>{handlers[name]=handler}},
    files,version:'qr-studio-test',URL,caches:{open:async()=>cache},fetch:async()=>{throw Error('offline')}
  })
  async function visit(path,mode='navigate',method='GET'){
    let result
    handlers.fetch({request:{url:new URL(path,origin).href,mode,method},respondWith:value=>{result=value}})
    return result
  }
  assert.equal(await visit('/?fbclid=example'),'home')
  assert.equal(await visit('/assets/qr.js','cors'),'/assets/qr.js')
  assert.equal(await visit('/.netlify/functions/download?id=private'),undefined)
  assert.equal(await visit('/.netlify/functions/art','cors','POST'),undefined)
  assert.equal(await visit('/.netlify/functions/credits','cors'),undefined)
  assert.equal(await visit('https://example.com/'),undefined)
})
