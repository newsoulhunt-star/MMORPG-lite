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
const kind=dollToggleTab==='bracelet'?'talisman':(dollToggleTab==='bracelet2'?'agathion':'stone');
let html='';
for(let i=0;i<6;i++){
 const idx=i+1;
 if(kind==='talisman'){
  const br=state.equipped&&state.equipped.bracelet;
  const sockets=Array.isArray(state.braceletSockets)?state.braceletSockets:[];
  const tid=sockets[i];
  const t=tid?state.inventory.find(it=>it&&it.id===tid):null;
  if(t){
   const elvl=getEnchantLevel(t);
   html+='<div class="equip-mini-slot filled'+(t.quality==='exceptional'?' exceptional':'')+'" data-mini-slot="talisman'+idx+'" data-mini-kind="talisman" onclick="dollMiniSlotClick(\'talisman\','+i+')" title="'+L('Талисман','Talisman')+' '+idx+'">'+itemIconHtml(t,'mini-icon',{enchant:elvl})+'</div>';
  } else if(br&&i<(br.sockets||0)){
   html+='<div class="equip-mini-slot talisman-empty" data-mini-slot="talisman'+idx+'" data-mini-kind="talisman" onclick="dollMiniSlotClick(\'talisman\','+i+')" title="'+L('Гнездо талисмана','Talisman socket')+'">+</div>';
  } else {
   const hint=br?L('Нужен браслет с гнёздами','A bracelet with sockets is required'):L('Нужен браслет','A bracelet is required');
   html+='<div class="equip-mini-slot locked" data-mini-slot="talisman'+idx+'" data-mini-kind="talisman" onclick="dollMiniSlotClick(\'talisman\','+i+')" title="'+L('Талисман','Talisman')+' '+idx+' — '+hint+'">🔒</div>';
  }
 } else {
  const ru=kind==='stone'?('Камень '+idx+' — слот пока недоступен'):('Агатион '+idx+' — слот пока недоступен');
  const en=kind==='stone'?('Stone '+idx+' — slot is not available yet'):('Agathion '+idx+' — slot is not available yet');
  html+='<div class="equip-mini-slot locked" data-mini-slot="'+kind+idx+'" data-mini-kind="'+kind+'" onclick="dollMiniSlotClick(\''+kind+'\','+i+')" title="'+L(ru,en)+'">🔒</div>';
 }
}
return html;
}
function dollMiniSlotClick(kind,index){
if(kind==='talisman'){
 if(!isSlotUnlocked('bracelet',state.level,state.profession)){slotUnlockedOrToast('bracelet');return}
 const br=state.equipped&&state.equipped.bracelet;
 if(!br||!br.sockets){showToast(L('Нет браслета','No bracelet'),'error');return}
 if(typeof showBraceletModal==='function')showBraceletModal();
 return;
}
if(kind==='agathion')showToast(L('Слот агатиона пока недоступен','Agathion slot is not available yet'));
else showToast(L('Слот камня пока недоступен','Stone slot is not available yet'));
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
if(state.braceletSockets.includes(item.id))btn.classList.add('socketed');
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

