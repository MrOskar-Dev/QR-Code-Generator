import {mountLibrary} from './project-library.js'
import {payload,makeSVG} from './qr.js'
import {designQR} from './designer.js'
import {accountClient} from './account-client.js'
import {artData,raster} from './project-art.js'

const el=id=>document.getElementById(id)
const table='qr_projects'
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
  if(data.mode){
    if(!['classic','designer','art'].includes(data.mode)) throw Error('Unsupported editor mode.')
    result.mode=data.mode
    result.draft=!!data.draft
    result.format=data.format==='SVG'?'SVG':'PNG'
    if(['content','pattern','style','frames'].includes(data.panel)) result.panel=data.panel
    result.adjust=!!data.adjust
    if(data.mode!=='classic' && data.art) result.art=artData(data.art)
    if(data.thumb && kind!=='wifi') result.thumb=raster(data.thumb)
  }
  if(new Blob([JSON.stringify(result)]).size>24000000) throw Error('This project exceeds 24 MB. Try a smaller imported QR image.')
  return result
}

export function projectThumbnail(raw){
  const data=projectData(raw)
  const {fields,kind,position,logo}=data
  if(data.thumb) return data.thumb
  if(data.draft || data.art?.useAI) return null
  if(kind==='wifi' && fields.security!=='nopass') return null
  const value=payload(kind,fields)
  if(!value) throw Error('Missing QR content.')
  const svg=data.designer
    ? designQR(value,{...fields,shape:data.shape,motif:data.motif,wrapper:data.wrapper,extras:data.extras,position},512,logo).svg
    : makeSVG(value,fields.ink,fields.paper,512,logo,position)
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}

export function savedPreview(raw){
  if(raw.kind==='wifi' && raw.fields?.security!=='nopass'){
    const ink=/^#[0-9a-f]{6}$/i.test(raw.fields?.ink)?raw.fields.ink:'#7000cd'
    const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="10" fill="white"/><g fill="none" stroke="'+ink+'" stroke-width="6" stroke-linecap="round"><path d="M15 36Q50 6 85 36M27 49Q50 29 73 49M39 62Q50 52 61 62M50 74v1"/></g></svg>'
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(icon)
  }
  if(raw.thumb && raw.kind!=='wifi') return raster(raw.thumb)
  if(raw.art?.useAI){
    const art=raw.art
    const image=(art.showOriginal?art.source:art.generated) || art.source || art.imported
    if(image) return raster(image.src)
  }
  const designer=raw.mode==='art'?!!(raw.art?.baseDesign ?? raw.base_design):raw.designer
  const data={...raw,designer,draft:false}
  try{return projectThumbnail(data)}
  catch{
    if(!raw.draft) return null
    // Use the editor's sample only for the visual, never as the saved destination.
    return projectThumbnail({...data,kind:'link',fields:{...raw.fields,url:'https://example.com/'}})
  }
}

