import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeArt,readArt,photoRect } from './art.js'

test('fill covers the QR square without stretching or revealing gaps when dragged', () => {
  for (const image of [{width:1600,height:900},{width:600,height:1100},{width:800,height:800}]) {
    for (const scale of [.45,1,2.5]) for (const shift of [-2,0,2]) {
      const rect = photoRect(image,1024,124,{scale,x:shift,y:shift})
      assert.ok(rect.left<=124.001 && rect.top<=124.001)
      assert.ok(rect.left+rect.w>=899.999 && rect.top+rect.h>=899.999)
      assert.ok(Math.abs(rect.w/rect.h-image.width/image.height)<1e-6)
    }
  }
})
test('fit preserves the uncropped original in the centre', () => {
  const rect = photoRect({width:1600,height:900},1024,112,{},'fit')
  assert.deepEqual(rect,{x:0,y:0,w:800,h:450,left:112,top:287})
})
import { handleArt } from './netlify/functions/art.mjs'

test('read aligned pixels across version and block size changes', () => {
  for (const value of ['Zażółć 🐈','WIFI:T:WPA;S:Router;P:password;;', '1'.repeat(60), 'x'.repeat(128), 'A'.repeat(320)]) {
    const qr = encodeArt(value)
    assert.equal(readArt(qr,(x,y)=>qr.modules.get(y,x)?80:160), value)
    assert.throws(()=>readArt(qr,()=>127),/contrast/)
  }
  assert.throws(()=>encodeArt('a'.repeat(321)),/320/)
})

const env = { OPENAI_API_KEY:'fake' }
function post(input) {
  return new Request('http://localhost/', {
    method:'POST', headers:{'content-type':'application/json'},
    body:JSON.stringify(input)
  })
}
test('server rejects unconfigured and invalid inputs before spending', async () => {
  const reject = () => { throw Error('unexpected API call') }
  assert.equal((await handleArt(post({}),{},reject)).status,503)
  assert.equal((await handleArt(post({prompt:' ' }),env,reject)).status,400)
  assert.equal((await handleArt(post({prompt:'test',image:'http://example.org'}),env,reject)).status,400)
})
test('prompt and reference route to different endpoints without QR content', async () => {
  for (const image of ['', 'data:image/jpeg;base64,/9j/AAAA']) {
    let call
    const send = (url,options) => {
      call={url,...options}
      return Response.json({data:[{b64_json:'example'}]})
    }
    const res=await handleArt(post({prompt:'garden',image,ssid:'secret'}),env,send)
    assert.equal(res.status,200)
    assert.equal(call.url.split('/').pop(),image?'edits':'generations')
    const body=image ? Object.fromEntries(call.body) : JSON.parse(call.body)
    assert.match(body.prompt,/garden/)
    assert.ok(!JSON.stringify(body).includes('secret'))
    if (image) assert.equal(body.image.type,'image/jpeg')
    assert.equal((await res.json()).image,'data:image/jpeg;base64,example')
  }
})

test('shape mode selects the closest pattern and preserves the message', async () => {
  const {matchPattern} = await import('./art.js')
  const {default: QRCode} = await import('qrcode')
  const text = 'https://example.com/'
  for (let maskPattern=0; maskPattern<8; maskPattern++) {
    const target = QRCode.create([{data:text,mode:'byte'}],{version:11,errorCorrectionLevel:'H',maskPattern})
    const tones = target.modules.data.map(bit=>bit?0:255)
    const result = matchPattern(text,11,tones)
    assert.equal(result.maskPattern,maskPattern)
    assert.equal(readArt(result,(x,y)=>tones[y*result.modules.size+x]),text)
  }
})

test('shape generation requests an isolated graphic', async () => {
  let prompt
  await handleArt(post({prompt:'red fox',mode:'shape'}),env,async (_,options)=>{
    prompt=JSON.parse(options.body).prompt
    return Response.json({data:[{b64_json:'example'}]})
  })
  assert.match(prompt,/silhouette/)
  assert.match(prompt,/red fox/)
})

