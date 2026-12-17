export async function prepareExport(design, format, size, render) {
  if (format === 'svg') return {blob:new Blob([design], {type:'image/svg+xml'})}
  for (const width of [size, size / 2, size / 4]) {
    let canvas
    try {
      canvas = await render(design, width)
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if (blob?.size) return {blob,width}
    } catch (error) {
      if (width === size / 4) throw error
    } finally {
      if (canvas) canvas.width = canvas.height = 0
    }
  }
  throw Error('PNG export failed')
}

export async function renderPNG(design, width) {
  if (typeof design === 'function') return design(width)
  // Rasterise the original vector at the requested size, including on a memory retry.
  const svg = design.replace(/width="[0-9]+" height="[0-9]+"/, 'width="'+width+'" height="'+width+'"')
  const image = new Image()
  await new Promise((resolve,reject)=>{
    image.onload = resolve
    image.onerror = reject
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = width
  try {
    canvas.getContext('2d').drawImage(image,0,0,width,width)
    return canvas
  } catch (error) {
    canvas.width = canvas.height = 0
    throw error
  }
}

export function appBrowser(ua, origin) {
  if (!/FBAN|FBAV|FB_IAB|Instagram|Messenger|; wv\)/i.test(ua)) return null
  const android = /Android/i.test(ua)
  const browser = android ? 'Chrome' : 'your browser'
  // Never pass QR content, authentication fragments or tracking parameters to another app.
  const chrome = android && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)
    ? 'intent://'+origin.slice(8)+'/#Intent;scheme=https;package=com.android.chrome;end' : ''
  return {chrome, advice:'Downloads may be blocked here. Before editing, tap ⋯ and open in '+browser+'.'}
}

export async function temporaryFile(blob,signal) {
  const path = '/.netlify/functions/download'
  if (blob.size>4000000) throw Error('size')
  const response = await fetch(path,{method:'POST',body:blob,signal,headers:{'X-QR-Export':'1'},redirect:'error'})
  if (!response.ok) throw Error('upload')
  const {id} = await response.json()
  if (!/^\d{13}-[a-f0-9]{64}\.(png|svg)$/.test(id)) throw Error('link')
  return location.origin+path+'?id='+id
}

