import {destination} from './dynamic-url.js'

export function scanId(input){
  const match=/^(?:https:\/\/makeitqr\.com\/r\/)?([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i.exec(input.trim())
  return match?.[1].toLowerCase()
}

export function mountModeration(account,refresh){
  const el=id=>document.getElementById(id)
  const launch=el('moderateQR'),dialog=el('moderation'),code=el('reviewCode')
  const form=el('decisionForm'),status=el('reviewStatus'),apply=el('reviewApply')
  const reason=el('reviewReason'),confirm=el('reviewConfirm'),lookup=el('reviewLookup')
  let owner,review,version=0
  function clear(){
    version++
    review=null
    form.hidden=true
    confirm.checked=false
    status.textContent=el('reviewTarget').textContent=''
    lookup.disabled=apply.disabled=code.disabled=reason.disabled=confirm.disabled=false
  }
  function hide(){
    launch.hidden=true
    owner=null
    if(dialog.open) dialog.close()
    clear()
    code.value=''
  }
  async function show(client,user){
    hide()
    const current=version
    try{
      const {data,error}=await client.rpc('qr_is_admin')
      if(current===version && !error && data===true){
        owner=user
        launch.hidden=false
      }
    }catch{ /* Unavailable before migration. Keep the library usable. */ }
  }
  launch.onclick=()=>{
    clear()
    code.value=''
    dialog.showModal()
    code.focus()
  }
  dialog.onclose=()=>{clear();code.value=''}
  code.oninput=clear
  async function run(decision){
    const current=++version
    const id=scanId(code.value)
    const active=()=>version===current && dialog.open
    if(!id){status.textContent='Enter a MakeItQR scan link or code ID.';return}
    const record=review
    if(decision && (!record || id!==record.id || !confirm.checked || !reason.value)) return
    const selected=reason.value
    lookup.disabled=apply.disabled=code.disabled=reason.disabled=confirm.disabled=true
    status.textContent=decision?'Saving decision…':'Looking up code…'
    try{
      const session=await account()
      if(!active()) return
      if(!owner || session.owner!==owner) throw Error()
      const {data,error}=decision
        ? await session.client.rpc('qr_moderate',{p_code:id,p_revision:record.revision,
            p_suspend:!record.suspended,p_reason:selected})
        : await session.client.rpc('qr_review',{p_code:id})
      if(!active()) return
      if(error) throw error
      if(decision){
        clear()
        status.textContent=data===true
          ? (record.suspended?'Code restored. Existing copies work again.':'Code suspended. All copies have stopped redirecting.')
          : 'The code changed or was removed. Find it again to review the latest version.'
        lookup.focus()
        refresh()
        return
      }
      if(!data){status.textContent='No dynamic code found.';return}
      if(typeof data.suspended!=='boolean' || !Number.isInteger(data.revision)) throw Error()
      const paused=data.suspended
      status.textContent=paused?'Suspended. Reason: '+(data.reason||'Not recorded'):'Active'
      el('reviewTarget').textContent=data.destination
      if(paused){
        try{destination(data.destination)}
        catch{status.textContent='Suspended. The owner must correct the destination before restoration.';return}
      }
      review={id,revision:data.revision,suspended:paused}
      reason.replaceChildren(new Option('Select reason',''),...(paused?
        ['Issue resolved','Report dismissed']:['Phishing','Malware','Impersonation','Other abuse']).map(v=>new Option(v,v)))
      el('reviewImpact').textContent=paused?'Restoring will send every copy to this destination.':'Suspending stops every copy immediately. The project is kept.'
      apply.textContent=paused?'Restore code':'Suspend code'
      apply.dataset.action=paused?'restore':'suspend'
      form.hidden=false
    }catch{
      if(active()){
        clear()
        status.textContent='Could not confirm the result. Check your access and find the code again.'
      }
    }finally{
      if(active()) lookup.disabled=apply.disabled=code.disabled=reason.disabled=confirm.disabled=false
    }
  }
  el('reviewForm').onsubmit=e=>{e.preventDefault();clear();return run(false)}
  form.onsubmit=e=>{e.preventDefault();return run(true)}
  return {show,hide}
}
