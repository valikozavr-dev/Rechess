// Only the standalone game files are cached. Never cache redirects, logins or player data.
const VERSION='rechess-static-v1.4.0'
const files=['./','index.html','guide.html','style.css','mark.svg','app.mjs','board.mjs','premoves.mjs','peer.mjs','classify.mjs','core.mjs','editor.mjs','engine.mjs','evaluate.mjs','graphics.mjs','landscape.mjs','lessons.mjs','moves.mjs','pages.mjs','pool.mjs','review.mjs','store.mjs','strength.mjs','ui.mjs','worker.mjs']
const urls=files.map(f=>new URL(f,self.registration.scope).href)
function safe(r,u){
 const type=r.headers.get('Content-Type')||''
 return r.ok&&!r.redirected&&(u.endsWith('.mjs')?/javascript/.test(type):u.endsWith('.svg')?/svg/.test(type):u.endsWith('.css')?/css/.test(type):/html/.test(type))
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(VERSION)
 await Promise.all(urls.map(async u=>{const r=await fetch(u,{cache:'reload'});if(safe(r,u))await cache.put(u,r)}))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const n of await caches.keys())if(n.startsWith('rechess-static-')&&n!==VERSION)await caches.delete(n)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=e.request.url
 if(e.request.method!=='GET'||!urls.includes(u))return
 e.respondWith((async()=>{
  const cache=await caches.open(VERSION)
  try{
   const r=await fetch(e.request)
   if(safe(r,u))await cache.put(u,r.clone()).catch(()=>{})
   return r
  }catch{return (await cache.match(u))||Response.error()}
 })())
})
