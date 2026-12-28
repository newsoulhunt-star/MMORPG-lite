/* game/session.js — вход, сброс, офлайн-фарм, реген КД и инициализация. */
/* ============ ПРЕЛОАДЕР: загрузка ассетов, прогресс и переход на логин ============ */
const SPLASH_MIN_MS=2500;
const SPLASH_TIMEOUT_MS=4000;
const SPLASH_EXIT_MS=1350;
const PRELOAD_ASSETS=[
 './splash-bg.webp',
 './login-bg.webp',
 './loginmusic.ogg',
 './maintownmusic.ogg'
];
let splashPreloadDone=0;
let splashStartAt=0;
let splashCurrentPercent=0;
let displayProgress=0;
let splashLastFrameAt=0;
let splashReady=false;
let splashLeaving=false;
let splashTransitioning=false;
let splashForcedDone=false;
let splashRafId=null;
let splashSafetyTimer=null;
let splashExitTimer=null;
let splashFlashTimer=null;
let splashAssetTimers=[];
let splashRuneCache=null;
function easeOutCubic(v){const x=Math.max(0,Math.min(1,v));return 1-Math.pow(1-x,3)}
function isSplashImage(src){return /\.(webp|png|jpe?g|gif|avif|svg)(?:[?#].*)?$/i.test(src)}
function preloadSplashAsset(src){
return new Promise(resolve=>{
let settled=false;
let timer=null;
const done=()=>{
if(settled)return;settled=true;
if(timer){clearTimeout(timer);timer=null}
resolve();
};
timer=setTimeout(done,SPLASH_TIMEOUT_MS);
splashAssetTimers.push(timer);
try{
if(isSplashImage(src)){
const img=new Image();
img.onload=done;img.onerror=done;
img.src=src;
if(img.complete&&typeof img.naturalWidth==='number'&&img.naturalWidth>0)done();
}else{
const audio=new Audio();
audio.preload='auto';
audio.oncanplaythrough=done;
audio.onloadeddata=done;
audio.onerror=done;
audio.src=src;
}
}catch(e){done()}
});
}
function clearSplashTimers(){
if(splashRafId!=null){
if(typeof cancelAnimationFrame==='function'){try{cancelAnimationFrame(splashRafId)}catch(e){}}
splashRafId=null;
}
if(splashSafetyTimer){clearTimeout(splashSafetyTimer);splashSafetyTimer=null}
if(splashExitTimer){clearTimeout(splashExitTimer);splashExitTimer=null}
if(splashFlashTimer){clearTimeout(splashFlashTimer);splashFlashTimer=null}
splashAssetTimers.forEach(t=>clearTimeout(t));splashAssetTimers=[];
}
function refreshSplashText(){
const btn=document.getElementById('btn-splash-start');
if(btn){
btn.setAttribute('aria-label',L('Начать','Start'));
btn.title=L('Нажмите, чтобы начать','Tap to start');
}
}
function getSplashRuneNodes(){
if(splashRuneCache)return splashRuneCache;
const nodes=[];
if(typeof document!=='undefined'){
const list=document.querySelectorAll('#screen-splash .splash-rune-glyph[data-rune-index],#screen-splash .splash-rune-glyph-dot[data-rune-index]');
list.forEach(el=>{
const idx=parseInt(el.getAttribute('data-rune-index'),10)||0;
nodes.push({el,threshold:(idx+1)/24,lit:false});
});
}
splashRuneCache=nodes;
return nodes;
}
function applySplashSealProgress(v){
const p=Math.max(0,Math.min(1,Number(v)||0));
const val=String(Math.round(p*1000)/1000);
const splash=document.getElementById('screen-splash');
if(splash)splash.style.setProperty('--splash-progress',val);
const btn=document.getElementById('btn-splash-start');
if(btn)btn.style.setProperty('--splash-progress',val);
getSplashRuneNodes().forEach(n=>{
const lit=p+1e-6>=n.threshold;
if(n.lit!==lit){n.lit=lit;n.el.classList.toggle('lit',lit)}
});
}
function setSplashProgress(visual,force100){
const raw=force100?1:Math.max(0,visual);
const v=Math.min(1,raw);
displayProgress=raw;
splashCurrentPercent=force100?100:Math.min(99,Math.floor(v*100+1e-6));
applySplashSealProgress(v);
}
function finishSplashLoading(){
if(splashReady||splashLeaving)return;
if(typeof currentScreen!=='undefined'&&currentScreen!=='splash')return;
splashReady=true;
clearSplashTimers();
const splash=document.getElementById('screen-splash');
const btn=document.getElementById('btn-splash-start');
setSplashProgress(1,true);
if(btn){btn.disabled=false;btn.classList.remove('burst')}
if(splash)splash.classList.add('splash-ready');
}
function updateSplashProgress(now){
if(typeof currentScreen!=='undefined'&&currentScreen!=='splash')return;
if(splashReady||splashLeaving)return;
if(typeof now!=='number'||!isFinite(now))now=Date.now();
const startTime=splashStartAt;
const total=PRELOAD_ASSETS.length||1;
const realProgress=splashForcedDone?1:Math.min(1,splashPreloadDone/total);
const progress=Math.min(realProgress,(now-startTime)/2500);
const easedTarget=easeOutCubic(progress);
const dt=splashLastFrameAt?Math.max(0,Math.min(64,now-splashLastFrameAt)):16;
splashLastFrameAt=now;
const catchup=1-Math.exp(-dt/140);
displayProgress+=(easedTarget-displayProgress)*catchup;
if(Math.abs(easedTarget-displayProgress)<0.0004)displayProgress=easedTarget;
if(progress>=1&&displayProgress>=0.996){finishSplashLoading();return}
setSplashProgress(displayProgress,false);
}
function scheduleSplashProgressFrame(){
if(splashRafId!=null)return;
if(typeof requestAnimationFrame==='function')splashRafId=requestAnimationFrame(splashProgressFrame);
}
function splashProgressFrame(){
splashRafId=null;
if(splashReady||splashLeaving||(typeof currentScreen!=='undefined'&&currentScreen!=='splash'))return;
updateSplashProgress(Date.now());
if(!splashReady&&!splashLeaving)scheduleSplashProgressFrame();
}
function startSplashPreload(){
splashPreloadDone=0;splashForcedDone=false;splashReady=false;splashLeaving=false;splashCurrentPercent=0;displayProgress=0;splashStartAt=Date.now();splashLastFrameAt=splashStartAt;
clearSplashTimers();
const splash=document.getElementById('screen-splash');
if(splash)splash.classList.remove('splash-ready','leaving');
const btn=document.getElementById('btn-splash-start');if(btn){btn.disabled=true;btn.classList.remove('burst')}
if(typeof resetAuthCinematicEntry==='function')resetAuthCinematicEntry();
setSplashProgress(0,false);
updateSplashProgress(splashStartAt);
scheduleSplashProgressFrame();
if(Array.isArray(PRELOAD_ASSETS)&&PRELOAD_ASSETS.length){
PRELOAD_ASSETS.forEach(src=>{
preloadSplashAsset(src).then(()=>{
if(splashLeaving||splashReady||currentScreen!=='splash')return;
splashPreloadDone++;updateSplashProgress(Date.now());
});
});
}
splashSafetyTimer=setTimeout(()=>{splashForcedDone=true;updateSplashProgress(Date.now())},SPLASH_TIMEOUT_MS);
}
function dismissSplashImmediate(){
splashLeaving=false;splashTransitioning=false;splashReady=false;
clearSplashTimers();
const splash=document.getElementById('screen-splash');
if(splash)splash.classList.remove('active','leaving','splash-ready');
const btn=document.getElementById('btn-splash-start');if(btn){btn.disabled=true;btn.classList.remove('burst')}
if(typeof resetAuthCinematicEntry==='function')resetAuthCinematicEntry();
}
function beginSplashExit(){
if(!splashReady||splashLeaving)return;
splashLeaving=true;
clearSplashTimers();
const btn=document.getElementById('btn-splash-start');
if(btn){btn.classList.add('burst');btn.disabled=true}
if(typeof initAudio==='function')initAudio();
if(typeof ensureAudioOnGesture==='function')ensureAudioOnGesture();
splashTransitioning=true;
if(typeof beginAuthCinematicEntry==='function')beginAuthCinematicEntry();
showScreen('login');
if(typeof startMenuMusic==='function')startMenuMusic();
const splash=document.getElementById('screen-splash');
if(splash){
splash.classList.add('leaving');
splashExitTimer=setTimeout(()=>{
splashExitTimer=null;
if(typeof finishAuthCinematicEntry==='function')finishAuthCinematicEntry();
splash.classList.remove('active','leaving','splash-ready');
if(btn)btn.classList.remove('burst');
splashTransitioning=false;splashLeaving=false;splashReady=false;
},SPLASH_EXIT_MS);
}else{
splashTransitioning=false;splashLeaving=false;
}
}
function splashPointerDown(ev){
if(ev&&ev.button&&ev.button!==0)return;
if(!splashReady||splashLeaving||splashTransitioning)return;
const btn=document.getElementById('btn-splash-start');
if(btn)btn.classList.add('burst');
if(splashFlashTimer)clearTimeout(splashFlashTimer);
splashFlashTimer=setTimeout(()=>{
splashFlashTimer=null;
if(splashLeaving||splashTransitioning)return;
const b=document.getElementById('btn-splash-start');
if(b)b.classList.remove('burst');
},900);
}
function splashActivateSplash(){
if(!splashReady||splashLeaving||splashTransitioning)return;
if(typeof playLoginMusic==='function')playLoginMusic();
beginSplashExit();
}
function splashTouchEnd(ev){
if(ev&&ev.cancelable&&ev.preventDefault)ev.preventDefault();
splashActivateSplash();
}
function splashStartClick(ev){
if(ev&&ev.preventDefault)ev.preventDefault();
splashActivateSplash();
}
function startAuthFlow(){
if(!document.getElementById('screen-splash')){goToLogin();return}
splashTransitioning=false;
showScreen('splash');
startSplashPreload();
}
function goToLogin(){
dismissSplashImmediate();
showScreen('login');
setTimeout(()=>{const inp=document.getElementById('login-user');if(inp&&currentScreen==='login')try{inp.focus()}catch(e){}},60);
}
function settleOfflineFarmIfDue(opts){
opts=opts||{};
if(!state||!state.created)return null;
const of=state.offlineFarm;
if(!of||of.active!==true||!of.zoneId||!of.templateId)return null;
const now=Date.now();
const last=of.lastSeenAt||now;
const rawElapsed=Math.max(0,now-last);
const wasHunting=isOfflineFarmHuntingActive();
if(rawElapsed<OFFLINE_FARM_MIN_MS){
 if(opts.fromLogin||!wasHunting){clearOfflineFarmTracking();saveState()}
 else{touchOfflineFarmTracking();saveState()}
 return null;
}
const zoneId=of.zoneId,templateId=of.templateId;
const wasCombatScreen=currentScreen==='combat';
const report=simulateOfflineFarm(zoneId,templateId,rawElapsed);
if(!report){clearOfflineFarmTracking();saveState();return null}
clearOfflineFarmTracking();
if(wasCombatScreen||combat||farmSession){
 clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;
 if(typeof renderBossMechanicUI==='function')renderBossMechanicUI();
 if(typeof showScreen==='function'){
  if(report.stoppedReason==='death')showScreen('city');
  else{huntZone=zoneId;showScreen('forest')}
 }
}
saveState();
return report;
}
function enterGameAfterLogin(){
if(!state.created){
creationClass=null;
creationRace='human';
creationGender='male';
creationNick=(loginUser&&loginUser!==L('Странник','Wanderer'))?loginUser:(state.nick||'');
if(!creationNick||creationNick==='Странник')creationNick='';
creationTempStats=getDefaultBaseStats();
creationTempFree=10;
showScreen('creation');
renderCreation();
}else{
const offlineReport=settleOfflineFarmIfDue({fromLogin:true});
switchCharTab(charTab);
showScreen('city');
renderAll();
if(offlineReport&&typeof showOfflineFarmReportModal==='function')showOfflineFarmReportModal(offlineReport);
}
}
function submitLogin(ev){
if(ev&&ev.preventDefault)ev.preventDefault();
const userEl=document.getElementById('login-user');
const passEl=document.getElementById('login-pass');
const user=(userEl&&userEl.value||'').trim();
/* Вход по имени: подходит любой логин и пароль (в том числе пустые), герой сохраняется в браузере */
loginUser=user||L('Странник','Wanderer');
state.nick=loginUser;
saveState();
renderHeader();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent=L('Вход выполнен: ','Signed in: ')+loginUser;
if(passEl)passEl.value='';
showToast(L('Добро пожаловать, ','Welcome, ')+loginUser+'!','success');
enterGameAfterLogin();
}
function confirmResetProgress(){
showModal(L('Сбросить прогресс?','Reset progress?'),
'<div>'+L('Весь прогресс персонажа будет удалён без возможности восстановления.','All character progress will be deleted permanently.')+L('<br>Вы вернётесь на экран входа.','<br>You will return to the sign-in screen.')+'</div>',
[
{label:L('Да, сбросить','Yes, reset'),danger:true,onClick:()=>resetProgress()},
{label:L('Отмена','Cancel'),onClick:()=>{}}
]);
}
function resetProgress(){
clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;
if(forestTimer){clearInterval(forestTimer);forestTimer=null}
try{localStorage.removeItem(SAVE_KEY)}catch(e){}
state=getDefaultState();
validateState();
tempStats={...state.baseStats};
tempFree=state.freePoints;
invSelected=null;enchantSelected=null;shopSelectedOffer=null;shopVendor='wonder';shopTab='consumables';craftNpc='crafter';craftRecipeSelected=null;invSubTab='gear';charTab='inventory';
characterReturnScreen='city';miningCooldownUntil=0;huntZone='forest';
creationClass=null;creationRace='human';creationGender='male';creationNick='';creationTempStats=getDefaultBaseStats();creationTempFree=10;loginUser='';
closeModal();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent=L('Введите имя и пароль, чтобы сохранить героя в этом браузере','Enter a name and password to save your hero in this browser');
const lu=document.getElementById('login-user');if(lu)lu.value='';
const lp=document.getElementById('login-pass');if(lp)lp.value='';
goToLogin();
showToast(L('Прогресс сброшен. Можно войти заново.','Progress reset. You can sign in again.'));
}
/* КД умений тикают и вне боя (в бою их двигает combatTick) */
let offlineFarmLastHeartbeatAt=0;
function tickCooldownsOutsideCombat(){
if(typeof currentScreen!=='undefined'&&(currentScreen==='splash'||currentScreen==='login'||currentScreen==='creation'))return;
if(typeof isOfflineFarmHuntingActive==='function'&&isOfflineFarmHuntingActive()&&(typeof document==='undefined'||document.visibilityState!=='hidden')){
 const now=Date.now();
 if(now-offlineFarmLastHeartbeatAt>=OFFLINE_FARM_HEARTBEAT_MS){
  offlineFarmLastHeartbeatAt=now;touchOfflineFarmTracking();saveState();
 }
}
if(typeof currentScreen!=='undefined'&&currentScreen==='combat'&&typeof combat!=='undefined'&&combat&&!combat.finished)return;
if(!state||!state.skillCooldowns)return;
const before=Object.keys(state.skillCooldowns).length;
if(typeof degradeCooldowns==='function')degradeCooldowns();
const after=Object.keys(state.skillCooldowns).length;
if(after!==before)saveState();
if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
}
if(typeof setInterval==='function')setInterval(tickCooldownsOutsideCombat,TICK_MS);
/* Офлайн-фарм: при уходе в фон/закрытии сохраняем метку, при возврате начисляем до 24 ч и показываем отчёт */
function recordOfflineFarmAway(){
if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;
if(isOfflineFarmHuntingActive()){touchOfflineFarmTracking();saveState()}
}
function handleOfflineFarmVisibility(){
if(typeof document==='undefined')return;
if(document.visibilityState==='hidden'){recordOfflineFarmAway();return}
if(!state||!state.created)return;
if(typeof currentScreen!=='undefined'&&(currentScreen==='splash'||currentScreen==='login'||currentScreen==='creation'))return;
if(!state.offlineFarm||state.offlineFarm.active!==true)return;
const report=settleOfflineFarmIfDue({fromLogin:false});
if(report){renderAll();if(typeof showOfflineFarmReportModal==='function')showOfflineFarmReportModal(report)}
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',handleOfflineFarmVisibility);
if(typeof window!=='undefined'){
window.addEventListener('pagehide',recordOfflineFarmAway);
window.addEventListener('beforeunload',recordOfflineFarmAway);
}
/* Init */
refreshLangUI();
if(typeof updateMuteIcon==='function')updateMuteIcon();
startAuthFlow();
initLang();
