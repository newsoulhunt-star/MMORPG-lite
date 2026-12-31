/* combat/start.js — старт боя, rAF-планировщик, тик и остановка. */
function startCombat(enemyId,source,isRespawn){
if(combat&&!combat.finished){showToast(L('Бой уже идёт','Battle already in progress'));return}
let carryLogs=null;
if(combat){carryLogs=Array.isArray(combat.logs)?combat.logs.slice():null;clearRespawnTimer();stopCombatTick();combat=null}
if(state.currentHp<=0){showToast(L('У вас 0 HP. Обратитесь к знахарке','You have 0 HP. Visit the healer'),'error');return}
const zone=isHuntZone(source)?HUNT_ZONES[source]:null;
const list=zone?zone.enemies:ARENA_BOTS;
const template=list.find(b=>b.id===enemyId);
if(!template)return;
if(template.isBoss&&state.bossCooldown&&state.bossCooldown[enemyId]>Date.now()){
showToast(L('Босс восстанавливается: ','Boss is recovering: ')+Math.ceil((state.bossCooldown[enemyId]-Date.now())/1000)+L('с','s'),'error');
return;
}
if(zone&&!template.isBoss){
if(!isRespawn||!farmSession||farmSession.templateId!==enemyId||farmSession.zoneId!==source){
farmSession={templateId:enemyId,zoneId:source,kills:0,credits:0,xp:0};
}
}else{
farmSession=null;
}
const trackingChanged=zone&&!template.isBoss?setOfflineFarmActive(source,enemyId):clearOfflineFarmTracking();
const player=buildPlayerCombatant();
/* Штраф фарма ниже уровня: 3–5 разница — ×0.5 опыт/лут, 6+ — 0 опыта/лута; кредиты и квесты не штрафуются */
const levelDiff=(state.level||1)-(template.level||1);
let xpPenaltyMult=1,dropPenaltyMult=1,penaltyKind=null;
if(zone&&levelDiff>=FARM_PENALTY_MIN_DIFF){
if(levelDiff>=FARM_ZERO_DIFF){xpPenaltyMult=0;dropPenaltyMult=0;penaltyKind='zero'}
else{xpPenaltyMult=0.5;dropPenaltyMult=0.5;penaltyKind='half'}
}
const elite=!!zone&&!template.isBoss&&levelDiff<FARM_ZERO_DIFF&&Math.random()<ELITE_CHANCE;
const enemy=buildCombatantFromTemplate(template,0,{elite});
const drops=buildHuntEnemyDrops(template,source,elite);
const scrollDrops=buildHuntScrollDrops(template,elite);
enemy._huntDrops=drops;
enemy._huntScrollDrops=scrollDrops;
startGeneralCombat({
source,mode:'1v1',
allies:[player],enemies:[enemy],
rewardCredits:enemy.rewardCredits||0,
xpReward:Math.max(0,Math.round(enemy.xp*xpPenaltyMult)),
drops:drops,
scrollDrops:scrollDrops,
templateId:enemyId,
isBoss:!!template.isBoss,
isRespawn:!!isRespawn,
carryLogs:isRespawn?carryLogs:null,
penaltyKind:penaltyKind,
dropPenaltyMult:dropPenaltyMult,
elite:elite
});
if(trackingChanged)saveState();
}
function start2v2Combat(){
if(combat&&!combat.finished){showToast(L('Бой уже идёт','Battle already in progress'));return}
if(combat){clearRespawnTimer();stopCombatTick();combat=null}
farmSession=null;
const trackingCleared=clearOfflineFarmTracking();
if(state.currentHp<=0){showToast(L('У вас 0 HP','You have 0 HP'),'error');return}
const player=buildPlayerCombatant();
const ally=buildCombatantFromTemplate(ALLY_TEMPLATE,0);
const guard=ARENA_BOTS.find(b=>b.id==='novice_guard');
const e1=buildCombatantFromTemplate(guard,0,{name:L('Стражник-1','Guard-1')});
const e2=buildCombatantFromTemplate(guard,1,{name:L('Стражник-2','Guard-2')});
startGeneralCombat({
source:'arena',mode:'2v2',
allies:[player,ally],enemies:[e1,e2],
rewardCredits:50,xpReward:100,drops:null,
templateId:null,isBoss:false
});
if(trackingCleared)saveState();
}
function startGeneralCombat(cfg){
if(combat){clearRespawnTimer();stopCombatTick()}
/* При авто-охоте (респавн) лог и его развёрнутое состояние сохраняются */
const keepLogs=!!(cfg.isRespawn&&Array.isArray(cfg.carryLogs));
combat={
tickTimer:null,tickMs:TICK_MS,
currentTime:0,
finished:false,
respawnTimer:null,
source:cfg.source,mode:cfg.mode,
allies:cfg.allies,enemies:cfg.enemies,
logs:keepLogs?cfg.carryLogs.slice():[],
_castHitTimer:null,
rewardCredits:cfg.rewardCredits||0,
xpReward:cfg.xpReward||0,
drops:cfg.drops||null,
scrollDrops:cfg.scrollDrops||null,
templateId:cfg.templateId||null,
isBoss:!!cfg.isBoss,
playerQueue:[...state.skillQueue],
playerNextActionAt:0,
playerPending:null,
autoMode:true,
targetId:null,
regenAcc:0,
playerBlocking:false,
blockReduction:0,
defenseReadyAt:0,
playerDefendUntil:0,
playerDefendReduction:0,
playerEvasionBonus:0,
playerEvasionBonusUntil:0,
autoPotionUsed:0,
penaltyKind:cfg.penaltyKind||null,
dropPenaltyMult:cfg.dropPenaltyMult!=null?cfg.dropPenaltyMult:1,
elite:!!cfg.elite,
bossMechanic:(()=>{
 const mechEnemy=(cfg.enemies||[]).find(e=>e.mechanic);
 if(!mechEnemy)return null;
 const m=mechEnemy.mechanic;
 if(m.armorReduction)mechEnemy.dmgTakenReduction=Math.max(mechEnemy.dmgTakenReduction||0,m.armorReduction);
 return {enemyId:mechEnemy.id,def:m,nextAt:m.firstDelayMs||3500,intervalMs:m.intervalMs||9000,wave:null,phase:1,armorBreakUntil:0};
})()
};
/* Первый удар — после времени применения первого умения из очереди (или базовой атаки);
   у мобов и союзников — после их интервала атаки, рассчитанного из скорости атаки.
   Анимация замаха тянется ровно до момента удара (выровнено по тикам боя). */
const firstAct=getPlayerAutoAction();
const playerUnit=combat.allies.find(a=>a.isPlayer);
if(playerUnit){
 playerUnit.firstStrikeDone=false;
 playerUnit.nextAttackCrit=false;
 playerUnit.shield=0;
}
if(Array.isArray(combat.enemies))combat.enemies.forEach(e=>{if(e)e.finisherTriggered=false});
const firstInterval=playerUnit?getAttackIntervalMs(firstAct?firstAct.sk:null,playerUnit):0;
const firstAligned=Math.ceil(firstInterval/TICK_MS)*TICK_MS;
const continuousHunt=isContinuousHuntCombat(combat);
if(!continuousHunt){
combat.playerNextActionAt=playerUnit?firstInterval:0;
combat.playerPending=playerUnit&&firstAct?{sk:firstAct.sk,lv:firstAct.lv,startAt:0,startReal:combatNow(),duration:firstAligned}:null;
/* КД первого умения тоже стартует в момент начала его применения (в начале боя) */
if(firstAct&&playerUnit)startSkillCooldown(firstAct.sk,playerUnit);
}else{
combat.playerNextActionAt=0;
combat.playerPending=null;
}
combat._lastRealTick=combatNow();
combat.enemies.forEach(e=>{e.nextActionAt=getAttackIntervalMs(null,e)});
combat.allies.filter(a=>!a.isPlayer).forEach(a=>{a.nextActionAt=getAttackIntervalMs(null,a)});
document.getElementById('btn-surrender').style.display='';
showScreen('combat');
renderCombatUI();
renderFarmStrip();
renderCombatSkillbar();
const castFillInit=document.getElementById('combat-cast-fill');
if(castFillInit)castFillInit.style.transform='scaleX(0)';
updateCombatCast();
startCastLoop();
if(playerUnit&&firstAct){
 if(continuousHunt){
  if(typeof startAutoActionCast==='function'){
   if(combatAutoActionInRange(firstAct,playerUnit))startAutoActionCast(firstAct,playerUnit);
  }
 }else scheduleAttackSwing(playerUnit,true,firstAligned);
}
combat.enemies.forEach(e=>{
 if(!e||e.hp<=0)return;
 startMobAttackWindup(e,{deadline:getAttackIntervalMs(null,e)});
});
combat.allies.filter(a=>!a.isPlayer).forEach(a=>{const iv=getAttackIntervalMs(null,a);scheduleAttackSwing(a,true,Math.ceil(iv/TICK_MS)*TICK_MS)});
if(!keepLogs){
const logBox=document.getElementById('combat-log');
if(logBox)logBox.innerHTML='';
const logCount=document.getElementById('combat-log-count');
if(logCount)logCount.textContent='0';
toggleCombatLog(false);
}
if(cfg.isRespawn&&farmSession){
playSound('respawn');
addCombatLog('<span class="log-sys">'+L('🌲 Новый противник: ','🌲 New enemy: ')+formatUnitName(combat.enemies[0])+L('. Серия охоты: ','. Hunt streak: ')+farmSession.kills+'</span>');
}else{
addCombatLog('<span class="log-sys">'+L('Бой начался! ','Battle started! ')+(cfg.mode==='2v2'?L('2 на 2.','2v2.'):L('Противник: ','Enemy: ')+formatUnitName(combat.enemies[0])+'.')+'</span>');
}
if(combat.elite)addCombatLog('<span class="log-boss">⭐ '+L('Редкий элитный противник!','Rare elite enemy!')+'</span>');
if(combat.penaltyKind==='zero')addCombatLog('<span class="log-crit">⚠ '+L('Фарм ниже уровня: опыт и лут не начисляются','Farming below level: no XP or loot')+'</span>');
else if(combat.penaltyKind==='half')addCombatLog('<span class="log-crit">⚠ '+L('Фарм ниже уровня: опыт и лут ×0.5','Farming below level: XP and loot ×0.5')+'</span>');
renderBossMechanicUI();
startCombatTick();
}
/* Плавный бой в реальном времени: rAF-цикл с накопителем фиксированных тиков 200 мс.
   В отличие от setInterval не копит дрейф, поэтому каст-бар, анимации замаха и момент удара
   идут по одному реальному времени. В тестах и при отсутствии rAF — drift-corrected setTimeout. */
