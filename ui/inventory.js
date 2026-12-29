/* ui/inventory.js — инвентарь, экипировка, продажа и талисманы. */
/* ============ INVENTORY / EQUIP ============ */
function changeTempStat(key,delta){
if(delta>0&&tempFree>0){tempStats[key]++;tempFree--}
else if(delta<0&&tempStats[key]>state.baseStats[key]){tempStats[key]--;tempFree++}
renderCharacter();
}
function saveStats(){
const oldMax=calcDerivedStats(state.baseStats,state.equipped).maxHp;
state.baseStats={...tempStats};
state.freePoints=tempFree;
const newMax=calcDerivedStats(state.baseStats,state.equipped).maxHp;
if(newMax>oldMax)state.currentHp+=(newMax-oldMax);
if(state.currentHp>newMax)state.currentHp=newMax;
saveState();
renderAll();
}
function findInventoryIndex(itemId,uid){
 if(uid){const i=state.inventory.findIndex(it=>it&&it.uid===uid);if(i>=0)return i}
 return state.inventory.findIndex(it=>it&&it.id===itemId);
}
function useConsumable(itemId,uid){
const idx=findInventoryIndex(itemId,uid);
if(idx<0)return;
const item=state.inventory[idx];
if(item.slot!=='consumable')return;
const d=calcDerivedStats(state.baseStats,state.equipped);
const maxHp=d.maxHp;
const heal=Math.max(1,Math.round(((item.heal||20)+(d.potionHealFlat||0))*(d.healingEff||1)));
state.currentHp=Math.min(maxHp,state.currentHp+heal);
state.inventory.splice(idx,1);
saveState();
renderAll();
showToast(L('Использовано: ','Used: ')+itemDisplayName(item)+' (+'+heal+' HP)','success');
}
function resolveEquipSlot(item){
if(!isOneHandedWeapon(item))return item.slot;
const eq=state.equipped;
if(!eq.weapon1||eq.weapon1.twoHanded)return 'weapon1';
if(hasDualWieldPassiveForItems(state.classId,state.skills,eq.weapon1,item)){
 if(!eq.weapon2)return 'weapon2';
 return item.slot==='weapon2'?'weapon2':'weapon1';
}
return 'weapon1';
}
function slotLockHint(slot){
const lv=getSlotUnlockLevel(slot);
if(slot==='shoulders'&&state.level<10)return L('Откроется на '+lv+' уровне после выбора профессии','Unlocks at level '+lv+' after choosing a profession');
if(slot==='shoulders')return L('Откроется после выбора профессии','Unlocks after choosing a profession');
return L('Откроется на '+lv+' уровне','Unlocks at level '+lv);
}
function slotUnlockedOrToast(slot){
if(isSlotUnlocked(slot,state.level,state.profession))return true;
const lv=getSlotUnlockLevel(slot);
const name=tr(SLOT_NAMES[slot]||slot);
if(slot==='shoulders'&&state.level>=10)showToast(L('Слот «'+name+'» откроется после выбора профессии','Slot “'+name+'” unlocks after choosing a profession'),'error');
else if(slot==='shoulders')showToast(L('Слот «'+name+'» откроется на '+lv+' уровне после выбора профессии','Slot “'+name+'” unlocks at level '+lv+' after choosing a profession'),'error');
else showToast(L('Слот «'+name+'» откроется на '+lv+' уровне','Slot “'+name+'” unlocks at level '+lv),'error');
return false;
}
function enforceDualWieldRequirement(){
const eq=state.equipped;
if(!eq||!eq.weapon1||!eq.weapon2)return false;
if(!isOneHandedWeapon(eq.weapon1)||!isOneHandedWeapon(eq.weapon2))return false;
if(isDualWieldActive(eq,state.classId,state.skills))return false;
const it=eq.weapon2;
eq.weapon2=null;
if(it)state.inventory.push(it);
return true;
}
function equipFromInventory(itemId,uid){
const idx=findInventoryIndex(itemId,uid);
if(idx<0)return;
const item=state.inventory[idx];
if(isStackDefId(item.id)){showToast(L('Свитки и кристаллы используются в окне заточки','Scrolls and crystals are used in the enchant window'));return}
if(isItemGradeLocked(item,state.level)){
 const grade=getItemGrade(item);const req=(typeof itemCardReqLevel==='function'?itemCardReqLevel(item):0)||GRADE_LEVELS[grade]||0;
 showToast(L('Нельзя надеть: требуется '+req+' ур.','Cannot equip: requires Lv. '+req),'error');
 return;
}
if(item.slot==='consumable'){useConsumable(itemId,uid);return}
if(item.slot==='talisman'){showToast(L('Талисман вставляется в браслет','Talismans are inserted into a bracelet'));return}
if(item.slot==='gem'){showToast(L('Камень вставляется в брошь','Gems are inserted into a brooch'));return}
if(item.slot==='agathion'){showToast(L('Агатион вставляется в браслет агатионов','Agathions are inserted into an agathion bracelet'));return}
let slot=item.slot;
if(slot==='earring'||slot==='ring'){
 const pair=slot==='earring'?['earring1','earring2']:['ring1','ring2'];
 slot=!state.equipped[pair[0]]?pair[0]:(!state.equipped[pair[1]]?pair[1]:pair[0]);
}
if(item.twoHanded){
if(!slotUnlockedOrToast('weapon1'))return;
if(state.equipped.weapon2){
state.inventory.push(state.equipped.weapon2);
state.equipped.weapon2=null;
}
const cur=state.equipped.weapon1;
state.inventory.splice(idx,1);
if(cur)state.inventory.push(cur);
state.equipped.weapon1=item;
saveState();
renderAll();
showToast(L('Двуручное оружие — второй слот заблокирован','Two-handed weapon — off-hand slot blocked'));
return;
}
if(isOneHandedWeapon(item))slot=resolveEquipSlot(item);
if(!ALL_SLOTS.includes(slot)){showToast(L('Нельзя надеть','Cannot equip'));return}
if(!slotUnlockedOrToast(slot))return;
if(slot==='weapon2'){
if(state.equipped.weapon1&&state.equipped.weapon1.twoHanded){
showToast(L('Сначала снимите двуручное оружие','Unequip the two-handed weapon first'));
return;
}
if(isOneHandedWeapon(item)&&state.equipped.weapon1&&!hasDualWieldPassiveForItems(state.classId,state.skills,state.equipped.weapon1,item)){
showToast(L('Нужно владение парным оружием подходящего типа','Matching dual-wield mastery required'),'error');
return;
}
}
if(isMysticContainerSlot(slot)){
const cur=state.equipped[slot];
if(cur)state.inventory.push(cur);
state.inventory.splice(idx,1);
state.equipped[slot]=item;
const arrKey=getSocketArrayKey(slot);
if(arrKey){
 state[arrKey]=[];
 const cap=getContainerSocketCapacity(item);
 for(let i=0;i<cap;i++)state[arrKey].push(null);
 if(slot==='bracelet')state.bracelet1Sockets=state.braceletSockets.slice();
}
saveState();
renderAll();
return;
}
const cur=state.equipped[slot];
state.inventory.splice(idx,1);
if(cur)state.inventory.push(cur);
state.equipped[slot]=item;
if(slot==='weapon1'||slot==='weapon2')enforceDualWieldRequirement();
const maxHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;
if(state.currentHp>maxHp)state.currentHp=maxHp;
saveState();
renderAll();
}
function unequipItem(slot){
const item=state.equipped[slot];
if(!item)return;
state.equipped[slot]=null;
state.inventory.push(item);
if(isMysticContainerSlot(slot)){const k=getSocketArrayKey(slot);if(k)state[k]=[];if(slot==='bracelet')state.bracelet1Sockets=[];}
const maxHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;
if(state.currentHp>maxHp)state.currentHp=maxHp;
saveState();
renderAll();
}
function sellFromInventory(itemId,uid,sellAll){
const idx=findInventoryIndex(itemId,uid);
if(idx<0)return;
const item=state.inventory[idx];
const stack=isStackDefId(item.id);
const unitPrice=getItemSellPrice(item);
const have=stack?Math.max(1,Math.floor(Number(item.count)||1)):1;
const qty=sellAll?have:1;
const price=unitPrice*qty;
if(!stack&&typeof isItemSocketed==='function'&&isItemSocketed(item)){
showToast(L('Предмет в контейнере — сначала извлеките','Item is in a container — remove it first'),'error');
return;
}
if(stack&&have>qty)item.count=have-qty;
else state.inventory.splice(idx,1);
state.credits+=price;
if(!stack||have<=qty)invSelected=null;
saveState();
renderAll();
showToast(L('Продано: ','Sold: ')+itemDisplayName(item)+(qty>1?' ×'+qty:'')+' (+'+price+' '+L('золота','gold')+')','success');
}
function discardFromInventory(itemId,uid){
const idx=findInventoryIndex(itemId,uid);
if(idx<0)return;
const item=state.inventory[idx];
const stack=isStackDefId(item.id);
const qty=stack?Math.max(1,Math.floor(Number(item.count)||1)):1;
if(!stack&&typeof isItemSocketed==='function'&&isItemSocketed(item)){
showToast(L('Предмет в контейнере — сначала извлеките','Item is in a container — remove it first'),'error');
return;
}
showModal(L('Выбросить предмет?','Discard item?'),
'<div>'+L('Вы уверены, что хотите выбросить ','Are you sure you want to discard ')+'<strong>'+itemDisplayName(item)+(qty>1?' ×'+qty:'')+'</strong>?'+L('<br>Предмет исчезнет безвозвратно.','<br>The item will disappear permanently.')+'</div>',
[
{label:L('Да, выбросить','Yes, discard'),danger:true,onClick:()=>{
if(!stack&&typeof isItemSocketed==='function'&&isItemSocketed(item)){showToast(L('Предмет в контейнере — сначала извлеките','Item is in a container — remove it first'),'error');return}
const i=findInventoryIndex(itemId,uid);
if(i>=0)state.inventory.splice(i,1);
invSelected=null;
saveState();
renderAll();
showToast(L('Выброшено: ','Discarded: ')+itemDisplayName(item)+(qty>1?' ×'+qty:''));
}},
{label:L('Отмена','Cancel'),onClick:()=>{}}
]);
}
function switchInvSubTab(tab){
invSubTab=tab;
invSelected=null;
renderInventoryTab();
}
function getEquipDisabledReason(item){
if(!item)return '';
if(isItemGradeLocked(item,state.level)){
 const grade=getItemGrade(item);const req=GRADE_LEVELS[grade]||0;
 return L('Нельзя надеть: грейд '+grade+' требует '+req+' ур.','Cannot equip: grade '+grade+' requires Lv. '+req);
}
if(isStackDefId(item.id))return '';
if(item.slot==='consumable')return '';
if(item.slot==='talisman')return L('Талисман вставляется в браслет','Talismans are inserted into a bracelet');
let slot=item.slot;
if(item.twoHanded){slot='weapon1'}
else if(isOneHandedWeapon(item)){slot=resolveEquipSlot(item)}
else if(slot==='earring'||slot==='ring'){
 const pair=slot==='earring'?['earring1','earring2']:['ring1','ring2'];
 slot=!state.equipped[pair[0]]?pair[0]:(!state.equipped[pair[1]]?pair[1]:pair[0]);
}
if(slot&&!isSlotUnlocked(slot,state.level,state.profession))return tr(SLOT_NAMES[slot]||slot)+': '+slotLockHint(slot);
return '';
}
function showItemModal(item,opts){
opts=opts||{};
const mode=opts.mode||'inventory';
const lang=typeof itemLang==='function'?itemLang():uiLang;
let cardItem=item||null;
let cardGrade=undefined;
let data={item:cardItem,enchant:null};
const handlers={};
if(mode==='material'){
 const mat=MATERIALS[opts.matId];
 if(!mat)return;
 const count=opts.count!=null?opts.count:(state.materials[opts.matId]||0);
 cardItem={id:mat.id,name:mat.name,nameEn:mat.nameEn,icon:mat.icon,slot:'material',desc:mat.desc,descEn:mat.descEn};
 const descLines=itemCardDescLines(cardItem,lang).slice();
 descLines.push(L('В наличии','In stock')+': '+count);
 data={item:cardItem,descLines:descLines,priceLabel:L('Цена продажи','Sale price'),priceValue:mat.sellPrice||10,enchant:0};
 data.buttons=count>0?[{action:'sell_mat',label:L('Продать','Sell'),primary:true}]:[{action:'close',label:L('Закрыть','Close'),primary:true}];
 handlers.sell_mat=()=>sellMaterial(opts.matId,1);
} else if(mode==='quest'){
 const qid=opts.questId||'';
 const qDef=QUESTS[qid];
 const q=qDef
  ?{id:qid,name:qDef.name,icon:'📜',desc:qDef.desc||''}
  :{id:qid,name:qid,icon:'📜',desc:''};
 cardItem={id:q.id,name:q.name,nameEn:q.name,icon:q.icon,slot:'quest',desc:q.desc,descEn:q.desc};
 const descLines=itemCardDescLines(cardItem,lang).slice();
 descLines.push(L('Квестовый предмет (нельзя продать)','Quest item (cannot be sold)'));
 data={item:cardItem,descLines:descLines,enchant:0,buttons:[{action:'close',label:L('Закрыть','Close'),primary:true}]};
} else if(mode==='shop'){
 const offer=opts.offer;
 if(!offer)return;
 const offerItem=offer.type==='item'&&offer.item?offer.item:null;
 if(offerItem){
  cardItem=Object.assign({},offerItem);
  if(!cardItem.name&&offer.name)cardItem.name=offer.name;
  if(!cardItem.nameEn&&offer.nameEn)cardItem.nameEn=offer.nameEn;
  if(!cardItem.grade&&offer.grade)cardItem.grade=offer.grade;
 } else if(offer.type==='scroll'){
  const sd=getStackDef(offer.scrollId)||{};
  cardItem={id:offer.scrollId,name:offer.name||sd.name,nameEn:offer.nameEn||sd.nameEn,icon:offer.icon||sd.icon,grade:offer.grade||sd.grade,slot:'scroll',stackable:true,desc:offer.desc||sd.desc,descEn:offer.descEn||sd.descEn};
 } else if(offer.type==='material'){
  const m=MATERIALS[offer.matId]||{};
  cardItem={id:offer.matId,name:offer.name||m.name,nameEn:offer.nameEn||m.nameEn,icon:offer.icon||m.icon,slot:'material',desc:offer.desc||m.desc,descEn:offer.descEn||m.descEn};
 } else {
  cardItem={id:offer.id,name:offer.name,nameEn:offer.nameEn,icon:offer.icon,grade:offer.grade};
 }
 cardGrade=getOfferGrade(offer);
 const canBuy=state.credits>=offer.price;
 data={item:cardItem,grade:cardGrade,priceLabel:L('Цена покупки','Purchase price'),priceValue:offer.price,enchant:0,
  buttons:[
   {action:'buy',label:L('Купить','Buy'),primary:true,disabled:!canBuy,reason:canBuy?'':L('Недостаточно золота','Not enough gold')},
   {action:'close',label:L('Закрыть','Close')}
  ]};
 handlers.buy=()=>buyShopItem(offer.id);
} else if(mode==='craft'){
 const recipe=opts.recipe;
 if(!recipe)return;
 const display=getRecipeDisplayItem(recipe)||{};
 const result=getRecipeResultItem(recipe);
 const merged=Object.assign({},result&&typeof result==='object'?result:{});
 merged.id=result&&result.id?result.id:(recipe.result||recipe.id);
 if(display.name||recipe.name)merged.name=display.name||recipe.name;
 if(display.nameEn||recipe.nameEn)merged.nameEn=display.nameEn||recipe.nameEn;
 merged.icon=display.icon||(result&&result.icon)||recipe.icon||'';
 const g=display.grade||(result&&result.grade)||(recipe.grade!=null?recipe.grade:null);
 merged.grade=g;
 merged.tier=(result&&result.tier)||recipe.tier||null;
 if(display.slot)merged.slot=display.slot;
 if(display.armorType)merged.armorType=display.armorType;
 if(display.weaponType)merged.weaponType=display.weaponType;
 cardItem=merged;
 cardGrade=g;
 const canCraft=canCraftRecipe(recipe);
 const cost=Object.keys(recipe.cost||{});
 const costHtml=cost.map(matId=>{
  const need=recipe.cost[matId];const have=state.materials[matId]||0;const mat=MATERIALS[matId];
  const cls=have>=need?'have-enough':'not-enough';
  const icon=mat?mat.icon:'❔';
  const name=mat?tr(mat.name):matId;
  return '<span class="recipe-cost-item '+cls+'">'+icon+' '+escapeItemHtml(name)+': '+have+'/'+need+'</span>';
 }).join('');
 let sourceHtml='';
 if(recipe.sourceItemId){
  const src=NG_CATALOG[recipe.sourceItemId];const have=countRecipeSource(recipe);
  sourceHtml='<span class="recipe-cost-item '+(have>=1?'have-enough':'not-enough')+'">'+(src?iconWithGradeHtml(src.icon,getItemGrade(src),'recipe-cost-icon',{item:src})+' '+escapeItemHtml(itemCardLocalizedName(src)):escapeItemHtml(recipe.sourceItemId))+': '+have+'/1</span>';
 }
 const goldCost=getRecipeGold(recipe);
 const goldHtml=goldCost?'<span class="recipe-cost-item '+((state.credits||0)>=goldCost?'have-enough':'not-enough')+'">'+COIN_ICON+' '+L('Золото','Gold')+': '+(typeof formatFullGold==='function'?formatFullGold(state.credits||0):String(state.credits||0))+'/'+formatFullGold(goldCost)+'</span>':'';
 let reason='';
 if(recipe.sourceItemId&&countRecipeSource(recipe)<1)reason=L('Нужен исходный предмет','Source item required');
 else if((state.credits||0)<getRecipeGold(recipe))reason=L('Недостаточно золота','Not enough gold');
 else if(!Object.keys(recipe.cost||{}).every(matId=>(state.materials[matId]||0)>=recipe.cost[matId]))reason=L('Недостаточно материалов','Not enough materials');
 let extraHtml='<div class="item-card-section item-card-recipe">';
 extraHtml+='<div class="item-card-recipe-costs">'+sourceHtml+costHtml+goldHtml+'</div></div>';
 data={item:cardItem,grade:cardGrade,extraHtml:extraHtml,priceLabel:L('Цена продажи','Sale price'),priceValue:getItemSellPrice(cardItem),enchant:0,
  buttons:[
   {action:'craft',label:L('Создать','Craft'),primary:true,disabled:!canCraft,reason:canCraft?'':reason},
   {action:'close',label:L('Закрыть','Close')}
  ]};
 handlers.craft=()=>craftRecipe(recipe.id);
} else if(mode==='equipped'){
 const slot=opts.slot;
 if(!cardItem)return;
 const enchantReason=typeof getEnchantUnavailableReason==='function'?getEnchantUnavailableReason(cardItem):'';
 const canEnchant=!enchantReason;
 let extraHtml='';
 let cardSocketSlot=null;
 if(slot&&isMysticContainerSlot(slot)){
  const cap=getContainerSocketCapacity(cardItem);
  if(cap>0){
   cardSocketSlot=slot;
   const sockets=getContainerSocketArray(slot,false);
   const kind=MYSTIC_CONTAINER_KIND[slot]||'talisman';
   const title=kind==='gem'?L('Камни','Gems'):(kind==='agathion'?L('Агатионы','Agathions'):L('Талисманы','Talismans'));
   const btnLabel=kind==='talisman'?L('🔮 Открыть гнёзда','🔮 Open sockets'):L('Открыть ячейки','Open cells');
   extraHtml='<div class="item-card-section item-card-sockets"><div class="item-card-section-title"><span>'+title+'</span><span class="ic-ench-cur">'+sockets.filter(x=>x).length+' / '+cap+'</span></div>'+
    '<button type="button" class="item-card-inline-btn" data-card-action="sockets">'+btnLabel+'</button></div>';
  }
 }
 data={item:cardItem,priceLabel:L('Цена продажи','Sale price'),priceValue:getItemSellPrice(cardItem),extraHtml:extraHtml,
  buttons:[
   {action:'unequip',label:L('Снять','Unequip'),primary:true},
   {action:'enchant',label:L('Заточить','Enchant'),disabled:!canEnchant,reason:enchantReason}
  ]};
 handlers.unequip=()=>{if(slot)unequipItem(slot)};
 handlers.enchant=()=>{if(typeof openEnchantModalForItem==='function')openEnchantModalForItem(cardItem)};
 handlers.sockets=()=>{if(typeof showSocketModal==='function')showSocketModal(cardSocketSlot||slot)};
} else {
 if(!cardItem)return;
 const stack=isStackDefId(cardItem.id);
 const uid=cardItem.uid||null;
 const itemId=cardItem.id;
 const count=opts.count!=null?opts.count:(stack?Math.max(1,Math.floor(Number(cardItem.count)||1)):1);
 const descLines=itemCardDescLines(cardItem,lang).slice();
 if(stack||count>1)descLines.push(L('В наличии','In stock')+': '+count);
 const buttons=[];
 if(stack){
  const def=getStackDef(cardItem.id);
  const slot=cardItem.slot||(def&&def.slot);
  if(slot==='scroll')buttons.push({action:'use_stack',label:L('Использовать','Use'),primary:true});
  buttons.push({action:'sell',label:L('Продать','Sell'),primary:slot!=='scroll'});
 } else if(cardItem.slot==='consumable'){
  buttons.push({action:'use',label:L('Использовать','Use'),primary:true});
  buttons.push({action:'sell',label:L('Продать','Sell')});
 } else if(getContainerSlotForItem(cardItem)){
  const contSlot=getContainerSlotForItem(cardItem);
  const kind=MYSTIC_CONTAINER_KIND[contSlot]||'talisman';
  const socketed=(getContainerSocketArray(contSlot,false)||[]).includes(cardItem.id)||isItemSocketed(cardItem);
  const kindRu=kind==='gem'?'Камень':(kind==='agathion'?'Агатион':'Талисман');
  const kindEn=kind==='gem'?'gem':(kind==='agathion'?'agathion':'talisman');
  const contName=contSlot==='brooch'?L('Брошь','brooch'):(contSlot==='bracelet2'?L('Браслет агатионов','agathion bracelet'):L('Браслет','bracelet'));
  const insertLabel=kind==='gem'?L('Вставить в брошь','Insert into brooch'):(kind==='agathion'?L('Вставить в браслет агатионов','Insert into agathion bracelet'):L('Вставить в браслет','Insert into bracelet'));
  if(socketed){
   buttons.push({action:'',label:L('В ' + contName,'In '+contName),primary:true,disabled:true,reason:L(kindRu+' уже в контейнере','Already in the container')});
   buttons.push({action:'sell',label:L('Продать','Sell'),disabled:true,reason:L('Сначала извлеките предмет из контейнера','Remove the item from its container first')});
  } else {
   const cont=state.equipped&&state.equipped[contSlot];
   const cap=cont?getContainerSocketCapacity(cont):0;
   const arr=getContainerSocketArray(contSlot,false);
   const hasFree=!!cont&&cap>0&&arr.slice(0,cap).some(x=>!x);
   let reason='';
   if(!cont||cap<=0)reason=L('Нужен подходящий контейнер','A matching container is required');
   else if(!hasFree)reason=L('Все ячейки заняты','All cells are occupied');
   else if(isItemGradeLocked(cardItem,state.level)){
    const req=typeof itemCardReqLevel==='function'?itemCardReqLevel(cardItem):1;
    reason=L('Нельзя вставить: требуется '+req+' ур.','Cannot insert: requires Lv. '+req);
   }
   buttons.push({action:'insert_socket',label:insertLabel,primary:true,disabled:!!reason,reason:reason});
   buttons.push({action:'sell',label:L('Продать','Sell')});
  } } else if((typeof isEquipmentItem==='function'&&isEquipmentItem(cardItem))||cardItem.slot==='bracelet'){
  const reason=getEquipDisabledReason(cardItem);
  const enchantReason=typeof getEnchantUnavailableReason==='function'?getEnchantUnavailableReason(cardItem):'';
  buttons.push({action:'equip',label:L('Надеть','Equip'),primary:true,disabled:!!reason,reason:reason});
  buttons.push({action:'enchant',label:L('Заточить','Enchant'),disabled:!!enchantReason,reason:enchantReason});
  buttons.push({action:'sell',label:L('Продать','Sell')});
 } else {
  buttons.push({action:'sell',label:L('Продать','Sell'),primary:true});
  buttons.push({action:'close',label:L('Закрыть','Close')});
 }
 data={item:cardItem,descLines:descLines,priceLabel:L('Цена продажи','Sale price'),priceValue:getItemSellPrice(cardItem),buttons:buttons};
 handlers.equip=()=>equipFromInventory(itemId,uid);
 handlers.sell=()=>sellFromInventory(itemId,uid,false);
 handlers.use=()=>useConsumable(itemId,uid);
 handlers.enchant=()=>{if(typeof openEnchantModalForItem==='function')openEnchantModalForItem(cardItem)};
 handlers.use_stack=()=>{if(typeof openEnchantModalForScroll==='function')openEnchantModalForScroll(itemId)};
 handlers.talisman=()=>socketTalismanFromInv(itemId,uid);
 handlers.insert_socket=()=>insertItemIntoContainer(cardItem);
}
const html=buildItemCardHtml(data);
showModal('',html,[],{className:'item-card-window',backdropClass:'item-card-backdrop'});
const body=document.getElementById('modal-body');
if(body){
 body.querySelectorAll('[data-card-action]').forEach(btn=>{
  btn.addEventListener('click',function(ev){
   ev.preventDefault();
   if(btn.disabled)return;
   const act=btn.getAttribute('data-card-action');
   if(act==='close'){closeModal();return}
   closeModal();
   if(handlers[act])handlers[act]();
  });
 });
 body.querySelectorAll('[data-card-toggle="set"]').forEach(btn=>{
  btn.addEventListener('click',function(ev){
   ev.preventDefault();
   const sec=btn.closest('.item-card-set');
   if(!sec)return;
   const collapsed=sec.classList.toggle('collapsed');
   itemCardSetCollapsed=collapsed;
   btn.setAttribute('aria-expanded',collapsed?'false':'true');
  });
 });
}
}
function equipSlotClick(slot){
const isToggle=isDollToggleSlot(slot);
if(isToggle&&dollToggleTab!==slot){
 dollToggleTab=slot;
 if(!isSlotUnlocked(slot,state.level,state.profession))slotUnlockedOrToast(slot);
 if(typeof renderDoll==='function')renderDoll();
 return;
}
const item=state.equipped[slot];
if(!isSlotUnlocked(slot,state.level,state.profession)){slotUnlockedOrToast(slot);return}
if(!item){
 if(isToggle)showToast(L('Слот пуст','Slot is empty'));
 return;
}
showItemModal(item,{mode:'equipped',slot:slot});
}
let socketModalSlot='bracelet';
function containerModalTitle(slot,en){
 if(slot==='brooch')return en?'Brooch':'Брошь';
 if(slot==='bracelet2')return en?'Agathion Bracelet':'Браслет агатионов';
 return en?'Bracelet':'Браслет';
}
function showSocketModal(slot){
slot=slot||'bracelet';
const container=state.equipped&&state.equipped[slot];
if(!container)return;
const capacity=getContainerSocketCapacity(container);
if(capacity<=0)return;
socketModalSlot=slot;
const sockets=getContainerSocketArray(slot,false);
const kind=MYSTIC_CONTAINER_KIND[slot]||'talisman';
const en=(typeof itemLang==='function'?itemLang():'ru')==='en';
const title=containerModalTitle(slot,en);
const kindName=kind==='gem'?(en?'Gems':'Камни'):(kind==='agathion'?(en?'Agathions':'Агатионы'):(en?'Talismans':'Талисманы'));
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">'+kindName+': '+sockets.slice(0,capacity).filter(x=>x).length+' / '+capacity+'</div>';
html+='<div class="bracelet-sockets">';
for(let i=0;i<capacity;i++){
 const entry=sockets[i];
 const it=entry?findSocketItem(entry):null;
 html+='<div class="bracelet-socket'+(it?' filled':'')+'" onclick="socketCellClick(\''+slot+'\','+i+')">'+(it?itemIconHtml(it,''):'+')+'</div>';
}
html+='</div>';
showModal((slot==='brooch'?'🧿 ':slot==='bracelet2'?'🪬 ':'🔮 ')+title,html,[{label:L('Закрыть','Close'),onClick:()=>{}}]);
}
function showBraceletModal(){showSocketModal('bracelet')}
function socketCellClick(slot,index){
slot=slot||'bracelet';
const container=state.equipped&&state.equipped[slot];
if(!container)return;
const capacity=getContainerSocketCapacity(container);
if(index<0||index>=capacity)return;
const arr=getContainerSocketArray(slot,true);
const entry=arr[index];
if(entry){
 arr[index]=null;
 if(slot==='bracelet')state.bracelet1Sockets=state.braceletSockets.slice();
 saveState();renderAll();showSocketModal(slot);
 const kind=MYSTIC_CONTAINER_KIND[slot]||'talisman';
 showToast(kind==='gem'?L('Камень извлечён','Gem removed'):(kind==='agathion'?L('Агатион извлечён','Agathion removed'):L('Талисман извлечён','Talisman removed')));
 return;
}
const kind=MYSTIC_CONTAINER_KIND[slot]||'talisman';
const items=(state.inventory||[]).filter(it=>it&&it.slot===kind&&!isItemSocketed(it));
if(items.length===0){showToast(L('Нет подходящих предметов','No suitable items'));return}
const en=(typeof itemLang==='function'?itemLang():'ru')==='en';
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">'+(en?'Select an item:':'Выберите предмет:')+'</div><div class="queue-picker-list">';
items.forEach((it,i)=>{
 const ref=String(it.uid||it.id).replace(/'/g,'');
 html+='<button class="queue-picker-item" onclick="insertSocketItem(\''+slot+'\','+index+',\''+ref+'\')">'+
 itemIconHtml(it,'qp-icon')+
 '<div><div class="qp-name">'+itemDisplayName(it)+'</div><div class="qp-desc">'+itemDescHtml(it)+'</div></div>'+
 '</button>';
});
html+='</div>';
showModal(en?'Select an item':'Выбор предмета',html,[{label:L('Назад','Back'),onClick:()=>showSocketModal(slot)}]);
}
function insertSocketItem(slot,index,itemId){
const container=state.equipped&&state.equipped[slot];
if(!container)return;
const capacity=getContainerSocketCapacity(container);
if(index<0||index>=capacity)return;
const item=(state.inventory||[]).find(it=>it&&(it.uid===itemId||it.id===itemId));
if(!item)return;
const arr=getContainerSocketArray(slot,true);
if(isItemSocketed(item)){showToast(L('Уже вставлен','Already inserted'));return}
if(isItemGradeLocked(item,state.level)){
 const req=typeof itemCardReqLevel==='function'?itemCardReqLevel(item):1;
 showToast(L('Нельзя вставить: требуется '+req+' ур.','Cannot insert: requires Lv. '+req),'error');return;
}
arr[index]=item.uid||item.id;
if(slot==='bracelet')state.bracelet1Sockets=state.braceletSockets.slice();
saveState();renderAll();showSocketModal(slot);
const kind=MYSTIC_CONTAINER_KIND[slot]||'talisman';
showToast(kind==='gem'?L('Камень вставлен','Gem inserted'):(kind==='agathion'?L('Агатион вставлен','Agathion inserted'):L('Талисман вставлен','Talisman inserted')),'success');
}
function insertTalismanIntoSlot(tid,slotIndex){
insertSocketItem('bracelet',slotIndex,tid);
}
