/* ui/doll.js — кукла персонажа, инвентарь-таб и действия с расходниками. */
/* ============ DOLL RENDER ============ */
const DOLL_TOGGLE_SLOTS=['brooch','bracelet','bracelet2'];
const DOLL_SLOT_LABELS={
crown:['Венец','Crown'],helmet:['Шлем','Helmet'],mask:['Маска','Mask'],
gloves:['Перчатки','Gloves'],armor:['Верх','Chest'],cloak:['Плащ','Cloak'],
boots:['Сапоги','Boots'],pants:['Низ','Legs'],belt:['Пояс','Belt'],
weapon1:['Оружие','Weapon'],weapon2:['Щит','Shield'],
earring1:['Серьга 1','Earring 1'],earring2:['Серьга 2','Earring 2'],pendant:['Подвеска','Pendant'],
ring1:['Кольцо 1','Ring 1'],ring2:['Кольцо 2','Ring 2'],amulet:['Ожерелье','Necklace'],
brooch:['Брошка','Brooch'],bracelet:['Браслет 1','Bracelet 1'],bracelet2:['Браслет 2','Bracelet 2']
};
const DOLL_LEFT_SLOTS=['crown','helmet','mask','gloves','armor','cloak','boots','pants','belt','weapon1','weapon2'];
const DOLL_RIGHT_SLOTS=['earring1','earring2','pendant','ring1','ring2','amulet'];
function isDollToggleSlot(slot){return DOLL_TOGGLE_SLOTS.indexOf(slot)>=0}
function dollSlotLabel(slot){
const m=DOLL_SLOT_LABELS[slot];
return m?L(m[0],m[1]):tr(SLOT_NAMES[slot]||slot);
}
function renderDollMiniSlots(){
const slot=dollToggleTab;
const kind=(typeof MYSTIC_CONTAINER_KIND!=='undefined'&&MYSTIC_CONTAINER_KIND[slot])||(slot==='bracelet'?'talisman':(slot==='bracelet2'?'agathion':'gem'));
const container=state.equipped&&state.equipped[slot];
const capacity=container&&typeof getContainerSocketCapacity==='function'?getContainerSocketCapacity(container):0;
const sockets=typeof getContainerSocketArray==='function'?getContainerSocketArray(slot,false):[];
const unlocked=isSlotUnlocked(slot,state.level,state.profession);
const kindRu=kind==='gem'?'Камень':(kind==='talisman'?'Талисман':'Агатион');
const kindEn=kind==='gem'?'Gem':(kind==='talisman'?'Talisman':'Agathion');
let html='';
for(let i=0;i<7;i++){
 const idx=i+1;
 const open=unlocked&&container&&i<capacity;
 const entry=sockets[i]||null;
 const t=entry?findSocketItem(entry):null;
 const dataAttrs=' data-mini-slot="'+kind+idx+'" data-mini-kind="'+kind+'" data-mini-index="'+i+'"';
 if(open&&t){
  const elvl=getEnchantLevel(t);
  html+='<div class="equip-mini-slot filled'+(t.quality==='exceptional'?' exceptional':'')+'"'+dataAttrs+' onclick="dollMiniSlotClick(\''+kind+'\','+i+')" title="'+L(kindRu,kindEn)+' '+idx+'">'+itemIconHtml(t,'mini-icon',{enchant:elvl})+'</div>';
 } else if(open){
  html+='<div class="equip-mini-slot '+(kind==='talisman'?'talisman-empty':'')+'"'+dataAttrs+' onclick="dollMiniSlotClick(\''+kind+'\','+i+')" title="'+L(kindRu+' '+idx+' — пусто',kindEn+' '+idx+' — empty')+'">+</div>';
 } else {
  let hint;
  if(!unlocked)hint=L('Откроется на '+getSlotUnlockLevel(slot)+' уровне','Unlocks at level '+getSlotUnlockLevel(slot));
  else if(!container)hint=L('Нужен предмет в слоте '+dollSlotLabel(slot),'Equip a '+dollSlotLabel(slot).toLowerCase()+' first');
  else hint=L('Предел ячеек: '+capacity,'Cell limit: '+capacity);
  html+='<div class="equip-mini-slot locked"'+dataAttrs+' onclick="dollMiniSlotClick(\''+kind+'\','+i+')" title="'+L(kindRu,kindEn)+' '+idx+' — '+hint+'">🔒</div>';
 }
}
return html;
}
function dollMiniSlotClick(kind,index){
const slot=kind==='gem'||kind==='stone'?'brooch':(kind==='agathion'?'bracelet2':'bracelet');
if(!isSlotUnlocked(slot,state.level,state.profession)){slotUnlockedOrToast(slot);return}
const container=state.equipped&&state.equipped[slot];
if(!container){showToast(L('Нужен подходящий контейнер','A matching container is required'),'error');return}
const capacity=typeof getContainerSocketCapacity==='function'?getContainerSocketCapacity(container):0;
if(index>=capacity){showToast(L('Предел ячеек: ','Cell limit: ')+capacity,'error');return}
if(typeof showSocketModal==='function')showSocketModal(slot);
}
function renderDoll(){
const area=document.getElementById('doll-area');
if(!area)return;
function slotHtml(slot){
const item=state.equipped[slot];
const isTwoHandedBlocked=(slot==='weapon2'&&state.equipped.weapon1&&state.equipped.weapon1.twoHanded);
const locked=!isSlotUnlocked(slot,state.level,state.profession);
const elvl=item?getEnchantLevel(item):0;
let cls='equip-slot';
if(isDollToggleSlot(slot)){
 cls+=' doll-slot-toggle';
 if(dollToggleTab===slot)cls+=' toggle-active active';
}
if(slot==='weapon1')cls+=' slot-weapon1';
if(slot==='weapon2')cls+=' slot-weapon2';
if(item)cls+=' filled';
if(item&&item.quality==='exceptional')cls+=' exceptional';
if(item&&elvl>=4)cls+=(isEnchantRiskyGrade(getItemGrade(item))?' enchanted enchanted-gold':' enchanted enchanted-blue');
if(isTwoHandedBlocked)cls+=' disabled';
if(locked)cls+=' locked';
const slotName=tr(SLOT_NAMES[slot]||slot);
const label=dollSlotLabel(slot);
const inner=locked
?'<span class="slot-lock-icon">🔒</span><span class="slot-lock-lv">'+getSlotUnlockLevel(slot)+'</span>'
:(item
?itemIconHtml(item,'slot-icon',{enchant:elvl})+
(item.quality==='exceptional'?'<span class="slot-mini-label">✦</span>':'')
:'<span class="slot-mini-label">'+label+'</span>');
const title=locked?slotName+' — '+slotLockHint(slot):slotName;
const style=slot==='weapon1'?' style="grid-column:2 / span 2"':(slot==='weapon2'?' style="grid-column:4 / span 2"':'');
return '<div class="'+cls+'" data-doll-slot="'+slot+'"'+style+' onclick="equipSlotClick(\''+slot+'\')" title="'+title+'">'+inner+'</div>';
}
let left='';
DOLL_LEFT_SLOTS.forEach(s=>{left+=slotHtml(s)});
let right='';
DOLL_RIGHT_SLOTS.forEach(s=>{right+=slotHtml(s)});
right+=renderDollMiniSlots();
DOLL_TOGGLE_SLOTS.forEach(s=>{right+=slotHtml(s)});
area.innerHTML='<div class="doll-half doll-left">'+left+'</div><div class="doll-half doll-right">'+right+'</div>';
}
function renderInventoryTab(){
renderDoll();
['gear','materials','quests'].forEach(t=>{
const btn=document.getElementById('inv-subtab-'+t);
if(btn)btn.classList.toggle('active',t===invSubTab);
});
const invGrid=document.getElementById('inv-grid');
if(!invGrid)return;
invGrid.innerHTML='';
if(invSubTab==='gear'){
const groups={};
state.inventory.forEach(item=>{
if(!item)return;
const stack=isStackDefId(item.id);
const key=stack?('s:'+item.id):(item.uid?('u:'+item.uid):('i:'+item.id));
if(!groups[key])groups[key]={key,item,count:0};
groups[key].count+=stack?Math.max(1,Math.floor(Number(item.count)||1)):1;
});
const ids=Object.keys(groups);
if(ids.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">'+L('Рюкзак пуст.','Backpack is empty.')+'</div>';
}
ids.forEach(key=>{
const g=groups[key];
const item=g.item;
const stack=isStackDefId(item.id);
const elvl=stack?0:getEnchantLevel(item);
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='gear'&&invSelected.key===key?' selected':'');
btn.setAttribute('data-inv-key',key);
if(item.quality==='exceptional')btn.classList.add('exceptional');
if(stack)btn.classList.add('stack-item');
if(typeof isItemSocketed==='function'?isItemSocketed(item):(state.braceletSockets||[]).includes(item.id))btn.classList.add('socketed');
if(!stack&&elvl>=4)btn.classList.add('enchanted',isEnchantRiskyGrade(getItemGrade(item))?'enchanted-gold':'enchanted-blue');
btn.onclick=function(){invSelected={type:'gear',key:key,id:item.id,uid:item.uid||null};renderInventoryTab();if(typeof showItemModal==='function')showItemModal(item,{mode:'inventory',count:g.count})};
btn.innerHTML=itemIconHtml(item,'inv-icon',{enchant:elvl,count:stack?g.count:0})+
(item.quality==='exceptional'?'<span class="cell-star">✦</span>':'');
invGrid.appendChild(btn);
});
} else if(invSubTab==='materials'){
const matIds=Object.keys(MATERIALS);
if(matIds.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">'+L('Материалов пока нет.','No materials yet.')+'</div>';
}
matIds.forEach(matId=>{
const count=state.materials[matId]||0;
const mat=MATERIALS[matId];
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='mat'&&invSelected.id===matId?' selected':'');
if(count===0)btn.style.opacity='0.4';
btn.onclick=function(){invSelected={type:'mat',id:matId};renderInventoryTab();if(typeof showItemModal==='function')showItemModal(null,{mode:'material',matId:matId,count:count})};
btn.innerHTML=iconWithGradeHtml(mat.icon,null,'inv-icon',{count:count});
invGrid.appendChild(btn);
});
} else {
const questItems=[];
if(state.quests&&state.quests.scroll&&state.quests.scroll.ready){
questItems.push({id:'scroll',name:L('Древний свиток рун','Ancient Rune Scroll'),icon:'📜',desc:L('Отнесите Магистру Алдрику.','Take it to Magister Aldric.')});
}
if(questItems.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">'+L('Нет квестовых предметов.','No quest items.')+'</div>';
}
questItems.forEach(q=>{
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='quest'&&invSelected.id===q.id?' selected':'');
btn.onclick=function(){invSelected={type:'quest',id:q.id};renderInventoryTab();if(typeof showItemModal==='function')showItemModal(null,{mode:'quest',questId:q.id})};
btn.innerHTML=iconWithGradeHtml(q.icon,null,'inv-icon');
invGrid.appendChild(btn);
});
}
if(typeof applyI18n==='function'){const pane=document.getElementById('char-pane-inventory');if(pane)applyI18n(pane)}
}
function socketTalismanFromInv(itemId,uid){
const item=state.inventory.find(it=>it&&(uid?it.uid===uid:it.id===itemId));
if(!item)return;
insertItemIntoContainer(item);
}
function insertItemIntoContainer(item){
if(!item)return {ok:false};
const slot=getContainerSlotForItem(item);
if(!slot){showToast(L('Этот предмет не вставляется в контейнер','This item cannot be inserted into a container'),'error');return {ok:false}};
const container=state.equipped&&state.equipped[slot];
const capacity=container?getContainerSocketCapacity(container):0;
if(!container||capacity<=0){showToast(L('Нужен подходящий контейнер','A matching container is required'),'error');return {ok:false}};
if(!isSlotUnlocked(slot,state.level,state.profession)){slotUnlockedOrToast(slot);return {ok:false}};
const arr=getContainerSocketArray(slot,true);
if(isItemSocketed(item)){showToast(L('Уже вставлен','Already inserted'));return {ok:false}}
if(isItemGradeLocked(item,state.level)){
 const req=typeof itemCardReqLevel==='function'?itemCardReqLevel(item):((GRADE_LEVELS[getItemGrade(item)]||0)||1);
 showToast(L('Нельзя вставить: требуется '+req+' ур.','Cannot insert: requires Lv. '+req),'error');return {ok:false};
}
let idx=-1;for(let i=0;i<capacity;i++){if(!arr[i]){idx=i;break}}
if(idx<0){showToast(L('Все ячейки заняты','All cells are occupied'),'error');return {ok:false}}
while(arr.length<capacity)arr.push(null);;
arr[idx]=item.uid||item.id;
if(slot==='bracelet')state.bracelet1Sockets=state.braceletSockets.slice();
saveState();renderAll();
const kind=getContainerSlotForItem(item);
const label=kind==='gem'?L('Камень вставлен','Gem inserted'):(kind==='agathion'?L('Агатион вставлен','Agathion inserted'):L('Талисман вставлен','Talisman inserted'));
showToast(label,'success');
return {ok:true,index:idx};
}
function sellMaterial(matId,count){
const mat=MATERIALS[matId];
if(!mat)return;
const have=state.materials[matId]||0;
const sellCount=Math.min(count,have);
if(sellCount<=0)return;
const price=(mat.sellPrice||10)*sellCount;
state.materials[matId]-=sellCount;
state.credits+=price;
saveState();
renderAll();
showToast(L('Продано: ','Sold: ')+tr(mat.name)+' ×'+sellCount+' (+'+price+' '+L('золота','gold')+')','success');
}
function discardMaterial(matId){
const mat=MATERIALS[matId];
if(!mat)return;
const have=state.materials[matId]||0;
if(have<=0)return;
showModal(L('Выбросить материал?','Discard material?'),
'<div>'+L('Вы уверены, что хотите выбросить ','Are you sure you want to discard ')+'<strong>'+tr(mat.name)+' ×'+have+'</strong>?</div>',
[
{label:L('Да, выбросить','Yes, discard'),danger:true,onClick:()=>{state.materials[matId]=0;saveState();renderAll();showToast(L('Выброшено: ','Discarded: ')+tr(mat.name))}},
{label:L('Отмена','Cancel'),onClick:()=>{}}
]);
}
function discardQuestItem(qid){
showModal(L('Выбросить квестовый предмет?','Discard quest item?'),
'<div>'+L('Вы уверены, что хотите выбросить квестовый предмет? Это может усложнить выполнение задания.','Are you sure you want to discard the quest item? This may make the quest harder to complete.')+'</div>',
[
{label:L('Да, выбросить','Yes, discard'),danger:true,onClick:()=>{if(qid==='scroll'&&state.quests.scroll)state.quests.scroll.ready=false;saveState();renderAll();showToast(L('Квестовый предмет выброшен','Quest item discarded'))}},
{label:L('Отмена','Cancel'),onClick:()=>{}}
]);
}

