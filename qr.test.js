import test from 'node:test'
import assert from 'node:assert/strict'
import { payload, makeSVG, colourWarning } from './qr.js'

test('links default to HTTPS', () => {
  assert.equal(payload('link', {url:' example.com/path '}), 'https://example.com/path')
  assert.equal(payload('link', {url:'http://example.com'}), 'http://example.com/')
  for (const url of ['no space', 'javascript:alert(1)', 'file:///etc', 'ftp://example.org'])
    assert.throws(() => payload('link', {url}))
})
test('website fields reject non-web schemes and ambiguous addresses',()=>{
  for (const url of ['javascript:alert(1)','data:text/plain,abc','vbscript:test','file:///test',
    'blob:https://example.org/test','intent://example.org','ftp://example.org','mailto:a@example.org',
    '//example.org','https:///example.org','https:example.org','https://@example.org',
    'https://example.org\\path','https://ex\tample.org','https://%65xample.org','https://bad..org']){
    for (const [kind,fields] of [['link',{url}],['payment',{paymentUrl:url}],['reviews',{reviewUrl:url}],
        ['vcard',{first:'Test',contactWeb:url}],['social',{network:'LinkedIn',profile:url}]])
      assert.throws(()=>payload(kind,fields),kind+' '+url)
  }
  assert.equal(payload('link',{url:'HTTPS://Bücher.example/a?q=x%20y#p'}),'https://xn--bcher-kva.example/a?q=x%20y#p')
  assert.equal(payload('link',{url:'http://localhost:8080/'}),'http://localhost:8080/')
  assert.equal(payload('link',{url:'example.org:8443/path'}),'https://example.org:8443/path')
  assert.throws(()=>payload('payment',{paymentUrl:'https://127.0.0.1/pay'}))
})
test('blank and multilingual content', () => {
  assert.equal(payload('text', {message:'  '}), '')
  assert.equal(payload('text', {message:'Żółć\n😀'}), 'Żółć\n😀')
})
test('email encodes query separators', () => {
  assert.equal(payload('email',{address:'a@example.org',subject:'A & B',body:'1\n2'}),
    'mailto:a@example.org?subject=A%20%26%20B&body=1%0A2')
  assert.throws(() => payload('email',{address:'incomplete'}))
})
test('Wi-Fi escapes separators and omits passwords on open networks', () => {
  const fields = {ssid:'Home;5', password:'a:b,c', security:'WPA'}
  assert.equal(payload('wifi', fields), 'WIFI:T:WPA;S:Home\\;5;P:a\\:b\\,c;;')
  assert.equal(payload('wifi', {...fields,security:'nopass'}), 'WIFI:T:nopass;S:Home\\;5;;')
  assert.throws(() => payload('wifi',{...fields,password:''}))
})
test('colour warnings do not block export or change the palette', () => {
  for (const [ink,paper] of [['#eeeeee','#ffffff'],['#ffffff','#000000'],['#aaaaaa','#aaaaaa']]) {
    assert.ok(colourWarning(ink,paper))
    const svg = makeSVG('a',ink,paper,512)
    assert.ok(svg.includes(ink) && svg.includes(paper))
  }
  assert.equal(colourWarning('#000000','#ffffff'),'')
  assert.ok(colourWarning('#000000','#ffffff','#ffff00'))
})
test('oversized exports are rejected', () => {
  assert.throws(() => makeSVG('a'.repeat(3000),'#000000','#ffffff',512), /Too much/)
})
test('SVG dimensions, margin and logo', () => {
  const svg = makeSVG('hello','#000000','#ffffff',1024,'data:image/png;base64,AAAA')
  assert.match(svg,/width="1024" height="1024" viewBox="0 0 29 29"/)
  assert.match(svg,/M4 4h7/)
  assert.match(svg,/<image /)
  assert.ok(!svg.includes('hello'))
})


test('phone, SMS and WhatsApp use clean numbers and encode messages',()=>{
  assert.equal(payload('phone',{phone:'+44 (7700) 900-123'}),'tel:+447700900123')
  assert.equal(payload('sms',{sms:'1234',smsBody:'Hi & hello'}),'sms:1234?body=Hi%20%26%20hello')
  assert.equal(payload('whatsapp',{whatsapp:'0044 7700 900123',whatsappBody:'Hi?'}),'https://wa.me/447700900123?text=Hi%3F')
  assert.throws(()=>payload('whatsapp',{whatsapp:'07700900123'}))
})
test('maps, reviews and social links',()=>{
  assert.equal(payload('location',{place:'A & B'}),'https://www.google.com/maps/search/?api=1&query=A%20%26%20B')
  assert.equal(payload('social',{network:'YouTube',profile:'@studio'}),'https://www.youtube.com/@studio')
  assert.equal(payload('social',{network:'LinkedIn',profile:'https://linkedin.com/company/demo'}),'https://linkedin.com/company/demo')
  assert.equal(payload('reviews',{reviewUrl:'g.page/r/id/review'}),'https://g.page/r/id/review')
  assert.throws(()=>payload('reviews',{reviewUrl:'https://google.com.invalid/r'}))
})
test('vCard preserves the name, company and escaped separators',()=>{
  const card=payload('vcard',{first:'Anna',last:'Smith',company:'A;B, Ltd',contactPhone:'+44 7700900123',contactWeb:'example.com'})
  assert.ok(card.includes('N:Smith;Anna;;;\r\nFN:Anna Smith\r\nORG:A\\;B\\, Ltd'))
  assert.ok(card.endsWith('URL:https://example.com/\r\nEND:VCARD'))
})
test('calendar keeps local time, rejects impossible dates and reversed intervals',()=>{
  const f={eventName:'Meet, greet',start:'2027-02-03T11:30',end:'2027-02-03T12:00'}
  const calendar=payload('event',f)
  assert.equal(calendar,payload('event',f))
  assert.ok(calendar.includes('SUMMARY:Meet\\, greet\r\nDTSTART:20270203T113000\r\nDTEND:20270203T120000'))
  assert.throws(()=>payload('event',{...f,start:'2027-02-30T11:00'}))
  assert.throws(()=>payload('event',{...f,end:f.start}))
})

test('payment QR keeps the provider link intact and rejects bank details and invalid links',()=>{
  const payment = paymentUrl=>payload('payment',{paymentUrl})
  const link='https://checkout.example.org/pay/Aa91?ref=Event%2026&token=a%2Bb#details'
  assert.equal(payment(' '+link+' '),link)
  assert.equal(payment(''),'')
  for (const invalid of ['12-34-56 12345678','https://example.org','http://example.org/pay','https://user@example.org/pay','javascript:alert(1)','https://example.org/pay now'])
    assert.throws(()=>payment(invalid),/payment link/)
})
