/* combat/cast.js — скиллбар, каст-бар, очередь, КД и применение умений. */
function renderCombatSkillbar(){
const el=document.getElementById('combat-skillbar');
if(!el)return;
const cls=getClassDef();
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
slot.onclick=function(){
 if(typeof isManualCombat==='function'&&isManualCombat()&&sk&&lv>0){
  if(typeof manualCombatCast==='function')manualCombatCast(i);
  return;
 }
 openQueuePicker(i);
};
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
if(slot.classList.contains('active')!==isActive)slot.classList.toggle('active',isActive);
const cdEl=slot.querySelector('[data-cd]');
if(cdEl){
const cdLeft=slotId?Math.max(0,(state.skillCooldowns&&state.skillCooldowns[slotId])||0):0;
if(cdLeft>0){
 if(!slot.classList.contains('cooling'))slot.classList.add('cooling');
 const txt=(cdLeft/1000).toFixed(1);
 if(cdEl.textContent!==txt)cdEl.textContent=txt;
}else{
 if(slot.classList.contains('cooling'))slot.classList.remove('cooling');
 if(cdEl.textContent!=='')cdEl.textContent='';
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
const now=combatNow();
updateCombatAnimations(now);
updateCombatCast();
castRafId=requestAnimationFrame(step);
};
castRafId=requestAnimationFrame(step);
}
function updateCombatCast(){
const box=document.getElementById('combat-cast');
if(!box)return;
const pending=combat&&!combat.finished?combat.playerPending:null;
const fillEl=document.getElementById('combat-cast-fill');
if(!pending||!pending.sk){
if(!box.classList.contains('hidden'))box.classList.add('hidden');
if(fillEl&&fillEl._castAnim){
 try{fillEl._castAnim.cancel()}catch(e){}
 fillEl._castAnim=null;fillEl._castPending=null;
}
return;
}
if(box.classList.contains('hidden'))box.classList.remove('hidden');
const iconEl=document.getElementById('combat-cast-icon');
const nameEl=document.getElementById('combat-cast-name');
const timeEl=document.getElementById('combat-cast-time');
if(iconEl&&iconEl.textContent!==pending.sk.icon)iconEl.textContent=pending.sk.icon;
const skName=tr(pending.sk.name);
if(nameEl&&nameEl.textContent!==skName)nameEl.textContent=skName;
const dur=Math.max(1,pending.duration||1);
/* В бою полоска ведётся от реального времени старта каста (совпадает с анимацией замаха и тиком удара),
   в ручных тестах без запущенного цикла — от детерминированного combat.currentTime. */
const realTime=!!(combat.tickTimer&&pending.startReal!=null);
let elapsed;
if(realTime){
elapsed=Math.max(0,Math.min(dur,combatNow()-pending.startReal));
}else{
elapsed=Math.max(0,Math.min(dur,combat.currentTime-(pending.startAt||0)));
}
const pct=Math.max(0,Math.min(100,(elapsed/dur)*100));
/* В браузере прогресс каста ведёт композиторная WAAPI-анимация transform:scaleX (без записи стиля
   каждый кадр из rAF). Если Element.animate недоступен/боя нет в реальном времени — fallback на style.transform. */
if(fillEl){
 let animDriven=false;
 if(realTime&&typeof fillEl.animate==='function'){
  if(fillEl._castPending!==pending||!fillEl._castAnim){
   if(fillEl._castAnim){try{fillEl._castAnim.cancel()}catch(e){}fillEl._castAnim=null}
   fillEl._castPending=pending;
   try{
    const anim=fillEl.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:dur,easing:'linear',fill:'forwards'});
    try{anim.currentTime=elapsed}catch(e){}
    fillEl._castAnim=anim;
    animDriven=true;
   }catch(e){fillEl._castAnim=null;fillEl._castPending=null;}
  }else{
   animDriven=true;
  }
 }else if(fillEl._castAnim||fillEl._castPending){
  if(fillEl._castAnim){try{fillEl._castAnim.cancel()}catch(e){}}
  fillEl._castAnim=null;fillEl._castPending=null;
 }
 if(!animDriven){
  const sx='scaleX('+(pct/100).toFixed(4)+')';
  if(fillEl.style.transform!==sx)fillEl.style.transform=sx;
 }
}
if(timeEl){
 const txt=(Math.max(0,dur-elapsed)/1000).toFixed(1)+L('с','s');
 if(timeEl.textContent!==txt)timeEl.textContent=txt;
}
}
/* Короткая вспышка панели в момент применения умения (не задерживает старт следующего каста).
   Анимация — opacity псевдоэлемента (композитор), alt-класс перезапускает её без reflow. */
