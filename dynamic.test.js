import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {createClient} from '@supabase/supabase-js'
import {destination} from './dynamic-url.js'
import {scan} from './netlify/functions/scan.mjs'
import {accountConfig} from './netlify/functions/account.mjs'
import {projectThumbnail} from './projects.js'
import {mountLibrary} from './project-library.js'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import jsQR from 'jsqr'

const env={SUPABASE_URL:'https://sample.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock'}
const code='11111111-1111-4111-8111-111111111111'
const url='https://makeitqr.com/r/'+code
test('My QR Codes creates a link and changes only its destination',async t=>{
  const elements={}
  function element(){
    return {value:'',children:[],isConnected:true,focus(){},hasAttribute(){return false},
      setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false},
      append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},
      get childElementCount(){return this.children.length}}
  }
  const get=id=>elements[id]??=element()
  globalThis.document={createElement:element,getElementById:get}
  t.after(()=>{delete globalThis.document})
  const items=[],writes=[]
  let failure
  const client={from(){
    return {select(){return this},eq(){return this},order(){return this},
      range(){return {data:items,count:items.length}},single(){return {error:failure}},
      insert(data){
        if(failure) return this
        writes.push(data)
        items.push({...data,id:code,created_at:new Date(),fields:{url},destination_revision:0})
        return this
      },
      update(data){if(!failure){writes.push(data);Object.assign(items[0],data)}return this}}
  }}
  let activeClient=client
  const library=mountLibrary({account:async()=>({client:activeClient,owner:'owner',dynamic:true}),thumbnail:()=>null})
  await library.show()
  get('newDynamic').onclick()
  const submit=()=>get('dynamicForm').onsubmit({preventDefault(){}})
  get('dynamicName').value='Menu'
  assert.equal(get('dynamicSubmit').textContent,'Create dynamic QR')
  for(const [input,reason] of [['http://example.org',/uses HTTP/],['https://127.0.0.1',/IP address/],
    ['https://user@example.org',/@/],['https://localhost',/local network/],['ftp://example.org',/Only HTTPS/]]){
    get('dynamicTarget').value=input
    await submit()
    assert.match(get('dynamicError').textContent,reason)
    assert.equal(get('dynamicSubmit').disabled,false)
    get('dynamicTarget').oninput()
    assert.equal(get('dynamicError').textContent,'')
  }
  get('dynamicTarget').value='javascript:bad'
  await submit()
  assert.equal(writes.length,0)
  get('dynamicTarget').value='example.org/menu'
  failure={code:'PT429',message:'dynamic_create_limit',details:'45'}
  await submit()
  assert.match(get('dynamicError').textContent,/creating dynamic codes.*45 seconds/)
  assert.equal(get('dynamicDialog').open,true)
  assert.equal(get('dynamicTarget').value,'example.org/menu')
  failure=null
  await submit()
  assert.equal(writes[0].destination,'https://example.org/menu')
  const card=get('projectList').children[0]
  await card.children.find(x=>x.className==='changeTarget').onclick()
  assert.equal(get('dynamicTarget').value,writes[0].destination)
  assert.equal(get('dynamicSubmit').textContent,'Save destination')
  get('dynamicTarget').value='http://example.org'
  await submit()
  assert.match(get('dynamicError').textContent,/uses HTTP/)
  get('dynamicTarget').value='https:///example.org'
  await submit()
  assert.equal(writes.length,1)
  get('dynamicTarget').value='example.org/summer'
  failure={code:'PT429',message:'dynamic_edit_limit',details:'61'}
  await submit()
  assert.match(get('dynamicError').textContent,/changing destinations.*2 minutes/)
  assert.equal(get('dynamicSubmit').disabled,false)
  // Exercise the SDK's HTTP parsing without connecting to a real project.
  let response
  activeClient=createClient(env.SUPABASE_URL,env.SUPABASE_PUBLISHABLE_KEY,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{fetch:async()=>response}
  })
  for(const [status,body,expected] of [
    [429,JSON.stringify(failure),/changing destinations.*2 minutes/],
    [429,'Too Many Requests',/Too many requests/],
    [429,'',/Too many requests/],
    [429,'{"message":"gateway limit"}',/Too many requests/],
    [406,'{"code":"PGRST116"}',/Could not save/]
  ]){
    response=new Response(body,{status})
    await submit()
    assert.match(get('dynamicError').textContent,expected)
    assert.equal(get('dynamicDialog').open,true)
    assert.equal(get('dynamicTarget').value,'example.org/summer')
    assert.equal(get('dynamicSubmit').disabled,false)
  }
  activeClient=client
  failure=null
  await submit()
  assert.deepEqual(writes[1],{destination:'https://example.org/summer'})
  assert.equal(get('dynamicDialog').open,false)
})
test('dynamic links are opt-in and validate public HTTPS URLs',()=>{
  assert.equal(accountConfig(env).dynamic,undefined)
  assert.ok(accountConfig({...env,QR_DYNAMIC_LINKS:'true'}).dynamic)
  assert.equal(destination('example.org/menu?q=dog#prices'),'https://example.org/menu?q=dog#prices')
  for(const input of ['','javascript:alert(1)','http://example.org','https://user@example.org/',
    'https://example.org:8080','127.0.0.1','[::1]','localhost','app.local',url,
    'https://app.home.arpa/', 'https://example.org/\n', 'https://@example.org/',
    'https://%65xample.org/', 'https:///example.org/', 'https://example..org/',
    'example.org/\r\nx','example.org/'+'a'.repeat(2048)]) assert.throws(()=>destination(input))
})
test('scan fails closed on invalid rows, missing codes and outages',async()=>{
  const request=new Request(url)
  for(const target of [null,'javascript:alert(1)','https://localhost/',url,{},'https://example.org/\nheader',
      'https://@example.org/', 'https:///example.org/', 'https://app.home.arpa/']){
    for (const method of ['GET','HEAD']){
      const res=await scan(new Request(request,{method}),env,async()=>Response.json(target))
      assert.equal(res.status,404)
      assert.equal(res.headers.get('location'),null)
    }
  }
  assert.equal((await scan(request,env,async()=>{throw Error()})).status,503)
  assert.equal((await scan(new Request(url+'x'),env)).status,404)
  assert.equal((await scan(new Request(url,{method:'POST'}),env)).status,403)
  assert.equal((await scan(new Request(url,{method:'PUT'}),env)).status,405)
})

