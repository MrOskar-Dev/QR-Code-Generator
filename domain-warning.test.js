import test from 'node:test'
import assert from 'node:assert/strict'
import {domainWarning} from './domain-warning.mjs'
import {scan} from './netlify/functions/scan.mjs'

test('selected visual substitutions and misleading labels trigger a comparison',()=>{
  for(const [host,reference] of [
    ['paypa1.example','paypal.com'],['www.PAYPA1.example','paypal.com'],
    ['p\u0430ypal.example','paypal.com'],['g00gle.example','google.com'],
    ['paypaI.example','paypal.com'],['rnicrosoft.example','microsoft.com'],
    ['verify-apple.example','apple.com'],['amazon.com.store.example','amazon.com'],
    ['make1tqr.example','makeitqr.com']
  ]) assert.equal(domainWarning(new URL('https://'+host)),reference,host)
})

test('ordinary names, regional domains, paths and parameters do not imply abuse',()=>{
  for(const value of ['www.paypal.com','apple.com','accounts.google.com','google.com.au',
    'amazon.co.uk','makeitqr.com','jabłko.example','apple-pie.example','paypal-helpdesk.example',
    'example.org/paypa1.example?next=google.com#verify-apple','menu24.example','www.例子.example']){
    assert.equal(domainWarning(new URL('https://'+value)),null,value)
  }
})

test('warnings follow edits, preserve reporting and never override suspension',async()=>{
  const code='11111111-1111-4111-8111-111111111111'
  const link='https://makeitqr.com/r/'+code
  const env={SUPABASE_URL:'https://sample.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock'}
  const serve=(target,html)=>scan(new Request(link,html?{
    method:'POST',headers:{Origin:'https://makeitqr.com'},
    body:new URLSearchParams({confirm:html.match(/name="confirm" value="([a-f0-9]+)"/)[1]})
  }:{}),env,async endpoint=>{
    assert.equal(endpoint.href,'https://sample.supabase.co/rest/v1/rpc/resolve_dynamic_qr')
    return Response.json(target)
  })
  const normal=await (await serve('https://example.org/')).text()
  assert.doesNotMatch(normal,/Continue anyway|<aside>/)
  const suspicious='https://paypa1.example/menu'
  const response=await serve(suspicious,normal)
  assert.equal(response.status,200)
  assert.equal(response.headers.get('location'),null)
  const html=await response.text()
  assert.match(html,/destination has changed/)
  assert.match(html,/<h1 dir="ltr">paypa1.example<\/h1>/)
  assert.match(html,/<aside>.*paypal\.com/)
  assert.match(html,/Continue anyway/)
  assert.equal(html.split('/report/#'+code).length,2)
  assert.doesNotMatch(html,/href="https:|<script/)
  const suspended=await serve('suspended',html)
  assert.equal(suspended.status,403)
  assert.equal(suspended.headers.get('location'),null)
  const go=await serve(suspicious,html)
  assert.equal(go.status,303)
  assert.equal(go.headers.get('location'),suspicious)
})
