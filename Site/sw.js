const cache='nomade-pwa-33',assets=['/','/style.css','/app.js','/app.webmanifest','/icon-192.png','/icon-512.png','/ridge.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('nomade-pwa-')&&k!==cache)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(u.origin!==location.origin||!assets.includes(u.pathname)||e.request.method!=='GET')return;e.respondWith(caches.open(cache).then(async c=>await c.match(u.pathname)||fetch(e.request)))});