test('local API check only reads model metadata and keeps secrets server-side', async () => {
  const {checkConnection} = await import('./netlify/functions/art.mjs')
  const model = 'gpt-image-2.5-flare'
  let call
  const ok = await checkConnection(env,async (url,options)=>{
    call = {url,options}
    return Response.json({id:model})
  })
  assert.equal(call.url,'https://api.openai.com/v1/models/'+model)
  assert.equal(call.options.body,undefined)
  assert.equal(call.options.headers.Authorization,'Bearer '+env.OPENAI_API_KEY)
  assert.equal(ok.ready,true)
  assert.ok(!JSON.stringify(ok).includes(env.OPENAI_API_KEY))
  for (const status of [401,404,429,500]) {
    const result=await checkConnection(env,async()=>new Response('private error',{status}))
    assert.equal(result.ready,false)
    assert.ok(!result.message.includes('private error'))
  }
  assert.equal((await checkConnection({})).ready,false)
  assert.equal((await checkConnection(env,async()=>{throw Error()})).ready,false)
})
test('photo edits pass the exact prompt without background overrides', async () => {
  const prompt = 'Usuń tło'
  const image = 'data:image/jpeg;base64,/9j/AAAA'
  for (const mode of ['shape','photo']) {
    let sent
    const response = await handleArt(post({prompt,image,mode,withoutBackground:false}), env, async (_,options) => {
      sent = options.body.get('prompt')
      return Response.json({data:[{b64_json:'example'}]})
    })
    assert.equal(response.status,200)
    assert.equal(sent,prompt)
  }
})
test('clear photo uses a compact grid and preserves short and long byte data', () => {
  const message = 'https://example.com/'
  const qr = encodeArt(message,'M')
  assert.equal(qr.modules.size,25)
  for (const text of [message, 'a'.repeat(160), 'x'.repeat(320)]) {
    const code = encodeArt(text,'M')
    assert.equal(readArt(code,(x,y)=>code.modules.get(y,x)?95:160),text)
  }
})


test('sign prompts with and without photos reserve blank space without sharing QR content',async()=>{
  for (const [prompt,anchor] of [['Piesek trzyma w pysku kartkę z kodem QR',.63],['A cloud around the QR code',.5],['Ramka z kwiatów',.5],['A dog holding a sign',.63],['Remove background',undefined],['Fox without a frame',undefined]]) {
    for (const image of ['', 'data:image/jpeg;base64,/9j/AAAA']) {
      let instruction
      const res=await handleArt(post({prompt,image,url:'not-shared'}),env,async (_,options)=>{
        instruction=(image?Object.fromEntries(options.body):JSON.parse(options.body)).prompt
        return Response.json({data:[{b64_json:'example'}]})
      })
      assert.equal((await res.json()).anchor,anchor)
      assert.equal(instruction.includes('EMPTY square'),!!anchor)
      assert.ok(!instruction.includes('not-shared'))
      if (image && !anchor) assert.equal(instruction,prompt)
    }
  }
})

test('detect an offset blank card without guessing a size when detection fails',async()=>{
  const {findSign}=await import('./art.js')
  const pixels=new Uint8ClampedArray(100*100*4)
  assert.equal(findSign(pixels,100,.5),null)
  for(let row=35;row<85;row++) pixels.fill(255,4*(row*100+30),4*(row*100+80))
  const pos=findSign(pixels,100,.63)
  assert.ok(Math.abs(pos.x-.05)<1e-6 && Math.abs(pos.y-.10)<1e-6)
  assert.equal(pos.scale,.49)
})

test('scaling and dragging stay inside a 32% card below the centre at every export size',async()=>{
  const {fitToSign,signPixels} = await import('./art.js')
  const bounds = {x:-.023,y:.13,scale:.32}
  assert.deepEqual(fitToSign(bounds,{x:.4,y:.4,scale:.39}),bounds)
  for (const width of [512,1024,2048,4096]) {
    for (const scale of [.16,.23,.319,.32,.39,.95]) {
      for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
        const {left,top,size}=signPixels(bounds,{x,y,scale},width)
        assert.ok(left>=width*(.5+bounds.x-.16) && top>=width*(.5+bounds.y-.16))
        assert.ok(left+size<=width*(.5+bounds.x+.16) && top+size<=width*(.5+bounds.y+.16))
        assert.ok(size >= Math.min(scale,.32)*width-2)
      }
    }
  }
})