function markCombatCastCompleted(){
if(!combat)return;
const box=document.getElementById('combat-cast');
if(!box)return;
const alt=!combat._castHitAlt;
combat._castHitAlt=alt;
box.classList.toggle('cast-hit-alt',alt);
box.classList.add('cast-hit');
if(combat._castHitTimer)clearTimeout(combat._castHitTimer);
combat._castHitTimer=setTimeout(()=>{
 combat._castHitTimer=null;
 const el=document.getElementById('combat-cast');
 if(el)el.classList.remove('cast-hit','cast-hit-alt');
 combat._castHitAlt=false;
},240);
}
function getPlayerAutoAction(){
const cls=getClassDef();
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
function startSkillCooldown(sk,player){
if(!sk||!(sk.cd>0))return;
if(!state.skillCooldowns)state.skillCooldowns={};
const red=getSkillSchool(sk)==='magic'?((player&&player.magCdRed)||0):((player&&player.physCdRed)||0);
const mech=(player&&player.mechanics)||{};
let cdMs=sk.cd*1000*(1-red);
if(sk.id==='hh_ambush'&&(mech.ambushCdRedSec||0)>0)cdMs=Math.max(1000,cdMs-mech.ambushCdRedSec*1000);
if(sk.id==='po_multishot'&&(mech.multishotCdRedSec||0)>0)cdMs=Math.max(1000,cdMs-mech.multishotCdRedSec*1000);
state.skillCooldowns[sk.id]=Math.round(cdMs);
saveState();
}
function cancelPendingPlayerCast(){
if(!combat)return;
combat.playerPending=null;
if(typeof updateCombatCast==='function')updateCombatCast();
if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
}
function combatAutoActionInRange(act,player){
 if(!act||!act.sk)return false;
 if(typeof battleMapSkillIsSupport==='function'&&battleMapSkillIsSupport(act.sk))return true;
 if(typeof battleMapCanCastSkill!=='function')return true;
 if(typeof battleMap==='undefined'||!battleMap.playerToken)return true;
 return battleMapCanCastSkill(act.sk,player);
}
function startAutoActionCast(act,player){
 if(!combat||combat.finished||!act||!act.sk||!player)return false;
 const interval=getAttackIntervalMs(act.sk,player);
 const aligned=Math.max(TICK_MS,Math.ceil(interval/TICK_MS)*TICK_MS);
 combat.playerNextActionAt=combat.currentTime+interval;
 combat.playerPending={sk:act.sk,lv:act.lv,startAt:combat.currentTime,startReal:combatNow(),duration:aligned};
 if(typeof battleMapSkillIsSupport!=='function'||!battleMapSkillIsSupport(act.sk)){
  if(typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof battleMapEngageOnCastStart==='function'&&typeof battleMapCastTargetToken==='function'){
   const ct=battleMapCastTargetToken();
   if(ct&&ct.unit)battleMapEngageOnCastStart(ct.unit);
  }
 }
 if(typeof startSkillCooldown==='function')startSkillCooldown(act.sk,player);
 if(typeof scheduleAttackSwing==='function')scheduleAttackSwing(player,true,aligned);
 if(typeof updateCombatCast==='function')updateCombatCast();
 if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
 return true;
}
function executePlayerAutoAction(){
if(!combat||combat.finished)return;
const player=combat.allies.find(a=>a.isPlayer);
if(!player||player.hp<=0)return;
const pendingBefore=combat.playerPending;
const anyLiving=typeof combatHasLivingOpponents==='function'?combatHasLivingOpponents():combat.enemies.some(e=>e.hp>0);
const pendingSupport=!!(pendingBefore&&pendingBefore.sk&&typeof battleMapSkillIsSupport==='function'&&battleMapSkillIsSupport(pendingBefore.sk));
if(!anyLiving&&!pendingSupport){
 if(combat.playerPending)cancelPendingPlayerCast();
 else{updateCombatCast();updateCombatSkillbar()}
 return;
}
const act=combat.playerPending||getPlayerAutoAction();
combat.playerPending=null;
if(!player||!act)return;
const chosen=act.sk;
const lv=act.lv;
executeSkillAction(player,chosen,lv);
if(!combat||combat.finished)return;
const gcls=getClassDef();
if(gcls&&gcls.gauge)addPlayerGauge((!chosen.cd||chosen.isBasic)?gcls.gauge.gainBasic:gcls.gauge.gainSkill);
/* Враг мог умереть от этого удара: не запускаем каст/КД следующего умения по мёртвой цели. */
const anyLivingAfter=typeof combatHasLivingOpponents==='function'?combatHasLivingOpponents():combat.enemies.some(e=>e.hp>0);
if(!anyLivingAfter){
 combat.playerPending=null;
 updateCombatCast();
 updateCombatSkillbar();
 return;
}
if(combat.autoMode===false){
 combat.playerPending=null;
 combat.playerNextActionAt=combat.currentTime;
 updateCombatCast();
 updateCombatSkillbar();
 return;
}
const nextAct=getPlayerAutoAction();
if(nextAct&&!combatAutoActionInRange(nextAct,player)){
 combat.playerPending=null;
 combat.playerNextActionAt=combat.currentTime;
 updateCombatCast();
 updateCombatSkillbar();
 return;
}
/* Интервал до следующего действия — время применения СЛЕДУЮЩЕГО умения (или базовой атаки),
   а не только что использованного: иначе порядок умений в очереди менял бы общее время пары ударов
   и полоска каста следующего умения шла бы по timeMult предыдущего. */
const nextInterval=getAttackIntervalMs(nextAct?nextAct.sk:null,player);
combat.playerNextActionAt=combat.currentTime+nextInterval;
const nextAligned=Math.max(TICK_MS,Math.ceil(nextInterval/TICK_MS)*TICK_MS);
combat.playerPending=nextAct?{sk:nextAct.sk,lv:nextAct.lv,startAt:combat.currentTime,startReal:combatNow(),duration:nextAligned}:null;
/* КД следующего умения стартует в момент начала его применения, а не в момент удара */
if(nextAct)startSkillCooldown(nextAct.sk,player);
if(nextAct)scheduleAttackSwing(player,true,nextAligned);
updateCombatCast();
updateCombatSkillbar();
}
function executeSkillAction(player,sk,lv){
const mech=player.mechanics||{};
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
let bleedRefunded=false;
combat.playerBlocking=false;
combat.blockReduction=0;
if(playerHealPct>0){
const heal=Math.max(1,Math.round(player.maxHp*playerHealPct*(player.healingEff||1)));
applyHealing(player,heal);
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
let hits=1;
if(sk.multiHits){
 hits=Math.max(1,Math.floor(sk.multiHits));
 if(mech.multishotExtraHit)hits+=1;
}else if(Math.random()<dblChance){
 hits=2;
 pMsg+='<span class="log-sys">✕2! </span>';
}
let multiCdReduced=false,multiCdLogSec=0;
for(let h=0;h<hits;h++){
const tgt=h===0?target:pickLivingEnemy();
if(!tgt)break;
const nowT=combat.currentTime;
const tgtRatio=tgt.maxHp>0?tgt.hp/tgt.maxHp:1;
const markedBefore=!!(tgt.mark&&tgt.mark.expiresAt>nowT);
const bleedingBefore=isTargetBleeding(tgt,nowT);
const poisonedBefore=isTargetPoisoned(tgt,nowT);
const trappedBefore=isTargetTrapped(tgt,nowT);
const fullHpBefore=tgt.maxHp>0&&tgt.hp>=tgt.maxHp;
let multHit=multTotal;
if(h>0)multHit*=(sk.multiSecondMult!=null?sk.multiSecondMult:0.8);
if(sk.executeUnderPct&&tgtRatio<=sk.executeUnderPct)multHit*=(sk.executeMult||1.5);
if(sk.bleedBonusPct&&bleedingBefore)multHit*=1+sk.bleedBonusPct;
if(sk.trappedBonusPct&&trappedBefore)multHit*=1+sk.trappedBonusPct;
if(sk.fullHpBonusPct&&fullHpBefore)multHit*=1+sk.fullHpBonusPct;
if(sk.consumeMark&&markedBefore)multHit*=1+(sk.consumeMarkDmgPct||0);
if(sk.id==='hh_ambush'&&(mech.ambushDmgPct||0)>0)multHit*=1+mech.ambushDmgPct;
const strikeOpts={mult:multHit,critBonus:playerCritBonus,blockReduction:0.5,school,power};
if(sk.alwaysCrit)strikeOpts.alwaysCrit=true;
if(sk.alwaysCritVsBleeding)strikeOpts.alwaysCritVsBleeding=true;
if(sk.alwaysCritVsMarked)strikeOpts.alwaysCritVsMarked=true;
if(sk.alwaysCritVsPoisoned)strikeOpts.alwaysCritVsPoisoned=true;
if(sk.alwaysCritVsTrapped)strikeOpts.alwaysCritVsTrapped=true;
const res=resolveStrike(player,tgt,false,strikeOpts);
if(sk.multiHits&&!multiCdReduced&&res.dmg>0){
 const redSec=res.isCrit?(sk.multishotCritCdRedSec||0):(poisonedBefore?(sk.multishotPoisonCdRedSec||0):0);
 if(redSec>0){
  reduceSkillCooldowns(redSec,sk.id);
  multiCdReduced=true;multiCdLogSec=redSec;
 }
}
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
if(sk.consumeMark&&markedBefore){
 if(mech.sentenceKeepsMark){
  const extraMs=mech.sentenceKeepMarkMs||0;
  if(extraMs>0){
   extendTargetMark(player,tgt,extraMs);
   pMsg+='<span class="log-dot"> '+L('Метка продлена на ','Mark extended by ')+Math.round(extraMs/1000)+L(' с',' s')+'</span>';
  }
 }else{
  clearTargetMark(player,tgt);
 }
 if((sk.consumeMarkCdRedSec||0)>0){
  reduceSkillCooldowns(sk.consumeMarkCdRedSec,sk.id);
  pMsg+='<span class="log-sys"> '+L('КД умений −','Skill CDs −')+sk.consumeMarkCdRedSec+L(' с','s')+'</span>';
 }
}
if(sk.bleedBonusPct&&bleedingBefore&&sk.bleedRefundSkillId&&!bleedRefunded){
 if(reduceSkillCooldownById(sk.bleedRefundSkillId,sk.bleedRefundSec||0)){
  bleedRefunded=true;
  pMsg+='<span class="log-sys"> '+L('КД умения −','Skill CD −')+Math.round(sk.bleedRefundSec||0)+L(' с',' s')+'</span>';
 }
}
}
if(multiCdLogSec>0)pMsg+='<span class="log-sys"> '+L('КД умений −','Skill CDs −')+multiCdLogSec+L(' с','s')+'</span>';
if(sk.id==='hh_ambush'&&mech.ambushGrantsNextCrit&&player.hp>0){
 player.nextAttackCrit=true;
 pMsg+='<span class="log-sys"> '+L('следующая атака — крит','next attack is a crit')+'</span>';
}
player.nextAttackMult=1;
const totalLifesteal=((player.lifesteal||0)+playerLifestealPct)*(player.healingEff||1);
if(playerDealtDmg>0&&totalLifesteal>0){
const heal=Math.max(1,Math.round(playerDealtDmg*totalLifesteal));
applyHealing(player,heal);
pMsg+=' <span class="log-sys">+'+heal+' HP</span>';
spawnDamageNumber('player',heal,false,false,true);
}
}else{
pMsg+='<span class="log-block">'+L('Нет живых противников.','No living enemies.')+'</span>';
}
}
addCombatLog(pMsg);
}
