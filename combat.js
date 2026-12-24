/* ============ COMBAT (AUTO-BATTLE REALTIME) ============ */
function combatNow(){return (typeof performance!=='undefined'&&performance.now)?performance.now():Date.now()}
let castRafId=null;
function randInt(min,max){return Math.floor(Math.random()*(max-min+1))+min}
function pickRandomZone(){const keys=Object.keys(ZONES);return keys[Math.floor(Math.random()*keys.length)]}
function buildCombatantFromTemplate(template,index,overrides){
/* Боевой профиль моба задаётся явно (hp/pAtk/pDef/critChance/critResist). Старый расчёт оставлен запасным для совместимости. */
const stats=template.stats||{};
const bonus=template.bonus||{};
const maxHp=template.hp!=null?template.hp:((stats.end||3)*6+(bonus.hp||0));
let pAtk=template.pAtk;
if(pAtk==null){
 const dmgMin=(stats.str||0)+(bonus.dmgMin||0);
 const dmgMax=Math.floor((stats.str||0)*1.8)+(bonus.dmgMax||0);
 pAtk=(dmgMin+dmgMax)/2;
}
const armorSum=bonus.armor?((bonus.armor.head||0)+(bonus.armor.chest||0)+(bonus.armor.belly||0)+(bonus.armor.legs||0)):0;
const pDef=template.pDef!=null?template.pDef:BASE_PARAMS.pDef+armorSum;
const critChance=template.critChance!=null?template.critChance:((stats.int||0)*5+(bonus.crit||0));
const critResist=template.critResist!=null?template.critResist:(bonus.acrit||0);
const attackIntervalMs=template.attackIntervalMs||2000;
return {
id:(template.id||'unit')+'_'+(index||0),
templateId:template.id||null,
name:(overrides&&overrides.name)||template.name,
classLabel:template.classLabel||'Противник',
level:template.level||1,
avatar:template.avatar||'🤖',
hp:maxHp,maxHp,
pAtk:pAtk,mAtk:template.mAtk!=null?template.mAtk:BASE_PARAMS.mAtk,
pDef:pDef,mDef:template.mDef!=null?template.mDef:BASE_PARAMS.mDef,
critRate:critChance*10,critPower:BASE_PARAMS.critPower,critResist:critResist,
pPen:0,mPen:0,physSkillPower:1,magSkillPower:1,
atkSpd:60000/attackIntervalMs,castSpd:BASE_PARAMS.castSpd,
physCdRed:0,magCdRed:0,doubleAttackChance:0,doubleCastChance:0,
healingEff:1,hpRegen:0,
dmgTakenReduction:0,lifesteal:0,dotPower:1,gauge:0,gaugeGainMult:1,
debuffs:[],dots:[],defendReduction:0,debuffResist:0,
nextAttackMult:1,buffUntil:0,
drops:template.drops||null,
xp:template.xp||0,
rewardCredits:template.rewardCredits||0,
attackIntervalMs:attackIntervalMs,
weaponSound:template.weaponSound||'blunt_hit',
weaponIcon:template.weaponIcon||(template.id==='ally_merc'?'⚔':''),
nextActionAt:0,
isBoss:!!template.isBoss
};
}
function buildPlayerCombatant(){
const d=calcDerivedStats(state.baseStats,state.equipped);
const cls=CLASSES[state.classId];
const weaponIcon=(state.equipped&&state.equipped.weapon1&&state.equipped.weapon1.icon)||(cls&&cls.icon)||'⚔';
return {
id:'player',isPlayer:true,name:state.nick||'Странник',
classLabel:cls?cls.name:'Странник',
level:getPlayerLevel(),avatar:getGenderAvatar(state.gender),weaponIcon,
hp:Math.min(state.currentHp,d.maxHp),maxHp:d.maxHp,
pAtk:d.pAtk,mAtk:d.mAtk,pDef:d.pDef,mDef:d.mDef,
critRate:d.critRate,critPower:d.critPower,critResist:d.critResist||0,
pPen:d.pPen,mPen:d.mPen,physSkillPower:d.physSkillPower,magSkillPower:d.magSkillPower,
atkSpd:d.atkSpd,castSpd:d.castSpd,physCdRed:d.physCdRed,magCdRed:d.magCdRed,
doubleAttackChance:d.doubleAttackChance,doubleCastChance:d.doubleCastChance,
healingEff:d.healingEff||1,hpRegen:d.hpRegen||0,
dmgTakenReduction:d.dmgTakenReduction||0,lifesteal:d.lifesteal||0,
dotPower:d.dotPower||1,gaugeGainMult:d.gaugeGainMult||1,
gauge:Math.max(0,Math.min(100,state.gauge||0)),
debuffs:[],dots:[],defendReduction:0,debuffResist:d.debuffResist||0,
nextAttackMult:1,buffUntil:0,drops:null,xp:0,rewardCredits:0
};
}
const DOT_LABELS={bleed:['Кровотечение','Bleed'],poison:['Яд','Poison'],burn:['Горение','Burn']};
function getDotKindLabel(kind){const l=DOT_LABELS[kind];return l?L(l[0],l[1]):kind}
function getEffectiveDefense(unit,school){
const stat=school==='magic'?'mDef':'pDef';
let def=unit[stat]||0;
let pct=0;
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
(unit.debuffs||[]).forEach(d=>{if(d.stat===stat&&d.expiresAt>now)pct+=d.pct});
if(pct>0)def*=Math.max(0.1,1-pct);
return def;
}
function addPlayerGauge(amount){
const cls=CLASSES[state.classId];
if(!cls||!cls.gauge)return 0;
const max=cls.gauge.max||100;
const player=(typeof combat!=='undefined'&&combat&&combat.allies)?combat.allies.find(a=>a.isPlayer):null;
const mult=(player&&player.gaugeGainMult)||1;
const cur=player?player.gauge:(state.gauge||0);
const next=Math.max(0,Math.min(max,cur+(amount||0)*mult));
if(player)player.gauge=next;
state.gauge=next;
if(typeof updateCombatActions==='function')updateCombatActions();
return next;
}
function setPlayerGauge(v){
const cls=CLASSES[state.classId];
const max=(cls&&cls.gauge&&cls.gauge.max)||100;
const next=Math.max(0,Math.min(max,v||0));
const player=(typeof combat!=='undefined'&&combat&&combat.allies)?combat.allies.find(a=>a.isPlayer):null;
if(player)player.gauge=next;
state.gauge=next;
if(typeof updateCombatActions==='function')updateCombatActions();
return next;
}
function applyDot(attacker,target,sk,lv,school){
if(!sk||!sk.dot||!target||target.hp<=0||typeof combat==='undefined'||!combat)return 0;
const dot=sk.dot;
const atk=school==='magic'?(attacker.mAtk||0):(attacker.pAtk||0);
const raw=atk*((dot.basePct||0)+(lv-1)*(dot.perLvl||0))*(attacker.dotPower||1);
const dmg=Math.max(1,Math.round(raw));
if(dmg<=0)return 0;
const interval=dot.intervalMs||1000;
const dur=dot.durationMs||6000;
const now=combat.currentTime;
if(!Array.isArray(target.dots))target.dots=[];
const ex=target.dots.find(d=>d.kind===dot.kind&&d.sourceId===attacker.id);
if(ex){
 ex.dmg=Math.max(ex.dmg,dmg);
 ex.expiresAt=now+dur;
 ex.nextTickAt=Math.min(ex.nextTickAt,now+interval);
 ex.school=school;
}else{
 target.dots.push({kind:dot.kind,dmg,intervalMs:interval,nextTickAt:now+interval,expiresAt:now+dur,school,sourceId:attacker.id,sourceName:attacker.name});
}
return dmg;
}
function applyDebuff(attacker,target,sk,lv){
if(!sk||!sk.debuff||!target||target.hp<=0||typeof combat==='undefined'||!combat)return 0;
const db=sk.debuff;
const basePct=(db.basePct||0)+(lv-1)*(db.perLvl||0);
const resist=Math.max(0,Math.min(0.8,target.debuffResist||0));
const pct=basePct*(1-resist);
if(pct<=0)return 0;
const dur=db.durationMs||6000;
const now=combat.currentTime;
if(!Array.isArray(target.debuffs))target.debuffs=[];
const ex=target.debuffs.find(d=>d.stat===db.stat&&d.sourceId===attacker.id);
if(ex){
 ex.pct=Math.max(ex.pct,pct);
 ex.expiresAt=Math.max(ex.expiresAt,now+dur);
}else{
 target.debuffs.push({stat:db.stat,pct,expiresAt:now+dur,sourceId:attacker.id});
}
return pct;
}
function applySkillOnHit(attacker,target,sk,lv,school){
if(!target||target.hp<=0)return '';
let extra='';
if(sk.dot){
 const dotDmg=applyDot(attacker,target,sk,lv,school);
 if(dotDmg>0)extra+=' <span class="log-dot">'+getDotKindLabel(sk.dot.kind)+' −'+dotDmg+L('/с','/s')+'</span>';
}
if(sk.debuff){
 const eff=applyDebuff(attacker,target,sk,lv);
 if(eff>0)extra+=' <span class="log-dot">'+L(sk.debuff.stat==='mDef'?'М. защита':'Ф. защита',sk.debuff.stat==='mDef'?'M. Defense':'P. Defense')+' −'+Math.round(eff*100)+'%</span>';
}
return extra;
}
function tickCombatEffects(){
if(!combat)return;
const now=combat.currentTime;
const allies=combat.allies,enemies=combat.enemies;
let any=false;
for(let i=0;i<allies.length;i++){const u=allies[i];if((u.dots&&u.dots.length)||(u.debuffs&&u.debuffs.length)){any=true;break}}
if(!any)for(let i=0;i<enemies.length;i++){const u=enemies[i];if((u.dots&&u.dots.length)||(u.debuffs&&u.debuffs.length)){any=true;break}}
if(!any)return;
for(let i=0;i<allies.length;i++)tickUnitEffects(allies[i],now);
for(let i=0;i<enemies.length;i++)tickUnitEffects(enemies[i],now);
}
function tickUnitEffects(unit,now){
 if(unit.hp<=0){unit.dots=[];unit.debuffs=[];return}
 if(Array.isArray(unit.debuffs)&&unit.debuffs.length){
  unit.debuffs=unit.debuffs.filter(d=>d.expiresAt>now);
 }
 if(Array.isArray(unit.dots)&&unit.dots.length){
  const active=[];
  for(let j=0;j<unit.dots.length;j++){
   const d=unit.dots[j];
   if(d.expiresAt<=now)continue;
   while(d.nextTickAt<=now&&unit.hp>0){
    const dmg=Math.max(1,Math.round(d.dmg||1));
    unit.hp=Math.max(0,unit.hp-dmg);
    addCombatLog('<span class="log-dot">'+getDotKindLabel(d.kind)+': '+tr(unit.name)+' -'+dmg+' HP</span>');
    if(typeof spawnDamageNumber==='function')spawnDamageNumber(unit.id,dmg,false,false,false);
    d.nextTickAt+=d.intervalMs||1000;
    if(unit.hp<=0&&typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(unit);
   }
   if(unit.hp>0&&d.nextTickAt<=d.expiresAt)active.push(d);
  }
  unit.dots=unit.hp>0?active:[];
 }
}
function tryAutoPotion(player){
if(!player||player.hp<=0||!state.autoPotion||!state.autoPotion.enabled)return false;
if(player.hp>=player.maxHp)return false;
const th=Math.max(5,Math.min(95,state.autoPotion.threshold||35));
if((player.hp/player.maxHp)*100>th)return false;
if(!Array.isArray(state.inventory))return false;
if(!combat||(combat.autoPotionUsed||0)>=AUTO_POTION_FIGHT_LIMIT)return false;
const idx=state.inventory.findIndex(it=>it&&it.slot==='consumable'&&(it.heal||0)>0);
if(idx<0)return false;
const item=state.inventory[idx];
const heal=Math.max(1,Math.round((item.heal||20)*(player.healingEff||1)));
player.hp=Math.min(player.maxHp,player.hp+heal);
state.inventory.splice(idx,1);
combat.autoPotionUsed=(combat.autoPotionUsed||0)+1;
addCombatLog('<span class="log-heal">🧪 '+L('Автозелье: ','Auto-potion: ')+tr(item.name)+' +'+heal+' HP</span>');
if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
saveState();
if(typeof renderCharacter==='function'&&currentScreen==='character')renderCharacter();
return true;
}
function useUltimate(){
if(!combat||combat.finished)return;
const cls=CLASSES[state.classId];
if(!cls||!cls.ult)return;
const player=combat.allies.find(a=>a.isPlayer);
if(!player||player.hp<=0)return;
const max=(cls.gauge&&cls.gauge.max)||100;
if((player.gauge||0)<max){showToast(L('Шкала ульты ещё не заполнена','Ultimate gauge is not full yet'));return}
const target=pickLivingEnemy();
if(!target)return;
const ult=cls.ult;
const lv=Math.min(10,Math.max(1,state.level));
const school=ult.school||'phys';
const power=school==='magic'?player.magSkillPower:player.physSkillPower;
let mult=(ult.baseMult||2.5)+((lv-1)*(ult.perLvl||0));
if(ult.executeUnderPct&&target.maxHp>0&&(target.hp/target.maxHp)<=ult.executeUnderPct)mult*=(ult.executeMult||1.5);
setPlayerGauge(0);
playSound(school==='magic'?'spell_cast':getWeaponSound(state.equipped.weapon1));
const res=resolveStrike(player,target,false,{mult,school,power});
let msg='<span class="log-crit">'+ult.icon+' '+tr(ult.name)+'!</span> '+res.msg;
if(res.dmg>0){
 animateHit(target.id,res.isCrit,res.hpPct);
 spawnDamageNumber(target.id,res.dmg,true,false,false);
 if(res.isCrit)playSound('crit_accent');
 msg+=applySkillOnHit(player,target,ult,lv,school);
}else{
 spawnDamageNumber(target.id,0,false,true,false);
}
addCombatLog(msg);
saveState();
updateCombatBars();
updateCombatActions();
if(!combat.enemies.some(e=>e.hp>0))endCombatVictory();
}
function useDefense(){
if(!combat||combat.finished)return;
const cls=CLASSES[state.classId];
if(!cls||!cls.defense)return;
const player=combat.allies.find(a=>a.isPlayer);
if(!player||player.hp<=0)return;
const def=cls.defense;
if(combat.currentTime<(combat.defenseReadyAt||0)){
 showToast(L('Защита ещё перезаряжается','Defense is still on cooldown'));
 return;
}
combat.playerDefendUntil=combat.currentTime+(def.durationMs||4000);
combat.playerDefendReduction=def.reduction||0.5;
combat.defenseReadyAt=combat.currentTime+(def.cdMs||12000);
let msg='<span class="log-block">'+def.icon+' '+tr(def.name)+': '+L('урон снижен на ','damage reduced by ')+Math.round((def.reduction||0.5)*100)+'% '+L('на ','for ')+Math.round((def.durationMs||4000)/1000)+L('с','s');
if(def.healPct){
 const heal=Math.max(1,Math.round(player.maxHp*def.healPct*(player.healingEff||1)));
 player.hp=Math.min(player.maxHp,player.hp+heal);
 msg+=', +'+heal+' HP';
 if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
}
msg+='.</span>';
addCombatLog(msg);
playSound('spell_cast');
saveState();
updateCombatBars();
updateCombatActions();
}
function updateCombatActions(){
const cls=CLASSES[state.classId];
if(!cls)return;
const ult=cls.ult,def=cls.defense;
const player=(typeof combat!=='undefined'&&combat&&combat.allies)?combat.allies.find(a=>a.isPlayer):null;
const gauge=player?player.gauge:(state.gauge||0);
const max=(cls.gauge&&cls.gauge.max)||100;
const pct=Math.max(0,Math.min(100,(gauge/max)*100));
const active=!!combat&&!combat.finished;
const alive=!!player&&player.hp>0;
if(ult){
 const icon=document.getElementById('ult-icon');if(icon)icon.textContent=ult.icon;
 const name=document.getElementById('ult-name');if(name)name.textContent=tr(ult.name);
 const fill=document.getElementById('ult-fill');if(fill)fill.style.width=pct.toFixed(1)+'%';
 const sub=document.getElementById('ult-sub');if(sub)sub.textContent=pct>=100?L('Готово','Ready'):Math.floor(pct)+'%';
 const btn=document.getElementById('btn-ult');
 if(btn){
  btn.disabled=!(active&&alive&&pct>=100);
  btn.classList.toggle('ready',active&&alive&&pct>=100);
  btn.title=tr(ult.name)+' — '+tr(ult.desc);
 }
}
if(def){
 const icon=document.getElementById('def-icon');if(icon)icon.textContent=def.icon;
 const name=document.getElementById('def-name');if(name)name.textContent=tr(def.name);
 const left=combat?Math.max(0,(combat.defenseReadyAt||0)-combat.currentTime):0;
 const defActive=!!combat&&combat.currentTime<(combat.playerDefendUntil||0);
 const sub=document.getElementById('def-sub');
 if(sub)sub.textContent=left>0?Math.ceil(left/1000)+L('с','s'):(defActive?L('Активно','Active'):L('Готово','Ready'));
 const btn=document.getElementById('btn-defense');
 if(btn){
  btn.disabled=!(active&&alive)||left>0;
  btn.classList.toggle('active',defActive);
  btn.title=tr(def.name)+' — '+tr(def.desc);
 }
}
}
function getSkillSchool(sk){return (sk&&sk.school==='magic')?'magic':'phys';}
function clearRespawnTimer(){
if(combat&&combat.respawnTimer){clearTimeout(combat.respawnTimer);combat.respawnTimer=null}
}
function startCombat(enemyId,source,isRespawn){
if(combat&&!combat.finished){showToast(L('Бой уже идёт','Battle already in progress'));return}
let carryLogs=null;
if(combat){carryLogs=Array.isArray(combat.logs)?combat.logs.slice():null;clearRespawnTimer();stopCombatTick();combat=null}
if(state.currentHp<=0){showToast(L('У вас 0 HP. Обратитесь к знахарке','You have 0 HP. Visit the healer'),'error');return}
if(enemyId==='young_dragon'&&state.bossCooldown&&state.bossCooldown[enemyId]>Date.now()){
showToast(L('Босс восстанавливается: ','Boss is recovering: ')+Math.ceil((state.bossCooldown[enemyId]-Date.now())/1000)+L('с','s'),'error');
return;
}
const list=source==='forest'?FOREST_ENEMIES:ARENA_BOTS;
const template=list.find(b=>b.id===enemyId);
if(!template)return;
if(source==='forest'&&!template.isBoss){
if(!isRespawn||!farmSession||farmSession.templateId!==enemyId){
farmSession={templateId:enemyId,kills:0,credits:0,xp:0};
}
}else{
farmSession=null;
}
const player=buildPlayerCombatant();
const enemy=buildCombatantFromTemplate(template,0);
startGeneralCombat({
source,mode:'1v1',
allies:[player],enemies:[enemy],
rewardCredits:enemy.rewardCredits||0,
xpReward:enemy.xp||0,
drops:enemy.drops||null,
templateId:enemyId,
isBoss:enemyId==='young_dragon',
isRespawn:!!isRespawn,
carryLogs:isRespawn?carryLogs:null
});
}
function start2v2Combat(){
if(combat&&!combat.finished){showToast(L('Бой уже идёт','Battle already in progress'));return}
if(combat){clearRespawnTimer();stopCombatTick();combat=null}
farmSession=null;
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
castHold:false,
_castHoldTimer:null,
rewardCredits:cfg.rewardCredits||0,
xpReward:cfg.xpReward||0,
drops:cfg.drops||null,
templateId:cfg.templateId||null,
isBoss:!!cfg.isBoss,
playerQueue:[...state.skillQueue],
playerNextActionAt:0,
playerPending:null,
regenAcc:0,
playerBlocking:false,
blockReduction:0,
defenseReadyAt:0,
playerDefendUntil:0,
playerDefendReduction:0,
autoPotionUsed:0
};
/* Первый удар — после времени применения первого умения из очереди (или базовой атаки);
   у мобов и союзников — после их интервала атаки, рассчитанного из скорости атаки.
   Анимация замаха тянется ровно до момента удара (выровнено по тикам боя). */
const firstAct=getPlayerAutoAction();
const playerUnit=combat.allies.find(a=>a.isPlayer);
const firstInterval=playerUnit?getAttackIntervalMs(firstAct?firstAct.sk:null,playerUnit):0;
const firstAligned=Math.ceil(firstInterval/TICK_MS)*TICK_MS;
combat.playerNextActionAt=playerUnit?firstInterval:0;
combat.playerPending=playerUnit&&firstAct?{sk:firstAct.sk,lv:firstAct.lv,startAt:0,duration:firstAligned}:null;
combat._lastRealTick=combatNow();
combat.enemies.forEach(e=>{e.nextActionAt=getAttackIntervalMs(null,e)});
combat.allies.filter(a=>!a.isPlayer).forEach(a=>{a.nextActionAt=getAttackIntervalMs(null,a)});
document.getElementById('btn-surrender').style.display='';
showScreen('combat');
renderCombatUI();
renderFarmStrip();
renderCombatSkillbar();
const castFillInit=document.getElementById('combat-cast-fill');
if(castFillInit){castFillInit.style.transition='none';castFillInit.style.width='0%';void castFillInit.offsetWidth;castFillInit.style.transition=''}
updateCombatCast();
startCastLoop();
if(playerUnit&&firstAct)scheduleAttackSwing(playerUnit,true,firstAligned);
combat.enemies.forEach(e=>{const iv=getAttackIntervalMs(null,e);scheduleAttackSwing(e,false,Math.ceil(iv/TICK_MS)*TICK_MS)});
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
addCombatLog('<span class="log-sys">'+L('🌲 Новый противник: ','🌲 New enemy: ')+tr(combat.enemies[0].name)+L('. Серия охоты: ','. Hunt streak: ')+farmSession.kills+'</span>');
}else{
addCombatLog('<span class="log-sys">'+L('Бой начался! ','Battle started! ')+(cfg.mode==='2v2'?L('2 на 2.','2v2.'):L('Противник: ','Enemy: ')+tr(combat.enemies[0].name)+'.')+'</span>');
}
startCombatTick();
}
function startCombatTick(){
if(combat.tickTimer)clearInterval(combat.tickTimer);
combat.tickTimer=setInterval(combatTick,TICK_MS);
}
function stopCombatTick(){
if(combat&&combat.tickTimer){clearInterval(combat.tickTimer);combat.tickTimer=null}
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
if(player&&player.hp>0&&state.autoPotion&&state.autoPotion.enabled)tryAutoPotion(player);
if(player&&player.hp>0&&combat.currentTime>=combat.playerNextActionAt){
markCombatCastCompleted();
executePlayerAutoAction();
}
combat.allies.filter(a=>!a.isPlayer&&a.hp>0).forEach(ally=>{
if(combat.currentTime>=ally.nextActionAt){
executeUnitBasicAttack(ally);
const iv=getAttackIntervalMs(null,ally);
ally.nextActionAt=combat.currentTime+iv;
scheduleAttackSwing(ally,true,Math.ceil(iv/TICK_MS)*TICK_MS);
}
});
combat.enemies.filter(e=>e.hp>0).forEach(enemy=>{
if(combat.currentTime>=enemy.nextActionAt){
executeUnitBasicAttack(enemy);
const iv=getAttackIntervalMs(null,enemy);
enemy.nextActionAt=combat.currentTime+iv;
scheduleAttackSwing(enemy,false,Math.ceil(iv/TICK_MS)*TICK_MS);
}
});
const livingEnemies=combat.enemies.some(e=>e.hp>0);
const playerAlive=player&&player.hp>0;
if(!livingEnemies){endCombatVictory();return}
if(!playerAlive){endCombatDefeat();return}
updateCombatBars();
updateCombatCast();
updateCombatSkillbar();
updateCombatActions();
}
function renderCombatSkillbar(){
const el=document.getElementById('combat-skillbar');
if(!el)return;
const cls=CLASSES[state.classId];
el.innerHTML='';
for(let i=0;i<4;i++){
const slotId=state.skillQueue[i];
const sk=slotId&&cls?cls.active.find(s=>s.id===slotId):null;
const lv=sk?(state.skills[sk.id]||0):0;
const slot=document.createElement('button');
slot.type='button';
slot.className='combat-skill-slot '+(sk&&lv>0?'filled':'empty');
slot.setAttribute('data-combat-slot',String(i));
slot.title=L('Слот ','Slot ')+(i+1)+(sk?': '+tr(sk.name):L(' — нажмите, чтобы настроить',' — tap to configure'));
slot.onclick=function(){openQueuePicker(i)};
if(sk&&lv>0){
slot.innerHTML=
'<span class="css-num">'+(i+1)+'</span>'+
'<span class="css-icon">'+sk.icon+'</span>'+
'<span class="css-name">'+tr(sk.name)+'</span>'+
'<span class="css-cd" data-cd></span>';
}else{
slot.innerHTML=
'<span class="css-num">'+(i+1)+'</span>'+
'<span class="css-icon">+</span>'+
'<span class="css-name">'+(sk?L('Закрыто','Locked'):L('пусто','empty'))+'</span>';
}
el.appendChild(slot);
}
updateCombatSkillbar();
}
function updateCombatSkillbar(){
const el=document.getElementById('combat-skillbar');
if(!el||!combat)return;
const pendingId=combat.playerPending&&combat.playerPending.sk?combat.playerPending.sk.id:null;
el.querySelectorAll('.combat-skill-slot').forEach(slot=>{
const i=Number(slot.getAttribute('data-combat-slot'));
const slotId=state.skillQueue[i];
const isActive=!!slotId&&slotId===pendingId&&!combat.finished;
slot.classList.toggle('active',isActive);
const cdEl=slot.querySelector('[data-cd]');
if(cdEl){
const cdLeft=slotId?Math.max(0,(state.skillCooldowns&&state.skillCooldowns[slotId])||0):0;
if(cdLeft>0){
slot.classList.add('cooling');
cdEl.textContent=(cdLeft/1000).toFixed(1);
}else{
slot.classList.remove('cooling');
cdEl.textContent='';
}
}
});
}
function startCastLoop(){
if(castRafId!=null)return;
if(typeof requestAnimationFrame!=='function')return;
const step=()=>{
castRafId=null;
if(!combat||combat.finished)return;
updateCombatCast();
castRafId=requestAnimationFrame(step);
};
castRafId=requestAnimationFrame(step);
}
function updateCombatCast(){
const box=document.getElementById('combat-cast');
if(!box)return;
const pending=combat&&!combat.finished?combat.playerPending:null;
if(!pending||!pending.sk){
box.classList.add('hidden');
return;
}
box.classList.remove('hidden');
const iconEl=document.getElementById('combat-cast-icon');
const nameEl=document.getElementById('combat-cast-name');
const fillEl=document.getElementById('combat-cast-fill');
const timeEl=document.getElementById('combat-cast-time');
if(iconEl)iconEl.textContent=pending.sk.icon;
if(nameEl)nameEl.textContent=tr(pending.sk.name);
const dur=Math.max(1,pending.duration||1);
/* Полоска держится на 100% короткую паузу в момент удара, затем плавно стартует следующий каст */
if(combat.castHold){
if(fillEl){fillEl.style.transition='none';fillEl.style.width='100%'}
if(timeEl)timeEl.textContent='0.0'+L('с','s');
return;
}
/* Плавное заполнение в реальном времени: между тиками rAF дорисовывает прогресс */
let elapsed=Math.max(0,Math.min(dur,combat.currentTime-(pending.startAt||0)));
if(combat.tickTimer){
const sinceTick=Math.max(0,combatNow()-(combat._lastRealTick||combatNow()));
elapsed=Math.max(0,Math.min(dur,elapsed+sinceTick));
}
const pct=Math.max(0,Math.min(100,(elapsed/dur)*100));
if(fillEl)fillEl.style.width=pct.toFixed(2)+'%';
if(timeEl)timeEl.textContent=(Math.max(0,dur-elapsed)/1000).toFixed(1)+L('с','s');
}
function markCombatCastCompleted(){
if(!combat||!combat.playerPending)return;
combat.castHold=true;
const fillEl=document.getElementById('combat-cast-fill');
if(fillEl){fillEl.style.transition='none';fillEl.style.width='100%'}
const timeEl=document.getElementById('combat-cast-time');
if(timeEl)timeEl.textContent='0.0'+L('с','s');
if(combat._castHoldTimer)clearTimeout(combat._castHoldTimer);
const hold=()=>{
combat._castHoldTimer=null;
if(!combat||combat.finished)return;
combat.castHold=false;
const f=document.getElementById('combat-cast-fill');
if(f){f.style.transition='none';f.style.width='0%'}
updateCombatCast();
};
combat._castHoldTimer=setTimeout(hold,160);
}
function getPlayerAutoAction(){
const cls=CLASSES[state.classId];
if(!cls)return null;
/* Приоритет: готовые НЕбазовые умения в порядке очереди; базовая атака — запасной вариант.
   (Раньше базовая атака в слоте 1 навсегда блокировала остальные умения.) */
for(let i=0;i<combat.playerQueue.length;i++){
const id=combat.playerQueue[i];
if(!id)continue;
const sk=cls.active.find(s=>s.id===id);
if(!sk||sk.isBasic)continue;
const lv=state.skills[sk.id]||0;
if(lv<1)continue;
const cd=(state.skillCooldowns&&state.skillCooldowns[sk.id])||0;
if(cd>0)continue;
return {sk,lv};
}
const basic=cls.active.find(s=>s.id===cls.basicAttackId);
if(!basic)return null;
return {sk:basic,lv:state.skills[basic.id]||1};
}
function executePlayerAutoAction(){
const player=combat.allies.find(a=>a.isPlayer);
const act=combat.playerPending||getPlayerAutoAction();
combat.playerPending=null;
if(!player||!act)return;
const chosen=act.sk;
const lv=act.lv;
executeSkillAction(player,chosen,lv);
const gcls=CLASSES[state.classId];
if(gcls&&gcls.gauge)addPlayerGauge((!chosen.cd||chosen.isBasic)?gcls.gauge.gainBasic:gcls.gauge.gainSkill);
if(chosen.cd&&chosen.cd>0){
const red=getSkillSchool(chosen)==='magic'?(player.magCdRed||0):(player.physCdRed||0);
if(!state.skillCooldowns)state.skillCooldowns={};
state.skillCooldowns[chosen.id]=Math.round(chosen.cd*1000*(1-red));
saveState();
}
const nextInterval=getAttackIntervalMs(chosen,player);
combat.playerNextActionAt=combat.currentTime+nextInterval;
const nextAligned=Math.ceil(nextInterval/TICK_MS)*TICK_MS;
const nextAct=getPlayerAutoAction();
combat.playerPending=nextAct?{sk:nextAct.sk,lv:nextAct.lv,startAt:combat.currentTime,duration:nextAligned}:null;
if(nextAct)scheduleAttackSwing(player,true,nextAligned);
updateCombatCast();
updateCombatSkillbar();
}
function executeSkillAction(player,sk,lv){
const bonusLv=lv-1;
let playerBlocking=false,blockReduction=0.5,playerMult=1,playerCritBonus=0,playerLifestealPct=0,playerHealPct=0,isBuff=false;
if(sk.type==='block'||sk.type==='evade'||sk.type==='guard'){
playerBlocking=true;
blockReduction=Math.min(0.85,(sk.blockBase||0.5)+bonusLv*(sk.blockPerLvl||0.02));
if(sk.healBase)playerHealPct=sk.healBase+bonusLv*(sk.healPerLvl||0);
}else if(sk.type==='attack'||sk.type==='heavy'||sk.type==='lifesteal_attack'){
playerMult=(sk.baseMult||1)+bonusLv*(sk.perLvl||0.06);
if(sk.critBonusPerLvl)playerCritBonus=bonusLv*sk.critBonusPerLvl;
if(sk.lifestealBase)playerLifestealPct=sk.lifestealBase+bonusLv*(sk.lifestealPerLvl||0);
}else if(sk.type==='buff'){
isBuff=true;
player.nextAttackMult=(sk.buffBase||1.5)+bonusLv*(sk.buffPerLvl||0.05);
}
let pMsg='';
let playerDealtDmg=0;
combat.playerBlocking=false;
combat.blockReduction=0;
if(playerHealPct>0){
const heal=Math.max(1,Math.round(player.maxHp*playerHealPct*(player.healingEff||1)));
player.hp=Math.min(player.maxHp,player.hp+heal);
pMsg+='<span class="log-block">'+tr(sk.name)+': +'+heal+' HP. </span>';
spawnDamageNumber('player',heal,false,false,true);
}
if(isBuff){
pMsg+='<span class="log-block">'+tr(player.name)+' — '+tr(sk.name)+'.</span>';
}else if(playerBlocking){
pMsg+='<span class="log-block">'+tr(player.name)+' — '+tr(sk.name)+'.</span>';
combat.playerBlocking=true;
combat.blockReduction=blockReduction;
}else{
const target=pickLivingEnemy();
if(target){
const school=getSkillSchool(sk);
const weaponSound=getWeaponSound(state.equipped.weapon1);
playSound(weaponSound);
const multTotal=playerMult*(player.nextAttackMult||1);
const power=school==='magic'?player.magSkillPower:player.physSkillPower;
const dblChance=school==='magic'?(player.doubleCastChance||0):(player.doubleAttackChance||0);
const hits=Math.random()<dblChance?2:1;
if(hits>1)pMsg+='<span class="log-sys">✕2! </span>';
for(let h=0;h<hits;h++){
const tgt=h===0?target:pickLivingEnemy();
if(!tgt)break;
const res=resolveStrike(player,tgt,false,{mult:multTotal,critBonus:playerCritBonus,blockReduction:0.5,school,power});
pMsg+=res.msg;
pMsg+=applySkillOnHit(player,tgt,sk,lv,school);
playerDealtDmg+=res.dmg;
if(res.dmg>0){
animateHit(tgt.id,res.isCrit,res.hpPct);
spawnDamageNumber(tgt.id,res.dmg,res.isCrit,false,false);
if(res.isCrit)playSound('crit_accent');
}else{
spawnDamageNumber(tgt.id,0,false,true,false);
}
}
player.nextAttackMult=1;
const totalLifesteal=((player.lifesteal||0)+playerLifestealPct)*(player.healingEff||1);
if(playerDealtDmg>0&&totalLifesteal>0){
const heal=Math.max(1,Math.round(playerDealtDmg*totalLifesteal));
player.hp=Math.min(player.maxHp,player.hp+heal);
pMsg+=' <span class="log-sys">+'+heal+' HP</span>';
spawnDamageNumber('player',heal,false,false,true);
}
}else{
pMsg+='<span class="log-block">'+L('Нет живых противников.','No living enemies.')+'</span>';
}
}
addCombatLog(pMsg);
}
function degradeCooldowns(){
if(!state.skillCooldowns)return;
Object.keys(state.skillCooldowns).forEach(id=>{
const left=(state.skillCooldowns[id]||0)-TICK_MS;
if(left>0)state.skillCooldowns[id]=left;
else delete state.skillCooldowns[id];
});
}
function executeUnitBasicAttack(unit){
if(!unit||unit.hp<=0)return;
/* Сторона определяется принадлежностью к списку союзников.
   (Раньше наёмник в 2v2 атаковал СВОИХ — цель бралась из combat.allies.) */
const isAllySide=combat.allies.indexOf(unit)>=0;
const targetSide=isAllySide?combat.enemies:combat.allies;
const living=targetSide.filter(t=>t.hp>0);
if(living.length===0)return;
const target=living[randInt(0,living.length-1)];
const targetBlocking=target.isPlayer?combat.playerBlocking:false;
const blockRed=target.isPlayer?combat.blockReduction:0;
if(unit.isPlayer){
playSound(getWeaponSound(state.equipped.weapon1));
}else{
playSound(unit.weaponSound||'blunt_hit');
}
const res=resolveStrike(unit,target,targetBlocking,{mult:1,blockReduction:blockRed});
addCombatLog(res.msg);
if(res.dmg>0){
animateHit(target.id,res.isCrit,res.hpPct);
spawnDamageNumber(target.id,res.dmg,res.isCrit,false,false);
if(target.isPlayer){
 playSound('hit_player');
 const gcls=CLASSES[state.classId];
 if(gcls&&gcls.gauge&&target.hp>0)addPlayerGauge(gcls.gauge.gainHit);
}
}else{
spawnDamageNumber(target.id,0,false,true,false);
}
}
function pickLivingEnemy(){
const arr=combat.enemies.filter(e=>e.hp>0);
return arr.length?arr[randInt(0,arr.length-1)]:null;
}
function resolveStrike(attacker,defender,defenderBlocking,opts){
opts=opts||{};
const mult=opts.mult||1;
const critBonus=opts.critBonus||0;
const blockReduction=opts.blockReduction!=null?opts.blockReduction:0.5;
const school=opts.school||'phys';
const power=opts.power||1;
const atk=school==='magic'?(attacker.mAtk||0):(attacker.pAtk||0);
const def=getEffectiveDefense(defender,school);
const pen=school==='magic'?(attacker.mPen||0):(attacker.pPen||0);
/* Упрощённый бой: промахов нет, все удары попадают в цель */
let raw=atk*mult*power;
const critChance=Math.max(0,Math.min(100,(attacker.critRate||0)/10+critBonus-(defender.critResist||0)));
const isCrit=(Math.random()*100<critChance);
if(isCrit)raw*=(attacker.critPower||BASE_PARAMS.critPower)/100;
else if(defenderBlocking)raw*=(1-blockReduction);
/* Резист = Def/(Def+500)*100; пробивание вычитается напрямую, без капов */
const resistPct=def/(def+500)*100-pen;
raw*=(1-resistPct/100);
const defReduction=defender.dmgTakenReduction||0;
if(defReduction>0)raw*=(1-Math.min(0.8,defReduction));
if(defender.isPlayer&&typeof combat!=='undefined'&&combat&&combat.currentTime<(combat.playerDefendUntil||0)){
 raw*=(1-Math.max(0,Math.min(0.9,combat.playerDefendReduction||0)));
}
const finalDmg=Math.max(1,Math.round(raw));
defender.hp=Math.max(0,defender.hp-finalDmg);
if(defender.hp<=0)cancelUnitAttackAnimation(defender);
const hpPct=defender.maxHp>0?finalDmg/defender.maxHp:0;
let msg;
if(isCrit)msg='<span class="log-crit">'+L('💥 КРИТ! ','💥 CRIT! ')+tr(attacker.name)+' → '+tr(defender.name)+' <strong>-'+finalDmg+' HP</strong>!</span>';
else if(defenderBlocking)msg='<span class="log-block">'+tr(defender.name)+L(' блокировал — ',' blocked — ')+finalDmg+' HP.</span>';
else msg=tr(attacker.name)+' → '+tr(defender.name)+' <strong>-'+finalDmg+' HP</strong>';
return {msg,dmg:finalDmg,isCrit,hpPct};
}
function rollDrops(drops){
const results=[];
/* Удача (LUK) повышает шанс дропа */
const dropMult=(calcDerivedStats(state.baseStats,state.equipped).dropChanceMult)||1;
drops.forEach(drop=>{
if(Math.random()<Math.min(1,drop.chance*dropMult)){
if(drop.item){
const item=JSON.parse(JSON.stringify(drop.item));
state.inventory.push(item);
results.push({item:item});
}else if(drop.matId){
const qty=randInt(drop.min,drop.max);
state.materials[drop.matId]=(state.materials[drop.matId]||0)+qty;
results.push({matId:drop.matId,qty:qty});
}
}
});
return results;
}
function dropResultsToText(dropped){
return dropped.map(d=>{
if(d.item)return d.item.icon+' '+tr(d.item.name);
const mat=MATERIALS[d.matId];
return (mat?mat.icon+' '+tr(mat.name):d.matId)+' ×'+d.qty;
}).join(', ');
}
function endCombatVictory(){
combat.finished=true;
stopCombatTick();
clearCombatAnimations();
state.fights++;
state.wins++;
const player=combat.allies.find(a=>a.isPlayer);
if(player)state.currentHp=Math.max(1,player.hp);
const reward=combat.rewardCredits||0;
if(reward>0){state.credits+=reward;addCombatLog('<span class="log-sys">'+L('🏆 Победа! +','🏆 Victory! +')+reward+L(' кр.',' cr.')+'</span>')}
else addCombatLog('<span class="log-sys">'+L('🏆 Победа!','🏆 Victory!')+'</span>');
let dropped=[];
if(combat.drops&&combat.drops.length>0){
dropped=rollDrops(combat.drops);
if(dropped.length>0)addCombatLog('<span class="log-drop">🎁 '+dropResultsToText(dropped)+'</span>');
}
if(combat.xpReward>0){
const resXp=addXp(combat.xpReward);
addCombatLog('<span class="log-sys">'+L('✨ +','✨ +')+combat.xpReward+L(' опыта',' XP')+'</span>');
if(resXp.leveledUp){
addCombatLog('<span class="log-sys">'+L('⬆ Уровень ','⬆ Level ')+state.level+L('! +2 очка умений, +1 очко характеристик','! +2 skill points, +1 stat point')+'</span>');
}
}
if(state.quests.scroll.status==='active'&&!state.quests.scroll.ready){
state.quests.scroll.ready=true;
addCombatLog('<span class="log-sys">'+L('📜 Найден Древний свиток! Сдайте Алдрику.','📜 Ancient Scroll found! Turn it in to Aldric.')+'</span>');
}
if(combat.templateId==='young_dragon'&&state.quests.dragon.status==='active'&&!state.quests.dragon.ready){
state.quests.dragon.ready=true;
addCombatLog('<span class="log-sys">'+L('🐉 Дракон побеждён! Сдайте квест.','🐉 Dragon defeated! Turn in the quest.')+'</span>');
}
if(combat.isBoss){
state.bossCooldown=state.bossCooldown||{};
state.bossCooldown[combat.templateId]=Date.now()+10000;
addCombatLog('<span class="log-sys">'+L('Босс восстанет через 10 секунд.','Boss returns in 10 seconds.')+'</span>');
}
saveState();
updateCombatBars();
renderHeader();
playSound('victory');
const source=combat.source;
const templateId=combat.templateId;
const isBoss=combat.isBoss;
if(source==='forest'&&!isBoss){
/* НЕПРЕРЫВНЫЙ ФАРМ: зверь заменяется новым сразу после убийства.
   Баг-фикс: раньше проверялось !combat.finished, а finished уже был true,
   поэтому респавн никогда не происходил. */
if(farmSession&&farmSession.templateId===templateId){
farmSession.kills++;
farmSession.credits+=reward;
farmSession.xp+=combat.xpReward||0;
}
renderFarmStrip();
showToast('🏆 +'+reward+L(' кр.',' cr.')+' • +'+(combat.xpReward||0)+' XP'+(dropped.length?' • '+dropResultsToText(dropped):''),1700);
const d=calcDerivedStats(state.baseStats,state.equipped);
if(state.currentHp<d.maxHp*0.25){
addCombatLog('<span class="log-crit">'+L('⚠ Мало здоровья! Покиньте бой или рискните...','⚠ Low health! Leave the battle or risk it...')+'</span>');
}
addCombatLog('<span class="log-sys">'+L('Новый противник появляется...','A new enemy appears...')+'</span>');
const prev=combat;
combat.respawnTimer=setTimeout(()=>{
if(combat===prev&&currentScreen==='combat'){
startCombat(templateId,'forest',true);
}
},FOREST_RESPAWN_DELAY_MS);
} else {
const btnLabel=source==='forest'?L('Вернуться в Лес','Return to Forest'):L('Вернуться на Арену','Return to Arena');
showModal(L('🏆 Победа!','🏆 Victory!'),
'<div>'+L('Получено: ','Received: ')+'<strong>'+reward+L(' кр.',' cr.')+'</strong> '+L('и','and')+' <strong>'+combat.xpReward+' XP</strong>.</div>'+
(dropped.length?'<div style="margin-top:4px" class="log-drop">🎁 '+dropResultsToText(dropped)+'</div>':''),
[{label:btnLabel,primary:true,onClick:()=>{clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;showScreen(source);renderAll()}}]);
}
}
function endCombatDefeat(){
combat.finished=true;
stopCombatTick();
clearCombatAnimations();
state.fights++;
const player=combat.allies.find(a=>a.isPlayer);
if(player)state.currentHp=0;
addCombatLog('<span class="log-kill">'+L('💀 Вы пали!','💀 You have fallen!')+'</span>');
updateCombatBars();
renderHeader();
playSound('defeat');
saveState();
const xpLoss=Math.min(state.xp,Math.floor(xpNeeded(state.level)*0.05));
const canPay=state.credits>=100;
const actions=[];
if(canPay){actions.push({label:L('💸 Воскреснуть за 100 кр. (без потери XP)','💸 Revive for 100 cr. (no XP loss)'),primary:true,onClick:()=>revivePlayer(true)})}
actions.push({label:L('💀 Воскреснуть в городе (потеря ','💀 Revive in town (lose ')+xpLoss+' XP)',primary:!canPay,onClick:()=>revivePlayer(false)});
showModal(L('Вы погибли','You died'),'<div>'+L('Выберите способ воскрешения.','Choose how to revive.')+'</div>'+
(canPay?'<div style="margin-top:6px;color:var(--muted);font-size:0.72rem">'+L('У вас ','You have ')+state.credits+L(' кр.',' cr.')+'</div>':'<div style="margin-top:6px;color:var(--muted);font-size:0.72rem">'+L('Недостаточно кредитов (нужно 100)','Not enough credits (need 100)')+'</div>'),
actions);
}
function revivePlayer(paid){
if(paid){
if(state.credits<100){showToast(L('Недостаточно кредитов','Not enough credits'),'error');return}
state.credits-=100;
showToast(L('Воскрешение за 100 кр.','Revived for 100 cr.'),'success');
}else{
const xpLoss=Math.min(state.xp,Math.floor(xpNeeded(state.level)*0.05));
state.xp-=xpLoss;
showToast(L('Воскрешение в городе. Потеряно ','Revived in town. Lost ')+xpLoss+' XP','error');
}
state.currentHp=1;
clearRespawnTimer();
stopCombatTick();
combat=null;
farmSession=null;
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
stopCombatTick();
const source=combat.source||'forest';
combat=null;
farmSession=null;
saveState();
showScreen(source);
renderAll();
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
logBox.innerHTML=combat.logs.map(line=>'<div class="log-entry">'+line+'</div>').join('');
logBox.scrollTop=logBox.scrollHeight;
}
const logCount=document.getElementById('combat-log-count');
if(logCount)logCount.textContent=String(combat.logs.length);
}
/* Структура юнитов строится один раз за бой; каждый тик обновляются только
   полоски/текст. Раньше полная перерисовка каждые 200 мс убивала анимации
   удара и всплывающие цифры урона. */
