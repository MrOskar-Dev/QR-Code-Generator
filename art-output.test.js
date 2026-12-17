import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import {handleArt} from './netlify/functions/art.mjs'
import {composeArt,findSign,locateSign,signPixels} from './art.js'
import {designForFrame,designQR} from './designer.js'
import {wraps} from './wraps.js'
import {signTheme} from './sign-theme.js'
import {readComposite,scanArt,verifiedArt} from './scan-art.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
globalThis.Path2D=Path2D

async function simulate(input) {
  let params
  const request=new Request('https://example.org/',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)
  })
  const response=await handleArt(request,{OPENAI_API_KEY:'mock'},async (_,options)=>{
    params=typeof options.body==='string'?JSON.parse(options.body):Object.fromEntries(options.body)
    return Response.json({data:[{b64_json:'example'}]})
  })
  assert.equal(response.status,200)
  return {params,result:await response.json()}
}

test('explicit frame separates the illustration from Polish and English QR instructions',async()=>{
  for (const [prompt,motif] of [
    ['Mikołaj trzyma kartkę. Kod QR zrób w świątecznym stylu choinka i płatki śniegu','Tree'],
    ['A fox holding a sign, and make the QR with a purple butterfly.','Butterfly'],
    ['Kot trzyma kartkę, a sam kod QR ma być z księżycem. Bez tła.','Moon']
  ]) {
    const {params,result}=await simulate({target:'frame',prompt})
    assert.equal(result.anchor,.63)
    assert.equal(signTheme(result.qrStyle).motif,motif)
    assert.doesNotMatch(params.prompt,/choinka|butterfly|księżycem/)
    assert.equal(params.background,'transparent')
  }
})

test('cutout edits preserve PNG input and ask for alpha, including Polish prompts',async()=>{
  const image=createCanvas(8,8).toDataURL('image/png')
  for (const prompt of ['Remove the background.','Usuń tło','Bez tła']) {
    const {params,result}=await simulate({target:'code',prompt,image})
    assert.equal(params.image.type,'image/png')
    assert.equal(params.prompt,prompt)
    assert.equal(params.background,'transparent')
    assert.match(result.image,/^data:image\/png;/)
  }
  const {params}=await simulate({target:'frame',prompt:'Pies z tłem miejskim'})
  assert.equal(params.background,undefined)
})

test('an empty white backdrop is not a card',()=>{
  assert.equal(findSign(new Uint8ClampedArray(320*320*4).fill(255),320,.5),null)
})

test('the photo brief controls pose and hands without a contradictory template',async()=>{
  const image=createCanvas(8,8).toDataURL('image/png')
  const prompt='jako ramke zrob osobe ze zdjecia trzymajaca jedna reka nad glowa kartke w zlotej oprawie. w tej oprawie umiesc kod qr w stylu swiatecznym'
  const {params,result}=await simulate({target:'frame',prompt,image})
  assert.match(params.prompt,/jedna reka nad glowa kartke w zlotej oprawie/)
  assert.doesNotMatch(params.prompt,/face above|centered horizontally|\d+%|swiatecznym|w tej oprawie umiesc/i)
  assert.equal(signTheme(result.qrStyle).motif,'Tree')
  const side=await simulate({target:'frame',prompt:'A fox beside a sign on the far left.'})
  assert.match(side.params.prompt,/beside a sign on the far left/)
  assert.doesNotMatch(side.params.prompt,/face above|centered horizontally|\d+%/)
})

test('finds high and off-centre cards with light stains or a transparent spot',()=>{
  for (const [x,y,alpha] of [[5,5,0],[128,6,1],[240,240,1]]) {
    const frame=createCanvas(320,320)
    const ctx=frame.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(x,y,72,72)
    ctx.clearRect(x+25,y+25,22,22)
    ctx.fillStyle='rgba(194,175,223,'+alpha+')'
    ctx.fillRect(x+25,y+25,22,22)
    const bounds=locateSign(frame,.63)
    assert.ok(bounds && bounds.scale>.21)
    const area=signPixels(bounds,bounds,320)
    assert.ok(area.left>=x && area.top>=y && area.left+area.size<=x+72 && area.top+area.size<=y+72)
  }
})

test('an imported code keeps its original destination after fitting to an offset card',()=>{
  const frame=createCanvas(720,720)
  const ctx=frame.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(230,345,320,320)
  const bounds=locateSign(frame,.5)
  assert.ok(bounds && bounds.y>.18)
  const value='https://makeitqr.com/?test=1'
  const settings={sign:true,position:{x:0,y:0,scale:1},prompt:'plain'}
  const upload=composeArt(null,null,512,{value,style:'colour',settings})
  const expected=readComposite(upload)
  assert.equal(expected,value)
  const result=composeArt(frame,bounds,1024,{upload},bounds)
  assert.equal(scanArt(result,expected),2)
})

test('real Santa frame with a themed QR decodes after PNG export, reduction and blur',async()=>{
  const frame=await loadImage('santa.png')
  const bounds=locateSign(frame,.63)
  assert.ok(bounds?.scale>.4 && bounds.scale<.52)
  const value='https://makeitqr.com/'
  const settings={sign:true,position:{x:0,y:0,scale:1},prompt:'Christmas tree and snowflakes'}
  const canvas=composeArt(frame,bounds,1024,{value,style:'colour',settings},bounds)
  const image=await loadImage(canvas.toBuffer('image/png'))
  assert.equal(scanArt(image,value),2)
  assert.equal(scanArt(image,value+'wrong'),0)
})

