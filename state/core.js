/* state/core.js — классы, профессии, дефолты, сейв и офлайн-метка. */
/* ============ STATE ============ */
function getClassDef(classId,profession,profession2){
classId=classId||(typeof state!=='undefined'&&state&&state.classId)||'warrior';
const base=CLASSES[classId];
if(!base)return null;
const profId=profession!==undefined?profession:(typeof state!=='undefined'&&state?state.profession:null);
const prof=profId&&PROFESSIONS[profId]&&PROFESSIONS[profId].baseClass===classId?PROFESSIONS[profId]:null;
const prof2Id=profession2!==undefined?profession2:(typeof state!=='undefined'&&state?state.profession2:null);
const sp=prof&&prof2Id&&SECOND_PROFESSIONS[prof2Id]&&SECOND_PROFESSIONS[prof2Id].baseClass===classId&&SECOND_PROFESSIONS[prof2Id].requiresProfession===prof.id?SECOND_PROFESSIONS[prof2Id]:null;
if(!prof)return Object.assign({},base,{profession:null,profession2:null,title:base.name,titleIcon:base.icon,role:null,titleDesc:base.desc,active:base.active,passive:base.passive});
const out=Object.assign({},base,{profession:prof.id,profession2:null,title:prof.name,titleIcon:prof.icon,role:prof.role,titleDesc:prof.desc,active:base.active.concat(prof.active||[]),passive:base.passive.concat(prof.passive||[])});
if(sp){
 out.profession2=sp.id;
 out.professionTitle=prof.name;
 out.title=prof.name+' → '+sp.name;
 out.titleIcon=sp.icon;
 out.role=sp.role;
 out.titleDesc=sp.desc;
 out.active=out.active.concat(sp.active||[]);
 out.passive=out.passive.concat(sp.passive||[]);
 if(sp.ult)out.ult=sp.ult;
 if(sp.defense)out.defense=sp.defense;
}
return out;
}
/* 1-я профессия открывается только после квеста 10 уровня «Испытание вожака стаи» (убийство alpha_wolf). */
const PROFESSION_QUEST_ID='story6';
/* 2-я профессия — с 25 уровня после квеста «За порогом второй профессии». */
const SECOND_PROFESSION_QUEST_ID='ash5';
function isProfessionQuestCompleted(quests){
const qs=quests||(typeof state!=='undefined'&&state?state.quests:null);
return !!(qs&&qs[PROFESSION_QUEST_ID]&&qs[PROFESSION_QUEST_ID].status==='completed');
}
function isSecondProfessionQuestCompleted(quests){
const qs=quests||(typeof state!=='undefined'&&state?state.quests:null);
return !!(qs&&qs[SECOND_PROFESSION_QUEST_ID]&&qs[SECOND_PROFESSION_QUEST_ID].status==='completed');
}
function isProfessionUnlocked(){
return !!(typeof state!=='undefined'&&state&&state.level>=10&&isProfessionQuestCompleted());
}
function isSecondProfessionUnlocked(){
return !!(typeof state!=='undefined'&&state&&state.level>=25&&state.profession&&isSecondProfessionQuestCompleted());
}
function isTalentsUnlocked(){
return !!(typeof state!=='undefined'&&state&&state.profession2&&state.level>=TALENT_UNLOCK_LEVEL);
}
/* Выбор 1-й профессии после квеста: необратим, открывает активные умения и пассивки ветки на 1 ур. */
function applyProfession(profId){
const prof=PROFESSIONS[profId];
if(!prof||prof.baseClass!==state.classId||!isProfessionUnlocked())return false;
if(state.profession)return false;
state.profession=profId;
if(!state.skills)state.skills=getDefaultSkills();
const defs=getDefaultSkills();
Object.keys(defs).forEach(id=>{if(typeof state.skills[id]!=='number')state.skills[id]=defs[id]});
(prof.active||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
(prof.passive||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
validateState();
return true;
}
/* Выбор 2-й профессии на 25 ур.: необратим, открывает умения/пассивки и пул талантов. */
function applySecondProfession(prof2Id){
const sp=SECOND_PROFESSIONS[prof2Id];
if(!sp||!state.profession||sp.requiresProfession!==state.profession||sp.baseClass!==state.classId)return false;
if(state.profession2)return false;
if(!isSecondProfessionUnlocked()||state.level<(sp.unlockLevel||25))return false;
state.profession2=prof2Id;
if(!state.skills)state.skills=getDefaultSkills();
const defs=getDefaultSkills();
Object.keys(defs).forEach(id=>{if(typeof state.skills[id]!=='number')state.skills[id]=defs[id]});
(sp.active||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
(sp.passive||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
if(!Array.isArray(state.talents)||state.talents.length!==TALENT_SLOT_LEVELS.length)state.talents=TALENT_SLOT_LEVELS.map(()=>null);
validateState();
return true;
}
/* Смена таланта в слоте: бесплатно, вне боя; слот открыт по уровню, талант открыт по уровню и уникален. */
function setTalentSlot(slotIndex,talentId){
if(!isTalentsUnlocked())return false;
const i=Math.floor(Number(slotIndex));
if(!isFinite(i)||i<0||i>=TALENT_SLOT_LEVELS.length)return false;
if(state.level<getTalentSlotUnlockLevel(i))return false;
if(typeof combat!=='undefined'&&combat&&!combat.finished)return false;
const pool=getTalentPool(state.profession2);
if(talentId===null||talentId===undefined||talentId===''){
 state.talents=TALENT_SLOT_LEVELS.map((_,k)=>(Array.isArray(state.talents)?state.talents[k]:null)||null);
 state.talents[i]=null;
 return true;
}
const t=pool.find(x=>x.id===talentId);
if(!t||state.level<(t.unlockLevel||TALENT_UNLOCK_LEVEL))return false;
const arr=TALENT_SLOT_LEVELS.map((_,k)=>(Array.isArray(state.talents)?state.talents[k]:null)||null);
const prev=arr.indexOf(talentId);
if(prev>=0)arr[prev]=arr[i];
arr[i]=talentId;
state.talents=arr;
return true;
}
function getDefaultSkills(){
const o={};
Object.keys(CLASSES).forEach(cid=>{
CLASSES[cid].active.forEach(s=>{o[s.id]=s.isBasic?1:0});
CLASSES[cid].passive.forEach(s=>{o[s.id]=0});
});
Object.keys(PROFESSIONS).forEach(pid=>{
const p=PROFESSIONS[pid];
(p.active||[]).forEach(s=>{o[s.id]=0});
(p.passive||[]).forEach(s=>{o[s.id]=0});
});
Object.keys(SECOND_PROFESSIONS).forEach(sid=>{
const sp=SECOND_PROFESSIONS[sid];
(sp.active||[]).forEach(s=>{o[s.id]=0});
(sp.passive||[]).forEach(s=>{o[s.id]=0});
});
return o;
}
function getDefaultEquipped(){
const o={};
ALL_SLOTS.forEach(s=>{o[s]=null});
return o;
}
function getDefaultQuests(){
const o={};
Object.keys(QUESTS).forEach(qid=>{o[qid]={status:'none'}});
return o;
}
function getDefaultBaseStats(){
 const o={};
 STAT_KEYS.forEach(k=>{o[k]=3});
 return o;
}
function getDefaultState(){
 return {
 version:SAVE_VERSION,created:false,lang:(typeof uiLang!=='undefined'?uiLang:'ru'),
 credits:50,wins:0,fights:0,arenaWins:0,
 nick:'Странник',
 race:'human',gender:'male',
 classId:'warrior',profession:null,profession2:null,level:1,xp:0,
 gauge:0,talents:TALENT_SLOT_LEVELS.map(()=>null),
 autoPotion:{enabled:false,threshold:35},
 baseStats:getDefaultBaseStats(),freePoints:10,currentHp:BASE_PARAMS.maxHp,
equipped:getDefaultEquipped(),
braceletSockets:[],bracelet1Sockets:[],broochSockets:[],bracelet2Sockets:[],
inventory:JSON.parse(JSON.stringify(STARTER_ITEMS)),
materials:(()=>{const m={};Object.keys(MATERIALS).forEach(k=>{m[k]=0});return m})(),
skills:getDefaultSkills(),
miningSkill:{level:1,xp:0},
bossCooldown:{},
skillCooldowns:{},
quests:getDefaultQuests(),
skillQueue:[null,null,null,null],
mayorLetterSeen:false,
royalDecreeSeen:false,
tavernIntroShown:false,
questTracker:{collapsed:true,historyOpen:false},
offlineFarm:{active:false,zoneId:null,templateId:null,lastSeenAt:0,startedAt:0}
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
try{
 if(typeof combat!=='undefined'&&combat&&!combat.finished&&Array.isArray(combat.allies)){
  const p=combat.allies.find(a=>a&&a.isPlayer);
  if(p&&p.hp>0)state.currentHp=Math.max(1,p.hp);
 }
 state.version=SAVE_VERSION;localStorage.setItem(SAVE_KEY,JSON.stringify(state));
}catch(e){}
}
/* Отслеживание активного непрерывного фарма для офлайн-отчёта */
function setOfflineFarmActive(zoneId,templateId){
 if(!state.offlineFarm||typeof state.offlineFarm!=='object')state.offlineFarm={active:false,zoneId:null,templateId:null,lastSeenAt:0,startedAt:0};
 const of=state.offlineFarm,now=Date.now();
 if(of.active===true&&of.zoneId===zoneId&&of.templateId===templateId){
  of.lastSeenAt=now;
  return false;
 }
 of.active=true;of.zoneId=zoneId;of.templateId=templateId;of.startedAt=now;of.lastSeenAt=now;
 return true;
}
function clearOfflineFarmTracking(){
 if(!state.offlineFarm||typeof state.offlineFarm!=='object')return false;
 const was=state.offlineFarm.active===true;
 state.offlineFarm={active:false,zoneId:null,templateId:null,lastSeenAt:0,startedAt:0};
 return was;
}
function touchOfflineFarmTracking(){
 if(state.offlineFarm&&state.offlineFarm.active===true)state.offlineFarm.lastSeenAt=Date.now();
}
function isOfflineFarmHuntingActive(){
 return !!(typeof state!=='undefined'&&state&&state.offlineFarm&&state.offlineFarm.active===true&&
  typeof currentScreen!=='undefined'&&currentScreen==='combat'&&
  typeof combat!=='undefined'&&combat&&typeof farmSession!=='undefined'&&farmSession);
}
