import {artworkHistory} from './artwork-history.js'
import {verifiedArt,readComposite,scanArt} from './scan-art.js'
import {frameBrief} from './art-intent.js'
import {signTheme} from './sign-theme.js'
import {bindExport} from './export.js'
import {setupApp} from './install.js'
import {configureWallet,openWallet,hasCredits,refreshWallet,token} from './wallet.js'
import { payload, makeSVG, colourWarning } from './qr.js'
import { encodeArt, composeArt, locateSign, fitToSign } from './art.js'
import { designQR, designForFrame, shapes, tile, logoColours, darkInk } from './designer.js'
import { addPictures } from './motifs.js'
import { wraps, themes } from './wraps.js'
import violet from './violet.webp?inline'
import { registerViolet, registerFrames, examples, exampleSettings } from './showcase.js'
import { mountHome } from './home.js'
import { mountProjects, projectData } from './projects.js'
import { artControls, captureImage, smallPreview, decodeArt } from './project-art.js'
import { describe } from './brief.js'
const icons = {
  contact:'M2 4h20v16H2zM11 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M5 17q3-6 7 0M15 9h4m-4 5h4',
  phone:'M7 3H4q-2 0-1 5 3 10 13 13 5 1 5-1v-4l-5-2-2 2q-4-2-6-6l2-2z',
  sms:'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
  chat:'M4 16a9.5 9.5 0 1 1 4 4l-6 2zM9 8q0 6 7 7M9 8l1 2m6 5-2-1',
  pin:'M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
  social:'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 11l7-5M8 13l7 5',
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14v3h3m4-3v3m-7 4h3m4-1v1',
  brush:'M9 13 18 3q3-2 3 2L11 16M11 16Q11 22 2 21c3-2 0-8 7-8z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3q-2 1-2 2.7m0 3h.01',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  close:'M6 6l12 12M6 18 18 6',
  heart:'M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13z',
  star:'M12 2l3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.3l7-.9z',
  paw:'M5 18c0-2 4-7 7-7s7 5 7 7c0 5-5 2-7 2s-7 3-7-2zM6 10a2 2.5 0 1 1-4 0 2 2.5 0 1 1 4 0M11 5a2 2.5 0 1 1-4 0 2 2.5 0 1 1 4 0M17 5a2 2.5 0 1 1-4 0 2 2.5 0 1 1 4 0M22 10a2 2.5 0 1 1-4 0 2 2.5 0 1 1 4 0',
  spark:'M10 4l2.5 6.5L19 13l-6.5 2.5L10 22l-2.5-6.5L1 13l6.5-2.5zM19 2v6m-3-3h6',
  shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
  moon:'M21 14A9.4 9.4 0 0 1 10 3 9.5 9.5 0 1 0 21 14z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 1 0 7 7l2-2',
  text:'M5 7V4h14v3M12 4v16m-4 0h8',
  email:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M2 6l10 7 10-7',
  wifi:'M2 8q10-9 20 0M5 12q7-6 14 0M8 16q4-3.5 8 0M12 20h.1',
  upload:'M12 16V3M6 9l6-6 6 6M3 15v6h18v-6',
  download:'M12 3v12m-6-6 6 6 6-6M3 15v6h18v-6',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2'
}
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon))
const byId = id => document.getElementById(id)
if (document.querySelector('link[rel="manifest"]')) setupApp()
const form = byId('editor')
const cornerNames = ['Top left','Top right','Bottom left']
byId('eyeRows').innerHTML = cornerNames.map((name,i)=>`
  <div class="pair"><label>${name}<select name="eye${i}"><option value="">Match shape</option><option>Square</option><option>Soft</option><option>Round</option></select></label>
  <div><label class="check"><input type="checkbox" name="override${i}">Custom ink</label>
  <label class="colour" hidden><input type="color" aria-label="${name} colour" name="ink${i}" value="#101828"><output></output></label></div></div>`).join('')
