import {destination} from './dynamic-url.js'
import {mountModeration} from './moderation.js'

const el=id=>document.getElementById(id)
const pageSize=12
function limitMessage(error,status){
  const action=error?.message==='dynamic_create_limit'?'creating dynamic codes':
    error?.message==='dynamic_edit_limit'?'changing destinations':null
  if(error?.code!=='PT429' || !action){
    if(status===429) return 'Too many requests. Wait a moment, then try saving again.'
    return
  }
  const seconds=Number(error.details)
  let retry='Try again later.'
  if(Number.isSafeInteger(seconds) && seconds>0 && seconds<=86400){
    const minutes=seconds>=60
    const amount=minutes?Math.ceil(seconds/60):seconds
    retry='Try again in '+amount+' '+(minutes?'minute':'second')+(amount===1?'':'s')+'.'
  }
  return 'You’ve reached the limit for '+action+'. '+retry+' Your existing codes are unchanged.'
}
// Don't download full-resolution photos and AI layers just to list projects.
const previewFields=['version','mode','draft','thumb','kind','designer','shape','motif','wrapper','position','extras','fields','logo']
const columns=['id','name','created_at','uses_art:project->art->useAI','base_design:project->art->baseDesign',
  ...previewFields.map(key=>key+':project->'+key)].join(',')
const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'})

export function projectPage(client,owner,term,sort,start,dynamic=false){
  let query=client.from('qr_projects').select(dynamic?columns+',destination,destination_revision,suspended':columns,{count:'exact'}).eq('owner_id',owner)
  if(term) query=query.ilike('name','%'+term.replace(/[\\%_]/g,'\\$&')+'%')
  return query.order(sort==='name'?'name':'created_at',{ascending:sort!=='new'})
    .order('id').range(start,start+pageSize-1)
}