// Keep one finished file per revision. Both saving and sharing run directly
// from the user's tap, without waiting for a canvas encode in the tap handler.
export function bindExport(link, size, onReady) {
  const el = id => document.getElementById(id)
  const tools = el('fileTools'), dialog = el('saveDialog'), note = el('saveNote')
  const preview = el('savePreview'), save = el('saveFile'), label = el('downloadLabel')
  const shareButtons = [el('sendDesign'),el('shareFile')]
  const embedded = appBrowser(navigator.userAgent,globalThis.location?.origin)
  const online = embedded && globalThis.location?.protocol==='https:'
  const copy = el('copyPNG')
  if (online) {
    el('appBrowser').hidden = false
    el('appAdvice').textContent = 'Download uploads the file for 5 minutes. For private codes, use Save options.'
    el('privacyNote').textContent = 'Anyone with the temporary link can download the file.'
    el('browserHelp').textContent = 'To keep your file local, press and hold the image or use the options above.'
  } else if (embedded) {
    el('appBrowser').hidden = false
    el('appAdvice').textContent = embedded.advice
    if (embedded.chrome) {
      el('openChrome').href = embedded.chrome
      el('openChrome').hidden = false
    }
    el('browserHelp').textContent = 'If saving is unavailable, tap ⋯ and open in your browser. You’ll need to recreate the design there.'
    el('otherSave').hidden = true
  }
  copy.onclick = async()=>{
    const task = job
    if (!task?.blob) return
    try {
      await navigator.clipboard.write([new ClipboardItem({'image/png':task.blob})])
      if (job === task) note.textContent = 'Image copied. Paste it into a chat or another app.'
    } catch {
      if (job === task) note.textContent = 'Copy unavailable. Press and hold the image to see save options.'
    }
  }
  let job, timer, running = false
  el('copyLink').onclick = async()=>{
    const task = job
    if (!task?.remote) return
    try {
      await navigator.clipboard.writeText(task.remote)
      if (task===job) note.textContent = 'Link copied. Paste it in your browser to download.'
    } catch {
      if (task!==job) return
      const field = el('manualLink')
      field.value = task.remote
      field.hidden = false
      field.select()
    }
  }
  async function downloadOnline(task) {
    if (task.controller) return
    task.controller = new AbortController()
    const timeout = setTimeout(()=>task.controller?.abort(),25000)
    label.textContent = 'Sending…'
    link.setAttribute('aria-busy','true')
    try {
      if (!task.remote || Date.now()>=task.refreshAt) {
        const start = Date.now()
        let file = task.blob
        task.sentWidth = task.width
        while (file.size>4000000 && task.sentWidth>1024) {
          const smaller = await prepareExport(task.design,'png',task.sentWidth/2,renderPNG)
          if (task!==job) return
          task.sentWidth = smaller.width
          file = smaller.blob
        }
        const url = await temporaryFile(file,task.controller.signal)
        if (task!==job) return
        task.remote = url
        task.refreshAt = start+270000
      }
      if (task!==job) return
      // Let the browser handle the attachment. Keep recovery behind a separate tap.
      save.href = task.remote
      save.download = task.name
      link.href = task.remote
      el('otherSave').textContent = 'Download help'
      if (task.sentWidth<task.width) el('exportError').textContent = 'Large image resized to '+task.sentWidth+' px.'
      save.click()
    } catch (error) {
      if (task!==job) return
      options()
      note.textContent = error.message==='size' ? 'Over 4 MB. Use Share or press and hold the image.' :
        'Could not create the link. Try Download again or press and hold the image.'
    } finally {
      clearTimeout(timeout)
      task.controller = null
      if (task===job) {
        label.textContent = 'Download'
        link.removeAttribute('aria-busy')
      }
    }
  }
  function options(remote=false) {
    if (!job?.url) return
    const direct = remote===true && !!job.remote
    el('copyLink').hidden = !direct
    el('manualLink').hidden = true
    const chrome = el('chromeFile')
    chrome.hidden = !direct || !embedded?.chrome
    if (!chrome.hidden) chrome.href = embedded.chrome.replace('/#Intent',job.remote.slice(location.origin.length)+'#Intent')
    preview.src = job.url
    preview.hidden = false
    save.href = direct ? job.remote : job.url
    save.download = job.name
    save.hidden = !direct && !!embedded && !!job.width
    copy.hidden = !job.width || !navigator.clipboard?.write || typeof ClipboardItem !== 'function'
    save.textContent = 'Download '+job.format.toUpperCase()
    note.textContent = job.width ? job.width+' × '+job.width+' px · Press and hold the image to save it.' : 'SVG · Scalable vector file'
    if (online) el('browserHelp').textContent = direct ?
      'Anyone with this link can download the file for 5 minutes from creation. Close this window and tap Download again for a new link after expiry.' :
      'These save options work locally. Press and hold the image to see more options.'
    if (direct) note.textContent = (job.sentWidth<job.width ? 'Large image resized to '+job.sentWidth+' px. ' : '')+
      'If nothing downloads, tap the button below or copy the link into your browser.'
    if (!dialog.open) dialog.showModal()
  }
  el('otherSave').onclick = ()=>options(!!job?.remote && Date.now()<job.refreshAt)
  async function share() {
    if (!job?.files) return
    try { await navigator.share({files:job.files}) }
    catch (error) {
      if (error.name !== 'AbortError') {
        options()
        note.textContent = 'Sharing unavailable. Press and hold the image to see save options.'
      }
    }
  }
  for (const btn of shareButtons) btn.onclick = share
  link.onclick = e=>{
    if (!job?.url) { e.preventDefault(); return }
    if (embedded) {
      if (online && job.remote && Date.now()<job.refreshAt) return
      e.preventDefault()
      if (online) downloadOnline(job)
      else if (job.files) share()
      else options()
      return
    }
    job.clicked = true
  }
  async function prepare(task) {
    if (task !== job) return
    if (running) { task.waiting = true; return }
    running = true
    try {
      const {blob,width} = await prepareExport(task.design,task.format,size,renderPNG)
      if (task !== job) return
      task.width = width
      task.blob = blob
      task.url = URL.createObjectURL(blob)
      link.href = task.url
      link.download = task.name
      onReady?.(task.design,task.url)
      label.textContent = 'Download'
      link.removeAttribute('aria-disabled')
      link.removeAttribute('aria-busy')
      tools.hidden = !!embedded && !online
      if (width && width < size) el('exportError').textContent = 'Device limit: PNG ready at '+width+' px.'
      if (navigator.share && navigator.canShare && typeof File === 'function') {
        try {
          const files = [new File([blob],task.name,{type:blob.type})]
          if (navigator.canShare({files})) {
            task.files = files
            for (const btn of shareButtons) btn.hidden = false
            if (embedded) tools.hidden = el('otherSave').hidden = false
          }
        } catch { /* Direct download remains available. */ }
      }
      if (embedded && !online) {
        label.textContent = task.files ? 'Share' : 'Save options'
        el('sendDesign').hidden = true
        el('otherSave').hidden = !task.files
      }
    } catch {
      if (task !== job) return
      label.textContent = 'Download'
      link.removeAttribute('aria-busy')
      el('exportError').textContent = 'File creation failed. Try opening MakeItQR in Safari or Chrome.'
    } finally {
      running = false
      if (job?.waiting && job !== task) prepare(job)
    }
  }
  return (design,format,prefix)=>{
    if (job && job.design === design && job.format === format && job.prefix === prefix) return
    clearTimeout(timer)
    job?.controller?.abort()
    el('otherSave').textContent = 'Save options'
    el('manualLink').value = ''
    el('chromeFile').removeAttribute('href')
    if (dialog.open) dialog.close()
    if (job?.url) {
      const old = job.url
      if (job.clicked) setTimeout(()=>URL.revokeObjectURL(old),60000)
      else URL.revokeObjectURL(old)
    }
    for (const a of [link,save]) a.removeAttribute('href')
    preview.removeAttribute('src')
    for (const btn of shareButtons) btn.hidden = true
    tools.hidden = true
    link.setAttribute('aria-disabled','true')
    link.setAttribute('aria-busy',String(!!design))
    label.textContent = design ? 'Preparing…' : 'Download'
    job = design ? {design,format,prefix,name:prefix+'.'+format} : null
    if (job) timer = setTimeout(prepare,format==='svg'?0:400,job)
  }
}
