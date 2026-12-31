const base=self.registration.scope,prefix='nomade-'+base+'-',cache=prefix+'511-v2';
const list=['index.html','app.js','style.css','app.webmanifest','ridge.svg','icon-192.png','icon-512.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(async c=>{const responses=await Promise.all(list.map(async (url,i)=>{const r=await fetch(url+'?release=511b',{cache:'reload'});if(!r.ok||i<3&&!(await r.clone().text()).includes('nomade-release-511'))throw Error('Version incomplète');return r}));await Promise.all(list.map((url,i)=>c.put(url,responses[i]))) }).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search='';u.hash='';
 let key=u.href===base?list[0]:u.href;
 if(e.request.method!=='GET'||!list.includes(key))return;
 e.respondWith(caches.open(cache).then(async c=>await c.match(key)||fetch(e.request)));
});