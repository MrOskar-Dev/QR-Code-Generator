import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {accountConfig} from './netlify/functions/account.mjs'
import {mountProjects,projectData,projectThumbnail} from './projects.js'
import {accountClient} from './account-client.js'
import {projectPage} from './project-library.js'

test('saved Classic and Designer codes render distinct local SVGs and protected Wi-Fi has no fake QR',()=>{
  const fields={ink:'#17172b',paper:'#ffffff',accent:'#6941da',frame:'Corners',eyes:'Soft',mask:'auto',url:'https://example.org/'}
  const project={version:1,kind:'link',fields}
  const classic=projectThumbnail(project)
  const designer=projectThumbnail({...project,designer:true,shape:'Flow',motif:'None'})
  for(const image of [classic,designer]) assert.match(decodeURIComponent(image),/^data:image\/svg\+xml;charset=utf-8,<svg/)
  assert.notEqual(classic,designer)
  assert.equal(projectThumbnail({version:1,kind:'wifi',fields:{ssid:'Test',security:'WPA'}}),null)
})

test('library filters all owner projects server-side before pagination and stabilises ties',()=>{
  const calls=[]
  const query=new Proxy({}, {get:(_,op)=>(...args)=>{calls.push([op,...args]);return query}})
  projectPage(query,'owner','50%_','name',12)
  assert.deepEqual(calls.slice(2),[
    ['eq','owner_id','owner'],['ilike','name','%50\\%\\_%'],
    ['order','name',{ascending:true}],['order','id'],['range',12,23]
  ])
})

function projectUI(t){
  const elements={}
  const element=()=>({value:'',textContent:'',childElementCount:0,
    addEventListener(){},setAttribute(){},removeAttribute(){},replaceChildren(){this.childElementCount=0},
    showModal(){this.open=true},close(){this.open=false},focus(){},select(){},
    append(){this.childElementCount++}})
  const get=id=>elements[id]??=element()
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  let focus
  const globals={
    document:{getElementById:get,createElement:element,body:{classList:{contains:()=>false}}},
    location:{protocol:'https:',search:''},
    window:{addEventListener(event,callback){if(event==='focus') focus=callback}},
    fetch:async()=>Response.json({ready:true,google:true})
  }
  for(const [key,value] of Object.entries(globals)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    t.after(()=>{if(original) Object.defineProperty(globalThis,key,original);else delete globalThis[key]})
    globalThis[key]=value
  }
  return {get,tick,focus:()=>focus()}
}

test('mobile login cleans the callback before reloading once and keeps the editor intact',async t=>{
  const {get,tick}=projectUI(t)
  const events=[]
  let mobile=true,session,marker
  window.matchMedia=()=>({matches:mobile})
  window.close=()=>events.push('close')
  location.reload=()=>events.push('reload')
  const overrides={
    history:{replaceState(_,__,url){location.search='';events.push(url)}},
    sessionStorage:{getItem:()=>marker,removeItem:()=>{marker=null}}
  }
  for(const [key,value] of Object.entries(overrides)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    t.after(()=>{if(original) Object.defineProperty(globalThis,key,original);else delete globalThis[key]})
    Object.defineProperty(globalThis,key,{configurable:true,value})
  }
  async function visit(search){
    events.length=0
    location.search=search
    mountProjects({},async()=>({auth:{onAuthStateChange(){},async getSession(){return {data:{session}}}}}))
    await tick()
    return events
  }
  const callback='?login=return&code=example'
  assert.deepEqual(await visit(callback),['/#home'])
  assert.match(get('projectNote').textContent,/did not complete/)
  session={user:{id:'owner',email:'test@example.com'}}
  assert.deepEqual(await visit(callback),['/#home','reload'])
  assert.equal(get('projects').open,false)
  assert.deepEqual(await visit(location.search),[])
  marker='1'
  assert.deepEqual(await visit(callback),['/#home','close'])
  assert.equal(marker,null)
  assert.deepEqual(await visit('?error_description=cancelled'),['/#home'])
  mobile=false
  assert.deepEqual(await visit(callback),['/#home'])
})