test('Santa scene keeps the card blank and styles the actual QR locally', async()=>{
  const {signTheme} = await import('./sign-theme.js')
  const prompt='zrob mikolaja ktory trzyma swiateczna kartke na ktorym bedzie nasz kod qr. kod qr zrob w swiatecznym stylu choinka i platki sniegu'
  let scene
  const response=await handleArt(post({prompt}),env,async (_,options)=>{
    scene=JSON.parse(options.body).prompt
    return Response.json({data:[{b64_json:'example'}]})
  })
  assert.equal((await response.json()).anchor,.63)
  assert.match(scene,/mikolaja/)
  assert.doesNotMatch(scene,/choinka/)
  assert.deepEqual(signTheme(prompt),{motif:'Tree',snow:true,holiday:true,colour:null})
  assert.deepEqual(signTheme('Santa holding a card. Style the QR with a Christmas tree and snowflakes.'),signTheme(prompt))
  assert.equal(signTheme('Santa holding a card with a plain QR code'),null)
  assert.equal(signTheme('Piesek trzyma tabliczkę z QR'),null)
  assert.equal(signTheme('Kod QR zrób w stylu choinki i śnieżynek').snow,true)
})

test('Santa cutouts request a real alpha channel for generation and edits',async()=>{
  const {signTheme}=await import('./sign-theme.js')
  for(const image of ['', 'data:image/jpeg;base64,/9j/AAAA']){
    const prompt='Mikołaj z kartką QR bez tła, a nie taki zwykły kod'
    const response=await handleArt(post({prompt,image}),env,async(_,options)=>{
      const params=image?Object.fromEntries(options.body):JSON.parse(options.body)
      assert.equal(params.output_format,'png')
      assert.equal(params.background,'transparent')
      return Response.json({data:[{b64_json:'sample'}]})
    })
    const result=await response.json()
    assert.equal(result.image,'data:image/png;base64,sample')
    assert.equal(result.anchor,.63)
    assert.equal(signTheme(prompt).motif,'Tree')
  }
})

test('explicit frame and QR prompts stay independent even with ambiguous language',async()=>{
  const cases=[
    ['frame','A red fox',.5],
    ['frame','A dog holding a card',.63],
    ['code','A fox surrounded by a frame of flowers',undefined]
  ]
  for (const [target,prompt,anchor] of cases) {
    let body
    const response=await handleArt(post({target,prompt,url:'private.test',otherPrompt:'private frame'}),env,async (_,options)=>{
      body=JSON.parse(options.body)
      return Response.json({data:[{b64_json:'sample'}]})
    })
    assert.equal((await response.json()).anchor,anchor)
    assert.equal(body.prompt.includes('EMPTY square'),target==='frame')
    assert.ok(body.prompt.includes(prompt))
    assert.ok(!body.prompt.includes('private'))
    assert.equal(body.output_format,target==='frame'?'png':'jpeg')
  }
})

test('image errors distinguish billing, rejection, parameter and service failures without leaking private text',async()=>{
  for(const [status,code,param,pattern] of [
    [400,'billing_hard_limit_reached',null,/billing/],
    [400,'moderation_blocked',null,/safety check/],
    [400,'invalid_value','background',/parameter "background"/],
    [403,'permission_denied',null,/API project/],
    [429,'rate_limit_exceeded',null,/request limit/],
    [503,'server_error',null,/server error/]
  ]) {
    let calls=0
    const response=await handleArt(post({target:'frame',prompt:'A character holding a card'}),env,async()=>{
      calls++
      return Response.json({error:{code,param,message:'private text sk-test'}},{status,headers:{'x-request-id':'req_example123'}})
    })
    const {error}=await response.json()
    assert.equal(calls,1)
    assert.match(error,pattern)
    assert.ok(error.includes('HTTP '+status) && error.includes(code) && error.includes('req_example123'))
    assert.doesNotMatch(error,/private text|sk-test/)
  }
})

test('minimal framed code keeps the full single-module border inside the detected card',async()=>{
  const {signPixels,encodeArt}=await import('./art.js')
  const card={x:0,y:.13,scale:.32}
  const {size,top}=signPixels(card,{...card,scale:1},1024)
  const modules=encodeArt('example.org','M').modules.size
  const unit=size/(modules+2)
  assert.ok(top>=1024*.47 && top+size<=1024*.79)
  assert.ok(Math.round(unit)>0 && Math.round((modules+1)*unit)<size)
})
