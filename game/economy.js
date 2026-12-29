/* game/economy.js — лечение, лавка, заточка, шахта и крафт. */
function healAtTavern(){
const d=calcDerivedStats(state.baseStats,state.equipped);
const missing=d.maxHp-state.currentHp;
if(missing<=0){showToast(L('Вы полностью здоровы','You are fully healed'));return}
state.currentHp=d.maxHp;
saveState();
renderAll();
showToast(L('Вылечено ','Healed ')+missing+' HP '+L('бесплатно','for free'),'success');
}
function findShopOfferById(id){
 return SHOP_ITEMS.find(x=>x.id===id)||((typeof ENCHANT_SHOP_OFFERS!=='undefined')?ENCHANT_SHOP_OFFERS.find(x=>x.id===id):null)||((typeof MYSTIC_SHOP_ITEMS!=='undefined')?MYSTIC_SHOP_ITEMS.find(x=>x.id===id):null);
}
function buyShopItem(id){
const offer=findShopOfferById(id);
if(!offer)return;
if(state.credits<offer.price){showToast(L('Недостаточно золота','Not enough gold'),'error');return}
state.credits-=offer.price;
if(offer.type==='material')state.materials[offer.matId]=(state.materials[offer.matId]||0)+1;
else if(offer.type==='item')state.inventory.push(normalizeItem(JSON.parse(JSON.stringify(offer.item))));
else if(offer.type==='scroll')addStackToInventory(offer.scrollId,1);
saveState();
renderAll();
showToast(L('Куплено: ','Purchased: ')+offerDisplayName(offer),'success');
}
function findEquipmentByKey(key){
 if(key==null)return null;
 for(const sl of ALL_SLOTS){const it=state.equipped[sl];if(it&&(it.uid||it.id)===key)return it}
 return state.inventory.find(it=>it&&isEquipmentItem(it)&&(it.uid||it.id)===key)||null;
}
function removeEquipmentFromOwner(item){
 for(const sl of ALL_SLOTS){
  if(state.equipped[sl]===item){
   state.equipped[sl]=null;
   if(typeof isMysticContainerSlot==='function'&&isMysticContainerSlot(sl)){const k=getSocketArrayKey(sl);if(k)state[k]=[];if(sl==='bracelet')state.bracelet1Sockets=[];}
   return sl;
  }
 }
 let idx=state.inventory.indexOf(item);
 if(idx<0&&item.uid)idx=state.inventory.findIndex(it=>it&&it.uid===item.uid);
 if(idx>=0){state.inventory.splice(idx,1);return 'inventory'}
 return null;
}
function enchantItem(item){
 if(!item||!isEquipmentItem(item)||!isEnchantableGrade(item)){showToast(L('Этот предмет нельзя заточить','This item cannot be enchanted'),'error');return {ok:false,reason:'invalid'}}
 const lvlBefore=getEnchantLevel(item);
 if(lvlBefore>=ENCHANT_MAX){showToast(L('Достигнут максимум +10','Maximum +10 reached'),'error');return {ok:false,reason:'maxed',lvlBefore}}
 const scrollId=getEnchantScrollId(item);
 const scrollDef=scrollId?getStackDef(scrollId):null;
 if(!scrollId||getEnchantScrollCount(item)<=0){
  showToast(L('Нужен свиток заточки','Enchant scroll required')+(scrollDef?': '+L(scrollDef.name,scrollDef.nameEn):''),'error');
  return {ok:false,reason:'no_scroll',lvlBefore};
 }
 const chance=getEnchantChance(item);
 const destructive=willEnchantDestroy(item);
 removeStackFromInventory(scrollId,1);
 const success=Math.random()*100<chance;
 if(success){
  item.enchant=Math.min(ENCHANT_MAX,lvlBefore+1);
  saveState();
  renderAll();
  showToast(L('Заточка успешна: ','Enchant success: ')+itemDisplayName(item)+' +'+(lvlBefore+1),'success');
  return {ok:true,success:true,destroyed:false,lvlBefore,lvlAfter:lvlBefore+1,chance};
 }
 if(destructive){
  const grade=getItemGrade(item);
  const crystalId=getEnchantCrystalId(grade);
  const crystalQty=getEnchantDestroyCrystalQty(item);
  const key=item.uid||item.id;
  const name=itemDisplayName(item);
  removeEquipmentFromOwner(item);
  if(crystalId&&crystalQty>0)addStackToInventory(crystalId,crystalQty);
  if(typeof enchantSelected!=='undefined'&&enchantSelected===key)enchantSelected=null;
  const d=calcDerivedStats(state.baseStats,state.equipped);
  if(state.currentHp>d.maxHp)state.currentHp=d.maxHp;
  saveState();
  renderAll();
  const cdef=crystalId?getStackDef(crystalId):null;
  showToast(L('Неудача! Предмет разрушен: ','Failure! Item destroyed: ')+name+(cdef?' → '+L(cdef.name,cdef.nameEn)+' ×'+crystalQty:''),'error');
  return {ok:true,success:false,destroyed:true,lvlBefore,lvlAfter:null,chance,crystalId,crystalQty};
 }
 saveState();
 renderAll();
 showToast(L('Неудача: свиток сгорел, предмет сохранён (+'+lvlBefore+')','Failure: scroll burned, item kept (+'+lvlBefore+')'),'error');
 return {ok:true,success:false,destroyed:false,lvlBefore,lvlAfter:lvlBefore,chance};
}
function enchantSelectedItem(){
 const item=findEquipmentByKey(enchantSelected);
 if(!item){showToast(L('Выберите предмет для заточки','Select an item to enchant'),'error');return {ok:false,reason:'none'}}
 return enchantItem(item);
}
function mineOre(oreId){
const ore=ORES.find(o=>o.id===oreId);
if(!ore)return;
if(Date.now()<miningCooldownUntil)return;
if(state.miningSkill.level<ore.reqLevel){showToast(L('Нужен навык добычи ур. ','Mining skill required: Lv. ')+ore.reqLevel,'error');return}
state.materials[oreId]=(state.materials[oreId]||0)+1;
const leveled=addMiningXp(ore.xp);
miningCooldownUntil=Date.now()+800;
saveState();
renderAll();
if(leveled)showToast(L('Навык добычи: ур. ','Mining skill: Lv. ')+state.miningSkill.level,'success');
else showToast(L('Добыто: ','Mined: ')+tr(ore.name),'success');
setTimeout(()=>{if(currentScreen==='mine')renderMine()},850);
}
function getCraftNpcRecipes(npcId){
 const npc=CRAFT_NPCS[npcId];const base=npc&&Array.isArray(npc.recipes)?npc.recipes:[];
 if(typeof MYSTIC_RECIPES==='undefined')return base;
 return base.concat(MYSTIC_RECIPES.filter(r=>r&&r.npc===npcId));
}
function findCraftRecipe(recipeId){
for(const npcId of Object.keys(CRAFT_NPCS)){
const r=getCraftNpcRecipes(npcId).find(x=>x.id===recipeId);
if(r)return r;
}
return null;
}
function getRecipeGold(recipe){return recipe?Math.max(0,Number(recipe.gold!=null?recipe.gold:recipe.goldCost)||0):0}
function getRecipeResultItem(recipe){
 if(!recipe)return null;
 if(recipe.result&&typeof recipe.result==='object')return recipe.result;
 if(typeof recipe.result==='string'&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[recipe.result])return NG_CATALOG[recipe.result];
 return null;
}
function getRecipeGrade(recipe){
 if(!recipe)return null;
 const res=getRecipeResultItem(recipe);
 if(res&&res.grade)return normalizeGrade(res.grade);
 if(recipe.grade)return normalizeGrade(recipe.grade);
 if(recipe.sourceItemId&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[recipe.sourceItemId])return getItemGrade(NG_CATALOG[recipe.sourceItemId]);
 return null;
}
function getRecipeDisplayItem(recipe){
 if(!recipe)return null;
 const res=getRecipeResultItem(recipe);
 return {
  id:recipe.id,
  name:recipe.name||(res&&res.name)||'',
  nameEn:recipe.nameEn||(res&&res.nameEn)||'',
  icon:(res&&res.icon)||recipe.icon||'',
  grade:getRecipeGrade(recipe),
  tier:(res&&res.tier)||recipe.tier||((recipe.sourceItemId&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[recipe.sourceItemId]&&NG_CATALOG[recipe.sourceItemId].tier)||undefined),
  slot:(res&&res.slot)||recipe.slot,
  armorType:(res&&res.armorType)||recipe.armorType,
  weaponType:(res&&res.weaponType)||recipe.weaponType,
  setId:(res&&res.setId)||recipe.setId
 };
}
function sortRecipesByTypeAndGrade(recipes){
 return (Array.isArray(recipes)?recipes:[]).map((recipe,idx)=>({recipe,idx,item:getRecipeDisplayItem(recipe)}))
  .sort((a,b)=>compareTradeItems(a.item,b.item)||a.idx-b.idx)
  .map(x=>x.recipe);
}
function countRecipeSource(recipe){
 if(!recipe||!recipe.sourceItemId)return 0;
 return (state.inventory||[]).filter(it=>it&&getItemBaseId(it)===recipe.sourceItemId).length;
}
function canCraftRecipe(recipe){
 if(!recipe)return false;
 if(recipe.sourceItemId&&countRecipeSource(recipe)<1)return false;
 if((state.credits||0)<getRecipeGold(recipe))return false;
 const cost=recipe.cost||{};
 return Object.keys(cost).every(matId=>(state.materials[matId]||0)>=cost[matId]);
}
function craftRecipe(recipeId){
const recipe=findCraftRecipe(recipeId);
if(!recipe)return;
if(recipe.sourceItemId&&countRecipeSource(recipe)<1){showToast(L('Нужен исходный предмет','Source item required'),'error');return}
if((state.credits||0)<getRecipeGold(recipe)){showToast(L('Недостаточно золота','Not enough gold'),'error');return}
const cost=recipe.cost||{};
if(!Object.keys(cost).every(matId=>(state.materials[matId]||0)>=cost[matId])){showToast(L('Недостаточно материалов','Not enough materials'),'error');return}
if(recipe.sourceItemId){
 const si=state.inventory.findIndex(it=>it&&getItemBaseId(it)===recipe.sourceItemId);
 if(si>=0)state.inventory.splice(si,1);
}
state.credits-=getRecipeGold(recipe);
Object.keys(cost).forEach(matId=>{state.materials[matId]-=cost[matId]});
let item=typeof recipe.result==='string'?JSON.parse(JSON.stringify(NG_CATALOG[recipe.result])):JSON.parse(JSON.stringify(recipe.result));
if(typeof recipe.exceptionalChance==='number'&&recipe.exceptionalChance>0&&Math.random()*100<recipe.exceptionalChance)item=makeExceptionalItem(item);
state.inventory.push(item);
saveState();
if(item.quality==='exceptional'){
renderAll();
showModal(L('✨ Исключительный предмет!','✨ Exceptional Item!'),
'<div>'+L('Вы создали ','You crafted ')+'<strong>'+itemDisplayName(item)+'</strong>!'+L('<br>Характеристики улучшены на 20%.','<br>Stats improved by 20%.')+'</div>',
[{label:'OK',primary:true,onClick:()=>{}}]);
}else{
showToast(L('Создано: ','Created: ')+itemDisplayName(item),'success');
renderAll();
}
}