test('a stronger local version is used only if its scan score improves',()=>{
  for (const [a,b,improved] of [[0,2,true],[1,0,false],[1,1,false],[2,2,false]]) {
    let calls=0
    const canvas=verifiedArt(strong=>{calls++;return {strong}},
      'expected',(score,replaced)=>{
        assert.equal(replaced,improved)
        assert.equal(score,Math.max(a,b))
      },c=>c.strong?b:a)
    assert.equal(canvas.strong,improved)
    assert.equal(calls,a===2?1:2)
  }
})

test('one prompt keeps placement in the scene and the sleigh inside the local QR',async()=>{
  for (const location of ['Na koszulce w odbiciu umiesc kod QR','Kod QR ma byc na koszulce','QR should be on the shirt']) {
    const prompt=location+'. Sam kod QR ma tworzyc wzor sanek Mikolaja.'
    const {params,result}=await simulate({target:'auto',prompt})
    assert.ok(result.anchor)
    assert.ok(params.prompt.includes(location))
    assert.match(params.prompt,/magenta/)
    assert.doesNotMatch(params.prompt,/sanek/)
    assert.equal(signTheme(result.qrStyle).motif,'Sleigh')
  }
  const {result}=await simulate({target:'auto',place:true,prompt:'A red balloon'})
  assert.ok(result.anchor)
})

test('an off-centre patch accepts two URLs on the same image and stays hidden at reduced scale',()=>{
  const frame=createCanvas(1024,1024),ctx=frame.getContext('2d')
  ctx.fillStyle='#374459'
  ctx.fillRect(0,0,1024,1024)
  ctx.fillStyle='#ff00ff'
  ctx.fillRect(650,370,190,190)
  const b=locateSign(frame,.5,true)
  assert.ok(Math.abs(b.x-233/1024)<.005 && Math.abs(b.y+47/1024)<.005)
  const settings={sign:true,position:{x:0,y:0,scale:1},prompt:'sleigh'}
  for (const value of ['https://makeitqr.com','https://example.org/test']) {
    const code={value,style:'colour',settings}
    assert.equal(readComposite(composeArt(frame,b,2048,code,b)),value)
    const smaller=composeArt(frame,{...b,scale:b.scale*.8},1024,code,b)
    assert.equal(smaller.getContext('2d').getImageData(652,372,1,1).data[1],255)
  }
})

test('a printed imitation with three finder rings can be replaced locally',()=>{
  const frame=createCanvas(512,512),ctx=frame.getContext('2d')
  for(const [x,y] of [[275,160],[355,160],[275,240]]) {
    for(const r of [14,10,6]) {
      ctx.fillStyle=r===10?'white':'#550011'
      ctx.fillRect(x-r,y-r,r*2,r*2)
    }
  }
  const b=locateSign(frame,.5,true)
  assert.ok(b && Math.abs(b.x-59/512)<.01 && Math.abs(b.y+56/512)<.01)
})

test('the four photo methods produce distinct scannable results for one illustration',async()=>{
  const image=await loadImage('santa.png')
  const value='https://makeitqr.com/'
  const samples=[]
  for (const mode of ['clear','corner','shape','photo']) {
    const settings={mode,position:{x:0,y:0,scale:1},visibility:50,fit:'fill',corner:'bottom-right',detail:11,balance:0}
    const canvas=composeArt(null,null,2048,{value,image,style:'colour',settings})
    assert.equal(scanArt(canvas,value),2,mode)
    const sample=createCanvas(128,128).getContext('2d')
    sample.drawImage(canvas,0,0,128,128)
    const pixels=sample.getImageData(0,0,128,128).data
    for (const previous of samples) {
      let changes=0
      for (let i=0;i<pixels.length;i+=4)
        if (Math.abs(pixels[i+1]-previous[i+1])>32) changes++
      assert.ok(changes>128*128*.05,mode+' should visibly change the rendering')
    }
    samples.push(pixels)
  }
})

test('a generated frame uses the Designer symbol without a second illustrated wrapper',async()=>{
  const frame=await loadImage('santa.png')
  const bounds=locateSign(frame,.63)
  const value='https://makeitqr.com/'
  const fields={ink:'#101828',accent:'#6941da',paper:'#ffffff',shape:'Flow',motif:'Butterfly',
    eyes:'Soft',frame:'Corners',mask:'3',position:{x:.02,y:0,scale:.9},wrapper:Object.keys(wraps)[0]}
  const {svg}=designForFrame(value,fields,4096)
  assert.equal(svg,designQR(value,{...fields,wrapper:''},4096).svg)
  const upload=await loadImage(Buffer.from(svg))
  for (const size of [1024,4096]) {
    const canvas=composeArt(frame,bounds,size,{upload},bounds)
    const png=await loadImage(canvas.toBuffer('image/png'))
    assert.equal(scanArt(png,value),2)
  }
})
