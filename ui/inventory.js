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
const heal=Math.round((item.heal||20)*(d.healingEff||1));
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
 const grade=getItemGrade(item);const req=GRADE_LEVELS[grade]||0;
 showToast(L('Нельзя надеть: грейд '+grade+' требует '+req+' ур.','Cannot equip: grade '+grade+' requires Lv. '+req),'error');
 return;
}
if(item.slot==='consumable'){useConsumable(itemId,uid);return}
if(item.slot==='talisman'){showToast(L('Талисман вставляется в браслет','Talismans are inserted into a bracelet'));return}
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
if(slot==='bracelet'){
const cur=state.equipped.bracelet;
if(cur)state.inventory.push(cur);
state.inventory.splice(idx,1);
state.equipped.bracelet=item;
state.braceletSockets=[];
for(let i=0;i<(item.sockets||0);i++)state.braceletSockets.push(null);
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
if(slot==='bracelet')state.braceletSockets=[];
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
if(!stack&&state.braceletSockets.includes(itemId)){
showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');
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
if(!stack&&state.braceletSockets.includes(itemId)){
showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');
return;
}
showModal(L('Выбросить предмет?','Discard item?'),
'<div>'+L('Вы уверены, что хотите выбросить ','Are you sure you want to discard ')+'<strong>'+itemDisplayName(item)+(qty>1?' ×'+qty:'')+'</strong>?'+L('<br>Предмет исчезнет безвозвратно.','<br>The item will disappear permanently.')+'</div>',
[
{label:L('Да, выбросить','Yes, discard'),danger:true,onClick:()=>{
if(!stack&&state.braceletSockets.includes(itemId)){showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');return}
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
 const qid=opts.questId||'scroll';
 const q=qid==='scroll'
  ?{id:'scroll',name:L('Древний свиток рун','Ancient Rune Scroll'),icon:'📜',desc:L('Отнесите Магистру Алдрику.','Take it to Magister Aldric.')}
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
  sourceHtml='<span class="recipe-cost-item '+(have>=1?'have-enough':'not-enough')+'">'+(src?iconWithGradeHtml(src.icon,getItemGrade(src),'recipe-cost-icon')+' '+escapeItemHtml(itemCardLocalizedName(src)):escapeItemHtml(recipe.sourceItemId))+': '+have+'/1</span>';
 }
 const goldCost=getRecipeGold(recipe);
 const goldHtml=goldCost?'<span class="recipe-cost-item '+((state.credits||0)>=goldCost?'have-enough':'not-enough')+'">'+COIN_ICON+' '+L('Золото','Gold')+': '+(state.credits||0)+'/'+goldCost+'</span>':'';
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
 if(slot==='bracelet'&&cardItem.sockets){
  const sockets=state.braceletSockets||[];
  extraHtml='<div class="item-card-section item-card-sockets"><div class="item-card-section-title"><span>'+L('Талисманы','Talismans')+'</span><span class="ic-ench-cur">'+sockets.filter(x=>x).length+' / '+cardItem.sockets+'</span></div>'+
   '<button type="button" class="item-card-inline-btn" data-card-action="sockets">'+L('🔮 Открыть гнёзда','🔮 Open sockets')+'</button></div>';
 }
 data={item:cardItem,priceLabel:L('Цена продажи','Sale price'),priceValue:getItemSellPrice(cardItem),extraHtml:extraHtml,
  buttons:[
   {action:'unequip',label:L('Снять','Unequip'),primary:true},
   {action:'enchant',label:L('Заточить','Enchant'),disabled:!canEnchant,reason:enchantReason}
  ]};
 handlers.unequip=()=>{if(slot)unequipItem(slot)};
 handlers.enchant=()=>{if(typeof openEnchantModalForItem==='function')openEnchantModalForItem(cardItem)};
 handlers.sockets=()=>{if(typeof showBraceletModal==='function')showBraceletModal()};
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
 } else if(cardItem.slot==='talisman'){
  const socketed=(state.braceletSockets||[]).includes(cardItem.id);
  if(socketed){
   buttons.push({action:'',label:L('В браслете','In bracelet'),primary:true,disabled:true,reason:L('Талисман уже в браслете','Talisman is already in the bracelet')});
   buttons.push({action:'sell',label:L('Продать','Sell'),disabled:true,reason:L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first')});
  } else {
   const br=state.equipped&&state.equipped.bracelet;
   const hasBrace=!!(br&&br.sockets);
   const hasFree=hasBrace&&(state.braceletSockets||[]).some(x=>!x);
   let reason='';
   if(!hasBrace)reason=L('Нужен браслет с гнёздами','A bracelet with sockets is required');
   else if(!hasFree)reason=L('Браслет полон','Bracelet is full');
   else if(isItemGradeLocked(cardItem,state.level)){
    const g=getItemGrade(cardItem);const req=GRADE_LEVELS[g]||0;
    reason=L('Нельзя вставить: грейд '+g+' требует '+req+' ур.','Cannot insert: grade '+g+' requires Lv. '+req);
   }
   buttons.push({action:'talisman',label:L('Вставить в браслет','Insert into bracelet'),primary:true,disabled:!!reason,reason:reason});
   buttons.push({action:'sell',label:L('Продать','Sell')});
  }
 } else if((typeof isEquipmentItem==='function'&&isEquipmentItem(cardItem))||cardItem.slot==='bracelet'){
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
function showBraceletModal(){
const br=state.equipped.bracelet;
if(!br||!br.sockets)return;
const sockets=state.braceletSockets;
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">'+L('Талисманы: ','Talismans: ')+sockets.filter(x=>x).length+' / '+br.sockets+'</div>';
html+='<div class="bracelet-sockets">';
for(let i=0;i<br.sockets;i++){
const tid=sockets[i];
const t=tid?state.inventory.find(it=>it.id===tid):null;
html+='<div class="bracelet-socket'+(t?' filled':'')+'" onclick="braceletSocketClick('+i+')">'+(t?itemIconHtml(t,''):'+')+'</div>';
}
html+='</div>';
showModal(L('🔮 Браслет','🔮 Bracelet'),html,[{label:L('Закрыть','Close'),onClick:()=>{}}]);
}
function braceletSocketClick(index){
const br=state.equipped.bracelet;
if(!br)return;
const tid=state.braceletSockets[index];
if(tid){
state.braceletSockets[index]=null;
saveState();
renderAll();
showBraceletModal();
showToast(L('Талисман извлечён','Talisman removed'));
return;
}
const talismans=state.inventory.filter(it=>it.slot==='talisman'&&!state.braceletSockets.includes(it.id));
if(talismans.length===0){showToast(L('Нет свободных талисманов','No free talismans'));return}
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">'+L('Выберите талисман:','Choose a talisman:')+'</div><div class="queue-picker-list">';
talismans.forEach(t=>{
html+='<button class="queue-picker-item" onclick="insertTalismanIntoSlot(\''+t.id+'\','+index+')">'+
itemIconHtml(t,'qp-icon')+
'<div><div class="qp-name">'+itemDisplayName(t)+'</div><div class="qp-desc">'+itemDescHtml(t)+'</div></div>'+
'</button>';
});
html+='</div>';
showModal(L('Выбор талисмана','Choose talisman'),html,[{label:L('Назад','Back'),onClick:()=>showBraceletModal()}]);
}
function insertTalismanIntoSlot(tid,slotIndex){
const br=state.equipped.bracelet;
if(!br||slotIndex>=br.sockets)return;
if(state.braceletSockets.includes(tid)){showToast(L('Уже вставлен','Already inserted'));return}
state.braceletSockets[slotIndex]=tid;
saveState();
renderAll();
showBraceletModal();
showToast(L('Талисман вставлен','Talisman inserted'),'success');
}
