import {accountClient} from './account-client.js'

const el=id=>document.getElementById(id)
const table='qr_projects'
const batch=20
const inputs={
  link:'url',text:'message',wifi:'ssid security',phone:'phone',sms:'sms smsBody',
  whatsapp:'whatsapp whatsappBody',email:'address subject body',payment:'paymentUrl',
  location:'place',reviews:'reviewUrl',social:'network profile',event:'eventName start end venue',
  vcard:'first last company contactPhone contactEmail contactWeb'
}
const designKeys='accent eyes frame cornerMode cornerInk caption customCaption mask eye0 eye1 eye2 override0 override1 override2 ink0 ink1 ink2'.split(' ')

// Only the current content type can leave the device. Never serialise the whole form.
export function projectData(data) {
  if (data?.version!==1 || !Object.hasOwn(inputs,data.kind) || !data.fields)
    throw Error('Unsupported project.')
  const {kind,fields,designer}=data
  const keys=[...inputs[kind].split(' '),'ink','paper']
  if (designer) keys.push(...designKeys)
  const clean={}
  for(const key of keys) {
    if (key==='customCaption' && fields.caption!=='Custom') continue
    if(typeof fields[key]==='string') clean[key]=fields[key]
  }
  const result={version:1,kind,fields:clean,designer:!!designer}
  if (designer) {
    for (const key of ['theme','wrapper','shape','motif'])
      if(typeof data[key]==='string') result[key]=data[key]
    result.extras={beach:!!data.extras?.beach,shades:!!data.extras?.shades}
  }
  if (data.logo) {
    if(typeof data.logo!=='string' || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(data.logo))
      throw Error('Invalid project logo.')
    result.logo=data.logo
  }
  const {x=0,y=0,scale=1}=data.position||{}
  if(![x,y,scale].every(Number.isFinite) || Math.abs(x)>1 || Math.abs(y)>1 || scale<.4 || scale>1.4)
    throw Error('Invalid graphic position.')
  result.position={x,y,scale}
  if(new Blob([JSON.stringify(result)]).size>1000000) throw Error('Project too large. Try a smaller logo.')
  return result
}

