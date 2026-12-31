/* combat/abilities.js — автозелье, ульта, защита, действия и дроп-билдеры. */
function tryAutoPotion(player){
if(!player||player.hp<=0||!state.autoPotion||!state.autoPotion.enabled)return false;
if(player.hp>=player.maxHp)return false;
const th=Math.max(5,Math.min(95,state.autoPotion.threshold||35));
if((player.hp/player.maxHp)*100>th)return false;
if(!Array.isArray(state.inventory))return false;
const idx=state.inventory.findIndex(it=>it&&it.slot==='consumable'&&(it.heal||0)>0);
if(idx<0)return false;
const item=state.inventory[idx];
const heal=Math.max(1,Math.round((item.heal||20)*(player.healingEff||1)));
const healed=applyHealing(player,heal);
state.inventory.splice(idx,1);
combat.autoPotionUsed=(combat.autoPotionUsed||0)+1;
addCombatLog('<span class="log-heal">🧪 '+L('Автозелье: ','Auto-potion: ')+itemDisplayName(item)+' +'+(healed.healed+healed.shielded)+' HP</span>');
if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',healed.healed+healed.shielded,false,false,true);
saveState();
if(typeof renderCharacter==='function'&&currentScreen==='character')renderCharacter();
return true;
}
function useUltimate(){
if(!combat||combat.finished)return;
const cls=getClassDef();
if(!cls||!cls.ult)return;
const player=combat.allies.find(a=>a.isPlayer);
if(!player||player.hp<=0)return;
const max=(cls.gauge&&cls.gauge.max)||100;
if((player.gauge||0)<max){showToast(L('Шкала ульты ещё не заполнена','Ultimate gauge is not full yet'));return}
const target=pickLivingEnemy();
if(!target)return;
const ult=cls.ult;
if(typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof battleMapSkillRange==='function'&&typeof battleMap!=='undefined'&&battleMap.playerToken){
 const range=battleMapSkillRange(ult,player);
 const tok=typeof battleMapFindToken==='function'?battleMapFindToken(target.id):null;
 if(tok&&tok.unit&&tok.unit.hp>0&&isFinite(range)){
  const dist=battleMap.distance(battleMap.playerToken.x,battleMap.playerToken.y,tok.x,tok.y);
  if(dist>range+0.0001){
   battleMap.pendingUltimate={targetId:target.id,range:range};
   battleMap.pendingManualAction=null;
   battleMap.moveTarget=null;
   if(combat.playerPending&&typeof cancelPendingPlayerCast==='function'){
    cancelPendingPlayerCast();
    combat.playerPending=null;
    if(combat.playerNextActionAt>combat.currentTime)combat.playerNextActionAt=combat.currentTime;
   }
   return;
  }
 }
}
if(typeof battleMap!=='undefined'&&battleMap)battleMap.pendingUltimate=null;
const lv=Math.min(10,Math.max(1,state.level));
const school=ult.school||'phys';
const power=school==='magic'?player.magSkillPower:player.physSkillPower;
const mech=player.mechanics||{};
const ratio=target.maxHp>0?target.hp/target.maxHp:1;
const nowUlt=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const poisonedBefore=isTargetPoisoned(target,nowUlt);
const trappedBefore=isTargetTrapped(target,nowUlt);
let mult=(ult.baseMult||2.5)+((lv-1)*(ult.perLvl||0));
if(ult.highHpThreshold&&ratio>ult.highHpThreshold)mult*=(ult.highHpMult||1.5);
const execThreshold=ult.executeUnderPct?(ult.executeUnderPct+(mech.ultExecuteThresholdBonus||0)):0;
if(execThreshold&&ratio<=execThreshold)mult*=(ult.executeMult||1.5);
if((poisonedBefore||trappedBefore)&&(mech.ultBonusVsPoisonedTrappedPct||0)>0)mult*=1+mech.ultBonusVsPoisonedTrappedPct;
setPlayerGauge(0);
playSound(school==='magic'?'spell_cast':getWeaponSound(state.equipped.weapon1));
const ultOpts={mult,school,power};
if(ult.alwaysCrit)ultOpts.alwaysCrit=true;
if(ult.alwaysCritVsBleeding)ultOpts.alwaysCritVsBleeding=true;
if(ult.alwaysCritVsPoisoned)ultOpts.alwaysCritVsPoisoned=true;
if(ult.alwaysCritVsTrapped)ultOpts.alwaysCritVsTrapped=true;
const res=resolveStrike(player,target,false,ultOpts);
let killed=res.dmg>0&&target.hp<=0;
let msg='<span class="log-crit">'+ult.icon+' '+tr(ult.name)+'!</span> '+res.msg;
if(res.dmg>0){
 animateHit(target.id,res.isCrit,res.hpPct);
 spawnDamageNumber(target.id,res.dmg,true,false,false);
 if(res.isCrit)playSound('crit_accent');
 msg+=applySkillOnHit(player,target,ult,lv,school);
 if(target.hp<=0)killed=true;
 if(res.isCrit&&(mech.ultCritCdRedSec||0)>0){
  reduceSkillCooldowns(mech.ultCritCdRedSec);
  msg+=' <span class="log-sys">'+L('КД умений −','Skill CDs −')+mech.ultCritCdRedSec+L(' с','s')+'</span>';
 }
 if(killed){
  if((mech.ultKillGauge||0)>0){
   addPlayerGauge(mech.ultKillGauge);
   msg+=' <span class="log-sys">+'+mech.ultKillGauge+' '+L('шкалы','gauge')+'</span>';
  }
  if((mech.ultKillCdRedSec||0)>0){
   reduceSkillCooldowns(mech.ultKillCdRedSec);
   msg+=' <span class="log-sys">'+L('КД умений −','Skill CDs −')+mech.ultKillCdRedSec+L(' с','s')+'</span>';
  }
 }else if(target.hp>0&&mech.ultTriggersBleedTick){
  const r=triggerBleedTicks(player,target,{});
  if(r.dmg>0)msg+=' <span class="log-dot">'+L('Кровотечения: −','Bleeds: −')+r.dmg+' HP</span>';
 }
}else{
 spawnDamageNumber(target.id,0,false,true,false);
}
addCombatLog(msg);
saveState();
updateCombatBars();
updateCombatActions();
if(isContinuousHuntCombat(combat)){
 if(!continuousHuntAnyLiving()&&combat.playerPending)cancelPendingPlayerCast();
}else if(!combat.enemies.some(e=>e.hp>0))endCombatVictory();
}
function useDefense(){
if(!combat||combat.finished)return;
const cls=getClassDef();
if(!cls||!cls.defense)return;
const player=combat.allies.find(a=>a.isPlayer);
if(!player||player.hp<=0)return;
const def=cls.defense;
if(combat.currentTime<(combat.defenseReadyAt||0)){
 showToast(L('Защита ещё перезаряжается','Defense is still on cooldown'));
 return;
}
const mech=player.mechanics||{};
const cdMs=Math.max(1000,(def.cdMs||12000)-((mech.defCdRedSec||0)*1000));
combat.playerDefendUntil=combat.currentTime+(def.durationMs||4000);
combat.playerDefendReduction=def.reduction||0.5;
combat.defenseReadyAt=combat.currentTime+cdMs;
if(def.empowerNextCrit||mech.defEmpowerCrit)player.nextAttackCrit=true;
const evBonus=Math.max(0,(def.evasionBonus||0)+(mech.defEvasionBonus||0));
if(evBonus>0){
 combat.playerEvasionBonus=evBonus;
 combat.playerEvasionBonusUntil=combat.playerDefendUntil;
}
let msg='<span class="log-block">'+def.icon+' '+tr(def.name)+': '+L('урон снижен на ','damage reduced by ')+Math.round((def.reduction||0.5)*100)+'% '+L('на ','for ')+Math.round((def.durationMs||4000)/1000)+L('с','s');
if(def.healPct){
 const heal=Math.max(1,Math.round(player.maxHp*def.healPct*(player.healingEff||1)));
 const resHeal=applyHealing(player,heal);
 msg+=', +'+(resHeal.healed+resHeal.shielded)+' HP';
 if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',resHeal.healed+resHeal.shielded,false,false,true);
}
if(player.nextAttackCrit)msg+=', '+L('следующая атака — крит','next attack is a crit');
if(evBonus>0)msg+=', '+L('уклонение +','evasion +')+Math.round(evBonus*100)+'%';
msg+='.</span>';
addCombatLog(msg);
playSound('spell_cast');
saveState();
updateCombatBars();
updateCombatActions();
}
function updateCombatActions(){
const cls=getClassDef();
if(!cls)return;
const ult=cls.ult,def=cls.defense;
const player=(typeof combat!=='undefined'&&combat&&combat.allies)?combat.allies.find(a=>a.isPlayer):null;
const gauge=player?player.gauge:(state.gauge||0);
const max=(cls.gauge&&cls.gauge.max)||100;
const pct=Math.max(0,Math.min(100,(gauge/max)*100));
const active=!!combat&&!combat.finished;
const alive=!!player&&player.hp>0;
const setText=(el,val)=>{if(el&&el.textContent!==val)el.textContent=val};
const setWidth=(el,val)=>{const w=val.toFixed(1)+'%';if(el&&el.style.width!==w)el.style.width=w};
const setClass=(el,cls,on)=>{if(el&&el.classList.contains(cls)!==!!on)el.classList.toggle(cls,!!on)};
const setTitle=(el,val)=>{if(el&&el.title!==val)el.title=val};
const setDisabled=(el,val)=>{if(el&&el.disabled!==!!val)el.disabled=!!val};
if(ult){
 const icon=document.getElementById('ult-icon');setText(icon,ult.icon);
 const name=document.getElementById('ult-name');setText(name,tr(ult.name));
 const fill=document.getElementById('ult-fill');setWidth(fill,pct);
 const sub=document.getElementById('ult-sub');setText(sub,pct>=100?L('Готово','Ready'):Math.floor(pct)+'%');
 const btn=document.getElementById('btn-ult');
 if(btn){
  setDisabled(btn,!(active&&alive&&pct>=100));
  setClass(btn,'ready',active&&alive&&pct>=100);
  setTitle(btn,tr(ult.name)+' — '+tr(ult.desc));
 }
}
if(def){
 const icon=document.getElementById('def-icon');setText(icon,def.icon);
 const name=document.getElementById('def-name');setText(name,tr(def.name));
 const left=combat?Math.max(0,(combat.defenseReadyAt||0)-combat.currentTime):0;
 const defActive=!!combat&&combat.currentTime<(combat.playerDefendUntil||0);
 const sub=document.getElementById('def-sub');
 setText(sub,left>0?Math.ceil(left/1000)+L('с','s'):(defActive?L('Активно','Active'):L('Готово','Ready')));
 const btn=document.getElementById('btn-defense');
 if(btn){
  setDisabled(btn,!(active&&alive)||left>0);
  setClass(btn,'active',defActive);
  setTitle(btn,tr(def.name)+' — '+tr(def.desc));
 }
}
}
function getSkillSchool(sk){return (sk&&sk.school==='magic')?'magic':'phys';}
function clearRespawnTimer(){
if(combat&&combat.respawnTimer){clearTimeout(combat.respawnTimer);combat.respawnTimer=null}
}
function getZoneEliteTrophies(zoneId){
const z=getHuntZone(zoneId);
if(z&&Array.isArray(z.eliteTrophies))return z.eliteTrophies;
return Array.isArray(ELITE_TROPHIES)?ELITE_TROPHIES:[];
}
function pickEliteTrophy(preferred,zoneId){
const pool=getZoneEliteTrophies(zoneId||'forest').filter(id=>id&&Object.prototype.hasOwnProperty.call(MATERIALS,id));
if(!pool.length)return null;
const unowned=pool.filter(id=>(state.materials[id]||0)<=0);
if(preferred&&pool.indexOf(preferred)>=0&&(state.materials[preferred]||0)<=0)return preferred;
if(unowned.length)return unowned[randInt(0,unowned.length-1)];
if(preferred&&pool.indexOf(preferred)>=0)return preferred;
return pool[randInt(0,pool.length-1)];
}
function buildHuntEnemyDrops(template,source,elite){
let drops=null;
const base=(template&&template.drops)||null;
if(base&&base.length){
drops=base.map(d=>Object.assign({},d));
if(elite){
const rolls=randInt(2,3);
const extra=[];
for(let i=1;i<rolls;i++)base.forEach(d=>extra.push(Object.assign({},d)));
drops=drops.concat(extra);
}
}
if(elite){
const trophy=pickEliteTrophy(template.trophy||null,source);
if(trophy&&Object.prototype.hasOwnProperty.call(MATERIALS,trophy)){
if(!drops)drops=[];
drops.push({matId:trophy,chance:1,min:1,max:1,guaranteed:true});
}
}
return drops;
}
/* Свитки заточки: отдельный список (не попадает в e.drops/боевой drops, чтобы не ломать учёт обычного лута) */
function buildHuntScrollDrops(template,elite){
const src=template&&Array.isArray(template.scrollDrops)?template.scrollDrops:[];
if(!src.length)return null;
const out=[];
src.forEach(sd=>{
 if(!sd)return;
 out.push(Object.assign({},sd));
 if(elite&&!sd.guaranteed)out.push(Object.assign({},sd));
});
return out.length?out:null;
}