const preview = byId('preview')
const download = byId('download')
const status = byId('status')
const file = byId('file')
const kindPicker = byId('kind')
const panelButtons = [...byId('panels').children]
const wideEditor = matchMedia('(min-width: 1000px)')
const fullDesigner = matchMedia('(min-width: 1200px)')
let panel = 'content'
function arrangeEditor() {
  // Keep the controls in keyboard order when content stays above the design tools.
  byId('basics').insertBefore(byId('panels'), byId(wideEditor.matches ? 'standard' : 'contentFields'))
  if (fullDesigner.matches) byId('basics').append(byId('aiAssets'))
  else byId('creative').insertBefore(byId('aiAssets'), byId('signStyleRow'))
  showPanel(panel)
}
wideEditor.addEventListener('change', arrangeEditor)
fullDesigner.addEventListener('change', arrangeEditor)
function showPanel(next) {
  const expanded = designer && fullDesigner.matches
  const pages = artistic
    ? (qrMode()==='upload' ? [] : ['content'])
    : designer ? ['content','style','pattern','frames'] : ['content','style']
  panel = pages.includes(next) ? next : pages[0]
  const pinned = wideEditor.matches && pages.includes('content')
  const choices = pinned ? pages.slice(1) : pages
  if (pinned && panel === 'content' && choices.length) panel = choices[0]
  byId('panels').hidden = expanded || choices.length < 2
  for (const button of panelButtons) {
    button.hidden = !choices.includes(button.dataset.panel)
    button.setAttribute('aria-pressed', button.dataset.panel === panel)
  }
  byId('contentFields').hidden = !pinned && panel !== 'content'
  byId('creative').hidden = !artistic
  byId('aiAssets').hidden = !artistic
  byId('standard').hidden = !expanded && panel !== 'style'
  byId('decorations').hidden = !designer
  byId('patternPanel').hidden = !expanded && panel !== 'pattern'
  byId('pack').hidden = !expanded && panel !== 'frames'
  byId('gallery').hidden = artistic || (designer && !expanded && panel !== 'style')
}
for (const button of panelButtons) button.onclick = () => showPanel(button.dataset.panel)
let kind = 'link'
let logo = ''
const exportSize = 4096
const syncExport = bindExport(download, exportSize, (design,url) => {
  // Keep the quick editing preview until the final, scan-checked PNG is ready.
  if (typeof design!=='function' || design!==current) return
  preview.src=url
  if (byId('viewer').open) byId('largeQR').src=url
})
let current = ''
let loading = false
let revision = 0
let artistic = false
let designer = false
let motif = 'Butterfly'
let symbolScale = 1
const frameTheme = byId('frameTheme')
registerViolet(violet)
const frameFiles=import.meta.glob('./artwork/frames/*.webp',{eager:true,query:'?inline',import:'default'})
registerFrames(name=>frameFiles['./artwork/frames/'+name+'.webp'])
for (const name of Object.keys(themes)) frameTheme.add(new Option(name,name))
let extras = {}
function showFrames(selectFirst=false) {
  extras = {}
  const items = Object.entries(themes[frameTheme.value])
  byId('wrappers').replaceChildren(...items.map(([name,{art}],index)=>{
    const label = document.createElement('label')
    label.innerHTML = `<input type="radio" name="wrapper" value="${name}"><svg viewBox="0 0 600 600" aria-hidden="true">${art}</svg>${name}`
    label.firstElementChild.checked = selectFirst && index===0
    return label
  }))
}
showFrames()
frameTheme.onchange = () => {editProject(true);showFrames(true);update()}
byId('noWrap').onclick = () => {showFrames();update()}
addPictures(byId('motifs'))
const originPosition = () => ({x:0,y:0,scale:1})
let motifPosition = originPosition()
let photoPosition = originPosition()
let logoPosition = originPosition()
let signPosition = null, initialSign = null
let frameImage=null, importedQR=null
// The AI editor starts with the live vector project until a new result is selected.
let baseDesign=false, useAI=false
const historyNotice=text=>{byId('historyNotice').textContent=text}
const library=artworkHistory(historyNotice)
let tiles=new Map()
function rememberSelection(){
  library.select(useAI && !importedQR && artwork===generated ? generated?.historyId : null)
}
function drawHistory(){
  const list=byId('historyTiles')
  list.hidden=!tiles.size
  list.replaceChildren()
  for (const {id,thumb,created} of [...tiles.values()].sort((a,b)=>b.created-a.created)) {
    const card=document.createElement('div')
    const when=new Date(created).toLocaleString()
    const open=document.createElement('button')
    open.dataset.restore=id
    open.type='button'
    open.title='Restore '+when
    const img=document.createElement('img')
    img.alt=open.title
    img.src=thumb
    open.append(img)
    open.onclick=()=>restoreArtwork(id)
    const remove=document.createElement('button')
    remove.type='button'
    remove.textContent='×'
    remove.title='Delete artwork'
    remove.setAttribute('aria-label','Delete artwork from '+when)
    remove.onclick=async()=>{
      if (busy || !window.confirm('Delete this artwork from AI history?')) return
      try {
        await library.remove(id)
        if (generated?.historyId===id) delete generated.historyId
        drawHistory()
        update()
      } catch { historyNotice('Could not delete artwork. Try again.') }
    }
    card.append(open,remove)
    list.append(card)
  }
}
function restoreArtwork(id){
  if (busy || (aiResult() && !importedQR && artwork===generated && generated?.historyId===id)) return
  return runArt(async()=>{
    const row=await library.load(id)
    if (!row) throw Error('This artwork is no longer available in this browser.')
    return {...row,saved:true,generated:true}
  })
}
async function initHistory(){
  const initialJob=job
  const active=library.active()
  tiles=await library.list()
  drawHistory()
  if (active && tiles.has(active) && job===initialJob && !busy && library.active()===active)
    restoreArtwork(active)
}
const aiResult=()=> (artistic || designer) && useAI
const editingFrame=()=>designer && qrMode()==='style'
const designVisible=()=>editingFrame() || (!useAI && (designer || (artistic && baseDesign)))
const qrMode=()=>!aiResult()?'project':importedQR?'upload':frameImage?'style':'art'
const showingSign = () => aiResult() && !!initialSign
const positionForMode = () => showingSign() ? signPosition : aiResult() ? photoPosition : designVisible() && motif !== 'None' ? motifPosition : logoPosition
const motifs = document.querySelectorAll('[data-motif]')
for (const button of motifs) button.onclick = () => {
  motif = button.dataset.motif
  motifPosition = originPosition()
  update()
}
let shape = shapes[0]
let activeMask = 0
const mask = byId('mask')
for (let i=0; i<8; i++) mask.add(new Option('Pattern ' + (i+1), i))
mask.onchange = () => { editProject(); update() }
byId('shuffle').onclick = () => {
  editProject()
  mask.value = String((activeMask+1)%8)
  update()
}
for (const name of shapes) {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.shape = name
  const points = [[0,0],[2,0],[0,1],[1,1],[1,2],[2,2]]
  const has = (x,y) => points.some(([u,v]) => u===x && v===y)
  const path = points.map(([x,y]) => tile(name,x,y,has)).join('')
  button.innerHTML = `<svg viewBox="0 0 3 3" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>${name}`
  button.onclick = () => { shape = name; update() }
  byId('shapes').append(button)
}
let artwork = null
let style = 'colour'
let reference = ''
let sourcePhoto = null
let generated = null
let ready = false, paid = false
let owner = false, signedIn = false, serviceCheck = 0
let busy = false
let job = 0
const endpoint = '/.netlify/functions/art'
const generate = byId('generate')
const promptField = byId('prompt')

const shortcuts = document.querySelectorAll('#quickPrompts button')
function syncPrompts() {
  const lines = promptField.value.split('\n')
  byId('promptLimit').hidden = true
  for (const button of shortcuts) {
    button.setAttribute('aria-pressed', lines.includes(button.dataset.prompt))
  }
}
for (const button of shortcuts) {
  button.onclick = () => {
    const text = promptField.value
    const instruction = button.dataset.prompt
    const lines = text.split('\n')
    const next = lines.includes(instruction)
      ? lines.filter(line => line !== instruction).join('\n')
      : text + (text && !text.endsWith('\n') ? '\n' : '') + instruction
    if (next.length > promptField.maxLength) {
      byId('promptLimit').hidden = false
      return
    }
    promptField.value = next
    promptField.scrollTop = promptField.scrollHeight
    syncPrompts()
    controls()
  }
}
promptField.addEventListener('input',()=>{syncPrompts();controls()})
syncPrompts()
const photo = byId('photo')
const method = byId('method')
for (const el of [byId('corner'),byId('detail'),byId('balance'),byId('invert')]) el.oninput = update
method.onchange = byId('fit').onchange = () => {
  photoPosition = originPosition()
  update()
}
const framed = () => aiResult() && qrMode()==='art' && !showingSign() && ['clear','corner'].includes(method.value)

function setFrame(image,bounds,qrStyle='',preferDesigner=false) {
  const picker=byId('signStyle')
  picker.querySelector('[data-brief]')?.remove()
  picker.value='plain'
  const theme=qrStyle && signTheme(qrStyle)
  if (theme) {
    const label=[theme.motif,theme.snow && 'Snowflakes',theme.colour].filter(Boolean).join(' + ')
    const option=new Option('From prompt: '+label,qrStyle)
    option.dataset.brief='true'
    picker.add(option)
    option.selected=true
  } else if (qrStyle && !/plain|classic|standard|klasycz|zwyk/i.test(qrStyle)) {
    byId('artError').textContent='This motif is unavailable. Choose another QR style below.'
  }
  if (image && preferDesigner) {
    picker.value='designer'
    const selected=form.querySelector('[name=wrapper]:checked')
    if (selected) selected.checked=false
  }
  if (image!==frameImage || bounds!==initialSign) signPosition=bounds && {...bounds}
  frameImage=image
  initialSign=bounds
}

