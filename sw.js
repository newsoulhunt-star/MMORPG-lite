/* Service worker: кэш оболочки для установки/PWA и офлайн-режима только в разработке/тестах. */
const SW_CACHE='old-city-shell-v56';
const SW_SHELL=[
 './',
 './index.html',
 './style.css?v=55',
 './splash-bg.webp',
 './login-bg.webp',
 './data.js?v=56',
 './data/items.js',
 './data/mobs.js',
 './data/quests.js',
 './data/dialogues.js',
 './i18n/base.js?v=56',
 './i18n/zones.js',
 './i18n/late.js',
 './i18n/core.js?v=56',
 './state/core.js',
 './state/items.js',
 './state/validate.js',
 './state/derived.js',
 './state/describe.js?v=46',
 './state/init.js',
 './sound.js?v=54',
 './combat/core.js',
 './combat/abilities.js',
 './combat/start.js',
 './combat/cast.js',
 './combat/strike.js',
 './combat/offline.js',
 './combat/end.js',
 './combat/boss.js',
 './ui/hud.js?v=51',
 './ui/inventory.js?v=45',
 './ui/doll.js',
 './ui/screens.js?v=56',
 './ui/trade.js',
 './ui/character.js',
 './ui/enchant.js?v=46',
 './ui/offline.js',
 './game/nav.js?v=56',
 './game/skills.js',
 './game/quests.js',
 './game/economy.js',
 './game/actions.js',
 './game/session.js?v=55',
 './game/pwa.js',
 './loginmusic.ogg',
 './maintownmusic.ogg',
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
