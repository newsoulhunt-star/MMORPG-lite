/* combat/core.js — бойцы, урон, лечение, метки, DoT/дебаффы и эффекты. */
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
const attackRange=typeof getMobAttackRange==='function'?getMobAttackRange(template):54;
const aggroRange=typeof BATTLE_MAP_AGGRO_RANGE==='number'?BATTLE_MAP_AGGRO_RANGE:48;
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
attackRange:attackRange,
aggroRange:aggroRange,
weaponSound:template.weaponSound||'blunt_hit',
weaponIcon:template.weaponIcon||(template.id==='ally_merc'?'⚔':''),
nextActionAt:0,
_attackWindup:false,_attackWindupStart:0,_attackWindupMinAt:0,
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
const attackRange=typeof getWeaponAttackRange==='function'?getWeaponAttackRange(state.equipped&&state.equipped.weapon1):54;
const aggroRange=typeof BATTLE_MAP_AGGRO_RANGE==='number'?BATTLE_MAP_AGGRO_RANGE:48;
return {
id:'player',isPlayer:true,name:state.nick||'Странник',
classLabel:cls?cls.title:'Странник',
level:getPlayerLevel(),avatar:PLAYER_AVATAR,weaponIcon,
hp:Math.min(state.currentHp,d.maxHp),maxHp:d.maxHp,
pAtk:d.pAtk,mAtk:d.mAtk,pDef:d.pDef,mDef:d.mDef,
critRate:d.critRate,critPower:d.critPower,critResist:d.critResist||0,
pPen:d.pPen,mPen:d.mPen,physSkillPower:d.physSkillPower,magSkillPower:d.magSkillPower,
atkSpd:d.atkSpd,castSpd:d.castSpd,attackRange:attackRange,aggroRange:aggroRange,physCdRed:d.physCdRed,magCdRed:d.magCdRed,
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
function isTargetPoisoned(unit,now){
if(!unit||!Array.isArray(unit.dots))return false;
const t=now!=null?now:((typeof combat!=='undefined'&&combat)?combat.currentTime:0);
return unit.dots.some(d=>d.kind==='poison'&&d.expiresAt>t);
}
function isTargetTrapped(unit,now){
if(!unit||!unit.trap)return false;
const t=now!=null?now:((typeof combat!=='undefined'&&combat)?combat.currentTime:0);
return unit.trap.expiresAt>t;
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
if(attacker.isPlayer&&dot.kind==='poison')raw*=(mech.poisonPowerMult||1);
const dmg=Math.max(1,Math.round(raw));
if(dmg<=0)return 0;
const interval=dot.intervalMs||1000;
let dur=dot.durationMs||6000;
if(attacker.isPlayer&&dot.kind==='bleed')dur=Math.round(dur*(mech.bleedDurationMult||1));
if(attacker.isPlayer&&dot.kind==='poison')dur=Math.round(dur*(mech.poisonDurationMult||1));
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
 if(attacker.isPlayer&&dot.kind==='poison'&&(mech.poisonStackPct||0)>0){
  const maxStP=Math.max(1,mech.poisonMaxStacks||1);
  ex.stacks=Math.min(maxStP,(ex.stacks||1)+1);
  ex.baseDmg=Math.max(ex.baseDmg||ex.dmg||dmg,dmg);
  mergedDmg=Math.round(ex.baseDmg*(1+(ex.stacks-1)*(mech.poisonStackPct||0)));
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
function applyTrap(attacker,target,sk,lv){
if(!attacker||!target||target.hp<=0||typeof combat==='undefined'||!combat)return null;
const mech=(attacker&&attacker.mechanics)||{};
const now=combat.currentTime;
const dur=Math.max(1000,Math.round((sk.trapDurationMs||8000)*(mech.trapDurationMult||1)));
const shred=Math.max(0,Math.min(0.9,(sk.trapDefShred!=null?sk.trapDefShred:0.2)+(mech.trapDefShredBonusPct||0)));
const slow=Math.max(0,Math.min(0.7,(sk.trapSlowPct!=null?sk.trapSlowPct:0.25)+(mech.trapSlowBonusPct||0)));
const explode=Math.max(0,(sk.trapExplodePct!=null?sk.trapExplodePct:1.0)+(mech.trapExplodeBonusPct||0));
const expiresAt=now+dur;
/* Замедление атаки действует сразу: продлеваем текущий интервал до следующего удара */
const prevTrap=target.trap;
if(slow>0&&typeof target.nextActionAt==='number'&&target.nextActionAt>now){
 const prevSlow=(prevTrap&&prevTrap.expiresAt>now)?(prevTrap.slowPct||0):0;
 const factor=(1+slow)/(1+prevSlow);
 target.nextActionAt=now+Math.round((target.nextActionAt-now)*factor);
 if(target._attackWindup&&typeof target._attackWindupMinAt==='number'){
  target._attackWindupMinAt=Math.max(target._attackWindupMinAt,target.nextActionAt);
 }
}
if(!Array.isArray(target.debuffs))target.debuffs=[];
target.debuffs=target.debuffs.filter(d=>!d.isTrapDebuff);
if(shred>0)target.debuffs.push({stat:'pDef',pct:shred,expiresAt,sourceId:attacker.id,isTrapDebuff:true});
target.trap={expiresAt,sourceId:attacker.id,sourceName:attacker.name,pDefPct:shred,slowPct:slow,explodePct:explode};
return target.trap;
}
function detonateTrap(attacker,target,opts){
opts=opts||{};
if(!attacker||!attacker.isPlayer||!target||target.hp<=0||typeof combat==='undefined'||!combat)return null;
const trap=target.trap;
const now=combat.currentTime;
if(!trap||trap.expiresAt<=now)return null;
const mech=attacker.mechanics||{};
let pct=trap.explodePct||0;
if(opts.crit)pct+=(mech.trapCritExplodePct||0);
delete target.trap;
if(Array.isArray(target.debuffs))target.debuffs=target.debuffs.filter(d=>!d.isTrapDebuff);
if(!(pct>0))return {dmg:0,pct:0};
const dmg=Math.max(1,Math.round((attacker.pAtk||0)*pct));
const abs=absorbShield(target,dmg);
const dealt=abs.dmg;
if(dealt>0)target.hp=Math.max(0,target.hp-dealt);
if(target.hp<=0&&typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(target);
addCombatLog('<span class="log-crit">🪤 '+L('Взрыв капкана: ','Trap blast: ')+tr(target.name)+' -'+dealt+' HP</span>'+(abs.absorbed?' <span class="log-block">🛡 −'+abs.absorbed+'</span>':''));
if(typeof spawnDamageNumber==='function')spawnDamageNumber(target.id,dealt,false,false,false);
if(dealt>0&&typeof animateHit==='function')animateHit(target.id,false,(target.maxHp>0?dealt/target.maxHp:0));
const killed=target.hp<=0;
if(killed)handlePlayerKill(attacker,target);
return {dmg:dealt,pct,killed};
}
function triggerPoisonTicks(attacker,target,opts){
opts=opts||{};
if(!target||target.hp<=0||typeof combat==='undefined'||!combat||!Array.isArray(target.dots))return {dmg:0,ticks:0};
const now=combat.currentTime;
const poisons=target.dots.filter(d=>d.kind==='poison'&&d.expiresAt>now&&(!attacker||!d.sourceId||d.sourceId===attacker.id));
if(!poisons.length)return {dmg:0,ticks:0};
let total=0,ticks=0;
poisons.forEach(d=>{
 if(target.hp<=0)return;
 const src=attacker;
 const smech=(src&&src.mechanics)||{};
 let dmg=Math.max(1,Math.round(d.dmg||1));
 let isCrit=false;
 if(src&&src.isPlayer&&smech.poisonCanCrit){
  const cch=Math.max(0,Math.min(100,(src.critRate||0)/10-(target.critResist||0)));
  if(Math.random()*100<cch){
   isCrit=true;
   dmg=Math.max(1,Math.round(dmg*((src.critPower||BASE_PARAMS.critPower)/100)));
  }
 }
 const abs=absorbShield(target,dmg);
 const dealt=abs.dmg;
 if(dealt>0)target.hp=Math.max(0,target.hp-dealt);
 if(src&&src.isPlayer&&!target.isPlayer&&(dealt>0||abs.absorbed>0)&&typeof battleMapMarkAttacked==='function')battleMapMarkAttacked(target.id);
 if(isCrit&&typeof playSound==='function')playSound('crit_accent');
 addCombatLog('<span class="log-dot">'+(isCrit?L('💥 КРИТ! ','💥 CRIT! '):'')+getDotKindLabel(d.kind)+': '+tr(target.name)+' -'+dealt+' HP'+(abs.absorbed?' 🛡 −'+abs.absorbed:'')+'</span>');
 if(typeof spawnDamageNumber==='function')spawnDamageNumber(target.id,dealt,isCrit,false,false);
 if(src&&src.isPlayer){
  if((smech.poisonTickHealPct||0)>0&&src.hp>0){
   const heal=Math.max(1,Math.round(src.maxHp*smech.poisonTickHealPct*(src.healingEff||1)));
   applyHealing(src,heal);
   if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
  }
  if((smech.poisonTickGauge||0)>0)addPlayerGauge(smech.poisonTickGauge);
 }
 if(opts.extendMs>0){
  d.expiresAt+=opts.extendMs;
  if(opts.maxDurationMs>0)d.expiresAt=Math.min(d.expiresAt,now+opts.maxDurationMs);
 }
 total+=dealt;ticks++;
 if(target.hp<=0&&src&&src.isPlayer&&!target.isPlayer)handlePlayerKill(src,target);
 else if(target.hp>0&&src&&src.isPlayer&&!target.isPlayer){
  const fin=applyFinisherIfNeeded(src,target);
  if(fin)addCombatLog('<span class="log-dot">'+getDotKindLabel(d.kind)+'</span>'+fin);
 }
});
return {dmg:total,ticks:ticks};
}
function applySkillOnHit(attacker,target,sk,lv,school){
if(!target||target.hp<=0)return '';
let extra='';
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const hadBleed=isTargetBleeding(target,now);
const hadPoison=isTargetPoisoned(target,now);
if(sk.dot){
 if(sk.dot.kind==='poison'&&sk.triggerPoisonTick&&hadPoison){
  const r=triggerPoisonTicks(attacker,target,{extendMs:sk.extendPoisonMs||0,maxDurationMs:sk.poisonMaxDurationMs||0});
  if(r.dmg>0)extra+=' <span class="log-dot">'+L('Яд ускорен: −','Venom surged: −')+r.dmg+' HP</span>';
  const dotDmg=applyDot(attacker,target,sk,lv,school);
  if(dotDmg>0)extra+=' <span class="log-dot">'+getDotKindLabel(sk.dot.kind)+' −'+dotDmg+L('/с','/s')+'</span>';
 }else if(sk.triggerBleedTick&&hadBleed){
  const r=triggerBleedTicks(attacker,target,{extendMs:sk.extendBleedMs||0,maxDurationMs:sk.bleedMaxDurationMs||0});
  if(r.dmg>0)extra+=' <span class="log-dot">'+L('Раны сжаты: −','Wounds squeezed: −')+r.dmg+' HP</span>';
 }else{
  const dotDmg=applyDot(attacker,target,sk,lv,school);
  if(dotDmg>0)extra+=' <span class="log-dot">'+getDotKindLabel(sk.dot.kind)+' −'+dotDmg+L('/с','/s')+'</span>';
 }
}
if((sk.trapDurationMs||sk.trapExplodePct)&&target.hp>0){
 const trap=applyTrap(attacker,target,sk,lv);
 if(trap)extra+=' <span class="log-dot">🪤 '+L('Капкан','Snare')+'</span>';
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
delete defender.trap;
const mech=attacker.mechanics||{};
const now=(typeof combat!=='undefined'&&combat)?combat.currentTime:0;
const wasMarked=!!(defender.mark&&defender.mark.expiresAt>=now);
const wasPoisoned=isTargetPoisoned(defender,now);
if((mech.killHealPct||0)>0&&attacker.hp>0){
 const heal=Math.max(1,Math.round(attacker.maxHp*mech.killHealPct*(attacker.healingEff||1)));
 applyHealing(attacker,heal);
 if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
}
if((mech.killGauge||0)>0)addPlayerGauge(mech.killGauge);
if((mech.killCdRedSec||0)>0)reduceSkillCooldowns(mech.killCdRedSec);
if(mech.killGrantsNextCrit)attacker.nextAttackCrit=true;
if(wasMarked&&(mech.deathMarkExplodePct||0)>0)triggerDeathMarkExplosion(attacker,defender);
if(wasPoisoned&&(mech.poisonBurstOnKillPct||0)>0)triggerPoisonBurst(attacker,defender);
if(typeof handleContinuousHuntKill==='function')handleContinuousHuntKill(defender);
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
function triggerPoisonBurst(attacker,defender){
if(!attacker||!attacker.isPlayer||!defender||typeof combat==='undefined'||!combat)return;
const mech=attacker.mechanics||{};
const pct=mech.poisonBurstOnKillPct||0;
if(!(pct>0))return;
const targets=combat.enemies.filter(e=>e&&e!==defender&&e.hp>0&&!e.isPlayer);
if(!targets.length)return;
const dmg=Math.max(1,Math.round((attacker.pAtk||0)*pct));
addCombatLog('<span class="log-crit">☣️ '+L('Токсичный взрыв: −','Toxic burst: −')+dmg+' HP</span>');
targets.forEach(e=>{
 if(!e||e.hp<=0)return;
 const abs=absorbShield(e,dmg);
 const dealt=abs.dmg;
 if(dealt>0)e.hp=Math.max(0,e.hp-dealt);
 if(typeof spawnDamageNumber==='function')spawnDamageNumber(e.id,dealt,false,false,false);
 if(typeof animateHit==='function')animateHit(e.id,false,(e.maxHp>0?dealt/e.maxHp:0));
 if(e.hp<=0)handlePlayerKill(attacker,e);
 else if((mech.poisonSpreadPct||0)>0&&(mech.poisonSpreadMs||0)>0){
  applyDot(attacker,e,{dot:{kind:'poison',basePct:mech.poisonSpreadPct,perLvl:0,intervalMs:1000,durationMs:mech.poisonSpreadMs}},1,'phys');
 }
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
 const src=(d.sourceId)?(combat.allies.concat((typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof continuousHuntAllMobUnits==='function')?continuousHuntAllMobUnits():combat.enemies).find(u=>u&&u.id===d.sourceId)||attacker):attacker;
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
 if(src&&src.isPlayer&&!target.isPlayer&&(dealt>0||abs.absorbed>0)&&typeof battleMapMarkAttacked==='function')battleMapMarkAttacked(target.id);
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
if((mech.finisherTrapMs||0)>0){
 applyTrap(attacker,defender,{trapDurationMs:mech.finisherTrapMs,trapDefShred:0.2,trapSlowPct:0.25,trapExplodePct:1.0},1);
 msg+=' <span class="log-dot">🪤 '+L('Капкан','Snare')+'</span>';
}
return msg;
}
function applyTalentBleed(attacker,target,pct,ms){
if(!attacker||!attacker.isPlayer||!target||target.hp<=0||typeof combat==='undefined'||!combat)return;
applyDot(attacker,target,{dot:{kind:'bleed',basePct:pct||0.25,perLvl:0,intervalMs:1000,durationMs:ms||4000}},1,'phys');
}
function applyTalentPoison(attacker,target,pct,ms){
if(!attacker||!attacker.isPlayer||!target||target.hp<=0||typeof combat==='undefined'||!combat)return;
applyDot(attacker,target,{dot:{kind:'poison',basePct:pct||0.2,perLvl:0,intervalMs:1000,durationMs:ms||4000}},1,'phys');
}
function tickCombatEffects(){
if(!combat)return;
const now=combat.currentTime;
const allies=combat.allies||[];
const enemies=(typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof continuousHuntAllMobUnits==='function')?continuousHuntAllMobUnits():combat.enemies;
let any=false;
for(let i=0;i<allies.length;i++){const u=allies[i];if(u.trap||(u.dots&&u.dots.length)||(u.debuffs&&u.debuffs.length)){any=true;break}}
if(!any)for(let i=0;i<enemies.length;i++){const u=enemies[i];if(u.trap||(u.dots&&u.dots.length)||(u.debuffs&&u.debuffs.length)){any=true;break}}
if(!any)return;
for(let i=0;i<allies.length;i++)tickUnitEffects(allies[i],now);
for(let i=0;i<enemies.length;i++)tickUnitEffects(enemies[i],now);
}
function tickUnitEffects(unit,now){
 if(unit.hp<=0){unit.dots=[];unit.debuffs=[];delete unit.trap;return}
 if(unit.mark&&unit.mark.expiresAt<=now)delete unit.mark;
 if(unit.trap&&unit.trap.expiresAt<=now)delete unit.trap;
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
   const src=(hasCombat&&d.sourceId)?combat.allies.concat((typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof continuousHuntAllMobUnits==='function')?continuousHuntAllMobUnits():combat.enemies).find(u=>u&&u.id===d.sourceId):null;
   const smech=(src&&src.mechanics)||{};
   while(d.nextTickAt<=now&&unit.hp>0){
    let dmg=Math.max(1,Math.round(d.dmg||1));
    let isCrit=false;
    const dotCritFlag=(d.kind==='bleed'&&smech.dotCanCrit)||(d.kind==='poison'&&smech.poisonCanCrit);
    if(src&&src.isPlayer&&dotCritFlag){
     const cch=Math.max(0,Math.min(100,(src.critRate||0)/10-(unit.critResist||0)));
     if(Math.random()*100<cch){
      isCrit=true;
      dmg=Math.max(1,Math.round(dmg*((src.critPower||BASE_PARAMS.critPower)/100)));
     }
    }
    const abs=absorbShield(unit,dmg);
    const dealt=abs.dmg;
    if(dealt>0)unit.hp=Math.max(0,unit.hp-dealt);
    if(src&&src.isPlayer&&!unit.isPlayer&&(dealt>0||abs.absorbed>0)&&typeof battleMapMarkAttacked==='function')battleMapMarkAttacked(unit.id);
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
    if(src&&src.isPlayer&&d.kind==='poison'){
     if((smech.poisonTickHealPct||0)>0&&src.hp>0){
      const heal=Math.max(1,Math.round(src.maxHp*smech.poisonTickHealPct*(src.healingEff||1)));
      applyHealing(src,heal);
      if(typeof spawnDamageNumber==='function')spawnDamageNumber('player',heal,false,false,true);
     }
     if((smech.poisonTickGauge||0)>0)addPlayerGauge(smech.poisonTickGauge);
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
