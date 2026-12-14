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

// Keep one finished file per revision. Both saving and sharing run directly
// from the user's tap, without waiting for a canvas encode in the tap handler.
export function bindExport(link, size) {
  const el = id => document.getElementById(id)
  const tools = el('fileTools'), dialog = el('saveDialog'), note = el('saveNote')
  const preview = el('savePreview'), save = el('saveFile'), label = el('downloadLabel')
  const shareButtons = [el('sendDesign'),el('shareFile')]
  let job, timer, running = false
  function options() {
    if (!job?.url) return
    preview.src = job.url
    preview.hidden = false
    save.href = job.url
    save.download = job.name
    save.hidden = false
    save.textContent = 'Download '+job.format.toUpperCase()
    note.textContent = job.width ? job.width+' × '+job.width+' px · Press and hold the image to save it.' : 'SVG · Scalable vector file'
    if (!dialog.open) dialog.showModal()
  }
  el('otherSave').onclick = options
  for (const btn of shareButtons) btn.onclick = async()=>{
    if (!job?.files) return
    try { await navigator.share({files:job.files}) }
    catch (error) {
      if (error.name !== 'AbortError') {
        options()
        note.textContent = 'Sharing unavailable. Try Download or press and hold the image.'
      }
    }
  }
  link.onclick = e=>{
    if (!job?.url) { e.preventDefault(); return }
    job.clicked = true
    if (/FBAN|FBAV|Instagram|Messenger|; wv\)/i.test(navigator.userAgent)) options()
  }
  async function prepare(task) {
    if (task !== job) return
    if (running) { task.waiting = true; return }
    running = true
    try {
      const {blob,width} = await prepareExport(task.design,task.format,size,renderPNG)
      if (task !== job) return
      task.width = width
      task.url = URL.createObjectURL(blob)
      link.href = task.url
      link.download = task.name
      label.textContent = 'Download'
      link.removeAttribute('aria-disabled')
      link.removeAttribute('aria-busy')
      tools.hidden = false
      if (width && width < size) el('exportError').textContent = 'Device limit: PNG ready at '+width+' px.'
      if (navigator.share && navigator.canShare && typeof File === 'function') {
        try {
          const files = [new File([blob],task.name,{type:blob.type})]
          if (navigator.canShare({files})) {
            task.files = files
            for (const btn of shareButtons) btn.hidden = false
          }
        } catch { /* Direct download remains available. */ }
      }
    } catch {
      if (task !== job) return
      label.textContent = 'Download'
      link.removeAttribute('aria-busy')
      el('exportError').textContent = 'File creation failed. Try opening QR Studio in Safari or Chrome.'
    } finally {
      running = false
      if (job?.waiting && job !== task) prepare(job)
    }
  }
  return (design,format,prefix)=>{
    if (job && job.design === design && job.format === format && job.prefix === prefix) return
    clearTimeout(timer)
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
