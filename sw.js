const cacheName='clicker-pwa-1.1-build4';
const files=['./','./index.html','./install.html','./style.css','./app.js','./manifest.webmanifest','./apple-touch-icon.png','./icon-180.png','./icon-192.png','./icon-512.png','./arrow-180.png','./arrow-192.png','./arrow-512.png'];
self.addEventListener('install',event=>event.waitUntil(
 caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('clicker-pwa-')&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
 const cache=await caches.open(cacheName);
 return await cache.match(event.request,{ignoreSearch:true})||fetch(event.request);
 })());
});