function aiLayout() {
  const customStyle = editingFrame() && byId('signStyle').value!=='designer'
  byId('frameStyleHint').hidden=!customStyle
  byId('layouts').hidden=!designVisible()
  byId('artError').hidden=!artistic && !designer
  byId('artLibrary').hidden=!artistic && !designer
  for (const tile of byId('historyTiles').querySelectorAll('[data-restore]'))
    tile.setAttribute('aria-pressed',String(aiResult() && !importedQR && artwork===generated && tile.dataset.restore===generated?.historyId))
  byId('restoreResult').hidden=useAI || !(artwork || importedQR)
  byId('signStyleRow').hidden=qrMode()!=='style'
  byId('removeQR').hidden=!importedQR
  showPanel(panel)
  download.lastElementChild.textContent=showingSign()?'framed QR':'QR code'
  byId('result').querySelector('.exports').hidden=aiResult()
  const format=byId('format')
  if (format.disabled!==aiResult()) {
    if (aiResult()) oldFormat=format.value
    format.disabled=aiResult()
    format.value=aiResult()?'PNG':oldFormat
  }
  document.body.classList.toggle('raster',aiResult())
}
const styles = document.querySelectorAll('[data-style]')
const content = () => payload(kind, Object.fromEntries(new FormData(form)))

byId('theme').onclick = event => {
  const dark = document.documentElement.classList.toggle('dark')
  event.currentTarget.setAttribute('aria-pressed', dark)
  event.currentTarget.innerHTML = icon(dark ? 'sun' : 'moon')
}

// Reuse the vector while the frame is moved or resized.
let frameVector
function designerImage(svg) {
  if (frameVector?.svg !== svg) {
    const image = new Image()
    frameVector = {svg,image,ready:false}
    image.onload = image.onerror = () => {
      if (frameVector?.image !== image) return
      frameVector.ready=true
      if (qrMode()==='style' && byId('signStyle').value==='designer') update()
    }
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  }
  const {image} = frameVector
  if (!frameVector.ready) return null
  if (!image.naturalWidth) throw Error('Could not load the Designer QR. Check your design or select Classic.')
  return image
}

function update() {
  aiLayout()
  byId('scanStatus').textContent = 'Test with a phone before printing.'
  const fields = Object.fromEntries(new FormData(form))
  fields.extras = extras
  byId('cornerInkRow').hidden = fields.cornerMode!=='Custom'
  byId('captionRow').hidden = fields.caption!=='Custom'
  cornerNames.forEach((_,i)=>form.elements['ink'+i].parentElement.hidden=!fields['override'+i])
  byId('socialLink').textContent = ''
  byId('paymentHost').textContent = ''
  const picture = designVisible() && motif !== 'None'
  symbolScale = 1
  byId('wrapHint').hidden = !wraps[fields.wrapper]
  byId('noWrap').setAttribute('aria-pressed',!fields.wrapper && !editingFrame())
  const position = positionForMode()
  byId('logoArea').hidden = byId('shapes').hidden = picture
  byId('motifHint').hidden = !picture
  for (const button of motifs) button.setAttribute('aria-pressed',button.dataset.motif === motif)
  byId('accentRow').hidden = !picture
  const motifInk = picture ? fields.accent : fields.ink
  byId('colourHint').textContent = artistic ? '' : colourWarning(fields.ink, fields.paper, motifInk)
  if (designer && cornerNames.some((_,i)=>{
    const ink = fields['override'+i] ? fields['ink'+i] : fields.cornerMode==='Custom' && fields.cornerInk
    return ink && colourWarning(ink,fields.paper)
  })) byId('colourHint').textContent = 'Low corner contrast. Choose a darker marker colour or a lighter background.'
  for (const button of byId('shapes').children)
    button.setAttribute('aria-pressed', button.dataset.shape === shape)
  byId('passwordRow').hidden = fields.security === 'nopass'
  document.querySelectorAll('.colour input').forEach(input => {
    input.nextElementSibling.textContent = input.value.toUpperCase()
  })
  byId('error').textContent = byId('exportError').textContent = ''
  current = ''
  byId('variations').hidden = true
  const sign = !!showingSign()
  preview.classList.toggle('cutout',sign || (designVisible() && !!wraps[fields.wrapper]))
  method.parentElement.hidden = qrMode()!=='art'
  const full = sign && signPosition.scale >= initialSign.scale
  byId('dragTip').textContent = full ? 'Maximum fit. Reduce the size to move the QR.' : sign ? 'Drag the QR inside the card.' : 'Drag the image or use the arrow keys.'
  byId('centre').textContent = sign ? 'Reset position' : 'Centre'
  byId('tuning').hidden = qrMode()!=='art' || method.value !== 'shape'
  byId('cropOptions').hidden = !framed()
  byId('cornerRow').hidden = method.value !== 'corner'
  byId('photoTuning').hidden = qrMode()!=='art' || method.value !== 'clear' || style === 'bold'
  byId('visibilityValue').textContent = byId('visibility').value+'%'
  try {
    const value = qrMode()==='upload' ? '' : payload(kind, fields)
    if (kind==='payment' && value) byId('paymentHost').textContent='Opens '+new URL(value).hostname+' · Check the recipient before printing.'
    if (kind==='social') byId('socialLink').textContent = value
    if (aiResult()) {
      const upload = qrMode()==='upload', art = qrMode()==='art'
      const available = upload ? !!importedQR : !art || !!artwork
      const designed = sign && !upload && byId('signStyle').value==='designer'
      const symbol = designed ? designForFrame(value || 'https://example.com/', {
        ...fields, shape, motif, position:motif==='None' ? logoPosition : motifPosition
      }, exportSize, logo) : null
      if (symbol) activeMask=symbol.qr.maskPattern
      const modules = symbol ? symbol.qr.modules.size : value ? encodeArt(value).modules.size : 33
      if (available) {
        const settings = {
          mode:method.value, sign:!art, prompt:byId('signStyle').value,
          position:art ? photoPosition : originPosition(),
          visibility:Number(byId('visibility').value), fit:byId('fit').value, corner:byId('corner').value,
          onCrop:({x,y}) => Object.assign(photoPosition,{x,y}),
          detail:byId('detail').value, balance:byId('balance').value, invert:byId('invert').checked
        }
        const vector = designed ? designerImage(symbol.svg) : null
        if (designed && !vector) {
          status.classList.remove('live')
          status.textContent='Loading'
          byId('zoom').disabled=true
          syncExport(null,'png','framed-qr')
          return
        }
        const layer = vector ? {upload:vector} : upload ? {upload:importedQR} : {value:value || 'https://example.com/',image:art ? artwork : null,style,settings}
        const frame=sign ? frameImage : null
        const pos=sign ? {...signPosition} : null, bounds=initialSign
        const render = (width,strong=false) => {
          const code=strong ? {...layer,style:'bold',settings:{...settings,safeMargin:true}} : layer
          return composeArt(frame,pos,width,code,bounds)
        }
        // Small cards still need several pixels per module in the preview.
        const previewWidth=sign && available && !upload && !art
          ? Math.min(exportSize,Math.max(1024,Math.ceil((Math.max(33,modules)+2)*4.1/pos.scale)))
          : 1024
        const sample=render(previewWidth)
        try { preview.src=sample.toDataURL('image/png') }
        finally { sample.width=sample.height=0 }
        if (value || upload) current = designed && loading ? null : render
        preview.alt = current ? 'Your QR code' : 'Sample QR code'
        preview.hidden = false
        byId('variations').hidden = upload
        byId('variations').querySelector('[role=group]').hidden = designed
        status.textContent = upload ? 'Imported' : value ? 'Pixel check' : 'Sample'
        const expected=upload ? importedQR?.decodedText : value
        if (expected && current) {
          status.textContent='Checking scan'
          byId('scanStatus').textContent='Checking the final PNG.'
          current = function checkedExport(width) {
            function report(score,strong) {
              if (current!==checkedExport) return
              status.textContent=score===2 ? (strong?'Scan improved':'Scan matched') : 'Check scan'
              status.classList.toggle('live',score===2)
              byId('scanStatus').textContent=(strong?'Applied stronger contrast. ':'')+
                (score===2?'Both scan tests matched. Test with a phone before printing.':
                 score===1?'Small scan failed. Enlarge the QR before printing.':
                 'Scan failed. Try a larger QR or Photo + corner QR.')
            }
            if (upload || designed) {
              const canvas=render(width)
              report(scanArt(canvas,expected),false)
              return canvas
            }
            return verifiedArt(strong=>render(width,strong),expected,report)
          }
        } else if (upload) byId('scanStatus').textContent='Imported QR. Check the destination with your phone.'
      } else {
        preview.hidden = true
        byId('empty').textContent = upload ? 'Choose a QR image' : 'Choose a photo or generate artwork'
        status.textContent = 'Waiting'
      }
    } else {
      const text = value || 'https://example.com/'
      const size = exportSize
      let svg
      if (designVisible()) {
        const design = designQR(text, {...fields, shape, motif, position}, size, logo)
        activeMask = design.qr.maskPattern
        symbolScale = design.symbolScale
        if (wraps[fields.wrapper]) {
          const cell = size*symbolScale/(design.qr.modules.size+2*design.offset)
          byId('wrapHint').textContent = cell<4 && byId('format').value==='PNG'
            ? 'Small QR details. Choose SVG for printing.'
            : fields.wrapper==='Violet' || frameTheme.value==='AI frames' ? 'Test the printed size with a phone.' : 'Transparent background. Test the printed size with a phone.'
        }
        svg = design.svg
      } else svg = makeSVG(text, fields.ink, fields.paper, size, logo, position)
      if (value && !loading) current = svg
      preview.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('width="4096" height="4096"','width="1024" height="1024"'))
      preview.alt = value ? 'Your QR code' : 'Sample QR code'
      preview.hidden = false
      status.textContent = loading ? 'Loading' : value ? 'Live' : 'Sample'
    }
  } catch (error) {
    byId('empty').textContent = 'Check your settings'
    preview.hidden = true
    preview.removeAttribute('src')
    byId('error').textContent = error.message
    status.textContent = 'Paused'
  }
  byId('empty').hidden = !preview.hidden
  const hasCode = !useAI || !!importedQR || !!artwork
  const movable = sign ? hasCode : !preview.hidden && (aiResult() ? qrMode()==='art' && !!artwork : picture || !!logo)
  byId('hint').textContent = artistic && !hasCode ? 'Choose a QR image.' :
    kind === 'payment' ? 'Sample only. Paste a payment link to download.' :
    kind === 'link' && !fields.url ? 'Sample only. Enter a website address to download your QR.' : 'Add content to download.'
  byId('placement').hidden = !movable
  byId('scaleRow').hidden = !picture && !aiResult()
  byId('scale').min = sign ? '50' : framed() && byId('fit').value === 'fill' ? '100' : '45'
  byId('scale').max = sign ? '100' : aiResult() ? '250' : '130'
  byId('scale').value = Math.round(position.scale/(sign ? initialSign.scale : 1)*100)
  byId('percent').textContent = byId('scale').value+'%'
  preview.classList.toggle('movable',movable && !full)
  preview.tabIndex = movable && !full ? 0 : -1
  byId('zoom').disabled = preview.hidden
  byId('hint').hidden = !!current || preview.hidden
  byId('adjust').hidden = !movable && !designVisible() && byId('variations').hidden
  byId('adjust').querySelector('summary').textContent = designVisible() ? (movable ? 'Position & pattern' : 'Pattern settings') : aiResult() ? 'Adjust QR' : 'Logo position'
  const prefix = kind==='payment' && qrMode()!=='upload' ? 'scan-to-pay' : aiResult() ? showingSign() ? 'framed-qr' : 'qr-art' : 'qrcode'
  syncExport(artistic && busy ? null : current, byId('format').value.toLowerCase(),prefix)
  byId('saveProject').title=current && !busy && !loading?'Save project to your account':'Save draft to your account'
  status.classList.toggle('live', Boolean(current))
  if (artistic && busy) status.textContent = 'Working…'
}

