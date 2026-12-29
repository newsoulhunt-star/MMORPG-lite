/* combat/offline.js — офлайн-фарм: ожидаемый DPS, таймлайн и отчёт. */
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
let poisonUntil=0,poisonDmg=0,poisonStacks=1;
let trapUntil=0,trapShred=0;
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
 let chosenCritChance=0;
 if(chosen.type==='attack'||chosen.type==='heavy'||chosen.type==='lifesteal_attack'){
  const school=getSkillSchool(chosen);
  const atk=school==='magic'?player.mAtk:player.pAtk;
  let def=school==='magic'?enemy.mDef:enemy.pDef;
  const pen=school==='magic'?player.mPen:player.pPen;
  const power=(school==='magic'?player.magSkillPower:player.physSkillPower)||1;
  const markActive=t<markUntil;
  const bleedingNow=t<bleedUntil;
  const poisonedNow=t<poisonUntil;
  const trappedNow=t<trapUntil;
  const fullHpNow=firstAttack;
  let mult=(chosen.baseMult||1)+(lv-1)*(chosen.perLvl||0);
  if(chosen.executeUnderPct)mult*=1+((chosen.executeMult||1.5)-1)*0.35;
  if(chosen.bleedBonusPct&&bleedingNow)mult*=1+chosen.bleedBonusPct;
  if(chosen.trappedBonusPct&&trappedNow)mult*=1+chosen.trappedBonusPct;
  if(chosen.fullHpBonusPct&&fullHpNow)mult*=1+chosen.fullHpBonusPct;
  if(chosen.consumeMark&&markActive)mult*=1+(chosen.consumeMarkDmgPct||0);
  if(chosen.id==='hh_ambush'&&(mech.ambushDmgPct||0)>0)mult*=1+mech.ambushDmgPct;
  if(poisonedNow&&(mech.poisonedDmgPct||0)>0)mult*=1+mech.poisonedDmgPct;
  if(trappedNow&&(mech.debuffedDmgPct||0)>0)mult*=1+mech.debuffedDmgPct;
  const critBonus=(lv-1)*(chosen.critBonusPerLvl||0);
  let critChance=(player.critRate||0)/10+critBonus-(enemy.critResist||0);
  if(markActive)critChance+=mech.critVsMarked||0;
  if((mech.lowHpDmgUnder50||0)>0)mult*=1+mech.lowHpDmgUnder50*0.5;
  if((mech.lowHpDmgUnder25||0)>0)mult*=1+mech.lowHpDmgUnder25*0.2;
  if(firstAttack)mult*=1+(mech.firstStrikeDmgPct||0);
  const forceCrit=(firstAttack&&mech.firstStrikeCrit)
   ||(chosen.alwaysCrit||false)
   ||(chosen.alwaysCritVsBleeding&&bleedingNow)
   ||(chosen.alwaysCritVsMarked&&markActive)
   ||(chosen.alwaysCritVsPoisoned&&poisonedNow)
   ||(chosen.alwaysCritVsTrapped&&trappedNow);
  if(forceCrit)critChance=100;
  chosenCritChance=Math.max(0,Math.min(100,critChance));
  if(trappedNow&&trapShred>0&&school==='phys')def*=Math.max(0.1,1-trapShred);
  if(markActive&&school==='phys'&&(mech.markDefPen||0)>0)def*=Math.max(0.1,1-mech.markDefPen);
  let dmg=offlineFarmExpectedHit(atk,def,pen,critChance,player.critPower,mult,power,enemy.dmgTakenReduction||0,{pveDmgPct:player.pveDmgPct||0});
  if(markActive&&markPct>0)dmg*=1+markPct;
  if(chosen.multiHits){
   const extra=mech.multishotExtraHit?1:0;
   const secondMult=chosen.multiSecondMult!=null?chosen.multiSecondMult:0.8;
   dmg*=1+(Math.max(1,Math.floor(chosen.multiHits))-1+extra)*secondMult;
  }else{
   const dbl=school==='magic'?(player.doubleCastChance||0):(player.doubleAttackChance||0);
   dmg*=1+Math.max(0,Math.min(0.5,dbl));
  }
  total+=dmg;
  /* Взрыв капкана при повторном попадании (ловушка расходуется) */
  if(trappedNow){
   let blastPct=(chosen.trapExplodePct!=null?chosen.trapExplodePct:1.0)+(mech.trapExplodeBonusPct||0);
   total+=atk*blastPct;
   if((mech.trapCritExplodePct||0)>0){
    const cc=Math.max(0,Math.min(100,critChance))/100;
    total+=atk*mech.trapCritExplodePct*cc;
   }
   trapUntil=0;trapShred=0;
  }
  /* Ожидаемый урон кровотечений/DoT и талантов */
  if(chosen.dot){
   const dot=chosen.dot;
   let pct=((dot.basePct||0)+(lv-1)*(dot.perLvl||0))*(player.dotPower||1);
   if(dot.kind==='bleed')pct*=(mech.bleedPowerMult||1);
   if(dot.kind==='poison')pct*=(mech.poisonPowerMult||1);
   const durMult=(dot.kind==='bleed'?((mech.bleedDurationMult||1)):(dot.kind==='poison'?((mech.poisonDurationMult||1)):1));
   const durMs=(dot.durationMs||6000)*durMult;
   const ticks=Math.floor(durMs/(dot.intervalMs||1000));
   const triggerBleed=!!chosen.triggerBleedTick&&bleedingNow;
   const triggerPoison=dot.kind==='poison'&&!!chosen.triggerPoisonTick&&poisonedNow;
   if(triggerPoison){
    let instantDmg=poisonDmg||atk*pct;
    if(mech.poisonCanCrit){
     const cc=Math.max(0,Math.min(100,critChance))/100;
     instantDmg*=1+cc*Math.max(0,((player.critPower||BASE_PARAMS.critPower)/100)-1);
    }
    total+=instantDmg;
    if((mech.poisonTickHealPct||0)>0)totalHeal+=player.maxHp*mech.poisonTickHealPct*(player.healingEff||1);
    poisonUntil=Math.max(poisonUntil,t)+(chosen.extendPoisonMs||0);
    if(chosen.poisonMaxDurationMs)poisonUntil=Math.min(poisonUntil,t+chosen.poisonMaxDurationMs);
   }
   if(!triggerBleed&&ticks>0){
    let dotTotal=0;
    const cc=Math.max(0,Math.min(100,critChance))/100;
    const critFactor=1+cc*Math.max(0,((player.critPower||BASE_PARAMS.critPower)/100)-1);
    if(dot.kind==='poison'){
     let newDmg=Math.max(1,Math.round(atk*pct));
     let newStacks=1;
     if(poisonedNow&&(mech.poisonStackPct||0)>0){
      newStacks=Math.min(Math.max(1,mech.poisonMaxStacks||1),poisonStacks+1);
      const base=Math.max(poisonDmg||0,newDmg);
      newDmg=Math.max(1,Math.round(base*(1+(newStacks-1)*(mech.poisonStackPct||0))));
     }
     poisonDmg=poisonedNow?Math.max(poisonDmg,newDmg):newDmg;
     poisonStacks=newStacks;
     poisonUntil=Math.max(poisonUntil,t+durMs);
     dotTotal=Math.max(poisonDmg,newDmg)*ticks;
     if(mech.poisonCanCrit)dotTotal*=critFactor;
     if((mech.poisonTickHealPct||0)>0)totalHeal+=ticks*player.maxHp*mech.poisonTickHealPct*(player.healingEff||1);
    }else{
     dotTotal=atk*pct*ticks;
     if(mech.dotCanCrit)dotTotal*=critFactor;
     if((mech.bleedStackPct||0)>0){
      const maxSt=Math.max(1,mech.bleedMaxStacks||1);
      if(bleedingNow&&maxSt>1)dotTotal*=(1+Math.min(maxSt-1,1)*(mech.bleedStackPct||0));
     }
     bleedUntil=Math.max(bleedUntil,t+durMs);
    }
    total+=dotTotal;
   }
   if(triggerBleed){
    total+=atk*pct;
    bleedUntil=Math.min(Math.max(bleedUntil,t)+(chosen.extendBleedMs||2000),t+(chosen.bleedMaxDurationMs||16000));
   }
  }
  if(firstAttack&&(mech.firstStrikeBleedPct||0)>0){
   const ms=mech.firstStrikeBleedMs||4000;
   const ticks=Math.floor(ms*(mech.bleedDurationMult||1)/1000);
   if(ticks>0)total+=atk*mech.firstStrikeBleedPct*(player.dotPower||1)*(mech.bleedPowerMult||1)*ticks;
  }
  if(firstAttack&&(mech.firstStrikePoisonPct||0)>0){
   const ms=mech.firstStrikePoisonMs||4000;
   const ticks=Math.floor(ms*(mech.poisonDurationMult||1)/1000);
   if(ticks>0){
    total+=atk*mech.firstStrikePoisonPct*(player.dotPower||1)*(mech.poisonPowerMult||1)*ticks;
    poisonUntil=Math.max(poisonUntil,t+ms*(mech.poisonDurationMult||1));
    poisonDmg=Math.max(poisonDmg,Math.round(atk*mech.firstStrikePoisonPct*(player.dotPower||1)*(mech.poisonPowerMult||1)));
    poisonStacks=1;
   }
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
  if(chosen.trapDurationMs||chosen.trapExplodePct){
   const dur=(chosen.trapDurationMs||8000)*(mech.trapDurationMult||1);
   trapUntil=Math.max(trapUntil,t+dur);
   const baseShred=(chosen.trapDefShred!=null?chosen.trapDefShred:0.2);
   trapShred=Math.max(0,Math.min(0.9,baseShred+(mech.trapDefShredBonusPct||0)));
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
  if(chosen.id==='po_multishot'&&(mech.multishotCdRedSec||0)>0)cdMs=Math.max(1000,cdMs-mech.multishotCdRedSec*1000);
  cds[chosen.id]=cdMs;
  if(chosen.multiHits){
   const poisonSec=t<poisonUntil?(chosen.multishotPoisonCdRedSec||0):0;
   const critSec=(chosen.multishotCritCdRedSec||0)*(chosenCritChance/100);
   const sec=Math.max(poisonSec,critSec);
   if(sec>0)Object.keys(cds).forEach(id=>{if(id!==chosen.id)cds[id]=Math.max(0,cds[id]-sec*1000)});
  }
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
