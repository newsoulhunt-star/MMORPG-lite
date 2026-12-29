/* Service worker: кэш оболочки для установки/PWA и офлайн-режима только в разработке/тестах. */
const SW_CACHE='old-city-shell-v67';
const SW_SHELL=[
 './',
 './index.html',
 './style.css?v=67',
 './splash-bg.webp',
 './login-bg.webp',
 './data.js?v=66',
 './data/items.js?v=66',
 './data/mobs.js?v=66',
 './data/quests.js?v=66',
 './data/dialogues.js',
 './i18n/base.js?v=66',
 './i18n/zones.js?v=57',
 './i18n/late.js',
 './i18n/core.js?v=67',
 './state/core.js?v=66',
 './state/items.js?v=66',
 './state/validate.js?v=66',
 './state/derived.js?v=66',
 './state/describe.js?v=66',
 './state/init.js?v=67',
 './sound.js?v=54',
 './combat/core.js',
 './combat/abilities.js',
 './combat/start.js?v=62',
 './combat/cast.js?v=62',
 './combat/strike.js?v=66',
 './combat/offline.js',
 './combat/end.js?v=62',
 './combat/boss.js',
 './ui/hud.js?v=67',
 './ui/inventory.js?v=66',
 './ui/doll.js?v=66',
 './ui/screens.js?v=57',
 './ui/trade.js?v=66',
 './ui/character.js',
 './ui/enchant.js?v=66',
 './ui/offline.js?v=67',
 './ui/codex.js?v=67',
 './game/nav.js?v=67',
 './game/skills.js',
 './game/quests.js?v=66',
 './game/economy.js?v=66',
 './game/actions.js?v=66',
 './game/session.js?v=67',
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
