export function setupApp() {
  const button = document.getElementById('installApp')
  const help = document.getElementById('installHelp')
  const status = document.getElementById('offlineStatus')
  const standalone = matchMedia('(display-mode: standalone)')
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
  const embedded = /FBAN|FBAV|FB_IAB|Instagram|Messenger|; wv\)/i.test(navigator.userAgent)
  let prompt, installed = navigator.standalone
  function refresh() {
    const app = installed || standalone.matches
    button.hidden = app || embedded || (!prompt && !ios)
    help.hidden = app
    help.textContent = embedded ? 'Open QR Studio in your regular browser to install it.' :
      ios ? 'In Safari, tap Share, choose Add to Home Screen, then tap Add.' :
      'Choose Install app in Chrome or Edge to open QR Studio in its own window.'
    status.hidden = navigator.onLine
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    prompt = event
    refresh()
  })
  window.addEventListener('appinstalled',()=>{installed=true; prompt=null; refresh()})
  standalone.addEventListener('change',refresh)
  window.addEventListener('offline',refresh)
  window.addEventListener('online',refresh)
  button.onclick = async()=>{
    if (!prompt) return document.getElementById('guide').showModal()
    const request = prompt
    prompt = null
    refresh()
    try { await request.prompt() }
    catch { document.getElementById('guide').showModal() }
  }
  refresh()
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register('/sw.js').catch(()=>{
        status.textContent = 'Offline access unavailable. Check your connection and reload.'
        status.hidden = false
      })
    },{once:true})
  }
}