function startCombatTick(){
if(!combat)return;
stopCombatTick();
if(typeof startBattleMapLoop==='function')startBattleMapLoop();
combat._tickAccum=0;
combat._lastRealTick=combatNow();
combat.tickTimer=1;
if(typeof requestAnimationFrame==='function'){
 combat._schedLast=combatNow();
 const step=()=>{
  combatTickRafId=null;
  if(!combat||combat.finished||combat.tickTimer!==1)return;
  const now=combatNow();
  let dt=now-(combat._schedLast||now);
  if(dt<0)dt=0;
  /* Ограничиваем догон после фона/сильного лага: не более 2 тиков за кадр,
     чтобы не получить всплеск DOM-работы и рывок анимаций. */
  if(dt>400)dt=400;
  combat._schedLast=now;
  combat._tickAccum=(combat._tickAccum||0)+dt;
  let guard=0;
  while(combat&&!combat.finished&&combat._tickAccum>=TICK_MS&&guard<2){
   combat._tickAccum-=TICK_MS;
   combatTick();
   guard++;
  }
  if(combat&&!combat.finished){
   combatTickRafId=requestAnimationFrame(step);
  }else if(combat){
   combat.tickTimer=null;
  }
 };
 combatTickRafId=requestAnimationFrame(step);
}else{
 let nextAt=combatNow()+TICK_MS;
 const step=()=>{
  combatTickTimeoutId=null;
  if(!combat||combat.finished||combat.tickTimer!==1)return;
  const now=combatNow();
  let guard=0;
  while(now>=nextAt&&guard<5&&combat&&!combat.finished){
   nextAt+=TICK_MS;
   combatTick();
   guard++;
  }
  if(combat&&!combat.finished){
   combatTickTimeoutId=setTimeout(step,Math.max(0,nextAt-combatNow()));
  }else if(combat){
   combat.tickTimer=null;
  }
 };
 combatTickTimeoutId=setTimeout(step,TICK_MS);
}
}
function stopCombatTick(){
if(combatTickRafId!=null&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(combatTickRafId);combatTickRafId=null}
if(combatTickTimeoutId!=null){clearTimeout(combatTickTimeoutId);combatTickTimeoutId=null}
if(typeof stopBattleMapLoop==='function')stopBattleMapLoop();
if(typeof battleMapStop==='function')battleMapStop();
if(combat&&combat.tickTimer)combat.tickTimer=null;
}
/* ============ ЗАМАХ АТАКИ МОБОВ ============
   nextActionAt — дедлайн удара; _attackWindupMinAt — минимальный момент готовности
   после полного интервала с начала замаха. Пока моб не завершил полный замах,
   урон не наносится. Невалидный/сокращённый дедлайн перезапускает полный замах. */
