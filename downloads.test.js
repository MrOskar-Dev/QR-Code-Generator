import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {BlobsServer} from '@netlify/blobs/server'
import {getStore} from '@netlify/blobs'
import QRCode from 'qrcode'
import {handleDownload,cleanup} from './netlify/lib/downloads.mjs'
import {makeSVG} from './qr.js'

const origin = 'https://qr-studio-test.netlify.app'
const path = origin+'/.netlify/functions/download'
const upload = (body,type='image/png',site=origin)=>new Request(path,{method:'POST',body,
  headers:{origin:site,'content-type':type,'x-qr-export':'1'}})

test('Netlify store round trip, repeated GET, expiry and cleanup',async t=>{
  const directory = await mkdtemp(join(tmpdir(),'qr-blobs-'))
  const server = new BlobsServer({directory,token:'local-test'})
  const {port} = await server.start()
  t.after(async()=>{await server.stop();await rm(directory,{recursive:true,force:true})})
  const store = getStore({name:'qr-downloads',siteID:'test',token:'local-test',apiURL:'http://localhost:'+port,consistency:'strong'})
  const now = Date.now()
  const png = await QRCode.toBuffer('QR Studio')
  const svg = Buffer.from(makeSVG('QR Studio','#101828','#ffffff',4096))
  for (const [data,type,ext] of [[png,'image/png','png'],[svg,'image/svg+xml','svg']]) {
    const result = await handleDownload(upload(data,type),store,now)
    assert.equal(result.status,200)
    const {id} = await result.json()
    const get = (time,method='GET')=>handleDownload(new Request(path+'?id='+id,{method}),store,time)
    assert.equal((await get(now,'HEAD')).status,200)
    for (const instant of [now,now+299999]) {
      const file = await get(instant)
      assert.equal(file.headers.get('content-disposition'),'attachment; filename="qrcode.'+ext+'"')
      assert.deepEqual(Buffer.from(await file.arrayBuffer()),data)
    }
    assert.equal((await get(now+300000)).status,410)
    await cleanup(store,now+299999)
    assert.equal((await get(now)).status,200)
    await cleanup(store,now+300000)
    assert.equal((await get(now)).status,404)
  }
})

test('reject foreign origins, malformed files, active SVG and oversized requests before storage',async()=>{
  for (const [req,status] of [[upload('bad','image/png','https://example.com'),403],
    [upload('bad'),400],[upload('<svg xmlns="x"><script/></svg>','image/svg+xml'),400],
    [upload('bad','text/html'),415],[upload(new Uint8Array(4000001)),413]]) {
    assert.equal((await handleDownload(req,null)).status,status)
  }
})
