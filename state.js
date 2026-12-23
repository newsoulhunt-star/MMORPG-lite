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
function getDefaultState(){
return {
version:SAVE_VERSION,created:false,
credits:50,wins:0,fights:0,
classId:'knight',level:1,xp:0,skillPoints:2,
baseStats:{str:3,agi:3,int:3,end:3},freePoints:10,currentHp:18,
equipped:getDefaultEquipped(),
braceletSockets:[],
inventory:JSON.parse(JSON.stringify(STARTER_ITEMS)),
materials:{boar_tusk:0,wolf_pelt:0,bear_claw:0,leather:0,dragon_scale:0,copper_ore:0,iron_ore:0,mithril_ore:0},
skills:getDefaultSkills(),
miningSkill:{level:1,xp:0},
blacksmithSkill:{level:1,xp:0},
bossCooldown:{},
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
function validateState(){
if(!state||typeof state!=='object'){state=getDefaultState();return}
if(!state.baseStats)state.baseStats={str:3,agi:3,int:3,end:3};
['str','agi','int','end'].forEach(k=>{if(typeof state.baseStats[k]!=='number'||state.baseStats[k]<1)state.baseStats[k]=1});
if(!state.materials)state.materials={};
Object.keys(MATERIALS).forEach(k=>{if(typeof state.materials[k]!=='number')state.materials[k]=0});
if(!state.equipped)state.equipped=getDefaultEquipped();
ALL_SLOTS.forEach(s=>{if(typeof state.equipped[s]==='undefined')state.equipped[s]=null});
if(!Array.isArray(state.inventory))state.inventory=JSON.parse(JSON.stringify(STARTER_ITEMS));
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
if(typeof state.level!=='number'||state.level<1||state.level>10)state.level=1;
if(typeof state.xp!=='number'||state.xp<0)state.xp=0;
if(typeof state.skillPoints!=='number'||state.skillPoints<0)state.skillPoints=0;
if(typeof state.freePoints!=='number'||state.freePoints<0)state.freePoints=0;
if(typeof state.credits!=='number'||state.credits<0)state.credits=50;
if(typeof state.currentHp!=='number'||state.currentHp<0)state.currentHp=18;
if(typeof state.wins!=='number')state.wins=0;
if(typeof state.fights!=='number')state.fights=0;
if(typeof state.created!=='boolean')state.created=false;
if(!CLASSES[state.classId])state.classId='knight';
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
let creationTempStats={str:3,agi:3,int:3,end:3};
let creationTempFree=10;
const TICK_MS=200;
const RESOURCE_REGEN_PER_SEC=5;
const BASE_ATTACK_SPEED=30;
const FOREST_RESPAWN_DELAY_MS=800;

/* ============ DERIVED STATS ============ */
function getPlayerLevel(){return state.level||1}
function xpNeeded(level){if(level>=10)return Infinity;return level*100}
function miningXpNeeded(level){return level*20}
function blacksmithXpNeeded(level){return level*40}
function calcDerivedStats(statsObj,equippedObj,classId,skills){
classId=classId||state.classId||'knight';
skills=skills||state.skills||getDefaultSkills();
let b={hp:0,dmgMin:0,dmgMax:0,crit:0,acrit:0,dodge:0,adodge:0,armor:{head:0,chest:0,belly:0,legs:0},dmgTakenReduction:0,lifesteal:0};
if(equippedObj){
Object.entries(equippedObj).forEach(([slot,item])=>{
if(!item)return;
if(slot==='bracelet'&&item.sockets){
state.braceletSockets.forEach(tid=>{
if(!tid)return;
const t=state.inventory.find(it=>it.id===tid);
if(!t)return;
b.hp+=t.hp||0;b.dmgMin+=t.dmgMin||0;b.dmgMax+=t.dmgMax||0;
b.crit+=t.crit||0;b.acrit+=t.acrit||0;
b.dodge+=t.dodge||0;b.adodge+=t.adodge||0;
b.armor.head+=t.armHead||0;b.armor.chest+=t.armChest||0;
b.armor.belly+=t.armBelly||0;b.armor.legs+=t.armLegs||0;
});
}
b.hp+=item.hp||0;b.dmgMin+=item.dmgMin||0;b.dmgMax+=item.dmgMax||0;
b.crit+=item.crit||0;b.acrit+=item.acrit||0;
b.dodge+=item.dodge||0;b.adodge+=item.adodge||0;
b.armor.head+=item.armHead||0;b.armor.chest+=item.armChest||0;
b.armor.belly+=item.armBelly||0;b.armor.legs+=item.armLegs||0;
});
}
const cls=CLASSES[classId];
if(cls&&skills){
cls.passive.forEach(sk=>{
const lv=skills[sk.id]||0;
if(lv<=0)return;
switch(sk.id){
case 'kp_armor':{const add=lv*0.5;b.armor.head+=add;b.armor.chest+=add;b.armor.belly+=add;b.armor.legs+=add;break}
case 'kp_vit':b.hp+=lv*4;break;
case 'kp_wall':b.dmgTakenReduction+=lv*0.02;break;
case 'kp_ret':b.crit+=lv*1;b.acrit+=lv*1;break;
case 'ap_precision':b.crit+=lv*2;break;
case 'ap_evasion':b.dodge+=lv*2;break;
case 'ap_hawk':b.adodge+=lv*1.5;break;
case 'ap_nimble':b.dodge+=lv*1;b.dmgMin+=lv*0.5;b.dmgMax+=lv*0.8;break;
case 'bp_might':b.dmgMin+=lv*1;b.dmgMax+=lv*2;break;
case 'bp_frenzy':b.crit+=lv*1.5;b.acrit+=lv*1;break;
case 'bp_skin':b.hp+=lv*3;{const a=lv*0.33;b.armor.head+=a;b.armor.chest+=a;b.armor.belly+=a;b.armor.legs+=a}break;
case 'bp_blood':b.lifesteal+=lv*0.03;break;
}
});
}
const maxHp=Math.floor(statsObj.end*6+b.hp);
const dmgMin=Math.floor(statsObj.str*1+b.dmgMin);
const dmgMax=Math.floor(statsObj.str*1.8+b.dmgMax);
const crit=statsObj.int*5+b.crit;
const acrit=statsObj.int*3+b.acrit;
const dodge=statsObj.agi*5+b.dodge;
const adodge=statsObj.agi*3+b.adodge;
return {maxHp,dmgMin,dmgMax,crit,acrit,dodge,adodge,armor:b.armor,dmgTakenReduction:b.dmgTakenReduction,lifesteal:b.lifesteal};
}
function getWeaponSpeedMult(){
const w=state.equipped.weapon1;
if(w&&w.speedMult)return w.speedMult;
return 1.0;
}
function getAttackIntervalMs(skill){
const effectiveSpeed=BASE_ATTACK_SPEED*getWeaponSpeedMult();
const baseIntervalSec=60/effectiveSpeed;
const skillMult=skill?skill.timeMult||1.0:1.0;
return Math.round(baseIntervalSec*skillMult*1000);
}
function addXp(amount){
if(!amount||amount<=0)return {leveledUp:false};
if(state.level>=10){state.xp=0;return {leveledUp:false}}
state.xp+=amount;
let leveledUp=false;
while(state.level<10&&state.xp>=xpNeeded(state.level)){
state.xp-=xpNeeded(state.level);
state.level++;
state.skillPoints+=2;
state.freePoints+=2;
leveledUp=true;
}
if(state.level>=10)state.xp=0;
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
const keys=['hp','dmgMin','dmgMax','crit','acrit','dodge','adodge','armHead','armChest','armBelly','armLegs'];
keys.forEach(k=>{if(typeof item[k]==='number')item[k]=Math.max(1,Math.round(item[k]*1.2))});
item.id=(item.id||'item')+'_exc';
item.quality='exceptional';
item.name='✦ '+item.name+' (искл.)';
item.desc=(item.desc||'')+' [Искл.: +20%]';
return item;
}