export function mountProjects({snapshot,restore,clear}) {
  const dialog=el('projects'),note=el('projectNote'),list=el('projectList'),name=el('projectName')
  const params=new URLSearchParams(location.search)
  let returning=params.has('login') || params.has('code') || params.has('error_description')
  let client,uid,active,loading=false,generation=0,google=false
  const message=text=>{note.textContent=text}
  const reset=()=>{active=null; name.value=''}
  el('editor').addEventListener('reset',reset)
  function clearSession(){
    generation++
    list.replaceChildren()
    el('projectEmail').textContent=''
    el('projectAccount').hidden=true
    if(active) clear()
    reset()
    uid=null
  }
  function saveOptions(){
    el('projectSaveRow').hidden=true
    if(!uid || document.body.classList.contains('welcome')) return
    try{
      const data=snapshot()
      if(!data) return
      el('saveDisclosure').textContent=data.kind==='wifi'
        ? 'Your network name and design will be saved. Re-enter the Wi-Fi password each time you open this project.'
        : 'Save the current QR content, design and any visible logo to your account.'
      el('projectSaveRow').hidden=false
      el('projectSave').textContent=active?'Save changes':'Save project'
      el('saveCopy').hidden=!active
    }catch(error){message(error.message)}
  }
  async function run(task){
    if(loading) return
    loading=true
    dialog.setAttribute('aria-busy','true')
    message('')
    try{await task()}
    catch(error){message(error instanceof Error ? error.message : 'Could not access projects. Please try again.')}
    finally{loading=false;dialog.removeAttribute('aria-busy')}
  }
  function row(item){
    const line=document.createElement('div')
    const open=document.createElement('button'),remove=document.createElement('button')
    open.textContent=item.name
    open.title='Open '+item.name
    open.onclick=()=>run(async()=>{
      const id=uid
      const {data,error}=await client.from(table).select('project').eq('id',item.id).eq('owner_id',id).single()
      if(error || id!==uid) throw Error('Could not open this project. Refresh your list.')
      const project=projectData(data.project)
      if (!confirm('Open “'+item.name+'”? This will replace the current editor contents.')) return
      await restore(project)
      active=item.id
      name.value=item.name
      dialog.close()
    })
    remove.textContent='Delete'
    remove.setAttribute('aria-label','Delete '+item.name)
    remove.onclick=()=>run(async()=>{
      if(!confirm('Permanently delete “'+item.name+'” from your account?')) return
      const {error}=await client.from(table).delete().eq('id',item.id).eq('owner_id',uid).select('id').single()
      if(error) throw Error('Could not delete this project.')
      if(item.id===active) reset()
      saveOptions()
      await refresh()
    })
    line.append(open,remove)
    return line
  }
  async function refresh(more=false){
    const check=++generation
    if(!more) list.replaceChildren()
    const start=list.childElementCount
    el('moreCodes').hidden=true
    const {data,error}=await client.from(table).select('id,name').eq('owner_id',uid)
      .order('created_at',{ascending:false}).order('id').range(start,start+batch)
    if(check!==generation) return
    if(error) throw Error('Could not load your projects. Check your connection and reopen My QR Codes.')
    list.append(...data.slice(0,batch).map(row))
    el('moreCodes').hidden=data.length<=batch
    if(!list.childElementCount && !note.textContent) message('No saved codes yet. Create a code in Classic or Designer, then choose Save project.')
  }
  async function save(copy){
    if(!name.value.trim()){name.focus();throw Error('Give your project a name.')}
    const project=snapshot()
    if(!project || !uid) throw Error('Create a QR code first.')
    const values={name:name.value.trim(),project}
    const query=client.from(table)
    const id=uid
    const {data,error}=await (active && !copy?query.update(values).eq('owner_id',uid).eq('id',active):query.insert(values)).select('id').single()
    if(error || id!==uid) throw Error('Could not save the project. Check your connection and sign-in.')
    active=data.id
    saveOptions()
    message('Saved to My QR Codes.')
    await refresh()
  }
  async function sync(){
    const {data:{session}}=await client.auth.getSession()
    if(uid && uid!==session?.user.id) clearSession()
    uid=session?.user.id
    el('projectAccount').hidden=!uid
    el('projectGuest').hidden=!!uid
    el('projectGoogle').hidden=!google
    if(!uid){
      if(!google) message('Google sign-in is not configured.')
      else if(returning) message('Sign-in did not complete. Try again.')
      return
    }
    el('projectEmail').textContent=session.user.email
    saveOptions()
    await refresh()
  }
  function open(){
    if(!dialog.open) dialog.showModal()
    run(async()=>{
      message('Checking your account…')
      if(!client){
        if(location.protocol==='file:') throw Error('Open makeitqr.com to sign in and save projects.')
        const response=await fetch('/.netlify/functions/account',{cache:'no-store'})
        const config=await response.json().catch(()=>null)
        if(!response.ok || !config?.ready) throw Error('Accounts are unavailable. You can still create and download codes.')
        google=config.google
        client=await accountClient(config)
        client.auth.onAuthStateChange((event,session)=>{
          if(uid && session?.user.id!==uid) clearSession()
          if(dialog.open && !loading && ['SIGNED_IN','SIGNED_OUT'].includes(event)) setTimeout(()=>run(sync),0)
        })
      }
      message('')
      await sync()
      if(returning){
        history.replaceState(null,'','/#home')
        returning=false
        if(uid && !note.textContent) message('Signed in. If you started in another tab, return there to save your design.')
      }
    })
  }
  el('projectGoogle').onclick=()=>run(async()=>{
    // Keep unfinished designs and Wi-Fi credentials in memory in the editor tab.
    const keepEditor=!document.body.classList.contains('welcome') || !!document.querySelector('#status.live')
    const tab=keepEditor?window.open('about:blank','_blank'):null
    if(!tab && keepEditor) throw Error('Allow pop-ups to sign in without losing this design.')
    if(tab) tab.opener=null
    try{
      const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{
        redirectTo:location.origin+'/?login=return#art',skipBrowserRedirect:true
      }})
      if(error || !data.url) throw Error('Google sign-in is unavailable.')
      if(tab){tab.location.replace(data.url);message('Sign in, then return to this tab to save your design.')}
      else location.assign(data.url)
    }catch(error){tab?.close();throw error}
  })
  el('projectLogout').onclick=()=>run(async()=>{
    const {error}=await client.auth.signOut({scope:'local'})
    if(error) throw Error('Sign-out failed. Try again.')
    clearSession()
    dialog.close()
  })
  el('projectSave').onclick=()=>run(()=>save(false))
  el('saveCopy').onclick=()=>run(()=>save(true))
  el('moreCodes').onclick=()=>run(()=>refresh(true))
  el('myCodes').onclick=el('saveProject').onclick=open
  window.addEventListener('focus',()=>{
    if(dialog.open && client && !uid && !loading) run(sync)
  })
  if(returning) open()
}