test('guest actions, Google sign-in from Save, saving and sign-out',async t=>{
  const {get,tick,focus}=projectUI(t)
  let session,notify,saved
  const client={
    auth:{
      onAuthStateChange(callback){notify=callback;notify('INITIAL_SESSION',null)},
      async getSession(){return {data:{session}}},
      async signOut(){session=null;notify('SIGNED_OUT',null);return {}}
    },
    from(){return {
      insert(values){saved=values;return this},select(){return this},eq(){return this},order(){return this},
      single(){return {data:{id:'qr'}}},range(){return {count:1,data:[{id:'qr',name:saved.name,...saved.project,created_at:'2026-01-05'}]}}
    }}
  }
  let route,preview,editor={kind:'text'}
  const library=mountProjects({snapshot:()=>editor,clear(){},
    navigate(mode){route=mode},thumbnail(project){preview=project;return 'sample'}},async()=>client)
  await tick()
  assert.equal(get('profile').hidden,true)
  for(const [id,title] of [['register','Create your account'],['login','Log in'],['saveProject','Log in to save']]){
    get(id).onclick()
    await tick()
    assert.equal(get('projectsTitle').textContent,title)
    assert.equal(get('projectGuest').hidden,false)
    if(id!=='saveProject') get('projects').close()
  }
  session={user:{id:'owner',email:'test@example.com'}}
  focus()
  await tick()
  assert.equal(get('login').hidden,true)
  assert.equal(get('profile').hidden,false)
  assert.equal(get('projectSaveRow').hidden,false)
  assert.match(get('projectName').value,/^QR code /)
  get('projectName').value='Cafe'
  await get('projectSaveRow').onsubmit({preventDefault(){}})
  assert.deepEqual(saved,{name:'Cafe',project:{kind:'text'}})
  assert.equal(get('projectNote').textContent,'Saved to My QR Codes.')
  assert.equal(get('savedThumb').hidden,false)
  assert.equal(get('savedThumb').src,'sample')
  get('myCodes').onclick({preventDefault(){}})
  assert.equal(route,'my-qr-codes')
  assert.equal(get('projects').open,false)
  await library.show()
  assert.equal(get('projectList').childElementCount,1)
  assert.equal(get('libraryStatus').textContent,'1 project')
  assert.equal(preview.kind,saved.project.kind)
  library.hide()
  editor=projectData({version:1,mode:'art',kind:'link',fields:{url:''},draft:true,art:{prompt:'Fox in a forest'}})
  get('saveProject').onclick()
  await tick()
  assert.equal(get('projectsTitle').textContent,'Save draft')
  get('projectName').value='Fox'
  await get('saveCopy').onclick()
  assert.equal(saved.project.art.prompt,'Fox in a forest')
  assert.equal(saved.project.fields.url,'')
  assert.equal(get('projectNote').textContent,'Draft saved to My QR Codes.')
  get('projects').close()
  await library.show()
  let resolvePage
  client.from=()=>({select(){return this},eq(){return this},order(){return this},
    range(){return new Promise(resolve=>{resolvePage=resolve})}})
  const pending=library.load()
  await tick()
  await get('projectLogout').onclick()
  resolvePage({count:1,data:[{id:'qr',name:'Private',created_at:'2026-01-05'}]})
  await pending
  assert.equal(get('register').hidden,false)
  assert.equal(get('profile').hidden,true)
  assert.equal(get('projectList').childElementCount,0)
  assert.equal(get('library').hidden,true)
})

test('Google login requests PKCE and the configured MakeItQR redirect without payments',async()=>{
  const client=await accountClient({url:'https://example.supabase.co',key:'sb_publishable_test'})
  const redirectTo='https://makeitqr.com/?login=return#art'
  const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true}})
  assert.ifError(error)
  const url=new URL(data.url)
  assert.equal(url.searchParams.get('provider'),'google')
  assert.equal(url.searchParams.get('redirect_to'),redirectTo)
  assert.equal(url.searchParams.get('code_challenge_method'),'s256')
})

test('Google accounts work independently of billing and expose only public configuration',()=>{
  const env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',
    QR_GOOGLE_LOGIN:'true',SUPABASE_SECRET_KEY:'secret',OPENAI_API_KEY:'secret',QR_OWNER_PASSWORD:'secret'}
  assert.deepEqual(accountConfig(env),{ready:true,google:true,url:env.SUPABASE_URL,key:env.SUPABASE_PUBLISHABLE_KEY})
  for(const bad of [{SUPABASE_PUBLISHABLE_KEY:'sb_secret_invalid'},{SUPABASE_URL:'https://wrong.example'}])
    assert.deepEqual(accountConfig({...env,...bad}),{ready:false})
})

test('only active content and visible design fields are stored, never a network password',()=>{
  const fields={password:'private',ssid:'guest',security:'WPA',url:'https://example.org',address:'private',customCaption:'private',ink:'#123456'}
  const data={version:1,fields,kind:'wifi',reference:'private',prompt:'private'}
  assert.deepEqual(projectData(data).fields,{ssid:'guest',security:'WPA',ink:'#123456'})
  assert.doesNotMatch(JSON.stringify(projectData(data)),/private/)
  assert.deepEqual(projectData({...data,kind:'link'}).fields,{url:fields.url,ink:fields.ink})
  assert.throws(()=>projectData({...data,kind:'__proto__'}))
  assert.throws(()=>projectData({...data,logo:'data:image/svg+xml,malformed'}))
  assert.throws(()=>projectData({...data,position:{x:'bad'}}))
})

test('Designer frame, motif, position and colours survive a JSON round trip',()=>{
  const data=projectData({version:1,kind:'text',fields:{message:'Cafe',ink:'#020202',accent:'#223344',mask:'3'},
    designer:true,shape:'Flow',theme:'AI frames',wrapper:'Latte',motif:'Heart',position:{x:.1,y:.12,scale:.9}})
  assert.equal(data.wrapper,'Latte')
  assert.equal(data.fields.accent,'#223344')
  assert.deepEqual(projectData(JSON.parse(JSON.stringify(data))),data)
})

test('projects permit owner CRUD but reject anonymous access and cross-account changes',async()=>{
  const db=new PGlite()
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key);
      insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
      create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;`)
    await db.exec(readFileSync('supabase/projects.sql','utf8'))
    await db.exec("set role authenticated; set app.uid='00000000-0000-0000-0000-000000000001'")
    const {rows:[{id}]}=await db.query("insert into qr_projects(name,project) values ('one','{}') returning id")
    assert.equal((await db.query("update qr_projects set name='new' where id=$1 and owner_id=auth.uid() returning id",[id])).rows.length,1)
    await assert.rejects(db.query("update qr_projects set owner_id=gen_random_uuid()"),{code:'42501'})
    await db.exec("set app.uid='00000000-0000-0000-0000-000000000002'")
    for (const q of ['select * from qr_projects',"update qr_projects set name='other' returning id",'delete from qr_projects returning id'])
      assert.equal((await db.query(q)).rows.length,0)
    await db.exec('reset role;set role anon')
    await assert.rejects(db.query('select * from qr_projects'),{code:'42501'})
    await db.exec("reset role;set role authenticated;set app.uid='00000000-0000-0000-0000-000000000001'")
    assert.equal((await db.query('delete from qr_projects returning id')).rows[0].id,id)
  } finally { await db.close() }
})
