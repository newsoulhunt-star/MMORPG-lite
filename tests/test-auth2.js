const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const {mountGame}=require('./lib/harness');
function boot(pre){return mountGame({setup:pre});}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
(async()=>{
 // 1. сплэш-прелоадер и объединённый экран входа
 let {w,errs}=boot();
 const $=id=>w.document.getElementById(id), ev=c=>w.eval(c);
 assert(w.document.body.classList.contains('in-auth'),'body starts in-auth (no HUD flash)');
 assert(!$('screen-city').classList.contains('active'),'city not active at load');
 assert(ev('currentScreen')==='splash' && $('screen-splash').classList.contains('active') && !$('screen-login').classList.contains('active'),'at load the splash preloader is active and login waits');
 const splash=$('screen-splash');
 const splashBg=splash.querySelector('.splash-bg-img');
 const splashLogo=splash.querySelector('.splash-logo');
 const splashTitle=splash.querySelector('.splash-title');
 const splashSubtitle=splash.querySelector('.splash-subtitle');
 const splashSparks=splash.querySelectorAll('.splash-sparks span');
 assert(splashBg&&splashBg.getAttribute('src')==='./splash-bg.webp'&&splash.querySelector('.splash-moon-glow')&&splash.querySelector('.splash-ruin-glow')&&splash.querySelector('.splash-vignette'),'сплэш: фон splash-bg.webp, лунное свечение, тёплое свечение руин и виньетка');
 assert(splashLogo&&splashTitle&&splashTitle.textContent==='CROWN OF ASHES'&&splashSubtitle&&splashSubtitle.textContent.includes('CHRONICLE I: NEW DAWN'),'сплэш: логотип CROWN OF ASHES и CHRONICLE I: NEW DAWN');
 assert(splashSparks.length>=10&&splashSparks.length<=14,'сплэш: 10–14 золотисто-оранжевых искр');
 assert(splash.querySelectorAll('.chronicle-ornament').length===0&&splash.querySelectorAll('.chronicle-line').length===2&&splashSubtitle.querySelector('.chronicle-line:first-child')&&splashSubtitle.querySelector('.chronicle-line:last-child'),'сплэш: тонкие золотые линии-разделители без ромбов');
 assert($('splash-progress-label').textContent.includes('Загрузка мира')&&$('splash-progress-bar')&&$('splash-progress-fill')&&$('btn-splash-start')&&$('btn-splash-start').disabled===true&&splash.querySelector('.splash-start-label').textContent==='НАЖМИТЕ, ЧТОБЫ НАЧАТЬ','сплэш: прогресс-бар, подпись загрузки и скрытая неактивная рунная кнопка до 100%');
 const sessionSrc=fs.readFileSync(path.join(dir,'game/session.js'),'utf8');
 const preloadFiles=['./splash-bg.webp','./login-bg.webp','./loginmusic.ogg','./maintownmusic.ogg'];
 assert(sessionSrc.includes('const PRELOAD_ASSETS=[')&&preloadFiles.every(p=>sessionSrc.includes("'"+p+"'"))&&preloadFiles.every(p=>fs.existsSync(path.join(dir,p.slice(2)))),'PRELOAD_ASSETS содержит splash/login арт, loginmusic.ogg и maintownmusic.ogg');
 assert(sessionSrc.includes('const SPLASH_MIN_MS=1800')&&sessionSrc.includes('const SPLASH_TIMEOUT_MS=4000')&&sessionSrc.includes('const SPLASH_EXIT_MS=950')&&sessionSrc.includes('const timeProgress=Math.min(1,elapsed/SPLASH_MIN_MS)')&&sessionSrc.includes('const target=Math.min(real,timeProgress)')&&sessionSrc.includes('function easeOutCubic(')&&sessionSrc.includes('displayProgress')&&sessionSrc.includes('requestAnimationFrame'),'прогресс: rAF-цикл, easeOutCubic, displayProgress, минимум 1.8 с, таймаут 4 с и переход 0.95 с');
 assert(sessionSrc.includes('new Image()')&&sessionSrc.includes("audio.preload='auto'")&&sessionSrc.includes('img.onerror=done')&&sessionSrc.includes('audio.onerror=done'),'безопасный предзагрузчик изображений и аудио');
 const bg=w.document.querySelector('#screen-login .login-bg');
 const card=w.document.querySelector('#screen-login .login-card');
 const bgImg=w.document.querySelector('#screen-login .login-bg-img');
 const logo=w.document.querySelector('#screen-login .login-logo');
 const title=w.document.querySelector('#screen-login .login-title');
 const subtitle=w.document.querySelector('#screen-login .login-subtitle');
 const sparks=w.document.querySelectorAll('#screen-login .login-sparks span');
 assert(bg&&card&&bgImg&&bgImg.getAttribute('src')==='./login-bg.webp'&&bg.querySelector('.login-sword-glow')&&bg.querySelector('.login-vignette'),'полноэкранный фон login-bg.webp со свечением меча и виньеткой');
 assert(logo&&title&&title.textContent==='CROWN OF ASHES'&&subtitle&&subtitle.textContent.includes('CHRONICLE I: NEW DAWN'),'логотип CROWN OF ASHES и подзаголовок CHRONICLE I: NEW DAWN');
 assert(subtitle.querySelectorAll('.chronicle-ornament').length===0&&subtitle.querySelectorAll('.chronicle-line').length===2,'логотип: подзаголовок с чистыми линиями без ромбов');
 assert(sparks.length>=8&&sparks.length<=12,'8–12 парящих золотых искр');
 assert($('btn-login')&&$('btn-login').textContent==='ВОЙТИ В МИР','главная кнопка входа ВОЙТИ В МИР');
 assert(w.document.querySelector('.login-hint').textContent==='Введите имя и пароль, чтобы сохранить героя в этом браузере','атмосферная подсказка на экране входа');
 const authCss=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(authCss.includes('width:100vw;height:100dvh')&&authCss.includes('object-fit:cover;object-position:center 62%')&&authCss.includes('prefers-reduced-motion:reduce'),'CSS логина: 100vw×100dvh, кадрирование center 62% (воин и меч выше), reduced-motion');
 assert(authCss.includes('@keyframes cameraBreath{0%{transform:scale(1)}100%{transform:scale(1.035)}}')&&authCss.includes('transform-origin:center 62%'),'CSS логина: мягкое дыхание камеры scale(1→1.035) без обрезки низа арта');
 assert(authCss.includes('.splash-logo,.login-logo{position:absolute;z-index:2;top:clamp(92px,16.5dvh,145px)'),'CSS логотипов: единое положение top clamp(92px, 16.5dvh, 145px) на сплэше и логине');
 assert(authCss.includes('.login-card{position:relative;z-index:2;width:min(300px,calc(100vw - 32px))')&&authCss.includes('padding:11px 14px 10px')&&authCss.includes('.login-input{width:100%')&&authCss.includes('font-size:.68rem;padding:7px 9px')&&authCss.includes('#screen-login .login-btn{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;width:100%;min-width:176px;min-height:37px')&&authCss.includes('.login-hint{font-size:.5rem')&&authCss.includes('#screen-login{position:fixed;inset:0;z-index:1;width:100vw;height:100dvh;min-height:100dvh;padding:0 16px max(14px, env(safe-area-inset-bottom,14px))'),'CSS логина: компактная форма ~20%, ширина min(300px, 100vw-32px) и отступ снизу 14px/safe-area');
 assert(authCss.includes('background:radial-gradient(ellipse at center,rgba(10,8,6,.78) 0%,rgba(10,8,6,.35) 55%,transparent 80%)')&&authCss.includes('linear-gradient(180deg,#fff3c4 0%,#e5b84b 48%,#9e6f1e 100%)')&&authCss.includes('-webkit-background-clip:text'),'CSS логотипа: тёмная дымка и металлический золотой градиент');
 assert(authCss.includes('@keyframes cameraBreath')&&authCss.includes('@keyframes swordGlow')&&authCss.includes('@keyframes sparkRise')&&authCss.includes('@keyframes logoReveal')&&authCss.includes('@keyframes logoGlow'),'CSS анимации сцены и логотипа');
 assert(authCss.includes('#screen-login.auth-cinematic .login-card{animation:authCardReveal .5s cubic-bezier(.2,.7,.2,1) .45s both}')&&authCss.includes('@keyframes authCardReveal{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:translateY(0)}}')&&authCss.includes('#screen-login.auth-revealed .login-card{animation:none;opacity:1;transform:none}'),'CSS кинематографичного входа: форма логина проявляется opacity 0→1 и translateY(12px)→0 с задержкой 0.45 с');
 const hudSrc=fs.readFileSync(path.join(dir,'ui/hud.js'),'utf8');
 assert(hudSrc.includes('function beginAuthCinematicEntry(')&&hudSrc.includes('function finishAuthCinematicEntry(')&&hudSrc.includes('function resetAuthCinematicEntry('),'ui/hud.js: классы кинематографичного проявления формы входа');
 assert(authCss.includes('#screen-splash{position:fixed;inset:0;z-index:150;width:100vw;height:100dvh;min-height:100dvh;padding:0;overflow:hidden')&&authCss.includes('#screen-splash.leaving{opacity:0;pointer-events:none}')&&authCss.includes('transition:opacity .6s ease-in-out .35s')&&authCss.includes('.splash-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#05060b;transform:scale(1);transition:transform .6s ease-in-out .35s')&&authCss.includes('#screen-splash.leaving .splash-bg{transform:scale(1.08)}'),'CSS сплэша: фиксированный 100vw×100dvh без скролла, фон scale(1→1.08) и плавное растворение opacity за 0.6 с с задержкой 0.35 с');
 assert(authCss.includes('.splash-bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 25%')&&authCss.includes('@keyframes splashCameraBreath{0%{transform:scale(1)}100%{transform:scale(1.04)}}')&&authCss.includes('animation:splashCameraBreath 16s ease-in-out infinite alternate')&&authCss.includes('@keyframes splashMoonPulse')&&authCss.includes('@keyframes splashRuinFlicker')&&authCss.includes('@keyframes splashSparkRise'),'CSS фона сплэша: cover center 25%, дыхание камеры 16 с до scale(1.04), пульс луны, мерцание руин и искры');
 assert(authCss.includes('.splash-sparks{position:absolute;inset:0;overflow:hidden;pointer-events:none}')&&authCss.includes('.splash-moon-glow{')&&authCss.includes('.splash-ruin-glow{'),'CSS сплэша: свечения и искры не перехватывают клики');
 assert(authCss.includes('.splash-center{position:absolute;left:50%;top:65%')&&authCss.includes('.splash-progress-bar{position:relative;width:min(270px,76vw);height:8px')&&authCss.includes('inset 0 2px 4px rgba(0,0,0,0.85)')&&authCss.includes('linear-gradient(90deg,#6e4710 0%,#d4af37 50%,#fff3c4 100%)')&&authCss.includes('box-shadow:0 0 12px #f6d365')&&authCss.includes('.splash-progress-fill::before')&&authCss.includes('@keyframes splashProgressSheen')&&authCss.includes('.splash-progress-fill::after')&&authCss.includes('.splash-progress-notch')&&authCss.includes('.splash-progress-bar::before'),'CSS сплэша: кнопка/прогресс в нижней трети (top:65%), кованый прогресс-бар 270px/8px с ромбами, бликом, искрой и золотым градиентом');
 assert(authCss.includes('.splash-rune-btn{position:relative;width:116px;height:116px;border-radius:50%')&&authCss.includes('conic-gradient(from 140deg')&&authCss.includes('inset 0 2px 2px rgba(255,238,189,.24)')&&authCss.includes('0 10px 25px rgba(0,0,0,0.9)')&&authCss.includes('inset 0 2px 4px rgba(180,220,255,0.35)')&&authCss.includes('inset 0 -4px 8px rgba(0,0,0,0.9)')&&authCss.includes('filter:drop-shadow(0 7px 10px rgba(0,0,0,.68))')&&authCss.includes('animation:splashRuneSpin 28s linear infinite')&&authCss.includes('animation:splashRuneSpinRev 24s linear infinite')&&authCss.includes('.splash-rune-btn.burst .splash-rune-ring-outer{animation-duration:.65s}')&&authCss.includes('.splash-rune-btn.burst .splash-rune-ring-inner{animation-duration:.55s}')&&authCss.includes('@keyframes splashRuneSpin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}')&&authCss.includes('@keyframes splashRuneSpinRev{0%{transform:rotate(0deg)}100%{transform:rotate(-360deg)}}')&&authCss.includes('@keyframes splashRuneRingBurst{0%{transform:scale(1);opacity:1}100%{transform:scale(1.45);opacity:0}}')&&authCss.includes('@keyframes splashSealFlash')&&authCss.includes('.splash-rune-btn:active{transform:scale(.96)')&&authCss.includes('@keyframes splashRuneWave'),'CSS рунной кнопки: объёмный камень с лунными бликами и падающей тенью, встречные кольца 28с/24с, ускорение и scale(1→1.45) при активации, scale(.96) и волна');
 assert(authCss.includes('.splash-rune-bronze-outer{')&&authCss.includes('.splash-rune-stone{')&&authCss.includes('.splash-rune-bevel-hi{')&&authCss.includes('.splash-rune-moon-hi{')&&authCss.includes('.splash-rune-deep-sh{')&&authCss.includes('.splash-rune-bevel-sh{')&&authCss.includes('.splash-rune-notches circle{')&&authCss.includes('.splash-rune-bronze-inner{')&&authCss.includes('.splash-rune-core{')&&authCss.includes('.splash-rune-core-glow{')&&authCss.includes('.splash-rune-core-ice{')&&authCss.includes('.splash-rune-ice-veil{')&&authCss.includes('.splash-rune-relief{')&&authCss.includes('.splash-rune-glyphs-outer{')&&authCss.includes('.splash-rune-glyphs-inner{font-size:8px;letter-spacing:2.2px;fill:#80d8ff;filter:drop-shadow(0 0 6px rgba(79,195,247,0.8))')&&authCss.includes('.splash-rune-btn:hover:not(:disabled) .splash-rune-glyphs'),'CSS рунной кнопки: бронзовые обода, лунные блики/тени, насечки и фаски, обсидиановая сердцевина с ледяным голубым свечением и светящиеся руны');
 const htmlSrc=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assert(htmlSrc.includes('feTurbulence')&&htmlSrc.includes('url(#splashRuneStoneTex)')&&htmlSrc.includes('splashRuneCoreGrad')&&htmlSrc.includes('radialGradient id="splashRuneCoreGlow"')&&htmlSrc.includes('splashRuneIceGrad')&&htmlSrc.includes('#4fc3f7')&&htmlSrc.includes('#80d8ff')&&htmlSrc.includes('splashRuneMoonGrad')&&htmlSrc.includes('class="splash-rune-moon-hi"')&&htmlSrc.includes('class="splash-rune-notches"')&&htmlSrc.includes('class="splash-rune-ring-art"')&&htmlSrc.includes('class="splash-rune-core-ice"')&&htmlSrc.includes('class="splash-rune-ice-veil"')&&htmlSrc.includes('class="splash-rune-relief"')&&htmlSrc.includes('splash-rune-wave-2')&&htmlSrc.includes('splashRuneOrbitOuter')&&htmlSrc.includes('splashRuneOrbitInner')&&!htmlSrc.includes('splash-rune-crest')&&!htmlSrc.includes('splashRuneCrestGrad'),'SVG рунной кнопки: фактура камня, бронза, лунный градиент/дуга, насечки, голубая сердцевина и контуры, двойная волна и без плоской короны/меча');
 assert(authCss.includes('.splash-start-label{')&&authCss.includes('letter-spacing:.18em')&&authCss.includes('animation:splashTapPulse')&&authCss.includes('transition:opacity .4s ease,transform .4s ease')&&authCss.includes('.splash-ready .splash-start-wrap{opacity:1;transform:scale(1);pointer-events:auto;transition-delay:.08s}')&&authCss.includes('.splash-ready .splash-progress-wrap{opacity:0'),'CSS готовности сплэша: подпись TAP TO START с пульсом, прогресс растворяется за 0.4 с, кнопка мягко проявляется scale(.9→1)');
 assert(authCss.includes('.login-title,.splash-title{')&&authCss.includes('"Cinzel Decorative","Cinzel","Times New Roman",serif')&&authCss.includes('font-size:clamp(1.6rem,6.8vw,3.7rem)')&&authCss.includes('.login-subtitle,.splash-subtitle{')&&authCss.includes('font-size:clamp(.62rem,1.65vw,.86rem)')&&authCss.includes('.chronicle-line{')&&!authCss.includes('.chronicle-ornament')&&!authCss.includes('.splash-title{font-family')&&!authCss.includes('.splash-subtitle{margin-top'),'единый готический логотип сплэша и логина: одинаковые размеры +10% и чистые линии без ромбов');
 assert(authCss.includes('.splash-bg-img,.splash-moon-glow,.splash-ruin-glow,.splash-sparks span')&&authCss.includes('.splash-rune-ring,.splash-rune-ring-art')&&authCss.includes('#screen-login.auth-cinematic .login-card')&&authCss.includes('#screen-splash,.splash-bg,.splash-progress-wrap,.splash-start-wrap,.splash-progress-fill{transition:none}'),'prefers-reduced-motion отключает анимации и переходы сплэша и кинематографичного логина');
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
 assert(fs.existsSync(path.join(dir,'maintownmusic.ogg')) && soundSrc.includes("CITY_MUSIC_SRC='maintownmusic.ogg'") && soundSrc.includes('function isCityMusicScreen') && soundSrc.includes('function startCityMusic') && soundSrc.includes('function stopCityMusic') && soundSrc.includes('function startMusicForScreen'),'музыка города maintownmusic.ogg и переключение треков по экрану');
 assert(!/musicFlute|MUSIC_NOTES|MENU_TRACKS/.test(soundSrc),'no procedural menu music left');
 {
  const t=await boot();
  const tw=t.w,tev=c=>tw.eval(c);
  const start=Date.now();
  tev('clearSplashTimers(); splashPreloadDone=PRELOAD_ASSETS.length; splashForcedDone=false; splashReady=false; splashLeaving=false; displayProgress=0; splashStartAt='+start+'; splashLastFrameAt='+start+'; setSplashProgress(0,false); updateSplashProgress('+start+');');
  assert(tev('splashReady')===false&&tev('splashCurrentPercent')===0&&tw.document.getElementById('btn-splash-start').disabled===true,'прогресс стартует с 0%, кнопка неактивна до 100%');
  tw.splashStartClick({preventDefault(){}});
  assert(tev('currentScreen')==='splash','клик до 100% не уводит со сплэша');
  let now=start,prevPct=0,monotonic=true,maxStep=0,seen=new Set([0]);
  for(let i=0;i<60;i++){now+=16;tev('updateSplashProgress('+now+')');const pct=tev('splashCurrentPercent');if(pct<prevPct)monotonic=false;maxStep=Math.max(maxStep,pct-prevPct);prevPct=pct;seen.add(pct)}
  assert(tev('splashReady')===false&&prevPct>0&&prevPct<100&&monotonic&&maxStep<=3,'rAF-прогресс плавно растёт без скачка 0→100 (на 0.96 с: '+prevPct+'%, шаг ≤ '+maxStep+'%)');
  for(let i=0;i<60&&!tev('splashReady');i++){now+=16;tev('updateSplashProgress('+now+')');const pct=tev('splashCurrentPercent');if(pct<prevPct)monotonic=false;maxStep=Math.max(maxStep,pct-prevPct);prevPct=pct;seen.add(pct)}
  assert(tev('splashReady')===true&&tev('splashCurrentPercent')===100&&monotonic&&tw.document.getElementById('screen-splash').classList.contains('splash-ready')&&tw.document.getElementById('btn-splash-start').disabled===false&&tw.document.getElementById('splash-progress-fill').style.width==='100%','100% после минимум 1.8 с: прогресс плавно дошёл до конца, рунная кнопка активна');
  assert(seen.size>=8,'счётчик процентов прошёл промежуточные значения: '+[...seen].slice(0,8).join(',')+'…');
  tw.splashStartClick({preventDefault(){}});
  assert(tev('currentScreen')==='login'&&tw.document.getElementById('screen-login').classList.contains('active')&&tw.document.getElementById('screen-splash').classList.contains('leaving')&&tw.document.getElementById('btn-splash-start').classList.contains('burst')&&tw.document.getElementById('screen-login').classList.contains('auth-cinematic'),'клик после 100% запускает кинематографичный переход: логин под сплэшем, печать burst, форма с задержкой');
  await new Promise(r=>setTimeout(r,1000));
  assert(!tw.document.getElementById('screen-splash').classList.contains('active')&&!tw.document.getElementById('screen-splash').classList.contains('leaving')&&tev('splashTransitioning')===false&&!tw.document.getElementById('btn-splash-start').classList.contains('burst')&&tw.document.getElementById('screen-login').classList.contains('auth-revealed')&&!tw.document.getElementById('screen-login').classList.contains('auth-cinematic'),'через 0.95 с сплэш скрыт, форма входа закреплена в финальном положении');
  t.close();
 }
 {
  const fake={plays:0,pauses:0,src:'',srcs:[]};
  const b=await boot(w=>{
   w.Audio=function(src){this.src=src;this.paused=true;this.loop=false;this.volume=1;this.currentTime=0;
    this.play=()=>{this.paused=false;fake.plays++;fake.src=src;fake.srcs.push(src);return Promise.resolve()};
    this.pause=()=>{this.paused=true;fake.pauses++};
   };
  });
  const bw=b.w,b$=id=>bw.document.getElementById(id),bev=c=>bw.eval(c);
  assert(fake.plays===0,'пока открыт сплэш, музыка входа ещё не запускается');
  assert(bw.eval('currentScreen')==='splash'&&bw.eval('menuMusicAudio')===null,'до клика по руне меню-аудио не создаётся');
  bw.finishSplashLoading();
  assert(bev('splashReady')===true&&b$('btn-splash-start').disabled===false,'готовность сплэша включает рунную кнопку');
  bw.splashStartClick({preventDefault(){}});
  assert(fake.plays===1&&fake.src==='loginmusic.ogg','клик по руне сразу запускает loginmusic.ogg');
  assert(bev("menuMusicAudio.loop===true && menuMusicAudio.paused===false && menuMusicAudio.volume===0.55"),'audio loops at configured volume');
  bw.dismissSplashImmediate();
  bw.toggleMute();
  assert(bev('menuMusicAudio.paused')===true,'mute pauses login music');
  bw.toggleMute();
  assert(fake.plays===2&&bev('menuMusicAudio.paused')===false,'unmute resumes login music');
  bw.showScreen('city');
  assert(bev('menuMusicAudio.paused')===true&&bev('menuMusicAudio.currentTime')===0,'leaving auth stops menu music');
  assert(fake.srcs[fake.srcs.length-1]==='maintownmusic.ogg'&&bev('cityMusicAudio && cityMusicAudio.paused===false && cityMusicAudio.loop===true'),'вход в город запускает maintownmusic.ogg');
  const before=fake.plays;
  bw.showScreen('login');
  assert(fake.plays===before+1,'returning to login restarts menu music');
  assert(bev('cityMusicAudio && cityMusicAudio.paused===true'),'возврат на логин останавливает музыку города');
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
