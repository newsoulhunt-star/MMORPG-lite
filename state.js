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
 credits:50,wins:0,fights:0,
 nick:'Странник',
 race:'human',gender:'male',
 classId:'warrior',profession:null,profession2:null,level:1,xp:0,
 gauge:0,talents:TALENT_SLOT_LEVELS.map(()=>null),
 autoPotion:{enabled:false,threshold:35},
 baseStats:getDefaultBaseStats(),freePoints:10,currentHp:BASE_PARAMS.maxHp,
equipped:getDefaultEquipped(),
braceletSockets:[],
inventory:JSON.parse(JSON.stringify(STARTER_ITEMS)),
materials:(()=>{const m={};Object.keys(MATERIALS).forEach(k=>{m[k]=0});return m})(),
skills:getDefaultSkills(),
miningSkill:{level:1,xp:0},
bossCooldown:{},
skillCooldowns:{},
quests:getDefaultQuests(),
skillQueue:[null,null,null,null],
mayorLetterSeen:false,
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
try{state.version=SAVE_VERSION;localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch(e){}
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
const LEGACY_WEAPON_MAP={
sword_rusty:'ng_1',copper_sword:'ng_1',dagger_common:'ng_1',boar_fang_blade:'ng_1',
iron_sword:'ng_2',greataxe_common:'ng_2',mithril_blade:'ng_3',dragon_flame_blade:'ng_3',
ng_sword_low:'ng_1',ng_sword_mid:'ng_2',ng_sword_top:'ng_3',
ng_staff_low:'ng_1',ng_staff_mid:'ng_2',ng_staff_top:'ng_3',
helmet_leather:'ng_16',armor_tunic:'ng_17',boots_simple:'ng_20'
};
const LEGACY_REMOVED_IDS=['shield_wood','steel_shield','bear_shield'];
const ITEM_PRIMARY_KEYS=['str','agi','end','int','wis','spr','luk'];
const ITEM_PCT_KEYS=['pAtkPct','mAtkPct','pDefPct','atkSpdPct','castSpdPct','critPowerPct','mDefPct','pveDmgPct','pveDmgTakenReduction','critDmgTakenReduction','evasion','debuffResist'];
const ITEM_STAT_KEYS=['pAtk','mAtk','pDef','mDef','hp'].concat(ITEM_PRIMARY_KEYS,ITEM_PCT_KEYS,['maxMp','critRating','critPower','critResist','pPen','mPen','lifesteal','dmgTakenReduction','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','speedMult','twoHanded','heal','sockets']);
const ITEM_LEGACY_KEYS=['desc','armHead','armChest','armBelly','armLegs','dmgMin','dmgMax','crit','critRate','acrit','dodge','adodge'];
function itemRound(v){return Math.round(v*100)/100}
/* Единый расчёт фактических статов предмета (понимает и legacy-поля старых сейвов) */
function getItemStats(item){
 const s={};
 if(!item||typeof item!=='object')return s;
 const n=k=>typeof item[k]==='number'&&isFinite(item[k])?item[k]:0;
 const put=(k,v)=>{if(!v)return;s[k]=itemRound((s[k]||0)+v)};
 put('pAtk',n('pAtk')+(n('dmgMin')+n('dmgMax'))/2);
 put('mAtk',n('mAtk'));
 put('pDef',n('pDef')+n('armHead')+n('armChest')+n('armBelly')+n('armLegs'));
 put('mDef',n('mDef'));
 put('hp',n('hp'));
 ITEM_PRIMARY_KEYS.forEach(k=>put(k,n(k)));
 put('critRating',n('critRating')+n('critRate')+n('crit')*10);
 put('critResist',n('critResist')+n('acrit'));
 ITEM_STAT_KEYS.forEach(k=>{
  if(k==='pAtk'||k==='mAtk'||k==='pDef'||k==='mDef'||k==='hp'||k==='critRating'||k==='critResist'||k==='speedMult'||k==='twoHanded'||ITEM_PRIMARY_KEYS.indexOf(k)>=0)return;
  put(k,n(k));
 });
 if(n('speedMult'))s.speedMult=n('speedMult');
 if(item.twoHanded===true)s.twoHanded=true;
 return s;
}
function normalizeGrade(grade){
 if(typeof grade!=='string'||!grade.trim())return null;
 const k=grade.trim().toUpperCase();
 return Object.prototype.hasOwnProperty.call(GRADE_LEVELS,k)?k:null;
}
function getItemGrade(item){
 if(!item)return null;
 if(typeof item==='string')return normalizeGrade(item);
 return normalizeGrade(item.grade);
}
function isItemGradeLocked(item,level){
 const g=getItemGrade(item);
 if(!g)return false;
 const req=GRADE_LEVELS[g]||0;
 if(req<=0)return false;
 const lv=typeof level==='number'?level:(typeof getPlayerLevel==='function'?getPlayerLevel():(state&&state.level)||1);
 return lv<req;
}
function itemGradePrefix(item){
 const g=getItemGrade(item);
 return g?'['+g+'] ':'';
}
function itemDisplayName(item){
 if(!item)return '';
 return itemGradePrefix(item)+tr(item.name||'');
}
function getOfferGrade(offer){
 if(!offer)return null;
 return getItemGrade(offer.item||offer);
}
function offerDisplayName(offer){
 if(!offer)return '';
 const g=getOfferGrade(offer);
 return (g?'['+g+'] ':'')+tr(offer.name||'');
}
function itemGradeBadgeHtml(grade){
 const g=normalizeGrade(grade);
 return g?'<span class="grade-badge grade-'+g.toLowerCase()+'">'+g+'</span>':'';
}
function iconWithGradeHtml(icon,grade,iconClass){
 const inner='<span'+(iconClass?' class="'+iconClass+'"':'')+'>'+(icon||'')+'</span>';
 const badge=itemGradeBadgeHtml(grade);
 return badge?'<span class="icon-grade-wrap">'+inner+badge+'</span>':inner;
}
function itemIconHtml(item,iconClass){
 return iconWithGradeHtml(item&&item.icon,getItemGrade(item),iconClass);
}
/* ============ ЕДИНЫЙ ПОРЯДОК ПРЕДМЕТОВ В ТОРГОВЛЕ И КРАФТЕ ============ */
const TRADE_TYPE_ORDER=['light','heavy','robe','weapon','jewelry','other'];
function getTradeSortItem(entry){
 return entry&&entry.item&&typeof entry.item==='object'?entry.item:entry;
}
function getItemTradeType(entry){
 const item=getTradeSortItem(entry);
 if(!item||typeof item!=='object')return 'other';
 if(item.weaponType||item.slot==='weapon1'||item.slot==='weapon2'||(typeof isShieldItem==='function'&&isShieldItem(item)))return 'weapon';
 if(typeof isArmorItem==='function'&&isArmorItem(item)){
  const at=getArmorType(item);
  if(at==='heavy')return 'heavy';
  if(at==='magic')return 'robe';
  return 'light';
 }
 const slot=item.slot;
 if(['ring','ring1','ring2','earring','earring1','earring2','amulet','bracelet','talisman'].indexOf(slot)>=0)return 'jewelry';
 return 'other';
}
function getTradeTypeRank(entry){
 const idx=TRADE_TYPE_ORDER.indexOf(getItemTradeType(entry));
 return idx>=0?idx:TRADE_TYPE_ORDER.length;
}
function getTradeGradeRank(entry){
 const item=getTradeSortItem(entry);
 const grade=getItemGrade(item);
 if(!grade)return -1;
 const idx=typeof ITEM_GRADES!=='undefined'?ITEM_GRADES.indexOf(grade):-1;
 return idx>=0?idx:(typeof ITEM_GRADES!=='undefined'?ITEM_GRADES.length:99);
}
function compareTradeItems(a,b){
 const ta=getTradeTypeRank(a),tb=getTradeTypeRank(b);
 if(ta!==tb)return ta-tb;
 return getTradeGradeRank(a)-getTradeGradeRank(b);
}
/* ============ ЗАТОЧКА: ХЕЛПЕРЫ ПРЕДМЕТОВ ============ */
let ENCHANT_UID_SEQ=0;
function makeItemUid(){
 ENCHANT_UID_SEQ++;
 return 'u'+Date.now().toString(36)+'_'+ENCHANT_UID_SEQ.toString(36)+'_'+Math.floor(Math.random()*46656).toString(36);
}
function getEnchantKind(item){
 if(!item||typeof item!=='object')return null;
 if(typeof isStackDefId==='function'&&isStackDefId(item.id))return null;
 const slot=item.slot;
 if(isArmorItem(item))return 'armor';
 if(slot==='weapon1'||slot==='weapon2'||item.weaponType)return 'weapon';
 if(['ring','ring1','ring2','earring','earring1','earring2','amulet','bracelet'].indexOf(slot)>=0)return 'jewelry';
 return null;
}
function isEquipmentItem(item){return !!getEnchantKind(item)}
function isEnchantableGrade(item){const g=getItemGrade(item);return !!(g&&Object.prototype.hasOwnProperty.call(ENCHANT_WEAPON_STEP,g))}
function getEnchantLevel(item){
 const n=Math.floor(Number(item&&item.enchant)||0);
 return Math.max(0,Math.min(ENCHANT_MAX,isFinite(n)?n:0));
}
function isEnchantSafeGrade(grade){return ENCHANT_SAFE_GRADES.indexOf(normalizeGrade(grade))>=0}
function isEnchantRiskyGrade(grade){return ENCHANT_RISKY_GRADES.indexOf(normalizeGrade(grade))>=0}
function getEnchantStep(item){
 const kind=getEnchantKind(item);
 if(kind!=='weapon')return 0;
 const grade=getItemGrade(item)||'NG';
 let step=ENCHANT_WEAPON_STEP[grade]||ENCHANT_WEAPON_STEP.NG;
 if(item.twoHanded===true||getWeaponType(item)==='bow')step=Math.ceil(step*ENCHANT_TWO_HANDED_MULT-1e-9);
 return step;
}
/* Базовый прирост статов от уровня заточки (без пороговых бонусов) */
function getEnchantFlatStats(item){
 const kind=getEnchantKind(item);
 const lvl=getEnchantLevel(item);
 if(!kind||lvl<=0)return {};
 const low=Math.min(lvl,3),high=Math.max(0,lvl-3);
 if(kind==='weapon'){
  const step=getEnchantStep(item);
  const gain=step*low+step*2*high;
  return gain?{pAtk:gain,mAtk:gain}:{};
 }
 if(kind==='armor'){
  const gain=ENCHANT_ARMOR_BASE_STEP*low+ENCHANT_ARMOR_HIGH_STEP*high;
  return gain?{pDef:gain}:{};
 }
 if(kind==='jewelry'){
  const gain=ENCHANT_ARMOR_BASE_STEP*low+ENCHANT_ARMOR_HIGH_STEP*high;
  return gain?{mDef:gain}:{};
 }
 return {};
}
function getEnchantBonusTier(item,tierLevel){
 const grade=getItemGrade(item);
 if(!grade||grade==='NG')return null;
 const kind=getEnchantKind(item);
 if(!kind)return null;
 const table=ENCHANT_BONUSES[kind];
 if(!table)return null;
 const row=(grade==='B'||grade==='A')?table.BA:(table.CD||null);
 if(!row)return null;
 return row;
}
/* Суммарные пороговые бонусы +4…+lvl (кумулятивно) */
function getEnchantThresholdBonuses(item,lvl){
 const kind=getEnchantKind(item);
 if(!kind)return {};
 const target=lvl!=null?Math.max(0,Math.min(ENCHANT_MAX,Math.floor(Number(lvl)||0))):getEnchantLevel(item);
 if(target<4)return {};
 const tier=getEnchantBonusTier(item);
 if(!tier)return {};
 const out={};
 for(let t=4;t<=Math.min(ENCHANT_MAX,target);t++){
  const b=tier[t];
  if(!b)continue;
  Object.keys(b).forEach(k=>{out[k]=(out[k]||0)+(Number(b[k])||0)});
 }
 return out;
}
function getEnchantChance(item){
 const kind=getEnchantKind(item);
 if(!kind)return 0;
 const cur=getEnchantLevel(item);
 if(cur>=ENCHANT_MAX)return 0;
 const next=cur+1;
 if(next<=3)return 100;
 const grade=getItemGrade(item);
 if(isEnchantRiskyGrade(grade)&&kind==='armor'&&item.slot==='armor'&&next===4)return 100;
 const row=ENCHANT_CHANCES[kind];
 return row&&typeof row[next]==='number'?row[next]:0;
}
function willEnchantDestroy(item){
 if(!item)return false;
 const grade=getItemGrade(item);
 if(!isEnchantRiskyGrade(grade))return false;
 const next=getEnchantLevel(item)+1;
 if(next<ENCHANT_DESTROY_FROM||next>ENCHANT_MAX)return false;
 /* Гарантированные попытки (100%, включая полный доспех +4) не могут провалиться */
 return getEnchantChance(item)<100;
}
function getEnchantScrollId(item){
 const kind=getEnchantKind(item);
 const grade=getItemGrade(item);
 if(!kind||!grade||!isEnchantableGrade(item))return null;
 const lower=grade.toLowerCase();
 return 'scroll_'+lower+'_'+(kind==='weapon'?'weapon':'armor');
}
function getEnchantScrollCount(item){
 const id=getEnchantScrollId(item);
 if(!id||!Array.isArray(state.inventory))return 0;
 let total=0;
 state.inventory.forEach(it=>{if(it&&it.id===id&&isStackDefId(id))total+=Math.max(0,Math.floor(Number(it.count)||1))});
 return total;
}
function getEnchantCrystalId(grade){
 const g=normalizeGrade(grade);
 if(g==='B')return 'crystal_b';
 if(g==='A')return 'crystal_a';
 return null;
}
function getEnchantDestroyCrystalQty(item){
 return 2+getEnchantLevel(item);
}
function getEnchantStatGainAt(item,lvl){
 const copy=Object.assign({},item,{enchant:lvl});
 return getEnchantFlatStats(copy);
}
function getEffectiveItemStats(item){
 const base=getItemStats(item);
 const flat=getEnchantFlatStats(item);
 const bonus=getEnchantThresholdBonuses(item);
 [flat,bonus].forEach(src=>Object.keys(src).forEach(k=>{base[k]=(base[k]||0)+src[k]}));
 return base;
}
function addStackToInventory(id,count){
 if(!state||!Array.isArray(state.inventory))return null;
 if(typeof isStackDefId!=='function'||!isStackDefId(id))return null;
 const qty=Math.max(1,Math.floor(Number(count)||1));
 const existing=state.inventory.find(it=>it&&it.id===id&&isStackDefId(it.id));
 if(existing){existing.count=Math.max(1,Math.floor(Number(existing.count)||1))+qty;return existing}
 const def=getStackDef(id);
 if(!def)return null;
 const it=makeStackItem(id,qty);
 state.inventory.push(it);
 return it;
}
function removeStackFromInventory(id,count){
 if(!state||!Array.isArray(state.inventory))return 0;
 const need=Math.max(0,Math.floor(Number(count)||0));
 if(!need)return 0;
 let left=need;
 for(let i=state.inventory.length-1;i>=0&&left>0;i--){
  const it=state.inventory[i];
  if(!it||it.id!==id||!isStackDefId(id))continue;
  const have=Math.max(1,Math.floor(Number(it.count)||1));
  const take=Math.min(have,left);
  left-=take;
  if(take>=have)state.inventory.splice(i,1);
  else it.count=have-take;
 }
 return need-left;
}
function getEnchantScrollChanceText(item){return getEnchantChance(item)+'%'}
function normalizeItem(item){
 if(!item||typeof item!=='object')return item;
 if(typeof isStackDefId==='function'&&isStackDefId(item.id)){
  const def=getStackDef(item.id);
  if(def){
   item.id=def.id;item.name=def.name;item.nameEn=def.nameEn;item.icon=def.icon;item.slot=def.slot;item.grade=def.grade;
   item.stackable=true;item.count=Math.max(1,Math.floor(Number(item.count)||1));
   if(def.sellPrice!=null)item.sellPrice=def.sellPrice;
   if(!item.desc)item.desc=def.desc;
   if(!item.descEn)item.descEn=def.descEn;
  }
  return item;
 }
 const stats=getItemStats(item);
 ITEM_STAT_KEYS.forEach(k=>{delete item[k]});
 ITEM_LEGACY_KEYS.forEach(k=>{delete item[k]});
 Object.assign(item,stats);
 const at=getArmorType(item);
 if(at)item.armorType=at;
 const gr=normalizeGrade(item.grade);
 if(gr)item.grade=gr;
 if(isEquipmentItem(item)){
  const n=Math.floor(Number(item.enchant)||0);
  item.enchant=(isFinite(n)&&n>0)?Math.min(ENCHANT_MAX,n):0;
  if(!item.uid)item.uid=makeItemUid();
 } else if(item.enchant!==undefined){
  delete item.enchant;
 }
 return item;
}
function getItemBaseId(item){return item&&item.id?String(item.baseId||item.id).replace(/_exc$/,''):''}
/* Удалённые старые оружия заменяются ближайшим NG-предметом каталога, старые щиты убираются */
function migrateLegacyItem(it){
 if(!it||!it.id)return it;
 if(LEGACY_REMOVED_IDS.indexOf(it.id)>=0)return null;
 const mapped=LEGACY_WEAPON_MAP[it.id];
 if(mapped&&NG_CATALOG[mapped])return JSON.parse(JSON.stringify(NG_CATALOG[mapped]));
 return normalizeItem(it);
}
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
if(!state.quests||typeof state.quests!=='object')state.quests=getDefaultQuests();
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
ALL_SLOTS.forEach(s=>{
 const it=state.equipped[s];
 if(it&&(isItemGradeLocked(it,state.level)||!isSlotUnlocked(s,state.level,state.profession))){
  state.inventory.push(it);
  state.equipped[s]=null;
  if(s==='bracelet')state.braceletSockets=[];
 }
});
if(!Array.isArray(state.braceletSockets))state.braceletSockets=[];
const br=state.equipped.bracelet;
const socketCount=(br&&br.sockets)?br.sockets:0;
state.braceletSockets=state.braceletSockets.slice(0,socketCount);
while(state.braceletSockets.length<socketCount)state.braceletSockets.push(null);
if(typeof state.mayorLetterSeen!=='boolean')state.mayorLetterSeen=false;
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
if(typeof state.created!=='boolean')state.created=false;
if(typeof state.nick!=='string'||!state.nick)state.nick='Странник';
state.lang=(typeof uiLang!=='undefined')?uiLang:(state.lang==='en'?'en':'ru');
try{const maxHpNow=calcDerivedStats(state.baseStats,state.equipped).maxHp;if(maxHpNow>0&&state.currentHp>maxHpNow)state.currentHp=maxHpNow;}catch(e){}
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
let shopVendor='wonder';
let shopTab='consumables';
let craftNpc='crafter';
let craftRecipeSelected=null;
let invSubTab='gear';
let invSelected=null;
let enchantSelected=null;
let miningCooldownUntil=0;
let forestTimer=null;
let huntZone='forest';
let creationClass=null;
let creationRace='human';
let creationGender='male';
let creationNick='';
let creationTempStats=getDefaultBaseStats();
let creationTempFree=10;
const TICK_MS=200;
const FOREST_RESPAWN_DELAY_MS=800;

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
 pAtkPct:0,pDefPct:0,mAtkPct:0,mDefPct:0,atkSpdPct:0,castSpdPct:0,pveDmgPct:0};