export function mountProjects({snapshot,restore,clear,thumbnail=savedPreview,navigate,pending=()=>false},createClient=accountClient) {
  const dialog=el('projects'),note=el('projectNote'),name=el('projectName')
  const params=new URLSearchParams(location.search)
  let returning=params.has('login') || params.has('code') || params.has('error_description')
  const editorTabKey='makeitqr:editor-sign-in'
  let client,uid,active,loading=false,google=false
  let intent='library',connecting,dynamic=false,editingDynamic=false
  function header(signedIn){
    el('login').hidden=el('register').hidden=signedIn
    el('profile').hidden=!signedIn
    if(!signedIn) el('profile').open=false
  }
  const message=text=>{note.textContent=text}
  const reset=()=>{active=null; editingDynamic=false; name.value=''}
  el('editor').addEventListener('reset',reset)
  function clearSession(){
    el('savedThumb').hidden=true
    el('savedThumb').src=''
    header(false)
    library.hide()
    if(location.hash==='#my-qr-codes') navigate('home')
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
      const media=data.art?' Includes the AI prompt, attached photos, artwork and any imported QR with its encoded content.':''
      const wifi=data.kind==='wifi'?' Re-enter your Wi-Fi password when you reopen this project.':''
      const progress=pending()?' Work in progress is not included. Save again once the image is ready.':''
      el('saveDisclosure').textContent='Save the current content and design to your account.'+media+wifi+progress
      el('projectsTitle').textContent=data.draft?'Save draft':'Save project'
      el('projectSaveRow').hidden=false
      el('projectSave').textContent=active?'Save changes':data.draft?'Save draft':'Save'
      el('saveCopy').hidden=!active || editingDynamic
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
  const library=mountLibrary({
    thumbnail,
    async account(){
      const authClient=await connect()
      const {data:{session}}=await authClient.auth.getSession()
      return {client:authClient,owner:session?.user.id,dynamic}
    },
    async edit(item,valid){
      const project=projectData(item.project)
      if((!document.body.classList.contains('welcome') || document.querySelector('#status.live')) &&
        !confirm('Open "'+item.name+'"? This will replace the current editor contents.')) return
      if(!valid()) return
      const managed=project.fields.url==='https://makeitqr.com/r/'+item.id
      if(await restore(project,valid,managed)===false) return
      editingDynamic=managed
      active=item.id
      name.value=item.name
    },
    removed(id){if(active===id){if(editingDynamic) clear();reset()}},
    renamed(id,value){if(active===id) name.value=value},
    login(){open('login')}
  })
  async function save(copy){
    if(!name.value.trim()){name.focus();throw Error('Give your project a name.')}
    const project=snapshot()
    if(!project || !uid) throw Error('Reopen Save and check your account.')
    const values={name:name.value.trim(),project}
    const query=client.from(table)
    const id=uid
    message('Saving…')
    const {data,error}=await (active && !copy?query.update(values).eq('owner_id',uid).eq('id',active):query.insert(values)).select('id').single()
    if(error || id!==uid) throw Error('Could not save the project. Check your connection and sign-in.')
    active=data.id
    intent='library'
    el('projectsTitle').textContent='My QR Codes'
    el('projectSaveRow').hidden=true
    message(project.draft?'Draft saved to My QR Codes.':'Saved to My QR Codes.')
    try{
      const src=thumbnail(project)
      if(src){
        el('savedThumb').src=src
        el('savedThumb').hidden=false
      }
    }catch{ /* Keep the save confirmation even if a thumbnail cannot render. */ }
    el('viewLibrary').hidden=false
  }
  async function sync(){
    const {data:{session}}=await client.auth.getSession()
    if(uid && uid!==session?.user.id) clearSession()
    uid=session?.user.id
    header(!!uid)
    el('projectAccount').hidden=!uid
    el('projectGuest').hidden=!!uid
    el('projectGoogle').hidden=!google
    if(!uid){
      const register=intent==='register'
      el('projectsTitle').textContent=register?'Create your account':intent==='save'?'Log in to save':'Log in'
      el('projectIntro').textContent=register
        ? 'Register for free with Google to save and edit your QR codes across devices.'
        : 'Use Google to access your QR codes. Your first login creates a free account.'
      el('projectGoogle').textContent=register?'Register with Google':'Continue with Google'
      if(!google) message('Google sign-in is not configured.')
      else if(returning) message('Sign-in did not complete. Try again.')
      return
    }
    el('projectEmail').textContent=session.user.email
    el('projectSaveRow').hidden=true
    el('projectsTitle').textContent=intent==='save'?'Save project':'My QR Codes'
    el('viewLibrary').hidden=intent==='save'
    if(intent!=='save'){
      if(!returning){
        dialog.close()
        navigate('my-qr-codes')
      }else el('projectsTitle').textContent='Signed in'
      return
    }
    saveOptions()
    if(!el('projectSaveRow').hidden){
      if(!name.value) name.value='QR code '+new Date().toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'})
      name.focus()
      name.select()
    }else if(!note.textContent) message('Could not prepare your project. Please try again.')
  }
  function connect(){
    if(client) return Promise.resolve(client)
    return connecting ??= (async()=>{
        if(location.protocol==='file:') throw Error('Open makeitqr.com to sign in and save projects.')
        const response=await fetch('/.netlify/functions/account',{cache:'no-store'})
        const config=await response.json().catch(()=>null)
        if(!response.ok || !config?.ready) throw Error('Accounts are unavailable. You can still create and download codes.')
        google=config.google
        dynamic=config.dynamic===true
        client=await createClient(config)
        client.auth.onAuthStateChange((event,session)=>{
          const changed=uid!==session?.user.id
          if(uid && changed) clearSession()
          uid=session?.user.id
          el('projectEmail').textContent=session?.user.email || ''
          header(!!session?.user)
          if(changed && dialog.open && !loading && ['SIGNED_IN','SIGNED_OUT'].includes(event)) setTimeout(()=>run(sync),0)
        })
        return client
    })().finally(()=>{connecting=null})
  }
  function open(mode='library'){
    if(loading){
      if(!dialog.open) dialog.showModal()
      return
    }
    el('viewLibrary').hidden=true
    el('savedThumb').hidden=true
    intent=mode
    el('projectGuest').hidden=el('projectAccount').hidden=true
    el('projectsTitle').textContent=mode==='register'?'Register':mode==='login'?'Log in':mode==='save'?'Save project':'My QR Codes'
    if(!dialog.open) dialog.showModal()
    run(async()=>{
      message('Checking your account…')
      await connect()
      message('')
      await sync()
      if(returning){
        history.replaceState(null,'','/#home')
        returning=false
        let fromEditor=false
        try{
          fromEditor=sessionStorage.getItem(editorTabKey)==='1'
          sessionStorage.removeItem(editorTabKey)
        }catch{ /* Storage may be disabled. */ }
        if(uid && !params.has('error_description') &&
          window.matchMedia('(display-mode: standalone), (pointer: coarse), (max-width: 767px)').matches){
          // A mobile OAuth handoff can retain the browser's desktop viewport.
          // Only reload the callback document, once the session is stored and URL clean.
          if(fromEditor){
            window.close()
            message('Signed in. Return to your original tab to save your design.')
          }else{
            dialog.close()
            location.reload()
          }
          return
        }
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
      if(tab){
        try{tab.sessionStorage.setItem(editorTabKey,'1')}catch{ /* Manual return still works. */ }
        tab.location.replace(data.url)
        message('Sign in, then return to this tab to save your design.')
      }
      else location.assign(data.url)
    }catch(error){tab?.close();throw error}
  })
  el('projectLogout').onclick=()=>run(async()=>{
    const {error}=await client.auth.signOut({scope:'local'})
    if(error){alert('Sign-out failed. Try again.');return}
    clearSession()
    dialog.close()
  })
  el('projectSaveRow').onsubmit=event=>{event.preventDefault();return run(()=>save(false))}
  el('saveCopy').onclick=()=>run(()=>save(true))
  el('login').onclick=()=>open('login')
  el('register').onclick=()=>open('register')
  const profile=el('profile')
  for(const id of ['myCodes','viewLibrary']) el(id).onclick=event=>{
    event.preventDefault()
    profile.open=false
    dialog.close()
    navigate('my-qr-codes')
  }
  window.addEventListener('click',event=>{
    if(profile.open && !profile.contains(event.target)) profile.open=false
  })
  window.addEventListener('keydown',event=>{
    if(profile.open && event.key==='Escape'){
      profile.open=false
      profile.querySelector('summary').focus()
    }
  })
  el('saveProject').onclick=()=>open('save')
  window.addEventListener('focus',()=>{
    if(dialog.open && client && !uid && !loading) run(sync)
  })
  if(returning) open()
  else if(location.protocol!=='file:') connect().catch(()=>{}) // Retry on demand when back online.
  return library
}
