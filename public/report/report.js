// Only an opaque ID and predefined choices can enter the draft.
export function reportDraft(input,reason,when){
  const id=/^(?:https:\/\/makeitqr\.com\/r\/)?([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/?$/i.exec(input.trim())?.[1]
  if(!id || !['Phishing','Malware','Impersonation','Other abuse'].includes(reason) ||
    !['Within the last hour','Within the last 24 hours','Within the last week','Earlier or unsure'].includes(when)) return
  const body=['MakeItQR abuse report','Code ID: '+id.toLowerCase(),'Reason: '+reason,'Observed: '+when].join('\r\n')
  return {body,href:'mailto:contact@makeitqr.com?subject=MakeItQR%20abuse%20report&body='+encodeURIComponent(body)}
}

export function setupReport(doc){
  const get=selector=>doc.querySelector(selector)
  const form=get('form'),code=get('#code'),problem=get('#problem'),section=get('section')
  const output=get('textarea'),link=get('.action'),status=get('[role=status]')
  const fragment=doc.location?.hash.slice(1)
  if(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(fragment)){
    code.value=fragment
    get('#hint').textContent='We filled in the code ID from the QR preview. You don’t need to scan again.'
  }
  function reset(){
    section.hidden=true
    link.removeAttribute('href')
    output.value=status.textContent=problem.textContent=''
    code.removeAttribute('aria-invalid')
  }
  form.oninput=reset
  form.onsubmit=event=>{
    event.preventDefault()
    reset()
    const draft=reportDraft(code.value,get('#reason').value,get('#when').value)
    if(!draft){
      problem.textContent='Enter the code ID or the full https://makeitqr.com/r/ link without extra parameters.'
      code.setAttribute('aria-invalid','true')
      code.focus()
      return
    }
    output.value=draft.body
    link.href=draft.href
    section.hidden=false
    get('#review').focus()
  }
  get('.copy').onclick=async()=>{
    const text=output.value
    try{
      await navigator.clipboard.writeText(text)
      if(output.value===text) status.textContent='Copied. Paste into your email to send.'
    }catch{
      if(output.value!==text) return
      output.focus()
      output.select()
      status.textContent='Select Copy on your device.'
    }
  }
  form.hidden=false
}
if(typeof document!=='undefined') setupReport(document)
