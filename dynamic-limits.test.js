import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'

test('dynamic write limits isolate owners, operations and moderation',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  const user=n=>'00000000-0000-0000-0000-00000000000'+n
  await db.exec(`create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${user(1)}'),('${user(2)}');
    create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;`)
  for(const name of ['projects','dynamic','moderation','validate-destination','dynamic-limits'])
    await db.exec(readFileSync('supabase/'+name+'.sql','utf8'))
  const as=n=>db.exec(n?`reset role;set role authenticated;set app.uid='${user(n)}'`:'reset role;set role anon')
  const create=n=>db.query(`insert into qr_projects(name,project,destination)
    select 'menu','{}','https://example.org/' from generate_series(1,$1::int) returning id`,[n])
  const limited=(op,min=1,max=60)=>e=>e.code==='PT429' && e.message==='dynamic_'+op+'_limit' &&
    Number(e.detail)>=min && Number(e.detail)<=max
  await as(1)
  await assert.rejects(db.exec('select * from qr_limits.usage'),{code:'42501'})
  await assert.rejects(db.exec('delete from qr_limits.overrides'),{code:'42501'})
  await assert.rejects(create(11),limited('create'))
  assert.equal((await db.query('select id from qr_projects')).rows.length,0)
  const {rows:[{id},second]}=await create(10)
  await assert.rejects(create(1),limited('create'))
  await db.query('delete from qr_projects where id=$1',[second.id])
  await assert.rejects(create(1),limited('create'))
  await db.exec("insert into qr_projects(name,project) values ('static','{}')")
  const edit=url=>db.query('update qr_projects set destination=$1 where id=$2',[url,id])
  await assert.rejects(edit('https://app.local/'),{code:'23514'})
  for(let i=1;i<=15;i++) await edit('https://example.org/'+i)
  await edit('https://example.org/15')
  await assert.rejects(edit('https://example.org/16'),limited('edit'))
  await db.exec("update qr_projects set name='renamed'")
  const resolve=async()=> {
    await as(0)
    return (await db.query('select resolve_dynamic_qr($1) as target',[id])).rows[0].target
  }
  assert.equal(await resolve(),'https://example.org/15')
  await db.exec(`reset role; insert into qr_moderation.admins values ('${user(2)}')`)
  await as(2)
  await create(10)
  await assert.rejects(create(1),limited('create'))
  await db.query("select qr_moderate($1,15,true,'Phishing')",[id])
  assert.equal(await resolve(),'suspended')
  await as(2)
  await db.query("select qr_moderate($1,16,false,'Issue resolved')",[id])
  assert.equal(await resolve(),'https://example.org/15')

  await db.exec(`reset role; insert into qr_limits.overrides(owner_id,create_minute,create_day)
    values ('${user(2)}',12,500)`)
  await as(2)
  await create(2)
  await assert.rejects(create(1),limited('create'))
  await as(1)
  await assert.rejects(create(1),limited('create'))
  await db.exec(`reset role; update qr_limits.usage set stamps=array_fill(
    clock_timestamp()-interval '61 seconds',array[10])
    where owner_id='${user(1)}' and operation='create'`)
  await as(1)
  await create(10)
  await assert.rejects(create(1),limited('create'))
  for(const [op,count,write] of [['create',100,()=>create(1)],['edit',200,()=>edit('https://example.org/16')]]){
    await db.exec('reset role')
    const seed=age=>db.query(`update qr_limits.usage set stamps=array_fill(
      clock_timestamp()-$1::interval, array[$2::int]) where owner_id=$3 and operation=$4`,[age,count,user(1),op])
    await seed('23 hours')
    await as(1)
    await assert.rejects(write(),limited(op,3500,3600))
    await db.exec('reset role')
    await seed('25 hours')
    await as(1)
    await write()
  }
})
