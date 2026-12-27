/* ============ COMBAT (AUTO-BATTLE REALTIME) ============ */
function combatNow(){return (typeof performance!=='undefined'&&performance.now)?performance.now():Date.now()}
let castRafId=null;
let combatTickRafId=null;
let combatTickTimeoutId=null;
function randInt(min,max){return Math.floor(Math.random()*(max-min+1))+min}
function buildCombatantFromTemplate(template,index,overrides){
/* Профиль моба: hp/pAtk — базовые до множителей архетипа (ARCHETYPES); элитный моб усиливается ×1.5 */
const stats=template.stats||{};
const bonus=template.bonus||{};
const arch=ARCHETYPES[template.archetype]||{hpMult:1,atkMult:1,xpMult:1,intervalMult:1};
const elite=!!(overrides&&overrides.elite);
const statMult=elite?ELITE_STAT_MULT:1;
const baseHp=template.hp!=null?template.hp:((stats.end||3)*6+(bonus.hp||0));
const maxHp=Math.max(1,Math.round(baseHp*(arch.hpMult||1)*statMult));
let pAtk=template.pAtk;
if(pAtk==null){
 const dmgMin=(stats.str||0)+(bonus.dmgMin||0);
 const dmgMax=Math.floor((stats.str||0)*1.8)+(bonus.dmgMax||0);
 pAtk=(dmgMin+dmgMax)/2;
}
const armorSum=bonus.armor?((bonus.armor.head||0)+(bonus.armor.chest||0)+(bonus.armor.belly||0)+(bonus.armor.legs||0)):0;
const basePDef=template.pDef!=null?template.pDef:BASE_PARAMS.pDef+armorSum;
const baseMDef=template.mDef!=null?template.mDef:BASE_PARAMS.mDef;
const critChance=template.critChance!=null?template.critChance:((stats.int||0)*5+(bonus.crit||0));
const critResist=template.critResist!=null?template.critResist:(bonus.acrit||0);
const baseInterval=template.attackIntervalMs||2000;
const attackIntervalMs=Math.max(400,Math.round(baseInterval*(arch.intervalMult||1)));
const baseXpVal=template.xp!=null?template.xp:Math.round(baseXp(template.level||1)*(arch.xpMult||1));
const xp=elite?Math.round(baseXpVal*ELITE_XP_MULT):baseXpVal;
const rewardCredits=elite?Math.round((template.rewardCredits||0)*ELITE_CREDIT_MULT):(template.rewardCredits||0);
return {
id:(template.id||'unit')+'_'+(index||0),
templateId:template.id||null,
name:(overrides&&overrides.name)||template.name,
classLabel:template.classLabel||'Противник',
level:template.level||1,
avatar:template.avatar||'🤖',
hp:maxHp,maxHp,
pAtk:Math.round(pAtk*(arch.atkMult||1)*statMult*100)/100,
mAtk:template.mAtk!=null?Math.round(template.mAtk*statMult*100)/100:BASE_PARAMS.mAtk,
pDef:Math.round(basePDef*statMult*100)/100,
mDef:Math.round(baseMDef*statMult*100)/100,
critRate:critChance*10,critPower:BASE_PARAMS.critPower,critResist:critResist,
pPen:0,mPen:0,physSkillPower:1,magSkillPower:1,
atkSpd:60000/attackIntervalMs,castSpd:BASE_PARAMS.castSpd,
physCdRed:0,magCdRed:0,doubleAttackChance:0,doubleCastChance:0,
healingEff:1,hpRegen:0,
dmgTakenReduction:0,lifesteal:0,dotPower:1,gauge:0,gaugeGainMult:1,
debuffs:[],dots:[],defendReduction:0,debuffResist:0,
nextAttackMult:1,buffUntil:0,
drops:template.drops||null,
xp:xp,
rewardCredits:rewardCredits,
attackIntervalMs:attackIntervalMs,
weaponSound:template.weaponSound||'blunt_hit',
weaponIcon:template.weaponIcon||(template.id==='ally_merc'?'⚔':''),
nextActionAt:0,
isBoss:!!template.isBoss,
isElite:elite,
trophyMatId:template.trophy||null,
mechanic:template.mechanic||null
};
}
function buildPlayerCombatant(){
const d=calcDerivedStats(state.baseStats,state.equipped);
const cls=getClassDef();
const weaponIcon=(state.equipped&&state.equipped.weapon1&&state.equipped.weapon1.icon)||(cls&&cls.icon)||'⚔';
return {
id:'player',isPlayer:true,name:state.nick||'Странник',
classLabel:cls?cls.title:'Странник',
level:getPlayerLevel(),avatar:PLAYER_AVATAR,weaponIcon,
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
pveDmgPct:d.pveDmgPct||0,pveDmgTakenReduction:d.pveDmgTakenReduction||0,
critDmgTakenReduction:d.critDmgTakenReduction||0,evasion:d.evasion||0,
maxMp:d.maxMp||0,mpRegen:d.mpRegen||0,
mechanics:Object.assign({},d.mechanics||{}),
nextAttackMult:1,buffUntil:0,drops:null,xp:0,rewardCredits:0,
firstStrikeDone:false,nextAttackCrit:false,shield:0,finisherTriggered:false
};
}
const DOT_LABELS={bleed:['Кровотечение','Bleed'],poison:['Яд','Poison'],burn:['Горение','Burn']};
function formatUnitName(unit){
if(!unit)return '';
const base=tr(unit.name||'');
return unit.isElite?L('Элитный ','Elite ')+base:base;
}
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
const cls=getClassDef();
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
const cls=getClassDef();
const max=(cls&&cls.gauge&&cls.gauge.max)||100;
const next=Math.max(0,Math.min(max,v||0));
const player=(typeof combat!=='undefined'&&combat&&combat.allies)?combat.allies.find(a=>a.isPlayer):null;
if(player)player.gauge=next;
state.gauge=next;
if(typeof updateCombatActions==='function')updateCombatActions();
return next;
}
function applyHealing(unit,amount){
const out={healed:0,shielded:0};
if(!unit||!(amount>0)||unit.hp<=0)return out;
const maxHp=unit.maxHp||0;
const cur=Math.max(0,unit.hp||0);
const healed=Math.max(0,Math.min(amount,maxHp-cur));
unit.hp=Math.min(maxHp,cur+healed);
out.healed=healed;
const over=amount-healed;
const mech=unit.mechanics||{};
if(over>0&&unit.isPlayer&&(mech.overhealShieldPct||0)>0){
 const cap=Math.max(1,Math.round(maxHp*mech.overhealShieldPct));
 const curShield=Math.max(0,unit.shield||0);
 const add=Math.max(0,Math.min(over,cap-curShield));
 if(add>0){unit.shield=curShield+add;out.shielded=add}
}
return out;
}
function setTargetMark(attacker,target,pct,durationMs){
if(!attacker||!target||target.hp<=0)return 0;
const mech=attacker.mechanics||{};
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const dur=Math.max(1000,Math.round(durationMs||10000));
const p=Math.max(0,pct||0);
target.mark={pct:p,expiresAt:now+dur,sourceId:attacker.id};
if((mech.markDefPen||0)>0){
 if(!Array.isArray(target.debuffs))target.debuffs=[];
 const ex=target.debuffs.find(d=>d.isMarkDebuff&&d.sourceId===attacker.id);
 if(ex){ex.pct=mech.markDefPen;ex.expiresAt=Math.max(ex.expiresAt,now+dur)}
 else target.debuffs.push({stat:'pDef',pct:mech.markDefPen,expiresAt:now+dur,sourceId:attacker.id,isMarkDebuff:true});
}
return p;
}
function clearTargetMark(attacker,target){
if(!target)return;
if(target.mark&&(!attacker||target.mark.sourceId===attacker.id||attacker.isPlayer))delete target.mark;
if(Array.isArray(target.debuffs)&&attacker){
 target.debuffs=target.debuffs.filter(d=>!(d.isMarkDebuff&&d.sourceId===attacker.id));
}
}
function extendTargetMark(attacker,target,extraMs){
if(!target||!target.mark||!(extraMs>0))return;
if(typeof combat==='undefined'||!combat)return;
const now=combat.currentTime;
const base=Math.max(target.mark.expiresAt,now);
target.mark.expiresAt=base+extraMs;
if(Array.isArray(target.debuffs)&&attacker){
 target.debuffs.forEach(d=>{
  if(d.isMarkDebuff&&d.sourceId===attacker.id)d.expiresAt=Math.max(d.expiresAt,now)+extraMs;
 });
}
}
function isTargetBleeding(unit,now){
if(!unit||!Array.isArray(unit.dots))return false;
const t=now!=null?now:((typeof combat!=='undefined'&&combat)?combat.currentTime:0);
return unit.dots.some(d=>d.kind==='bleed'&&d.expiresAt>t);
}
function absorbShield(unit,dmg){
if(!unit||!(dmg>0)||!(unit.shield>0))return {dmg:dmg,absorbed:0};
const absorbed=Math.min(unit.shield,dmg);
unit.shield=Math.max(0,unit.shield-absorbed);
return {dmg:dmg-absorbed,absorbed:absorbed};
}
function applyDot(attacker,target,sk,lv,school){
if(!sk||!sk.dot||!target||target.hp<=0||typeof combat==='undefined'||!combat)return 0;
const dot=sk.dot;
const atk=school==='magic'?(attacker.mAtk||0):(attacker.pAtk||0);
const mech=(attacker&&attacker.mechanics)||{};
let raw=atk*((dot.basePct||0)+(lv-1)*(dot.perLvl||0))*(attacker.dotPower||1);
if(attacker.isPlayer&&dot.kind==='bleed')raw*=(mech.bleedPowerMult||1);
const dmg=Math.max(1,Math.round(raw));
if(dmg<=0)return 0;
const interval=dot.intervalMs||1000;
let dur=dot.durationMs||6000;
if(attacker.isPlayer&&dot.kind==='bleed')dur=Math.round(dur*(mech.bleedDurationMult||1));
const now=combat.currentTime;
if(!Array.isArray(target.dots))target.dots=[];
const ex=target.dots.find(d=>d.kind===dot.kind&&d.sourceId===attacker.id);
if(ex){
 let mergedDmg=dmg;
 if(attacker.isPlayer&&dot.kind==='bleed'&&(mech.bleedStackPct||0)>0){
  const maxSt=Math.max(1,mech.bleedMaxStacks||1);
  ex.stacks=Math.min(maxSt,(ex.stacks||1)+1);
  ex.baseDmg=Math.max(ex.baseDmg||ex.dmg||dmg,dmg);
  mergedDmg=Math.round(ex.baseDmg*(1+(ex.stacks-1)*(mech.bleedStackPct||0)));
 }
 ex.dmg=Math.max(ex.dmg,mergedDmg);
 ex.expiresAt=Math.max(ex.expiresAt,now+dur);
 ex.nextTickAt=Math.min(ex.nextTickAt,now+interval);
 ex.school=school;
}else{
 target.dots.push({kind:dot.kind,dmg,baseDmg:dmg,stacks:1,intervalMs:interval,nextTickAt:now+interval,expiresAt:now+dur,school,sourceId:attacker.id,sourceName:attacker.name});
}
return target.dots.find(d=>d.kind===dot.kind&&d.sourceId===attacker.id)?.dmg||dmg;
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
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const hadBleed=isTargetBleeding(target,now);
if(sk.dot){
 if(sk.triggerBleedTick&&hadBleed){
  const r=triggerBleedTicks(attacker,target,{extendMs:sk.extendBleedMs||0,maxDurationMs:sk.bleedMaxDurationMs||0});
  if(r.dmg>0)extra+=' <span class="log-dot">'+L('Раны сжаты: −','Wounds squeezed: −')+r.dmg+' HP</span>';
 }else{
  const dotDmg=applyDot(attacker,target,sk,lv,school);
  if(dotDmg>0)extra+=' <span class="log-dot">'+getDotKindLabel(sk.dot.kind)+' −'+dotDmg+L('/с','/s')+'</span>';
 }
}
if(sk.debuff){
 const eff=applyDebuff(attacker,target,sk,lv);
 if(eff>0)extra+=' <span class="log-dot">'+L(sk.debuff.stat==='mDef'?'М. защита':'Ф. защита',sk.debuff.stat==='mDef'?'M. Defense':'P. Defense')+' −'+Math.round(eff*100)+'%</span>';
}
if(sk.mark&&attacker&&attacker.isPlayer&&typeof combat!=='undefined'&&combat){
 const mech=attacker.mechanics||{};
 const pct=sk.mark.pct||0;
 const dur=Math.round((sk.mark.durationMs||10000)*(mech.markDurationMult||1));
 setTargetMark(attacker,target,pct,dur);
 if(pct>0)extra+=' <span class="log-dot">'+L('Метка','Mark')+' +'+Math.round(pct*100)+'%</span>';
}
return extra;
}
function reduceSkillCooldowns(sec,excludeId){
if(!state.skillCooldowns||!sec||sec<=0)return;
const ms=sec*1000;
Object.keys(state.skillCooldowns).forEach(id=>{
 if(excludeId&&id===excludeId)return;
 const left=(state.skillCooldowns[id]||0)-ms;
 if(left>0)state.skillCooldowns[id]=left;else delete state.skillCooldowns[id];
});
}
function reduceSkillCooldownById(id,sec){
if(!id||!state.skillCooldowns||!state.skillCooldowns[id]||!(sec>0))return false;
const left=(state.skillCooldowns[id]||0)-sec*1000;
if(left>0)state.skillCooldowns[id]=left;else delete state.skillCooldowns[id];
return true;
}
function handlePlayerKill(attacker,defender){
if(!attacker||!attacker.isPlayer||!defender||defender.isPlayer)return;
const mech=attacker.mechanics||{};
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const wasMarked=!!(defender.mark&&defender.mark.expiresAt>=now);
if((mech.killHealPct||0)>0&&attacker.hp>0){
 const heal=Math.max(1,Math.round(attacker.maxHp*mech.killHealPct*(attacker.healingEff||1)));
 applyHealing(attacker,heal);
 if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
}
if((mech.killGauge||0)>0)addPlayerGauge(mech.killGauge);
if((mech.killCdRedSec||0)>0)reduceSkillCooldowns(mech.killCdRedSec);
if(mech.killGrantsNextCrit)attacker.nextAttackCrit=true;
if(wasMarked&&(mech.deathMarkExplodePct||0)>0)triggerDeathMarkExplosion(attacker,defender);
}
function getMarkSkillPct(){
const cls=(typeof getClassDef==='function')?getClassDef():null;
const sk=cls&&Array.isArray(cls.active)?cls.active.find(s=>s.id==='hh_mark'):null;
return (sk&&sk.mark&&sk.mark.pct)||0.15;
}
function triggerDeathMarkExplosion(attacker,defender){
if(!attacker||!attacker.isPlayer||!defender||typeof combat==='undefined'||!combat)return;
const mech=attacker.mechanics||{};
const pct=mech.deathMarkExplodePct||0;
if(!(pct>0))return;
const targets=combat.enemies.filter(e=>e&&e!==defender&&e.hp>0&&!e.isPlayer);
if(!targets.length)return;
const dmg=Math.max(1,Math.round((attacker.pAtk||0)*pct));
const spreadMs=Math.max(1000,Math.round((mech.deathMarkSpreadMs||6000)*(mech.markDurationMult||1)));
addCombatLog('<span class="log-crit">☠️ '+L('Печать смерти: взрыв крови −','Death Mark: blood burst −')+dmg+' HP</span>');
targets.forEach(e=>{
 if(!e||e.hp<=0)return;
 e.hp=Math.max(0,e.hp-dmg);
 if(typeof spawnDamageNumber==='function')spawnDamageNumber(e.id,dmg,false,false,false);
 if(typeof animateHit==='function')animateHit(e.id,false,(e.maxHp>0?dmg/e.maxHp:0));
 if(e.hp<=0)handlePlayerKill(attacker,e);
 else setTargetMark(attacker,e,getMarkSkillPct(),spreadMs);
});
}
function triggerBleedTicks(attacker,target,opts){
opts=opts||{};
if(!target||target.hp<=0||typeof combat==='undefined'||!combat||!Array.isArray(target.dots))return {dmg:0,ticks:0};
const now=combat.currentTime;
const bleeds=target.dots.filter(d=>d.kind==='bleed'&&d.expiresAt>now);
if(!bleeds.length)return {dmg:0,ticks:0};
let total=0,ticks=0;
bleeds.forEach(d=>{
 if(target.hp<=0)return;
 const src=(d.sourceId)?(combat.allies.concat(combat.enemies).find(u=>u.id===d.sourceId)||attacker):attacker;
 const smech=(src&&src.mechanics)||{};
 let dmg=Math.max(1,Math.round(d.dmg||1));
 let isCrit=false;
 if(src&&src.isPlayer&&smech.dotCanCrit){
  const cch=Math.max(0,Math.min(100,(src.critRate||0)/10-(target.critResist||0)));
  if(Math.random()*100<cch){
   isCrit=true;
   dmg=Math.max(1,Math.round(dmg*((src.critPower||BASE_PARAMS.critPower)/100)));
  }
 }
 const abs=absorbShield(target,dmg);
 const dealt=abs.dmg;
 target.hp=Math.max(0,target.hp-dealt);
 if(isCrit&&typeof playSound==='function')playSound('crit_accent');
 addCombatLog('<span class="log-dot">'+(isCrit?L('💥 КРИТ! ','💥 CRIT! '):'')+getDotKindLabel(d.kind)+': '+tr(target.name)+' -'+dealt+' HP'+(abs.absorbed?' 🛡 −'+abs.absorbed:'')+'</span>');
 if(typeof spawnDamageNumber==='function')spawnDamageNumber(target.id,dealt,isCrit,false,false);
 if(src&&src.isPlayer&&d.kind==='bleed'){
  if((smech.bleedTickHealPct||0)>0&&src.hp>0){
   const heal=Math.max(1,Math.round(src.maxHp*smech.bleedTickHealPct*(src.healingEff||1)));
   applyHealing(src,heal);
   if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
  }
  if((smech.bleedTickGauge||0)>0)addPlayerGauge(smech.bleedTickGauge);
 }
 if(opts.extendMs>0){
  d.expiresAt+=opts.extendMs;
  if(opts.maxDurationMs>0)d.expiresAt=Math.min(d.expiresAt,now+opts.maxDurationMs);
 }
 total+=dealt;ticks++;
 if(target.hp<=0&&src&&src.isPlayer&&!target.isPlayer)handlePlayerKill(src,target);
});
return {dmg:total,ticks:ticks};
}
function applyFinisherIfNeeded(attacker,defender){
if(!attacker||!attacker.isPlayer||!defender||defender.isPlayer||defender.hp<=0||defender.finisherTriggered)return '';
const mech=attacker.mechanics||{};
const pct=mech.finisherTriggerPct||0;
if(!(pct>0))return '';
const ratio=defender.maxHp>0?defender.hp/defender.maxHp:1;
if(ratio>pct)return '';
defender.finisherTriggered=true;
let msg='';
const markMs=mech.finisherMarkMs||0;
if(markMs>0){
 const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
 const dur=Math.round(markMs*(mech.markDurationMult||1));
 setTargetMark(attacker,defender,getMarkSkillPct(),dur);
 msg+=' <span class="log-dot">'+L('🎯 Метка добычи','🎯 Prey Mark')+'</span>';
}
if((mech.finisherBleedPct||0)>0){
 applyTalentBleed(attacker,defender,mech.finisherBleedPct,mech.finisherBleedMs||4000);
 msg+=' <span class="log-dot">'+getDotKindLabel('bleed')+' −'+Math.max(1,Math.round((attacker.pAtk||0)*mech.finisherBleedPct*(attacker.dotPower||1)*(mech.bleedPowerMult||1)))+L('/с','/s')+'</span>';
}
return msg;
}
function applyTalentBleed(attacker,target,pct,ms){
if(!attacker||!attacker.isPlayer||!target||target.hp<=0||typeof combat==='undefined'||!combat)return;
applyDot(attacker,target,{dot:{kind:'bleed',basePct:pct||0.25,perLvl:0,intervalMs:1000,durationMs:ms||4000}},1,'phys');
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
 if(unit.mark&&unit.mark.expiresAt<=now)delete unit.mark;
 if(Array.isArray(unit.debuffs)&&unit.debuffs.length){
  let expired=false;
  for(let j=0;j<unit.debuffs.length;j++){if(unit.debuffs[j].expiresAt<=now){expired=true;break}}
  if(expired)unit.debuffs=unit.debuffs.filter(d=>d.expiresAt>now);
 }
 if(Array.isArray(unit.dots)&&unit.dots.length){
  const active=[];
  const hasCombat=typeof combat!=='undefined'&&!!combat;
  for(let j=0;j<unit.dots.length;j++){
   const d=unit.dots[j];
   if(d.expiresAt<=now)continue;
   const src=(hasCombat&&d.sourceId)?combat.allies.concat(combat.enemies).find(u=>u.id===d.sourceId):null;
   const smech=(src&&src.mechanics)||{};
   while(d.nextTickAt<=now&&unit.hp>0){
    let dmg=Math.max(1,Math.round(d.dmg||1));
    let isCrit=false;
    if(src&&src.isPlayer&&d.kind==='bleed'&&smech.dotCanCrit){
     const cch=Math.max(0,Math.min(100,(src.critRate||0)/10-(unit.critResist||0)));
     if(Math.random()*100<cch){
      isCrit=true;
      dmg=Math.max(1,Math.round(dmg*((src.critPower||BASE_PARAMS.critPower)/100)));
     }
    }
    const abs=absorbShield(unit,dmg);
    const dealt=abs.dmg;
    if(dealt>0)unit.hp=Math.max(0,unit.hp-dealt);
    addCombatLog('<span class="log-dot">'+(isCrit?L('💥 КРИТ! ','💥 CRIT! '):'')+getDotKindLabel(d.kind)+': '+tr(unit.name)+' -'+dealt+' HP'+(abs.absorbed?' 🛡 −'+abs.absorbed:'')+'</span>');
    if(typeof spawnDamageNumber==='function')spawnDamageNumber(unit.id,dealt,isCrit,false,false);
    if(src&&src.isPlayer&&d.kind==='bleed'){
     if((smech.bleedTickHealPct||0)>0&&src.hp>0){
      const heal=Math.max(1,Math.round(src.maxHp*smech.bleedTickHealPct*(src.healingEff||1)));
      applyHealing(src,heal);
      if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
     }
     if((smech.bleedTickGauge||0)>0)addPlayerGauge(smech.bleedTickGauge);
    }
    d.nextTickAt+=d.intervalMs||1000;
    if(unit.hp<=0&&typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(unit);
    if(unit.hp<=0&&src&&src.isPlayer&&!unit.isPlayer)handlePlayerKill(src,unit);
    else if(unit.hp>0&&src&&src.isPlayer&&!unit.isPlayer){
     const fin=applyFinisherIfNeeded(src,unit);
     if(fin)addCombatLog('<span class="log-dot">'+getDotKindLabel(d.kind)+'</span>'+fin);
    }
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
const lv=Math.min(10,Math.max(1,state.level));
const school=ult.school||'phys';
const power=school==='magic'?player.magSkillPower:player.physSkillPower;
const mech=player.mechanics||{};
const ratio=target.maxHp>0?target.hp/target.maxHp:1;
let mult=(ult.baseMult||2.5)+((lv-1)*(ult.perLvl||0));
const execThreshold=ult.executeUnderPct?(ult.executeUnderPct+(mech.ultExecuteThresholdBonus||0)):0;
if(execThreshold&&ratio<=execThreshold)mult*=(ult.executeMult||1.5);
setPlayerGauge(0);
playSound(school==='magic'?'spell_cast':getWeaponSound(state.equipped.weapon1));
const ultOpts={mult,school,power};
if(ult.alwaysCrit)ultOpts.alwaysCrit=true;
if(ult.alwaysCritVsBleeding)ultOpts.alwaysCritVsBleeding=true;
const res=resolveStrike(player,target,false,ultOpts);
const killed=res.dmg>0&&target.hp<=0;
let msg='<span class="log-crit">'+ult.icon+' '+tr(ult.name)+'!</span> '+res.msg;
if(res.dmg>0){
 animateHit(target.id,res.isCrit,res.hpPct);
 spawnDamageNumber(target.id,res.dmg,true,false,false);
 if(res.isCrit)playSound('crit_accent');
 msg+=applySkillOnHit(player,target,ult,lv,school);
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
if(!combat.enemies.some(e=>e.hp>0))endCombatVictory();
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
const evBonus=Math.max(def.evasionBonus||0,mech.defEvasionBonus||0);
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
combat.playerNextActionAt=playerUnit?firstInterval:0;
combat.playerPending=playerUnit&&firstAct?{sk:firstAct.sk,lv:firstAct.lv,startAt:0,startReal:combatNow(),duration:firstAligned}:null;
/* КД первого умения тоже стартует в момент начала его применения (в начале боя) */
if(firstAct&&playerUnit)startSkillCooldown(firstAct.sk,playerUnit);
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
if(combat&&combat.tickTimer)combat.tickTimer=null;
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
if(combat.bossMechanic)tickBossMechanic();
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
state.skillCooldowns[sk.id]=Math.round(cdMs);
saveState();
}
function executePlayerAutoAction(){
const player=combat.allies.find(a=>a.isPlayer);
const act=combat.playerPending||getPlayerAutoAction();
combat.playerPending=null;
if(!player||!act)return;
const chosen=act.sk;
const lv=act.lv;
executeSkillAction(player,chosen,lv);
const gcls=getClassDef();
if(gcls&&gcls.gauge)addPlayerGauge((!chosen.cd||chosen.isBasic)?gcls.gauge.gainBasic:gcls.gauge.gainSkill);
const nextAct=getPlayerAutoAction();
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
const hits=Math.random()<dblChance?2:1;
if(hits>1)pMsg+='<span class="log-sys">✕2! </span>';
for(let h=0;h<hits;h++){
const tgt=h===0?target:pickLivingEnemy();
if(!tgt)break;
const nowT=combat.currentTime;
const tgtRatio=tgt.maxHp>0?tgt.hp/tgt.maxHp:1;
const markedBefore=!!(tgt.mark&&tgt.mark.expiresAt>nowT);
const bleedingBefore=isTargetBleeding(tgt,nowT);
let multHit=multTotal;
if(sk.executeUnderPct&&tgtRatio<=sk.executeUnderPct)multHit*=(sk.executeMult||1.5);
if(sk.bleedBonusPct&&bleedingBefore)multHit*=1+sk.bleedBonusPct;
if(sk.consumeMark&&markedBefore)multHit*=1+(sk.consumeMarkDmgPct||0);
if(sk.id==='hh_ambush'&&(mech.ambushDmgPct||0)>0)multHit*=1+mech.ambushDmgPct;
const strikeOpts={mult:multHit,critBonus:playerCritBonus,blockReduction:0.5,school,power};
if(sk.alwaysCrit)strikeOpts.alwaysCrit=true;
if(sk.alwaysCritVsBleeding)strikeOpts.alwaysCritVsBleeding=true;
if(sk.alwaysCritVsMarked)strikeOpts.alwaysCritVsMarked=true;
const res=resolveStrike(player,tgt,false,strikeOpts);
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
 const gcls=getClassDef();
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
const attIsPlayer=!!attacker.isPlayer,defIsPlayer=!!defender.isPlayer;
const mech=(attacker&&attacker.mechanics)||{};
const inCombat=typeof combat!=='undefined'&&!!combat;
const now=inCombat?combat.currentTime:0;
const isFirstStrike=attIsPlayer&&!attacker.firstStrikeDone;
if(attIsPlayer)attacker.firstStrikeDone=true;
/* Уклонение игрока: шанс до 75% с учётом бонуса защиты, только против атак противников */
let evasion=defender.evasion||0;
if(defender.isPlayer&&inCombat&&now<(combat.playerEvasionBonusUntil||0))evasion+=combat.playerEvasionBonus||0;
if(!attIsPlayer&&defIsPlayer&&evasion>0&&Math.random()<Math.max(0,Math.min(0.75,evasion))){
 const msg='<span class="log-block">'+formatUnitName(defender)+L(' уклонился от атаки!',' dodged the attack!')+'</span>';
 return {msg,dmg:0,isCrit:false,hpPct:0,miss:true};
}
const atk=school==='magic'?(attacker.mAtk||0):(attacker.pAtk||0);
const def=getEffectiveDefense(defender,school);
const pen=school==='magic'?(attacker.mPen||0):(attacker.pPen||0);
const markActive=!defIsPlayer&&!!(defender.mark&&defender.mark.expiresAt>now);
const bleedingBefore=isTargetBleeding(defender,now);
const targetRatio=defender.maxHp>0?defender.hp/defender.maxHp:1;
/* Упрощённый бой: промахов нет (кроме уклонения игрока), все удары попадают в цель */
let raw=atk*mult*power;
if(attIsPlayer&&!defIsPlayer){
 raw*=(1+Math.max(0,attacker.pveDmgPct||0));
 if(markActive)raw*=1+Math.max(0,defender.mark.pct||0);
 if(isFirstStrike&&(mech.firstStrikeDmgPct||0)>0)raw*=1+mech.firstStrikeDmgPct;
 if((mech.lowHpDmgUnder50||0)>0&&targetRatio<0.5)raw*=1+mech.lowHpDmgUnder50;
 if((mech.lowHpDmgUnder25||0)>0&&targetRatio<0.25)raw*=1+mech.lowHpDmgUnder25;
}
let critChance=Math.max(0,Math.min(100,(attacker.critRate||0)/10+critBonus-(defender.critResist||0)));
if(attIsPlayer&&markActive&&(mech.critVsMarked||0)>0)critChance=Math.max(0,Math.min(100,critChance+mech.critVsMarked));
let forceCrit=false;
if(attIsPlayer){
 if(opts.alwaysCrit)forceCrit=true;
 if(attacker.nextAttackCrit){forceCrit=true;attacker.nextAttackCrit=false;}
 if(isFirstStrike&&mech.firstStrikeCrit)forceCrit=true;
 if(opts.alwaysCritVsBleeding&&bleedingBefore)forceCrit=true;
 if(opts.alwaysCritVsMarked&&markActive)forceCrit=true;
}
const isCrit=forceCrit||(Math.random()*100<critChance);
if(isCrit){
 raw*=(attacker.critPower||BASE_PARAMS.critPower)/100;
 if(defIsPlayer)raw*=(1-Math.max(0,Math.min(0.9,defender.critDmgTakenReduction||0)));
}else if(defenderBlocking)raw*=(1-blockReduction);
/* Резист = Def/(Def+500)*100; пробивание вычитается напрямую, без капов */
const resistPct=def/(def+500)*100-pen;
raw*=(1-resistPct/100);
if(defIsPlayer)raw*=(1-Math.max(0,Math.min(0.9,defender.pveDmgTakenReduction||0)));
const defReduction=defender.dmgTakenReduction||0;
if(defReduction>0)raw*=(1-Math.min(0.8,defReduction));
if(defender.isPlayer&&inCombat&&now<(combat.playerDefendUntil||0)){
 raw*=(1-Math.max(0,Math.min(0.9,combat.playerDefendReduction||0)));
}
let finalDmg=Math.max(1,Math.round(raw));
let shieldAbsorbed=0;
if(defender.shield>0){
 const ab=absorbShield(defender,finalDmg);
 shieldAbsorbed=ab.absorbed;
 finalDmg=ab.dmg;
}
if(finalDmg>0)defender.hp=Math.max(0,defender.hp-finalDmg);
if(finalDmg>0&&defender.hp<=0)cancelUnitAttackAnimation(defender);
let finisherNote='';
if(attIsPlayer&&!defIsPlayer){
 const markedOrBleeding=markActive||bleedingBefore;
 if(isCrit){
  if((mech.critHealPct||0)>0&&attacker.hp>0){
   const heal=Math.max(1,Math.round(attacker.maxHp*mech.critHealPct*(attacker.healingEff||1)));
   applyHealing(attacker,heal);
  }
  if((mech.critCdRedSec||0)>0)reduceSkillCooldowns(mech.critCdRedSec);
  if(markedOrBleeding){
   if((mech.critBonusVsMarkedBleedCdRedSec||0)>0)reduceSkillCooldowns(mech.critBonusVsMarkedBleedCdRedSec);
   if((mech.critBonusVsMarkedBleedGauge||0)>0)addPlayerGauge(mech.critBonusVsMarkedBleedGauge);
  }
  if((mech.critAppliesBleedPct||0)>0&&defender.hp>0)applyTalentBleed(attacker,defender,mech.critAppliesBleedPct,mech.critAppliesBleedMs||4000);
 }
 if(isFirstStrike&&(mech.firstStrikeBleedPct||0)>0&&defender.hp>0){
  applyTalentBleed(attacker,defender,mech.firstStrikeBleedPct,mech.firstStrikeBleedMs||4000);
 }
 if(defender.hp>0)finisherNote=applyFinisherIfNeeded(attacker,defender);
 if(defender.hp<=0)handlePlayerKill(attacker,defender);
}
const shieldNote=shieldAbsorbed>0?' <span class="log-block">🛡 −'+shieldAbsorbed+'</span>':'';
const hpPct=defender.maxHp>0?finalDmg/defender.maxHp:0;
let msg;
if(isCrit)msg='<span class="log-crit">'+L('💥 КРИТ! ','💥 CRIT! ')+formatUnitName(attacker)+' → '+formatUnitName(defender)+' <strong>-'+finalDmg+' HP</strong>!</span>'+shieldNote;
else if(finalDmg===0&&shieldAbsorbed>0)msg='<span class="log-block">'+formatUnitName(attacker)+' → '+formatUnitName(defender)+' 🛡 −'+shieldAbsorbed+'.</span>';
else if(defenderBlocking)msg='<span class="log-block">'+formatUnitName(defender)+L(' блокировал — ',' blocked — ')+finalDmg+' HP.</span>'+shieldNote;
else msg=formatUnitName(attacker)+' → '+formatUnitName(defender)+' <strong>-'+finalDmg+' HP</strong>'+shieldNote;
msg+=finisherNote;
return {msg,dmg:finalDmg,isCrit,hpPct};
}
function rollDrops(drops,dropPenaltyMult){
const results=[];
/* Удача (LUK) повышает шанс дропа; штраф фарма ниже уровня снижает шанс лута */
const dropMult=(calcDerivedStats(state.baseStats,state.equipped).dropChanceMult)||1;
const penalty=dropPenaltyMult!=null?dropPenaltyMult:1;
drops.forEach(drop=>{
if(!drop)return;
const validItem=drop.item?true:!!(drop.itemId&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[drop.itemId]);
const validMat=!!drop.matId&&Object.prototype.hasOwnProperty.call(MATERIALS,drop.matId);
const validStack=!!drop.scrollId&&typeof isStackDefId==='function'&&isStackDefId(drop.scrollId);
if(!validItem&&!validMat&&!validStack)return;
if(drop.guaranteed||Math.random()<Math.min(1,drop.chance*dropMult*penalty)){
if(validItem){
const src=drop.item||NG_CATALOG[drop.itemId];
const item=normalizeItem(JSON.parse(JSON.stringify(src)));
state.inventory.push(item);
results.push({item:item});
}else if(validMat){
const qty=randInt(drop.min,drop.max);
state.materials[drop.matId]=(state.materials[drop.matId]||0)+qty;
results.push({matId:drop.matId,qty:qty});
}else if(validStack){
const min=Math.max(1,Number(drop.min)||1),max=Math.max(min,Number(drop.max)||min);
const qty=randInt(min,max);
addStackToInventory(drop.scrollId,qty);
results.push({stackId:drop.scrollId,qty:qty});
}
}
});
return results;
}
function dropResultsToText(dropped){
return (dropped||[]).map(d=>{
if(!d)return '';
if(d.item)return (d.item.icon||'')+' '+itemDisplayName(d.item);
if(d.stackId){
 const def=typeof getStackDef==='function'?getStackDef(d.stackId):null;
 const label=def?(def.icon||'')+' '+L(def.name,def.nameEn):String(d.stackId||'');
 return label+' ×'+(d.qty||0);
}
const mat=MATERIALS[d.matId];
return (mat?mat.icon+' '+tr(mat.name):String(d.matId||''))+' ×'+(d.qty||0);
}).filter(Boolean).join(', ');
}
function offlineFarmExpectedHit(atk,def,pen,critChance,critPower,mult,power,dmgTakenReduction,opts){
opts=opts||{};
const c=Math.max(0,Math.min(100,critChance||0))/100;
const critMult=Math.max(0,(critPower||BASE_PARAMS.critPower)/100);
const critTaken=1-Math.max(0,Math.min(0.9,opts.critDmgTakenReduction||0));
let raw=(atk||0)*(mult||1)*(power||1)*(1+c*Math.max(0,critMult-1)*critTaken);
const resist=((def||0)/((def||0)+500))*100-(pen||0);
raw*=1-resist/100;
const red=Math.max(0,Math.min(0.8,dmgTakenReduction||0));
if(red>0)raw*=1-red;
const pveTaken=Math.max(0,Math.min(0.9,opts.pveDmgTakenReduction||0));
if(pveTaken>0)raw*=1-pveTaken;
raw*=1+Math.max(0,opts.pveDmgPct||0);
const ev=Math.max(0,Math.min(0.5,opts.evasion||0));
if(ev>0)raw*=1-ev;
return Math.max(1,raw);
}
function offlineFarmRotationDps(player,d,cls,enemy){
const queue=Array.isArray(state.skillQueue)?state.skillQueue:[];
const skills=(cls&&cls.active)||[];
const basic=skills.find(s=>cls&&s.id===cls.basicAttackId)||skills.find(s=>s.isBasic)||skills[0];
if(!player||!basic||!enemy)return {dps:0,lifesteal:0};
let maxCd=0;
queue.forEach(id=>{const sk=skills.find(s=>s.id===id);const lv=sk?(state.skills[sk.id]||0):0;if(lv>0&&sk.cd)maxCd=Math.max(maxCd,sk.cd*1000);});
const baseIv=Math.max(200,getAttackIntervalMs(basic,d)||2000);
const horizon=Math.max(30000,maxCd*3+baseIv*4);
let t=0,total=0,totalHeal=0,guard=0;
const cds={};
const mech=(player&&player.mechanics)||{};
let firstAttack=true,markUntil=0,markPct=0,bleedUntil=0;
while(t<horizon&&guard++<3000){
 let chosen=null,chosenLv=0;
 for(let i=0;i<queue.length;i++){
  const id=queue[i];if(!id)continue;
  const sk=skills.find(s=>s.id===id);
  if(!sk||sk.isBasic)continue;
  if((state.skills[sk.id]||0)<1)continue;
  if((cds[sk.id]||0)>0)continue;
  chosen=sk;chosenLv=state.skills[sk.id];break;
 }
 if(!chosen){chosen=basic;chosenLv=state.skills[basic.id]||1;}
 const iv=Math.max(200,getAttackIntervalMs(chosen,d)||baseIv);
 const lv=Math.max(1,chosenLv);
 if(chosen.type==='attack'||chosen.type==='heavy'||chosen.type==='lifesteal_attack'){
  const school=getSkillSchool(chosen);
  const atk=school==='magic'?player.mAtk:player.pAtk;
  let def=school==='magic'?enemy.mDef:enemy.pDef;
  const pen=school==='magic'?player.mPen:player.pPen;
  const power=(school==='magic'?player.magSkillPower:player.physSkillPower)||1;
  const markActive=t<markUntil;
  const bleedingNow=t<bleedUntil;
  let mult=(chosen.baseMult||1)+(lv-1)*(chosen.perLvl||0);
  if(chosen.executeUnderPct)mult*=1+((chosen.executeMult||1.5)-1)*0.35;
  if(chosen.bleedBonusPct&&bleedingNow)mult*=1+chosen.bleedBonusPct;
  if(chosen.consumeMark&&markActive)mult*=1+(chosen.consumeMarkDmgPct||0);
  if(chosen.id==='hh_ambush'&&(mech.ambushDmgPct||0)>0)mult*=1+mech.ambushDmgPct;
  const critBonus=(lv-1)*(chosen.critBonusPerLvl||0);
  let critChance=(player.critRate||0)/10+critBonus-(enemy.critResist||0);
  if(markActive)critChance+=mech.critVsMarked||0;
  if((mech.lowHpDmgUnder50||0)>0)mult*=1+mech.lowHpDmgUnder50*0.5;
  if((mech.lowHpDmgUnder25||0)>0)mult*=1+mech.lowHpDmgUnder25*0.2;
  if(firstAttack)mult*=1+(mech.firstStrikeDmgPct||0);
  const forceCrit=(firstAttack&&mech.firstStrikeCrit)
   ||(chosen.alwaysCrit||false)
   ||(chosen.alwaysCritVsBleeding&&bleedingNow)
   ||(chosen.alwaysCritVsMarked&&markActive);
  if(forceCrit)critChance=100;
  if(markActive&&school==='phys'&&(mech.markDefPen||0)>0)def*=Math.max(0.1,1-mech.markDefPen);
  let dmg=offlineFarmExpectedHit(atk,def,pen,critChance,player.critPower,mult,power,enemy.dmgTakenReduction||0,{pveDmgPct:player.pveDmgPct||0});
  if(markActive&&markPct>0)dmg*=1+markPct;
  const dbl=school==='magic'?(player.doubleCastChance||0):(player.doubleAttackChance||0);
  dmg*=1+Math.max(0,Math.min(0.5,dbl));
  total+=dmg;
  /* Ожидаемый урон кровотечений/DoT и талантов */
  if(chosen.dot){
   const dot=chosen.dot;
   let pct=((dot.basePct||0)+(lv-1)*(dot.perLvl||0))*(player.dotPower||1);
   if(dot.kind==='bleed')pct*=(mech.bleedPowerMult||1);
   const durMult=(dot.kind==='bleed'?((mech.bleedDurationMult||1)):1);
   const ticks=Math.floor(((dot.durationMs||6000)*durMult)/(dot.intervalMs||1000));
   const triggerOnly=!!chosen.triggerBleedTick&&bleedingNow;
   if(!triggerOnly&&ticks>0){
    let dotTotal=atk*pct*ticks;
    if(dot.kind==='bleed'&&mech.dotCanCrit){
     const cc=Math.max(0,Math.min(100,critChance))/100;
     dotTotal*=1+cc*Math.max(0,((player.critPower||BASE_PARAMS.critPower)/100)-1);
    }
    if(dot.kind==='bleed'&&(mech.bleedStackPct||0)>0){
     const maxSt=Math.max(1,mech.bleedMaxStacks||1);
     if(bleedingNow&&maxSt>1)dotTotal*=(1+Math.min(maxSt-1,1)*(mech.bleedStackPct||0));
    }
    total+=dotTotal;
    if(dot.kind==='bleed')bleedUntil=Math.max(bleedUntil,t+(dot.durationMs||6000)*durMult);
   }
   if(chosen.triggerBleedTick&&bleedingNow){
    total+=atk*pct;
    bleedUntil=Math.min(Math.max(bleedUntil,t)+(chosen.extendBleedMs||2000),t+(chosen.bleedMaxDurationMs||16000));
   }
  }
  if(firstAttack&&(mech.firstStrikeBleedPct||0)>0){
   const ms=mech.firstStrikeBleedMs||4000;
   const ticks=Math.floor(ms*(mech.bleedDurationMult||1)/1000);
   if(ticks>0)total+=atk*mech.firstStrikeBleedPct*(player.dotPower||1)*(mech.bleedPowerMult||1)*ticks;
  }
  if((mech.critAppliesBleedPct||0)>0){
   const cc=Math.max(0,Math.min(100,critChance))/100;
   const ticks=Math.floor(((mech.critAppliesBleedMs||4000)*(mech.bleedDurationMult||1))/1000);
   if(cc>0&&ticks>0)total+=cc*atk*mech.critAppliesBleedPct*(player.dotPower||1)*(mech.bleedPowerMult||1)*ticks;
  }
  if(chosen.consumeMark&&markActive){
   if(mech.sentenceKeepsMark)markUntil=Math.max(markUntil,t)+(mech.sentenceKeepMarkMs||0);
   else markUntil=0;
  }
  if(chosen.mark){
   markPct=chosen.mark.pct||0;
   markUntil=t+(chosen.mark.durationMs||10000)*(mech.markDurationMult||1);
  }
  firstAttack=false;
  let lsPct=player.lifesteal||0;
  if(chosen.lifestealBase)lsPct+=chosen.lifestealBase+(lv-1)*(chosen.lifestealPerLvl||0);
  if(lsPct>0)totalHeal+=dmg*lsPct*(player.healingEff||1);
 }
 if(chosen.cd>0){
  const red=getSkillSchool(chosen)==='magic'?(player.magCdRed||0):(player.physCdRed||0);
  let cdMs=chosen.cd*1000*(1-Math.max(0,Math.min(0.9,red)));
  if(chosen.id==='hh_ambush'&&(mech.ambushCdRedSec||0)>0)cdMs=Math.max(1000,cdMs-mech.ambushCdRedSec*1000);
  cds[chosen.id]=cdMs;
 }
 Object.keys(cds).forEach(id=>{cds[id]=Math.max(0,cds[id]-iv)});
 t+=iv;
}
return {dps:t>0?total/(t/1000):0,lifesteal:t>0?totalHeal/(t/1000):0};
}
function offlineFarmEnemyAttackIntervalMs(enemy){
const raw=enemy?getAttackIntervalMs(null,enemy):0;
const iv=raw||(enemy&&enemy.attackIntervalMs)||2000;
return Math.max(TICK_MS,Math.ceil(Math.max(400,iv)/TICK_MS)*TICK_MS);
}
function offlineFarmEnemyHitDamage(enemy,player){
/* ожидаемый физический удар врага с учётом крита/резиста/уклонения — как resolveStrike, но без случайности */
return offlineFarmExpectedHit(enemy.pAtk||0,player.pDef||0,enemy.pPen||0,
 ((enemy.critRate||0)/10-(player.critResist||0)),enemy.critPower,1,1,player.dmgTakenReduction||0,
 {pveDmgTakenReduction:player.pveDmgTakenReduction||0,critDmgTakenReduction:player.critDmgTakenReduction||0,evasion:player.evasion||0});
}
function offlineFarmEnemyDps(enemy,player){
const dmg=offlineFarmEnemyHitDamage(enemy,player);
const iv=offlineFarmEnemyAttackIntervalMs(enemy);
return dmg/(iv/1000);
}
function offlineFarmEnemyHitsBeforeKill(killMs,intervalMs){
const k=Math.max(0,Number(killMs)||0),iv=Math.max(1,Number(intervalMs)||1);
/* В бою действие игрока выполняется раньше врага на том же тике: удар на границе killMs не проходит. */
if(k<=iv)return 0;
return Math.floor((k-1)/iv);
}
function simulateOfflineFarm(zoneId,templateId,rawElapsedMs){
const zone=isHuntZone(zoneId)?getHuntZone(zoneId):null;
const template=zone&&Array.isArray(zone.enemies)?zone.enemies.find(e=>e&&e.id===templateId&&!e.isBoss):null;
if(!zone||!template)return null;
const elapsed=Math.max(0,Number(rawElapsedMs)||0);
const farmLimitMs=OFFLINE_FARM_CAP_MS;
const farmMs=Math.min(elapsed,farmLimitMs);
const report={
 zoneId:zoneId,templateId:templateId,
 rawElapsedMs:elapsed,farmMs:farmMs,runMs:0,capMs:OFFLINE_FARM_CAP_MS,capped:elapsed>OFFLINE_FARM_CAP_MS,
 kills:0,elites:0,credits:0,xp:0,potionsUsed:0,
 levelBefore:state.level||1,levelAfter:state.level||1,levelUps:0,
 drops:{materials:{},items:{},scrolls:{}},questsReady:[],stoppedReason:null
};
const readyBefore={};
Object.keys(QUESTS).forEach(qid=>{
 const st=state.quests&&state.quests[qid];
 if(st)readyBefore[qid]=st.status==='active'&&st.ready===true;
});
const enemyReg=buildCombatantFromTemplate(template,0,{elite:false});
const enemyElite=buildCombatantFromTemplate(template,0,{elite:true});
const regularDrops=buildHuntEnemyDrops(template,zoneId,false);
const regularScrollDrops=buildHuntScrollDrops(template,false);
const eliteScrollDrops=buildHuntScrollDrops(template,true);
let cache=null;
const refreshCache=()=>{
 const d=calcDerivedStats(state.baseStats,state.equipped);
 const player=buildPlayerCombatant();
 const cls=getClassDef();
 const regOff=offlineFarmRotationDps(player,d,cls,enemyReg);
 const eliteOff=offlineFarmRotationDps(player,d,cls,enemyElite);
 cache={
  d:d,player:player,dropMult:d.dropChanceMult||1,
  regOff:regOff,eliteOff:eliteOff,
  regEnemyHit:offlineFarmEnemyHitDamage(enemyReg,player),
  eliteEnemyHit:offlineFarmEnemyHitDamage(enemyElite,player),
  regEnemyIv:offlineFarmEnemyAttackIntervalMs(enemyReg),
  eliteEnemyIv:offlineFarmEnemyAttackIntervalMs(enemyElite)
 };
};
refreshCache();
let maxHp=Math.max(1,cache.player.maxHp||1);
let hp=Math.max(1,Math.min(maxHp,Math.round(state.currentHp||maxHp)));
let remaining=farmMs;
const safeKills=200000;
const findPotion=()=>{
 if(!Array.isArray(state.inventory))return -1;
 for(let i=0;i<state.inventory.length;i++){
  const it=state.inventory[i];
  if(it&&it.slot==='consumable'&&(it.heal||0)>0)return i;
 }
 return -1;
};
while(remaining>=TICK_MS&&report.kills<safeKills&&!report.stoppedReason){
 const levelDiff=(state.level||1)-(template.level||1);
 let xpMult=1,dropPenalty=1;
 if(levelDiff>=FARM_PENALTY_MIN_DIFF){
  if(levelDiff>=FARM_ZERO_DIFF){xpMult=0;dropPenalty=0}
  else{xpMult=0.5;dropPenalty=0.5}
 }
 const pElite=levelDiff<FARM_ZERO_DIFF?ELITE_CHANCE:0;
 const isElite=pElite>0&&Math.random()<pElite;
 const enemy=isElite?enemyElite:enemyReg;
 const off=isElite?cache.eliteOff:cache.regOff;
 const enemyHit=isElite?cache.eliteEnemyHit:cache.regEnemyHit;
 const enemyIv=isElite?cache.eliteEnemyIv:cache.regEnemyIv;
 const dps=Math.max(0.001,off.dps||0.001);
 const killMs=Math.max(TICK_MS,Math.ceil((enemy.hp/dps*1000)/TICK_MS)*TICK_MS);
 const cycleMs=killMs+FOREST_RESPAWN_DELAY_MS;
 if(remaining<cycleMs)break;
 const regen=Math.max(0,cache.d.hpRegen||0);
 const healRate=Math.max(0,off.lifesteal||0)+regen;
 const autoEnabled=!!(state.autoPotion&&state.autoPotion.enabled);
 const thresholdPct=Math.max(5,Math.min(95,state.autoPotion&&state.autoPotion.threshold||35));
 const maxPotions=Math.max(1,Math.ceil(killMs/TICK_MS));
 let usedThisKill=0;
 /* Входящий урон врага — только дискретными ударами в его интервалы, а не непрерывным DPS:
    если игрок убивает врага раньше первого удара, урона нет вовсе. */
 const useAutoPotions=()=>{
  if(!autoEnabled||hp<=0)return;
  while(usedThisKill<maxPotions&&hp>0&&(hp*100/maxHp)<=thresholdPct){
   const pi=findPotion();
   if(pi<0)break;
   const item=state.inventory[pi];
   const heal=Math.max(1,Math.round((item.heal||20)*(cache.player.healingEff||1)));
   state.inventory.splice(pi,1);
   hp=Math.min(maxHp,hp+heal);
   report.potionsUsed++;usedThisKill++;
  }
 };
 let fightT=0;
 const healUntil=t=>{
  const target=Math.max(0,Math.min(killMs,t));
  const dt=Math.max(0,target-fightT);
  if(dt>0&&healRate>0)hp=Math.min(maxHp,hp+healRate*dt/1000);
  fightT=Math.max(fightT,target);
 };
 useAutoPotions();
 const hits=offlineFarmEnemyHitsBeforeKill(killMs,enemyIv);
 for(let hi=0;hi<hits;hi++){
  const hitAt=Math.min(killMs,enemyIv*(hi+1));
  healUntil(hitAt);
  hp-=enemyHit;
  if(hp<=0){
   report.stoppedReason='death';
   report.runMs+=Math.min(remaining,hitAt);
   hp=1;
   break;
  }
  useAutoPotions();
 }
 if(report.stoppedReason)break;
 healUntil(killMs);
 remaining-=cycleMs;
 report.runMs+=cycleMs;
 report.kills++;
 if(isElite)report.elites++;
 report.credits+=enemy.rewardCredits||0;
 const xpReward=Math.max(0,Math.round((enemy.xp||0)*xpMult));
 if(xpReward>0){
  report.xp+=xpReward;
  const lvBefore=state.level;
  addXp(xpReward);
  if(state.level!==lvBefore){
   refreshCache();
   maxHp=Math.max(1,cache.player.maxHp||1);
   hp=maxHp;
  }
 }
 const drops=isElite?buildHuntEnemyDrops(template,zoneId,true):regularDrops;
 const allDrops=(drops||[]).concat((isElite?eliteScrollDrops:regularScrollDrops)||[]);
 if(allDrops.length){
  for(let i=0;i<allDrops.length;i++){
   const drop=allDrops[i];
   if(!drop)continue;
   const chance=drop.guaranteed?1:Math.min(1,(drop.chance||0)*cache.dropMult*dropPenalty);
   if(drop.guaranteed||(dropPenalty>0&&cache.dropMult>0&&Math.random()<chance)){
    if(drop.itemId){
     const item=drop.item||((typeof NG_CATALOG!=='undefined'&&NG_CATALOG[drop.itemId])||null);
     if(item){
      const key=drop.itemId;
      report.drops.items[key]=(report.drops.items[key]||0)+1;
     }
    }else if(drop.matId&&Object.prototype.hasOwnProperty.call(MATERIALS,drop.matId)){
     const minQty=Math.max(1,Number(drop.min)||1);
     const maxQty=Math.max(minQty,Number(drop.max)||minQty);
     const qty=randInt(minQty,maxQty);
     report.drops.materials[drop.matId]=(report.drops.materials[drop.matId]||0)+qty;
    }else if(drop.scrollId&&typeof isStackDefId==='function'&&isStackDefId(drop.scrollId)){
     const minQty=Math.max(1,Number(drop.min)||1);
     const maxQty=Math.max(minQty,Number(drop.max)||minQty);
     const qty=randInt(minQty,maxQty);
     report.drops.scrolls[drop.scrollId]=(report.drops.scrolls[drop.scrollId]||0)+qty;
    }
   }
  }
 }
}
/* Начисляем накопленное */
if(report.credits>0)state.credits=(state.credits||0)+report.credits;
const matKeys=Object.keys(report.drops.materials);
for(let i=0;i<matKeys.length;i++){
 const k=matKeys[i];
 state.materials[k]=(state.materials[k]||0)+report.drops.materials[k];
}
const itemKeys=Object.keys(report.drops.items);
for(let i=0;i<itemKeys.length;i++){
 const id=itemKeys[i],count=report.drops.items[id];
 const src=(typeof NG_CATALOG!=='undefined'&&NG_CATALOG[id])||null;
 if(!src)continue;
 for(let c=0;c<count;c++)state.inventory.push(normalizeItem(JSON.parse(JSON.stringify(src))));
}
const scrollKeys=Object.keys(report.drops.scrolls||{});
for(let i=0;i<scrollKeys.length;i++){
 const sid=scrollKeys[i];
 if(typeof addStackToInventory==='function')addStackToInventory(sid,report.drops.scrolls[sid]||0);
}
state.wins=(state.wins||0)+report.kills;
state.fights=(state.fights||0)+report.kills+(report.stoppedReason==='death'?1:0);
state.currentHp=Math.max(1,Math.min(maxHp,Math.round(hp)));
/* Квесты: убийства в офлайне закрывают цели kill/kill_any и составные цели */
if(report.kills>0&&typeof markQuestGoalKill==='function'){
 Object.keys(QUESTS).forEach(qid=>{
  const q=QUESTS[qid],st=state.quests&&state.quests[qid];
  if(!q||!st)return;
  markQuestGoalKill(qid,template.id,zoneId,report.kills);
 });
}
if(typeof refreshQuestGoalStates==='function')refreshQuestGoalStates();
Object.keys(QUESTS).forEach(qid=>{
 const q=QUESTS[qid],st=state.quests&&state.quests[qid];
 if(q&&st&&st.status==='active'&&st.ready===true&&!readyBefore[qid])report.questsReady.push(qid);
});
report.levelAfter=state.level||1;
report.levelUps=Math.max(0,report.levelAfter-report.levelBefore);
return report;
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
function getBossMechanicEnemy(){
if(!combat||!combat.bossMechanic)return null;
return combat.enemies.find(e=>e.id===combat.bossMechanic.enemyId)||null;
}
function bossMechText(def,key,fallbackRu,fallbackEn){
if(def&&def[key+'Ru'])return L(def[key+'Ru'],def[key+'En']||def[key+'Ru']);
return L(fallbackRu,fallbackEn);
}
function spawnBossMinion(def,enemy){
if(!combat||!def||!def.minion)return null;
const maxAdds=Math.max(0,def.maxAdds||1);
const aliveAdds=combat.enemies.filter(e=>e.templateId===def.minion.id&&e.hp>0).length;
if(aliveAdds>=maxAdds)return null;
const add=buildCombatantFromTemplate(def.minion,combat.enemies.length);
add.nextActionAt=combat.currentTime+(add.attackIntervalMs||2000);
combat.enemies.push(add);
if(typeof renderCombatUI==='function')renderCombatUI();
addCombatLog('<span class="log-boss">'+(def.icon||'💀')+' '+formatUnitName(add)+' '+bossMechText(def,'summon','восстаёт из круга! ','rises from the circle! ')+'</span>');
updateCombatBars();
return add;
}
function applyBossMiss(enemy,def,opts){
opts=opts||{};
const player=combat&&combat.allies?combat.allies.find(a=>a.isPlayer):null;
if(!player||player.hp<=0||!enemy||enemy.hp<=0)return;
const res=resolveStrike(enemy,player,combat.playerBlocking,{mult:def.damageMult||2.4});
const missTxt=opts.timeout&&def.mode==='rune'?L('время вышло! ','too slow! '):bossMechText(def,'miss','промах! ','missed! ');
addCombatLog('<span class="log-crit">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+missTxt+'</span>'+res.msg);
if(res.dmg>0){
animateHit(player.id,res.isCrit,res.hpPct);
spawnDamageNumber(player.id,res.dmg,res.isCrit,false,false);
if(res.isCrit)playSound('crit_accent');
}else{
spawnDamageNumber(player.id,0,false,true,false);
}
const now=combat.currentTime;
if(def.missEffect==='heal'){
const heal=Math.max(1,Math.round(enemy.maxHp*(def.healPct||0)));
enemy.hp=Math.min(enemy.maxHp,enemy.hp+heal);
let extra='';
if(def.ragePct){enemy.pAtk=Math.round(enemy.pAtk*(1+def.ragePct)*100)/100;extra=' '+L('Ярость: атака +','Rage: attack +')+Math.round(def.ragePct*100)+'%';}
addCombatLog('<span class="log-boss">'+bossMechText(def,'heal','Тотем упущен: ','Totem lost: ')+formatUnitName(enemy)+' +'+heal+' HP'+extra+'</span>');
updateCombatBars();
}else if(def.missEffect==='poison'){
const pdmg=Math.max(1,Math.round((enemy.mAtk||enemy.pAtk||1)*(def.poisonPct||0.4)));
const dur=def.poisonMs||6000;
if(!Array.isArray(player.dots))player.dots=[];
const ex=player.dots.find(d=>d.kind==='poison'&&d.sourceId===enemy.id);
if(ex){ex.dmg=Math.max(ex.dmg,pdmg);ex.expiresAt=now+dur;ex.nextTickAt=Math.min(ex.nextTickAt,now+1000)}
else player.dots.push({kind:'poison',dmg:pdmg,intervalMs:1000,nextTickAt:now+1000,expiresAt:now+dur,school:'magic',sourceId:enemy.id,sourceName:enemy.name});
addCombatLog('<span class="log-dot">'+bossMechText(def,'poison','яд отравляет! ','poison courses through you! ')+'−'+pdmg+L('/с','/s')+'</span>');
}else if(def.missEffect==='summon'){
spawnBossMinion(def,enemy);
}
if(def.summonOnMiss)spawnBossMinion(def,enemy);
}
function tickBossMechanic(){
if(!combat||combat.finished||!combat.bossMechanic)return;
const bm=combat.bossMechanic;
const enemy=getBossMechanicEnemy();
if(!enemy||enemy.hp<=0){
if(bm.wave){bm.wave=null;renderBossMechanicUI()}
return;
}
const def=bm.def||{};
const now=combat.currentTime;
if(def.armorReduction&&bm.armorBreakUntil&&now>=bm.armorBreakUntil){
bm.armorBreakUntil=0;
enemy.dmgTakenReduction=Math.max(enemy.dmgTakenReduction||0,def.armorReduction);
addCombatLog('<span class="log-boss">'+(def.icon||'🪨')+' '+tr(def.name||'')+L(': броня восстановлена! ',' — armor restored! ')+'</span>');
}
if(def.phase2Pct&&bm.phase<2&&enemy.maxHp>0&&enemy.hp/enemy.maxHp<=def.phase2Pct){
bm.phase=2;
bm.intervalMs=Math.max(2000,Math.round((bm.intervalMs||def.intervalMs||9000)*(def.phase2IntervalMult||1)));
addCombatLog('<span class="log-boss">'+(def.icon||'🕯')+' '+tr(def.name||'')+L(': ',' — ')+bossMechText(def,'phase','босс входит во вторую фазу! ','the boss enters phase two! ')+'</span>');
}
if(!bm.wave&&now>=bm.nextAt){
const minC=Math.max(1,def.circlesMin||2);
const maxC=Math.max(minC,def.circlesMax||3);
const extra=bm.phase>=2?(def.phase2ExtraCircles||0):0;
const count=Math.max(minC,Math.min(maxC+extra,randInt(minC,maxC)+extra));
const runeMode=def.mode==='rune';
const runePool=runeMode&&Array.isArray(def.runes)?def.runes.slice():[];
const circles=[];
for(let i=0;i<count;i++){
const tMin=Math.max(500,def.timerMsMin||3000);
const tMax=Math.max(tMin,def.timerMsMax||4000);
const dur=randInt(tMin,tMax);
const circle={id:i,expiresAt:now+dur,durationMs:dur,resolved:null};
if(runeMode){
let rune='🔮';
if(runePool.length){const ri=randInt(0,runePool.length-1);rune=runePool.splice(ri,1)[0]}
circle.rune=rune;
}
circles.push(circle);
}
const targetRune=runeMode&&circles.length?circles[randInt(0,circles.length-1)].rune:null;
bm.wave={startedAt:now,circles:circles,mode:runeMode?'rune':'standard',targetRune:targetRune};
let logHtml='<span class="log-boss">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+bossMechText(def,'start','кликайте по кругам, чтобы отразить вой! ','click the circles to reflect the howl! ');
if(runeMode&&targetRune)logHtml+=bossMechText(def,'rune','Нажмите руну: ','Tap the rune: ')+targetRune+' ';
logHtml+='('+count+')</span>';
addCombatLog(logHtml);
renderBossMechanicUI();
return;
}
if(bm.wave){
bm.wave.circles.forEach(c=>{
if(c.resolved)return;
if(now>=c.expiresAt){
c.resolved='miss';
applyBossMiss(enemy,bm.def||{},{timeout:true});
}
});
if(bm.wave.circles.every(c=>c.resolved)){
bm.wave=null;
bm.nextAt=now+(bm.intervalMs||9000);
}
renderBossMechanicUI();
}
}
function clickBossCircle(circleId){
if(!combat||combat.finished||!combat.bossMechanic||!combat.bossMechanic.wave)return;
const bm=combat.bossMechanic;
const def=bm.def||{};
const c=bm.wave.circles.find(x=>x.id===Number(circleId));
if(!c||c.resolved)return;
if(combat.currentTime>=c.expiresAt)return;
const enemy=getBossMechanicEnemy();
if(bm.wave.mode==='rune'&&c.rune!==bm.wave.targetRune){
c.resolved='miss';
if(enemy&&enemy.hp>0)applyBossMiss(enemy,def,{});
if(bm.wave&&bm.wave.circles.every(x=>x.resolved)){
bm.wave=null;
bm.nextAt=combat.currentTime+(bm.intervalMs||9000);
}
updateCombatBars();
renderBossMechanicUI();
if(combat.enemies.every(e=>e.hp<=0))endCombatVictory();
return;
}
c.resolved='hit';
if(enemy&&enemy.hp>0){
if(def.armorReduction&&(!bm.armorBreakUntil||combat.currentTime>=bm.armorBreakUntil)){
bm.armorBreakUntil=combat.currentTime+(def.armorBreakMs||5000);
enemy.dmgTakenReduction=0;
addCombatLog('<span class="log-block">'+(def.icon||'🪨')+' '+tr(def.name||'')+L(': броня треснула! ',' — armor cracked! ')+'</span>');
}
const bonus=Math.max(1,Math.round(enemy.maxHp*(def.bonusPct||0.1)));
enemy.hp=Math.max(0,enemy.hp-bonus);
addCombatLog('<span class="log-block">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+bossMechText(def,'hit','круг отражает вой! ','circle reflects the howl! ')+formatUnitName(enemy)+' <strong>−'+bonus+' HP</strong></span>');
if(enemy.hp<=0)cancelUnitAttackAnimation(enemy);
animateHit(enemy.id,false,bonus/enemy.maxHp);
spawnDamageNumber(enemy.id,bonus,false,false,false);
}
if(bm.wave&&bm.wave.circles.every(x=>x.resolved)){
bm.wave=null;
bm.nextAt=combat.currentTime+(bm.intervalMs||9000);
}
updateCombatBars();
renderBossMechanicUI();
if(combat.enemies.every(e=>e.hp<=0))endCombatVictory();
}
function renderBossMechanicUI(){
const el=document.getElementById('boss-mechanic');
if(!el)return;
if(!combat||combat.finished||!combat.bossMechanic||!combat.bossMechanic.wave){
el.style.display='none';
el.innerHTML='';
return;
}
const bm=combat.bossMechanic;
const def=bm.def||{};
const runeMode=bm.wave.mode==='rune';
const mechEnemy=getBossMechanicEnemy();
el.style.display='flex';
let title=(def.icon||'🐺')+' '+tr(def.name||'Яростный вой');
if(runeMode&&bm.wave.targetRune)title+=' · '+bossMechText(def,'rune','Нажмите руну: ','Tap the rune: ')+bm.wave.targetRune;
if(def.armorReduction&&mechEnemy&&mechEnemy.dmgTakenReduction>0)title+=' • '+L('броня ','armor ')+Math.round(def.armorReduction*100)+'%';
let html='<div class="bm-title">'+title+'</div><div class="bm-circles">';
const tapTitle=bossMechText(def,'tap','Нажмите, чтобы отразить вой','Tap to reflect the howl');
bm.wave.circles.forEach(c=>{
const left=Math.max(0,c.expiresAt-combat.currentTime);
const ratio=c.durationMs>0?Math.max(0,Math.min(1,left/c.durationMs)):0;
const cls='boss-circle'+(c.resolved==='hit'?' hit':(c.resolved==='miss'?' miss':''));
const idleIcon=c.rune||def.icon||'🐺';
html+='<button type="button" class="'+cls+'" data-boss-circle="'+c.id+'" '+(c.resolved?'disabled':'onclick="clickBossCircle('+c.id+')"')+' title="'+tapTitle+'">'+
'<span class="bc-ring" style="transform:scale('+ratio.toFixed(3)+')"></span>'+
'<span class="bc-icon">'+(c.resolved==='hit'?(def.hitIcon||'🛡'):(c.resolved==='miss'?(def.missIcon||'💥'):idleIcon))+'</span>'+
'<span class="bc-time">'+(c.resolved?'':(left/1000).toFixed(1)+L('с','s'))+'</span>'+
'</button>';
});
html+='</div>';
el.innerHTML=html;
}
function renderCombatUI(){
if(!combat)return;
buildCombatSide('combat-allies',combat.allies);
buildCombatSide('combat-enemies',combat.enemies);
updateCombatBars();
updateCombatActions();
renderBossMechanicUI();
if(typeof cacheCombatGeometry==='function')cacheCombatGeometry(true);
}
function buildCombatSide(containerId,units){
const c=document.getElementById(containerId);
if(!c)return;
c.innerHTML='';
c.classList.toggle('duo',units.length>1);
units.forEach(unit=>{
const unitEl=document.createElement('div');
unitEl.className='combat-unit'+(unit.isPlayer?' is-player':'')+(unit.isElite?' elite':'')+(unit.isBoss?' boss':'');
unitEl.setAttribute('data-combat-id',unit.id);
unitEl.innerHTML=
'<div class="cu-avatar"><span class="cu-body">'+unit.avatar+'</span></div>'+(unit.weaponIcon?'<span class="cu-weapon"><span class="cu-weapon-glyph">'+unit.weaponIcon+'</span></span>':'')+
'<div class="cu-info">'+
'<div class="cu-name-row"><span class="cu-name">'+(unit.isElite?'<span class="cu-elite-star">⭐</span> ':'')+formatUnitName(unit)+'</span><span class="cu-lvl">Lvl '+unit.level+'</span></div>'+
'<div class="cu-hp"><div class="cu-hp-fill" data-hp-fill style="width:100%"></div><div class="cu-hp-text" data-hp-text></div></div>'+
'</div>';
c.appendChild(unitEl);
unit._el=unitEl;
unit._fillEl=unitEl.querySelector('[data-hp-fill]');
unit._hpTextEl=unitEl.querySelector('[data-hp-text]');
unit._uiDead=false;unit._uiHpPct=100;unit._uiHpText='';
});
}
function updateCombatBars(){
if(!combat)return;
combat.allies.concat(combat.enemies).forEach(unit=>{
if(unit._el&&!unit._el.isConnected)unit._el=null;
const el=unit._el||document.querySelector('[data-combat-id="'+unit.id+'"]');
if(!el)return;
unit._el=el;
const dead=unit.hp<=0;
if(unit._uiDead!==dead){
 unit._uiDead=dead;
 if(dead)cancelUnitAttackAnimation(unit);
 if(el.classList.contains('dead')!==dead)el.classList.toggle('dead',dead);
}
const hpPct=Math.max(0,Math.min(100,(unit.hp/unit.maxHp)*100));
const fill=unit._fillEl||(unit._fillEl=el.querySelector('[data-hp-fill]'));
if(fill){
 /* Полоса HP двигается только transform'ом (GPU), без layout-перехода width */
 const sx='scaleX('+(hpPct/100).toFixed(4)+')';
 if(fill._lastSx!==sx){fill._lastSx=sx;fill.style.transform=sx}
}
const text=unit.hp+' / '+unit.maxHp;
const textEl=unit._hpTextEl||(unit._hpTextEl=el.querySelector('[data-hp-text]'));
if(textEl&&textEl.textContent!==text)textEl.textContent=text;
});
}
function renderFarmStrip(){
const el=document.getElementById('farm-strip');
if(!el)return;
if(!combat||!isHuntZone(combat.source)||combat.isBoss||!farmSession){
el.style.display='none';
return;
}
const enemy=combat.enemies[0];
el.style.display='flex';
const penBadge=combat.penaltyKind==='zero'?'<span class="fs-penalty">'+L('штраф: без опыта/лута','penalty: no XP/loot')+'</span>':(combat.penaltyKind==='half'?'<span class="fs-penalty">'+L('штраф ×0.5','penalty ×0.5')+'</span>':'');
el.innerHTML=
'<span class="fs-name">🏹 '+(enemy.isElite?'⭐ ':'')+formatUnitName(enemy)+' <span style="color:var(--muted);font-weight:normal">Lvl '+enemy.level+'</span></span>'+
'<span>'+L('Серия: ','Streak: ')+'<strong>'+farmSession.kills+'</strong></span>'+
'<span>'+COIN_ICON+' <strong>+'+farmSession.credits+'</strong></span>'+
'<span>✨ <strong>+'+farmSession.xp+'</strong></span>'+
penBadge+
'<span class="fs-hint">'+L('непрерывная охота','continuous hunt')+'</span>';
}

/* При повороте экрана/фуллскрине пересчитываем кэш геометрии в следующем кадре (без layout в бою). */
if(typeof window!=='undefined'&&window.addEventListener&&!window._combatGeoResizeHooked){
window._combatGeoResizeHooked=true;
let geoResizeRafId=null;
const refreshCombatGeometry=()=>{
 geoResizeRafId=null;
 if(typeof combat==='undefined'||!combat||combat.finished)return;
 if(typeof cacheCombatGeometry==='function')cacheCombatGeometry(true);
};
const onCombatResize=()=>{
 if(typeof combat==='undefined'||!combat||combat.finished)return;
 if(geoResizeRafId!=null)return;
 if(typeof requestAnimationFrame==='function')geoResizeRafId=requestAnimationFrame(refreshCombatGeometry);
 else refreshCombatGeometry();
};
window.addEventListener('resize',onCombatResize);
window.addEventListener('orientationchange',onCombatResize);
}
