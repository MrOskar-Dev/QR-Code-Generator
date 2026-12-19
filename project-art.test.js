import test from 'node:test'
import assert from 'node:assert/strict'
import {projectData,projectThumbnail,savedPreview} from './projects.js'
import {projectPage} from './project-library.js'
import {decodeArt} from './project-art.js'
import {readFileSync} from 'node:fs'
import {smallPreview} from './project-art.js'

const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const bounds={x:.06,y:-.1,scale:.5}
const point={x:0,y:0,scale:1}
const base={version:1,draft:true,mode:'classic',kind:'link',fields:{url:'',ink:'#102030',paper:'#ffffff'},position:point}
const design={...base,designer:true,mode:'designer',theme:'AI frames',wrapper:'Latte',shape:'Flow',motif:'Heart',panel:'frames',format:'SVG'}
const art={prompt:'A fox with a sign',useAI:true,baseDesign:true,style:'mono',signStyle:'designer',
  source:{src,frameInfo:{}},generated:{src,frameInfo:{bounds,qrStyle:'flower',scene:'fox'}},
  signPosition:{x:.06,y:-.1,scale:.35},photoPosition:{x:1.25,y:0,scale:2.5},
  method:'corner',corner:'top-left',visibility:'50',fit:'fill',invert:true}
const reopen=data=>projectData(JSON.parse(JSON.stringify(projectData(data))))

test('saved cards show draft styling, existing AI media and a password-free Wi-Fi icon',()=>{
  const classic=savedPreview(base)
  assert.match(classic,/^data:image\/svg/)
  assert.notEqual(classic,savedPreview({...design,wrapper:'',fields:{...base.fields,eyes:'Soft',mask:'auto',frame:'Corners',accent:'#cc0066'}}))
  assert.equal(savedPreview(reopen({...design,art})),src)
  assert.equal(savedPreview({...base,thumb:src}),src)
  const wifi=savedPreview({...base,kind:'wifi',fields:{security:'WPA',password:'secret',ssid:'private'},thumb:src})
  assert.match(wifi,/^data:image\/svg/)
  assert.doesNotMatch(wifi,/private|secret|base64/)
})

test('thumbnail resolution is independent of the displayed size and errors never block saving',t=>{
  const canvas={getContext:()=>({drawImage(){}}),toDataURL:()=>src}
  const original=globalThis.document
  t.after(()=>{if(original) globalThis.document=original;else delete globalThis.document})
  globalThis.document={createElement:()=>canvas}
  const image={complete:true,naturalWidth:1024,naturalHeight:1024,width:96,height:96}
  assert.equal(smallPreview(image),src)
  assert.equal(canvas.width,224)
  assert.equal(smallPreview({...image,hidden:true}),undefined)
  canvas.toDataURL=()=>{throw Error('unavailable')}
  assert.equal(smallPreview(image),undefined)
})

test('empty, partial and prompt-only drafts keep their mode without sample content',()=>{
  for(const data of [base,design,{...design,mode:'art',art:{prompt:'Only a prompt'}}]){
    const saved=reopen(data)
    assert.equal(saved.mode,data.mode)
    assert.equal(saved.fields.url,'')
    assert.equal(saved.draft,true)
    assert.equal(projectThumbnail(saved),null)
    assert.equal(saved.art?.prompt,data.art?.prompt)
    assert.equal(saved.panel,data.panel)
  }
  const partial=reopen({...base,kind:'event',fields:{eventName:'Dinner',start:'',address:'private'}})
  assert.deepEqual(partial.fields,{eventName:'Dinner',start:''})
})

test('Designer and AI keep the same editable frame, image, prompt and QR placement',()=>{
  for(const mode of ['designer','art']){
    const data=reopen({...design,mode,art,draft:false,thumb:src})
    assert.deepEqual(data.art.generated,art.generated)
    assert.deepEqual(data.art.signPosition,art.signPosition)
    assert.deepEqual(data.art.photoPosition,art.photoPosition)
    assert.equal(data.art.source.src,src)
    assert.equal(data.art.signStyle,'designer')
    assert.equal(data.art.style,'mono')
    assert.equal(data.format,'SVG')
    assert.equal(projectThumbnail(data),src)
  }
  const data=reopen({...design,mode:'art',art:{...art,imported:{src,decodedText:'secret'}}})
  assert.deepEqual(data.art.imported,{src})
})

test('project media is restricted to local raster data and cannot include Wi-Fi fields or session data',()=>{
  const wifi=reopen({...design,kind:'wifi',fields:{ssid:'Cafe',security:'WPA',password:'secret'},
    art:{...art,token:'secret'},thumb:src})
  assert.equal(wifi.thumb,undefined)
  assert.doesNotMatch(JSON.stringify(wifi),/secret/)
  assert.equal(reopen({...base,art}).art,undefined)
  for(const invalid of ['https://example.org/image.png','data:image/svg+xml;base64,AAAA','data:image/png;base64,abc']){
    assert.throws(()=>projectData({...design,art:{generated:{src:invalid}}}))
  }
  assert.throws(()=>projectData({...design,art:{...art,signPosition:{...point,scale:-1}}}))
  assert.throws(()=>projectData({...design,art:{source:{src,frameInfo:{bounds:point}},generated:{src,frameInfo:{bounds:{...bounds,x:2}}}}}))
})

test('restoring saved images decodes locally and preserves frame metadata',async t=>{
  const original=globalThis.Image
  t.after(()=>{if(original) globalThis.Image=original;else delete globalThis.Image})
  globalThis.Image=class {async decode(){assert.equal(this.src,src)}}
  const images=await decodeArt(reopen({...design,art}).art)
  assert.deepEqual(images.generated.frameInfo.bounds,bounds)
  assert.equal(images.source.src,src)
  globalThis.Image=class {async decode(){throw Error('bad image')}}
  await assert.rejects(decodeArt(art),/current design is unchanged/)
})

test('gallery query excludes full AI media and Save is available before a valid QR exists',()=>{
  let columns
  const query={from(){return this},select(c){columns=c;return this},eq(){return this},order(){return this},range(){}}
  projectPage(query,'id','','new',0)
  assert.ok(columns.includes('thumb:project->thumb'))
  assert.doesNotMatch(columns,/(^|,)project(,|$)|->generated|->source|->imported/)
  const button=readFileSync('index.html','utf8').match(/<button id="saveProject"[^>]*>/)[0]
  assert.doesNotMatch(button,/hidden|disabled/)
})