function select(kindName) {
  if (form.elements.namedItem('url').readOnly) kindName='link'
  kind = kindName
  kindPicker.value = kind
  for (const option of kindPicker.options) byId(option.value).hidden = option.value !== kind
  update()
}
kindPicker.oninput = () => select(kindPicker.value)
form.onsubmit = event => event.preventDefault()
function editProject(replaceFrame=false){
  if (!replaceFrame && editingFrame()) {
    byId('signStyle').value='designer'
    return
  }
  if (!useAI && !artwork) library.select(null)
  if (useAI) {
    useAI=false
    library.select(null)
    controls()
  }
}
form.addEventListener('click',event=>{
  if (event.target.closest('#noWrap')) editProject(true)
  else if (event.target.closest('#motifs button,#shapes button,#remove,#applyPalette,#swatches button')) editProject()
},true)
form.oninput = event => {
  if (event.target!==file && event.target.closest('#standard,#decorations')) editProject(event.target.name==='wrapper')
  if (event.target===kindPicker) return
  if (event.target.name==='wrapper') extras = {}
  if (event.target===byId('signStyle')) update()
  if (event.target !== file && event.target !== frameTheme && !event.target.closest('#creative')) update()
}

byId('format').onchange = update

function clearLogo() {
  byId('palette').hidden = true
  byId('swatches').replaceChildren()
  logoPosition = originPosition()
  revision++
  loading = false
  file.value = logo = byId('fileError').textContent = ''
  byId('logoArea').querySelector('.upload b').textContent = 'Upload logo'
  byId('remove').hidden = true
  update()
}
byId('remove').onclick = clearLogo
function showPalette(canvas) {
  const sample = document.createElement('canvas')
  sample.width = sample.height = 96
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas,0,0,96,96)
  const colours = logoColours(ctx.getImageData(0,0,96,96).data)
  byId('palette').hidden = !colours.length
  for (const hex of colours) {
    const button = document.createElement('button')
    button.type = 'button'
    button.style.backgroundColor = hex
    button.title = 'Use '+hex+' as foreground'
    button.setAttribute('aria-label',button.title)
    button.onclick = () => { form.elements.ink.value = hex; update() }
    byId('swatches').append(button)
  }
  byId('applyPalette').onclick = () => {
    const controls = form.elements
    controls.ink.value = darkInk(colours[0])
    controls.paper.value = '#ffffff'
    if (designer) {
      controls.accent.value = darkInk(colours[1] || colours[0])
      controls.cornerMode.value = 'Match QR'
      cornerNames.forEach((_,i)=>controls['override'+i].checked=false)
    }
    update()
  }
}
function dynamicEditor(enabled){
  form.elements.namedItem('url').readOnly=enabled
  kindPicker.disabled=enabled
  byId('importOptions').hidden=enabled
  byId('urlLabel').textContent=enabled?'Dynamic QR link':'Website URL'
  byId('dynamicHint').hidden=!enabled
}
form.onreset = () => queueMicrotask(() => {
  dynamicEditor(false)
  setFrame(null)
  importedQR = null
  byId('qrFilename').textContent = 'Choose QR image'
  showFrames()
  syncPrompts()
  motif = 'Butterfly'
  motifPosition = originPosition()
  shape = shapes[0]
  oldFormat = 'PNG'
  clearArt()
  chooseStyle('colour')
  clearLogo()
  panel = 'content'
  byId('adjust').open = false
  select('link')
})
async function loadUpload(file, maxMB) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > maxMB*1024**2)
    throw Error('Choose a PNG, JPG or WebP up to '+maxMB+' MB.')
  // Read once before decoding so the browser doesn't need to reopen the original file.
  const bytes = await file.arrayBuffer()
  const blob = new Blob([bytes], {type:file.type})
  try {
    return await createImageBitmap(blob)
  } catch {
    const url = URL.createObjectURL(blob)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      return image
    } catch {
      throw Error('Cannot open this image. Try saving a new copy as PNG.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
file.onchange = async () => {
  const image = file.files[0]
  if (!image) return
  clearLogo()
  const request = revision
  loading = true
  update()
  try {
    const bitmap = await loadUpload(image,2)
    if (revision !== request) { bitmap.close?.(); return }
    const scale = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    editProject()
    logo = canvas.toDataURL()
    showPalette(canvas)
    byId('logoArea').querySelector('.upload b').textContent = image.name
    byId('remove').hidden = false
  } catch {
    if (revision !== request) return
    byId('fileError').textContent = 'Could not load this logo. Choose a PNG, JPG or WebP up to 2 MB.'
  }
  loading = false
  update()
}

arrangeEditor()
update()

function chooseStyle(next) {
  style = next
  styles.forEach(el => el.setAttribute('aria-pressed', el.dataset.style === style))
  update()
}
styles.forEach(el => el.onclick = () => chooseStyle(el.dataset.style))

function localStyle() {
  if (!useAI || !frameImage || importedQR) return ''
  const {scene,style}=frameBrief(promptField.value.trim())
  if (scene && scene!==frameImage.frameInfo.scene) return ''
  return style && (!scene || style!==frameImage.frameInfo.qrStyle) ? style : ''
}

function controls() {
  for (const id of ['restoreResult','removeQR','qrUpload','signStyle']) byId(id).disabled = busy
  for (const button of shortcuts) button.disabled = busy
  const local=localStyle()
  generate.disabled=busy || (!ready && !local)
  generate.lastChild.textContent=busy?'Working...':local?'Apply QR style':owner && !signedIn?'Sign in to generate':paid?'Generate with AI (1 credit)':'Generate with AI'
  byId('usePhoto').hidden = !useAI || !reference || !generated
  byId('usePhoto').textContent = artwork === generated ? 'Show original' : 'Show AI result'
  byId('usePhoto').disabled = busy
  byId('restoreResult').textContent = importedQR ? 'Show imported QR' : generated ? 'Show last result' : 'Use photo locally'
  byId('clearPhoto').hidden = !reference && !generated
  byId('clearPhoto').textContent = reference ? 'Remove photo' : 'Remove artwork'
  for (const input of [photo,promptField,method,byId('inspire'),byId('clearPhoto')]) input.disabled = busy
}

async function checkService() {
  const check = ++serviceCheck
  let config
  ready = false
  controls()
  if (location.protocol !== 'file:') {
    byId('availability').textContent = 'Checking AI connection...'
    try {
      const res = await fetch(endpoint, {cache:'no-store'})
      if (res.ok) config = await res.json()
    } catch { /* Local photo mode remains available. */ }
  }
  if (check !== serviceCheck) return
  owner = Boolean(config?.owner)
  signedIn = owner && Boolean(config.signedIn)
  ready = Boolean(config?.ready)
  paid = Boolean(config?.paid)
  byId('creditButton').setAttribute('aria-controls',owner?'ownerAccess':'wallet')
  try {
    if (owner) byId('creditButton').textContent = signedIn?'AI owner':'Owner login'
    else await configureWallet(config || {paid})
  }
  catch { ready = false; config = {message:'Sign-in unavailable. Please reload.'}; byId('walletNote').textContent = config.message }
  const note = config?.sandbox ? 'Test mode · No real charges. Generate returns a sample, without calling OpenAI.' : location.protocol==='file:' ? 'Offline preview. Use Start-QR-AI.cmd for local generation.' : paid ? '20 credits for £1.99 · No subscription. Only generation sends your prompt and photo to OpenAI.' :
    ready ? 'Generate sends your prompt and optional photo to OpenAI. API charges apply.' : 'Local photo mode is free.'
  byId('availability').textContent = [config?.message,note].filter(Boolean).join(' ')
  controls()
}

const ownerDialog = byId('ownerAccess')
function openOwner() {
  byId('ownerLabel').hidden = signedIn
  byId('ownerPassword').disabled = signedIn
  byId('ownerSubmit').textContent = signedIn?'Sign out':'Sign in'
  byId('ownerStatus').textContent = ''
  ownerDialog.showModal()
  if (!signedIn) byId('ownerPassword').focus()
}
ownerDialog.onclose = () => byId('ownerForm').reset()
byId('ownerForm').onsubmit = async event => {
  event.preventDefault()
  const logout = signedIn
  const submit = byId('ownerSubmit')
  submit.disabled = true
  try {
    const result = await fetch('/.netlify/functions/owner',{
      method:'POST', headers:{'Content-Type':'application/json','x-qr-owner':'1'},
      body:JSON.stringify(logout?{logout}:{password:byId('ownerPassword').value})
    })
    if (!result.ok) throw Error(result.status===401?'Incorrect password.':result.status===429?'Try again in a minute.':'Access unavailable.')
    await checkService()
    if (!owner || signedIn===logout) throw Error('Could not verify access. Check cookies and try again.')
    ownerDialog.close()
  } catch (error) { byId('ownerStatus').textContent = error.message }
  finally { submit.disabled = false }
}
byId('creditButton').onclick = async () => {
  if (!ready) await checkService()
  if (owner) return openOwner()
  openWallet()
}
if (location.hash === '#credits') byId('creditButton').click()

let oldFormat = 'PNG'
function switchMode(next, design = false) {
  if (artistic === next && designer === design) return
  if (!next) baseDesign=design
  artistic = next
  designer = design
  byId('designOptions').hidden = !design
  byId('designer').setAttribute('aria-pressed',design)
  document.body.classList.toggle('designing',design)
  document.body.classList.toggle('artistic',next)
  byId('classic').setAttribute('aria-pressed',!next && !design)
  byId('art').setAttribute('aria-pressed',next)
  panel = design ? 'pattern' : 'content'
  byId('adjust').open = false

  if (next) checkService()
  else controls()
  update()
}
const modes = ['classic','designer','art']
const siteTitle=document.title
let projectPages,previousMode='home'
function navigate(mode,save=true) {
  const library=mode==='my-qr-codes'
  const leaving=document.body.classList.contains('inLibrary')
  document.body.classList.toggle('inLibrary',library)
  document.title=library?'My QR Codes | MakeItQR':siteTitle
  if(library){
    for(const id of modes) byId(id).setAttribute('aria-pressed','false')
    if(!leaving) previousMode=document.body.classList.contains('welcome')?'home':artistic?'art':designer?'designer':'classic'
    if(save && location.hash!=='#my-qr-codes') history.pushState({libraryFrom:previousMode},'','#my-qr-codes')
    window.scrollTo(0,0)
    projectPages?.show()
    return
  }
  if(leaving){
    projectPages?.hide()
    window.scrollTo(0,0)
  }
  const home = mode==='home'
  const wasHome = document.body.classList.contains('welcome')
  document.body.classList.toggle('welcome',home)
  if (!home) switchMode(mode==='art',mode==='designer')
  for (const id of modes) byId(id).setAttribute('aria-pressed',id===mode)
  if (save && location.hash!=='#'+mode) {
    try { history[!leaving && wasHome && !home?'pushState':'replaceState'](history.state,'','#'+mode) }
    catch { /* offline file */ }
  }
  if (wasHome!==home) window.scrollTo(0,0)
}
for (const mode of modes) byId(mode).onclick=()=>navigate(mode)
byId('homeLink').onclick=event=>{event.preventDefault();navigate('home')}
byId('startQR').onclick=()=>navigate('classic')
byId('discoverAI').onclick=()=>navigate('art')

const ideas = [
  'A playful golden retriever holding a blank sign in its mouth, sticker illustration.',
  'A watercolour frame of blue flowers and green leaves around a white square.',
  'Japanese garden at dusk, golden maple leaves reflected in a deep blue pond, delicate ink illustration.',
  'Sunrise over misty mountains, pine forest and a still alpine lake, vintage travel poster.',
  'An aerial photograph of turquoise waves crashing on a black volcanic beach.'
]
let idea = 0
const motifsAI = [
  'A sleeping red fox curled into a circle, Japanese ink wash, burnt orange and charcoal.',
  'A symmetrical butterfly with cobalt blue wings, bold black stained-glass lines.',
  'Side profile of a vintage racing car, deep red and black, screen print style.'
]
byId('inspire').onclick = () => {
  const list = method.value === 'shape' ? motifsAI : ideas
  promptField.value = list[idea++ % list.length]
  syncPrompts()
  controls()
  if (showingSign()) update()
}

function selectPreview(result) {
  useAI=result
  rememberSelection()
  byId('artError').textContent=''
  controls()
  update()
}
byId('restoreResult').onclick=()=>selectPreview(true)
byId('removeQR').onclick=()=>{
  importedQR=null
  byId('importOptions').open=false
  byId('qrFilename').textContent='Choose QR image'
  selectPreview(useAI && !!artwork)
}
function clearArt() {
  library.select(null)
  useAI=!!importedQR
  setFrame(null,null)
  photoPosition = originPosition()
  job++
  busy = false
  artwork = null
  generated = sourcePhoto = null
  photo.value = reference = byId('artError').textContent = ''
  byId('photoName').textContent = 'Choose a photo'
  controls()
  update()
}
byId('clearPhoto').onclick = clearArt
async function runArt(task) {
  const id = ++job
  byId('artError').textContent = ''
  busy = true
  controls()
  update()
  try {
    const result = await task()
    if (!result) return
    let image = result.original
    if (!image) {
      image = new Image()
      image.src = result.src
      try { await image.decode() }
      catch { throw Error('Cannot open the AI result. Your original image is still available.') }
    }
    if (id !== job) return
    if (result.imported) {
      useAI=true
      byId('importOptions').open=true
      importedQR = image
      library.select(null)
      byId('qrFilename').textContent = result.imported
      return
    }
    const bounds=result.saved ? result.bounds : result.anchor || result.name ? locateSign(image,result.anchor || .5,true) : null
    if (result.anchor && !bounds)
      throw Error('Could not locate a safe QR position. Your previous design is still available. Try a larger, front-facing QR area.')
    const qrStyle=result.qrStyle
    if (result.saved) {
      byId('importOptions').open=false
      method.value=result.mode || 'clear'
      photoPosition=originPosition()
      reference=photo.value=''
      sourcePhoto=null
      byId('photoName').textContent='Choose a photo'
      syncPrompts()
    }
    if (!useAI || result.saved) {
      importedQR=null
      byId('qrFilename').textContent='Choose QR image'
    }
    // A reference is an input, not a request to discard the selected frame.
    useAI=!!(useAI || !result.name || !baseDesign || !form.querySelector('[name=wrapper]:checked'))
    image.frameInfo={bounds,qrStyle,scene:result.scene}
    setFrame(bounds?image:null,bounds,qrStyle,result.generated || designer)
    if (result.name) {
      generated = null
      photoPosition = originPosition()
      sourcePhoto = result.original
      reference = result.src
      artwork = sourcePhoto
      byId('photoName').textContent = result.name
    } else {
      artwork = image
      if (result.generated) {
        generated = image
        if (result.saved) image.historyId=result.id
        else {
          try {
            image.historyId=await library.save(image,{src:result.src,bounds,qrStyle,mode:method.value})
            drawHistory()
            byId('historyTiles').scrollLeft=0
          } catch { historyNotice('Could not save artwork. Download a copy before leaving.') }
        }
      }
    }
    if (id===job) rememberSelection()
  } catch (error) {
    if (id === job) byId('artError').textContent = error.message
  } finally {
    if (id === job) {
      busy = false
      controls()
      update()
    }
  }
}

function uploadArt(input,imported) {
  if (!input) return
  runArt(async () => {
    const bitmap = await loadUpload(input,8)
    const scale = Math.min(1,(imported ? 4096 : 1024) / Math.max(bitmap.width,bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1,Math.round(bitmap.width*scale))
    canvas.height = Math.max(1,Math.round(bitmap.height*scale))
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    bitmap.close?.()
    if (imported) {
      canvas.decodedText=readComposite(canvas)
      return {original:canvas,imported:input.name}
    }
    if (input.type==='image/png' || input.type==='image/webp') {
      const src=canvas.toDataURL('image/png')
      if (src.length<2700000) return {src,name:input.name,original:canvas}
    }
    const ref = document.createElement('canvas')
    ref.width = canvas.width
    ref.height = canvas.height
    const back = ref.getContext('2d')
    back.fillStyle = 'white'
    back.fillRect(0,0,ref.width,ref.height)
    back.drawImage(canvas,0,0)
    return {src:ref.toDataURL('image/jpeg',.9), name:input.name, original:canvas}
  })
}
for (const input of [photo,byId('qrUpload')]) input.onchange = () => {
  uploadArt(input.files[0],input!==photo)
  input.value = ''
}
byId('usePhoto').onclick = () => {
  artwork = artwork === generated ? sourcePhoto : generated
  rememberSelection()
  const {bounds,qrStyle}=artwork.frameInfo
  setFrame(bounds?artwork:null,bounds,qrStyle,artwork===generated)
  controls()
  update()
}
generate.onclick = () => runArt(async () => {
  const prompt = promptField.value.trim()
  const local=localStyle()
  if (local) {
    frameImage.frameInfo.qrStyle=local
    setFrame(frameImage,initialSign,local)
    return null
  }
  if (owner && !signedIn) { openOwner(); return null }
  if (qrMode()!=='upload') {
    // Let users finish the illustration first. A sample cannot be exported.
    const value=content()
    if (value) encodeArt(value)
  }
  if (!prompt) throw Error('Describe the artwork first.')
  if (paid && !hasCredits()) { openWallet(); return null }
  const headers = {'Content-Type':'application/json'}
  if (owner) headers['x-qr-owner'] = '1'
  if (paid) {
    headers.Authorization = 'Bearer '+await token()
    headers['x-generation-id'] = crypto.randomUUID()
  }
  const response = await fetch(endpoint, {
    method:'POST', headers, body:JSON.stringify({prompt, image:reference, mode:method.value,target:'auto',place:qrMode()==='upload'}),
    signal:AbortSignal.timeout(130000)
  }).finally(()=>{if (paid) refreshWallet()})
  const data = await response.json().catch(() => ({}))
  if (owner && response.status===401) {
    await checkService()
    if (owner && !signedIn) { openOwner(); return null }
  }
  if (!response.ok || !data.image) throw Error(data.error || 'Generation failed. Check your AI server.')
  return {src:data.image,generated:true,anchor:data.anchor,qrStyle:data.qrStyle,scene:frameBrief(prompt).scene}
})
// The mode links target buttons. Prevent the browser scrolling past the account bar.
const initialMode = location.hash
if (['#art','#designer','#santa'].includes(initialMode)) {
  window.addEventListener('load',()=>requestAnimationFrame(()=>window.scrollTo(0,0)),{once:true})
}
function route() {
  if (/[?&](login|code|error_description)=/.test(location.search)) return navigate('home',false)
  const hash = location.hash.slice(1)
  const mode = hash==='santa' ? 'designer' : hash==='credits' ? 'art' : hash
  navigate(modes.includes(mode) || mode==='my-qr-codes' ? mode : !hash && /[?&](login|checkout)=/.test(location.search) ? 'art' : 'home',false)
}
window.addEventListener('hashchange',route)
route()
let selectedExample
for (const item of examples) {
  const button = document.createElement('button')
  const image = new Image()
  image.alt = item.name
  image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(designQR('https://makeitqr.com/',exampleSettings(item),960).svg)
  button.append(image)
  button.setAttribute('aria-pressed','false')
  button.onclick = () => {
    selectedExample = item
    for (const choice of byId('exampleChoices').children) choice.setAttribute('aria-pressed',choice===button)
    byId('exampleImage').src = image.src
    byId('exampleImage').alt = item.name+' frame with a QR code linking to makeitqr.com'
    byId('exampleLabel').textContent = item.name==='Violet' ? '✦  AI artwork' : item.name+' · Designer'
    byId('exampleStage').style.background = item.tint
  }
  byId('exampleChoices').append(button)
  if (!selectedExample) button.click()
}
byId('useExample').onclick=()=>applyExample(selectedExample)
function applyExample(item) {
  editProject(true)
  frameTheme.value = item.theme
  showFrames()
  const {shape:pattern,motif:picture,wrapper,...settings} = exampleSettings(item)
  for (const input of byId('wrappers').querySelectorAll('input')) input.checked=input.value===wrapper
  for (const [key,value] of Object.entries(settings)) form.elements.namedItem(key).value=value
  shape=pattern
  motif=picture
  navigate('designer')
  panel='content'
  update()
}
mountHome(applyExample,type=>{
  navigate('classic')
  panel='content'
  select(type)
})
initHistory()

byId('libraryBack').onclick=()=>{
  if(history.state?.libraryFrom && history.length>1) history.back()
  else navigate(previousMode)
}
byId('libraryCreate').onclick=()=>{
  if(busy || loading){byId('libraryStatus').textContent='Wait for your current design to finish.';return}
  if(!document.body.classList.contains('welcome') && !confirm('Start a new code? Unsaved editor changes will be lost.')) return
  form.reset()
  navigate('classic')
}
projectPages=mountProjects({
  navigate,
  snapshot(){
    const fields=Object.fromEntries(new FormData(form))
    const mode=artistic?'art':designer?'designer':'classic'
    const picture=(designer || artistic && (baseDesign || showingSign())) && motif!=='None'
    const art=artistic || aiResult()?{
      ...Object.fromEntries(artControls.map(id=>[id,byId(id).value])),
      prompt:promptField.value,style,useAI,baseDesign,showOriginal:!!sourcePhoto && artwork===sourcePhoto,
      photoPosition,signPosition,invert:byId('invert').checked,
      source:sourcePhoto && {src:reference,frameInfo:sourcePhoto.frameInfo},
      generated:generated && {src:captureImage(generated),frameInfo:generated.frameInfo},
      imported:importedQR && {src:captureImage(importedQR)}
    }:null
    const draft=!current || busy || loading || (artistic && !useAI && !!promptField.value.trim())
    const thumb=kind==='wifi'?undefined:smallPreview(preview)
    return projectData({version:1,kind,fields,mode,draft,art,thumb,panel,adjust:byId('adjust').open,
      format:byId('format').disabled?oldFormat:byId('format').value,
      designer:designer || artistic,shape,motif,extras,wrapper:fields.wrapper,
      theme:frameTheme.value,logo:picture?'':logo,position:picture?motifPosition:logoPosition})
  },
  pending:()=>busy || loading,
  clear(){form.reset()},
  async restore(data,valid,managed=false){
    if(busy || loading) throw Error('Wait for the current design to finish.')
    if(data.designer && (!shapes.includes(data.shape) ||
      !Array.from(motifs).some(button=>button.dataset.motif===data.motif) ||
      !Object.hasOwn(themes,data.theme) ||
      (data.wrapper && !Object.hasOwn(themes[data.theme],data.wrapper))))
      throw Error('This design needs a newer version of MakeItQR.')
    const art=data.art
    const images=await decodeArt(art)
    if(!valid()) return false
    if(images.imported) images.imported.decodedText=readComposite(images.imported)
    form.reset()
    // The form reset handler clears local graphics in a microtask.
    await Promise.resolve()
    for (const [key,value] of Object.entries(data.fields)){
      const field=form.elements.namedItem(key)
      if(!field) continue
      if(field.type==='checkbox') field.checked=value==='on'
      else field.value=value
    }
    if(data.designer){
      shape=data.shape
      motif=data.motif
      frameTheme.value=data.theme
      showFrames()
      for(const input of byId('wrappers').querySelectorAll('input')) input.checked=input.value===data.wrapper
      extras=data.extras
      motifPosition={...data.position}
    }
    if(data.logo){
      logo=data.logo
      logoPosition={...data.position}
      byId('remove').hidden=false
      byId('logoArea').querySelector('.upload b').textContent='Saved logo'
    }
    byId('format').value=oldFormat=data.format || 'PNG'
    byId('importOptions').open=false
    if(art){
      sourcePhoto=images.source || null
      generated=images.generated || null
      importedQR=images.imported || null
      artwork=art.showOriginal && sourcePhoto?sourcePhoto:generated || sourcePhoto
      reference=art.source?.src || ''
      promptField.value=art.prompt
      syncPrompts()
      baseDesign=art.baseDesign
      useAI=art.useAI
      if(sourcePhoto) byId('photoName').textContent='Saved photo'
      if(importedQR){
        byId('qrFilename').textContent='Saved QR image'
        byId('importOptions').open=true
      }
      const info=artwork?.frameInfo
      setFrame(info?.bounds?artwork:null,info?.bounds || null,info?.qrStyle)
      if(initialSign && art.signPosition) signPosition=fitToSign(initialSign,art.signPosition)
      photoPosition=art.photoPosition || originPosition()
      for(const id of artControls){
        const input=byId(id)
        if(art[id]!==undefined && (!input.options || Array.from(input.options).some(option=>option.value===art[id]))) input.value=art[id]
      }
      byId('invert').checked=art.invert
      style=art.style
      styles.forEach(button=>button.setAttribute('aria-pressed',button.dataset.style===style))
      controls()
    }
    dynamicEditor(managed)
    navigate(data.mode || (data.designer?'designer':'classic'))
    panel=data.panel || 'content'
    select(data.kind)
    byId('adjust').open=!!data.adjust
    if(data.kind==='wifi' && data.fields.security!=='nopass')
      byId('error').textContent='Re-enter the Wi-Fi password to finish your QR code.'
  }
})


if(document.body.classList.contains('inLibrary')) projectPages.show()
const brief = byId('brief')
function matchBrief() {
  const {layers} = describe(brief.value)
  byId('matches').textContent = layers.length ? 'Matched: ' + layers.join(' + ') : 'Try a frame name, a colour or a pattern.'
  byId('applyBrief').disabled = !layers.length
}
byId('describe').onclick = () => { matchBrief(); byId('briefDialog').showModal() }
brief.oninput = matchBrief
byId('exampleBrief').onclick = () => {
  brief.value = 'Dog in sunglasses on a beach, blue QR with a paw'
  matchBrief()
}
byId('applyBrief').onclick = () => {
  const match = describe(brief.value)
  editProject(!!match.frame)
  if (match.frame) {
    frameTheme.value = match.frame.theme
    showFrames()
    for (const input of byId('wrappers').querySelectorAll('input')) input.checked=input.value===match.frame.name
    extras = {shades:match.shades, beach:match.beach}
  }
  if (match.motif) {
    motif = match.motif
    motifPosition = originPosition()
  }
  if (match.palette) {
    const [ink,accent] = match.palette
    form.elements.ink.value = ink
    form.elements.accent.value = accent
  }
  update()
  byId('briefDialog').close()
  window.scrollTo(0,0)
}
form.addEventListener('reset',()=>{ brief.value = '' })
byId('help').onclick = () => byId('guide').showModal()
byId('zoom').onclick = () => {
  byId('largeQR').src = preview.src
  byId('scanNote').textContent = current ? 'Check the result with your phone before printing.' : 'Sample only. Enter your own content to replace it.'
  byId('viewer').showModal()
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('button').onclick = () => dialog.close()
  if (dialog.id==='viewer') dialog.onclose = () => byId('largeQR').removeAttribute('src')
}

const waves = byId('waves')
for (let i=0;i<46;i++) {
  const line = document.createElementNS(waves.namespaceURI,'path')
  line.setAttribute('d', `M-10 ${100+i*5.6} C120 ${330-i*4} 325 ${-95+i*10} 530 ${85-i*4} M-10 ${320+i*3} Q205 ${140-i*5} 530 ${262+i*3}`)
  waves.append(line)
}

const presets = [
  ['Cobalt','Flow','None','#112b86','#315df4','#e3ecff'],
  ['Orchid','Dots','Heart','#68167c','#c41460','#fbe5f4'],
  ['Forest','Hex','None','#063d31','#007453','#dcf5eb'],
  ['Sunset','Square','Star','#942408','#c24c0a','#ffead8'],
  ['Violet','Rounded','Paw','#321660','#7742dc','#eee7ff']
]
for (const [name,pattern,picture,ink,accent,tint] of presets) {
  const settings = {ink, accent, paper:'#ffffff', eyes:'Soft', frame:'None', mask:'auto'}
  const sample = designQR('https://example.com/',{...settings,shape:pattern,motif:picture},180)
  const button = document.createElement('button')
  button.type = 'button'
  button.style.setProperty('--tint',tint)
  button.title = 'Apply ' + name + ' in Designer'
  button.setAttribute('aria-label',button.title)
  const img = new Image()
  img.alt = ''
  img.src = 'data:image/svg+xml,'+encodeURIComponent(sample.svg)
  button.append(img,name)
  button.onclick = () => {
    for (const [key,value] of Object.entries(settings)) form.elements.namedItem(key).value=value
    shape = pattern
    motif = picture
    motifPosition = originPosition()
    editProject()
    if (designer) update()
    else switchMode(false,true)
    showPanel('style')
    window.scrollTo(0,0)
  }
  byId('presets').append(button)
}


preview.draggable = false
preview.setAttribute('aria-describedby','dragTip')
let drag = null
let moveFrame = 0
byId('visibility').oninput = () => {
  if (!moveFrame) moveFrame = requestAnimationFrame(() => {
    moveFrame = 0
    update()
  })
}
function moveGraphic(x,y) {
  const pos = positionForMode()
  if (showingSign()) Object.assign(pos,fitToSign(initialSign,{x,y,scale:pos.scale}))
  else {
    const limit = framed() ? Infinity : pos === logoPosition ? .38 : .33
    pos.x = Math.max(-limit, Math.min(limit,x))
    pos.y = Math.max(-limit, Math.min(limit,y))
  }
  if (!moveFrame) moveFrame = requestAnimationFrame(() => {
    moveFrame = 0
    update()
  })
}
preview.onpointerdown = event => {
  if (!preview.classList.contains('movable') || event.button !== 0 || !event.isPrimary) return
  preview.setPointerCapture(event.pointerId)
  drag = {id:event.pointerId,startX:event.clientX,startY:event.clientY,
    ...positionForMode(), width:preview.getBoundingClientRect().width*symbolScale}
}
preview.onpointermove = event => {
  if (!drag || drag.id !== event.pointerId) return
  moveGraphic(drag.x+(event.clientX-drag.startX)/drag.width,
    drag.y+(event.clientY-drag.startY)/drag.width)
}
preview.onlostpointercapture = () => { drag = null }
preview.onkeydown = event => {
  if (!preview.classList.contains('movable')) return
  const arrows = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
  const step = arrows[event.key]
  if (!step) return
  event.preventDefault()
  const pos = positionForMode()
  const amount = event.shiftKey ? .08 : .025
  moveGraphic(pos.x+step[0]*amount,pos.y+step[1]*amount)
}
byId('centre').onclick = () => {
  if (showingSign()) { signPosition = {...initialSign}; update() }
  else moveGraphic(0,0)
}
byId('scale').oninput = event => {
  const pos = positionForMode()
  pos.scale = Number(event.target.value)/100 * (showingSign() ? initialSign.scale : 1)
  moveGraphic(pos.x,pos.y)
}

