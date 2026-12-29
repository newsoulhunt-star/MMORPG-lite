const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.resolve(__dirname,'..');
const {getAppScripts,readGroup}=require('./lib/app-files');
const {mountGame}=require('./lib/harness');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const exists=f=>fs.existsSync(path.join(dir,f));

/* 1. index.html: манифест, иконки, meta для установки */
const html=read('index.html');
assert(/<link rel="manifest" href="\.\/manifest\.json">/.test(html),'index.html подключает ./manifest.json');
assert(/<meta name="theme-color" content="#161412">/.test(html),'theme-color задан');
assert(/<meta name="apple-mobile-web-app-capable" content="yes">/.test(html),'apple-mobile-web-app-capable');
assert(/<meta name="mobile-web-app-capable" content="yes">/.test(html),'mobile-web-app-capable');
assert(/<link rel="apple-touch-icon" href="\.\/icons\/icon-180\.png">/.test(html),'apple-touch-icon подключён');
assert(/<link rel="icon"[^>]*\.\/icons\/icon-32\.png/.test(html),'favicon подключён');
assert(/href="\.\/style\.css(?:\?[^"]*)?"/.test(html)&&/<script src="\.\/data\.js(?:\?[^"]*)?"><\/script>/.test(html)&&/<script src="\.\/game\/pwa\.js(?:\?[^"]*)?"><\/script>/.test(html),'все локальные пути index.html начинаются с ./');
assert(!/(?:href|src)="\/(?!\/)/.test(html)&&!/href="(?!\.\/|https?:|#)[^"]+"/.test(html.replace(/<!--[\s\S]*?-->/g,'')),'в index.html нет абсолютных путей от корня');
assert(!html.includes('manifest.webmanifest'),'старый manifest.webmanifest не используется');
const game=readGroup('game');
assert(/<body[\s\S]*navigator\.serviceWorker\.register\('\.\/sw\.js'\)[\s\S]*<\/body>/.test(html),'в body есть регистрация ./sw.js');
assert(/\/\^https\?:\$\/\.test\(location\.protocol\)/.test(html),'регистрация SW только по http(s)');
assert(!game.includes("serviceWorker.register("),'регистрация SW только в index.html, без дубля в game.js');
assert(html.includes('btn-install-login')&&html.includes('id="screen-splash"'),'кнопка установки на экране входа и сплэш-прелоадер');
assert(html.includes('class="splash-bg-img" src="./splash-bg.webp"')&&html.includes('id="btn-splash-start"')&&html.includes('splash-rune-ornament-svg')&&!html.includes('splash-progress-bar'),'сплэш: фон splash-bg.webp, рунная печать с орнаментом без прогресс-бара');
assert(html.includes('class="login-bg-img" src="./login-bg.webp"')&&html.includes('CROWN OF ASHES')&&html.includes('CHRONICLE I: NEW DAWN')&&html.includes('ВОЙТИ В МИР'),'эпичный логин-скрин с login-bg.webp и логотипом Crown of Ashes в index.html');
assert(html.includes('<title>Браузерная РПГ — Ашенгард</title>')&&html.includes('content="Ашенгард"')&&!html.includes('Старый Город')&&!html.includes('Old City'),'index.html: заголовки и meta столицы Ашенгард без старого названия');
assert(game.includes("addEventListener('beforeinstallprompt'")&&game.includes('function installPwa()'),'обработчик beforeinstallprompt и installPwa');
assert(game.includes("matchMedia('(display-mode: standalone)')"),'проверка standalone-режима');

/* 2. manifest.json */
const manifest=JSON.parse(read('manifest.json'));
assert(manifest.start_url==='./index.html'&&manifest.scope==='./','start_url=./index.html и scope=./');
assert(manifest.display==='standalone','display standalone');
assert(manifest.theme_color==='#161412'&&manifest.background_color==='#161412','цвета манифеста');
assert(manifest.name&&manifest.short_name&&manifest.name.includes('Ашенгард')&&manifest.short_name==='Ашенгард'&&!JSON.stringify(manifest).includes('Старый Город')&&!JSON.stringify(manifest).includes('Old City'),'имя и короткое имя заданы: Ашенгард');
assert(Array.isArray(manifest.icons)&&manifest.icons.length>=2,'иконки в манифесте');
for(const size of [192,512]){
 const icon=manifest.icons.find(i=>i.sizes===size+'x'+size);
 assert(icon&&icon.type==='image/png','иконка '+size+'x'+size+' в манифесте');
 assert(icon&&icon.src==='./icon-'+size+'.png','иконка манифеста использует ./ путь: '+size);
 assert(icon&&exists(icon.src),'файл иконки существует: '+icon.src);
}
function pngSize(file){
 const b=fs.readFileSync(path.join(dir,file));
 const sig=Buffer.from([137,80,78,71,13,10,26,10]);
 if(!b.subarray(0,8).equals(sig))return null;
 return {w:b.readUInt32BE(16),h:b.readUInt32BE(20)};
}
for(const [file,size] of [['icon-192.png',192],['icon-512.png',512],['icons/icon-180.png',180],['icons/icon-32.png',32]]){
 const full=path.join(dir,file),st=fs.statSync(full);
 assert(st.size>0,'PNG файл не пустой: '+file);
 const d=pngSize(file);
 assert(d&&d.w===size&&d.h===size,'PNG '+file+' '+size+'x'+size);
}
assert(!fs.readFileSync(path.join(dir,'sw.js'),'utf8').split('const SW_SHELL=')[1].split('];')[0].match(/^\s*'[^.]/m),'все пути SW_SHELL начинаются с ./');
assert(!/(["'(])\/(?!\/)/.test(read('sw.js').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'').replace(/\/\^https\?:\$\/|\\\//g,'')),'в sw.js нет путей от корня');

/* 2b. Кнопка установки: beforeinstallprompt и запасная инструкция */
{
 const {w,errs,close}=mountGame();
 assert(w.eval('isPwaStandalone()')===false,'в браузере режим standalone не активен');
 assert(w.document.getElementById('btn-install-login').style.display!=='none','кнопка установки видна в браузере');
 w.eval("deferredInstallPrompt={prompt(){window.__installPrompted=true},userChoice:Promise.resolve({outcome:'accepted'})};installPwa();");
 assert(w.__installPrompted===true,'installPwa вызывает системный prompt при beforeinstallprompt');
 w.eval('deferredInstallPrompt=null;installPwa();');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex'&&/Chrome|Safari/.test(w.document.getElementById('modal-body').textContent),'без системного prompt показывается инструкция по установке');
 close();
 assert(errs.length===0,'нет ошибок в сценарии установки: '+errs.join(' | '));
}

/* 3. sw.js: офлайн-оболочка в изолированном vm */
const swCode=read('sw.js');
const handlers={};
const store=new Map();
function keyOf(req){return typeof req==='string'?req:req.url}
const fakeCaches={
 async open(name){assert(name==='old-city-shell-v68','имя кэша оболочки');return {
  async addAll(list){for(const u of list){assert(u==='./'||u.startsWith('./'),'путь оболочки начинается с ./: '+u);assert(exists(u.split('?')[0]),'файл оболочки существует: '+u);store.set(keyOf(u),{url:keyOf(u),body:u})}},
  async put(req,res){store.set(keyOf(req),res)},
  async match(req){return store.get(keyOf(req))}
 }},
 async keys(){return ['old-city-shell-v1']},
 async delete(){return true},
 async match(req){
  const k=keyOf(req);
  if(store.has(k))return store.get(k);
  const short=k.replace('http://localhost/','');
  if(short===''||short==='index.html'||short==='./')return store.get('./')||store.get('./index.html')||store.get('index.html');
  if(store.has('./'+short))return store.get('./'+short);
  if(store.has(short))return store.get(short);
  return undefined;
 }
};
let online=true;
const fakeFetch=async req=>{
 if(!online){const err=new Error('offline');throw err}
 const u=keyOf(req);
 if(u==='http://localhost/index.html')return {ok:true,url:u,body:'index',clone(){return {...this}}};
 if(u==='http://localhost/offline.html')return {ok:true,url:u,body:'new',clone(){return {...this}}};
 const e=new Error('404');throw e;
};
const sw={
 self:{
  location:{origin:'http://localhost'},
  addEventListener:(t,fn)=>{handlers[t]=fn},
  skipWaiting:async()=>{},
  clients:{claim:async()=>{}}
 },
 caches:fakeCaches,fetch:fakeFetch,URL,Promise,console
};
vm.createContext(sw);
vm.runInContext(swCode,sw);
assert(handlers.install&&handlers.activate&&handlers.fetch,'SW зарегистрировал обработчики install/activate/fetch');
(async()=>{
 let waitP;
 handlers.install({waitUntil:p=>{waitP=p}});
 await waitP;
 assert(store.has('./')&&store.has('./index.html')&&store.has('./game/pwa.js')&&store.has('./manifest.json'),'install кладёт оболочку в кэш');
 assert(getAppScripts().every(f=>[...store.keys()].some(k=>k.split('?')[0]==='./'+f)),'SW_SHELL содержит все скрипты из index.html');
 assert(store.has('./icon-512.png')&&store.has('./icon-192.png'),'корневые иконки 192/512 в кэше оболочки');
 assert(store.has('./login-bg.webp')&&fs.existsSync(path.join(dir,'login-bg.webp')),'фон входа login-bg.webp в кэше оболочки');
 assert(store.has('./splash-bg.webp')&&fs.existsSync(path.join(dir,'splash-bg.webp')),'фон сплэша splash-bg.webp в кэше оболочки');
 assert(store.has('./maintownmusic.ogg')&&fs.existsSync(path.join(dir,'maintownmusic.ogg')),'музыка города maintownmusic.ogg в кэше оболочки');
 handlers.activate({waitUntil:p=>{waitP=p}});
 await waitP;
 // сеть доступна: ответ возвращается и обновляет кэш
 let resp;
 online=true;
 handlers.fetch({request:{method:'GET',url:'http://localhost/offline.html',mode:'navigate'},respondWith:p=>{resp=p}});
 const r1=await resp;
 assert(r1.body==='new','online: fetch возвращает сетевой ответ');
 assert(store.get('http://localhost/offline.html').body==='new','online: ответ обновляет кэш');
 // сеть недоступна: отдаётся кэш, для навигации — fallback на index.html
 online=false;
 handlers.fetch({request:{method:'GET',url:'http://localhost/game/pwa.js',mode:'no-cors'},respondWith:p=>{resp=p}});
 const r2=await resp;
 assert(r2&&r2.body==='./game/pwa.js','offline: файл отдаётся из кэша');
 handlers.fetch({request:{method:'GET',url:'http://localhost/unknown-route',mode:'navigate'},respondWith:p=>{resp=p}});
 const r3=await resp;
 assert(r3&&r3.body==='./index.html','offline: навигация падает на ./index.html');
 // POST и чужие origin не перехватываются
 let called=false;
 handlers.fetch({request:{method:'POST',url:'http://localhost/x'},respondWith:()=>{called=true}});
 handlers.fetch({request:{method:'GET',url:'https://other.example/x'},respondWith:()=>{called=true}});
 assert(!called,'POST и чужие origin не перехватываются SW');
 process.exit(process.exitCode||0);
})().catch(e=>{console.error('TEST ERROR',e);process.exit(1)});
