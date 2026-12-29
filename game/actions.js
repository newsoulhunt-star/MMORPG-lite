/* game/actions.js — витрины, зоны охоты, очередь умений, таланты и автозелья. */
function isJewelryShopItem(it){
 if(!it||typeof it!=='object')return false;
 return ['amulet','earring','earring1','earring2','ring','ring1','ring2','bracelet','bracelet1','bracelet2','pendant','brooch','talisman','gem','agathion'].indexOf(it.slot)>=0;
}
function isShieldShopItem(it){
 if(!it||typeof it!=='object')return false;
 if(isShieldItem(it))return true;
 return it.slot==='weapon2'&&!it.weaponType&&!isOneHandedWeapon(it);
}
function getShopOfferVendor(offer){
 if(!offer)return null;
 if(offer.vendor&&SHOP_VENDORS[offer.vendor])return offer.vendor;
 const it=offer.type==='item'?offer.item:null;
 if(offer.type==='material'||!it)return 'wonder';
 if(it.slot==='consumable'||isJewelryShopItem(it))return 'wonder';
 if(isShieldShopItem(it))return 'armor';
 if(it.weaponType||it.slot==='weapon1'||it.slot==='weapon2'||isOneHandedWeapon(it))return 'weapon';
 return 'armor';
}
function getShopOfferTab(offer){
 if(!offer)return null;
 if(offer.tab)return offer.tab;
 const it=offer.type==='item'?offer.item:null;
 if(offer.type==='material'||!it)return 'consumables';
 if(it.slot==='consumable')return 'consumables';
 if(isJewelryShopItem(it))return 'jewelry';
 if(isShieldShopItem(it))return 'shield';
 if(it.weaponType||it.slot==='weapon1'||it.slot==='weapon2'||isOneHandedWeapon(it)){
  const t=getWeaponType(it);
  return t&&SHOP_VENDORS.weapon.tabs.some(tab=>tab.id===t)?t:'sword';
 }
 const slot=it.slot;
 if(slot==='helmet'||slot==='mask'||slot==='crown')return 'helmet';
 if(slot==='armor')return 'armor';
 if(slot==='pants')return 'pants';
 if(slot==='boots')return 'boots';
 if(slot==='gloves')return 'gloves';
 if(slot==='belt')return 'belt';
 if(slot==='cloak')return 'cloak';
 if(slot==='shoulders')return 'shoulders';
 if(slot==='weapon2'||slot==='shield')return 'shield';
 return 'armor';
}
function sortShopOffersByTypeAndGrade(offers){
 return (Array.isArray(offers)?offers:[]).map((offer,idx)=>({offer,idx,item:getTradeSortItem(offer)}))
  .sort((a,b)=>compareTradeItems(a.item,b.item)||a.idx-b.idx)
  .map(x=>x.offer);
}
function getVendorShopOffers(vendorId){
 const all=SHOP_ITEMS.concat(typeof ENCHANT_SHOP_OFFERS!=='undefined'?ENCHANT_SHOP_OFFERS:[],typeof MYSTIC_SHOP_ITEMS!=='undefined'?MYSTIC_SHOP_ITEMS:[]);
 return sortShopOffersByTypeAndGrade(all.filter(o=>getShopOfferVendor(o)===vendorId));
}
function getShopOffers(vendorId,tabId){
 return getVendorShopOffers(vendorId).filter(o=>getShopOfferTab(o)===tabId);
}
function getShopVendorDef(id){return SHOP_VENDORS[id]||SHOP_VENDORS.wonder}
function openShopVendor(vendorId){
 const v=SHOP_VENDORS[vendorId]?vendorId:'wonder';
 shopVendor=v;shopSelectedOffer=null;
 const def=SHOP_VENDORS[v];
 shopTab=def&&def.tabs&&def.tabs[0]?def.tabs[0].id:'';
 shopFilters={category:'all',subtype:'all',grade:'all',armorType:'all'};
 showScreen('shop');
 renderShop();
}
function leaveShop(){
 shopSelectedOffer=null;
 shopFilters={category:'all',subtype:'all',grade:'all',armorType:'all'};
 enterCityLocation('trade');
}
function switchShopTab(tabId){
 const def=getShopVendorDef(shopVendor);
 if(!def.tabs.some(t=>t.id===tabId))return;
 shopTab=tabId;shopSelectedOffer=null;
 const pool=getVendorShopOffers(shopVendor);
 const isCategory=pool.some(o=>getTradeCategory(o)===tabId);
 const subEntry=pool.find(o=>getTradeSubtype(o)===tabId);
 if(isCategory){
  shopFilters.category=tabId;shopFilters.subtype='all';shopFilters.armorType='all';
 }else if(subEntry){
  shopFilters.category=getTradeCategory(subEntry);shopFilters.subtype=tabId;shopFilters.armorType='all';
 }else{
  shopFilters.category='all';shopFilters.subtype='all';shopFilters.armorType='all';
 }
 shopFilters.grade='all';
 renderShop();
}
function getCraftNpcDef(npcId){return CRAFT_NPCS[npcId]||CRAFT_NPCS.crafter}
function openCraftNpc(npcId){
if(!CRAFT_NPCS[npcId])return;
craftNpc=npcId;craftRecipeSelected=null;
craftFilters={category:'all',subtype:'all',grade:'all',armorType:'all'};
showScreen('workshop');
renderWorkshop();
}
function leaveWorkshop(){
craftRecipeSelected=null;
craftFilters={category:'all',subtype:'all',grade:'all',armorType:'all'};
enterCityLocation('craft');
}
function openHuntZone(zoneId){
if(!getHuntZone(zoneId))return;
huntZone=zoneId;
showScreen('forest');
renderAll();
}
function leaveHuntZone(){
if(combat&&!combat.finished)return;
enterCityLocation('hunt');
}
function syncCombatQueue(){
if(typeof combat!=='undefined'&&combat&&!combat.finished)combat.playerQueue=[...state.skillQueue];
if(typeof renderCombatSkillbar==='function')renderCombatSkillbar();
}
function clearQueueSlot(slotIndex){
state.skillQueue[slotIndex]=null;
saveState();
syncCombatQueue();
renderSkillsTab();
closeModal();
showToast(L('Слот ','Slot ')+(slotIndex+1)+L(' очищен',' cleared'));
}
function setQueueSlot(slotIndex,skillId){
const cls=getClassDef();
if(!cls||!cls.active.some(s=>s.id===skillId)||(state.skills[skillId]||0)<1)return;
state.skillQueue[slotIndex]=skillId;
saveState();
syncCombatQueue();
renderSkillsTab();
closeModal();
showToast(L('Слот ','Slot ')+(slotIndex+1)+': '+tr(getActiveSkill(skillId).name));
}
function chooseTalent(slotIndex,talentId){
if(typeof combat!=='undefined'&&combat&&!combat.finished){showToast(L('Таланты нельзя менять в бою','Talents cannot be changed in combat'),'error');return false}
if(!isTalentsUnlocked()){showToast(L('Таланты откроются на 25 уровне (после 2-й профессии)','Talents unlock at level 25 (after 2nd profession)'),'error');return false}
if(state.level<getTalentSlotUnlockLevel(slotIndex)){showToast(L('Слот таланта ещё закрыт','Talent slot is still locked'),'error');return false}
if(!setTalentSlot(slotIndex,talentId||null)){showToast(L('Талант недоступен','Talent unavailable'),'error');return false}
const p=calcDerivedStats(state.baseStats,state.equipped);
if(state.currentHp>p.maxHp)state.currentHp=p.maxHp;
saveState();
renderAll();
const t=talentId?getTalentDef(talentId):null;
showToast(t?L('Талант выбран: ','Talent selected: ')+tr(t.name):L('Слот таланта очищен','Talent slot cleared'),'success');
return true;
}
function clearTalentSlot(slotIndex){return chooseTalent(slotIndex,null)}
function setAutoPotionEnabled(on){
if(!state.autoPotion||typeof state.autoPotion!=='object')state.autoPotion={enabled:false,threshold:35};
state.autoPotion.enabled=!!on;
saveState();
renderAutoPotionBox();
}
function changeAutoPotionThreshold(delta){
if(!state.autoPotion||typeof state.autoPotion!=='object')state.autoPotion={enabled:false,threshold:35};
let th=Math.round((state.autoPotion.threshold||35)/5)*5+(delta||0);
th=Math.max(5,Math.min(95,th));
state.autoPotion.threshold=th;
saveState();
renderAutoPotionBox();
}
