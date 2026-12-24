const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
function boot(pre){
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 if(pre)pre(w);
 for(const f of ['data.js','i18n.js','state.js','sound.js','combat.js','game.js']){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 return {w,errs};
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
(async()=>{
 // 1. объединённый экран: анимированная заставка-фон + окно логина поверх
 let {w,errs}=boot();
 const $=id=>w.document.getElementById(id), ev=c=>w.eval(c);
 assert(w.document.body.classList.contains('in-auth'),'body starts in-auth (no HUD flash)');
 assert(!$('screen-city').classList.contains('active'),'city not active at load');
 assert(ev('currentScreen')==='login' && $('screen-login').classList.contains('active'),'at load the combined login screen is active');
 assert(!$('screen-splash'),'separate splash screen removed');
 const bg=w.document.querySelector('#screen-login .login-bg');
 const card=w.document.querySelector('#screen-login .login-card');
 assert(bg&&card&&bg.querySelector('.lb-castle')&&bg.querySelector('.lb-embers'),'animated splash background is inside login');
 assert(ev("typeof startMenuMusic==='function' && typeof stopMenuMusic==='function'"),'procedural menu music functions exist');
 assert(ev('MENU_TRACKS.length')>=3 && ev('MENU_TRACKS.every(t=>Array.isArray(t.melody)&&t.melody.length>0)'),'несколько оригинальных флейтовых мелодий');
 assert(!/musicPad|musicHarp|MENU_CHORDS/.test(fs.readFileSync(path.join(dir,'sound.js'),'utf8')),'музыка меню состоит только из флейты');
 assert(ev("typeof setMenuTrack==='function' && typeof initMenuTrackPicker==='function'"),'выбор мелодии доступен');
 const sel=$('music-track-select');
 assert(sel&&sel.options.length===ev('MENU_TRACKS.length'),'в селекторе все мелодии');
 const first=ev('getMenuTrack().id');
 w.setMenuTrack('river');
 assert(w.localStorage.getItem('old_city_music')==='river' && ev('getMenuTrack().id')==='river','выбор мелодии сохраняется');
 assert(sel.options.length===ev('MENU_TRACKS.length')&&sel.value==='river','селектор синхронизирован с выбранной мелодией');
 w.setMenuTrack(first);
 w.startMenuMusic=function(){w.__musicStarted=true};
 w.stopMenuMusic=function(){w.__musicStopped=true};
 w.showScreen('city');
 assert(w.__musicStopped===true,'leaving auth stops menu music');
 w.goToLogin();
 assert(w.__musicStarted===true && ev('currentScreen')==='login','returning to login starts menu music');
 // submit via form event
 w.document.getElementById('login-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 assert(w.eval('currentScreen')==='creation','form submit with empty creds enters creation');
 assert(!w.document.body.classList.contains('in-auth'),'in-auth removed after login');
 // 3. saved game -> login goes straight to city
 ({w,errs}=boot(w=>{
  const st={version:5,created:true,classId:'warrior',level:3,xp:20,skillPoints:2,freePoints:1,credits:123,baseStats:{str:6,agi:3,end:3,int:3,wis:3,spr:3,luk:3},currentHp:10,inventory:[],equipped:{},skills:{},skillQueue:['w_slash',null,null,null],quests:{},wins:0,fights:0};
  w.localStorage.setItem('old_city_rpg_v5',JSON.stringify(st));
 }));
 assert(w.eval('state.created')===true && w.eval('state.level')===3,'save loaded');
 w.goToLogin();w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='city' && w.document.getElementById('screen-city').classList.contains('active'),'saved game: login -> city');
 assert(w.document.getElementById('hdr-char-lvl').textContent==='3','HUD level after login');
 assert(w.document.getElementById('hud-name').textContent==='Странник','HUD nickname after login');
 // 4. reset from game goes to login and clears save, then old save does not return
 w.resetProgress();
 assert(w.eval('currentScreen')==='login' && w.eval('state.created')===false && w.localStorage.getItem('old_city_rpg_v5')===null,'reset clears save & shows login');
 w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='creation','after reset login -> creation');
 assert(errs.length===0,'no runtime errors '+errs.join('|'));
 process.exit(process.exitCode||0);
})().catch(e=>{console.error(e);process.exit(1)});
