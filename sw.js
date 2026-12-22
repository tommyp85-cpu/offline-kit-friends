/* Keeps the app itself on the phone. The Kit Maker, the example and their data are only fetched when used. */
const C='kitf-ec4f53bfbf',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kitf-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const app=/\/(index\.html)?$/.test(u.pathname);
 e.respondWith(caches.open(C).then(c=>c.match(app?'index.html':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(x=>{if(e.request.mode==='navigate')return c.match('index.html');throw x}))))});
