/* ============ STATE ============ */
function getDefaultSkills(){
const o={};
Object.keys(CLASSES).forEach(cid=>{
CLASSES[cid].active.forEach(s=>{o[s.id]=s.isBasic?1:0});
CLASSES[cid].passive.forEach(s=>{o[s.id]=0});
});
return o;
}
function getDefaultEquipped(){
const o={};
ALL_SLOTS.forEach(s=>{o[s]=null});
return o;
}
function getDefaultQuests(){return {scroll:{status:'none'},materials:{status:'none'},dragon:{status:'none'}}}
function getDefaultBaseStats(){
 const o={};
 STAT_KEYS.forEach(k=>{o[k]=3});
 return o;
}
function getDefaultState(){
 return {
 version:SAVE_VERSION,created:false,lang:(typeof uiLang!=='undefined'?uiLang:'ru'),
 credits:50,wins:0,fights:0,
 nick:'Странник',
 classId:'knight',level:1,xp:0,skillPoints:2,
 baseStats:getDefaultBaseStats(),freePoints:10,currentHp:18,
equipped:getDefaultEquipped(),
braceletSockets:[],
inventory:JSON.parse(JSON.stringify(STARTER_ITEMS)),
materials:{boar_tusk:0,wolf_pelt:0,bear_claw:0,leather:0,dragon_scale:0,copper_ore:0,iron_ore:0,mithril_ore:0},
skills:getDefaultSkills(),
miningSkill:{level:1,xp:0},
blacksmithSkill:{level:1,xp:0},
bossCooldown:{},
skillCooldowns:{},
quests:getDefaultQuests(),
skillQueue:[null,null,null,null]
};
}
function loadState(){
try{
const raw=localStorage.getItem(SAVE_KEY);
if(raw)return JSON.parse(raw);
}catch(e){}
return getDefaultState();
}
function saveState(){
try{state.version=SAVE_VERSION;localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch(e){}
}
const LEGACY_WEAPON_MAP={sword_rusty:'low',copper_sword:'low',dagger_common:'low',boar_fang_blade:'low',iron_sword:'mid',greataxe_common:'mid',mithril_blade:'top',dragon_flame_blade:'top'};
const LEGACY_REMOVED_IDS=['shield_wood','steel_shield','bear_shield'];
/* Удалённые старые оружия заменяются ближайшим NG-двуручником, старые щиты убираются */
function migrateLegacyItem(it){
if(!it||!it.id)return it;
if(LEGACY_REMOVED_IDS.indexOf(it.id)>=0)return null;
const tier=LEGACY_WEAPON_MAP[it.id];
if(tier&&NG_SWORDS[tier])return JSON.parse(JSON.stringify(NG_SWORDS[tier]));
return it;
}
function validateState(){
if(!state||typeof state!=='object'){state=getDefaultState();return}
if(!state.baseStats)state.baseStats=getDefaultBaseStats();
STAT_KEYS.forEach(k=>{
 /* миграция старых сохранений: недостающие характеристики получают базовое значение 3 */
 if(typeof state.baseStats[k]!=='number'||state.baseStats[k]<1)state.baseStats[k]=3;
});
if(!state.materials)state.materials={};
Object.keys(MATERIALS).forEach(k=>{if(typeof state.materials[k]!=='number')state.materials[k]=0});
if(!state.equipped)state.equipped=getDefaultEquipped();
ALL_SLOTS.forEach(s=>{if(typeof state.equipped[s]==='undefined')state.equipped[s]=null});
if(!Array.isArray(state.inventory))state.inventory=JSON.parse(JSON.stringify(STARTER_ITEMS));
else state.inventory=state.inventory.map(migrateLegacyItem).filter(Boolean);
ALL_SLOTS.forEach(s=>{
 const it=state.equipped[s];
 if(it)state.equipped[s]=migrateLegacyItem(it);
});
if(!Array.isArray(state.braceletSockets))state.braceletSockets=[];
const br=state.equipped.bracelet;
const socketCount=(br&&br.sockets)?br.sockets:0;
state.braceletSockets=state.braceletSockets.slice(0,socketCount);
while(state.braceletSockets.length<socketCount)state.braceletSockets.push(null);
if(!state.quests)state.quests=getDefaultQuests();
const dq=getDefaultQuests();
Object.keys(dq).forEach(k=>{if(!state.quests[k]||typeof state.quests[k].status!=='string')state.quests[k]=dq[k]});
if(!state.skills)state.skills=getDefaultSkills();
Object.keys(getDefaultSkills()).forEach(k=>{if(typeof state.skills[k]!=='number')state.skills[k]=0});
if(!state.miningSkill)state.miningSkill={level:1,xp:0};
if(!state.blacksmithSkill)state.blacksmithSkill={level:1,xp:0};
if(!Array.isArray(state.skillQueue))state.skillQueue=[null,null,null,null];
state.skillQueue=state.skillQueue.map(id=>typeof id==='string'?id:null);
while(state.skillQueue.length<4)state.skillQueue.push(null);
state.skillQueue=state.skillQueue.slice(0,4);
if(!state.bossCooldown)state.bossCooldown={};
if(!state.skillCooldowns||typeof state.skillCooldowns!=='object')state.skillCooldowns={};
Object.keys(state.skillCooldowns).forEach(id=>{
 const left=Number(state.skillCooldowns[id]);
 if(!isFinite(left)||left<=0)delete state.skillCooldowns[id];
 else state.skillCooldowns[id]=Math.min(left,600000);
});
if(typeof state.level!=='number'||state.level<1||state.level>MAX_LEVEL)state.level=1;
if(typeof state.xp!=='number'||state.xp<0)state.xp=0;
if(typeof state.skillPoints!=='number'||state.skillPoints<0)state.skillPoints=0;
if(typeof state.freePoints!=='number'||state.freePoints<0)state.freePoints=0;
if(typeof state.credits!=='number'||state.credits<0)state.credits=50;
if(typeof state.currentHp!=='number'||state.currentHp<0)state.currentHp=18;
if(typeof state.wins!=='number')state.wins=0;
if(typeof state.fights!=='number')state.fights=0;
if(typeof state.created!=='boolean')state.created=false;
if(typeof state.nick!=='string'||!state.nick)state.nick='Странник';
state.lang=(typeof uiLang!=='undefined')?uiLang:(state.lang==='en'?'en':'ru');
if(!CLASSES[state.classId])state.classId='knight';
state.version=SAVE_VERSION;
}
let state=loadState();
validateState();
let tempStats={...state.baseStats};
let tempFree=state.freePoints;
let combat=null;
let farmSession=null;
let currentScreen='city';
let characterReturnScreen='city';
let charTab='inventory';
let shopSelectedOffer=null;
let recipeSelected=null;
let blacksmithSelected=null;
let invSubTab='gear';
let invSelected=null;
let miningCooldownUntil=0;
let forestTimer=null;
let creationClass=null;
let creationTempStats=getDefaultBaseStats();
let creationTempFree=10;
const TICK_MS=200;
const FOREST_RESPAWN_DELAY_MS=800;

/* ============ DERIVED STATS ============ */
function getPlayerLevel(){return state.level||1}
function xpNeeded(level){if(level>=MAX_LEVEL)return Infinity;return level*100}
function miningXpNeeded(level){return level*20}
function blacksmithXpNeeded(level){return level*40}
function calcDerivedStats(statsObj,equippedObj,classId,skills){
classId=classId||state.classId||'knight';
skills=skills||state.skills||getDefaultSkills();
const st={};
STAT_KEYS.forEach(k=>{st[k]=(statsObj&&typeof statsObj[k]==='number')?statsObj[k]:3});
/* Плоские бонусы складываются, процентные — перемножаются (каждый источник даёт свой множитель) */
const b={hp:0,atkFlat:0,mAtkFlat:0,pDefFlat:0,mDefFlat:0,critRating:0,critResist:0,
 dmgTakenReduction:0,lifesteal:0,pPen:0,mPen:0,critPower:0,buffDurationFlat:0,
 physSkillPower:1,magSkillPower:1,physCdMult:1,magCdMult:1,healingEff:1,buffDuration:1,buffEffect:1,dropChanceMult:1,enchantChanceMult:1};
function applyItem(it){
 if(!it)return;
 b.hp+=it.hp||0;
 /* новые поля предметов (на будущее) */
 b.atkFlat+=it.pAtk||0;b.mAtkFlat+=it.mAtk||0;
 /* старые dmgMin/dmgMax → плоская Ф. атака по среднему значению */
 b.atkFlat+=((it.dmgMin||0)+(it.dmgMax||0))/2;
 b.pDefFlat+=it.pDef||0;b.mDefFlat+=it.mDef||0;
 /* старые зоны брони суммируются в Ф. защиту */
 b.pDefFlat+=(it.armHead||0)+(it.armChest||0)+(it.armBelly||0)+(it.armLegs||0);
 /* старый crit в процентах → рейтинг крита (×10); антикрит → сопротивление криту в % */
 b.critRating+=(it.crit||0)*10+(it.critRate||0);
 b.critResist+=(it.acrit||0)+(it.critResist||0);
 b.critPower+=it.critPower||0;
 b.pPen+=it.pPen||0;b.mPen+=it.mPen||0;
 /* Снижение урона от разных источников перемножается: 1 - Π(1 - с_i) */
 b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-Math.max(0,Math.min(0.9,it.dmgTakenReduction||0)));
 b.lifesteal+=it.lifesteal||0;
 b.physSkillPower*=1+(it.physSkillPower||0);b.magSkillPower*=1+(it.magSkillPower||0);
 b.physCdMult*=1-Math.max(0,Math.min(0.9,it.physCdRed||0));
 b.magCdMult*=1-Math.max(0,Math.min(0.9,it.magCdRed||0));
 b.healingEff*=1+(it.healingEff||0);
 b.buffDuration*=1+(it.buffDuration||0);
 b.buffDurationFlat+=it.buffDurationFlat||0;
 b.buffEffect*=1+(it.buffEffect||0);
 b.dropChanceMult*=1+(it.dropChance||0);
 b.enchantChanceMult*=1+(it.enchantChance||0);
 /* Уворот/антиуворот старой системы не используется: все удары попадают в цель */
}
if(equippedObj){
Object.entries(equippedObj).forEach(([slot,item])=>{
 if(!item)return;
 if(slot==='bracelet'&&item.sockets){
  state.braceletSockets.forEach(tid=>{
   if(!tid)return;
   const t=state.inventory.find(it=>it.id===tid);
   if(t)applyItem(t);
  });
 }
 applyItem(item);
});
}
const cls=CLASSES[classId];
if(cls&&skills){
cls.passive.forEach(sk=>{
 const lv=skills[sk.id]||0;
 if(lv<=0)return;
 switch(sk.id){
  case 'kp_armor':b.pDefFlat+=lv*0.5*4;break;
  case 'kp_vit':b.hp+=lv*4;break;
  case 'kp_wall':b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-lv*0.02);break;
  case 'kp_ret':b.critRating+=lv*10;b.critResist+=lv*1;break;
  case 'ap_precision':b.critRating+=lv*20;break;
  case 'ap_evasion':break; /* уворот убран из игры */
  case 'ap_hawk':break; /* антиуворот убран из игры */
  case 'ap_nimble':b.atkFlat+=(lv*0.5+lv*0.8)/2;break;
  case 'bp_might':b.atkFlat+=lv*1.5;break;
  case 'bp_frenzy':b.critRating+=lv*50;b.critResist+=lv*2;break;
  case 'bp_skin':b.hp+=lv*3;b.pDefFlat+=lv*1.5;break;
  case 'bp_blood':b.lifesteal+=lv*0.03;break;
 }
});
}
const str=st.str,agi=st.agi,end=st.end,int_=st.int,wis=st.wis,spr=st.spr,luk=st.luk;
/* Формула: Итог = (База + плоские бонусы вещей/пассивок + Стат × плоская прибавка) × (1 + Стат/100) × (1 + бонус порога). Каждый процентный бонус — отдельный множитель */
const pAtk=(BASE_PARAMS.pAtk+b.atkFlat+str*STAT_FLAT.pAtk)*(1+str/100)*(str>=30?1.10:1);
const mAtk=(BASE_PARAMS.mAtk+b.mAtkFlat+int_*STAT_FLAT.mAtk)*(1+int_/100)*(int_>=30?1.10:1);
const pDef=(BASE_PARAMS.pDef+b.pDefFlat+end*STAT_FLAT.pDef)*(1+end/100)*(end>=30?1.10:1);
const mDef=(BASE_PARAMS.mDef+b.mDefFlat+spr*STAT_FLAT.mDef)*(1+spr/100)*(spr>=30?1.10:1);
const maxHp=Math.floor((BASE_PARAMS.maxHp+b.hp+end*STAT_FLAT.hp)*(1+end/100)*(end>=50?1.10:1));
const atkSpd=(BASE_PARAMS.atkSpd+agi*STAT_FLAT.atkSpd)*getWeaponSpeedMult(equippedObj)*(1+agi/100)*(agi>=30?1.10:1);
const castSpd=(BASE_PARAMS.castSpd+wis*STAT_FLAT.castSpd)*(1+wis/100)*(wis>=30?1.10:1);
const critRate=BASE_PARAMS.critRate+luk*5+(luk>=30?50:0)+b.critRating;
const critChance=critRate/10;
const critPower=BASE_PARAMS.critPower+b.critPower;
const pPen=(str>=50?10:0)+b.pPen;
const mPen=(int_>=50?10:0)+b.mPen;
const physSkillPower=(str>=40?1.10:1)*b.physSkillPower;
const magSkillPower=(int_>=40?1.10:1)*b.magSkillPower;
const physCdRed=Math.max(0,Math.min(0.9,1-(agi>=40?0.90:1)*b.physCdMult));
const magCdRed=Math.max(0,Math.min(0.9,1-(wis>=40?0.90:1)*b.magCdMult));
const doubleAttackChance=agi>=50?0.10:0;
const doubleCastChance=wis>=50?0.10:0;
const healingEff=(end>=40?1.10:1)*b.healingEff;
const buffDuration=(1+spr/100)*b.buffDuration;
const buffDurationFlat=spr*STAT_FLAT.buffDurationSec+b.buffDurationFlat;
const buffEffect=(spr>=40?1.10:1)*b.buffEffect;
const debuffResist=spr>=50?0.10:0;
const dropChanceMult=(1+luk/100)*(luk>=40?1.10:1)*b.dropChanceMult;
const dropChanceBonus=(dropChanceMult-1)*100;
const enchantChanceMult=(luk>=50?1.10:1)*b.enchantChanceMult;
const hpRegen=BASE_PARAMS.hpRegen*healingEff;
const pDefPct=pDef/(pDef+500)*100;
const mDefPct=mDef/(mDef+500)*100;
return {stats:st,maxHp,hpRegen,pAtk,mAtk,pDef,mDef,pDefPct,mDefPct,atkSpd,castSpd,critRate,critChance,critPower,critResist:b.critResist,pPen,mPen,physSkillPower,magSkillPower,physCdRed,magCdRed,doubleAttackChance,doubleCastChance,healingEff,buffDuration,buffDurationFlat,buffEffect,debuffResist,dropChanceBonus,dropChanceMult,enchantChanceMult,dmgTakenReduction:b.dmgTakenReduction,lifesteal:b.lifesteal};
}
function getWeaponSpeedMult(equippedObj){
const eq=equippedObj||state.equipped;
const w=eq&&eq.weapon1;
if(w&&w.speedMult)return w.speedMult;
return 1.0;
}
function getAttackIntervalMs(skill,d){
d=d||calcDerivedStats(state.baseStats,state.equipped);
const magic=!!(skill&&skill.school==='magic');
const spd=Math.max(1,magic?(d.castSpd||BASE_PARAMS.castSpd):(d.atkSpd||BASE_PARAMS.atkSpd));
const skillMult=skill?(skill.timeMult||1.0):1.0;
return Math.round((60/spd)*skillMult*1000);
}
function addXp(amount){
if(!amount||amount<=0)return {leveledUp:false};
if(state.level>=MAX_LEVEL){state.xp=0;return {leveledUp:false}}
state.xp+=amount;
let leveledUp=false;
while(state.level<MAX_LEVEL&&state.xp>=xpNeeded(state.level)){
state.xp-=xpNeeded(state.level);
state.level++;
state.skillPoints+=2;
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
function addBlacksmithXp(amount){
const bs=state.blacksmithSkill;
bs.xp+=amount;
let leveled=false;
while(bs.level<10&&bs.xp>=blacksmithXpNeeded(bs.level)){bs.xp-=blacksmithXpNeeded(bs.level);bs.level++;leveled=true}
if(bs.level>=10)bs.xp=0;
return leveled;
}
function getExceptionalChance(){return Math.min(40,10+(state.blacksmithSkill.level-1)*3)}
function makeExceptionalItem(item){
const keys=['pAtk','mAtk','pDef','mDef','hp','dmgMin','dmgMax','crit','acrit','dodge','adodge','armHead','armChest','armBelly','armLegs'];
keys.forEach(k=>{if(typeof item[k]==='number')item[k]=Math.max(1,Math.round(item[k]*1.2))});
item.id=(item.id||'item')+'_exc';
item.quality='exceptional';
item.name='✦ '+item.name+' (искл.)';
item.desc=(item.desc||'')+' [Искл.: +20%]';
return item;
}