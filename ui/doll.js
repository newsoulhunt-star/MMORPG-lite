/* ui/doll.js — кукла персонажа, инвентарь-таб и действия с расходниками. */
/* ============ DOLL RENDER ============ */
function renderDoll(){
const area=document.getElementById('doll-area');
if(!area)return;
const d=calcDerivedStats(state.baseStats,state.equipped);
const curHp=Math.min(state.currentHp,d.maxHp);
const hpPct=Math.max(0,Math.min(100,(curHp/d.maxHp)*100));
const leftCol=['mask','armor','gloves','weapon1','pants','boots'];
const rightCol=['helmet','amulet','shoulders','cloak','belt','weapon2','bracelet'];
const bottomRow=['earring1','earring2','ring1','ring2'];
function slotHtml(slot){
const item=state.equipped[slot];
const isTwoHandedBlocked=(slot==='weapon2'&&state.equipped.weapon1&&state.equipped.weapon1.twoHanded);
const locked=!isSlotUnlocked(slot,state.level,state.profession);
const elvl=item?getEnchantLevel(item):0;
let cls='equip-slot';
if(item)cls+=' filled';
if(item&&item.quality==='exceptional')cls+=' exceptional';
if(item&&elvl>=4)cls+=(isEnchantRiskyGrade(getItemGrade(item))?' enchanted enchanted-gold':' enchanted enchanted-blue');
if(isTwoHandedBlocked)cls+=' disabled';
if(locked)cls+=' locked';
const slotName=tr(SLOT_NAMES[slot]||slot);
const shortLabel=slotName.split(' ')[0];
const inner=locked
?'<span class="slot-lock-icon">🔒</span><span class="slot-lock-lv">'+getSlotUnlockLevel(slot)+'</span>'
:(item
?itemIconHtml(item,'slot-icon')+
'<span class="slot-mini-label">'+(item.quality==='exceptional'?'✦':'')+'</span>'+
(elvl>0?'<span class="slot-ench">+'+elvl+'</span>':'')
:'<span class="slot-mini-label">'+shortLabel+'</span>');
const title=locked?slotName+' — '+slotLockHint(slot):slotName;
return '<div class="'+cls+'" data-doll-slot="'+slot+'" onclick="equipSlotClick(\''+slot+'\')" title="'+title+'">'+inner+'</div>';
}
let html='';
html+='<div class="doll-col">';
leftCol.forEach(s=>{html+=slotHtml(s)});
html+='</div>';
html+='<div class="doll-center">';
html+=slotHtml('crown');
html+='<div class="doll-emoji">'+PLAYER_AVATAR+'</div>';
html+='<div class="doll-hp-wrap"><div class="hud-bar hud-hp-bar"><span class="hud-hp-fill" style="width:'+hpPct+'%"></span><span class="hud-bar-text">'+curHp+'/'+d.maxHp+'</span></div></div>';
html+='<div class="doll-bottom-row">';
bottomRow.forEach(s=>{html+=slotHtml(s)});
html+='</div>';
html+='</div>';
html+='<div class="doll-col">';
rightCol.forEach(s=>{html+=slotHtml(s)});
html+='</div>';
area.innerHTML=html;
}
function renderInventoryTab(){
renderDoll();
['gear','materials','quests'].forEach(t=>{
const btn=document.getElementById('inv-subtab-'+t);
if(btn)btn.classList.toggle('active',t===invSubTab);
});
const invGrid=document.getElementById('inv-grid');
const detail=document.getElementById('inv-detail');
if(!invGrid||!detail)return;
invGrid.innerHTML='';
detail.className='inv-action-panel empty';
detail.textContent=L('Нажмите на предмет.','Tap an item.');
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
if(state.braceletSockets.includes(item.id))btn.classList.add('socketed');
if(!stack&&elvl>=4)btn.classList.add('enchanted',isEnchantRiskyGrade(getItemGrade(item))?'enchanted-gold':'enchanted-blue');
btn.onclick=function(){invSelected={type:'gear',key:key,id:item.id,uid:item.uid||null};renderInventoryTab();if(typeof showItemModal==='function')showItemModal(item,{mode:'inventory',count:g.count})};
btn.innerHTML=itemIconHtml(item,'')+
(item.quality==='exceptional'?'<span class="cell-star">✦</span>':'')+
(elvl>0?'<span class="cell-ench">+'+elvl+'</span>':'')+
(g.count>1?'<span class="cell-count">'+g.count+'</span>':'');
invGrid.appendChild(btn);
});
if(invSelected&&invSelected.type==='gear'&&groups[invSelected.key]){
const g=groups[invSelected.key];
const item=g.item;
if(isStackDefId(item.id)){
const def=getStackDef(item.id);
const count=Math.max(1,Math.floor(Number(item.count)||1));
const unitPrice=getItemSellPrice(item);
const desc=def?L(def.desc,def.descEn):'';
let stackButtons='';
stackButtons+='<button class="btn-secondary" onclick="sellFromInventory(\''+item.id+'\',null,false)">'+COIN_ICON+' '+L('Продать 1','Sell 1')+' ('+unitPrice+' '+L('золота','gold')+')</button>';
if(count>1)stackButtons+='<button class="btn-secondary" onclick="sellFromInventory(\''+item.id+'\',null,true)">'+COIN_ICON+' '+L('Продать всё','Sell all')+' ('+(unitPrice*count)+' '+L('золота','gold')+')</button>';
stackButtons+='<button class="btn-danger" onclick="discardFromInventory(\''+item.id+'\',null)">'+L('Выбросить','Discard')+'</button>';
detail.className='inv-action-panel';
detail.innerHTML=
'<div class="item-detail-head">'+itemIconHtml(item,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(item)+'</span></div>'+
'<div style="color:var(--muted);font-size:0.68rem">'+(item.slot==='scroll'?L('Свиток заточки','Enchant scroll'):L('Кристалл','Crystal'))+' • ×'+count+'</div>'+
'<div>'+desc+'</div>'+
'<div>'+L('В наличии','In stock')+': <strong>'+count+'</strong></div>'+
'<div class="inv-action-buttons">'+stackButtons+'</div>';
return;
}
const isConsumable=item.slot==='consumable';
const isTalisman=item.slot==='talisman';
const isSocketed=state.braceletSockets.includes(item.id);
const uidArg=item.uid?"'"+item.uid+"'":'null';
const callArgs="'"+item.id+"',"+uidArg;
let actionButtons='';
if(isConsumable){
actionButtons+='<button class="btn" onclick="useConsumable('+callArgs+')">'+L('Использовать','Use')+'</button>';
}else if(isTalisman){
if(isSocketed)actionButtons+='<button class="btn-secondary" disabled>'+L('В браслете','In bracelet')+'</button>';
else actionButtons+='<button class="btn" onclick="socketTalismanFromInv('+callArgs+')">'+L('Вставить в браслет','Insert into bracelet')+'</button>';
}else if(item.slot==='bracelet'){
actionButtons+='<button class="btn" onclick="equipFromInventory('+callArgs+');showBraceletModal()">'+L('Надеть и открыть','Equip and open')+'</button>';
}else{
actionButtons+='<button class="btn" onclick="equipFromInventory('+callArgs+')">'+L('Надеть','Equip')+'</button>';
}
actionButtons+='<button class="btn-secondary" onclick="sellFromInventory('+callArgs+',false)">'+COIN_ICON+' '+L('Продать','Sell')+' ('+getItemSellPrice(item)+' '+L('золота','gold')+')</button>';
actionButtons+='<button class="btn-danger" onclick="discardFromInventory('+callArgs+')">'+L('Выбросить','Discard')+'</button>';
detail.className='inv-action-panel';
detail.innerHTML=
'<div class="item-detail-head">'+itemIconHtml(item,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(item)+'</span></div>'+
'<div style="color:var(--muted);font-size:0.68rem">'+tr(SLOT_NAMES[item.slot]||item.slot)+(g.count>1?' • ×'+g.count:'')+'</div>'+
itemDescHtml(item)+

(isSocketed?'<div style="color:#63b3ed;font-size:0.68rem">'+L('Вставлен в браслет','Inserted into bracelet')+'</div>':'')+
'<div class="inv-action-buttons">'+actionButtons+'</div>';
}
} else if(invSubTab==='materials'){
const matIds=Object.keys(MATERIALS);
if(matIds.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">'+L('Материалов пока нет.','No materials yet.')+'</div>';
detail.className='inv-action-panel empty';
detail.textContent=L('Материалов пока нет.','No materials yet.');
}
matIds.forEach(matId=>{
const count=state.materials[matId]||0;
const mat=MATERIALS[matId];
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='mat'&&invSelected.id===matId?' selected':'');
if(count===0)btn.style.opacity='0.4';
btn.onclick=function(){invSelected={type:'mat',id:matId};renderInventoryTab();if(typeof showItemModal==='function')showItemModal(null,{mode:'material',matId:matId,count:count})};
btn.innerHTML='<span>'+mat.icon+'</span>'+(count>0?'<span class="cell-count">'+count+'</span>':'');
invGrid.appendChild(btn);
});
if(invSelected&&invSelected.type==='mat'&&MATERIALS[invSelected.id]){
const mat=MATERIALS[invSelected.id];
const count=state.materials[invSelected.id]||0;
const price=mat.sellPrice||10;
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+mat.icon+'</span><span class="item-detail-title">'+tr(mat.name)+'</span></div>'+
'<div>'+tr(mat.desc)+'</div>'+
'<div>'+L('В наличии','In stock')+': <strong>'+count+'</strong></div>'+
'<div class="inv-action-buttons">'+
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\',1)">'+COIN_ICON+' '+L('Продать 1','Sell 1')+' ('+price+' '+L('золота','gold')+')</button>':'')+
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\','+count+')">'+COIN_ICON+' '+L('Продать всё','Sell all')+' ('+price*count+' '+L('золота','gold')+')</button>':'')+
(count>0?'<button class="btn-danger" onclick="discardMaterial(\''+invSelected.id+'\')">'+L('Выбросить всё','Discard all')+'</button>':'')+
'</div>';
}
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
btn.innerHTML='<span>'+q.icon+'</span>';
invGrid.appendChild(btn);
});
if(invSelected&&invSelected.type==='quest'){
const q=questItems.find(x=>x.id===invSelected.id);
if(q){
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+q.icon+'</span><span class="item-detail-title">'+q.name+'</span></div>'+
'<div>'+q.desc+'</div>'+
'<div style="color:var(--muted);font-size:0.68rem">'+L('Квестовый предмет (нельзя продать)','Quest item (cannot be sold)')+'</div>'+
'<div class="inv-action-buttons">'+
'<button class="btn-danger" onclick="discardQuestItem(\''+q.id+'\')">'+L('Выбросить','Discard')+'</button>'+
'</div>';
}
}
}
if(typeof applyI18n==='function'){const pane=document.getElementById('char-pane-inventory');if(pane)applyI18n(pane)}
}
function socketTalismanFromInv(itemId,uid){
const br=state.equipped.bracelet;
if(!br||!br.sockets){showToast(L('Нет браслета','No bracelet'),'error');return}
if(state.braceletSockets.includes(itemId)){showToast(L('Уже вставлен','Already inserted'));return}
const talisman=state.inventory.find(it=>it&&(uid?it.uid===uid:it.id===itemId));
if(talisman&&isItemGradeLocked(talisman,state.level)){
 const grade=getItemGrade(talisman);const req=GRADE_LEVELS[grade]||0;
 showToast(L('Нельзя вставить: грейд '+grade+' требует '+req+' ур.','Cannot insert: grade '+grade+' requires Lv. '+req),'error');
 return;
}
const idx=state.braceletSockets.indexOf(null);
if(idx<0){showToast(L('Браслет полон','Bracelet is full'),'error');return}
state.braceletSockets[idx]=itemId;
saveState();
renderAll();
showToast(L('Талисман вставлен','Talisman inserted'),'success');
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