function proceed(link,html){
  const stamp=html.match(/name="confirm" value="([a-f0-9]{64})"/)[1]
  return new Request(link,{method:'POST',headers:{Origin:new URL(link).origin},body:new URLSearchParams({confirm:stamp})})
}
test('only an explicit confirmation of the current destination can redirect',async()=>{
  const target='https://example.org/menu?a=1&b=2'
  const serve=(req,value=target)=>scan(req,env,async()=>Response.json(value))
  const preview=await serve(new Request(url+'?to=https://example.com/'))
  assert.equal(preview.status,200)
  assert.equal(preview.headers.get('location'),null)
  const html=await preview.text()
  assert.match(html,/example.org\/menu\?a=1&amp;b=2/)
  assert.ok(html.includes('/report/#'+code))
  assert.doesNotMatch(html,/example.com|<script|href="https:|http-equiv/i)
  const go=await serve(proceed(url,html))
  assert.equal(go.status,303)
  assert.equal(go.headers.get('location'),target)
  assert.equal(go.headers.get('referrer-policy'),'no-referrer')
  const changed=await serve(proceed(url,html),target+'3')
  assert.equal(changed.headers.get('location'),null)
  const next=await changed.text()
  assert.match(next,/destination has changed/)
  assert.ok(next.includes('b=23'))
  assert.equal((await serve(proceed(url,next),target+'3')).headers.get('location'),target+'3')
  for(const [value,status] of [['suspended',403],[null,404],['http://example.org',404]]){
    const res=await serve(proceed(url,html),value)
    assert.equal(res.status,status)
    assert.equal(res.headers.get('location'),null)
    assert.doesNotMatch(await res.text(),/example.org|<form/)
  }
  const offline=await scan(proceed(url,html),env,async()=>{throw Error()})
  assert.equal(offline.status,503)
  assert.equal(offline.headers.get('location'),null)
  const external=proceed(url,html)
  external.headers.set('origin','https://example.org')
  assert.equal((await serve(external)).status,403)
})

test('a printed QR survives owner edits, isolates accounts and stops on deletion',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
    create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;`)
  await db.exec(readFileSync('supabase/projects.sql','utf8'))
  await db.exec("insert into qr_projects(owner_id,name,project) values ('00000000-0000-0000-0000-000000000001','old','{}')")
  await db.exec(readFileSync('supabase/dynamic.sql','utf8'))
  const owner=i=>db.exec("reset role;set role authenticated;set app.uid='00000000-0000-0000-0000-00000000000"+i+"'")
  await owner(1)
  const {rows:[row]}=await db.query("insert into qr_projects(name,project,destination) values ('private title','{}','https://example.org/menu') returning *")
  const printed=row.project.fields.url
  assert.equal(printed,'https://makeitqr.com/r/'+row.id)
  const preview=projectThumbnail(row.project)
  const svg=decodeURIComponent(preview.slice(preview.indexOf(',')+1))
  const ctx=createCanvas(512,512).getContext('2d')
  ctx.drawImage(await loadImage(Buffer.from(svg)),0,0,512,512)
  assert.equal(jsQR(ctx.getImageData(0,0,512,512).data,512,512)?.data,printed)
  const send=async(endpoint,options)=>{
    assert.equal(endpoint.pathname,'/rest/v1/rpc/resolve_dynamic_qr')
    assert.deepEqual(JSON.parse(options.body),{code:row.id})
    await db.exec('reset role; set role anon')
    const {rows}=await db.query('select resolve_dynamic_qr($1) as target',[row.id])
    return Response.json(rows[0].target)
  }
  const first=await scan(new Request(printed+'?to=ignored'),env,send)
  assert.equal(first.status,200)
  assert.equal(first.headers.get('location'),null)
  const before=await first.text()
  assert.equal((await scan(proceed(printed,before),env,send)).headers.get('location'),'https://example.org/menu')
  assert.match(first.headers.get('cache-control'),/no-store/)
  await assert.rejects(db.query('select * from qr_projects'),{code:'42501'})
  await owner(2)
  assert.equal((await db.query("update qr_projects set destination='https://example.com/' returning id")).rows.length,0)
  await owner(1)
  await assert.rejects(db.query("update qr_projects set project='{}' where name='private title'"))
  await assert.rejects(db.query("update qr_projects set destination='https://example.org/' where name='old'"))
  await assert.rejects(db.query("update qr_projects set destination=null where id=$1",[row.id]))
  const {rows:[changed]}=await db.query("update qr_projects set destination='https://example.org/new' where id=$1 returning *",[row.id])
  assert.equal(changed.destination_revision,1)
  assert.equal(projectThumbnail(changed.project),preview)
  assert.equal((await scan(new Request(printed,{method:'HEAD'}),env,send)).headers.get('location'),null)
  const refreshed=await scan(proceed(printed,before),env,send)
  assert.equal(refreshed.status,200)
  assert.equal((await scan(proceed(printed,await refreshed.text()),env,send)).headers.get('location'),'https://example.org/new')
  await owner(1)
  await db.query('delete from qr_projects where id=$1',[row.id])
  assert.equal((await scan(new Request(printed),env,send)).status,404)
})
