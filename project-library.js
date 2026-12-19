const el=id=>document.getElementById(id)
const pageSize=12
// Don't download full-resolution photos and AI layers just to list projects.
const previewFields=['version','mode','draft','thumb','kind','designer','shape','motif','wrapper','position','extras','fields','logo']
const columns=['id','name','created_at','uses_art:project->art->useAI','base_design:project->art->baseDesign',
  ...previewFields.map(key=>key+':project->'+key)].join(',')
const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'})

export function projectPage(client,owner,term,sort,start){
  let query=client.from('qr_projects').select(columns,{count:'exact'}).eq('owner_id',owner)
  if(term) query=query.ilike('name','%'+term.replace(/[\\%_]/g,'\\$&')+'%')
  return query.order(sort==='name'?'name':'created_at',{ascending:sort!=='new'})
    .order('id').range(start,start+pageSize-1)
}

export function mountLibrary({account,thumbnail,edit,removed,renamed,login}){
  const page=el('library'),list=el('projectList'),search=el('librarySearch'),sort=el('librarySort')
  const status=el('libraryStatus'),more=el('moreCodes'),retry=el('libraryRetry')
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
    cancel()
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
      if(!confirm('Permanently delete "'+item.name+'" from your account?')) return
      return mutate(client.from('qr_projects').delete(),valid,()=>removed(item.id))
    }))
    node.append(open,actions)
    return node
  }
  async function load(append=false){
    cancel()
    const current=version
    if(!append){oldArt?.disconnect();list.replaceChildren()}
    const start=list.childElementCount,term=search.value.trim()
    status.textContent='Loading your codes…'
    list.setAttribute('aria-busy','true')
    try{
      const {client,owner}=await account()
      if(current!==version) return
      if(!owner){
        status.textContent='Log in to see your saved QR codes.'
        login()
        return
      }
      const {data,error,count}=await projectPage(client,owner,term,sort.value,start)
      if(current!==version) return
      if(error) throw error
      list.append(...data.map(item=>card(item,client,owner)))
      const total=list.childElementCount
      more.hidden=!data.length || total>=count
      status.textContent=total ? (total<count?total+' of ':'')+count+(count===1?' project':' projects')
        : term?'No projects match your search.':'No saved codes yet. Create a QR code and choose Save.'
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
  return {hide,load,show(){
    page.hidden=false
    el('libraryTitle').focus()
    return load()
  }}
}