function mobAttackIntervalMs(unit){
 const iv=typeof getAttackIntervalMs==='function'?getAttackIntervalMs(null,unit):((unit&&unit.attackIntervalMs)||2000);
 return Math.max(1,Math.round(Number(iv)||2000));
}
function mobWindupDurationMs(startAt,deadline){
 const span=Math.max(TICK_MS,(Number(deadline)||0)-(Number(startAt)||0));
 return Math.max(TICK_MS,Math.ceil(span/TICK_MS)*TICK_MS);
}
function clearMobAttackWindup(unit,opts){
 if(!unit)return;
 unit._attackWindup=false;
 unit._attackWindupStart=0;
 unit._attackWindupMinAt=0;
 if(opts&&opts.keepAnimation)return;
 if(typeof battleMapCancelAttackSwing==='function')battleMapCancelAttackSwing(unit);
 if(typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(unit);
}
function startMobAttackWindup(unit,opts){
 if(!unit||!combat)return false;
 opts=opts||{};
 const now=combat.currentTime;
 const iv=mobAttackIntervalMs(unit);
 const minAt=now+iv;
 let deadline=opts.deadline!=null?Number(opts.deadline):Number(unit.nextActionAt);
 if(!Number.isFinite(deadline)||deadline<minAt)deadline=minAt;
 if(unit._attackWindup&&typeof battleMapCancelAttackSwing==='function')battleMapCancelAttackSwing(unit);
 unit._attackWindup=true;
 unit._attackWindupStart=now;
 unit._attackWindupMinAt=minAt;
 unit.nextActionAt=deadline;
 if(typeof scheduleAttackSwing==='function')scheduleAttackSwing(unit,false,mobWindupDurationMs(now,deadline));
 return true;
}
function alignMobAttackReadiness(unit,opts){
 if(!unit)return 0;
 opts=opts||{};
 const now=combat&&typeof combat.currentTime==='number'?combat.currentTime:0;
 const iv=mobAttackIntervalMs(unit);
 const prev=Number(unit.nextActionAt);
 clearMobAttackWindup(unit);
 if(!opts.force&&Number.isFinite(prev)&&prev>now+iv+0.0001){
  unit.nextActionAt=prev;
 }else{
  unit.nextActionAt=now+iv;
 }
 return unit.nextActionAt;
}
function processMobAttackTick(enemy,player,eligible){
 if(!combat||!enemy||enemy.hp<=0||!player||player.hp<=0)return false;
 const now=combat.currentTime;
 if(!eligible){
  const deadline=Number(enemy.nextActionAt);
  if(enemy._attackWindup){
   const iv=mobAttackIntervalMs(enemy);
   clearMobAttackWindup(enemy);
   enemy.nextActionAt=(Number.isFinite(deadline)&&deadline>now+iv)?deadline:now;
  }else if(!Number.isFinite(deadline)||deadline<=now){
   enemy.nextActionAt=now;
  }
  return false;
 }
 const iv=mobAttackIntervalMs(enemy);
 if(!enemy._attackWindup){
  let deadline=Number(enemy.nextActionAt);
  if(!Number.isFinite(deadline))deadline=now;
  if(deadline>now+iv+0.0001)return false;
  startMobAttackWindup(enemy,{deadline:Math.max(deadline,now+iv)});
  return false;
 }
 const startAt=Number(enemy._attackWindupStart);
 const minAt=Number(enemy._attackWindupMinAt);
 const deadline=Number(enemy.nextActionAt);
 if(!Number.isFinite(startAt)||!Number.isFinite(minAt)||!Number.isFinite(deadline)||startAt>now+0.0001||minAt<startAt+1||deadline<minAt-0.0001){
  startMobAttackWindup(enemy,{deadline:now+iv});
  return false;
 }
 if(now+0.0001>=deadline&&now+0.0001>=minAt){
  if(typeof executeUnitBasicAttack==='function')executeUnitBasicAttack(enemy);
  if(!combat||combat.finished||enemy.hp<=0||player.hp<=0)return true;
  startMobAttackWindup(enemy,{deadline:now+mobAttackIntervalMs(enemy)});
  return true;
 }
 return false;
}
function combatTick(){
if(!combat||combat.finished)return;
combat.currentTime+=TICK_MS;
combat._lastRealTick=combatNow();
/* КД умений привязаны к персонажу (state.skillCooldowns) и тикают в бою */
degradeCooldowns();
const player=combat.allies.find(a=>a.isPlayer);
/* Регенерация HP: базово 1 HP каждые 2 секунды (с учётом эффективности лечения) */
if(player&&player.hp>0&&player.hp<player.maxHp&&player.hpRegen>0){
combat.regenAcc=(combat.regenAcc||0)+player.hpRegen*(TICK_MS/1000);
if(combat.regenAcc>=1){
const heal=Math.floor(combat.regenAcc);combat.regenAcc-=heal;
player.hp=Math.min(player.maxHp,player.hp+heal);
}
}
tickCombatEffects();
const continuous=isContinuousHuntCombat(combat);
if(continuous)continuousHuntProcessRespawns();
if(player&&player.hp>0&&state.autoPotion&&state.autoPotion.enabled)tryAutoPotion(player);
const anyLivingNow=typeof combatHasLivingOpponents==='function'?combatHasLivingOpponents():combat.enemies.some(e=>e.hp>0);
const rangeGated=continuous||isManualCombat();
if(player&&player.hp>0&&anyLivingNow){
if(combat.autoMode!==false){
 if(rangeGated){
  if(continuous&&typeof battleMapEnsureAutoTarget==='function')battleMapEnsureAutoTarget();
  const pending=combat.playerPending;
  const ready=combat.currentTime>=combat.playerNextActionAt;
  if(pending&&!combatAutoActionInRange({sk:pending.sk,lv:pending.lv},player)){
   cancelPendingPlayerCast();
   combat.playerNextActionAt=combat.currentTime;
  }else if(ready){
   const act=pending?{sk:pending.sk,lv:pending.lv}:getPlayerAutoAction();
   if(act&&combatAutoActionInRange(act,player)){
    if(pending){markCombatCastCompleted();executePlayerAutoAction();}
    else startAutoActionCast(act,player);
   }else{
    if(pending)cancelPendingPlayerCast();
    combat.playerNextActionAt=combat.currentTime;
   }
  }
 }else if(combat.currentTime>=combat.playerNextActionAt){
  markCombatCastCompleted();executePlayerAutoAction();
 }
}else if(combat.currentTime>=combat.playerNextActionAt&&combat.playerPending){
 const pend=combat.playerPending;
 const ptok=pend&&pend.manual&&pend.targetId&&typeof battleMapFindToken==='function'?battleMapFindToken(pend.targetId):null;
 if(pend&&pend.manual&&pend.targetId&&(!ptok||!ptok.unit||ptok.unit.hp<=0)){
  cancelPendingPlayerCast();
  combat.playerNextActionAt=combat.currentTime;
 }else{
  markCombatCastCompleted();executePlayerAutoAction();
 }
}
}else if(player&&player.hp>0&&!anyLivingNow){
if(combat.autoMode!==false){
 if(combat.playerPending)cancelPendingPlayerCast();
 combat.playerNextActionAt=combat.currentTime;
}else if(combat.playerPending&&combat.currentTime>=combat.playerNextActionAt){
 markCombatCastCompleted();executePlayerAutoAction();
}
}
combat.allies.filter(a=>!a.isPlayer&&a.hp>0).forEach(ally=>{
if(combat.currentTime>=ally.nextActionAt){
executeUnitBasicAttack(ally);
const iv=getAttackIntervalMs(null,ally);
ally.nextActionAt=combat.currentTime+iv;
scheduleAttackSwing(ally,true,Math.ceil(iv/TICK_MS)*TICK_MS);
}
});
const hostileList=continuous?continuousHuntAllMobUnits().filter(u=>u&&u.hp>0):combat.enemies.filter(e=>e&&e.hp>0);
hostileList.forEach(enemy=>{
 if(!enemy||enemy.hp<=0)return;
 const eligible=continuous&&typeof continuousMobCanAttack==='function'?continuousMobCanAttack(enemy,player):true;
 processMobAttackTick(enemy,player,eligible);
});
if(combat.bossMechanic)tickBossMechanic();
const playerAlive=player&&player.hp>0;
if(continuous){
 if(!playerAlive){endCombatDefeat();return}
 updateCombatBars();
 updateCombatCast();
 updateCombatSkillbar();
 updateCombatActions();
 return;
}
const livingEnemies=combat.enemies.some(e=>e.hp>0);
if(!livingEnemies){if(combat.playerPending&&typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();endCombatVictory();return}
if(!playerAlive){endCombatDefeat();return}
updateCombatBars();
updateCombatCast();
updateCombatSkillbar();
updateCombatActions();
}
