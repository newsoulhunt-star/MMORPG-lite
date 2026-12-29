/* state/validate.js — validateState, миграции и глобальные runtime-переменные. */
function validateState(){
if(!state||typeof state!=='object'){state=getDefaultState();return}
const prevVersion=(typeof state.version==='number'&&isFinite(state.version))?state.version:0;
if(!state.baseStats)state.baseStats=getDefaultBaseStats();
STAT_KEYS.forEach(k=>{
 /* миграция старых сохранений: недостающие характеристики получают базовое значение 3 */
 if(typeof state.baseStats[k]!=='number'||state.baseStats[k]<1)state.baseStats[k]=3;
});
/* Нормализуем класс/уровень/профессию до проверки слотов и грейдов */
if(!RACES[state.race]||!RACES[state.race].playable)state.race='human';
if(!GENDERS[state.gender])state.gender='male';
if(!CLASSES[state.classId])state.classId='warrior';
if(typeof state.level!=='number'||state.level<1||state.level>MAX_LEVEL)state.level=1;
const hadQuests=!!(state.quests&&typeof state.quests==='object');
const legacyStoryChain=hadQuests&&!Object.prototype.hasOwnProperty.call(state.quests,'story4_enchant');
const legacyStoryStatuses={};
if(legacyStoryChain){
 ['story1','story2','story3','story5','story6'].forEach(k=>{
  const st=state.quests[k];
  legacyStoryStatuses[k]=st&&typeof st==='object'?st.status:undefined;
 });
}
if(!hadQuests)state.quests=getDefaultQuests();
delete state.quests.scroll;
const dq=getDefaultQuests();
Object.keys(state.quests).forEach(k=>{if(!Object.prototype.hasOwnProperty.call(QUESTS,k))delete state.quests[k]});
Object.keys(dq).forEach(k=>{
 const st=state.quests[k];
 if(!st||typeof st!=='object'){state.quests[k]=dq[k];return}
 if(typeof st.status!=='string'||['none','active','completed'].indexOf(st.status)<0)st.status='none';
 if(typeof st.ready!=='boolean')st.ready=false;
 const goal=QUESTS[k]&&QUESTS[k].goal;
 st.killCount=Math.max(0,Math.floor(Number(st.killCount)||0));
 if(goal&&(goal.type==='kill'||goal.type==='kill_any')){
  const need=Math.max(1,Math.floor(Number(goal.count)||1));
  if(st.ready===true&&st.killCount<need)st.killCount=need;
  if(st.killCount>need)st.killCount=need;
 }else delete st.killCount;
 if(goal&&goal.type==='all'){
  const goals=goal.goals||[];
  const migratedKill=st.ready===true&&!Array.isArray(st.goalDone);
  const done=Array.isArray(st.goalDone)?st.goalDone:[];
  st.goalDone=goals.map((g,i)=>{
   if(migratedKill&&(g.type==='kill'||g.type==='kill_any'))return true;
   return done[i]===true;
  });
  st.goalCounts=goals.map((g,i)=>{
   const need=Math.max(1,Math.floor(Number(g.count)||1));
   let c=Math.max(0,Math.floor(Number(Array.isArray(st.goalCounts)?st.goalCounts[i]:0)||0));
   if(st.goalDone[i]&&c<need)c=need;
   c=Math.min(c,need);
   if((g.type==='kill'||g.type==='kill_any')&&c>=need)st.goalDone[i]=true;
   return c;
  });
 }else{delete st.goalDone;delete st.goalCounts;}
 if(k==='story6'&&st.status==='completed')st.ready=false;
});
/* Старые сейвы: сохраняем пройденную сюжетную цепочку и выбранную профессию */
if(legacyStoryChain){
 const markCompleted=ids=>{
  ids.forEach(k=>{
   if(!state.quests[k]||typeof state.quests[k]!=='object')state.quests[k]={status:'none'};
   state.quests[k].status='completed';
   state.quests[k].ready=false;
  });
 };
 if(legacyStoryStatuses.story6==='completed'){
  markCompleted(['story1','story2','story3','story4_enchant','story5','story6']);
 }else if(legacyStoryStatuses.story5==='completed'){
  markCompleted(['story1','story2','story3','story4_enchant','story5']);
 }else if(legacyStoryStatuses.story3==='completed'){
  markCompleted(['story1','story2','story3']);
 }else if(legacyStoryStatuses.story2==='completed'){
  markCompleted(['story1','story2']);
 }else if(legacyStoryStatuses.story1==='completed'){
  markCompleted(['story1']);
 }
}
/* Профессия допустима только на 10+ уровне и после сдачи квеста «Испытание вожака стаи» */
if(state.profession){
 const prof=PROFESSIONS[state.profession];
 if(!prof||prof.baseClass!==state.classId||!isProfessionUnlocked())state.profession=null;
}else state.profession=null;
/* 2-я профессия — с 25 ур. после квеста ash5, только поверх выбранной 1-й профессии */
if(state.profession2){
 const sp=SECOND_PROFESSIONS[state.profession2];
 if(!sp||!state.profession||sp.baseClass!==state.classId||sp.requiresProfession!==state.profession||state.level<25||!isSecondProfessionQuestCompleted())state.profession2=null;
}else state.profession2=null;
if(!state.materials||typeof state.materials!=='object')state.materials={};
Object.keys(state.materials).forEach(k=>{if(!Object.prototype.hasOwnProperty.call(MATERIALS,k))delete state.materials[k]});
Object.keys(MATERIALS).forEach(k=>{if(typeof state.materials[k]!=='number')state.materials[k]=0});
if(!state.equipped)state.equipped=getDefaultEquipped();
ALL_SLOTS.forEach(s=>{if(typeof state.equipped[s]==='undefined')state.equipped[s]=null});
if(!Array.isArray(state.inventory))state.inventory=JSON.parse(JSON.stringify(STARTER_ITEMS));
else state.inventory=state.inventory.map(migrateLegacyItem).filter(Boolean).map(normalizeItem);
ALL_SLOTS.forEach(s=>{
 const it=state.equipped[s];
 if(it){const m=migrateLegacyItem(it);state.equipped[s]=m?normalizeItem(m):null}
});
/* Уникальные uid для экипировки, объединение стопок свитков/кристаллов */
const usedItemUids={},seenStackItems={},cleanInventory=[];
(state.inventory||[]).forEach(it=>{
 if(!it)return;
 if(isStackDefId(it.id)){
  const have=Math.max(1,Math.floor(Number(it.count)||1));
  if(seenStackItems[it.id]){seenStackItems[it.id].count+=have;return}
  it.count=have;seenStackItems[it.id]=it;cleanInventory.push(it);return;
 }
 if(isEquipmentItem(it)){
  if(!it.uid||usedItemUids[it.uid])it.uid=makeItemUid();
  usedItemUids[it.uid]=true;
 }
 cleanInventory.push(it);
});
state.inventory=cleanInventory;
ALL_SLOTS.forEach(s=>{
 const it=state.equipped[s];
 if(it&&isEquipmentItem(it)){
  if(!it.uid||usedItemUids[it.uid])it.uid=makeItemUid();
  usedItemUids[it.uid]=true;
 }
});
/* Слишком высокий грейд или закрытый слот: предмет снимается в инвентарь */
if(Array.isArray(state.bracelet1Sockets)&&state.bracelet1Sockets.some(Boolean)&&(!Array.isArray(state.braceletSockets)||!state.braceletSockets.some(Boolean)))state.braceletSockets=state.bracelet1Sockets.slice();
ALL_SLOTS.forEach(s=>{
 const it=state.equipped[s];
 if(it&&(isItemGradeLocked(it,state.level)||!isSlotUnlocked(s,state.level,state.profession))){
  state.inventory.push(it);
  state.equipped[s]=null;
  if(isMysticContainerSlot(s)){const k=getSocketArrayKey(s);if(k)state[k]=[];}
 }
});
['brooch','bracelet','bracelet2'].forEach(sl=>{
 const k=getSocketArrayKey(sl);
 if(!k)return;
 if(!Array.isArray(state[k]))state[k]=[];
 const it=state.equipped[sl==='bracelet'?'bracelet':sl];
 const socketCount=it?getContainerSocketCapacity(it):0;
 state[k]=state[k].slice(0,socketCount);
 while(state[k].length<socketCount)state[k].push(null);
});
if(!Array.isArray(state.braceletSockets))state.braceletSockets=[];
state.bracelet1Sockets=state.braceletSockets.slice();
if(typeof state.mayorLetterSeen!=='boolean')state.mayorLetterSeen=false;
if(typeof state.royalDecreeSeen!=='boolean')state.royalDecreeSeen=!!state.mayorLetterSeen;
const royalDecreeSeen=!!(state.mayorLetterSeen||state.royalDecreeSeen);
state.mayorLetterSeen=royalDecreeSeen;
state.royalDecreeSeen=royalDecreeSeen;
if(typeof state.tavernIntroShown!=='boolean')state.tavernIntroShown=false;
if(!state.questTracker||typeof state.questTracker!=='object')state.questTracker={collapsed:true,historyOpen:false};
if(typeof state.questTracker.collapsed!=='boolean')state.questTracker.collapsed=true;
if(typeof state.questTracker.historyOpen!=='boolean')state.questTracker.historyOpen=false;
/* Офлайн-фарм: последний активный непрерывный бой в зоне; чужие/битые данные сбрасываются */
if(!state.offlineFarm||typeof state.offlineFarm!=='object'||Array.isArray(state.offlineFarm))state.offlineFarm={active:false,zoneId:null,templateId:null,lastSeenAt:0,startedAt:0};
const of=state.offlineFarm;
of.active=of.active===true;
of.lastSeenAt=(typeof of.lastSeenAt==='number'&&isFinite(of.lastSeenAt)&&of.lastSeenAt>0)?Math.floor(of.lastSeenAt):0;
of.startedAt=(typeof of.startedAt==='number'&&isFinite(of.startedAt)&&of.startedAt>0)?Math.floor(of.startedAt):0;
if(of.active&&(!of.lastSeenAt||!of.startedAt))of.active=false;
if(of.active){
 const oz=isHuntZone(of.zoneId)?getHuntZone(of.zoneId):null;
 const oe=oz&&Array.isArray(oz.enemies)?oz.enemies.find(e=>e&&e.id===of.templateId&&!e.isBoss):null;
 if(!oe){of.active=false;of.zoneId=null;of.templateId=null;of.lastSeenAt=0;of.startedAt=0}
}else{of.zoneId=null;of.templateId=null;of.lastSeenAt=0;of.startedAt=0}
if(!state.skills)state.skills=getDefaultSkills();
Object.keys(getDefaultSkills()).forEach(k=>{if(typeof state.skills[k]!=='number')state.skills[k]=0});
/* Пассивки выбранных профессий всегда открыты (миграция сейвов до новых пассивок ветки) */
if(state.profession){
 const profM=PROFESSIONS[state.profession];
 if(profM)(profM.passive||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
}
if(state.profession2){
 const spM=SECOND_PROFESSIONS[state.profession2];
 if(spM)(spM.passive||[]).forEach(sk=>{if((state.skills[sk.id]||0)<1)state.skills[sk.id]=1});
}
/* Парное оружие: без подходящей пассивки требуемого типа левая рука освобождается в инвентарь */
if(state.equipped&&isOneHandedWeapon(state.equipped.weapon1)&&isOneHandedWeapon(state.equipped.weapon2)&&!isDualWieldActive(state.equipped,state.classId,state.skills)){
 const off=state.equipped.weapon2;
 state.equipped.weapon2=null;
 if(off)state.inventory.push(off);
}
if(!state.miningSkill)state.miningSkill={level:1,xp:0};
const classDef=getClassDef(state.classId,state.profession,state.profession2);
const activeIds=classDef.active.map(x=>x.id);
if(!Array.isArray(state.skillQueue))state.skillQueue=[null,null,null,null];
state.skillQueue=state.skillQueue.map(id=>typeof id==='string'&&activeIds.indexOf(id)>=0?id:null);
while(state.skillQueue.length<4)state.skillQueue.push(null);
state.skillQueue=state.skillQueue.slice(0,4);
/* Пассивки работают все изученные; слоты пассивок удалены.
   Таланты после 2-й профессии: 6 слотов-массив; старый объект рангов мигрирует в пустые слоты. */
delete state.passiveSlots;
if(!isTalentsUnlocked()){
 state.talents=TALENT_SLOT_LEVELS.map(()=>null);
}else{
 const pool=getTalentPool(state.profession2);
 const src=Array.isArray(state.talents)?state.talents:[];
 const seen={};
 state.talents=TALENT_SLOT_LEVELS.map((_,i)=>{
  const id=src[i];
  if(typeof id!=='string'||seen[id])return null;
  const t=pool.find(x=>x.id===id);
  if(!t||state.level<getTalentSlotUnlockLevel(i)||state.level<(t.unlockLevel||TALENT_UNLOCK_LEVEL))return null;
  seen[id]=true;
  return id;
 });
}
if(typeof state.gauge!=='number'||!isFinite(state.gauge))state.gauge=0;
state.gauge=Math.max(0,Math.min(100,state.gauge));
if(!state.autoPotion||typeof state.autoPotion!=='object')state.autoPotion={enabled:false,threshold:35};
if(typeof state.autoPotion.enabled!=='boolean')state.autoPotion.enabled=false;
if(typeof state.autoPotion.threshold!=='number'||!isFinite(state.autoPotion.threshold))state.autoPotion.threshold=35;
state.autoPotion.threshold=Math.max(5,Math.min(95,Math.round(state.autoPotion.threshold/5)*5));
if(!state.bossCooldown)state.bossCooldown={};
if(!state.skillCooldowns||typeof state.skillCooldowns!=='object')state.skillCooldowns={};
Object.keys(state.skillCooldowns).forEach(id=>{
 const left=Number(state.skillCooldowns[id]);
 if(!isFinite(left)||left<=0)delete state.skillCooldowns[id];
 else state.skillCooldowns[id]=Math.min(left,600000);
});
if(typeof state.xp!=='number'||state.xp<0)state.xp=0;
/* Миграция старых сейвов: нерастраченные очки умений превращаются в золото, поле удаляется */
if(typeof state.skillPoints==='number'&&isFinite(state.skillPoints)&&state.skillPoints>0){
 const baseCredits=(typeof state.credits==='number'&&state.credits>=0)?state.credits:50;
 state.credits=baseCredits+Math.min(500,Math.floor(state.skillPoints))*25;
}
delete state.skillPoints;
if(typeof state.freePoints!=='number'||state.freePoints<0)state.freePoints=0;
if(typeof state.credits!=='number'||state.credits<0)state.credits=50;
if(typeof state.currentHp!=='number'||!isFinite(state.currentHp)||state.currentHp<0)state.currentHp=BASE_PARAMS.maxHp;
else if(prevVersion<11)state.currentHp=state.currentHp*5; /* база HP 20 → 100: старые сейвы масштабируются ×5 */
if(typeof state.wins!=='number')state.wins=0;
if(typeof state.fights!=='number')state.fights=0;
if(typeof state.arenaWins!=='number'||!isFinite(state.arenaWins)||state.arenaWins<0)state.arenaWins=0;
else state.arenaWins=Math.floor(state.arenaWins);
if(typeof state.created!=='boolean')state.created=false;
if(typeof state.nick!=='string'||!state.nick)state.nick='Странник';
state.lang=(typeof uiLang!=='undefined')?uiLang:(state.lang==='en'?'en':'ru');
try{const maxHpNow=calcDerivedStats(state.baseStats,state.equipped).maxHp;if(maxHpNow>0&&state.currentHp>maxHpNow)state.currentHp=maxHpNow;}catch(e){}
state.version=SAVE_VERSION;
}
