const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const {mountGame}=require('./lib/harness');
function boot(pre){return mountGame({setup:pre});}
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
 const bgImg=w.document.querySelector('#screen-login .login-bg-img');
 const logo=w.document.querySelector('#screen-login .login-logo');
 const title=w.document.querySelector('#screen-login .login-title');
 const subtitle=w.document.querySelector('#screen-login .login-subtitle');
 const sparks=w.document.querySelectorAll('#screen-login .login-sparks span');
 assert(bg&&card&&bgImg&&bgImg.getAttribute('src')==='./login-bg.webp'&&bg.querySelector('.login-sword-glow')&&bg.querySelector('.login-vignette'),'полноэкранный фон login-bg.webp со свечением меча и виньеткой');
 assert(logo&&title&&title.textContent==='CROWN OF ASHES'&&subtitle&&subtitle.textContent.includes('CHRONICLE I: NEW DAWN'),'логотип CROWN OF ASHES и подзаголовок CHRONICLE I: NEW DAWN');
 assert(sparks.length>=8&&sparks.length<=12,'8–12 парящих золотых искр');
 assert($('btn-login')&&$('btn-login').textContent==='ВОЙТИ В МИР','главная кнопка входа ВОЙТИ В МИР');
 const authCss=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(authCss.includes('width:100vw;height:100dvh')&&authCss.includes('object-fit:cover;object-position:center 35%')&&authCss.includes('prefers-reduced-motion:reduce'),'CSS логина: 100vw×100dvh, кадрирование center 35%, reduced-motion');
 assert(authCss.includes('background:radial-gradient(ellipse at center,rgba(10,8,6,.78) 0%,rgba(10,8,6,.35) 55%,transparent 80%)')&&authCss.includes('linear-gradient(180deg,#fff3c4 0%,#e5b84b 48%,#9e6f1e 100%)')&&authCss.includes('-webkit-background-clip:text'),'CSS логотипа: тёмная дымка и металлический золотой градиент');
 assert(authCss.includes('@keyframes cameraBreath')&&authCss.includes('@keyframes swordGlow')&&authCss.includes('@keyframes sparkRise')&&authCss.includes('@keyframes logoReveal')&&authCss.includes('@keyframes logoGlow'),'CSS анимации сцены и логотипа');
 assert(ev('soundMuted')===false && $('btn-mute-auth').textContent==='🔊','sound is on by default on first open');
 {
  const b=await boot(w=>w.localStorage.setItem('rpg_muted','1'));
  assert(b.w.eval('soundMuted')===false && b.w.localStorage.getItem('rpg_muted')===null,'legacy mute key does not silence first open');
  assert(b.w.localStorage.getItem('old_city_muted')===null,'default stays enabled until user toggles mute');
  b.w.close();
 }
 assert(ev("typeof startMenuMusic==='function' && typeof stopMenuMusic==='function'"),'menu music functions exist');
 assert(ev("typeof MENU_TRACKS==='undefined' && typeof setMenuTrack==='undefined' && typeof initMenuTrackPicker==='undefined' && typeof getMenuTrack==='undefined'"),'procedural menu tracks removed');
 assert(!$('music-track-select'),'track picker removed from login');
 const soundSrc=fs.readFileSync(path.join(dir,'sound.js'),'utf8');
 assert(fs.existsSync(path.join(dir,'loginmusic.ogg')) && soundSrc.includes("MENU_MUSIC_SRC='loginmusic.ogg'") && soundSrc.includes('new Audio('),'login uses loginmusic.ogg via Audio');
 assert(!/musicFlute|MUSIC_NOTES|MENU_TRACKS/.test(soundSrc),'no procedural menu music left');
 {
  const fake={plays:0,pauses:0,src:''};
  const b=await boot(w=>{
   w.Audio=function(src){this.src=src;this.paused=true;this.loop=false;this.volume=1;this.currentTime=0;
    this.play=()=>{this.paused=false;fake.plays++;fake.src=src;return Promise.resolve()};
    this.pause=()=>{this.paused=true;fake.pauses++};
   };
  });
  const bw=b.w,b$=id=>bw.document.getElementById(id),bev=c=>bw.eval(c);
  assert(fake.plays===1&&fake.src==='loginmusic.ogg','music auto-starts on login after init');
  assert(bev("menuMusicAudio.loop===true && menuMusicAudio.paused===false && menuMusicAudio.volume===0.55"),'audio loops at configured volume');
  bw.toggleMute();
  assert(bev('menuMusicAudio.paused')===true,'mute pauses login music');
  bw.toggleMute();
  assert(fake.plays===2&&bev('menuMusicAudio.paused')===false,'unmute resumes login music');
  bw.showScreen('city');
  assert(bev('menuMusicAudio.paused')===true&&bev('menuMusicAudio.currentTime')===0,'leaving auth stops menu music');
  const before=fake.plays;
  bw.showScreen('login');
  assert(fake.plays===before+1,'returning to login restarts menu music');
  assert(b.errs.length===0,'no runtime errors in file music scenario '+b.errs.join('|'));
  bw.close();
 }
 w.startMenuMusic=function(){w.__musicStarted=true};
 w.stopMenuMusic=function(){w.__musicStopped=true};
 w.goToLogin();
 assert(w.__musicStarted===true && ev('currentScreen')==='login','returning to login calls menu music');
 w.goToLogin();
 // submit via form event
 w.document.getElementById('login-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 assert(w.eval('currentScreen')==='creation','form submit with empty creds enters creation');
 assert(!w.document.body.classList.contains('in-auth'),'in-auth removed after login');
 // 3. saved game -> login goes straight to city
 ({w,errs}=boot(w=>{
  const st={version:5,created:true,classId:'warrior',level:3,xp:20,skillPoints:2,freePoints:1,credits:123,baseStats:{str:6,agi:3,end:3,int:3,wis:3,spr:3,luk:3},currentHp:10,inventory:[],equipped:{},skills:{},skillQueue:['w_slash',null,null,null],quests:{},wins:0,fights:0};
  w.localStorage.setItem('old_city_rpg_v5',JSON.stringify(st));
 }));
 assert(ev('state.created')===true && ev('state.level')===3,'save loaded');
 assert(w.eval('state.credits')===173 && w.eval("!('skillPoints' in state)"),'старые 2 очка умений конвертированы в +50 золота (123→173), поле skillPoints удалено');
 assert(w.eval("!('passiveSlots' in state)") && w.eval("Array.isArray(state.talents)&&state.talents.length===6&&state.talents.every(x=>x===null)"),'устаревшее поле passiveSlots очищено, таланты нормализованы в 6 слотов');
 assert(w.eval('state.version')===11 && w.eval('state.currentHp')===50,'старый сейв (version 5) масштабирует HP ×5: 10 → 50 (база HP 100)');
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