export function mountLibrary({account,thumbnail,edit,removed,renamed,login}){
  const page=el('library'),list=el('projectList'),search=el('librarySearch'),sort=el('librarySort')
  const status=el('libraryStatus'),more=el('moreCodes'),retry=el('libraryRetry')
  const create=el('newDynamic'),modal=el('dynamicDialog'),submit=el('dynamicSubmit')
  const target=el('dynamicTarget'),name=el('dynamicName'),errorText=el('dynamicError')
  function clearTargetError(){
    target.removeAttribute('aria-invalid')
    target.removeAttribute('aria-describedby')
    errorText.textContent=''
  }
  target.oninput=clearTargetError
  let pending
  const moderation=mountModeration(account,()=>load())
  function manage(owner,item){
    pending={owner,item}
    el('dynamicTitle').textContent=item?'Change destination':'New dynamic link'
    el('dynamicNameRow').hidden=name.disabled=!!item
    name.value=item?.name || ''
    target.value=item?.destination || ''
    clearTargetError()
    el('dynamicInfo').textContent=item?.suspended
      ? 'This code is suspended. Updating the destination will not restore it. Request review at contact@makeitqr.com.'
      : item
      ? 'All copies of "'+item.name+'" will show the new destination before visitors continue. No reprint needed.'
      : 'People will see makeitqr.com on the scan link, then check the website before continuing. Use public links only. Keep this project saved so the code works.'
    submit.textContent=item?'Save destination':'Create dynamic QR'
    modal.showModal()
    if(item) target.focus()
    else name.focus()
  }
  el('dynamicForm').onsubmit=async event=>{
    event.preventDefault()
    if(!pending || submit.disabled) return
    const action=pending,{owner,item}=action
    submit.disabled=true
    clearTargetError()
    try{
      let url
      try { url=destination(target.value) }
      catch(error){
        errorText.textContent=error.message
        target.setAttribute('aria-invalid','true')
        target.setAttribute('aria-describedby','dynamicError')
        target.focus()
        return
      }
      const title=name.value.trim()
      if(!item && !title) throw Error('Enter a project name.')
      const session=await account()
      if(action!==pending || !modal.open) return
      if(session.owner!==owner || !session.dynamic) throw Error('Reopen My QR Codes and try again.')
      const table=session.client.from('qr_projects')
      const query=item
        ? table.update({destination:url}).eq('id',item.id).eq('owner_id',owner).eq('destination_revision',item.destination_revision)
        : table.insert({name:title,project:{},destination:url})
      const {error,status:writeStatus}=await query.select('id').single()
      if(action!==pending) return
      if(error || writeStatus===429) throw Error(limitMessage(error,writeStatus) || 'Could not save. Refresh My QR Codes and check for changes before retrying.')
      modal.close()
      if(!item){search.value='';sort.value='new'}
      await load(false,item?.suspended?'Destination updated. The code remains suspended.':item?'Destination updated. Your QR code stays the same.':'Dynamic QR saved. Choose Edit to customise and download it.')
    }catch(error){
      if(action===pending) errorText.textContent=error.message
    }finally{submit.disabled=false}
  }
  let version=0,timer
  const oldArt=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting){
      oldArt.unobserve(entry.target)
      entry.target.loadArtwork?.()
    }
  }):null
  function cancel(){
    version++
    clearTimeout(timer)
    more.hidden=retry.hidden=true
    list.removeAttribute('aria-busy')
  }
  function hide(){
    moderation.hide()
    cancel()
    pending=null
    if(modal.open) modal.close()
    create.hidden=true
    oldArt?.disconnect()
    page.hidden=true
    list.replaceChildren()
    status.textContent=search.value=''
    sort.value='new'
  }
  function card(item,client,owner){
    const node=document.createElement('article')
    const button=(label,action)=>{
      const b=document.createElement('button')
      b.textContent=label
      b.setAttribute('aria-label',label+' '+item.name)
      b.onclick=async()=>{
        const current=version
        if(node.hasAttribute('aria-busy')) return
        node.setAttribute('aria-busy','true')
        try{await action(()=>current===version && node.isConnected)}
        catch(error){if(current===version) status.textContent=error.message}
        finally{node.removeAttribute('aria-busy')}
      }
      return b
    }
    const open=button('Edit',async valid=>{
      const {data,error}=await client.from('qr_projects').select('project,name').eq('owner_id',owner).eq('id',item.id).single()
      if(!valid()) return
      if(error) throw Error('Could not open this code. Refresh the page and try again.')
      await edit({...data,id:item.id},valid)
    })
    open.className='projectOpen'
    const image=document.createElement('img')
    image.alt=''
    image.loading='lazy'
    const title=document.createElement('strong'),meta=document.createElement('small')
    title.textContent=item.name
    const project=item
    const mode=project.mode==='art'?'AI QR':project.designer?'Designer':'Classic'
    meta.textContent=(project.draft?'Draft · ':'')+mode+' · '+date.format(new Date(item.created_at))
    const managed=project.fields?.url==='https://makeitqr.com/r/'+item.id
    if(managed) meta.textContent='Dynamic · '+mode
    const preview=document.createElement('span')
    preview.className='projectThumb'
    const locked=project.kind==='wifi' && project.fields?.security!=='nopass'
    if(locked) meta.textContent='Wi-Fi · Password required'
    const fallback=()=>{preview.textContent=locked?'Wi-Fi · Password required':project.draft?'Draft':'Open to preview'}
    function show(data){
      try{
        const src=thumbnail(data)
        if(!src) return fallback()
        image.onerror=fallback
        image.src=src
        preview.replaceChildren(image)
      }catch{fallback()}
    }
    if(project.uses_art && !project.thumb && !locked){
      // Only fetch artwork for older cards missing a stored thumbnail, when visible.
      fallback()
      preview.loadArtwork=async()=>{
        try{
          const {data,error}=await client.from('qr_projects').select('project').eq('owner_id',owner).eq('id',item.id).single()
          if(!error && node.isConnected && !page.hidden) show(data.project)
        }catch{ /* The project can still be opened manually. */ }
      }
      if(oldArt) oldArt.observe(preview)
      else queueMicrotask(preview.loadArtwork)
    }else show(project)
    const label=document.createElement('span')
    label.textContent='Edit'
    open.replaceChildren(preview,title,meta,label)
    const actions=document.createElement('div')
    const mutate=async(query,valid,done)=>{
      const {error}=await query.eq('id',item.id).eq('owner_id',owner).select('id').single()
      if(!valid()) return
      if(error) throw Error('Could not update this project. Try again.')
      done()
      await load()
    }
    actions.append(button('Rename',valid=>{
      const value=prompt('Project name',item.name)?.trim()
      if(!value || value===item.name) return
      if(value.length>100) throw Error('Use a name up to 100 characters.')
      return mutate(client.from('qr_projects').update({name:value}),valid,()=>renamed(item.id,value))
    }),button('Delete',valid=>{
      if(!confirm('Permanently delete "'+item.name+'" from your account?'+(managed?' All printed copies will stop working.':''))) return
      return mutate(client.from('qr_projects').delete(),valid,()=>removed(item.id))
    }))
    node.append(open)
    if(item.destination){
      const host=document.createElement('span')
      host.className='targetHost'
      try{host.textContent=new URL(destination(item.destination)).hostname}
      catch{host.textContent='Update invalid link'}
      const change=button('Change destination',()=>manage(owner,item))
      change.className='changeTarget'
      node.append(host,change)
      if(item.suspended){
        meta.textContent='Dynamic · Suspended'
        const note=document.createElement('span')
        note.className='targetHost'
        note.textContent='Scans paused. Request review at contact@makeitqr.com.'
        node.append(note)
      }
    }
    node.append(actions)
    return node
  }
  async function load(append=false,notice='',checkAdmin=false){
    cancel()
    const current=version
    if(!append){oldArt?.disconnect();list.replaceChildren()}
    const start=list.childElementCount,term=search.value.trim()
    status.textContent='Loading your codes…'
    list.setAttribute('aria-busy','true')
    try{
      const {client,owner,dynamic}=await account()
      if(current!==version) return
      if(!owner){
        status.textContent='Log in to see your saved QR codes.'
        login()
        return
      }
      if(checkAdmin) void moderation.show(client,owner)
      let result=await projectPage(client,owner,term,sort.value,start,dynamic)
      // Keep the original library available during a deploy or schema-cache refresh.
      if(dynamic && result.error && current===version){
        result=await projectPage(client,owner,term,sort.value,start)
        notice='Dynamic links are temporarily unavailable.'
        create.hidden=true
      }else if(current===version) create.hidden=!dynamic
      const {data,error,count}=result
      if(current!==version) return
      if(error) throw error
      create.onclick=()=>manage(owner)
      list.append(...data.map(item=>card(item,client,owner)))
      const total=list.childElementCount
      more.hidden=!data.length || total>=count
      status.textContent=total ? (total<count?total+' of ':'')+count+(count===1?' project':' projects')
        : term?'No projects match your search.':'No saved codes yet. Create a QR code and choose Save.'
      if(notice) status.textContent=notice
    }catch{
      if(current!==version) return
      status.textContent='Could not load your codes. Check your connection and try again.'
      retry.hidden=false
    }finally{
      if(current===version) list.removeAttribute('aria-busy')
    }
  }
  search.oninput=()=>{
    cancel()
    oldArt?.disconnect()
    list.replaceChildren()
    status.textContent='Searching…'
    timer=setTimeout(load,250)
  }
  sort.onchange=retry.onclick=()=>load()
  more.onclick=()=>load(true)
  return {hide,load,async show(){
    page.hidden=false
    el('libraryTitle').focus()
    moderation.hide()
    return load(false,'',true)
  }}
}
