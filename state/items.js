/* state/items.js — статы предметов, сортировка торговли, заточка и нормализация. */
const LEGACY_WEAPON_MAP={
sword_rusty:'ng_1',copper_sword:'ng_1',dagger_common:'ng_1',boar_fang_blade:'ng_1',
iron_sword:'ng_2',greataxe_common:'ng_2',mithril_blade:'ng_3',dragon_flame_blade:'ng_3',
ng_sword_low:'ng_1',ng_sword_mid:'ng_2',ng_sword_top:'ng_3',
ng_staff_low:'ng_1',ng_staff_mid:'ng_2',ng_staff_top:'ng_3',
helmet_leather:'ng_16',armor_tunic:'ng_17',boots_simple:'ng_20'
};
const LEGACY_REMOVED_IDS=['shield_wood','steel_shield','bear_shield'];
const ITEM_PRIMARY_KEYS=['str','agi','end','int','wis','spr','luk'];
const ITEM_PCT_KEYS=['pAtkPct','mAtkPct','pDefPct','atkSpdPct','castSpdPct','critPowerPct','mDefPct','pveDmgPct','pveDmgTakenReduction','critDmgTakenReduction','evasion','debuffResist','bonusXp','cdReductionPct','critChancePct'];
const ITEM_STAT_KEYS=Array.from(new Set(['pAtk','mAtk','pDef','mDef','hp'].concat(ITEM_PRIMARY_KEYS,ITEM_PCT_KEYS,['maxMp','critRating','critPower','critResist','pPen','mPen','lifesteal','dmgTakenReduction','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','speedMult','twoHanded','heal','sockets','bonusXp','potionHealFlat','cdReductionPct','allStats','hpRegenFlat','critChancePct'])));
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
 let k=grade.trim().toUpperCase();
 if(k==='MYSTIC')k='SPECIAL';
 return Object.prototype.hasOwnProperty.call(GRADE_LEVELS,k)?k:null;
}
function getItemGrade(item){
 if(!item)return null;
 if(typeof item==='string')return normalizeGrade(item);
 return normalizeGrade(item.grade);
}
function isItemGradeLocked(item,level){
 const g=getItemGrade(item);
 const customReq=(item&&typeof item==='object'&&typeof item.reqLevel==='number'&&item.reqLevel>0)?item.reqLevel:0;
 const req=customReq>0?customReq:(g?(GRADE_LEVELS[g]||0):0);
 if(req<=0)return false;
 const lv=typeof level==='number'?level:(typeof getPlayerLevel==='function'?getPlayerLevel():(state&&state.level)||1);
 return lv<req;
}
function itemGradePrefix(item){
 const g=getItemGrade(item);
 if(!g||g==='SPECIAL')return '';
 return '['+g+'] ';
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
 return (g&&g!=='SPECIAL'?'['+g+'] ':'')+tr(offer.name||'');
}
/* Названия ячеек в сетках торговли/крафта: без префикса [Грейд], он уже на иконке */
function itemCellName(item){
 return item?tr(item.name||''):'';
}
function offerCellName(offer){
 return offer?tr(offer.name||''):'';
}
function itemGradeBadgeHtml(grade){
 const g=normalizeGrade(grade);
 if(!g||g==='SPECIAL')return '';
 return '<span class="grade-badge grade-'+g.toLowerCase()+'">'+g+'</span>';
}
function itemEnchantBadgeHtml(enchant){
 const lvl=Math.max(0,Math.floor(Number(enchant)||0));
 return lvl>0?'<span class="icon-ench-badge">+'+lvl+'</span>':'';
}
function itemCountBadgeHtml(count){
 const n=Math.max(0,Math.floor(Number(count)||0));
 return n>0?'<span class="icon-count-badge">'+(n>999?'999+':n)+'</span>':'';
}
function getItemTier(item){
 if(!item||typeof item!=='object')return null;
 if(typeof isEquipmentItem==='function'&&!isEquipmentItem(item))return null;
 const grade=getItemGrade(item);
 if(grade==='SPECIAL')return 'special';
 if(!grade)return null;
 const tiers=typeof CATALOG_TIERS!=='undefined'?CATALOG_TIERS:['low','mid','top'];
 if(tiers.indexOf(item.tier)>=0)return item.tier;
 const baseId=(typeof getItemBaseId==='function'?getItemBaseId(item):'')||item.id;
 if(typeof NG_CATALOG!=='undefined'){
  const cat=NG_CATALOG[baseId]||NG_CATALOG[item.id];
  if(cat&&tiers.indexOf(cat.tier)>=0)return cat.tier;
 }
 /* Запасной вариант для предметов без tier: позиция в своём грейде/слоте (1-й low, 2-й mid, 3-й top). */
 const pool=typeof NG_ITEMS!=='undefined'?NG_ITEMS.filter(x=>x&&getItemGrade(x)===grade):[];
 const sameSlot=pool.filter(x=>x.slot===item.slot&&(!item.weaponType||x.weaponType===item.weaponType));
 const list=sameSlot.length?sameSlot:pool;
 const idx=list.findIndex(x=>x.id===item.id||(baseId&&x.id===baseId));
 if(idx>=0)return tiers[Math.min(tiers.length-1,idx)]||'low';
 return 'low';
}
/* Единый шаблон слота иконки: квадратная тёмная основа задаётся контейнером,
   грейд — в левом верхнем углу, заточка/количество — в правом нижнем,
   рамка tier-low/mid/top/special — класс на общей обёртке. */
