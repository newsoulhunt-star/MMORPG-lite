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
if(isStackDefId(item.id)){showToast(L('Свитки и кристаллы используются во вкладке «Заточка»','Scrolls and crystals are used in the Enchant tab'));return}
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
function equipSlotClick(slot){
const item=state.equipped[slot];
if(!isSlotUnlocked(slot,state.level,state.profession)){slotUnlockedOrToast(slot);return}
if(!item)return;
let body='<div class="skill-modal-head">'+itemIconHtml(item,'skill-modal-icon')+'<div><div class="skill-modal-title">'+itemDisplayName(item)+'</div><div class="skill-modal-sub">'+tr(SLOT_NAMES[slot]||slot)+(item.quality==='exceptional'?' • '+L('Исключительный','Exceptional'):'')+'</div></div></div>';
body+=itemDescHtml(item);
const actions=[];
if(slot==='bracelet'&&item.sockets){
actions.push({label:L('🔮 Открыть гнёзда','🔮 Open sockets'),primary:true,onClick:()=>showBraceletModal()});
}
actions.push({label:L('Снять','Unequip'),primary:slot!=='bracelet'||!item.sockets,onClick:()=>{unequipItem(slot);renderAll()}});
actions.push({label:L('Закрыть','Close'),onClick:()=>{}});
showModal('',body,actions);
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
