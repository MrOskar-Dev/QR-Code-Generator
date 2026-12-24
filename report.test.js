import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reportDraft,setupReport} from './public/report/report.js'
import {scanId} from './moderation.js'

const id='abcde123-1234-4567-89ab-0123456789ab'
const url='https://makeitqr.com/r/'+id
const when='Within the last hour'
test('report drafts contain a moderation ID and fixed choices only',()=>{
  for(const input of [id,url,url.toUpperCase()+'/']){
    const draft=reportDraft(input,'Phishing',when)
    const mail=new URL(draft.href)
    assert.equal(mail.protocol,'mailto:')
    assert.equal(mail.pathname,'contact@makeitqr.com')
    assert.equal(mail.searchParams.get('body'),draft.body)
    assert.equal(draft.body.split('\r\n')[1],'Code ID: '+scanId(input))
    assert.ok(!draft.body.includes('https:'))
  }
  for(const bad of ['',url+'?token=private',url+'#test',url+'\r\nBcc: extra',url.replace('.com','.com.example.org'),url.replace('https','http')]){
    assert.equal(reportDraft(bad,'Phishing',when),undefined)
  }
  assert.equal(reportDraft(url,'Other abuse\nBcc: extra',when),undefined)
  assert.equal(reportDraft(url,'Malware',when+'\nBcc: extra'),undefined)
})
test('form clears stale drafts and flags invalid links without sending',()=>{
  const fields={}
  const get=s=>fields[s]??={removeAttribute(k){delete this[k]},setAttribute(k,v){this[k]=v},focus(){}}
  setupReport({querySelector:get,location:{hash:'#'+id}})
  assert.equal(get('#code').value,id)
  const submit=()=>get('form').onsubmit({preventDefault(){}})
  get('#code').value=url
  get('#reason').value='Malware'
  get('#when').value=when
  submit()
  assert.equal(get('section').hidden,false)
  assert.match(get('.action').href,/^mailto:/)
  get('#code').value='https://example.org'
  get('form').oninput()
  assert.equal(get('.action').href,undefined)
  assert.equal(get('textarea').value,'')
  submit()
  assert.equal(get('section').hidden,true)
  assert.equal(get('#code')['aria-invalid'],'true')
})
test('public report route is discoverable without a login',()=>{
  for(const path of ['index.html','public/terms/index.html','public/privacy/index.html']){
    assert.match(readFileSync(path,'utf8'),/\/report\/".*?>Report abuse<\/a>/)
  }
  assert.match(readFileSync('public/report/index.html','utf8'),/mailto:contact@makeitqr.com/)
})
