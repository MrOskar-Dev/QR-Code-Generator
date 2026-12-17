import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {login,ownerEnabled} from './netlify/lib/owner.mjs'
import {serveArt} from './netlify/functions/art.mjs'

const origin = 'https://example.org'
const env = {CONTEXT:'production',OPENAI_API_KEY:'mock',QR_OWNER_PASSWORD:randomUUID()}
const request = (body,cookie='',from=origin) => new Request(origin+'/.netlify/functions/art',{
  method:body?'POST':'GET',body:JSON.stringify(body),
  headers:{origin:from,cookie,'content-type':'application/json','x-qr-owner':'1'}
})
const credentials = {password:env.QR_OWNER_PASSWORD}
const prompt = {prompt:'a rose'}

test('private mode requires production, a strong secret and a key',()=>{
  for (const change of [{CONTEXT:'deploy-preview'},{QR_OWNER_PASSWORD:'short'},{OPENAI_API_KEY:''}])
    assert.equal(ownerEnabled({...env,...change}),false)
})

test('only the authenticated owner can reach the image service',async()=>{
  let calls = 0
  const send = async()=>{ calls++; return Response.json({data:[{b64_json:'mock'}]}) }
  assert.deepEqual(await (await serveArt(request(),env,send)).json(),{ready:true,paid:false,owner:true,signedIn:false})
  assert.equal((await login(request({password:'bad'}),env)).status,401)
  assert.equal((await login(request(credentials,'','https://other.example'),env)).status,403)
  const header = (await login(request(credentials),env)).headers.get('set-cookie')
  assert.match(header,/Secure; HttpOnly; SameSite=Strict/)
  const cookie = header.split(';')[0]
  for (const req of [request(prompt),request(prompt,cookie+'x'),request(prompt,cookie,'https://other.example')])
    assert.equal((await serveArt(req,env,send)).status,401)
  assert.equal((await serveArt(request(prompt,cookie),{...env,QR_OWNER_PASSWORD:randomUUID()},send)).status,401)
  assert.equal(calls,0)
  assert.equal((await serveArt(request(prompt,cookie),env,send)).status,200)
  assert.equal(calls,1)
  assert.match((await login(request({logout:true},cookie),env)).headers.get('set-cookie'),/Max-Age=0/)
})
