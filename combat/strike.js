/* combat/strike.js — базовая атака, удар/уклонение/крит, дроп и текст наград. */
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
const poisonedBefore=isTargetPoisoned(defender,now);
const trappedBefore=isTargetTrapped(defender,now);
const debuffedBefore=trappedBefore||(Array.isArray(defender.debuffs)&&defender.debuffs.some(d=>d&&d.expiresAt>now));
const targetRatio=defender.maxHp>0?defender.hp/defender.maxHp:1;
/* Упрощённый бой: промахов нет (кроме уклонения игрока), все удары попадают в цель */
let raw=atk*mult*power;
if(attIsPlayer&&!defIsPlayer){
 raw*=(1+Math.max(0,attacker.pveDmgPct||0));
 if(markActive)raw*=1+Math.max(0,defender.mark.pct||0);
 if(isFirstStrike&&(mech.firstStrikeDmgPct||0)>0)raw*=1+mech.firstStrikeDmgPct;
 if((mech.lowHpDmgUnder50||0)>0&&targetRatio<0.5)raw*=1+mech.lowHpDmgUnder50;
 if((mech.lowHpDmgUnder25||0)>0&&targetRatio<0.25)raw*=1+mech.lowHpDmgUnder25;
 if(poisonedBefore&&(mech.poisonedDmgPct||0)>0)raw*=1+mech.poisonedDmgPct;
 if(debuffedBefore&&(mech.debuffedDmgPct||0)>0)raw*=1+mech.debuffedDmgPct;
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
 if(opts.alwaysCritVsPoisoned&&poisonedBefore)forceCrit=true;
 if(opts.alwaysCritVsTrapped&&trappedBefore)forceCrit=true;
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
let trapKilled=false;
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
  if(poisonedBefore||trappedBefore){
   if((mech.critVsPoisonedTrappedGauge||0)>0)addPlayerGauge(mech.critVsPoisonedTrappedGauge);
  }
  if((mech.critAppliesBleedPct||0)>0&&defender.hp>0)applyTalentBleed(attacker,defender,mech.critAppliesBleedPct,mech.critAppliesBleedMs||4000);
 }
 /* Повторное попадание по цели в капкане взрывает его (крит добавляет урон таланта «Взрывной капкан») */
 if(trappedBefore&&defender.hp>0){
  const det=detonateTrap(attacker,defender,{crit:isCrit});
  if(det&&det.killed)trapKilled=true;
 }
 if(isFirstStrike&&(mech.firstStrikeBleedPct||0)>0&&defender.hp>0){
  applyTalentBleed(attacker,defender,mech.firstStrikeBleedPct,mech.firstStrikeBleedMs||4000);
 }
 if(isFirstStrike&&(mech.firstStrikePoisonPct||0)>0&&defender.hp>0){
  applyTalentPoison(attacker,defender,mech.firstStrikePoisonPct,mech.firstStrikePoisonMs||4000);
 }
 if(defender.hp>0)finisherNote=applyFinisherIfNeeded(attacker,defender);
 if(defender.hp<=0&&!trapKilled)handlePlayerKill(attacker,defender);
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
const validItem=drop.item?true:!!(drop.itemId&&((typeof NG_CATALOG!=='undefined'&&NG_CATALOG[drop.itemId])||(typeof MYSTIC_CATALOG!=='undefined'&&MYSTIC_CATALOG[drop.itemId])));
const validMat=!!drop.matId&&Object.prototype.hasOwnProperty.call(MATERIALS,drop.matId);
const validStack=!!drop.scrollId&&typeof isStackDefId==='function'&&isStackDefId(drop.scrollId);
if(!validItem&&!validMat&&!validStack)return;
if(drop.guaranteed||Math.random()<Math.min(1,drop.chance*dropMult*penalty)){
if(validItem){
const src=drop.item||(typeof NG_CATALOG!=='undefined'&&NG_CATALOG[drop.itemId])||(typeof MYSTIC_CATALOG!=='undefined'&&MYSTIC_CATALOG[drop.itemId]);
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