function iconWithGradeHtml(icon,grade,iconClass,opts){
 opts=opts||{};
 const item=opts.item||null;
 const hasItem=!!(item&&typeof item==='object');
 const effectiveGrade=grade!=null?normalizeGrade(grade):(hasItem?getItemGrade(item):null);
 const tier=opts.tier||(hasItem?getItemTier(item):null);
 const inner='<span'+(iconClass?' class="'+iconClass+'"':'')+'>'+(icon||'')+'</span>';
 const badge=opts.badge===false?'':itemGradeBadgeHtml(effectiveGrade);
 const enchant=Math.max(0,Math.floor(Number(opts.enchant)||0));
 const enchHtml=itemEnchantBadgeHtml(enchant);
 const countHtml=!enchant?itemCountBadgeHtml(opts.count):'';
 const frameCls=tier?' tier-'+tier:'';
 if(!badge&&!enchHtml&&!countHtml&&!frameCls)return inner;
 return '<span class="icon-grade-wrap'+frameCls+'">'+inner+badge+enchHtml+countHtml+'</span>';
}
function itemIconHtml(item,iconClass,opts){
 opts=opts||{};
 const stack=!!(item&&typeof isStackDefId==='function'&&isStackDefId(item.id));
 let enchant=opts.enchant;
 if(enchant==null)enchant=(item&&!stack&&typeof getEnchantLevel==='function')?getEnchantLevel(item):0;
 const count=opts.count!=null?opts.count:(stack&&item&&item.count!=null?item.count:0);
 return iconWithGradeHtml(item&&item.icon,getItemGrade(item),iconClass,Object.assign({},opts,{item:item,enchant:enchant,count:count}));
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
 if(['ring','ring1','ring2','earring','earring1','earring2','amulet','bracelet','bracelet1','bracelet2','pendant','brooch','talisman','gem','agathion'].indexOf(slot)>=0)return 'jewelry';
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
 if(grade==='SPECIAL')return typeof ITEM_GRADES!=='undefined'?ITEM_GRADES.length+1:99;
 const idx=typeof ITEM_GRADES!=='undefined'?ITEM_GRADES.indexOf(grade):-1;
 return idx>=0?idx:(typeof ITEM_GRADES!=='undefined'?ITEM_GRADES.length:99);
}
function getTradeTierRank(entry){
 const item=getTradeSortItem(entry);
 const tier=item&&item.tier;
 if(typeof CATALOG_TIERS!=='undefined'&&CATALOG_TIERS.indexOf(tier)>=0)return CATALOG_TIERS.indexOf(tier);
 return 0;
}
function compareTradeItems(a,b){
 const ta=getTradeTypeRank(a),tb=getTradeTypeRank(b);
 if(ta!==tb)return ta-tb;
 const ga=getTradeGradeRank(a),gb=getTradeGradeRank(b);
 if(ga!==gb)return ga-gb;
 return getTradeTierRank(a)-getTradeTierRank(b);
}
/* ============ ФИЛЬТРЫ ТОРГОВЛИ И КРАФТА: КАТЕГОРИЯ → ПОДТИП → ГРЕЙД ============ */
const TRADE_CATEGORY_ORDER=['weapon','armor','jewelry','consumables'];
const TRADE_ARMOR_SUBTYPE_ORDER=['helmet','mask','crown','armor','pants','gloves','boots','belt','cloak','shoulders','shield'];
const TRADE_JEWELRY_SUBTYPE_ORDER=['ring','earring','amulet','bracelet','talisman','pendant','brooch','gem','agathion'];
const TRADE_CONSUMABLE_SUBTYPE_ORDER=['consumable','scroll'];
function getTradeCategory(entry){
 const item=getTradeSortItem(entry);
 const raw=entry||{};
 if(raw.type==='scroll'||raw.type==='material')return 'consumables';
 if(item&&(item.slot==='consumable'||item.slot==='scroll'||item.slot==='crystal'))return 'consumables';
 if(item&&typeof isShieldItem==='function'&&isShieldItem(item))return 'armor';
 const t=getItemTradeType(entry);
 if(t==='weapon')return 'weapon';
 if(t==='light'||t==='heavy'||t==='robe')return 'armor';
 if(t==='jewelry')return 'jewelry';
 if(item&&item.stackable)return 'consumables';
 return 'other';
}
function getTradeSubtype(entry){
 const item=getTradeSortItem(entry)||{};
 const cat=getTradeCategory(entry);
 if(cat==='weapon'){
  if(typeof getWeaponType==='function')return getWeaponType(item)||'weapon';
  return 'weapon';
 }
 if(cat==='armor'){
  if(typeof isShieldItem==='function'&&isShieldItem(item))return 'shield';
  return item.slot||'armor';
 }
 if(cat==='jewelry'){
  const slot=item.slot||'jewelry';
  if(slot==='ring'||slot==='ring1'||slot==='ring2')return 'ring';
  if(slot==='earring'||slot==='earring1'||slot==='earring2')return 'earring';
  if(slot==='amulet')return 'amulet';
  return slot;
 }
 if(cat==='consumables'){
  if(entry&&entry.type==='scroll')return 'scroll';
  if(item.slot==='consumable')return 'consumable';
  if(item.slot==='scroll'||item.slot==='crystal'||item.stackable)return 'scroll';
  return 'consumable';
 }
 return 'other';
}
function getJewelrySetDef(item){
 if(!item||typeof JEWELRY_CATALOG==='undefined')return null;
 const grade=item.grade||'',tier=item.tier||'';
 for(const g of JEWELRY_CATALOG){if(g.grade===grade&&g.tier===tier)return g}
 return null;
}
function tradeCategoryLabel(cat){
 if(cat==='all')return L('Все','All');
 if(cat==='weapon')return L('Оружие','Weapon');
 if(cat==='armor')return L('Броня','Armor');
 if(cat==='jewelry')return L('Аксессуары','Accessories');
 if(cat==='consumables')return L('Расходники','Consumables');
 return L('Прочее','Other');
}
function tradeSubtypeLabel(cat,sub){
 if(sub==='all')return L('Все','All');
 if(cat==='weapon'){
  const def=typeof WEAPON_TYPES!=='undefined'?WEAPON_TYPES[sub]:null;
  return def?L(def.name,def.nameEn):L('Оружие','Weapon');
 }
 if(cat==='armor'){
  const map={
   helmet:['Шлем','Helmet'],mask:['Маска','Mask'],crown:['Корона','Crown'],armor:['Нагрудник','Chest'],
   pants:['Штаны','Legs'],gloves:['Перчатки','Gloves'],boots:['Ботинки','Boots'],belt:['Пояс','Belt'],
   cloak:['Плащ','Cloak'],shoulders:['Наплечники','Shoulders'],shield:['Щит','Shield']
  };
  const p=map[sub]||[sub,sub];return L(p[0],p[1]);
 }
 if(cat==='jewelry'){
  if(sub==='ring')return L('Кольца','Rings');
  if(sub==='earring')return L('Серьги','Earrings');
  if(sub==='amulet')return L('Ожерелья','Necklaces');
  if(sub==='bracelet')return L('Браслеты','Bracelets');
  if(sub==='talisman')return L('Талисманы','Talismans');
  if(sub==='pendant')return L('Подвески','Pendants');
  if(sub==='brooch')return L('Броши','Brooches');
  if(sub==='gem')return L('Камни','Gems');
  if(sub==='agathion')return L('Агатионы','Agathions');
  if(sub==='bracelet2')return L('Браслеты (II)','Bracelets II');
  return sub;
 }
 if(cat==='consumables'){
  if(sub==='scroll')return L('Свитки','Scrolls');
  if(sub==='consumable')return L('Настойки','Tonics');
  return L('Прочее','Other');
 }
 return sub;
}
function sortTradeSubtypes(cat,list){
 let order=null;
 if(cat==='weapon'&&typeof WEAPON_TYPES!=='undefined')order=Object.keys(WEAPON_TYPES);
 else if(cat==='armor')order=TRADE_ARMOR_SUBTYPE_ORDER;
 else if(cat==='jewelry')order=TRADE_JEWELRY_SUBTYPE_ORDER;
 else if(cat==='consumables')order=TRADE_CONSUMABLE_SUBTYPE_ORDER;
 if(!order)return list.slice();
 const rank=v=>{const i=order.indexOf(v);return i>=0?i:order.length;};
 return list.slice().sort((a,b)=>rank(a)-rank(b));
}
function normalizeTradeFilters(filters,entries){
 const list=Array.isArray(entries)?entries:[];
 if(!filters||typeof filters!=='object')filters={category:'all',subtype:'all',grade:'all'};
 const categories=TRADE_CATEGORY_ORDER.filter(c=>list.some(e=>getTradeCategory(e)===c));
 if(list.some(e=>getTradeCategory(e)==='other'))categories.push('other');
 if(!filters.category||filters.category==='all'||categories.indexOf(filters.category)<0)filters.category='all';
 const subtypeCategory=filters.category!=='all'?filters.category:(categories.length===1?categories[0]:null);
 let subtypes=[];
 if(subtypeCategory){
  const seen={};
  list.forEach(e=>{
   if(getTradeCategory(e)!==subtypeCategory)return;
   const s=getTradeSubtype(e);
   if(!seen[s]){seen[s]=1;subtypes.push(s);}
  });
  subtypes=sortTradeSubtypes(subtypeCategory,subtypes);
  if(!filters.subtype||filters.subtype==='all'||subtypes.indexOf(filters.subtype)<0)filters.subtype='all';
 }else filters.subtype='all';
 const base=list.filter(e=>(filters.category==='all'||getTradeCategory(e)===filters.category)&&(filters.subtype==='all'||getTradeSubtype(e)===filters.subtype));
 const gradeList=(typeof CATALOG_GRADES!=='undefined'?CATALOG_GRADES:ITEM_GRADES).filter(g=>base.some(e=>getOfferGrade(e)===g));
 if(base.some(e=>getOfferGrade(e)==='SPECIAL')&&gradeList.indexOf('SPECIAL')<0)gradeList.push('SPECIAL');
 if(!filters.grade||filters.grade==='all'||gradeList.indexOf(filters.grade)<0)filters.grade='all';
 return {categories,subtypes,subtypeCategory,grades:gradeList};
}
function matchesTradeFilters(entry,filters){
 filters=filters||{};
 const cat=filters.category||'all',sub=filters.subtype||'all',grade=filters.grade||'all';
 if(cat!=='all'&&getTradeCategory(entry)!==cat)return false;
 if(sub!=='all'&&getTradeSubtype(entry)!==sub)return false;
 if(grade!=='all'&&getOfferGrade(entry)!==grade)return false;
 return true;
}
function filterTradeEntries(entries,filters){
 return (Array.isArray(entries)?entries:[]).filter(e=>matchesTradeFilters(e,filters));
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
 if(['ring','ring1','ring2','earring','earring1','earring2','amulet','bracelet','bracelet1','bracelet2','pendant','brooch','gem','talisman','agathion'].indexOf(slot)>=0)return 'jewelry';
 return null;
}
function isEquipmentItem(item){return !!getEnchantKind(item)}
function isEnchantableGrade(item){const g=getItemGrade(item);if(g==='SPECIAL')return true;return !!(g&&Object.prototype.hasOwnProperty.call(ENCHANT_WEAPON_STEP,g))}
function getEnchantLevel(item){
 const n=Math.floor(Number(item&&item.enchant)||0);
 return Math.max(0,Math.min(ENCHANT_MAX,isFinite(n)?n:0));
}
function isEnchantSafeGrade(grade){const g=normalizeGrade(grade);return g==='SPECIAL'||ENCHANT_SAFE_GRADES.indexOf(g)>=0}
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
 const rows=typeof getMysticTableRows==='function'?getMysticTableRows(item):null;
 if(rows){
  const cur=rows[Math.min(rows.length-1,lvl)]||{},baseRow=rows[0]||{};
  const out={};
  Object.keys(cur).forEach(k=>{const d=(Number(cur[k])||0)-(Number(baseRow[k])||0);if(d)out[k]=Math.round(d*100)/100});
  return out;
 }
 const low=Math.min(lvl,3),high=Math.max(0,lvl-3);
 if(kind==='weapon'){
  const step=getEnchantStep(item);
  const gain=step*low+step*2*high;
  if(!gain)return {};
  const isMagic=getWeaponType(item)==='magic'||(getItemStats(item).mAtk||0)>0;
  return isMagic?{pAtk:gain,mAtk:gain}:{pAtk:gain};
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
 if(typeof isMysticItem==='function'&&isMysticItem(item))return null;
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
 const row=(typeof isMysticItem==='function'&&isMysticItem(item))?ENCHANT_CHANCES.jewelry:ENCHANT_CHANCES[kind];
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
 if(typeof isMysticItem==='function'&&isMysticItem(item))return 'scroll_mystic';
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
function getContainerSocketArray(slot,create){
 const k=getSocketArrayKey(slot);if(!k)return [];
 if(typeof state==='undefined'||!state)return [];
 if(!Array.isArray(state[k])){if(!create)return [];state[k]=[]}
 return state[k];
}
function getContainerSlotForItem(item){
 if(!item||typeof item!=='object')return null;
 if(item.slot==='gem')return 'brooch';
 if(item.slot==='talisman')return 'bracelet';
 if(item.slot==='agathion')return 'bracelet2';
 return null;
}
function socketArrayEntryMatches(entry,item){
 if(!entry||!item)return false;
 if(typeof item==='string')return entry===item;
 return entry===item.id||(!!item.uid&&entry===item.uid);
}
function isItemSocketed(item){
 if(!item)return false;
 const arrs=[state&&state.braceletSockets,state&&state.broochSockets,state&&state.bracelet2Sockets].filter(Array.isArray);
 return arrs.some(a=>a.some(e=>socketArrayEntryMatches(e,item)));
}
function findSocketItem(arrEntry){
 if(!arrEntry||typeof state==='undefined'||!state||!Array.isArray(state.inventory))return null;
 return state.inventory.find(it=>it&&(it.uid===arrEntry||it.id===arrEntry))||null;
}
function getContainerSocketCount(slot,item){
 return item?getContainerSocketCapacity(item):0;
}
/* Удалённые старые оружия заменяются ближайшим NG-предметом каталога, старые щиты убираются */
function migrateLegacyItem(it){
 if(!it||!it.id)return it;
 if(LEGACY_REMOVED_IDS.indexOf(it.id)>=0)return null;
 const mapped=LEGACY_WEAPON_MAP[it.id];
 if(mapped&&NG_CATALOG[mapped])return JSON.parse(JSON.stringify(NG_CATALOG[mapped]));
 return normalizeItem(it);
}
