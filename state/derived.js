/* state/derived.js — производные статы, сет/пассивки/парное владение, опыт. */
/* ============ DERIVED STATS ============ */
function getPlayerLevel(){return state.level||1}
function xpNeeded(level){if(level>=MAX_LEVEL)return Infinity;return XP_TABLE[level-1]||0}
function miningXpNeeded(level){return level*20}
function getUnlockedEquipped(equippedObj){
 const eq=equippedObj||((typeof state!=='undefined'&&state)?state.equipped:null)||{};
 const lv=(typeof state!=='undefined'&&state)?state.level:1;
 const prof=(typeof state!=='undefined'&&state)?state.profession:null;
 const out={};
 Object.keys(eq).forEach(sl=>{if(eq[sl]&&isSlotUnlocked(sl,lv,prof))out[sl]=eq[sl]});
 return out;
}
function getActiveSets(equippedObj){
 const eq=getUnlockedEquipped(equippedObj);
 const owned={};
 Object.keys(eq).forEach(sl=>{const it=eq[sl];if(it)owned[getItemBaseId(it)]=true});
 return Object.keys(SETS).map(id=>SETS[id]).filter(set=>set.items.length&&set.items.every(id=>owned[id]));
}
function getSetProgress(setId,equippedObj){
 const set=SETS[setId];if(!set)return null;
 const eq=getUnlockedEquipped(equippedObj);
 const owned={};
 Object.keys(eq).forEach(sl=>{const it=eq[sl];if(it)owned[getItemBaseId(it)]=true});
 const have=set.items.filter(id=>owned[id]).length;
 return {set:set,have:have,total:set.items.length,active:have>=set.items.length,owned:owned};
}
function describeSetBonuses(set,lang){
 lang=lang||(typeof uiLang!=='undefined'?uiLang:'ru');
 const lines=itemBonusLines(set&&set.bonuses||{},lang);
 if(lines.length)return lines.join(', ');
 return lang==='en'?'no transferable bonuses':'нет переносимых бонусов';
}
function calcDerivedStats(statsObj,equippedObj,classId,skills){
classId=classId||state.classId||'warrior';
skills=skills||state.skills||getDefaultSkills();
const st={};
STAT_KEYS.forEach(k=>{st[k]=(statsObj&&typeof statsObj[k]==='number')?statsObj[k]:3});
/* Плоские бонусы складываются, процентные — перемножаются (каждый источник даёт свой множитель) */
const b={str:0,agi:0,end:0,int:0,wis:0,spr:0,luk:0,
 hp:0,maxMp:0,atkFlat:0,mAtkFlat:0,pDefFlat:0,mDefFlat:0,critRating:0,critResist:0,
 dmgTakenReduction:0,pveDmgTakenReduction:0,critDmgTakenReduction:0,evasion:0,
 lifesteal:0,pPen:0,mPen:0,critPower:0,buffDurationFlat:0,
 physSkillPower:1,magSkillPower:1,physCdMult:1,magCdMult:1,healingEff:1,buffDuration:1,buffEffect:1,dropChanceMult:1,enchantChanceMult:1,
 doubleAttackChance:0,doubleCastChance:0,debuffResist:0,dotPower:1,gaugeGainMult:1,critPowerMult:1,
 hpPct:0,meleeDmgPct:0,physDmgPct:0,
 pAtkPct:0,pDefPct:0,mAtkPct:0,mDefPct:0,atkSpdPct:0,castSpdPct:0,pveDmgPct:0,bonusXp:0,potionHealFlat:0,hpRegenFlat:0};
function applyStats(s){
 if(!s)return;
 ITEM_PRIMARY_KEYS.forEach(k=>{b[k]+=(s[k]||0)+(s.allStats||0)});
 b.hp+=s.hp||0;
 b.maxMp+=s.maxMp||0;
 b.atkFlat+=s.pAtk||0;b.mAtkFlat+=s.mAtk||0;
 b.pDefFlat+=s.pDef||0;b.mDefFlat+=s.mDef||0;
 b.critRating+=(s.critRating||0)+(s.critChancePct||0)*100;
 b.critResist+=s.critResist||0;
 b.critPower+=s.critPower||0;
 b.bonusXp+=s.bonusXp||0;b.potionHealFlat+=s.potionHealFlat||0;b.hpRegenFlat+=s.hpRegenFlat||0;
 b.pPen+=s.pPen||0;b.mPen+=s.mPen||0;
 b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-Math.max(0,Math.min(0.9,s.dmgTakenReduction||0)));
 b.pveDmgTakenReduction+=s.pveDmgTakenReduction||0;
 b.critDmgTakenReduction+=s.critDmgTakenReduction||0;
 b.evasion+=s.evasion||0;
 b.lifesteal+=s.lifesteal||0;
 b.physSkillPower*=1+(s.physSkillPower||0);b.magSkillPower*=1+(s.magSkillPower||0);
 const cdGen=Math.max(0,Math.min(0.9,s.cdReductionPct||0));
 b.physCdMult*=(1-Math.max(0,Math.min(0.9,s.physCdRed||0)))*(1-cdGen);
 b.magCdMult*=(1-Math.max(0,Math.min(0.9,s.magCdRed||0)))*(1-cdGen);
 b.healingEff*=1+(s.healingEff||0);
 b.buffDuration*=1+(s.buffDuration||0);
 b.buffDurationFlat+=s.buffDurationFlat||0;
 b.buffEffect*=1+(s.buffEffect||0);
 b.dropChanceMult*=1+(s.dropChance||0);
 b.enchantChanceMult*=1+(s.enchantChance||0);
 b.doubleAttackChance+=s.doubleAttackChance||0;
 b.doubleCastChance+=s.doubleCastChance||0;
 b.debuffResist+=s.debuffResist||0;
 b.dotPower*=1+(s.dotPower||0);
 b.gaugeGainMult*=1+(s.gaugeGainMult||0);
 b.critPowerMult*=1+(s.critPowerPct||0);
 b.pAtkPct+=s.pAtkPct||0;
 b.pDefPct+=s.pDefPct||0;
 b.mAtkPct+=s.mAtkPct||0;
 b.mDefPct+=s.mDefPct||0;
 b.atkSpdPct+=s.atkSpdPct||0;
 b.castSpdPct+=s.castSpdPct||0;
 b.pveDmgPct+=s.pveDmgPct||0;
 b.hpPct+=s.hpPct||0;
}
function applyItem(it){
 if(!it)return;
 applyStats(getItemStats(it));
}
function applyEnchant(it){
 if(!it)return;
 const flat=getEnchantFlatStats(it);
 if(Object.keys(flat).length)applyStats(flat);
 const bonus=getEnchantThresholdBonuses(it);
 if(Object.keys(bonus).length)applyStats(bonus);
}
const cls=getClassDef(classId);
/* Механики 2-й профессии и талантов (собираются из пассивок и выбранных талантов) */
const mech={
 firstStrikeDmgPct:0,firstStrikeCrit:false,firstStrikeBleedPct:0,firstStrikeBleedMs:0,
 bleedPowerMult:1,bleedDurationMult:1,bleedStackPct:0,bleedMaxStacks:0,
 critAppliesBleedPct:0,critAppliesBleedMs:0,
 ultExecuteThresholdBonus:0,ultKillGauge:0,ultKillCdRedSec:0,
 markDurationMult:1,critVsMarked:0,markDefPen:0,
 ambushDmgPct:0,ambushCdRedSec:0,ambushGrantsNextCrit:false,
 bleedTickHealPct:0,bleedTickGauge:0,
 dotCanCrit:false,
 lowHpDmgUnder50:0,lowHpDmgUnder25:0,
 finisherTriggerPct:0,finisherMarkMs:0,finisherBleedPct:0,finisherBleedMs:0,
 defEvasionBonus:0,defEmpowerCrit:false,defCdRedSec:0,
 critHealPct:0,overhealShieldPct:0,
 killHealPct:0,killGauge:0,killCdRedSec:0,killGrantsNextCrit:false,
 critCdRedSec:0,critBonusVsMarkedBleedCdRedSec:0,critBonusVsMarkedBleedGauge:0,
 deathMarkExplodePct:0,deathMarkSpreadMs:0,
 sentenceKeepsMark:false,sentenceKeepMarkMs:0,ultTriggersBleedTick:false,
 /* Браконьер: яды, капканы, первый выстрел, серии и ульта */
 firstStrikePoisonPct:0,firstStrikePoisonMs:0,
 poisonPowerMult:1,poisonDurationMult:1,poisonStackPct:0,poisonMaxStacks:0,
 poisonCanCrit:false,poisonTickHealPct:0,poisonTickGauge:0,
 poisonedDmgPct:0,debuffedDmgPct:0,
 trapExplodeBonusPct:0,trapSlowBonusPct:0,trapDefShredBonusPct:0,trapDurationMult:1,
 trapCritExplodePct:0,
 multishotExtraHit:false,multishotCdRedSec:0,
 poisonBurstOnKillPct:0,poisonSpreadMs:0,poisonSpreadPct:0,
 finisherTrapMs:0,
 critVsPoisonedTrappedGauge:0,
 ultBonusVsPoisonedTrappedPct:0,ultCritCdRedSec:0
};
/* Парное владение: два одноручных оружия работают только с подходящей изученной пассивкой (тип оружия проверяется) */
const unlockedEq=getUnlockedEquipped(equippedObj);
const bowEquipped=getWeaponType(unlockedEq.weapon1)==='bow';
const dualWield=isDualWieldActive(equippedObj,classId,skills);
const dualPassive=getDualWieldPassiveForItems(unlockedEq,classId,skills);
const w2IsOffhandWeapon=!!(unlockedEq.weapon2&&isOneHandedWeapon(unlockedEq.weapon2));
if(equippedObj){
Object.entries(unlockedEq).forEach(([slot,item])=>{
 if(!item)return;
 if(dualWield&&(slot==='weapon1'||slot==='weapon2'))return;
 /* Одноручное оружие в левой руке без подходящей пассивки не даёт статов */
 if(slot==='weapon2'&&w2IsOffhandWeapon&&unlockedEq.weapon1)return;
 if(typeof isMysticContainerSlot==='function'&&isMysticContainerSlot(slot)){
  const arrKey=getSocketArrayKey(slot);
  const arr=arrKey&&Array.isArray(state[arrKey])?state[arrKey]:[];
  const cap=typeof getContainerSocketCapacity==='function'?getContainerSocketCapacity(item):Math.max(0,Math.floor(Number(item.sockets)||0));
  const want=typeof MYSTIC_CONTAINER_KIND!=='undefined'?(MYSTIC_CONTAINER_KIND[slot]||null):null;
  const best={};
  for(let i=0;i<cap&&i<arr.length;i++){
   const tid=arr[i];if(!tid)continue;
   const t=state.inventory.find(it=>it&&(it.uid===tid||it.id===tid));
   if(!t)continue;
   if(want&&t.slot!==want)continue;
   const key=getItemBaseId(t)||t.id;
   const cur=best[key];
   if(!cur||(Number(t.enchant)||0)>(Number(cur.enchant)||0))best[key]=t;
  }
  Object.keys(best).forEach(k=>{const t=best[k];applyItem(t);applyEnchant(t)});
 }
 applyItem(item);
 applyEnchant(item);
});
/* При двух одноручных оружиях все статы оружий усредняются (а не складываются):
   база + заточка + пороговые бонусы каждого оружия складываются в его полный набор статов,
   затем каждое числовое поле усредняется. Скорость/тип крита считаются отдельно ниже. */
if(dualWield){
 const fullWeaponStats=it=>Object.assign({},getEffectiveItemStats(it));
 const s1=fullWeaponStats(unlockedEq.weapon1),s2=fullWeaponStats(unlockedEq.weapon2);
 const keys={};
 Object.keys(s1).forEach(k=>{keys[k]=1});Object.keys(s2).forEach(k=>{keys[k]=1});
 const avg={};
 Object.keys(keys).forEach(k=>{
  if(k==='speedMult'||k==='twoHanded')return;
  const a=typeof s1[k]==='number'?s1[k]:0,b2=typeof s2[k]==='number'?s2[k]:0;
  const v=(a+b2)/2;
  if(v)avg[k]=v;
 });
 applyStats(avg);
}
/* Бонусы активных сетов (только полный сет): любые статы через общий applyStats */
getActiveSets(equippedObj).forEach(set=>applyStats(set.bonuses||{}));
}
/* Множители парного владения от подходящей пассивки (только при двух оружиях нужного типа) */
const dualMech={atkSpdMult:1,critPowerMult:1};
/* Все изученные пассивки текущей ветки работают автоматически (без выбора слотов) */
if(cls&&skills){
 cls.passive.forEach(sk=>{
  const lv=skills[sk.id]||0;
  if(lv<=0)return;
  const p=sk;
  /* Пассивки Браконьера с пометкой bowMastery работают только с луком в основной руке */
  if(p.bowMastery&&!bowEquipped)return;
  if(dualWield&&dualPassive&&dualPassive.id===p.id){
   const atkPct=(p.dualWieldAtkSpdPct||0)+(p.dualWieldAtkSpdPctPerLvl||0)*lv;
   const critPct=(p.dualWieldCritPowerPct||0)+(p.dualWieldCritPowerPctPerLvl||0)*lv;
   const pAtkPct=(p.dualWieldPAtkPct||0)+(p.dualWieldPAtkPctPerLvl||0)*lv;
   const dbl=(p.dualWieldDoubleAttack||0)+(p.dualWieldDoubleAttackPerLvl||0)*lv;
   if(atkPct)dualMech.atkSpdMult*=1+atkPct;
   if(critPct)dualMech.critPowerMult*=1+critPct;
   if(pAtkPct)b.pAtkPct+=pAtkPct;
   if(dbl)b.doubleAttackChance+=dbl;
  }
  /* Уникальные плоские бонусы профессии применяются один раз при изучении пассивки */
  if(p.pAtkFlat)b.atkFlat+=p.pAtkFlat;
  if(p.mAtkFlat)b.mAtkFlat+=p.mAtkFlat;
  if(p.pDefFlat)b.pDefFlat+=p.pDefFlat;
  if(p.mDefFlat)b.mDefFlat+=p.mDefFlat;
  if(p.hp)b.hp+=p.hp;
  if(p.critRating)b.critRating+=p.critRating;
  if(p.critPowerPct)b.critPowerMult*=1+p.critPowerPct;
  if(p.critPowerPctPerLvl)b.critPowerMult*=1+p.critPowerPctPerLvl*lv;
  if(p.firstStrikeDmgPct)mech.firstStrikeDmgPct+=p.firstStrikeDmgPct;
  if(p.critResist)b.critResist+=p.critResist;
  if(p.dmgTakenReduction)b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-Math.min(0.9,p.dmgTakenReduction));
  if(p.lifesteal)b.lifesteal+=p.lifesteal;
  if(p.pPen)b.pPen+=p.pPen;
  if(p.mPen)b.mPen+=p.mPen;
  if(p.physSkillPower)b.physSkillPower*=1+p.physSkillPower;
  if(p.magSkillPower)b.magSkillPower*=1+p.magSkillPower;
  if(p.healingEff)b.healingEff*=1+p.healingEff;
  if(p.buffDuration)b.buffDuration*=1+p.buffDuration;
  if(p.buffDurationFlat)b.buffDurationFlat+=p.buffDurationFlat;
  if(p.buffEffect)b.buffEffect*=1+p.buffEffect;
  if(p.debuffResist)b.debuffResist=Math.min(0.8,b.debuffResist+p.debuffResist);
  if(p.dropChance)b.dropChanceMult*=1+p.dropChance;
  if(p.enchantChance)b.enchantChanceMult*=1+p.enchantChance;
  if(p.doubleAttackChance)b.doubleAttackChance+=p.doubleAttackChance;
  if(p.doubleCastChance)b.doubleCastChance+=p.doubleCastChance;
  if(p.dotPower)b.dotPower*=1+p.dotPower;
  if(p.gaugeGain)b.gaugeGainMult*=1+p.gaugeGain;
  if(p.pAtkFlatPerLvl)b.atkFlat+=p.pAtkFlatPerLvl*lv;
  if(p.mAtkFlatPerLvl)b.mAtkFlat+=p.mAtkFlatPerLvl*lv;
  if(p.pDefFlatPerLvl)b.pDefFlat+=p.pDefFlatPerLvl*lv;
  if(p.mDefFlatPerLvl)b.mDefFlat+=p.mDefFlatPerLvl*lv;
  if(p.hpPerLvl)b.hp+=p.hpPerLvl*lv;
  if(p.critRatingPerLvl)b.critRating+=p.critRatingPerLvl*lv;
  if(p.critResistPerLvl)b.critResist+=p.critResistPerLvl*lv;
  if(p.dmgTakenReductionPerLvl)b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-Math.min(0.9,p.dmgTakenReductionPerLvl*lv));
  if(p.lifestealPerLvl)b.lifesteal+=p.lifestealPerLvl*lv;
  if(p.pPenPerLvl)b.pPen+=p.pPenPerLvl*lv;
  if(p.mPenPerLvl)b.mPen+=p.mPenPerLvl*lv;
  if(p.physSkillPowerPerLvl)b.physSkillPower*=1+p.physSkillPowerPerLvl*lv;
  if(p.magSkillPowerPerLvl)b.magSkillPower*=1+p.magSkillPowerPerLvl*lv;
  if(p.physCdRedPerLvl)b.physCdMult*=1-Math.min(0.9,p.physCdRedPerLvl*lv);
  if(p.magCdRedPerLvl)b.magCdMult*=1-Math.min(0.9,p.magCdRedPerLvl*lv);
  if(p.healingEffPerLvl)b.healingEff*=1+p.healingEffPerLvl*lv;
  if(p.buffDurationPerLvl)b.buffDuration*=1+p.buffDurationPerLvl*lv;
  if(p.buffDurationFlatPerLvl)b.buffDurationFlat+=p.buffDurationFlatPerLvl*lv;
  if(p.buffEffectPerLvl)b.buffEffect*=1+p.buffEffectPerLvl*lv;
  if(p.debuffResistPerLvl)b.debuffResist=Math.min(0.8,b.debuffResist+p.debuffResistPerLvl*lv);
  if(p.dropChancePerLvl)b.dropChanceMult*=1+p.dropChancePerLvl*lv;
  if(p.enchantChancePerLvl)b.enchantChanceMult*=1+p.enchantChancePerLvl*lv;
  if(p.doubleAttackPerLvl)b.doubleAttackChance+=p.doubleAttackPerLvl*lv;
  if(p.doubleCastPerLvl)b.doubleCastChance+=p.doubleCastPerLvl*lv;
  if(p.dotPowerPerLvl)b.dotPower*=1+p.dotPowerPerLvl*lv;
  if(p.gaugeGainPerLvl)b.gaugeGainMult*=1+p.gaugeGainPerLvl*lv;
  if(p.bleedPowerPerLvl)mech.bleedPowerMult*=1+p.bleedPowerPerLvl*lv;
  if(p.bleedDurationPerLvl)mech.bleedDurationMult*=1+p.bleedDurationPerLvl*lv;
  if(p.lowHpDmgUnder50PerLvl)mech.lowHpDmgUnder50+=p.lowHpDmgUnder50PerLvl*lv;
  if(p.lowHpDmgUnder25PerLvl)mech.lowHpDmgUnder25+=p.lowHpDmgUnder25PerLvl*lv;
  if(p.pAtkPctPerLvl)b.pAtkPct+=p.pAtkPctPerLvl*lv;
  if(p.hpPctPerLvl)b.hpPct+=p.hpPctPerLvl*lv;
  if(p.pveDmgPctPerLvl)b.pveDmgPct+=p.pveDmgPctPerLvl*lv;
  if(p.firstStrikeDmgPctPerLvl)mech.firstStrikeDmgPct+=p.firstStrikeDmgPctPerLvl*lv;
  if(p.poisonPowerPerLvl)mech.poisonPowerMult*=1+p.poisonPowerPerLvl*lv;
  if(p.poisonDurationPerLvl)mech.poisonDurationMult*=1+p.poisonDurationPerLvl*lv;
  if(p.poisonGauge)mech.poisonTickGauge+=p.poisonGauge;
  if(p.poisonGaugePerLvl)mech.poisonTickGauge+=p.poisonGaugePerLvl*lv;
  if(p.bowAtkSpdPerLvl)b.atkSpdPct+=p.bowAtkSpdPerLvl*lv;
  if(p.poisonedDmgPctPerLvl)mech.poisonedDmgPct+=p.poisonedDmgPctPerLvl*lv;
  if(p.debuffedDmgPctPerLvl)mech.debuffedDmgPct+=p.debuffedDmgPctPerLvl*lv;
 });
}
/* Таланты 2-й профессии: 6 слотов, бонусы и механики выбранных талантов */
if(typeof state!=='undefined'&&state&&Array.isArray(state.talents)&&isTalentsUnlocked()){
 const ADD_MECH=['firstStrikeBleedPct','firstStrikeBleedMs','bleedStackPct','bleedMaxStacks','critAppliesBleedPct','critAppliesBleedMs','ultExecuteThresholdBonus','ultKillGauge','ultKillCdRedSec','critVsMarked','markDefPen','ambushDmgPct','ambushCdRedSec','bleedTickHealPct','bleedTickGauge','finisherTriggerPct','finisherMarkMs','finisherBleedPct','finisherBleedMs','defEvasionBonus','defCdRedSec','critHealPct','overhealShieldPct','killHealPct','killGauge','killCdRedSec','critCdRedSec','critBonusVsMarkedBleedCdRedSec','critBonusVsMarkedBleedGauge','deathMarkExplodePct','deathMarkSpreadMs','sentenceKeepMarkMs','firstStrikePoisonPct','firstStrikePoisonMs','poisonStackPct','poisonMaxStacks','poisonTickHealPct','poisonTickGauge','critVsPoisonedTrappedGauge','trapExplodeBonusPct','trapSlowBonusPct','trapDefShredBonusPct','trapCritExplodePct','multishotCdRedSec','poisonBurstOnKillPct','poisonSpreadMs','poisonSpreadPct','finisherTrapMs','ultBonusVsPoisonedTrappedPct','ultCritCdRedSec'];
 const FLAG_MECH=['firstStrikeCrit','ambushGrantsNextCrit','dotCanCrit','defEmpowerCrit','killGrantsNextCrit','sentenceKeepsMark','ultTriggersBleedTick','poisonCanCrit','multishotExtraHit'];
 state.talents.forEach(id=>{
  const t=id&&getTalentDef(id);
  if(!t)return;
  if(t.bonuses)applyStats(t.bonuses);
  if(t.markDurationMult)mech.markDurationMult*=t.markDurationMult;
  if(t.poisonDurationMult)mech.poisonDurationMult*=t.poisonDurationMult;
  if(t.trapDurationMult)mech.trapDurationMult*=t.trapDurationMult;
  ADD_MECH.forEach(k=>{if(typeof t[k]==='number')mech[k]=(mech[k]||0)+t[k]});
  FLAG_MECH.forEach(k=>{if(t[k]===true)mech[k]=true});
 });
}
/* Бонусы основных характеристик из предметов и сетов считаются как реальные характеристики */
ITEM_PRIMARY_KEYS.forEach(k=>{st[k]+=b[k]||0});
const str=st.str,agi=st.agi,end=st.end,int_=st.int,wis=st.wis,spr=st.spr,luk=st.luk;
/* Формула: Итог = (База + плоские бонусы вещей/пассивок + Стат × плоская прибавка) × (1 + Стат/100) × (1 + бонус порога). Каждый процентный бонус — отдельный множитель */
const pAtk=(BASE_PARAMS.pAtk+b.atkFlat+str*STAT_FLAT.pAtk)*(1+str/100)*(str>=30?1.10:1)*(1+b.pAtkPct);
const mAtk=(BASE_PARAMS.mAtk+b.mAtkFlat+int_*STAT_FLAT.mAtk)*(1+int_/100)*(int_>=30?1.10:1)*(1+b.mAtkPct);
const pDef=(BASE_PARAMS.pDef+b.pDefFlat+end*STAT_FLAT.pDef)*(1+end/100)*(end>=30?1.10:1)*(1+b.pDefPct);
const mDef=(BASE_PARAMS.mDef+b.mDefFlat+spr*STAT_FLAT.mDef)*(1+spr/100)*(spr>=30?1.10:1)*(1+b.mDefPct);
const maxHp=Math.floor((BASE_PARAMS.maxHp+b.hp+end*STAT_FLAT.hp)*(1+end/100)*(end>=50?1.10:1)*(1+b.hpPct));
const maxMp=Math.max(0,BASE_MAX_MP+b.maxMp);
const weaponSpeed=getWeaponSpeedMult(equippedObj,classId,skills,dualWield);
const w1=unlockedEq.weapon1,w2=unlockedEq.weapon2;
const weaponCritMult=dualWield&&w1&&w2?(getWeaponCritMult(w1)+getWeaponCritMult(w2))/2:getWeaponCritMult(w1);
const atkSpd=(BASE_PARAMS.atkSpd+agi*STAT_FLAT.atkSpd)*weaponSpeed*(1+agi/100)*(agi>=30?1.10:1)*(1+b.atkSpdPct)*dualMech.atkSpdMult;
const castSpd=(BASE_PARAMS.castSpd+wis*STAT_FLAT.castSpd)*weaponSpeed*(1+wis/100)*(wis>=30?1.10:1)*(1+b.castSpdPct);
const critRate=(BASE_PARAMS.critRate+luk*5+(luk>=30?50:0)+b.critRating)*weaponCritMult;
const critChance=critRate/10;
const critPower=(BASE_PARAMS.critPower+b.critPower)*b.critPowerMult*dualMech.critPowerMult;
const pPen=(str>=50?10:0)+b.pPen;
const mPen=(int_>=50?10:0)+b.mPen;
const physSkillPower=(str>=40?1.10:1)*b.physSkillPower;
const magSkillPower=(int_>=40?1.10:1)*b.magSkillPower;
const physCdRed=Math.max(0,Math.min(0.9,1-(agi>=40?0.90:1)*b.physCdMult));
const magCdRed=Math.max(0,Math.min(0.9,1-(wis>=40?0.90:1)*b.magCdMult));
const doubleAttackChance=Math.max(0,Math.min(0.5,(agi>=50?0.10:0)+b.doubleAttackChance));
const doubleCastChance=Math.max(0,Math.min(0.5,(wis>=50?0.10:0)+b.doubleCastChance));
const healingEff=(end>=40?1.10:1)*b.healingEff;
const buffDuration=(1+spr/100)*b.buffDuration;
const buffDurationFlat=spr*STAT_FLAT.buffDurationSec+b.buffDurationFlat;
const buffEffect=(spr>=40?1.10:1)*b.buffEffect;
const debuffResist=Math.max(0,Math.min(0.8,(spr>=50?0.10:0)+b.debuffResist));
const dropChanceMult=(1+luk/100)*(luk>=40?1.10:1)*b.dropChanceMult;
const dropChanceBonus=(dropChanceMult-1)*100;
const enchantChanceMult=(luk>=50?1.10:1)*b.enchantChanceMult;
const hpRegen=BASE_PARAMS.hpRegen*healingEff+b.hpRegenFlat;
const mpRegen=(typeof BASE_MP_REGEN==='number'?BASE_MP_REGEN:0.25)*healingEff;
const pDefPct=pDef/(pDef+500)*100;
const mDefPct=mDef/(mDef+500)*100;
const pveDmgPct=Math.max(0,b.pveDmgPct);
const pveDmgTakenReduction=Math.max(0,Math.min(0.9,b.pveDmgTakenReduction));
const critDmgTakenReduction=Math.max(0,Math.min(0.9,b.critDmgTakenReduction));
const evasion=Math.max(0,Math.min(0.5,b.evasion));
return {stats:st,maxHp,maxMp,hpRegen,mpRegen,pAtk,pAtkPct:b.pAtkPct,mAtk,pDef,mDef,pDefPct,mDefPct,atkSpd,castSpd,critRate,critChance,critPower,critResist:b.critResist,pPen,mPen,physSkillPower,magSkillPower,physCdRed,magCdRed,doubleAttackChance,doubleCastChance,healingEff,buffDuration,buffDurationFlat,buffEffect,debuffResist,dropChanceBonus,dropChanceMult,enchantChanceMult,dmgTakenReduction:b.dmgTakenReduction,lifesteal:b.lifesteal,dotPower:b.dotPower,gaugeGainMult:b.gaugeGainMult,pveDmgPct,pveDmgTakenReduction,critDmgTakenReduction,evasion,weaponCritMult,weaponSpeed,bonusXp:b.bonusXp,potionHealFlat:b.potionHealFlat,hpRegenFlat:b.hpRegenFlat,mechanics:mech};
}
function isDualWieldPassiveSkill(sk){return !!(sk&&(sk.dualWield===true||sk.allowsDualWield===true))}
function getDualWieldPassiveTypes(sk){
 if(!isDualWieldPassiveSkill(sk))return null;
 if(Array.isArray(sk.dualWieldTypes)&&sk.dualWieldTypes.length)return sk.dualWieldTypes.map(t=>String(t).toLowerCase());
 if(typeof sk.dualWieldType==='string'&&sk.dualWieldType)return [sk.dualWieldType.toLowerCase()];
 return null;
}
function dualWieldPassiveMatchesItems(sk,item1,item2){
 if(!isDualWieldPassiveSkill(sk))return false;
 if(!isOneHandedWeapon(item1)||!isOneHandedWeapon(item2))return false;
 const types=getDualWieldPassiveTypes(sk);
 if(!types)return true;
 const t1=getWeaponType(item1),t2=getWeaponType(item2);
 return !!t1&&t1===t2&&types.indexOf(t1)>=0;
}
function getDualWieldPassives(classId,skills){
const cls=getClassDef(classId);
skills=skills||(typeof state!=='undefined'&&state?state.skills:null);
if(!cls||!skills)return [];
return (cls.passive||[]).filter(sk=>(skills[sk.id]||0)>0&&isDualWieldPassiveSkill(sk));
}
function hasDualWieldPassive(classId,skills){
return getDualWieldPassives(classId,skills).length>0;
}
function getDualWieldPassiveForItems(equippedObj,classId,skills){
const eq=getUnlockedEquipped(equippedObj||{});
if(!isOneHandedWeapon(eq.weapon1)||!isOneHandedWeapon(eq.weapon2))return null;
return getDualWieldPassives(classId,skills).find(sk=>dualWieldPassiveMatchesItems(sk,eq.weapon1,eq.weapon2))||null;
}
function hasDualWieldPassiveForItems(classId,skills,item1,item2){
if(!isOneHandedWeapon(item1)||!isOneHandedWeapon(item2))return false;
return getDualWieldPassives(classId,skills).some(sk=>dualWieldPassiveMatchesItems(sk,item1,item2));
}
function isShieldItem(item){return !!(item&&(item.shield===true||item.slot==='shield'||item.weaponType==='shield'))}
function isOneHandedWeapon(item){
 if(!item||typeof item!=='object')return false;
 if(item.twoHanded===true||isShieldItem(item))return false;
 if(item.slot&&item.slot!=='weapon1'&&item.slot!=='weapon2')return false;
 return !!getWeaponTypeDef(item)||typeof item.pAtk==='number'||typeof item.mAtk==='number';
}
function isDualWieldActive(equippedObj,classId,skills){
const eq=getUnlockedEquipped(equippedObj||{});
return !!getDualWieldPassiveForItems(eq,classId,skills);
}
function getSingleWeaponSpeed(item){
if(!item)return 1.0;
const base=typeof item.speedMult==='number'&&isFinite(item.speedMult)&&item.speedMult>0?item.speedMult:1.0;
return base*getWeaponTypeSpeedMult(item);
}
function getWeaponSpeedMult(equippedObj,classId,skills,dualOverride){
const raw=equippedObj||state.equipped;
if(!raw)return 1.0;
const eq=getUnlockedEquipped(raw);
const w1=eq.weapon1,w2=eq.weapon2;
const dual=dualOverride!==undefined?dualOverride:isDualWieldActive(raw,classId,skills);
if(dual&&w1&&w2)return (getSingleWeaponSpeed(w1)+getSingleWeaponSpeed(w2))/2;
return getSingleWeaponSpeed(w1);
}
function getAttackIntervalMs(skill,d){
d=d||calcDerivedStats(state.baseStats,state.equipped);
const magic=!!(skill&&skill.school==='magic');
const spd=Math.max(1,magic?(d.castSpd||BASE_PARAMS.castSpd):(d.atkSpd||BASE_PARAMS.atkSpd));
const skillMult=skill?(skill.timeMult||1.0):1.0;
let slow=0;
if(d&&d.trap&&typeof combat!=='undefined'&&combat&&d.trap.expiresAt>combat.currentTime)slow=Math.max(0,Math.min(0.7,d.trap.slowPct||0));
return Math.round((60/spd)*skillMult*(1+slow)*1000);
}
function addXp(amount){
if(!amount||amount<=0)return {leveledUp:false};
{const dx=calcDerivedStats(state.baseStats,state.equipped);if(dx&&dx.bonusXp>0)amount=Math.round(amount*(1+dx.bonusXp))}
if(state.level>=MAX_LEVEL){state.xp=0;return {leveledUp:false}}
state.xp+=amount;
let leveledUp=false;
while(state.level<MAX_LEVEL&&state.xp>=xpNeeded(state.level)){
state.xp-=xpNeeded(state.level);
state.level++;
state.freePoints+=1;
leveledUp=true;
}
if(state.level>=MAX_LEVEL)state.xp=0;
if(leveledUp){
const p=calcDerivedStats(state.baseStats,state.equipped);
state.currentHp=p.maxHp;
if(combat&&!combat.finished){
const cp=combat.allies.find(a=>a.isPlayer);
if(cp){cp.maxHp=p.maxHp;cp.hp=p.maxHp}
}
tempStats={...state.baseStats};
tempFree=state.freePoints;
setTimeout(()=>playSound('levelup'),100);
if(typeof refreshQuestGoalStates==='function')refreshQuestGoalStates();
}
return {leveledUp};
}
function addMiningXp(amount){
const ms=state.miningSkill;
ms.xp+=amount;
let leveled=false;
while(ms.level<10&&ms.xp>=miningXpNeeded(ms.level)){ms.xp-=miningXpNeeded(ms.level);ms.level++;leveled=true}
if(ms.level>=10)ms.xp=0;
return leveled;
}
