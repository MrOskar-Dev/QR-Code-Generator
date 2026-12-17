import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appBrowser,bindExport,prepareExport} from './export.js'

test('Chrome keeps native downloads and Messenger offers a clean browser link',()=>{
  const origin = 'https://qr-studio-test.netlify.app'
  assert.equal(appBrowser('Android Chrome/155 Mobile Safari/537.36',origin),null)
  for (const ua of ['Android [FBAN/Orca-Android]', 'Android; wv)', 'Android FB_IAB/MESSENGER']) {
    assert.equal(appBrowser(ua,origin).chrome,'intent://qr-studio-test.netlify.app/#Intent;scheme=https;package=com.android.chrome;end')
  }
  assert.equal(appBrowser('iPhone Messenger',origin).chrome,'')
  assert.equal(appBrowser('Android Messenger',origin+'/?data=private').chrome,'')
})

test('only the latest QR can be downloaded and shared',async t=>{
  const elements = {}
  const getElementById = id => elements[id] ??= {
    setAttribute(k,v){this[k]=v}, removeAttribute(k){delete this[k]}
  }
  const shared = []
  const original = Object.getOwnPropertyDescriptor(globalThis,'navigator')
  globalThis.document = {getElementById}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{
    canShare:()=>true, share:({files})=>shared.push(files[0])
  }})
  t.after(()=>{
    delete globalThis.document
    if (original) Object.defineProperty(globalThis,'navigator',original)
    else delete globalThis.navigator
  })
  const link = getElementById('download')
  const update = bindExport(link,4096)
  update('first','svg','code')
  await new Promise(resolve=>setTimeout(resolve,10))
  assert.match(link.href,/^blob:/)
  update('second','svg','code')
  assert.equal(link.href,undefined)
  assert.equal(elements.fileTools.hidden,true)
  await new Promise(resolve=>setTimeout(resolve,10))
  assert.equal(await (await fetch(link.href)).text(),'second')
  await elements.sendDesign.onclick()
  assert.equal(await shared[0].text(),'second')
  update(null)
  assert.equal(link.href,undefined)
})

test('Messenger without file sharing offers a PNG preview without following a blob link',async t=>{
  const elements = {}
  const getElementById = id => elements[id] ??= {
    setAttribute(k,v){this[k]=v}, removeAttribute(k){delete this[k]}, showModal(){this.open=true}, close(){this.open=false}
  }
  const original = Object.getOwnPropertyDescriptor(globalThis,'navigator')
  globalThis.document = {getElementById}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Android Messenger'}})
  t.after(()=>{
    delete globalThis.document
    if (original) Object.defineProperty(globalThis,'navigator',original)
    else delete globalThis.navigator
  })
  const link = getElementById('download')
  const update = bindExport(link,4096)
  update(()=>({toBlob:cb=>cb(new Blob(['PNG'],{type:'image/png'}))}),'png','code')
  await new Promise(resolve=>setTimeout(resolve,450))
  let blocked = false
  link.onclick({preventDefault(){blocked=true}})
  assert.equal(blocked,true)
  assert.equal(elements.savePreview.src,link.href)
  assert.equal(elements.saveFile.hidden,true)
  assert.equal(elements.saveDialog.open,true)
  update(null)
})

test('Messenger uploads only on tap, cancels outdated work and opens the same file in Chrome',async t=>{
  const elements = {}
  const clicks = []
  const getElementById = id => elements[id] ??= {
    setAttribute(k,v){this[k]=v}, removeAttribute(k){delete this[k]},
    showModal(){this.open=true},close(){this.open=false},click(){clicks.push(this.href)}
  }
  const origin='https://qr-studio-test.netlify.app'
  const requests=[]
  const id=Date.now()+'-'+'a'.repeat(64)+'.svg'
  const env={document:{getElementById},navigator:{userAgent:'Android Messenger'},
    location:{origin,protocol:'https:'},fetch:(url,init)=>new Promise(resolve=>{
      requests.push({url,init,finish:()=>resolve(Response.json({id}))})
    })}
  for (const [key,value] of Object.entries(env)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(original) Object.defineProperty(globalThis,key,original); else delete globalThis[key]})
  }
  const link=getElementById('download')
  const update=bindExport(link,4096)
  const wait=()=>new Promise(resolve=>setTimeout(resolve,15))
  const tap=()=>link.onclick({preventDefault(){}})
  update('first','svg','code')
  await wait()
  assert.equal(requests.length,0)
  tap();tap()
  assert.equal(requests.length,1)
  update('second','svg','code')
  assert.equal(requests[0].init.signal.aborted,true)
  requests[0].finish()
  await wait()
  assert.equal(clicks.length,0)
  tap()
  assert.equal(await requests[1].init.body.text(),'second')
  requests[1].finish()
  await wait()
  assert.deepEqual(clicks,[origin+'/.netlify/functions/download?id='+id])
  assert.equal(link.href,clicks[0])
  assert.ok(!elements.saveDialog.open)
  link.onclick({preventDefault(){assert.fail('second tap should be a native download')}})
  assert.equal(requests.length,2)
  elements.otherSave.onclick()
  assert.ok(elements.saveDialog.open)
  assert.ok(elements.chromeFile.href.includes('?id='+id+'#Intent'))
  update(null)
})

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

test('slow renders cannot replace the latest AI preview or its download',async t=>{
  const elements = {}
  const getElementById = id => elements[id] ??= {
    setAttribute(k,v){this[k]=v}, removeAttribute(k){delete this[k]}
  }
  globalThis.document={getElementById}
  t.after(()=>{delete globalThis.document})
  const link=getElementById('download')
  const ready=[]
  const update=bindExport(link,4096,(design,url)=>ready.push({design,url}))
  let finish
  const old=()=>({toBlob(cb){finish=()=>cb(new Blob(['old']))}})
  const latest=()=>({toBlob(cb){cb(new Blob(['new']))}})
  update(old,'png','qr-art')
  await new Promise(resolve=>setTimeout(resolve,450))
  update(latest,'png','qr-art')
  await new Promise(resolve=>setTimeout(resolve,450))
  finish()
  await new Promise(resolve=>setTimeout(resolve,20))
  assert.deepEqual(ready,[{design:latest,url:link.href}])
  assert.equal(await (await fetch(link.href)).text(),'new')
  update(null)
})