function applyStats(s){
 if(!s)return;
 ITEM_PRIMARY_KEYS.forEach(k=>{b[k]+=s[k]||0});
 b.hp+=s.hp||0;
 b.maxMp+=s.maxMp||0;
 b.atkFlat+=s.pAtk||0;b.mAtkFlat+=s.mAtk||0;
 b.pDefFlat+=s.pDef||0;b.mDefFlat+=s.mDef||0;
 b.critRating+=s.critRating||0;
 b.critResist+=s.critResist||0;
 b.critPower+=s.critPower||0;
 b.pPen+=s.pPen||0;b.mPen+=s.mPen||0;
 b.dmgTakenReduction=1-(1-b.dmgTakenReduction)*(1-Math.max(0,Math.min(0.9,s.dmgTakenReduction||0)));
 b.pveDmgTakenReduction+=s.pveDmgTakenReduction||0;
 b.critDmgTakenReduction+=s.critDmgTakenReduction||0;
 b.evasion+=s.evasion||0;
 b.lifesteal+=s.lifesteal||0;
 b.physSkillPower*=1+(s.physSkillPower||0);b.magSkillPower*=1+(s.magSkillPower||0);
 b.physCdMult*=1-Math.max(0,Math.min(0.9,s.physCdRed||0));
 b.magCdMult*=1-Math.max(0,Math.min(0.9,s.magCdRed||0));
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
 sentenceKeepsMark:false,sentenceKeepMarkMs:0,ultTriggersBleedTick:false
};
/* Парное владение: два одноручных оружия работают только с подходящей изученной пассивкой (тип оружия проверяется) */
const unlockedEq=getUnlockedEquipped(equippedObj);
const dualWield=isDualWieldActive(equippedObj,classId,skills);
const dualPassive=getDualWieldPassiveForItems(unlockedEq,classId,skills);
const w2IsOffhandWeapon=!!(unlockedEq.weapon2&&isOneHandedWeapon(unlockedEq.weapon2));
if(equippedObj){
Object.entries(unlockedEq).forEach(([slot,item])=>{
 if(!item)return;
 if(dualWield&&(slot==='weapon1'||slot==='weapon2'))return;
 /* Одноручное оружие в левой руке без подходящей пассивки не даёт статов */
 if(slot==='weapon2'&&w2IsOffhandWeapon&&unlockedEq.weapon1)return;
 if(slot==='bracelet'&&item.sockets){
  state.braceletSockets.forEach(tid=>{
   if(!tid)return;
   const t=state.inventory.find(it=>it.id===tid);
   if(t){applyItem(t);applyEnchant(t)}
  });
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
 });
}
/* Таланты 2-й профессии: 6 слотов, бонусы и механики выбранных талантов */
if(typeof state!=='undefined'&&state&&Array.isArray(state.talents)&&isTalentsUnlocked()){
 const ADD_MECH=['firstStrikeBleedPct','firstStrikeBleedMs','bleedStackPct','bleedMaxStacks','critAppliesBleedPct','critAppliesBleedMs','ultExecuteThresholdBonus','ultKillGauge','ultKillCdRedSec','critVsMarked','markDefPen','ambushDmgPct','ambushCdRedSec','bleedTickHealPct','bleedTickGauge','finisherTriggerPct','finisherMarkMs','finisherBleedPct','finisherBleedMs','defEvasionBonus','defCdRedSec','critHealPct','overhealShieldPct','killHealPct','killGauge','killCdRedSec','critCdRedSec','critBonusVsMarkedBleedCdRedSec','critBonusVsMarkedBleedGauge','deathMarkExplodePct','deathMarkSpreadMs','sentenceKeepMarkMs'];
 const FLAG_MECH=['firstStrikeCrit','ambushGrantsNextCrit','dotCanCrit','defEmpowerCrit','killGrantsNextCrit','sentenceKeepsMark','ultTriggersBleedTick'];
 state.talents.forEach(id=>{
  const t=id&&getTalentDef(id);
  if(!t)return;
  if(t.bonuses)applyStats(t.bonuses);
  if(t.markDurationMult)mech.markDurationMult*=t.markDurationMult;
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
const hpRegen=BASE_PARAMS.hpRegen*healingEff;
const mpRegen=(typeof BASE_MP_REGEN==='number'?BASE_MP_REGEN:0.25)*healingEff;
const pDefPct=pDef/(pDef+500)*100;
const mDefPct=mDef/(mDef+500)*100;
const pveDmgPct=Math.max(0,b.pveDmgPct);
const pveDmgTakenReduction=Math.max(0,Math.min(0.9,b.pveDmgTakenReduction));
const critDmgTakenReduction=Math.max(0,Math.min(0.9,b.critDmgTakenReduction));
const evasion=Math.max(0,Math.min(0.5,b.evasion));
return {stats:st,maxHp,maxMp,hpRegen,mpRegen,pAtk,pAtkPct:b.pAtkPct,mAtk,pDef,mDef,pDefPct,mDefPct,atkSpd,castSpd,critRate,critChance,critPower,critResist:b.critResist,pPen,mPen,physSkillPower,magSkillPower,physCdRed,magCdRed,doubleAttackChance,doubleCastChance,healingEff,buffDuration,buffDurationFlat,buffEffect,debuffResist,dropChanceBonus,dropChanceMult,enchantChanceMult,dmgTakenReduction:b.dmgTakenReduction,lifesteal:b.lifesteal,dotPower:b.dotPower,gaugeGainMult:b.gaugeGainMult,pveDmgPct,pveDmgTakenReduction,critDmgTakenReduction,evasion,weaponCritMult,weaponSpeed,mechanics:mech};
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
/* Авто-описания предметов: строки строятся строго из фактических статов (без скрытых бонусов) */
function itemLang(lang){return (lang||(typeof uiLang!=='undefined'?uiLang:'ru'))==='en'?'en':'ru'}
function itemNum(v){return String(Math.round(v*100)/100)}
function itemPct(v){return itemNum(v*100)+'%'}
function itemStatLine(key,v,lang){
 const en=lang==='en';
 switch(key){
 case 'pAtk':return (en?'P. Attack: +':'Ф. атака: +')+itemNum(v);
 case 'mAtk':return (en?'M. Attack: +':'М. атака: +')+itemNum(v);
 case 'pDef':return (en?'P. Defense: +':'Ф. защита: +')+itemNum(v);
 case 'mDef':return (en?'M. Defense: +':'М. защита: +')+itemNum(v);
 case 'hp':return 'HP: +'+itemNum(v);
 case 'str':return (en?'STR: +':'СИЛ: +')+itemNum(v);
 case 'agi':return (en?'AGI: +':'ЛВК: +')+itemNum(v);
 case 'end':return (en?'END: +':'ВЫН: +')+itemNum(v);
 case 'int':return (en?'INT: +':'ИНТ: +')+itemNum(v);
 case 'wis':return (en?'WIS: +':'МДР: +')+itemNum(v);
 case 'spr':return (en?'SPR: +':'ДУХ: +')+itemNum(v);
 case 'luk':return (en?'LUK: +':'УДЧ: +')+itemNum(v);
 case 'critRating':return (en?'Crit Rating: +':'Рейтинг крита: +')+itemNum(v)+' (+'+itemNum(v/10)+'%)';
 case 'critPower':return (en?'Crit Power: +':'Сила крита: +')+itemNum(v);
 case 'critPowerPct':return (en?'Crit Power: +':'Сила крита: +')+itemPct(v);
 case 'critResist':return (en?'Crit Resist: +':'Сопротивление криту: +')+itemNum(v)+'%';
 case 'pPen':return (en?'P. Penetration: +':'Ф. пробивание: +')+itemNum(v)+'%';
 case 'mPen':return (en?'M. Penetration: +':'М. пробивание: +')+itemNum(v)+'%';
 case 'lifesteal':return (en?'Lifesteal: +':'Вампиризм: +')+itemPct(v);
 case 'dmgTakenReduction':return (en?'Damage Reduction: +':'Снижение урона: +')+itemPct(v);
 case 'physSkillPower':return (en?'Phys. Skill Power: +':'Мощность физ. умений: +')+itemPct(v);
 case 'magSkillPower':return (en?'Magic Skill Power: +':'Мощность маг. умений: +')+itemPct(v);
 case 'physCdRed':return (en?'Phys. Cooldown Reduction: +':'Снижение КД физ. умений: +')+itemPct(v);
 case 'magCdRed':return (en?'Magic Cooldown Reduction: +':'Снижение КД маг. умений: +')+itemPct(v);
 case 'healingEff':return (en?'Healing Effect: +':'Эффект лечения: +')+itemPct(v);
 case 'debuffResist':return (en?'Debuff Resist: +':'Сопрот. дебаффам: +')+itemPct(v);
 case 'maxMp':return (en?'Max MP: +':'Макс. MP: +')+itemNum(v);
 case 'baseMaxMp':return (en?'Max MP: +':'Макс. MP: +')+itemNum(v);
 case 'pveDmgPct':return (en?'PvE Damage: +':'Урон PvE: +')+itemPct(v);
 case 'pveDmgTakenReduction':return (en?'PvE Damage Taken: −':'Получаемый урон PvE: −')+itemPct(v);
 case 'critDmgTakenReduction':return (en?'Crit Damage Taken: −':'Получаемый крит-урон: −')+itemPct(v);
 case 'evasion':return (en?'Evasion: +':'Уклонение: +')+itemPct(v);
 case 'mDefPct':return (en?'M. Defense: +':'М. защита: +')+itemPct(v);
 case 'buffDuration':return (en?'Buff Duration: +':'Длительность баффов: +')+itemPct(v);
 case 'buffDurationFlat':return (en?'Buff Duration: +':'Длительность баффов: +')+itemNum(v)+(en?' s':' с');
 case 'buffEffect':return (en?'Buff Effect: +':'Эффект баффов: +')+itemPct(v);
 case 'dropChance':return (en?'Drop Chance: +':'Шанс дропа: +')+itemPct(v);
 case 'enchantChance':return (en?'Enchant Chance: +':'Шанс заточки: +')+itemPct(v);
 case 'doubleAttackChance':return (en?'Double Attack Chance: +':'Шанс дабл-атаки: +')+itemPct(v);
 case 'doubleCastChance':return (en?'Double Cast Chance: +':'Шанс двойного каста: +')+itemPct(v);
 case 'dotPower':return (en?'DoT Damage: +':'Урон периодических эффектов: +')+itemPct(v);
 case 'gaugeGainMult':return (en?'Gauge Gain: +':'Заряд шкалы: +')+itemPct(v);
 case 'speedMult':return (en?'Weapon speed: ×':'Скорость оружия: ×')+v.toFixed(2);
 case 'heal':return en?('Restores '+itemNum(v)+' HP.'):('Восстанавливает '+itemNum(v)+' HP.');
 case 'sockets':return (en?'Talisman sockets: ':'Гнёзд под талисманы: ')+itemNum(v);
 case 'pAtkPct':return (en?'P. Attack: +':'Ф. атака: +')+itemPct(v);
 case 'pDefPct':return (en?'P. Defense: +':'Ф. защита: +')+itemPct(v);
 case 'mAtkPct':return (en?'M. Attack: +':'М. атака: +')+itemPct(v);
 case 'atkSpdPct':return (en?'Attack Speed: +':'Скорость атаки: +')+itemPct(v);
 case 'castSpdPct':return (en?'Cast Speed: +':'Скорость каста: +')+itemPct(v);
 }
 return '';
}
const ITEM_DESC_ORDER=['pAtk','mAtk','pDef','mDef','hp','maxMp','str','agi','end','int','wis','spr','luk','critRating','critPower','critPowerPct','critResist','pPen','mPen','lifesteal','dmgTakenReduction','pveDmgTakenReduction','critDmgTakenReduction','evasion','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','debuffResist','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','speedMult','heal','sockets','pAtkPct','pDefPct','mDefPct','mAtkPct','atkSpdPct','castSpdPct','pveDmgPct'];
function itemBonusLines(stats,lang){
 const out=[];
 ITEM_DESC_ORDER.forEach(k=>{if(typeof stats[k]==='number'&&stats[k]){const line=itemStatLine(k,stats[k],lang);if(line)out.push(line)}});
 return out;
}
function enchantBonusText(bonus,lang){
 if(!bonus||!Object.keys(bonus).length)return '';
 return itemBonusLines(bonus,lang).join(', ');
}
/* Строки тултипа заточки: активные бонусы текущего уровня и серый предпросмотр +4…+10 */
function describeEnchantLines(item,lang){
 const l=itemLang(lang);
 const kind=getEnchantKind(item);
 if(!kind)return [];
 const out=[];
 const lvl=getEnchantLevel(item);
 out.push({future:false,text:(l==='en'?'Enchant: +':'Заточка: +')+lvl+' / +'+ENCHANT_MAX});
 const flat=getEnchantFlatStats(item);
 itemBonusLines(flat,l).forEach(line=>out.push({future:false,text:(l==='en'?'Enchant bonus: ':'Бонус заточки: ')+line}));
 const tier=getEnchantBonusTier(item);
 if(tier){
  for(let t=4;t<=ENCHANT_MAX;t++){
   const b=tier[t];
   if(!b)continue;
   const text=enchantBonusText(b,l);
   if(!text)continue;
   const future=t>lvl;
   out.push({future:future,text:(future
    ?(l==='en'?'Future +':'Будущий +')
    :(l==='en'?'Threshold +':'Порог +'))+t+': '+text});
  }
 }
 return out;
}
function itemCoreLines(item,lang){
 const l=itemLang(lang);
 const stats=getItemStats(item);
  const lines=itemBonusLines(stats,l);
  const grade=getItemGrade(item);
  if(grade){
   const req=GRADE_LEVELS[grade]||0;
   lines.push(l==='en'?'Grade: '+grade+(req>0?' (requires level '+req+')':' (no level requirement)'):'Грейд: '+grade+(req>0?' (требуется уровень '+req+')':' (без ограничения по уровню)'));
  }
  const wt=getWeaponTypeDef(item);
  if(wt){
   const cm=typeof wt.critMult==='number'?wt.critMult:1;
   const sm=getWeaponTypeSpeedMult(item);
   lines.push((l==='en'?'Weapon type: ':'Тип оружия: ')+(l==='en'?wt.nameEn:wt.name)+' — '+(l==='en'?'crit chance ×':'шанс крита ×')+cm.toFixed(2)+(l==='en'?', attack speed ×':', скорость атаки ×')+sm.toFixed(2));
  }
  if(stats.twoHanded)lines.push(l==='en'?'Two-handed — blocks the Shield / Off-hand slot':'Двуручное — блокирует слот «Щит / левая рука»');
  const at=getArmorTypeDef(item);
  if(at)lines.push((l==='en'?'Armor type: ':'Тип доспеха: ')+(l==='en'?at.nameEn:at.name));
 if(item&&item.quality==='exceptional')lines.push(l==='en'?'Exceptional item: stats +20%.':'Исключительный предмет: характеристики +20%.');
 if(item&&item.setId&&SETS[item.setId]){
  const p=getSetProgress(item.setId);
  const set=p.set;
  lines.push((l==='en'?'Set “':'Сет «')+(l==='en'?set.nameEn:set.name)+'»: '+p.have+'/'+p.total);
  set.items.forEach(id=>{
   const piece=NG_CATALOG[id];
   lines.push((p.owned[id]?'✓ ':'• ')+(l==='en'?(piece?piece.nameEn:id):(piece?piece.name:id)));
  });
  const bonuses=itemBonusLines(set.bonuses||{},l);
  if(!bonuses.length)lines.push(l==='en'?'Set bonus: no transferable bonuses':'Бонус сета: нет переносимых бонусов');
  else bonuses.forEach(b=>lines.push((l==='en'?'Set bonus: ':'Бонус сета: ')+b+(p.active?(l==='en'?' [active]':' [активен]'):(l==='en'?' [requires full set]':' [нужен полный сет]'))));
 }
  return lines;
}
function describeItemLines(item,lang){
 const lines=itemCoreLines(item,lang);
 describeEnchantLines(item,lang).forEach(e=>lines.push(e.text));
 return lines;
}
function escapeItemHtml(line){return String(line).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function itemDescHtml(item,lang){
 let html=itemCoreLines(item,lang).map(line=>'<div>'+escapeItemHtml(line)+'</div>').join('');
 describeEnchantLines(item,lang).forEach(e=>{
  html+='<div'+(e.future?' class="enchant-future"':'')+'>'+escapeItemHtml(e.text)+'</div>';
 });
 return html;
}
function getItemSellPrice(item){
 if(item&&typeof isStackDefId==='function'&&isStackDefId(item.id)){
  const d=getStackDef(item.id);
  return Math.max(1,Math.floor(Number(item.sellPrice)||(d&&d.sellPrice)||5));
 }
 const s=getItemStats(item);
 let sum=(s.pAtk||0)*2+(s.mAtk||0)*2+(s.pDef||0)*2+(s.mDef||0)*2+(s.hp||0)*1.5+(s.critRating||0)+(s.critPower||0)+(s.critResist||0)*2+(s.pPen||0)*2+(s.mPen||0)*2;
 sum+=((s.lifesteal||0)+(s.dmgTakenReduction||0)+(s.physSkillPower||0)+(s.magSkillPower||0)+(s.physCdRed||0)+(s.magCdRed||0)+(s.healingEff||0)+(s.buffDuration||0)+(s.buffEffect||0)+(s.dropChance||0)+(s.enchantChance||0)+(s.doubleAttackChance||0)+(s.doubleCastChance||0)+(s.dotPower||0)+(s.gaugeGainMult||0))*40;
 sum+=(s.buffDurationFlat||0)*10+(s.heal||0)*1.2+(s.sockets||0)*25;
 return Math.max(5,Math.floor(sum));
}
function makeExceptionalItem(item){
 const out=JSON.parse(JSON.stringify(item));
 const stats=getItemStats(out);
 const baseId=getItemBaseId(out);
 const scaleKeys=['pAtk','mAtk','pDef','mDef','hp'].concat(ITEM_PRIMARY_KEYS,ITEM_PCT_KEYS,['critRating','critPower','critResist','pPen','mPen','lifesteal','dmgTakenReduction','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult']);
 ITEM_STAT_KEYS.forEach(k=>{delete out[k]});
 ITEM_LEGACY_KEYS.forEach(k=>{delete out[k]});
 scaleKeys.forEach(k=>{if(typeof stats[k]==='number'&&stats[k])stats[k]=Math.max(0.01,Math.round(stats[k]*1.2*100)/100)});
 Object.assign(out,stats);
 out.id=baseId+'_exc';out.baseId=baseId;out.quality='exceptional';
 out.name='✦ '+String(out.name||'').replace(/^✦ /,'').replace(/ \(искл\.\)$/,'')+' (искл.)';
 if(out.nameEn)out.nameEn='✦ '+String(out.nameEn).replace(/^✦ /,'').replace(/ \(exc\.\)$/,'')+' (exc.)';
 return out;
}
