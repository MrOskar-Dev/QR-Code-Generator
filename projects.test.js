import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {accountConfig} from './netlify/functions/account.mjs'
import {projectData} from './projects.js'
import {accountClient} from './account-client.js'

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
