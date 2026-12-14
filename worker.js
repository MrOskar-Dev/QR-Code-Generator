// The build supplies the version and the exact public assets for this release.
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(path=>
    new Request(path==='/index.html' ? '/' : path,{cache:path.startsWith('/assets/')?'default':'reload',credentials:'omit'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys())
      if (key.startsWith('qr-studio-') && key!==version) await caches.delete(key)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const req = event.request
  const url = new URL(req.url)
  if (req.method!=='GET' || url.origin!==self.location.origin) return
  if (req.mode==='navigate' && (url.pathname==='/' || url.pathname==='/index.html')) {
    event.respondWith(fetch(req).catch(async()=> (await caches.open(version)).match('/')))
  } else if (files.includes(url.pathname) && url.pathname!=='/index.html' && !url.search) {
    event.respondWith(caches.open(version).then(async cache=>await cache.match(url.pathname) || fetch(req)))
  }
})
