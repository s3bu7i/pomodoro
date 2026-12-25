const ver='fokus-v3.0.6',pageFiles=['./','./index.html'],staticFiles=['./icon192.png','./icon512.png','./app.webmanifest'],files=[...pageFiles,...staticFiles]
self.addEventListener('install',e=>e.waitUntil(caches.open(ver).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('fokus-v')&&k!==ver).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=e.request.url,match=list=>list.some(s=>new URL(s,self.registration.scope).href===url)
 const update=()=>fetch(e.request).then(r=>{if(r.ok){let cl=r.clone();caches.open(ver).then(c=>c.put(e.request,cl))}return r})
 if(match(staticFiles)){
  e.respondWith(caches.match(e.request).then(hit=>hit||update()))
 }else if(match(pageFiles)){
  e.respondWith(caches.match(e.request).then(hit=>{
   const net=update()
   if(hit){e.waitUntil(net.catch(()=>{}));return hit}
   return net
  }))
 }
})
