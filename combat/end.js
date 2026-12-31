/* combat/end.js — победа, поражение, воскрешение, выход и лог боя. */
const HUNT_MOB_RESPAWN_MS=3000;
function isContinuousHuntCombat(c){
 return !!(c&&c.mode==='1v1'&&!c.isBoss&&typeof isHuntZone==='function'&&isHuntZone(c.source));
}
function continuousHuntAllMobUnits(){
 if(!combat)return [];
 const out=[];
 const add=u=>{if(u&&!u.isPlayer&&out.indexOf(u)<0)out.push(u)};
 if(typeof battleMap!=='undefined'&&battleMap.combatRef===combat&&Array.isArray(battleMap.mobs)){
  battleMap.mobs.forEach(t=>{if(t&&t.unit)add(t.unit)});
 }
 if(Array.isArray(combat.enemies))combat.enemies.forEach(add);
 if(typeof battleMap!=='undefined'&&Array.isArray(battleMap.reserves))battleMap.reserves.forEach(add);
 return out;
}
function continuousHuntLivingUnits(){
 return continuousHuntAllMobUnits().filter(u=>u&&u.hp>0);
}
function continuousHuntAnyLiving(){
 return continuousHuntLivingUnits().length>0;
}
function combatHasLivingOpponents(){
 if(!combat)return false;
 if(isContinuousHuntCombat(combat))return continuousHuntAnyLiving();
 return Array.isArray(combat.enemies)&&combat.enemies.some(e=>e&&e.hp>0);
}
function continuousHuntNearestLivingUnit(){
 const living=continuousHuntLivingUnits();
 if(!living.length)return null;
 const pt=(typeof battleMap!=='undefined'&&battleMap.combatRef===combat)?battleMap.playerToken:null;
 let best=living[0],bestD=Infinity;
 living.forEach(u=>{
  const tok=typeof battleMapFindToken==='function'?battleMapFindToken(u.id):null;
  const d=(tok&&pt)?battleMap.distance(tok.x,tok.y,pt.x,pt.y):0;
  if(d<bestD){bestD=d;best=u}
 });
 return best;
}
function continuousHuntSetCanonical(unit){
 if(!combat||!unit||unit.isPlayer||unit.hp<=0||!isContinuousHuntCombat(combat))return false;
 if(Array.isArray(combat.enemies)&&combat.enemies[0]===unit)return true;
 if(typeof battleMapPromoteReserve==='function'&&battleMapPromoteReserve(unit))return true;
 if(Array.isArray(combat.enemies)){
  combat.enemies=combat.enemies.filter(u=>u!==unit);
  if(combat.enemies.length===0)combat.enemies.push(unit);
  else combat.enemies[0]=unit;
  if(typeof alignMobAttackReadiness==='function')alignMobAttackReadiness(unit);
  combat.targetId=unit.id;
  if(typeof renderCombatUI==='function'&&typeof currentScreen!=='undefined'&&currentScreen==='combat')renderCombatUI();
  return true;
 }
 return false;
}
function continuousRespawnMob(unit){
 if(!combat||!unit)return false;
 unit.hp=unit.maxHp;
 unit._deathHandled=false;
 unit._respawnAt=0;
 unit.dots=[];unit.debuffs=[];
 delete unit.mark;delete unit.trap;
 unit.shield=0;unit.finisherTriggered=false;unit.nextAttackMult=1;unit.buffUntil=0;
 unit.attackFirst=false;unit.nextAttackCrit=false;
 if(typeof alignMobAttackReadiness==='function')alignMobAttackReadiness(unit);
 else{
  if(typeof clearMobAttackWindup==='function')clearMobAttackWindup(unit);
  unit.nextActionAt=combat.currentTime+(typeof getAttackIntervalMs==='function'?getAttackIntervalMs(null,unit):(unit.attackIntervalMs||2000));
 }
 let tok=null;
 if(typeof battleMapRespawnMob==='function')tok=battleMapRespawnMob(unit);
 if(tok){
  tok.aggro=false;tok.attackFirst=false;tok.returning=false;
  tok.respawnAt=0;tok.deadAt=0;tok.attackFirst=false;
 }
 if(typeof addCombatLog==='function')addCombatLog('<span class="log-sys">'+L('🌲 Противник вернулся: ','🌲 Enemy returned: ')+formatUnitName(unit)+'</span>');
 if((!combat.enemies[0]||combat.enemies[0].hp<=0)&&combat.enemies[0]!==unit){
  continuousHuntSetCanonical(unit);
 }else{
  if(combat.enemies[0]===unit&&typeof renderCombatUI==='function'&&typeof currentScreen!=='undefined'&&currentScreen==='combat')renderCombatUI();
  if(typeof renderFarmStrip==='function')renderFarmStrip();
 }
 return true;
}
function continuousHuntProcessRespawns(){
 if(!combat||!isContinuousHuntCombat(combat))return;
 const units=continuousHuntAllMobUnits();
 units.forEach(unit=>{
  if(!unit||unit.isPlayer||unit.hp>0)return;
  if(!unit._deathHandled){handleContinuousHuntKill(unit);return}
  const tok=typeof battleMapFindToken==='function'?battleMapFindToken(unit.id):null;
  const respawnAt=(tok&&tok.respawnAt)?tok.respawnAt:(unit._respawnAt||0);
  if(respawnAt>0&&combat.currentTime>=respawnAt)continuousRespawnMob(unit);
 });
}
function continuousMobCanAttack(enemy,player){
 if(!combat||!enemy||!player||enemy.hp<=0||player.hp<=0)return false;
 if(typeof battleMapFindToken!=='function'||battleMap.combatRef!==combat||!battleMap.playerToken)return true;
 const tok=battleMapFindToken(enemy.id);
 if(!tok)return true;
 const pt=battleMap.playerToken;
 const dist=battleMap.distance(tok.x,tok.y,pt.x,pt.y);
 const spawnX=tok.spawnX!=null?tok.spawnX:tok.homeX;
 const spawnY=tok.spawnY!=null?tok.spawnY:tok.homeY;
 const distSpawn=battleMap.distance(pt.x,pt.y,spawnX,spawnY);
 if(tok.returning)return false;
 if(distSpawn>BATTLE_MAP_LEASH_RANGE){
  if(tok.aggro||tok.attackFirst){tok.aggro=false;tok.attackFirst=false;tok.returning=true;enemy.attackFirst=false}
  return false;
 }
 const aggroRange=battleMapUnitAggro(enemy);
 if(!tok.aggro&&(dist<=aggroRange||tok.attackFirst||enemy.attackFirst))tok.aggro=true;
 if(!tok.aggro)return false;
 const range=battleMapUnitRange(enemy);
 return dist<=range+0.0001;
}
function handleContinuousHuntKill(deadUnit){
 if(!combat||!isContinuousHuntCombat(combat))return false;
 if(!deadUnit||deadUnit.isPlayer||deadUnit.hp>0)return false;
 if(continuousHuntAllMobUnits().indexOf(deadUnit)<0)return false;
 if(deadUnit._deathHandled)return true;
 deadUnit._deathHandled=true;
 deadUnit.hp=0;
 const respawnAt=combat.currentTime+HUNT_MOB_RESPAWN_MS;
 deadUnit._respawnAt=respawnAt;
 deadUnit.attackFirst=false;
 if(typeof clearMobAttackWindup==='function')clearMobAttackWindup(deadUnit);
 if(typeof battleMapOnMobDeath==='function')battleMapOnMobDeath(deadUnit,respawnAt);
 const player=(combat.allies||[]).find(a=>a&&a.isPlayer);
 const reward=Math.max(0,deadUnit.rewardCredits||0);
 const xpMult=combat.penaltyKind==='zero'?0:(combat.penaltyKind==='half'?0.5:1);
 const xp=Math.max(0,Math.round((deadUnit.xp||0)*xpMult));
 const dropPenalty=combat.dropPenaltyMult!=null?combat.dropPenaltyMult:1;
 let dropped=[];
 const drops=Array.isArray(deadUnit._huntDrops)?deadUnit._huntDrops:(deadUnit===combat.enemies[0]&&Array.isArray(combat.drops)?combat.drops:null);
 if(drops&&drops.length>0)dropped=rollDrops(drops,dropPenalty);
 const scrollDrops=Array.isArray(deadUnit._huntScrollDrops)?deadUnit._huntScrollDrops:(deadUnit===combat.enemies[0]&&Array.isArray(combat.scrollDrops)?combat.scrollDrops:null);
 if(scrollDrops&&scrollDrops.length>0){
  const scrollLoot=rollDrops(scrollDrops,dropPenalty);
  if(scrollLoot.length)dropped=dropped.concat(scrollLoot);
 }
 if(reward>0){
  state.credits+=reward;
  addCombatLog('<span class="log-sys">'+L('🏆 Победа! +','🏆 Victory! +')+reward+L(' золота',' gold')+'</span>');
 }else addCombatLog('<span class="log-sys">'+L('🏆 Победа!','🏆 Victory!')+'</span>');
 if(dropped.length>0)addCombatLog('<span class="log-drop">🎁 '+dropResultsToText(dropped)+'</span>');
 if(xp>0){
  const resXp=addXp(xp);
  addCombatLog('<span class="log-sys">'+L('✨ +','✨ +')+xp+L(' опыта',' XP')+'</span>');
  if(resXp&&resXp.leveledUp)addCombatLog('<span class="log-sys">'+L('⬆ Уровень ','⬆ Level ')+state.level+L('! +1 очко характеристик','! +1 stat point')+'</span>');
 }
 if(typeof markQuestGoalKill==='function'){
  Object.keys(QUESTS).forEach(qid=>{
   const q=QUESTS[qid],st=state.quests[qid];
   if(!q||!st)return;
   const wasActive=st.status==='active';
   const res=markQuestGoalKill(qid,deadUnit.templateId||combat.templateId,combat.source||'forest');
   if(wasActive&&res.changed&&res.ready)addCombatLog('<span class="log-sys">'+L('✅ Цель квеста выполнена: ','✅ Quest objective complete: ')+tr(q.name)+'</span>');
  });
 }
 if(typeof refreshQuestGoalStates==='function')refreshQuestGoalStates();
 if(combat.penaltyKind==='zero')addCombatLog('<span class="log-crit">⚠ '+L('Штраф фарма: опыт и лут не начислены','Farm penalty: no XP or loot awarded')+'</span>');
 else if(combat.penaltyKind==='half')addCombatLog('<span class="log-crit">⚠ '+L('Штраф фарма: опыт и лут ×0.5','Farm penalty: XP and loot ×0.5')+'</span>');
 state.fights++;
 state.wins++;
 if(farmSession&&farmSession.templateId===(deadUnit.templateId||combat.templateId)){
  farmSession.kills++;
  farmSession.credits+=reward;
  farmSession.xp+=xp;
 }
 if(typeof touchOfflineFarmTracking==='function')touchOfflineFarmTracking();
 if(player&&player.hp>0)state.currentHp=Math.max(1,player.hp);
 saveState();
 if(typeof renderHeader==='function')renderHeader();
 if(typeof updateCombatBars==='function')updateCombatBars();
 if(typeof renderFarmStrip==='function')renderFarmStrip();
 if(typeof showToast==='function')showToast('🏆 +'+reward+L(' золота',' gold')+' • +'+xp+' XP'+(dropped.length?' • '+dropResultsToText(dropped):''),1700);
 if(typeof playSound==='function')playSound('victory');
 if(player&&typeof calcDerivedStats==='function'&&typeof getDefaultState==='function'){
  try{
   const d=calcDerivedStats(state.baseStats,state.equipped);
   if(d&&state.currentHp<d.maxHp*0.25)addCombatLog('<span class="log-crit">'+L('⚠ Мало здоровья! Покиньте бой или рискните...','⚠ Low health! Leave the battle or risk it...')+'</span>');
  }catch(e){}
 }
 if(combat.enemies[0]===deadUnit||!combat.enemies[0]||combat.enemies[0].hp<=0){
  const next=continuousHuntNearestLivingUnit();
  if(next)continuousHuntSetCanonical(next);
  else if(typeof renderFarmStrip==='function')renderFarmStrip();
 }else{
  if(typeof renderFarmStrip==='function')renderFarmStrip();
 }
 return true;
}
function endCombatVictory(){
combat.finished=true;
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();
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
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();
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
if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();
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
