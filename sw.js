/* Service worker: кэш оболочки для установки/PWA и офлайн-режима только в разработке/тестах. */
const SW_CACHE='old-city-shell-v39';
const SW_SHELL=[
 './',
 './index.html',
 './style.css',
 './data.js',
 './data/items.js',
 './data/mobs.js',
 './data/quests.js',
 './data/dialogues.js',
 './i18n.js',
 './state.js',
 './loginmusic.ogg',
 './sound.js',
 './combat.js',
 './ui.js',
 './game.js',
 './manifest.json',
 './icon-192.png',
 './icon-512.png',
 './icons/icon-180.png',
 './icons/icon-32.png'
];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(SW_CACHE).then(c=>c.addAll(SW_SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==SW_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 e.respondWith(
  fetch(req).then(res=>{
   if(res&&res.ok){
    const copy=res.clone();
    caches.open(SW_CACHE).then(c=>c.put(req,copy)).catch(()=>{});
   }
   return res;
  }).catch(()=>caches.match(req).then(r=>r||(req.mode==='navigate'?caches.match('./index.html'):undefined)))
 );
});
