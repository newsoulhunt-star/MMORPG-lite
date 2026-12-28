/* combat/end.js — победа, поражение, воскрешение, выход и лог боя. */
function endCombatVictory(){
combat.finished=true;
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast(false);
stopCombatTick();
clearCombatAnimations();
state.fights++;
state.wins++;
if(combat.source==='arena')state.arenaWins=(Number(state.arenaWins)||0)+1;
const player=combat.allies.find(a=>a.isPlayer);
if(player)state.currentHp=Math.max(1,player.hp);
const reward=combat.rewardCredits||0;
if(reward>0){state.credits+=reward;addCombatLog('<span class="log-sys">'+L('🏆 Победа! +','🏆 Victory! +')+reward+L(' золота',' gold')+'</span>')}
else addCombatLog('<span class="log-sys">'+L('🏆 Победа!','🏆 Victory!')+'</span>');
renderBossMechanicUI();
let dropped=[];
if(combat.drops&&combat.drops.length>0){
dropped=rollDrops(combat.drops,combat.dropPenaltyMult);
}
if(combat.scrollDrops&&combat.scrollDrops.length>0){
const scrollLoot=rollDrops(combat.scrollDrops,combat.dropPenaltyMult);
if(scrollLoot.length)dropped=dropped.concat(scrollLoot);
}
if(dropped.length>0)addCombatLog('<span class="log-drop">🎁 '+dropResultsToText(dropped)+'</span>');
if(combat.xpReward>0){
const resXp=addXp(combat.xpReward);
addCombatLog('<span class="log-sys">'+L('✨ +','✨ +')+combat.xpReward+L(' опыта',' XP')+'</span>');
if(resXp.leveledUp){
addCombatLog('<span class="log-sys">'+L('⬆ Уровень ','⬆ Level ')+state.level+L('! +1 очко характеристик','! +1 stat point')+'</span>');
}
}
/* Квесты: прогресс не штрафуется при фарме ниже уровня; составные цели (all) учитывают подцели */
if(typeof markQuestGoalKill==='function'){
Object.keys(QUESTS).forEach(qid=>{
 const q=QUESTS[qid],st=state.quests[qid];
 if(!q||!st)return;
 const wasActive=st.status==='active';
 const res=markQuestGoalKill(qid,combat.templateId,combat.source||'forest');
 if(wasActive&&res.changed&&res.ready)addCombatLog('<span class="log-sys">'+L('✅ Цель квеста выполнена: ','✅ Quest objective complete: ')+tr(q.name)+'</span>');
});
}
if(typeof refreshQuestGoalStates==='function')refreshQuestGoalStates();
if(combat.isBoss){
state.bossCooldown=state.bossCooldown||{};
state.bossCooldown[combat.templateId]=Date.now()+10000;
addCombatLog('<span class="log-sys">'+L('Босс восстанет через 10 секунд.','Boss returns in 10 seconds.')+'</span>');
}
if(combat.penaltyKind==='zero')addCombatLog('<span class="log-crit">⚠ '+L('Штраф фарма: опыт и лут не начислены','Farm penalty: no XP or loot awarded')+'</span>');
else if(combat.penaltyKind==='half')addCombatLog('<span class="log-crit">⚠ '+L('Штраф фарма: опыт и лут ×0.5','Farm penalty: XP and loot ×0.5')+'</span>');
if(isHuntZone(combat.source)&&!combat.isBoss&&state.offlineFarm&&state.offlineFarm.active===true)touchOfflineFarmTracking();
else clearOfflineFarmTracking();
saveState();
updateCombatBars();
renderHeader();
playSound('victory');
const source=combat.source;
const templateId=combat.templateId;
const isBoss=combat.isBoss;
const huntZoneActive=isHuntZone(source);
if(huntZoneActive&&!isBoss){
/* НЕПРЕРЫВНЫЙ ФАРМ: зверь заменяется новым сразу после убийства.
   Баг-фикс: раньше проверялось !combat.finished, а finished уже был true,
   поэтому респавн никогда не происходил. */
if(farmSession&&farmSession.templateId===templateId){
farmSession.kills++;
farmSession.credits+=reward;
farmSession.xp+=combat.xpReward||0;
}
renderFarmStrip();
showToast('🏆 +'+reward+L(' золота',' gold')+' • +'+(combat.xpReward||0)+' XP'+(dropped.length?' • '+dropResultsToText(dropped):''),1700);
const d=calcDerivedStats(state.baseStats,state.equipped);
if(state.currentHp<d.maxHp*0.25){
addCombatLog('<span class="log-crit">'+L('⚠ Мало здоровья! Покиньте бой или рискните...','⚠ Low health! Leave the battle or risk it...')+'</span>');
}
addCombatLog('<span class="log-sys">'+L('Новый противник появляется...','A new enemy appears...')+'</span>');
const prev=combat;
combat.respawnTimer=setTimeout(()=>{
if(combat===prev&&currentScreen==='combat'){
startCombat(templateId,source,true);
}
},FOREST_RESPAWN_DELAY_MS);
} else {
const huntZoneDef=getHuntZone(source);
const btnLabel=huntZoneDef?L('Вернуться в ','Return to ')+L(huntZoneDef.nameRu,huntZoneDef.nameEn):L('Вернуться на Арену','Return to Arena');
showModal(L('🏆 Победа!','🏆 Victory!'),
'<div>'+L('Получено: ','Received: ')+'<strong>'+reward+L(' золота',' gold')+'</strong> '+L('и','and')+' <strong>'+combat.xpReward+' XP</strong>.</div>'+
(dropped.length?'<div style="margin-top:4px" class="log-drop">🎁 '+dropResultsToText(dropped)+'</div>':''),
[{label:btnLabel,primary:true,onClick:()=>{clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking();if(huntZoneDef)openHuntZone(source);else{showScreen(source);renderAll()}}}]);
}
}
function endCombatDefeat(){
combat.finished=true;
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast(false);
stopCombatTick();
clearCombatAnimations();
renderBossMechanicUI();
state.fights++;
const player=combat.allies.find(a=>a.isPlayer);
if(player)state.currentHp=0;
addCombatLog('<span class="log-kill">'+L('💀 Вы пали!','💀 You have fallen!')+'</span>');
updateCombatBars();
renderHeader();
playSound('defeat');
clearOfflineFarmTracking();
saveState();
/* Штраф за смерть временно отключён: бесплатное воскрешение в городе без потери золота/опыта/прогресса. */
showModal(L('Вы погибли','You died'),
'<div>'+L('Штраф за смерть временно отключён: воскрешение бесплатно, опыт и золото сохраняются.','Death penalty is temporarily disabled: revive for free, XP and gold are kept.')+'</div>',
[{label:L('💀 Воскреснуть в городе','💀 Revive in town'),primary:true,onClick:()=>revivePlayer()}]);
}
function revivePlayer(){
state.currentHp=1;
clearRespawnTimer();
stopCombatTick();
combat=null;
farmSession=null;
clearOfflineFarmTracking();
saveState();
showScreen('city');
renderAll();
}
function surrenderCombat(){
/* Баг-фикс: выход работал только при !combat.finished, поэтому в окне
   респавна (и после закрытия модалки) кнопка была мертва. Теперь выход
   доступен всегда, таймер респавна отменяется. HP синхронизируется
   только если бой ещё шёл и игрок жив (без читерского воскрешения). */
if(!combat)return;
const player=combat.allies.find(a=>a.isPlayer);
if(player&&!combat.finished&&player.hp>0){
state.currentHp=Math.max(1,player.hp);
}
clearRespawnTimer();
combat.finished=true;
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast(false);
stopCombatTick();
const source=combat.source||'forest';
combat=null;
farmSession=null;
clearOfflineFarmTracking();
saveState();
if(isHuntZone(source))openHuntZone(source);
else{showScreen(source);renderAll()}
showToast(L('Вы покинули бой','You left the battle'));
}
function toggleCombatLog(force){
const panel=document.getElementById('combat-log-panel');
if(!panel)return;
const open=typeof force==='boolean'?force:!panel.classList.contains('open');
panel.classList.toggle('open',open);
const btn=document.getElementById('combat-log-toggle');
if(btn)btn.setAttribute('aria-expanded',open?'true':'false');
if(open){const box=document.getElementById('combat-log');if(box)box.scrollTop=box.scrollHeight}
}
function addCombatLog(html){
if(!combat)return;
combat.logs.push(html);
if(combat.logs.length>60)combat.logs.shift();
const logBox=document.getElementById('combat-log');
if(logBox){
const entry=document.createElement('div');
entry.className='log-entry';
entry.innerHTML=html;
logBox.appendChild(entry);
while(logBox.children.length>60)logBox.removeChild(logBox.firstChild);
const logPanel=document.getElementById('combat-log-panel');
if(logPanel&&logPanel.classList.contains('open'))logBox.scrollTop=logBox.scrollHeight;
}
const logCount=document.getElementById('combat-log-count');
if(logCount)logCount.textContent=String(combat.logs.length);
}
/* Структура юнитов строится один раз за бой; каждый тик обновляются только
   полоски/текст. Раньше полная перерисовка каждые 200 мс убивала анимации
   удара и всплывающие цифры урона. */
/* ============ БОСС-МЕХАНИКА: круги с таймером (обобщённая) ============ */