function renderCombatUI(){
if(!combat)return;
buildCombatSide('combat-allies',combat.allies);
buildCombatSide('combat-enemies',combat.enemies);
updateCombatBars();
updateCombatActions();
}
function buildCombatSide(containerId,units){
const c=document.getElementById(containerId);
if(!c)return;
c.innerHTML='';
c.classList.toggle('duo',units.length>1);
units.forEach(unit=>{
const unitEl=document.createElement('div');
unitEl.className='combat-unit'+(unit.isPlayer?' is-player':'');
unitEl.setAttribute('data-combat-id',unit.id);
unitEl.innerHTML=
'<div class="cu-avatar"><span class="cu-body">'+unit.avatar+'</span></div>'+(unit.weaponIcon?'<span class="cu-weapon"><span class="cu-weapon-glyph">'+unit.weaponIcon+'</span></span>':'')+
'<div class="cu-info">'+
'<div class="cu-name-row"><span class="cu-name">'+tr(unit.name)+'</span><span class="cu-lvl">Lvl '+unit.level+'</span></div>'+
'<div class="cu-hp"><div class="cu-hp-fill" data-hp-fill style="width:100%"></div><div class="cu-hp-text" data-hp-text></div></div>'+
'</div>';
c.appendChild(unitEl);
});
}
function updateCombatBars(){
if(!combat)return;
combat.allies.concat(combat.enemies).forEach(unit=>{
const el=document.querySelector('[data-combat-id="'+unit.id+'"]');
if(!el)return;
if(unit.hp<=0)cancelUnitAttackAnimation(unit);
el.classList.toggle('dead',unit.hp<=0);
const hpPct=Math.max(0,Math.min(100,(unit.hp/unit.maxHp)*100));
const fill=el.querySelector('[data-hp-fill]');
if(fill)fill.style.width=hpPct+'%';
const text=el.querySelector('[data-hp-text]');
if(text)text.textContent=unit.hp+' / '+unit.maxHp;
});
}
function renderFarmStrip(){
const el=document.getElementById('farm-strip');
if(!el)return;
if(!combat||combat.source!=='forest'||combat.isBoss||!farmSession){
el.style.display='none';
return;
}
const enemy=combat.enemies[0];
el.style.display='flex';
el.innerHTML=
'<span class="fs-name">🏹 '+tr(enemy.name)+' <span style="color:var(--muted);font-weight:normal">Lvl '+enemy.level+'</span></span>'+
'<span>'+L('Серия: ','Streak: ')+'<strong>'+farmSession.kills+'</strong></span>'+
'<span>💰 <strong>+'+farmSession.credits+'</strong></span>'+
'<span>✨ <strong>+'+farmSession.xp+'</strong></span>'+
'<span class="fs-hint">'+L('непрерывная охота','continuous hunt')+'</span>';
}