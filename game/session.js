/* game/session.js — вход, сброс, офлайн-фарм, реген КД и инициализация. */
function goToLogin(){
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
/* Тестовый вход: подходит любой логин и пароль (в том числе пустые) */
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
if(hint)hint.textContent=L('Тестовый режим: подойдёт любой логин и пароль','Test mode: any login and password will work');
const lu=document.getElementById('login-user');if(lu)lu.value='';
const lp=document.getElementById('login-pass');if(lp)lp.value='';
goToLogin();
showToast(L('Прогресс сброшен. Можно войти заново.','Progress reset. You can sign in again.'));
}
function startAuthFlow(){goToLogin()}
/* КД умений тикают и вне боя (в бою их двигает combatTick) */
let offlineFarmLastHeartbeatAt=0;
function tickCooldownsOutsideCombat(){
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
if(typeof currentScreen!=='undefined'&&(currentScreen==='login'||currentScreen==='creation'))return;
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
