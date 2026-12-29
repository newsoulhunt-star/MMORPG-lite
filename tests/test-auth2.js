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
 assert(!$('splash-progress-label')&&!$('splash-progress-bar')&&!$('splash-progress-fill')&&!$('splash-progress-ember')&&!splash.querySelector('.splash-progress-wrap')&&$('btn-splash-start')&&$('btn-splash-start').disabled===true&&splash.querySelectorAll('.splash-rune-glyph').length===48&&splash.querySelector('.splash-start-label').textContent==='НАЖМИТЕ, ЧТОБЫ НАЧАТЬ'&&splash.querySelector('.splash-rune-ornament-svg'),'сплэш без полосы/процентов: 48 рун-сегментов на кольцах, центральный орнамент, неактивная кнопка и подпись до 100%');
 const sessionSrc=fs.readFileSync(path.join(dir,'game/session.js'),'utf8');
 const preloadFiles=['./splash-bg.webp','./login-bg.webp','./loginmusic.ogg','./maintownmusic.ogg'];
 assert(sessionSrc.includes('const PRELOAD_ASSETS=[')&&preloadFiles.every(p=>sessionSrc.includes("'"+p+"'"))&&preloadFiles.every(p=>fs.existsSync(path.join(dir,p.slice(2)))),'PRELOAD_ASSETS содержит splash/login арт, loginmusic.ogg и maintownmusic.ogg');
 assert(sessionSrc.includes('const SPLASH_MIN_MS=2500')&&sessionSrc.includes('const SPLASH_TIMEOUT_MS=4000')&&sessionSrc.includes('const SPLASH_EXIT_MS=1350')&&sessionSrc.includes('const progress=Math.min(realProgress,(now-startTime)/2500)')&&sessionSrc.includes('function easeOutCubic(')&&sessionSrc.includes('displayProgress')&&sessionSrc.includes('requestAnimationFrame')&&sessionSrc.includes('function applySplashSealProgress(')&&sessionSrc.includes('--splash-progress')&&sessionSrc.includes("classList.toggle('lit'")&&!sessionSrc.includes('splash-progress-fill')&&!sessionSrc.includes('splash-progress-bar')&&!sessionSrc.includes('splash-progress-label'),'прогресс печати: rAF-цикл 2.5 с, easeOutCubic, displayProgress, зажигание рун .lit и --splash-progress без прогресс-бара');
 assert(sessionSrc.includes('new Image()')&&sessionSrc.includes("audio.preload='auto'")&&sessionSrc.includes('img.onerror=done')&&sessionSrc.includes('audio.onerror=done'),'безопасный предзагрузчик изображений и аудио');
 assert(sessionSrc.includes('function splashPointerDown(ev)')&&sessionSrc.includes('function splashStartClick(ev)')&&sessionSrc.includes('function splashTouchEnd(ev)')&&sessionSrc.includes('function splashActivateSplash()')&&sessionSrc.includes('function beginSplashExit()')&&sessionSrc.includes("if(typeof playLoginMusic==='function')playLoginMusic();")&&sessionSrc.includes("if(typeof startMenuMusic==='function')startMenuMusic();")&&sessionSrc.includes("currentScreen==='splash'||currentScreen==='login'||currentScreen==='creation'))return"),'pointerdown даёт мгновенную вспышку, click/touchend синхронно запускают playLoginMusic и переход; тик КД пропущен на сплэше/входе');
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
 assert(!w.document.querySelector('.login-hint')&&!w.document.querySelector('#screen-login .login-label')&&w.document.querySelectorAll('#screen-login label').length===0&&$('login-user').getAttribute('placeholder')==='Логин'&&$('login-pass').getAttribute('placeholder')==='Пароль'&&$('login-user').getAttribute('aria-label')==='Логин'&&$('login-pass').getAttribute('aria-label')==='Пароль','на экране входа нет текстовых меток и подсказки: только плейсхолдеры Логин/Пароль и aria-label');
 const authCss=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(authCss.includes('width:100vw;height:100dvh')&&authCss.includes('object-fit:cover;object-position:center 62%')&&authCss.includes('prefers-reduced-motion:reduce'),'CSS логина: 100vw×100dvh, кадрирование center 62% (воин и меч выше), reduced-motion');
 assert(authCss.includes('@keyframes cameraBreath{0%{transform:scale(1)}100%{transform:scale(1.035)}}')&&authCss.includes('transform-origin:center 62%'),'CSS логина: мягкое дыхание камеры scale(1→1.035) без обрезки низа арта');
 assert(authCss.includes('.splash-logo,.login-logo{position:absolute;z-index:2;top:clamp(92px,16.5dvh,145px)'),'CSS логотипов: единое положение top clamp(92px, 16.5dvh, 145px) на сплэше и логине');
 assert(authCss.includes('.login-card{position:relative;z-index:2;width:min(300px,calc(100vw - 32px))')&&authCss.includes('padding:10px 14px 9px')&&authCss.includes('.login-input{width:100%')&&authCss.includes('font-size:.68rem;padding:7px 9px')&&authCss.includes('#screen-login .login-btn{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;width:100%;min-width:176px;min-height:37px')&&!authCss.includes('.login-hint')&&!authCss.includes('.login-label')&&authCss.includes('#screen-login{position:fixed;inset:0;z-index:1;width:100vw;height:100dvh;min-height:100dvh;padding:0 16px max(14px, env(safe-area-inset-bottom,14px))'),'CSS логина: компактная форма ~20% без меток и подсказки, ширина min(300px, 100vw-32px) и отступ снизу 14px/safe-area');
 assert(authCss.includes('background:radial-gradient(ellipse at center,rgba(10,8,6,.78) 0%,rgba(10,8,6,.35) 55%,transparent 80%)')&&authCss.includes('linear-gradient(180deg,#fff3c4 0%,#e5b84b 48%,#9e6f1e 100%)')&&authCss.includes('-webkit-background-clip:text'),'CSS логотипа: тёмная дымка и металлический золотой градиент');
 assert(authCss.includes('@keyframes cameraBreath')&&authCss.includes('@keyframes swordGlow')&&authCss.includes('@keyframes sparkRise')&&authCss.includes('@keyframes logoReveal')&&authCss.includes('@keyframes logoGlow'),'CSS анимации сцены и логотипа');
 assert(authCss.includes('#screen-login.auth-cinematic .login-card{animation:authCardReveal .7s cubic-bezier(.22,1,.36,1) .65s both}')&&authCss.includes('@keyframes authCardReveal{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:translateY(0)}}')&&authCss.includes('#screen-login.auth-revealed .login-card{animation:none;opacity:1;transform:none}'),'CSS кинематографичного входа: форма логина проявляется opacity 0→1 и translateY(12px)→0 за 0.65–1.35 с');
 const hudSrc=fs.readFileSync(path.join(dir,'ui/hud.js'),'utf8');
 assert(hudSrc.includes('function beginAuthCinematicEntry(')&&hudSrc.includes('function finishAuthCinematicEntry(')&&hudSrc.includes('function resetAuthCinematicEntry('),'ui/hud.js: классы кинематографичного проявления формы входа');
 assert(authCss.includes('#screen-splash{position:fixed;inset:0;z-index:150;width:100vw;height:100dvh;min-height:100dvh;padding:0;overflow:hidden')&&authCss.includes('#screen-splash.leaving{opacity:0;pointer-events:none}')&&authCss.includes('transition:opacity .9s cubic-bezier(.22,1,.36,1) .45s')&&authCss.includes('.splash-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#05060b;transform:scale(1);transition:transform .9s cubic-bezier(.22,1,.36,1) .45s')&&authCss.includes('#screen-splash.leaving .splash-bg{transform:scale(1.07)}'),'CSS сплэша: фиксированный 100vw×100dvh без скролла, фон scale(1→1.07) и растворение opacity за 0.45–1.35 с на cubic-bezier(.22,1,.36,1)');
 assert(authCss.includes('.splash-bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 25%')&&authCss.includes('@keyframes splashCameraBreath{0%{transform:scale(1)}100%{transform:scale(1.04)}}')&&authCss.includes('animation:splashCameraBreath 16s ease-in-out infinite alternate')&&authCss.includes('@keyframes splashMoonPulse')&&authCss.includes('@keyframes splashRuinFlicker')&&authCss.includes('@keyframes splashSparkRise'),'CSS фона сплэша: cover center 25%, дыхание камеры 16 с до scale(1.04), пульс луны, мерцание руин и искры');
 assert(authCss.includes('.splash-sparks{position:absolute;inset:0;overflow:hidden;pointer-events:none}')&&authCss.includes('.splash-moon-glow{')&&authCss.includes('.splash-ruin-glow{'),'CSS сплэша: свечения и искры не перехватывают клики');
 assert(authCss.includes('.splash-center{position:absolute;left:50%;top:65%')&&!authCss.includes('.splash-progress-bar')&&!authCss.includes('.splash-progress-label')&&!authCss.includes('.splash-progress-fill')&&!authCss.includes('.splash-progress-ember')&&!authCss.includes('.splash-progress-wrap')&&authCss.includes('.splash-start-wrap{grid-area:1/1;display:flex;flex-direction:column;align-items:center')&&authCss.includes('opacity:1;transform:none;pointer-events:none')&&authCss.includes('.splash-rune-glyph-outer.lit{fill:#ffd782')&&authCss.includes('.splash-rune-glyph-inner.lit{fill:#9fe9ff')&&authCss.includes('opacity:calc(.08 + var(--splash-progress,0)*.92)'),'CSS сплэша без прогресс-бара: печать видна сразу, руны зажигаются .lit золотым/голубым, орнамент и свечение растут от --splash-progress');
 const cssRule=sel=>{const l=authCss.split('\n').find(x=>x.trim().startsWith(sel));return l||''};
 assert(authCss.includes('.splash-rune-btn{--splash-progress:0;position:relative;width:116px;height:116px;border-radius:50%')&&authCss.includes('conic-gradient(from 140deg')&&authCss.includes('touch-action:manipulation')&&authCss.includes('pointer-events:none')&&authCss.includes('.splash-ready .splash-rune-btn{pointer-events:auto;animation:splashReadyPulse .58s cubic-bezier(.22,1,.36,1)}')&&authCss.includes('.splash-rune-layer{position:absolute;inset:0;')&&authCss.includes('will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden')&&authCss.includes('transform:translateZ(0)')&&authCss.includes('.splash-rune-layer-outer{animation:spin-cw 36s linear infinite}')&&authCss.includes('.splash-rune-layer-inner{animation:spin-ccw 28s linear infinite}')&&authCss.includes('@keyframes spin-cw{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}')&&authCss.includes('@keyframes spin-ccw{0%{transform:rotate(0deg)}100%{transform:rotate(-360deg)}}')&&authCss.includes('.splash-rune-btn.burst .splash-rune-orbit-svg{animation:splashRuneRingBurst .65s cubic-bezier(.22,1,.36,1) forwards}')&&authCss.includes('@keyframes splashRuneRingBurst{0%{transform:scale(1);opacity:1}100%{transform:scale(1.55);opacity:0}}')&&authCss.includes('.splash-rune-btn.burst .splash-rune-ornament-svg{animation:splashOrnamentPress .12s ease-out both}')&&authCss.includes('@keyframes splashOrnamentPress{0%{transform:scale(1)}100%{transform:scale(1.12)}}')&&authCss.includes('.splash-rune-btn.burst .splash-rune-flash{animation:splashRuneFlash .12s ease-out both}')&&authCss.includes('.splash-rune-btn:active{transform:scale(.96)')&&!authCss.includes('splashRuneSpin')&&!authCss.includes('splashSealFlash')&&!authCss.includes('splashRuneShimmer')&&!authCss.includes('splashRuneIceFlow')&&!authCss.includes('splashRuneIceSpin')&&!authCss.includes('.splash-rune-svg')&&!/filter/.test(cssRule('.splash-rune-layer-outer'))&&!/filter/.test(cssRule('.splash-rune-layer-inner'))&&!/filter/.test(cssRule('.splash-rune-glyph'))&&!/filter/.test(cssRule('.splash-rune-ornament-svg'))&&!/filter/.test(cssRule('.splash-rune-btn{')),'CSS рунной печати: GPU-слои без фильтров на вращении, линейные spin-cw/ccw, pointer-events:none до готовности и авто+импульс после, вспышка орнамента за 120 мс, бурст колец 0.65 с, touch-action:manipulation');
 assert(authCss.includes('.splash-rune-bronze-outer{')&&authCss.includes('.splash-rune-stone{')&&authCss.includes('.splash-rune-ring-stone{')&&authCss.includes('.splash-rune-ring-stone-outer{stroke-width:9}')&&authCss.includes('.splash-rune-ring-stone-inner{stroke-width:11}')&&authCss.includes('.splash-rune-bevel-hi{fill:none;stroke:rgba(195,225,255,0.4)')&&authCss.includes('.splash-rune-moon-hi{')&&authCss.includes('.splash-rune-deep-sh{fill:none;stroke:rgba(0,0,0,0.92)')&&authCss.includes('.splash-rune-bevel-sh{fill:none;stroke:rgba(0,0,0,0.92)')&&authCss.includes('.splash-rune-ring-bevel-hi{')&&authCss.includes('.splash-rune-ring-bevel-sh{')&&authCss.includes('.splash-rune-notches circle{')&&authCss.includes('.splash-rune-cracks path{')&&authCss.includes('.splash-rune-groove{')&&authCss.includes('.splash-rune-bronze-inner{')&&authCss.includes('.splash-rune-core{')&&authCss.includes('.splash-rune-relief{')&&authCss.includes('.splash-rune-layer-glow{background:radial-gradient')&&authCss.includes('.splash-rune-glyph{font-family:"Cinzel","Times New Roman",serif;font-size:8px')&&authCss.includes('.splash-rune-glyph-inner{font-size:6.8px}')&&authCss.includes('.splash-rune-glyph-outer.lit{fill:#ffd782')&&authCss.includes('.splash-rune-glyph-inner.lit{fill:#9fe9ff')&&authCss.includes('.splash-rune-glyph-dot-outer.lit{')&&authCss.includes('.splash-rune-glyph-dot-inner.lit{')&&authCss.includes('.splash-rune-ornament-halo{')&&authCss.includes('radial-gradient(circle,rgba(128,216,255,.62)')&&authCss.includes('.splash-rune-ornament-svg{position:relative;z-index:1')&&authCss.includes('.splash-ornament-star{')&&authCss.includes('.splash-ornament-square{')&&authCss.includes('.splash-ornament-ray{')&&authCss.includes('.splash-ornament-glyphs text{')&&authCss.includes('#80d8ff')&&authCss.includes('#4fc3f7')&&authCss.includes('@keyframes splashOrnamentPulse')&&authCss.includes('@keyframes splashOrnamentPress{0%{transform:scale(1)}100%{transform:scale(1.12)}}')&&authCss.includes('@keyframes splashOrnamentHaloFlash')&&!authCss.includes('splash-crystal')&&!authCss.includes('splashCrystal')&&!authCss.includes('splashCrystalPress')&&!authCss.includes('splashCrystalHalo'),'CSS печати: базальт/бронза/трещины/насечки, руны 8/6.8px с .lit золотом/голубым, центральный сигил с восьмилучевой звездой/сеткой/древними знаками и пульсирующим ореолом #80d8ff/#4fc3f7 без кристалла');
 const htmlSrc=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const outerLayer=htmlSrc.slice(htmlSrc.indexOf('splash-rune-layer-outer'),htmlSrc.indexOf('splash-rune-layer-inner'));
 const innerLayer=htmlSrc.slice(htmlSrc.indexOf('splash-rune-layer-inner'),htmlSrc.indexOf('splash-rune-layer-ornament'));
 const ornamentLayer=htmlSrc.slice(htmlSrc.indexOf('splash-rune-layer-ornament'),htmlSrc.indexOf('splash-rune-flash'));
 (function(){
  assert(htmlSrc.includes('feTurbulence')&&htmlSrc.includes('url(#splashRuneStoneTex)')&&htmlSrc.includes('splashRuneCoreGrad')&&htmlSrc.includes('splashRuneStoneGrad')&&htmlSrc.includes('splashRuneMoonGrad')&&htmlSrc.includes('splashRuneBasaltGrad')&&htmlSrc.includes('feDropShadow')&&htmlSrc.includes('splashRuneInsetShadow')&&htmlSrc.includes('class="splash-rune-ring-stone splash-rune-ring-stone-outer"')&&htmlSrc.includes('class="splash-rune-ring-stone splash-rune-ring-stone-inner"')&&htmlSrc.includes('class="splash-rune-ring-bevel-hi"')&&htmlSrc.includes('class="splash-rune-ring-bevel-sh"')&&htmlSrc.includes('class="splash-rune-cracks"')&&htmlSrc.includes('class="splash-rune-moon-hi"')&&htmlSrc.includes('class="splash-rune-notches"')&&htmlSrc.includes('class="splash-rune-relief"')&&!htmlSrc.includes('splash-progress-')&&!htmlSrc.includes('splash-crystal')&&!htmlSrc.includes('splashCrystal')&&!htmlSrc.includes('splash-rune-crystal')&&!htmlSrc.includes('splash-rune-layer-crystal'),'статика рунной печати: базальтовые кольца с feDropShadow/внутренней тенью, трещины, насечки, бронзовые обода, рельеф сердцевины; без прогресс-бара и кристалла');
  assert((htmlSrc.match(/class="splash-rune-glyph /g)||[]).length===48&&(htmlSrc.match(/class="splash-rune-glyph-dot /g)||[]).length===48&&(htmlSrc.match(/data-ring="outer"/g)||[]).length===48&&(htmlSrc.match(/data-ring="inner"/g)||[]).length===48&&htmlSrc.includes('<div class="splash-rune-layer splash-rune-layer-outer"')&&htmlSrc.includes('<div class="splash-rune-layer splash-rune-layer-inner"')&&outerLayer.includes('splash-rune-glyph-outer')&&innerLayer.includes('splash-rune-glyph-inner')&&!outerLayer.includes('filter')&&!innerLayer.includes('filter')&&!outerLayer.includes('textPath')&&!innerLayer.includes('textPath'),'кольца печати: 24+24 отдельных руны по кругу по часовой стрелке (data-ring/index) + точки-разделители, отдельные GPU-слои без фильтров');
  assert(htmlSrc.includes('onpointerdown="splashPointerDown(event)"')&&htmlSrc.includes('onclick="splashStartClick(event)"')&&htmlSrc.includes('ontouchend="splashTouchEnd(event)"')&&ornamentLayer.includes('splash-rune-ornament-halo')&&ornamentLayer.includes('splash-rune-ornament-svg')&&ornamentLayer.includes('splash-ornament-star')&&ornamentLayer.includes('splash-ornament-square')&&ornamentLayer.includes('splash-ornament-ray')&&ornamentLayer.includes('splash-ornament-glyphs')&&ornamentLayer.includes('#80d8ff')&&ornamentLayer.includes('#4fc3f7')&&!ornamentLayer.includes('filter')&&htmlSrc.includes('class="splash-rune-flash"'),'центральный рунический орнамент-сигил (восьмилучевая звезда, переплетение линий, древние знаки #80d8ff/#4fc3f7) и обработчики pointerdown/click/touchend');
 })();
 assert(authCss.includes('.splash-start-label{')&&authCss.includes('letter-spacing:.18em')&&authCss.includes('opacity:0;transform:translateY(6px)')&&authCss.includes('.splash-ready .splash-start-label{opacity:1;transform:translateY(0);animation:splashTapPulse 2.4s ease-in-out .55s infinite}')&&authCss.includes('@keyframes splashReadyPulse')&&authCss.includes('.splash-ready .splash-rune-btn{pointer-events:auto;animation:splashReadyPulse .58s cubic-bezier(.22,1,.36,1)}'),'CSS готовности: подпись плавно появляется при 100% и пульсирует, печать даёт импульс готовности, кнопка включается');
 assert(authCss.includes('.login-title,.splash-title{')&&authCss.includes('"Cinzel Decorative","Cinzel","Times New Roman",serif')&&authCss.includes('font-size:clamp(1.6rem,6.8vw,3.7rem)')&&authCss.includes('.login-subtitle,.splash-subtitle{')&&authCss.includes('font-size:clamp(.62rem,1.65vw,.86rem)')&&authCss.includes('.chronicle-line{')&&!authCss.includes('.chronicle-ornament')&&!authCss.includes('.splash-title{font-family')&&!authCss.includes('.splash-subtitle{margin-top'),'единый готический логотип сплэша и логина: одинаковые размеры +10% и чистые линии без ромбов');
 assert(authCss.includes('.splash-bg-img,.splash-moon-glow,.splash-ruin-glow,.splash-sparks span')&&authCss.includes('.splash-rune-layer-outer,.splash-rune-layer-inner')&&authCss.includes('.splash-rune-ornament-halo,.splash-rune-ornament-svg')&&authCss.includes('.splash-rune-btn.burst .splash-rune-orbit-svg')&&authCss.includes('.splash-rune-btn.burst .splash-rune-ornament-svg')&&authCss.includes('.splash-rune-btn.burst .splash-rune-flash')&&authCss.includes('.splash-ready .splash-rune-btn')&&authCss.includes('#screen-login.auth-cinematic .login-card')&&authCss.includes('#screen-splash,.splash-bg,.splash-start-wrap{transition:none}')&&!authCss.includes('.splash-progress-ember'),'prefers-reduced-motion отключает анимации рун, орнамента, печати и переходы сплэша/логина');
 assert(ev('soundMuted')===false && $('btn-mute-auth').textContent==='🔊','sound is on by default on first open');
 {
  const fsBtn=$('btn-fullscreen-auth');
  assert(fsBtn&&fsBtn.classList.contains('hud-btn')&&fsBtn.classList.contains('auth-fs-fab')&&fsBtn.textContent==='⛶'&&fsBtn.title==='Полный экран'&&fsBtn.getAttribute('onclick')==='toggleFullscreen()','кнопка полного экрана на экране входа: ⛶, title «Полный экран», вызывает toggleFullscreen()');
  assert(fsBtn.previousElementSibling===$('btn-mute-auth'),'кнопка полного экрана стоит рядом с кнопкой звука');
  assert(authCss.includes('.auth-fs-fab{display:none;position:fixed;top:10px;left:44px;z-index:180;box-shadow:0 4px 14px rgba(0,0,0,.5)}')&&authCss.includes('body.in-auth .auth-fs-fab,body.in-creation .auth-fs-fab{display:block}')&&authCss.includes('body.in-auth .auth-mute-fab,body.in-auth .auth-fs-fab,body.in-auth .lang-fab{background:rgba(14,12,10,.78)'),'auth-кнопка полного экрана видна на сплэше/входе/создании в едином стиле с кнопкой звука');
  assert($('btn-fullscreen')&&$('btn-fullscreen').parentElement.id==='hud-settings'&&$('btn-fullscreen')!==fsBtn,'отдельная HUD-кнопка полного экрана не изменена');
 }
 {
  const b=await boot(w=>w.localStorage.setItem('rpg_muted','1'));
  assert(b.w.eval('soundMuted')===false && b.w.localStorage.getItem('rpg_muted')===null,'legacy mute key does not silence first open');
  assert(b.w.localStorage.getItem('old_city_muted')===null,'default stays enabled until user toggles mute');
  b.w.close();
 }
 assert(ev("typeof startMenuMusic==='function' && typeof stopMenuMusic==='function'"),'menu music functions exist');
 assert(ev("typeof MENU_TRACKS==='undefined' && typeof setMenuTrack==='undefined' && typeof initMenuTrackPicker==='undefined' && typeof getMenuTrack==='undefined'"),'procedural menu tracks removed');
 assert(!$('music-track-select'),'track picker removed from login');
 const soundSrc=fs.readFileSync(path.join(dir,'sound/audio.js'),'utf8');
 assert(fs.existsSync(path.join(dir,'loginmusic.ogg')) && soundSrc.includes("MENU_MUSIC_SRC='loginmusic.ogg'") && soundSrc.includes('new Audio('),'login uses loginmusic.ogg via Audio');
 assert(soundSrc.includes('function playLoginMusic()')&&soundSrc.includes('function isStoredMuted()')&&soundSrc.includes('a.muted=false')&&soundSrc.includes('a.volume=MENU_MUSIC_VOLUME')&&soundSrc.includes('if(soundMuted||isStoredMuted())return null'),'playLoginMusic синхронно вызывает audio.play(), сбрасывает muted=false (если не mute в localStorage) и задаёт volume');
 assert(fs.existsSync(path.join(dir,'maintownmusic.ogg')) && soundSrc.includes("CITY_MUSIC_SRC='maintownmusic.ogg'") && soundSrc.includes('function isCityMusicScreen') && soundSrc.includes('function startCityMusic') && soundSrc.includes('function stopCityMusic') && soundSrc.includes('function startMusicForScreen'),'музыка города maintownmusic.ogg и переключение треков по экрану');
 assert(!/musicFlute|MUSIC_NOTES|MENU_TRACKS/.test(soundSrc),'no procedural menu music left');
 {
  const t=await boot();
  const tw=t.w,tev=c=>tw.eval(c);
  const start=Date.now();
  const qglyph=s=>tw.document.querySelectorAll('#screen-splash '+s);
  tev('clearSplashTimers(); splashPreloadDone=PRELOAD_ASSETS.length; splashForcedDone=false; splashReady=false; splashLeaving=false; displayProgress=0; splashStartAt='+start+'; splashLastFrameAt='+start+'; setSplashProgress(0,false); updateSplashProgress('+start+');');
  assert(tev('splashReady')===false&&tev('splashCurrentPercent')===0&&tw.document.getElementById('btn-splash-start').disabled===true&&qglyph('.splash-rune-glyph.lit').length===0,'прогресс стартует с 0%: кнопка неактивна, ни одна руна не зажжена');
  tw.splashStartClick({preventDefault(){}});
  assert(tev('currentScreen')==='splash','клик до 100% не уводит со сплэша');
  tw.splashPointerDown({button:0,preventDefault(){}});
  assert(tev('currentScreen')==='splash'&&tev('splashLeaving')===false&&!tw.document.getElementById('btn-splash-start').classList.contains('burst'),'pointerdown до 100% не уводит со сплэша и не даёт вспышку');
  let now=start,prevPct=0,monotonic=true,maxStep=0,seen=new Set([0]),readyAt=0;
  for(let i=0;i<100;i++){now+=16;tev('updateSplashProgress('+now+')');const pct=tev('splashCurrentPercent');if(pct<prevPct)monotonic=false;maxStep=Math.max(maxStep,pct-prevPct);prevPct=pct;seen.add(pct)}
  const litMid=qglyph('.splash-rune-glyph.lit').length,litOutMid=qglyph('.splash-rune-glyph-outer.lit').length,litInMid=qglyph('.splash-rune-glyph-inner.lit').length;
  assert(tev('splashReady')===false&&prevPct>0&&prevPct<100&&monotonic&&maxStep<=3&&litMid>0&&litMid<48&&litOutMid>0&&litInMid>0,'rAF-прогресс плавно растёт 0→100 без скачка (на 1.6 с: '+prevPct+'%, шаг ≤ '+maxStep+'%), руны обеих дуг зажигаются последовательно ('+litMid+'/48)');
  for(let i=0;i<120&&!tev('splashReady');i++){now+=16;tev('updateSplashProgress('+now+')');const pct=tev('splashCurrentPercent');if(pct<prevPct)monotonic=false;maxStep=Math.max(maxStep,pct-prevPct);prevPct=pct;seen.add(pct);if(tev('splashReady'))readyAt=now}
  assert(tev('splashReady')===true&&tev('splashCurrentPercent')===100&&monotonic&&readyAt-start>=2500&&readyAt-start<=2700&&tw.document.getElementById('screen-splash').classList.contains('splash-ready')&&tw.document.getElementById('btn-splash-start').disabled===false&&qglyph('.splash-rune-glyph.lit').length===48&&qglyph('.splash-rune-glyph-dot.lit').length===48&&tw.document.getElementById('btn-splash-start').style.getPropertyValue('--splash-progress')==='1'&&!tw.document.getElementById('splash-progress-fill'),'100% после минимум 2.5 с (готово на '+Math.round(readyAt-start)+' мс): все 48 рун и разделителей зажжены, --splash-progress=1, печать активна');
  assert(seen.size>=8,'внутренний прогресс прошёл промежуточные значения: '+[...seen].slice(0,8).join(',')+'…');
  tw.splashPointerDown({button:0,preventDefault(){}});
  assert(tev('currentScreen')==='splash'&&tev('splashLeaving')===false&&tw.document.getElementById('btn-splash-start').classList.contains('burst'),'pointerdown после 100% мгновенно даёт вспышку печати без ухода со сплэша');
  tw.splashStartClick({preventDefault(){}});
  assert(tev('currentScreen')==='login'&&tw.document.getElementById('screen-login').classList.contains('active')&&tw.document.getElementById('screen-splash').classList.contains('leaving')&&tw.document.getElementById('btn-splash-start').classList.contains('burst')&&tw.document.getElementById('screen-login').classList.contains('auth-cinematic'),'клик после 100% запускает кинематографичный переход: логин под сплэшем, печать burst, форма с задержкой');
  await new Promise(r=>setTimeout(r,1450));
  assert(!tw.document.getElementById('screen-splash').classList.contains('active')&&!tw.document.getElementById('screen-splash').classList.contains('leaving')&&tev('splashTransitioning')===false&&!tw.document.getElementById('btn-splash-start').classList.contains('burst')&&tw.document.getElementById('screen-login').classList.contains('auth-revealed')&&!tw.document.getElementById('screen-login').classList.contains('auth-cinematic'),'через 1.35 с сплэш скрыт, форма входа закреплена в финальном положении');
  t.close();
 }
 {
  const fake={plays:0,pauses:0,src:'',srcs:[]};
  const b=await boot(w=>{
   w.Audio=function(src){this.src=src;this.paused=true;this.loop=false;this.volume=1;this.muted=true;this.currentTime=0;
    this.play=()=>{this.paused=false;this.muted=false;fake.plays++;fake.src=src;fake.srcs.push(src);return Promise.resolve()};
    this.pause=()=>{this.paused=true;fake.pauses++};
   };
  });
  const bw=b.w,b$=id=>bw.document.getElementById(id),bev=c=>bw.eval(c);
  assert(fake.plays===0,'пока открыт сплэш, музыка входа ещё не запускается');
  assert(bw.eval('currentScreen')==='splash'&&bw.eval('menuMusicAudio')===null,'до клика по руне меню-аудио не создаётся');
  bw.finishSplashLoading();
  assert(bev('splashReady')===true&&b$('btn-splash-start').disabled===false,'готовность сплэша включает рунную кнопку');
  bw.splashPointerDown({button:0,preventDefault(){}});
  assert(fake.plays===0&&b$('btn-splash-start').classList.contains('burst')&&bev('currentScreen')==='splash'&&bev('splashLeaving')===false&&bev('menuMusicAudio')===null,'pointerdown даёт только мгновенную вспышку: без музыки и без ухода со сплэша');
  bw.splashTouchEnd({preventDefault(){}});
  assert(fake.plays===1&&fake.src==='loginmusic.ogg'&&b$('btn-splash-start').classList.contains('burst')&&bev('currentScreen')==='login'&&bev('splashTransitioning')===true&&bev('menuMusicAudio.muted')===false&&bev('menuMusicAudio.volume')===0.55,'touchend синхронно запускает playLoginMusic (loginmusic.ogg, muted=false, volume=0.55) и переход на логин');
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
 {
  const fake2={plays:0,src:''};
  const b2=await boot(w=>{
   w.Audio=function(src){this.src=src;this.paused=true;this.loop=false;this.volume=1;this.muted=true;this.currentTime=0;
    this.play=()=>{this.paused=false;fake2.plays++;fake2.src=src;return Promise.resolve()};
    this.pause=()=>{this.paused=true};
   };
  });
  const bw=b2.w;
  bw.finishSplashLoading();
  bw.splashStartClick({preventDefault(){}});
  assert(fake2.plays===1&&fake2.src==='loginmusic.ogg'&&bw.eval('splashTransitioning')===true,'click синхронно запускает playLoginMusic без setTimeout/async');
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
