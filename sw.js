const base=self.registration.scope,prefix='nomade-'+base+'-',cache=prefix+'34-v1';
const list=['index.html','app.js','style.css','app.webmanifest','ridge.svg','icon-192.png','icon-512.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(list)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search='';u.hash='';
 let key=u.href===base?list[0]:u.href;
 if(e.request.method!=='GET'||!list.includes(key))return;
 e.respondWith(caches.open(cache).then(async c=>await c.match(key)||fetch(e.request)));
});