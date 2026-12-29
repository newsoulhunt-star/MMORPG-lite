/* game/nav.js — навигация по экранам, HUD-действия и confirmCreation. */
/* ============ SCREENS / NAV ============ */
var loginUser='';
function hudPlayerKey(e){
if(e.key==='Enter'||e.key===' '){e.preventDefault();openCharacter()}
}
function handleHudCity(){
if(currentScreen==='city')return;
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
switchTab('city');
}
function showScreen(tabId){
currentScreen=tabId;
const keepSplash=typeof splashTransitioning!=='undefined'&&splashTransitioning&&tabId==='login';
document.querySelectorAll('.screen').forEach(s=>{if(keepSplash&&s.id==='screen-splash')return;s.classList.remove('active')});
const el=document.getElementById('screen-'+tabId);
if(el)el.classList.add('active');
document.body.classList.toggle('in-combat',tabId==='combat');
document.body.classList.toggle('in-creation',tabId==='creation');
document.body.classList.toggle('in-auth',tabId==='login'||tabId==='splash');
const fs=document.getElementById('farm-strip');
if(fs&&tabId!=='combat')fs.style.display='none';
updateHud();
if(tabId==='forest'){
if(!forestTimer)forestTimer=setInterval(()=>{if(currentScreen==='forest')renderForestLobby()},1000);
}else if(forestTimer){clearInterval(forestTimer);forestTimer=null}
if(typeof applyI18n==='function'&&el)applyI18n(el);
if(tabId==='tavern'&&!state.tavernIntroShown){state.tavernIntroShown=true;saveState();showTavernIntroDialog();}
if(typeof isAuthMusicScreen==='function'&&isAuthMusicScreen()){
 if(typeof stopCityMusic==='function')stopCityMusic();
 if(!soundMuted&&typeof startMenuMusic==='function')startMenuMusic();
}else if(typeof isCityMusicScreen==='function'&&isCityMusicScreen()){
 if(typeof stopMenuMusic==='function')stopMenuMusic();
 if(!soundMuted&&typeof startCityMusic==='function')startCityMusic();
}else{
 if(typeof stopMenuMusic==='function')stopMenuMusic();
 if(typeof stopCityMusic==='function')stopCityMusic();
}
}
function openCharacter(){
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking()}
if(currentScreen!=='character')characterReturnScreen=currentScreen;
tempStats={...state.baseStats};
tempFree=state.freePoints;
showScreen('character');
switchCharTab(charTab);
renderAll();
}
function closeCharacter(){
if(currentScreen!=='character')return;
showScreen(characterReturnScreen||'city');
renderAll();
}
function openCodex(){
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking()}
if(currentScreen!=='codex'&&currentScreen!=='combat')codexReturnScreen=currentScreen;
showScreen('codex');
if(typeof renderCodex==='function')renderCodex();
renderAll();
}
function closeCodex(){
if(currentScreen!=='codex')return;
showScreen(codexReturnScreen||'city');
renderAll();
}
function switchTab(tabId){
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking()}
if(currentScreen==='codex'&&tabId!=='city'&&tabId!==codexReturnScreen){showToast(L('Сначала вернитесь назад или в город','Go back or return to the city first'));return}
if(tabId==='character'&&currentScreen!=='codex'){openCharacter();return}
if(tabId==='codex'){openCodex();return}
if(currentScreen==='character'){
if(tabId!=='city'&&tabId!==characterReturnScreen){showToast(L('Сначала вернитесь назад или в город','Go back or return to the city first'));return}
}else if(currentScreen!=='codex'&&currentScreen!=='city'&&tabId!=='city'&&tabId!==currentScreen){
showToast(L('Сначала вернитесь в город','Return to the city first'));return;
}
showScreen(tabId);
renderAll();
}
function enterCityLocation(target){
showScreen(target);
renderAll();
}
function switchCharTab(tab){
const legacyEnchant=tab==='enchant';
if(tab!=='inventory'&&tab!=='stats'&&tab!=='skills')tab='inventory';
charTab=tab;
['inventory','stats','skills'].forEach(t=>{
const pane=document.getElementById('char-pane-'+t);
if(pane)pane.classList.toggle('active',t===tab);
const btn=document.getElementById('char-tab-btn-'+t);
if(btn)btn.classList.toggle('active',t===tab);
});
if(legacyEnchant&&typeof enchantSelected!=='undefined'&&enchantSelected!=null&&typeof getEnchantEntryByKey==='function'&&typeof openEnchantModalForItem==='function'){
const entry=getEnchantEntryByKey(enchantSelected);
if(entry)openEnchantModalForItem(entry.item);
}
}
function toggleVendorInfo(id){
const el=document.getElementById('vendor-info-'+id);
if(!el)return;
el.style.display=(el.style.display==='none'||!el.style.display)?'block':'none';
}
/* ============ CREATION ============ */
function confirmCreation(){
const race=RACES[creationRace];
if(!race||!race.playable){showToast(L('Выберите расу','Choose a race'));return}
if(!GENDERS[creationGender]){showToast(L('Выберите пол','Choose gender'));return}
if(!creationClass||!CLASSES[creationClass]){showToast(L('Выберите класс','Choose a class'));return}
const nick=String(creationNick||'').trim().slice(0,24);
if(!nick){showToast(L('Введите ник','Enter a nickname'));return}
state.race=creationRace;
state.gender=creationGender;
state.nick=nick;
state.classId=creationClass;
state.profession=null;
state.profession2=null;
state.bossCooldown={};
state.skillCooldowns={};
state.skills=getDefaultSkills();
state.baseStats={...creationTempStats};
state.freePoints=creationTempFree;
state.created=true;
state.level=1;
state.xp=0;
state.gauge=0;
state.quests=getDefaultQuests();
state.talents=TALENT_SLOT_LEVELS.map(()=>null);
state.skillQueue=[CLASSES[creationClass].basicAttackId,null,null,null];
/* Стартовое NG-оружие класса и простая экипировка сразу надеваются, а не лежат в сумке */
state.equipped=getDefaultEquipped();
state.inventory=[];
getStarterItems(creationClass).forEach(it=>{
 const copy=normalizeItem(JSON.parse(JSON.stringify(it)));
 let slot=copy.slot;
 if(slot==='ring'||slot==='earring'){
  const pair=slot==='earring'?['earring1','earring2']:['ring1','ring2'];
  slot=!state.equipped[pair[0]]?pair[0]:(!state.equipped[pair[1]]?pair[1]:pair[0]);
 }
 if(slot&&ALL_SLOTS.includes(slot)&&!isItemGradeLocked(copy,1)){
  if(state.equipped[slot])state.inventory.push(state.equipped[slot]);
  state.equipped[slot]=copy;
 } else state.inventory.push(copy);
});
const p=calcDerivedStats(state.baseStats,state.equipped);
state.currentHp=p.maxHp;
tempStats={...state.baseStats};
tempFree=state.freePoints;
const hadDecree=!!(state.royalDecreeSeen||state.mayorLetterSeen);
state.mayorLetterSeen=true;
state.royalDecreeSeen=true;
saveState();
showScreen('city');
renderAll();
if(!hadDecree)showRoyalDecree();
}
function showRoyalDecree(){
const decreeHtml='<div class="mayor-letter-body">'+
'<div class="mayor-letter-flourish" aria-hidden="true">✦ ⚜ ✦</div>'+
'<p class="mayor-letter-salutation">'+L('Слушайте, граждане и добровольцы Ашенгарда!','Hear, citizens and volunteers of Ashengard!')+'</p>'+
'<p class="mayor-letter-drop">'+L('Двести лет Войны Пепла Валендор истекал кровью под натиском легионов Бездны. Король Элрик VII увёл последних героев к вратам проклятого Терминуса — и не вернулся никто. Ныне тьма вновь подступает к стенам Ашенгарда, последнего бастиона королевства.','For two hundred years of the Ash War, Valendor bled under the onslaught of the Abyss legions. King Elric VII led the last heroes to the gates of cursed Terminus — and none returned. Now darkness closes in on the walls of Ashengard, the kingdom’s last bastion.')+'</p>'+
'<p>'+L('Временный Совет Ашенгарда призывает всех, в ком ещё теплится воля к битве — наёмников, странников, ремесленников и новобранцев — встать на защиту умирающего королевства.','The Provisional Council of Ashengard calls on all in whom the will to fight still burns — mercenaries, wanderers, craftsmen and recruits — to rise in defence of the dying kingdom.')+'</p>'+
'<p>'+L('Совет клянётся перед богами и памятью павших: тому, кто очистит земли Валендора, сокрушит порождения скверны и дойдёт до Терминуса, по праву достанутся пустующий трон и Корона Пепла.','The Council swears before the gods and the memory of the fallen: whoever purges the lands of Valendor, crushes the spawn of corruption and reaches Terminus shall by right receive the empty throne and the Crown of Ashes.')+'</p>'+
'<p>'+L('Явитесь в Таверну «Пепельный Очаг» к Магистру Алдрику — он выдаст вам первое боевое поручение.','Report to Magister Aldric at the Ashen Hearth Tavern — he will give you your first combat assignment.')+'</p>'+
'<div class="mayor-letter-sign"><span>'+L('Временный Совет Ашенгарда','Provisional Council of Ashengard')+'</span><span class="mayor-letter-seal" aria-hidden="true">⚜</span></div>'+
'</div>';
showModal(L('ЧРЕЗВЫЧАЙНЫЙ УКАЗ ВРЕМЕННОГО СОВЕТА АШЕНГАРДА','EMERGENCY DECREE OF THE PROVISIONAL COUNCIL OF ASHENGARD'),decreeHtml,
[{label:L('В Таверну','To the Tavern'),primary:true,onClick:()=>{showScreen('tavern');renderAll();}},
{label:L('Закрыть','Close'),onClick:()=>{renderAll();}}],{className:'mayor-scroll-window'});
}
function maybeShowRoyalDecree(){
if(!state||!state.created)return false;
if(state.royalDecreeSeen||state.mayorLetterSeen)return false;
state.royalDecreeSeen=true;
state.mayorLetterSeen=true;
saveState();
showRoyalDecree();
return true;
}
