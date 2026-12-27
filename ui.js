/* ============ UI: отрисовка экранов, модальные окна, инвентарь и квест-трекер ============ */
/* Загружается после data/i18n/state/sound/combat и до game.js; глобальные имена функций сохранены. */

/* ============ HUD / HEADER ============ */
function updateHud(){
const cityBtn=document.getElementById('hdr-city');
if(cityBtn){
cityBtn.classList.toggle('current',currentScreen==='city');
cityBtn.title=currentScreen==='city'?L('Вы в городе','You are in the city'):L('Вернуться в город','Return to the city');
}
}

/* ============ CREATION UI ============ */
function renderCreationRaceSelector(){
const el=document.getElementById('creation-race-selector');
if(!el)return;
el.innerHTML='';
Object.keys(RACES).forEach(rid=>{
const r=RACES[rid];
const btn=document.createElement('button');
btn.className='race-btn'+(r.playable?'':' locked')+(creationRace===rid?' active':'');
btn.disabled=false;
btn.title=r.playable?tr(r.desc):L('Раса откроется позже','Race coming soon');
btn.onclick=function(){selectCreationRace(rid)};
btn.innerHTML='<span class="rb-icon">'+r.icon+'</span><span class="rb-name">'+tr(r.name)+'</span>'+(r.playable?'':'<span class="rb-lock">🔒</span>');
el.appendChild(btn);
});
}
function selectCreationRace(rid){
const r=RACES[rid];
if(!r)return;
if(!r.playable){showToast(L('Раса откроется позже','Race coming soon'));return}
creationRace=rid;renderCreation();
}
function renderCreationGenderSelector(){
const el=document.getElementById('creation-gender-selector');
if(!el)return;
el.innerHTML='';
Object.keys(GENDERS).forEach(gid=>{
const gd=GENDERS[gid];
const btn=document.createElement('button');
btn.className='gender-btn'+(creationGender===gid?' active':'');
btn.onclick=function(){selectCreationGender(gid)};
btn.innerHTML='<span class="gb-icon">'+gd.icon+'</span> <span class="gb-name">'+tr(gd.name)+'</span>';
el.appendChild(btn);
});
}
function selectCreationGender(gid){if(!GENDERS[gid])return;creationGender=gid;renderCreation()}
function setCreationNick(val){creationNick=String(val==null?'':val).slice(0,24);const inp=document.getElementById('creation-nick');if(inp&&inp.value!==creationNick)inp.value=creationNick;const btn=document.getElementById('btn-create-confirm');if(btn)btn.disabled=!creationClass||!creationNick.trim()}
function renderCreationClassSelector(){
const el=document.getElementById('creation-class-selector');
if(!el)return;
el.innerHTML='';
Object.keys(CLASSES).forEach(cid=>{
const c=CLASSES[cid];
const btn=document.createElement('button');
btn.className='class-btn'+(creationClass===cid?' active':'');
btn.onclick=function(){selectCreationClass(cid)};
btn.innerHTML='<span class="cb-icon">'+c.icon+'</span><span><span class="cb-name">'+tr(c.name)+'</span><br><span class="cb-desc">'+tr(c.desc)+'</span></span>';
el.appendChild(btn);
});
}
function selectCreationClass(cid){if(!CLASSES[cid])return;creationClass=cid;renderCreation()}
function openStatDetail(key,useCreation){
const def=STAT_DEFS[key];
if(!def)return;
const cur=useCreation?creationTempStats[key]:((currentScreen==='character')?tempStats[key]:state.baseStats[key]);
let rows='';
let nextMarked=false;
def.breakpoints.forEach(bp=>{
const active=cur>=bp.value;
const isNext=!active&&!nextMarked;
if(isNext)nextMarked=true;
const status=active?'<span style="color:#68d391">'+L('✓ активно','✓ active')+'</span>':(isNext?'<span style="color:var(--accent)">'+L('осталось','left')+' '+(bp.value-cur)+'</span>':'<span style="color:var(--muted)">'+L('закрыто','locked')+'</span>');
rows+='<div class="stat-bp-row'+(active?' active':'')+'"><span class="stat-bp-num">'+bp.value+'</span><span class="stat-bp-text">'+tr(bp.text)+'</span>'+status+'</div>';
});
const body='<div class="skill-modal-head"><span class="skill-modal-icon">'+def.icon+'</span><div><div class="skill-modal-title">'+tr(def.name)+' <span style="color:var(--muted);font-size:0.7rem">'+def.short+'</span></div><div class="skill-modal-sub">'+L('Текущее значение','Current value')+': <strong style="color:var(--accent)">'+cur+'</strong></div></div></div>'+
'<div>'+L('За 1 очко','Per point')+': <strong>'+tr(def.perPoint)+'</strong></div>'+
'<div style="font-size:0.68rem;color:var(--muted);margin-top:4px">'+L('Пороги (считаются по итоговому значению, бонусы суммируются):','Breakpoints (based on the final value, bonuses stack):')+'</div>'+
'<div class="skill-level-table">'+rows+'</div>';
showModal(def.icon+' '+tr(def.name),body,[{label:L('Закрыть','Close'),primary:true,onClick:()=>{}}]);
}
function changeCreationStat(key,delta){
if(!STAT_DEFS[key])return;
if(delta>0&&creationTempFree>0){creationTempStats[key]++;creationTempFree--}
else if(delta<0&&creationTempStats[key]>CREATION_MIN_STAT){creationTempStats[key]--;creationTempFree++}
renderCreation();
}
function renderCreationStats(){
const el=document.getElementById('creation-stats');
if(!el)return;
let html='';
STAT_KEYS.forEach(k=>{
const def=STAT_DEFS[k];
const val=creationTempStats[k];
html+='<div class="stat-block">'+
'<div class="stat-row"><span class="stat-name" onclick="openStatDetail(\''+k+'\',true)" title="'+tr(def.perPoint)+'">'+def.icon+' '+tr(def.name)+' <span class="stat-short">'+def.short+'</span></span>'+
'<div class="stat-controls">'+
'<button class="stat-btn" id="c-btn-minus-'+k+'" onclick="changeCreationStat(\''+k+'\',-1)" '+(val<=CREATION_MIN_STAT?'disabled':'')+'>-</button>'+
'<strong id="c-val-'+k+'" class="stat-val">'+val+'</strong>'+
'<button class="stat-btn" id="c-btn-plus-'+k+'" onclick="changeCreationStat(\''+k+'\',1)" '+(creationTempFree<=0?'disabled':'')+'>+</button>'+
'</div></div>'+
'</div>';
});
el.innerHTML=html;
}
function renderCreation(){
renderCreationRaceSelector();
renderCreationGenderSelector();
renderCreationClassSelector();
renderCreationStats();
const nickEl=document.getElementById('creation-nick');
if(nickEl&&nickEl.value!==creationNick)nickEl.value=creationNick;
const fp=document.getElementById('c-free-points');
if(fp)fp.textContent=creationTempFree;
const confirmBtn=document.getElementById('btn-create-confirm');
if(confirmBtn)confirmBtn.disabled=!creationClass||!String(creationNick||'').trim();
if(typeof applyI18n==='function')applyI18n(document.getElementById('screen-creation'));
}

/* ============ SKILLS MODAL ============ */
function openSkillDetail(skillId){
const cls=getClassDef();
if(!cls)return;
let sk=null,isPassive=false;
for(const s of cls.active)if(s.id===skillId){sk=s;break}
if(!sk)for(const s of cls.passive)if(s.id===skillId){sk=s;isPassive=true;break}
if(!sk)return;
const curLv=state.skills[sk.id]||0;
let rows='';
for(let lv=1;lv<=10;lv++){
const eff=isPassive?getPassiveEffectText(sk,lv):getActiveEffectText(sk,lv);
const isCurrent=lv===curLv;
const isNext=curLv===0?lv===1:lv===curLv+1;
const style=isCurrent?'color:var(--accent);font-weight:bold;':(isNext?'color:#68d391;':'');
rows+='<div class="skill-level-row" style="'+style+'">'+L('Ур. ','Lv. ')+lv+': '+eff+'</div>';
}
const extra=isPassive?'':(L(' • КД: ',' • CD: ')+(sk.cd||0)+L('с • Время: ×','s • Time: ×')+(sk.timeMult||1.0).toFixed(1));
const nextLv=curLv+1;
const cost=curLv>=10?0:getSkillGoldCost(sk.id,nextLv);
const canUp=curLv<10&&(state.credits||0)>=cost;
const btnLabel=curLv>=10?L('Макс. уровень','Max level'):((curLv===0?L('Открыть','Unlock'):L('Улучшить до ','Upgrade to ')+nextLv)+' ('+cost+' '+L('золота','gold')+')');
const body='<div class="skill-modal-head">'+
'<span class="skill-modal-icon">'+sk.icon+'</span>'+
'<div><div class="skill-modal-title">'+tr(sk.name)+'</div>'+
'<div class="skill-modal-sub">'+(isPassive?L('Пассив','Passive'):L('Актив','Active'))+extra+' • '+(curLv===0?L('Закрыто','Locked'):L('Ур. ','Lv. ')+curLv+'/10')+'</div></div>'+
'</div>'+
'<div>'+tr(sk.desc)+'</div>'+
'<div class="skill-level-table">'+rows+'</div>'+
'<div style="font-size:0.72rem;color:var(--muted)">'+L('Золото','Gold')+': <strong style="color:var(--accent)">'+(state.credits||0)+'</strong>'+(curLv<10?' • '+L('Цена','Cost')+': <strong style="color:'+(canUp?'#68d391':'#ff8b8b')+'">'+cost+' '+L('золота','gold')+'</strong>':'')+'</div>';
const actions=[
{label:btnLabel,primary:true,disabled:!canUp,onClick:()=>{unlockOrUpgradeSkill(sk.id);openSkillDetail(sk.id)}},
{label:L('Закрыть','Close'),onClick:()=>{}}
];
showModal(langTitle(sk.name),body,actions);
}
function langTitle(name){return tr(name)}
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
btn.onclick=function(){invSelected={type:'gear',key:key,id:item.id,uid:item.uid||null};renderInventoryTab()};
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
btn.onclick=function(){invSelected={type:'mat',id:matId};renderInventoryTab()};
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
btn.onclick=function(){invSelected={type:'quest',id:q.id};renderInventoryTab()};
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

/* ============ SCREEN RENDERERS / QUEST TRACKER ============ */
function renderHeader(){
const p=calcDerivedStats(state.baseStats,state.equipped);
const curHp=Math.max(0,Math.min(state.currentHp,p.maxHp));
const hpPct=p.maxHp>0?Math.max(0,Math.min(100,(curHp/p.maxHp)*100)):0;
const xpPct=state.level>=MAX_LEVEL?100:Math.max(0,Math.min(100,(state.xp/xpNeeded(state.level))*100));
const cls=getClassDef();
const creditsEl=document.getElementById('hdr-credits');
if(creditsEl)creditsEl.textContent=state.credits;
const lvlEl=document.getElementById('hdr-char-lvl');
if(lvlEl)lvlEl.textContent=''+getPlayerLevel();
const nameEl=document.getElementById('hud-name');
const rawNick=state.nick||loginUser||'Странник';
const nick=(rawNick==='Странник'||rawNick==='Wanderer')?L('Странник','Wanderer'):rawNick;
if(nameEl)nameEl.textContent=nick;
const playerEl=document.getElementById('hud-player');
if(playerEl)playerEl.title=L('Персонаж: ','Character: ')+nick;
const hpBarEl=document.getElementById('hdr-hp-bar');
if(hpBarEl)hpBarEl.style.width=hpPct+'%';
const hpTextEl=document.getElementById('hdr-hp-text');
if(hpTextEl)hpTextEl.textContent=curHp+'/'+p.maxHp;
const xpBarEl=document.getElementById('hdr-xp-bar');
if(xpBarEl)xpBarEl.style.width=xpPct+'%';
const xpTextEl=document.getElementById('hdr-xp-text');
if(xpTextEl)xpTextEl.textContent=Math.round(xpPct)+'%';
const hpWrap=document.getElementById('hud-hp-wrap');
if(hpWrap)hpWrap.title=L('Здоровье: ','Health: ')+curHp+' / '+p.maxHp;
const xpWrap=document.getElementById('hud-xp-wrap');
if(xpWrap)xpWrap.title=L('Опыт: ','XP: ')+(state.level>=MAX_LEVEL?L('МАКС','MAX'):state.xp+' / '+xpNeeded(state.level));
const classIconEl=document.getElementById('hud-class-icon');
if(classIconEl&&cls)classIconEl.textContent=cls.titleIcon||cls.icon;
const hudAvatar=document.getElementById('hud-avatar');
if(hudAvatar)hudAvatar.textContent=PLAYER_AVATAR;
updateMuteIcon();
}
function renderCity(){
const nodesWrap=document.getElementById('city-map-nodes');
if(!nodesWrap)return;
nodesWrap.innerHTML='';
CITY_LOCATIONS.forEach(loc=>{
const btn=document.createElement('button');
btn.className='map-node';
btn.style.left=loc.x+'%';
btn.style.top=loc.y+'%';
btn.onclick=function(){enterCityLocation(loc.target)};
btn.innerHTML='<span class="node-icon">'+loc.icon+'</span><span class="node-label">'+tr(loc.short)+'</span>';
const marker=getQuestNodeMarker(loc.target);
if(marker)btn.innerHTML+=questMarkerHtml(marker,'node-badge');
if(loc.target==='tavern'&&getQuestNodeMarker('tavern'))btn.classList.add('tavern-glow');
nodesWrap.appendChild(btn);
});
}
const questZoneOpen={};
function resolveZoneQuestZoneId(qid,seen){
const q=QUESTS[qid];
if(!q)return null;
if(qid.indexOf('story')===0||qid==='scroll')return null;
if(q.zone&&isHuntZone(q.zone))return q.zone;
if(q.goal&&q.goal.zone&&isHuntZone(q.goal.zone))return q.goal.zone;
if(q.goal&&q.goal.enemyId){
for(const zid of Object.keys(HUNT_ZONES)){if((HUNT_ZONES[zid].enemies||[]).some(e=>e.id===q.goal.enemyId))return zid}
}
if(q.after&&q.after!==qid){
seen=seen||{};
if(seen[qid])return null;
seen[qid]=true;
const pz=resolveZoneQuestZoneId(q.after,seen);
if(pz)return pz;
}
return null;
}
function isHuntZoneQuest(qid){return !!resolveZoneQuestZoneId(qid)}
function isTavernQuest(qid){return !!QUESTS[qid]&&!isHuntZoneQuest(qid)}
function getTavernQuestIds(){return Object.keys(QUESTS).filter(isTavernQuest)}
function getZoneQuestIds(zoneId){return Object.keys(QUESTS).filter(qid=>isHuntZoneQuest(qid)&&getQuestZoneId(qid)===zoneId)}
function getQuestZoneId(qid){
return resolveZoneQuestZoneId(qid)||'forest';
}
function getQuestMarker(qid){
const q=QUESTS[qid];
if(!q||!isQuestUnlocked(qid))return null;
const st=state.quests[qid];
const status=st&&st.status?st.status:'none';
/* Индикатор нового квеста — только доступные к принятию задания (!), не активные/готовые */
if(status!=='none')return null;
const repeat=!!q.repeatable;
return {symbol:'!',tone:'available',priority:repeat?2:3,repeat:repeat,label:repeat?L('Доступно повторяемое задание','Repeatable quest available'):L('Доступен новый квест','New quest available')};
}
function pickQuestMarker(qids){
let best=null;
(qids||[]).forEach(qid=>{const m=getQuestMarker(qid);if(m&&(!best||m.priority>best.priority))best=m});
return best;
}
function questMarkerHtml(marker,extraClass){
if(!marker)return '';
const cls='quest-marker quest-marker-'+marker.tone+(marker.repeat?' quest-marker-repeat':'');
return '<span class="'+extraClass+' '+cls+'" title="'+marker.label+'">'+marker.symbol+'</span>';
}
function getQuestNodeMarker(target){
const qids=Object.keys(QUESTS).filter(qid=>{
if(target==='tavern')return isTavernQuest(qid);
if(target==='hunt')return isHuntZoneQuest(qid);
return isHuntZoneQuest(qid)&&getQuestZoneId(qid)===target;
});
return pickQuestMarker(qids);
}
function hasAvailableQuest(){
return Object.keys(QUESTS).some(qid=>{const m=getQuestMarker(qid);return m&&m.symbol==='!'});
}
function getQuestNodeBadge(target){
const m=getQuestNodeMarker(target);
return m?m.label:null;
}
function getZoneQuestMarker(zoneId){
return pickQuestMarker(getZoneQuestIds(zoneId));
}
function getZoneQuestBadge(zoneId){
const m=getZoneQuestMarker(zoneId);
return m?m.label:null;
}
function isChainHidden(qid){
const q=QUESTS[qid];
if(!q||!q.after)return false;
const prev=state.quests[q.after];
return !prev||prev.status!=='completed';
}
function setTavernNpcBadges(){
const b=document.getElementById('npc-quest-badge-aldric');
if(!b)return;
const m=pickQuestMarker(getTavernQuestIds());
if(!m){b.style.display='none';return}
b.style.display='block';
b.textContent=m.symbol;
b.title=m.label;
b.className='npc-quest-badge quest-marker quest-marker-'+m.tone+(m.repeat?' quest-marker-repeat':'');
}
function showTavernIntroDialog(){
const body='<div class="dialogue-scene">'+
'<div class="dialogue-quote">«'+L('Приветствую, странник. Старый Город давно не видел столь смелого взгляда. Тёмный лес уже пробудился — прими первое испытание, и пусть твой клинок не дрогнет.','Greetings, wanderer. The Old City has not seen such a bold gaze in many a year. The Dark Forest has already stirred — take up the first trial, and may your blade hold true.')+'»</div>'+
'<div class="dialogue-speaker">— '+L('Магистр Алдрик','Magister Aldric')+'</div>'+
'</div>';
showModal(L('Разговор у очага','Fireside Talk'),body,
[{label:L('Принять испытание','Take up the trial'),primary:true,onClick:()=>{if(isQuestUnlocked('story1'))acceptQuest('story1');closeModal();}},
{label:L('Позже','Later'),onClick:()=>{}}]);
}
function buildQuestCard(qid){
const q=QUESTS[qid];
if(!q)return null;
const st=state.quests[qid]||{status:'none'};
const unlocked=isQuestUnlocked(qid);
const card=document.createElement('div');
card.className='quest-card'+(unlocked?'':' locked');
card.setAttribute('data-quest-id',qid);
let statusText='',btnHtml='';
if(!unlocked){
 statusText='<span style="color:var(--muted)">'+getQuestLockReason(qid)+'</span>';
}else if(st.status==='none'){
 statusText=L('Не принято.','Not accepted.')+' <span style="color:var(--muted);font-size:0.68rem">'+getQuestProgressText(qid)+'</span>';
 btnHtml='<button class="btn" onclick="acceptQuest(\''+qid+'\')">'+L('Принять','Accept')+'</button>';
}else if(st.status==='active'){
 if(checkQuestReady(qid)){
  statusText='<strong style="color:#68d391">'+L('Готово!','Ready!')+'</strong>';
  btnHtml='<button class="btn" onclick="completeQuest(\''+qid+'\')">'+L('Сдать','Turn in')+'</button>';
 }else{
  statusText='<strong>'+L('В процессе','In progress')+'</strong>. <span style="color:var(--muted);font-size:0.68rem">'+getQuestProgressText(qid)+'</span>';
 }
}else if(st.status==='completed'){
 statusText='<strong style="color:#68d391">'+L('Завершено.','Completed.')+'</strong>';
}
const rewardText=[];
const totalGold=(q.reward.credits||0)+(q.reward.bonusGold||0);
if(totalGold)rewardText.push(totalGold+' '+L('золота','gold'));
if(q.reward.xp)rewardText.push(q.reward.xp+' XP');
if(q.reward.statPoints)rewardText.push('+'+q.reward.statPoints+' '+L('стат','stats'));
if(Array.isArray(q.reward.scrolls))q.reward.scrolls.forEach(sc=>{
 if(!sc||!sc.id)return;
 const sd=typeof getStackDef==='function'?getStackDef(sc.id):null;
 const nm=sd?L(sd.name,sd.nameEn):sc.id;
 const lo=Math.max(1,Math.floor(Number(sc.min)||1));
 const hi=Math.max(lo,Math.floor(Number(sc.max)||lo));
 rewardText.push(nm+' ×'+(lo===hi?String(lo):lo+'–'+hi));
});
card.innerHTML='<div class="quest-title">'+tr(q.name)+(q.repeatable?' <span class="quest-repeat">'+L('Повторяемое','Repeatable')+'</span>':'')+'</div>'+
'<div class="quest-desc">'+tr(q.desc)+'</div>'+
'<div class="quest-status'+(st.status==='active'&&unlocked&&checkQuestReady(qid)?' ready':'')+'">'+statusText+' <span style="color:var(--accent)">'+L('Награда','Reward')+': '+rewardText.join(', ')+'</span></div>'+
(btnHtml?'<div class="quest-actions">'+btnHtml+'</div>':'');
return card;
}
function getQuestTrackerActive(){
const ids=[];
Object.keys(QUESTS).forEach(qid=>{
const st=state.quests[qid];
if(st&&st.status==='active')ids.push(qid);
});
return ids;
}
function getQuestTrackerCompleted(){
const ids=[];
Object.keys(QUESTS).forEach(qid=>{
const st=state.quests[qid];
if(st&&st.status==='completed')ids.push(qid);
});
return ids;
}
function renderQuestTracker(){
const btn=document.getElementById('quest-tracker-btn');
const panel=document.getElementById('quest-tracker-panel');
if(!btn||!panel)return;
const collapsed=state.questTracker?state.questTracker.collapsed!==false:true;
btn.title=L(collapsed?'Показать трекер':'Скрыть трекер',collapsed?'Show tracker':'Hide tracker');
btn.setAttribute('aria-expanded',collapsed?'false':'true');
const active=getQuestTrackerActive();
const hasNew=hasAvailableQuest();
btn.classList.toggle('pulse',hasNew);
btn.textContent='📜';
panel.style.display=collapsed?'none':'block';
if(!collapsed){
const header=document.querySelector('header');
const bottom=header&&header.getBoundingClientRect?header.getBoundingClientRect().bottom:40;
const top=Math.max(6,Math.round(bottom||40)+4);
panel.style.top=top+'px';
if(typeof window!=='undefined'&&window.innerHeight)panel.style.maxHeight=Math.max(90,Math.min(320,window.innerHeight-top-12))+'px';
let html='<div class="qt-title">📜 '+L('Активные квесты','Active quests')+'</div>';
if(active.length){
active.forEach(qid=>{
const q=QUESTS[qid];
const ready=typeof checkQuestReady==='function'&&checkQuestReady(qid);
html+='<div class="qt-row'+(ready?' ready':'')+'" data-quest-id="'+qid+'"><span class="qt-mark">'+(ready?'?':'…')+'</span><span class="qt-name">'+tr(q.name)+'</span><span class="qt-status">'+(ready?L('Готово!','Ready!'):L('В процессе','In progress'))+'</span></div>';
});
}else{html+='<div class="qt-empty">'+L('Нет активных квестов.','No active quests.')+'</div>';}
const completed=getQuestTrackerCompleted();
const historyOpen=!!(state.questTracker&&state.questTracker.historyOpen);
html+='<button type="button" class="qt-history-btn" onclick="toggleQuestHistory()" aria-expanded="'+(historyOpen?'true':'false')+'"><span>📜 '+L('История выполненных квестов','Completed quests history')+'</span>'+(completed.length?'<span class="qt-history-count">'+completed.length+'</span>':'')+'</button>';
if(historyOpen){
if(completed.length){
html+='<div class="qt-history-list">';
completed.forEach(qid=>{
html+='<div class="qt-row qt-history-row" data-quest-id="'+qid+'"><span class="qt-mark">✓</span><span class="qt-name">'+tr(QUESTS[qid].name)+'</span><span class="qt-status">'+L('Выполнено','Completed')+'</span></div>';
});
html+='</div>';
}else{html+='<div class="qt-empty">'+L('Выполненных квестов пока нет.','No completed quests yet.')+'</div>';}
}
panel.innerHTML=html;
}
}
function toggleQuestTracker(){
if(!state.questTracker||typeof state.questTracker!=='object')state.questTracker={collapsed:true,historyOpen:false};
state.questTracker.collapsed=!state.questTracker.collapsed;
if(typeof saveState==='function')saveState();
renderQuestTracker();
}
function toggleQuestHistory(){
if(!state.questTracker||typeof state.questTracker!=='object')state.questTracker={collapsed:false,historyOpen:false};
state.questTracker.historyOpen=!state.questTracker.historyOpen;
if(typeof saveState==='function')saveState();
renderQuestTracker();
}
function renderTavern(){
const container=document.getElementById('tavern-quests');
if(!container)return;
container.innerHTML='';
const qids=getTavernQuestIds().filter(qid=>{
const st=state.quests[qid];
if(st&&st.status==='completed')return false;
return !isChainHidden(qid);
});
qids.forEach(qid=>{const card=buildQuestCard(qid);if(card)container.appendChild(card)});
if(!qids.length){
const empty=document.createElement('div');
empty.className='zone-quests-empty';
empty.textContent=L('Нет доступных заданий.','No available quests.');
container.appendChild(empty);
}
setTavernNpcBadges();
const profBtn=document.getElementById('btn-profession-choice');
if(profBtn)profBtn.style.display=(isProfessionUnlocked()&&!state.profession)?'inline-block':'none';
const prof2Btn=document.getElementById('btn-profession2-choice');
if(prof2Btn)prof2Btn.style.display=(isSecondProfessionUnlocked()&&!state.profession2)?'inline-block':'none';
}
function renderZoneNpc(zone){
const el=document.getElementById('forest-npc');
if(!el)return;
const npc=zone&&(zone.npc||(typeof ZONE_NPCS!=='undefined'?ZONE_NPCS[zone.id]:null));
if(!npc){el.innerHTML='';el.style.display='none';return;}
el.style.display='flex';
el.setAttribute('data-zone-npc',npc.id);
const marker=getZoneQuestMarker(zone.id);
el.innerHTML='<div class="npc-avatar-wrap"><div class="npc-avatar">'+npc.avatar+'</div>'+questMarkerHtml(marker,'npc-quest-badge')+'</div>'+
'<div class="dialogue-box">'+
'<div class="npc-name">'+L(npc.nameRu,npc.nameEn)+'</div>'+
'<div class="npc-role">'+L(npc.roleRu,npc.roleEn)+'</div>'+
'<div class="zone-npc-quote">'+L(npc.descRu,npc.descEn)+'</div>'+
'</div>';
}
function renderZoneQuests(zone){
const el=document.getElementById('forest-quests');
if(!el)return;
const all=zone?getZoneQuestIds(zone.id):[];
el.innerHTML='';
if(!all.length){el.style.display='none';return;}
el.style.display='flex';
const title=document.createElement('div');
title.className='zone-quests-title';
title.textContent='📜 '+L('Задания зоны','Zone quests');
el.appendChild(title);
const qids=all.filter(qid=>{
const st=state.quests[qid];
if(st&&st.status==='completed')return false;
return !isChainHidden(qid);
});
if(!qids.length){
const empty=document.createElement('div');
empty.className='zone-quests-empty';
empty.textContent=L('В этой зоне нет доступных заданий.','No available quests in this zone.');
el.appendChild(empty);
return;
}
qids.forEach(qid=>{const card=buildQuestCard(qid);if(card)el.appendChild(card)});
}

/* ============ TRADE / CRAFT / MINE / ARENA / HUNT RENDERERS ============ */
function renderTrade(){
 const title=document.getElementById('trade-title');
 if(title)title.textContent='🏪 '+L('Торговый квартал','Trade Quarter');
 const wrap=document.getElementById('trade-vendors');
 if(!wrap)return;
 wrap.innerHTML='';
 Object.keys(SHOP_VENDORS).forEach(vid=>{
  const v=SHOP_VENDORS[vid];
  const card=document.createElement('div');
  card.className='compact-card';
  card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+v.icon+'</span><span class="compact-card-name">'+L(v.nameRu,v.nameEn)+'</span></div>'+
   '<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(v.descRu,v.descEn)+'</div>'+
   '<button class="btn" data-vendor="'+vid+'">'+L('Войти','Enter')+'</button>';
  card.querySelector('[data-vendor]').onclick=function(){openShopVendor(vid)};
  wrap.appendChild(card);
 });
}
function renderShop(){
 const def=getShopVendorDef(shopVendor);
 if(!def.tabs.some(t=>t.id===shopTab)&&def.tabs.length)shopTab=def.tabs[0].id;
 const title=document.getElementById('shop-title');
 if(title)title.textContent=def.icon+' '+L(def.nameRu,def.nameEn);
 const back=document.getElementById('shop-back-btn');
 if(back)back.textContent='← '+L('Торговый квартал','Trade Quarter');
 const vIcon=document.getElementById('shop-vendor-icon');
 if(vIcon)vIcon.textContent=def.npcIcon;
 const vName=document.getElementById('shop-vendor-name');
 if(vName)vName.textContent=L(def.npcRu,def.npcEn);
 const viName=document.getElementById('shop-vendor-info-name');
 if(viName)viName.textContent=def.npcIcon+' '+L(def.npcRu,def.npcEn);
 const viDesc=document.getElementById('shop-vendor-info-desc');
 if(viDesc)viDesc.textContent=L(def.descRu,def.descEn);
 const tabsEl=document.getElementById('shop-tabs');
 if(tabsEl){
  tabsEl.innerHTML='';
  def.tabs.forEach(t=>{
   const btn=document.createElement('button');
   btn.className='inv-subtab'+(shopTab===t.id?' active':'');
   btn.textContent=L(t.ru,t.en);
   btn.onclick=function(){switchShopTab(t.id)};
   tabsEl.appendChild(btn);
  });
 }
 const grid=document.getElementById('shop-grid');
 if(!grid)return;
 grid.innerHTML='';
 getShopOffers(def.id,shopTab).forEach(offer=>{
  const btn=document.createElement('button');
  btn.className='compact-item'+(shopSelectedOffer===offer.id?' selected':'');
  btn.setAttribute('data-offer-id',offer.id);
  btn.setAttribute('data-item-type',getItemTradeType(offer));
  btn.setAttribute('data-grade',getOfferGrade(offer)||'');
  btn.onclick=function(){shopSelectedOffer=offer.id;renderShop()};
  btn.innerHTML=iconWithGradeHtml(offer.icon,getOfferGrade(offer),'ci-icon')+'<span class="ci-name">'+offerDisplayName(offer)+'</span><span class="ci-price">'+offer.price+' '+L('золота','gold')+'</span>';
  grid.appendChild(btn);
 });
 const detail=document.getElementById('shop-detail');
 if(!detail)return;
 const found=typeof findShopOfferById==='function'?findShopOfferById(shopSelectedOffer):SHOP_ITEMS.find(o=>o.id===shopSelectedOffer);
 const offer=found&&getShopOfferVendor(found)===def.id&&getShopOfferTab(found)===shopTab?found:null;
 if(!offer){detail.className='inv-action-panel empty';detail.innerHTML=L('Нажмите на товар.','Tap a product.');return}
 const canBuy=state.credits>=offer.price;
 detail.className='inv-action-panel';
 detail.innerHTML='<div class="item-detail-head">'+iconWithGradeHtml(offer.icon,getOfferGrade(offer),'item-detail-icon')+'<span class="item-detail-title">'+offerDisplayName(offer)+'</span></div>'+
 (offer.type==='item'&&offer.item?itemDescHtml(offer.item):'<div>'+tr(offer.desc||'')+'</div>')+
 '<div>'+L('Цена','Price')+': <strong style="color:var(--accent)">'+offer.price+' '+L('золота','gold')+'</strong></div>'+
 '<div class="inv-action-buttons"><button class="btn" '+(canBuy?'':'disabled')+' onclick="buyShopItem(\''+offer.id+'\')">'+L('Купить','Buy')+'</button></div>';
}
function renderMaterialsStrip(elId){
const el=document.getElementById(elId);
if(!el)return;
el.innerHTML='';
const matIds=Object.keys(MATERIALS);
if(matIds.length===0){
el.innerHTML='<span class="mat-empty">'+L('Материалов пока нет.','No materials yet.')+'</span>';
return;
}
matIds.forEach(matId=>{
const count=state.materials[matId]||0;
const mat=MATERIALS[matId];
const chip=document.createElement('div');
chip.className='mat-chip';
chip.title=tr(mat.desc);
chip.innerHTML='<span style="font-size:0.78rem">'+mat.icon+'</span><span>'+tr(mat.name)+'</span><span style="color:var(--accent);font-weight:bold">'+count+'</span>';
el.appendChild(chip);
});
}
function renderCraftQuarter(){
const title=document.getElementById('craft-title');
if(title)title.textContent='🛠 '+L('Ремесленный квартал','Craft Quarter');
const wrap=document.getElementById('craft-quarter-npcs');
if(!wrap)return;
wrap.innerHTML='';
Object.keys(CRAFT_NPCS).forEach(npcId=>{
const n=CRAFT_NPCS[npcId];
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+n.icon+'</span><span class="compact-card-name">'+L(n.nameRu,n.nameEn)+'</span></div>'+
'<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(n.roleRu,n.roleEn)+'</div>'+
'<button class="btn" data-craft-npc="'+npcId+'">'+L('Войти','Enter')+'</button>';
card.querySelector('[data-craft-npc]').onclick=function(){openCraftNpc(npcId)};
wrap.appendChild(card);
});
}
function renderWorkshop(){
const n=getCraftNpcDef(craftNpc);
const title=document.getElementById('workshop-title');
if(title)title.textContent=n.icon+' '+L(n.nameRu,n.nameEn);
const back=document.getElementById('workshop-back-btn');
if(back)back.textContent='← '+L('Ремесленный квартал','Craft Quarter');
const vIcon=document.getElementById('workshop-vendor-icon');
if(vIcon)vIcon.textContent=n.npcIcon;
const vName=document.getElementById('workshop-vendor-name');
if(vName)vName.textContent=L(n.npcRu,n.npcEn);
const viName=document.getElementById('workshop-vendor-info-name');
if(viName)viName.textContent=n.npcIcon+' '+L(n.npcRu,n.npcEn);
const viDesc=document.getElementById('workshop-vendor-info-desc');
if(viDesc)viDesc.textContent=L(n.descRu,n.descEn);
renderMaterialsStrip('workshop-materials');
const grid=document.getElementById('workshop-recipe-grid');
if(!grid)return;
grid.innerHTML='';
const recipes=sortRecipesByTypeAndGrade(Array.isArray(n.recipes)?n.recipes:[]);
recipes.forEach(recipe=>{
const item=getRecipeDisplayItem(recipe);
const canCraft=canCraftRecipe(recipe);
const btn=document.createElement('button');
btn.className='compact-item'+(craftRecipeSelected===recipe.id?' selected':'');
btn.setAttribute('data-recipe-id',recipe.id);
btn.setAttribute('data-item-type',getItemTradeType(item));
btn.setAttribute('data-grade',item.grade||'');
btn.onclick=function(){craftRecipeSelected=recipe.id;renderWorkshop()};
btn.innerHTML=iconWithGradeHtml(item.icon,item.grade,'ci-icon')+'<span class="ci-name">'+itemDisplayName(item)+'</span>'+(canCraft?'<span class="ci-badge">✓</span>':'');
grid.appendChild(btn);
});
const detail=document.getElementById('workshop-detail');
if(!detail)return;
const r=recipes.find(x=>x.id===craftRecipeSelected);
if(!r){
detail.className='inv-action-panel empty';
detail.innerHTML=recipes.length?L('Нажмите на рецепт.','Tap a recipe.'):'<div>'+L('Рецептов пока нет.','No recipes yet.')+'</div><div style="color:var(--muted);font-size:0.68rem;margin-top:4px">'+L('Ассортимент будет пополняться.','The assortment will be expanded.')+'</div>';
return;
}
const cost=Object.keys(r.cost||{});
const canCraft=canCraftRecipe(r);
const costHtml=cost.map(matId=>{
const need=r.cost[matId];const have=state.materials[matId]||0;const mat=MATERIALS[matId];
const cls=have>=need?'have-enough':'not-enough';
const icon=mat?mat.icon:'❔';
const name=mat?tr(mat.name):matId;
return '<span class="recipe-cost-item '+cls+'">'+icon+' '+name+': '+have+'/'+need+'</span>';
}).join('');
let sourceHtml='';
if(r.sourceItemId){
const src=NG_CATALOG[r.sourceItemId];const have=countRecipeSource(r);
sourceHtml='<span class="recipe-cost-item '+(have>=1?'have-enough':'not-enough')+'">'+(src?iconWithGradeHtml(src.icon,getItemGrade(src),'recipe-cost-icon')+' '+itemDisplayName(src):r.sourceItemId)+': '+have+'/1</span>';
}
const goldCost=getRecipeGold(r);
const goldHtml=goldCost?'<span class="recipe-cost-item '+((state.credits||0)>=goldCost?'have-enough':'not-enough')+'">'+COIN_ICON+' '+L('Золото','Gold')+': '+(state.credits||0)+'/'+goldCost+'</span>':'';
const resultItem=typeof r.result==='string'?NG_CATALOG[r.result]:r.result;
const displayItem=getRecipeDisplayItem(r);
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head">'+iconWithGradeHtml(displayItem.icon,displayItem.grade,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(displayItem)+'</span></div>'+
'<div>'+tr(r.desc)+'</div>'+
'<div style="color:var(--accent)">'+itemDescHtml(resultItem)+'</div>'+
'<div style="display:flex;gap:3px;flex-wrap:wrap;font-size:0.66rem">'+sourceHtml+costHtml+goldHtml+'</div>'+
'<div class="inv-action-buttons"><button class="btn" '+(canCraft?'':'disabled')+' onclick="craftRecipe(\''+r.id+'\')">'+L('Создать','Craft')+'</button></div>';
}
function renderMine(){
const info=document.getElementById('mine-skill-info');
const list=document.getElementById('mine-ore-list');
if(!info||!list)return;
const ms=state.miningSkill;
const need=miningXpNeeded(ms.level);
info.innerHTML=L('Навык «Добыча руды»: ','Skill “Mining”: ')+'<strong>'+L('ур. ','Lv. ')+ms.level+'</strong> • '+L('Опыт: ','XP: ')+'<strong>'+ms.xp+' / '+(ms.level>=10?L('МАКС','MAX'):need)+'</strong>';
list.innerHTML='';
if(!ORES.length){
const empty=document.createElement('div');
empty.className='forest-note';
empty.style.textAlign='center';
empty.style.padding='6px';
empty.textContent=L('Руды пока нет.','No ores yet.');
list.appendChild(empty);
}
const cooldown=Date.now()<miningCooldownUntil;
ORES.forEach(ore=>{
const canMine=ms.level>=ore.reqLevel&&!cooldown;
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML=
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+ore.icon+'</span>'+
'<span class="compact-card-name">'+tr(ore.name)+'</span>'+
'</div>'+
'<button class="btn" '+(canMine?'':'disabled')+' onclick="mineOre(\''+ore.id+'\')">'+(ms.level<ore.reqLevel?L('Нужен ур. ','Requires Lv. ')+ore.reqLevel:(cooldown?L('Добыча...','Mining...'):L('⛏ Добыть','⛏ Dig')))+'</button>';
list.appendChild(card);
});
}

function renderArenaLobby(){
const botListEl=document.getElementById('bot-list');
if(!botListEl)return;
botListEl.innerHTML='';
ARENA_BOTS.forEach(bot=>{
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML=
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+bot.avatar+'</span>'+
'<span class="compact-card-name">'+tr(bot.name)+'</span>'+
'<span class="compact-card-lvl">Lvl '+bot.level+'</span>'+
'</div>'+
'<button class="btn" onclick="startCombat(\''+bot.id+'\',\'arena\')">'+L('⚔ Напасть','⚔ Attack')+'</button>';
botListEl.appendChild(card);
});
}
function renderHuntGrounds(){
const title=document.getElementById('hunt-title');
if(title)title.textContent='🏹 '+L('Охотничьи угодья','Hunting Grounds');
const note=document.getElementById('hunt-note');
if(note)note.textContent=L('Выберите зону охоты: в карточках указаны диапазон уровней и состав зоны.','Choose a hunting zone: cards show the level range and zone roster.');
const wrap=document.getElementById('hunt-zone-list');
if(!wrap)return;
wrap.innerHTML='';
Object.keys(HUNT_ZONES).forEach(zid=>{
const z=HUNT_ZONES[zid];
const card=document.createElement('div');
const zoneMarker=getZoneQuestMarker(zid);
card.className='compact-card'+(zoneMarker?' has-quest-badge':'');
card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+z.icon+'</span><span class="compact-card-name">'+L(z.nameRu,z.nameEn)+'</span><span class="compact-card-lvl">Lvl '+z.minLevel+'–'+z.maxLevel+'</span></div>'+
'<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(z.descRu,z.descEn)+'</div>'+
'<button class="btn" data-hunt-zone="'+zid+'">'+L('Войти','Enter')+'</button>';
if(zoneMarker)card.innerHTML+=questMarkerHtml(zoneMarker,'compact-quest-badge');
card.querySelector('[data-hunt-zone]').onclick=function(){openHuntZone(zid)};
wrap.appendChild(card);
});
}
function renderForestLobby(){
const zone=getHuntZone(huntZone)||HUNT_ZONES.forest;
const titleEl=document.getElementById('forest-title');
if(titleEl)titleEl.textContent=zone.icon+' '+L(zone.nameRu,zone.nameEn);
const backEl=document.getElementById('forest-back-btn');
if(backEl)backEl.textContent='← '+L('Охотничьи угодья','Hunting Grounds');
renderZoneNpc(zone);
renderZoneQuests(zone);
const listEl=document.getElementById('forest-enemy-list');
if(!listEl)return;
listEl.innerHTML='';
const now=Date.now();
(zone.enemies||[]).forEach(enemy=>{
let cdSec=0;
if(enemy.isBoss&&state.bossCooldown&&state.bossCooldown[enemy.id]>now){
cdSec=Math.ceil((state.bossCooldown[enemy.id]-now)/1000);
}
const card=document.createElement('div');
card.className='compact-card'+(enemy.isBoss?' boss':'');
let btnHtml=cdSec>0
?'<button class="btn" disabled>⏳ '+cdSec+' '+L('с','s')+'</button>'
:'<button class="btn" onclick="startCombat(\''+enemy.id+'\',\''+zone.id+'\')">'+L('🏹 Охотиться','🏹 Hunt')+'</button>';
const mechHtml=enemy.isBoss&&enemy.mechanic?'<div class="compact-card-note">'+enemy.mechanic.icon+' '+tr(enemy.mechanic.name)+(enemy.mechanic.descRu?': '+L(enemy.mechanic.descRu,enemy.mechanic.descEn):L(': кликайте по кругам, чтобы блокировать и наносить урон',': tap the circles to block and deal damage'))+'</div>':'';
card.innerHTML=
(enemy.isBoss?'<div class="compact-card-boss-tag">'+(enemy.avatar||'👑')+' '+L('БОСС','BOSS')+'</div>':'')+
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+enemy.avatar+'</span>'+
'<span class="compact-card-name">'+tr(enemy.name)+'</span>'+
'<span class="compact-card-lvl">Lvl '+enemy.level+'</span>'+
'</div>'+
mechHtml+
btnHtml;
listEl.appendChild(card);
});
const noteEl=document.getElementById('forest-note');
if(noteEl)noteEl.textContent=L(zone.descRu,zone.descEn)+' '+L('Редкий элитный противник (3%): усиленные статы, двойное золото и опыт ×1.5. Штраф фарма ниже уровня: разница 3–5 — ×0.5 опыт/лут, 6+ — 0.','Rare elite enemy (3%): boosted stats, double gold and ×1.5 XP. Low-level farming penalty: 3–5 difference — ×0.5 XP/loot, 6+ — none.');
}

/* ============ CHARACTER / SKILLS RENDERERS ============ */
function renderDerivedStatsList(d){
const el=document.getElementById('derived-stats-list');
if(!el)return;
const curHp=Math.min(state.currentHp,d.maxHp);
const n1=v=>(Math.round(v*10)/10).toFixed(1);
const pc=v=>Math.round(v*100)+'%';
const sec=v=>(60/Math.max(1,v)).toFixed(2)+L(' с',' s');
const row=(label,val)=>'<div class="derived-row"><span>'+label+'</span><strong>'+val+'</strong></div>';
const group=(title,rows)=>'<div class="derived-group">'+title+'</div>'+rows.map(r=>row(r[0],r[1])).join('');
let html='';
html+=group(L('Атака','Attack'),[
 [L('Ф. атака (pAtk)','P. Attack (pAtk)'),n1(d.pAtk)],
 [L('М. атака (mAtk)','M. Attack (mAtk)'),n1(d.mAtk)],
 [L('Шанс крита','Crit Chance'),n1(d.critChance)+'% <span class="dr-sub">('+Math.round(d.critRate)+' '+L('рейт.','rating')+')</span>'],
 [L('Сила крита','Crit Power'),'×'+(d.critPower/100).toFixed(2)],
 [L('Ф. пробивание','P. Penetration'),Math.round(d.pPen)+'%'],
 [L('М. пробивание','M. Penetration'),Math.round(d.mPen)+'%'],
 [L('Мощн. физ. умений','Phys. Skill Power'),pc(d.physSkillPower)],
 [L('Мощн. маг. умений','Magic Skill Power'),pc(d.magSkillPower)],
 [L('Дабл-атака (физ.)','Double Attack (phys.)'),pc(d.doubleAttackChance)],
 [L('Двойной каст (маг.)','Double Cast (magic)'),pc(d.doubleCastChance)]
]);
html+=group(L('Защита и здоровье','Defense and Health'),[
 [L('Здоровье','Health'),curHp+' / '+d.maxHp],
 [L('Регенерация','Regeneration'),n1(d.hpRegen)+' '+L('HP/с','HP/s')],
 [L('Ф. защита','P. Defense'),n1(d.pDef)+' <span class="dr-sub">('+n1(d.pDefPct)+'% '+L('резист','resist')+')</span>'],
 [L('М. защита','M. Defense'),n1(d.mDef)+' <span class="dr-sub">('+n1(d.mDefPct)+'% '+L('резист','resist')+')</span>'],
 [L('Снижение урона','Damage Reduction'),pc(d.dmgTakenReduction||0)],
 [L('Сопрот. криту','Crit Resist'),n1(d.critResist||0)+'%'],
 [L('Вампиризм','Lifesteal'),pc(d.lifesteal||0)],
 [L('Эффект лечения','Healing Effect'),pc(d.healingEff)],
 [L('Длит. баффов','Buff Duration'),pc(d.buffDuration)+(d.buffDurationFlat?' <span class="dr-sub">(+'+n1(d.buffDurationFlat)+L(' с',' s')+')</span>':'')],
 [L('Эффект баффов','Buff Effect'),pc(d.buffEffect)],
 [L('Сопрот. дебаффам','Debuff Resist'),pc(d.debuffResist)]
]);
html+=group(L('Скорость и прочее','Speed and Misc'),[
 [L('Скор. атаки','Attack Speed'),n1(d.atkSpd)+' <span class="dr-sub">('+sec(d.atkSpd)+')</span>'],
 [L('Скор. каста','Cast Speed'),n1(d.castSpd)+' <span class="dr-sub">('+sec(d.castSpd)+')</span>'],
 [L('Сниж. КД физ. умений','Phys. Skill Cooldown'),pc(d.physCdRed)],
 [L('Сниж. КД маг. умений','Magic Skill Cooldown'),pc(d.magCdRed)],
 [L('Шанс дропа','Drop Chance'),'+'+n1(d.dropChanceBonus)+'%'],
 [L('Шанс заточки','Enchant Chance'),'+'+Math.round((d.enchantChanceMult-1)*100)+'% <span class="dr-sub">(×'+d.enchantChanceMult.toFixed(2)+')</span>']
]);
const activeSets=getActiveSets();
if(activeSets.length){html+=group(L('Активные сеты','Active Sets'),activeSets.map(set=>[tr(set.name),describeSetBonuses(set,uiLang)]));}
el.innerHTML=html;
}
function renderSkillsTab(){
const infoEl=document.getElementById('skills-info');
const activeEl=document.getElementById('active-skills-list');
const passiveEl=document.getElementById('passive-skills-list');
if(!infoEl||!activeEl||!passiveEl)return;
const cls=getClassDef();
if(!cls)return;
infoEl.innerHTML=L('Класс: ','Class: ')+'<strong>'+(cls.titleIcon||cls.icon)+' '+tr(cls.title)+'</strong>'+(cls.profession?' <span style="color:var(--muted)">('+tr(cls.role||'')+')</span>':'')+' • '+L('Золото: ','Gold: ')+'<strong style="color:var(--accent)">'+(state.credits||0)+'</strong>';
const titleEl=document.getElementById('passive-col-title');
if(titleEl)titleEl.textContent=L('Пассивные (изученные работают)','Passive (learned active)');
renderQueueSlots();
renderAutoPotionBox();
renderTalentsBox();
renderSkillTiles(activeEl,cls.active,false);
renderSkillTiles(passiveEl,cls.passive,true);
}
function renderQueueSlots(){
const el=document.getElementById('queue-slots');
if(!el)return;
el.innerHTML='';
const cls=getClassDef();
for(let i=0;i<4;i++){
const slotId=state.skillQueue[i];
const sk=slotId?cls.active.find(s=>s.id===slotId):null;
const slot=document.createElement('div');
slot.className='queue-slot'+(sk?' filled':'');
slot.onclick=function(){openQueuePicker(i)};
if(sk){
slot.innerHTML=
'<span class="qs-num">'+(i+1)+'</span>'+
'<span class="qs-icon">'+sk.icon+'</span>'+
'<span class="qs-name">'+tr(sk.name)+'</span>';
}else{
slot.innerHTML=
'<span class="qs-num">'+(i+1)+'</span>'+
'<span class="qs-empty">+</span>'+
'<span class="qs-name" style="color:var(--muted)">'+L('пусто','empty')+'</span>';
}
el.appendChild(slot);
}
}
function openQueuePicker(slotIndex){
const cls=getClassDef();
if(!cls)return;
let html='<div style="margin-bottom:6px;font-size:0.74rem;color:var(--muted)">'+L('Выберите умение для слота ','Choose a skill for slot ')+(slotIndex+1)+'. '+L('В автобою сначала применяются готовые умения из очереди, базовая атака — когда остальные недоступны.','Auto-battle uses ready skills from the queue first; the basic attack is used when the others are unavailable.')+'</div><div class="queue-picker-list">';
cls.active.forEach(sk=>{
const lv=state.skills[sk.id]||0;
const locked=lv<1;
const cur=state.skillQueue[slotIndex]===sk.id;
html+='<button class="queue-picker-item'+(locked?' disabled':'')+'"'+(locked?' disabled':'')+' onclick="setQueueSlot('+slotIndex+',\''+sk.id+'\')">'+
'<span class="qp-icon">'+sk.icon+'</span>'+
'<div><div class="qp-name">'+tr(sk.name)+(cur?' ✓':'')+'</div>'+
'<div class="qp-desc">'+(locked?L('Закрыто','Locked'):L('Ур. ','Lv. ')+lv)+' • '+L('КД ','CD ')+(sk.cd||0)+L('с','s')+'</div></div>'+
'</button>';
});
html+='</div>';
const actions=[];
if(state.skillQueue[slotIndex]){
actions.push({label:L('Очистить слот','Clear slot'),onClick:()=>{clearQueueSlot(slotIndex)}});
}
actions.push({label:L('Закрыть','Close'),onClick:()=>{}});
showModal(L('Очередь умений слот ','Skill queue slot ')+(slotIndex+1),html,actions);
}
function renderTalentsBox(){
const el=document.getElementById('talents-box');
if(!el)return;
let html='<div class="talents-head" title="'+L('Таланты открываются на 25 уровне (после 2-й профессии)','Talents unlock at level 25 (after 2nd profession)')+'">✨ '+L('Таланты','Talents')+'</div>';
if(!isTalentsUnlocked()){
 el.innerHTML=html+'<div class="talents-locked">🔒 '+L('Таланты откроются на 25 уровне (после 2-й профессии)','Talents unlock at level 25 (after 2nd profession)')+'</div>';
 return;
}
const pool=getTalentPool(state.profession2);
const unlockedCount=pool.filter(t=>state.level>=(t.unlockLevel||TALENT_UNLOCK_LEVEL)).length;
const slots=Array.isArray(state.talents)?state.talents:[];
html+='<div class="talents-sub">'+L('Открыто: ','Unlocked: ')+unlockedCount+'/'+pool.length+' • '+L('Смена бесплатна','Free to change')+'</div>';
html+='<div class="talents-grid">';
for(let i=0;i<TALENT_SLOT_LEVELS.length;i++){
 const needLv=getTalentSlotUnlockLevel(i);
 const unlocked=state.level>=needLv;
 const id=slots[i];
 const t=id?getTalentDef(id):null;
 if(!unlocked){
  html+='<button class="talent-tile disabled" disabled title="'+L('Слот откроется на ','Slot unlocks at level ')+needLv+'">'+
   '<span class="tt-icon">🔒</span><span class="tt-name">'+L('Слот ','Slot ')+(i+1)+'</span><span class="tt-rank">'+L('Ур. ','Lv. ')+needLv+'</span></button>';
 }else if(t){
  html+='<button class="talent-tile maxed" onclick="openTalentPicker('+i+')" title="'+tr(t.desc)+'">'+
   '<span class="tt-icon">'+t.icon+'</span><span class="tt-name">'+tr(t.name)+'</span><span class="tt-rank">'+L('Ур. ','Lv. ')+(t.unlockLevel||TALENT_UNLOCK_LEVEL)+'</span></button>';
 }else{
  html+='<button class="talent-tile" onclick="openTalentPicker('+i+')" title="'+L('Выбрать талант','Choose a talent')+'">'+
   '<span class="tt-icon">＋</span><span class="tt-name">'+L('Слот ','Slot ')+(i+1)+'</span><span class="tt-rank">'+L('Пусто','Empty')+'</span></button>';
 }
}
html+='</div>';
el.innerHTML=html;
}
function openTalentPicker(slotIndex){
if(!isTalentsUnlocked())return;
const needLv=getTalentSlotUnlockLevel(slotIndex);
if(state.level<needLv){showToast(L('Слот откроется на ','Slot unlocks at level ')+needLv,'error');return}
const pool=getTalentPool(state.profession2);
const slots=Array.isArray(state.talents)?state.talents:[];
const cur=slots[slotIndex]||null;
let html='<div style="margin-bottom:6px;font-size:0.68rem;color:var(--muted)">'+L('Слот ','Slot ')+(slotIndex+1)+' • '+L('открыт на ','unlocks at ')+needLv+L(' ур. Смена талантов бесплатна.',' lv. Changing talents is free.')+'</div>';
html+='<div class="profession-choices talent-pool">';
pool.forEach(t=>{
 const locked=state.level<(t.unlockLevel||TALENT_UNLOCK_LEVEL);
 const equipped=slots[slotIndex]===t.id;
 const elsewhere=slots.indexOf(t.id)>=0&&!equipped;
 html+='<button class="profession-choice talent-pool-item'+(locked?' locked':'')+(equipped?' selected':'')+'"'+(locked?' disabled':'')+' onclick="chooseTalentFromModal('+slotIndex+',\''+t.id+'\')" title="'+tr(t.desc)+'">'+
 '<span class="prof-choice-icon">'+t.icon+'</span>'+
 '<span class="prof-choice-name">'+tr(t.name)+(equipped?' ✓':'')+'</span>'+
 '<span class="prof-choice-role">'+L('Ур. ','Lv. ')+(t.unlockLevel||TALENT_UNLOCK_LEVEL)+(locked?' • '+L('закрыто','locked'):'')+(elsewhere?' • '+L('в другом слоте','in another slot'):'')+'</span>'+
 '<span class="prof-choice-desc">'+tr(t.desc)+'</span>'+
 '</button>';
});
html+='</div>';
const actions=[];
if(cur)actions.push({label:L('Очистить слот','Clear slot'),onClick:()=>{clearTalentSlot(slotIndex);closeModal()}});
actions.push({label:L('Закрыть','Close'),onClick:()=>{}});
showModal(L('Таланты: слот ','Talents: slot ')+(slotIndex+1),html,actions,{className:'profession-modal-window'});
}
function chooseTalentFromModal(slotIndex,talentId){
if(chooseTalent(slotIndex,talentId))closeModal();
}
function getAutoPotionCount(){
return (state.inventory||[]).filter(it=>it&&it.slot==='consumable'&&(it.heal||0)>0).length;
}
function renderAutoPotionBox(){
const el=document.getElementById('auto-potion-box');
if(!el)return;
const ap=(state.autoPotion&&typeof state.autoPotion==='object')?state.autoPotion:{enabled:false,threshold:35};
const th=Math.max(5,Math.min(95,Math.round((ap.threshold||35)/5)*5));
el.innerHTML=
'<label title="'+L('Использовать зелья автоматически при падении HP ниже порога','Automatically use potions when HP falls below the threshold')+'">'+
'<input type="checkbox" id="auto-potion-enabled" '+(ap.enabled?'checked':'')+' onchange="setAutoPotionEnabled(this.checked)">'+
'<span>'+L('Автозелья','Auto Potions')+'</span></label>'+
'<button class="stat-btn ap-step" type="button" onclick="changeAutoPotionThreshold(-5)" '+(th<=5?'disabled':'')+'>−</button>'+
'<span class="ap-val" id="auto-potion-threshold">'+th+'%</span>'+
'<button class="stat-btn ap-step" type="button" onclick="changeAutoPotionThreshold(5)" '+(th>=95?'disabled':'')+'>+</button>'+
'<span class="ap-status">'+(ap.enabled?L('ниже ','below ')+'<b>'+th+'%</b> HP':'<b>'+L('выкл.','off')+'</b>')+' • 🧪 <b>'+getAutoPotionCount()+'</b></span>';
}
function renderSkillTiles(container,list,isPassive){
container.innerHTML='';
list.forEach(sk=>{
const lv=state.skills[sk.id]||0;
const tile=document.createElement('div');
tile.className='skill-tile'+(lv===0?' locked':'');
tile.onclick=function(){openSkillDetail(sk.id)};
const cost=lv>=10?0:getSkillGoldCost(sk.id,lv+1);
tile.title=lv>=10?L('Максимальный уровень','Maximum level'):L('Цена улучшения: ','Upgrade cost: ')+cost+' '+L('золота','gold');
const lvlText=lv===0?'🔒':(lv>=10?L('МАКС','MAX'):lv+'/10');
const lvlClass=lv>=10?' max':'';
tile.innerHTML=
'<div class="skill-tile-icon">'+sk.icon+'</div>'+
'<div class="skill-tile-name">'+tr(sk.name)+'</div>'+
'<div class="skill-tile-lvl'+lvlClass+'">'+lvlText+(lv>=10?'':' • '+cost+L(' з.','g'))+'</div>';
container.appendChild(tile);
});
}
function renderStatsRows(){
const el=document.getElementById('stats-rows');
if(!el)return;
let html='';
STAT_KEYS.forEach(k=>{
const def=STAT_DEFS[k];
const val=tempStats[k];
html+='<div class="stat-block">'+
'<div class="stat-row"><span class="stat-name" onclick="openStatDetail(\''+k+'\')" title="'+tr(def.perPoint)+'">'+def.icon+' '+tr(def.name)+' <span class="stat-short">'+def.short+'</span></span>'+
'<div class="stat-controls">'+
'<button class="stat-btn" id="btn-minus-'+k+'" onclick="changeTempStat(\''+k+'\',-1)" '+(val<=state.baseStats[k]?'disabled':'')+'>-</button>'+
'<strong id="val-'+k+'" class="stat-val">'+val+'</strong>'+
'<button class="stat-btn" id="btn-plus-'+k+'" onclick="changeTempStat(\''+k+'\',1)" '+(tempFree<=0?'disabled':'')+'>+</button>'+
'</div></div>'+
'</div>';
});
el.innerHTML=html;
}
function getProfessionBranchDetails(prof){
const parts=[];
if(prof.ult)parts.push('<div class="prof-detail-row"><strong>'+prof.ult.icon+' '+tr(prof.ult.name)+'</strong> — '+tr(prof.ult.desc)+'</div>');
if(prof.defense)parts.push('<div class="prof-detail-row"><strong>'+prof.defense.icon+' '+tr(prof.defense.name)+'</strong> — '+tr(prof.defense.desc)+'</div>');
(prof.active||[]).forEach(sk=>{
 parts.push('<div class="prof-detail-row"><strong>'+sk.icon+' '+tr(sk.name)+'</strong> — '+tr(sk.desc)+' <span style="color:var(--muted)">('+getActiveEffectText(sk,1)+')</span></div>');
});
(prof.passive||[]).forEach(sk=>{
 const eff=getPassiveEffectText(sk,1);
 parts.push('<div class="prof-detail-row"><strong>'+sk.icon+' '+tr(sk.name)+'</strong> — '+tr(sk.desc)+' <span style="color:var(--muted)">('+eff+')</span></div>');
});
if(Array.isArray(prof.talents)&&prof.talents.length)parts.push('<div class="prof-detail-row" style="color:var(--muted)">✨ '+L('Таланты: ','Talents: ')+prof.talents.length+' ('+L('25–50 ур.','lv. 25–50')+')</div>');
return parts.join('');
}
function getCompatibleSecondProfessions(){
return Object.keys(SECOND_PROFESSIONS).filter(id=>{
 const sp=SECOND_PROFESSIONS[id];
 return sp&&sp.baseClass===state.classId&&sp.requiresProfession===state.profession;
});
}
function showSecondProfessionChoiceModal(options){
options=options||{};
if(state.profession2){
 showModal(L('2-я профессия уже выбрана','Second profession already chosen'),
 '<div>'+L('Ваша вторая профессия: ','Your second profession: ')+'<strong>'+tr(getClassDef().title)+'</strong>.</div>',
 [{label:'OK',primary:true,onClick:()=>{}}]);
 return;
}
const choices=getCompatibleSecondProfessions();
let html='<div class="profession-modal-body">'+(options.rewardHtml||'')+
'<div class="profession-prompt">✨ '+L('2-я профессия: выберите ветку (выбор необратим)','2nd profession: choose a branch (irreversible)')+'</div>';
if(choices.length){
 html+='<div class="profession-choices">';
 choices.forEach(id=>{
  const sp=SECOND_PROFESSIONS[id];
  html+='<button class="profession-choice" onclick="chooseSecondProfessionFromModal(\''+id+'\')" title="'+tr(sp.desc)+'">'+
   '<span class="prof-choice-icon">'+sp.icon+'</span>'+
   '<span class="prof-choice-name">'+tr(sp.name)+'</span>'+
   '<span class="prof-choice-role">'+tr(sp.role)+'</span>'+
   '<span class="prof-choice-desc">'+tr(sp.desc)+'</span>'+
   '<span class="prof-choice-bonus">'+getProfessionBranchDetails(sp)+'</span>'+
   '</button>';
 });
 html+='</div>';
}else{
 html+='<div class="talents-locked">🛠 '+L('Вторая профессия этой ветки ещё в разработке — концепты описаны в GDD.','The second profession for this branch is still in development — concepts are described in the GDD.')+'</div>';
}
html+='</div>';
showModal(L('Выбор 2-й профессии','Choose your second profession'),html,
[{label:L('Позже','Later'),onClick:()=>{}}],{className:'profession-modal-window'});
}
function chooseSecondProfessionFromModal(prof2Id){
if(chooseSecondProfession(prof2Id))closeModal();
}
function chooseSecondProfession(prof2Id){
const sp=SECOND_PROFESSIONS[prof2Id];
if(!sp)return false;
if(state.profession2===prof2Id)return true;
if(state.profession2){showToast(L('Вторая профессия уже выбрана','Second profession already chosen'),'error');return false}
if(state.level<25){showToast(L('Вторая профессия откроется на 25 уровне','Second profession unlocks at level 25'),'error');return false}
if(!isSecondProfessionUnlocked()){showToast(L('Сначала завершите квест «За порогом второй профессии»','Complete the "Beyond the Second Profession" quest first'),'error');return false}
if(sp.baseClass!==state.classId||sp.requiresProfession!==state.profession){showToast(L('Эта ветка недоступна для вашей профессии','This branch is unavailable for your profession'),'error');return false}
if(!applySecondProfession(prof2Id)){showToast(L('Не удалось выбрать вторую профессию','Could not choose second profession'),'error');return false}
saveState();
renderAll();
showToast(L('Вторая профессия выбрана: ','Second profession chosen: ')+tr(sp.name),'success');
return true;
}
function showProfessionChoiceModal(options){
options=options||{};
const branches=Object.keys(PROFESSIONS).filter(pid=>PROFESSIONS[pid].baseClass===state.classId);
let html='<div class="profession-modal-body">'+(options.rewardHtml||'')+
'<div class="profession-prompt">✨ '+L('1-я профессия: выберите ветку (выбор необратим)','1st profession: choose a branch (irreversible)')+'</div>'+
'<div class="profession-choices">';
branches.forEach(pid=>{
const prof=PROFESSIONS[pid];
html+='<button class="profession-choice" onclick="chooseProfessionFromModal(\''+pid+'\')" title="'+tr(prof.desc)+'">'+
'<span class="prof-choice-icon">'+prof.icon+'</span>'+
'<span class="prof-choice-name">'+tr(prof.name)+'</span>'+
'<span class="prof-choice-role">'+tr(prof.role)+'</span>'+
'<span class="prof-choice-desc">'+tr(prof.desc)+'</span>'+
'<span class="prof-choice-bonus">'+getProfessionBranchDetails(prof)+'</span>'+
'</button>';
});
html+='</div></div>';
showModal(L('Выбор 1-й профессии','Choose your first profession'),html,
[{label:L('Позже','Later'),onClick:()=>{}}],{className:'profession-modal-window'});
}
function chooseProfessionFromModal(profId){
if(chooseProfession(profId))closeModal();
}
function chooseProfession(profId){
const prof=PROFESSIONS[profId];
if(!prof)return false;
if(state.level<10){showToast(L('Профессия откроется на 10 уровне','Profession unlocks at level 10'),'error');return false}
if(!isProfessionUnlocked()){showToast(L('Сначала завершите квест «Испытание вожака стаи»','Complete the Trial of the Pack Leader quest first'),'error');return false}
if(prof.baseClass!==state.classId){showToast(L('Эта ветка недоступна для вашего класса','This branch is unavailable for your class'),'error');return false}
if(state.profession===profId)return true;
if(state.profession){showToast(L('Профессия уже выбрана','Profession already chosen'),'error');return false}
if(!applyProfession(profId)){showToast(L('Не удалось выбрать профессию','Could not choose profession'),'error');return false}
saveState();
renderAll();
showToast(L('Профессия выбрана: ','Profession chosen: ')+tr(prof.name),'success');
return true;
}
/* ============ ЗАТОЧКА: ВКЛАДКА ПЕРСОНАЖА ============ */
function getEnchantEquipmentList(){
 const out=[];const seen={};
 ALL_SLOTS.forEach(sl=>{
  const it=state.equipped&&state.equipped[sl];
  if(!it||!isEquipmentItem(it)||!isEnchantableGrade(it))return;
  const key=it.uid||it.id;
  if(seen[key])return;seen[key]=1;
  out.push({key:key,item:it,equippedSlot:sl});
 });
 (state.inventory||[]).forEach(it=>{
  if(!it||!isEquipmentItem(it)||!isEnchantableGrade(it))return;
  const key=it.uid||it.id;
  if(seen[key])return;seen[key]=1;
  out.push({key:key,item:it,equippedSlot:null});
 });
 return out;
}
function renderEnchantTab(){
 const listEl=document.getElementById('enchant-list');
 const detail=document.getElementById('enchant-detail');
 if(!listEl||!detail)return;
 const list=getEnchantEquipmentList();
 if(enchantSelected!=null&&!list.some(e=>e.key===enchantSelected))enchantSelected=null;
 listEl.innerHTML='';
 if(!list.length){
  listEl.innerHTML='<div class="enchant-empty">'+L('Нет экипировки для заточки.','No equipment to enchant.')+'</div>';
 }
 list.forEach(entry=>{
  const item=entry.item,lvl=getEnchantLevel(item);
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='enchant-item'+(enchantSelected===entry.key?' selected':'');
  btn.setAttribute('data-enchant-key',entry.key);
  btn.onclick=function(){enchantSelected=entry.key;renderEnchantTab()};
  btn.innerHTML=itemIconHtml(item,'enchant-icon')+
   '<span class="enchant-item-name">'+itemDisplayName(item)+'</span>'+
   '<span class="enchant-item-lvl">+' + lvl + '</span>' +
   (entry.equippedSlot?'<span class="enchant-item-eq">'+L('надето','equipped')+'</span>':'');
  listEl.appendChild(btn);
 });
 if(!enchantSelected){
  detail.className='inv-action-panel empty';
  detail.textContent=list.length?L('Выберите предмет для заточки.','Select an item to enchant.'):L('Экипировка появится здесь, когда вы её получите.','Equipment will appear here once you obtain some.');
  return;
 }
 const entry=list.find(e=>e.key===enchantSelected);
 if(!entry){detail.className='inv-action-panel empty';detail.textContent=L('Выберите предмет для заточки.','Select an item to enchant.');return}
 const item=entry.item;
 const lvl=getEnchantLevel(item);
 const maxed=lvl>=ENCHANT_MAX;
 const next=Math.min(ENCHANT_MAX,lvl+1);
 const lang=itemLang();
 let html='<div class="item-detail-head">'+itemIconHtml(item,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(item)+'</span></div>';
 html+='<div class="enchant-level-row">'+L('Заточка: ','Enchant: ')+'<strong class="enchant-lvl">+'+lvl+'</strong> / +'+ENCHANT_MAX+(maxed?'':' <span class="enchant-arrow">→</span> <strong class="enchant-next">+'+next+'</strong>')+'</div>';
 if(entry.equippedSlot)html+='<div class="enchant-equipped">'+L('Надето: ','Equipped: ')+tr(SLOT_NAMES[entry.equippedSlot]||entry.equippedSlot)+'</div>';
 if(!maxed){
  const chance=getEnchantChance(item);
  const grade=getItemGrade(item);
  const risky=isEnchantRiskyGrade(grade);
  const safe=isEnchantSafeGrade(grade);
  html+='<div class="enchant-chance-row">'+L('Шанс успеха: ','Success chance: ')+'<strong class="enchant-chance'+(risky?' risky':'')+'">'+chance+'%</strong></div>';
  const scrollId=getEnchantScrollId(item);
  const sd=scrollId?getStackDef(scrollId):null;
  const have=scrollId?getEnchantScrollCount(item):0;
  html+='<div class="enchant-scroll-row">'+L('Нужен свиток: ','Required scroll: ')+
   '<span class="enchant-scroll-name">'+(sd?((sd.icon||'')+' '+L(sd.name,sd.nameEn)):String(scrollId||'—'))+'</span> '+
   '<span class="enchant-have'+(have>0?' ok':' lack')+'">('+L('в наличии','in stock')+': '+have+')</span></div>';
  const curGain=getEnchantFlatStats(item);
  const nextGain=getEnchantStatGainAt(item,next);
  const gain={};
  Object.keys(nextGain).forEach(k=>{const v=(nextGain[k]||0)-(curGain[k]||0);if(v){gain[k]=Math.round(v*100)/100}});
  const gainLines=itemBonusLines(gain,lang);
  if(gainLines.length)html+='<div class="enchant-preview"><strong>'+L('Прирост +','Gain +')+next+':</strong> '+gainLines.join(', ')+'</div>';
  const tier=getEnchantBonusTier(item);
  const tierBonus=tier&&tier[next];
  if(tierBonus){
   const tierText=itemBonusLines(tierBonus,lang).join(', ');
   if(tierText)html+='<div class="enchant-preview enchant-tier-preview"><strong>'+L('Пороговый бонус +','Threshold bonus +')+next+':</strong> '+tierText+'</div>';
  }
  if(safe){
   html+='<div class="enchant-notice enchant-safe">✓ '+L('Безопасная заточка: при неудаче сгорит только свиток, предмет и текущий уровень сохранятся.','Safe enchant: on failure only the scroll burns; the item and its current level are kept.')+'</div>';
  }else if(risky){
   if(chance>=100){
    html+='<div class="enchant-notice enchant-safe">✓ '+L('Гарантированная попытка: успех 100%, предмет не может сломаться.','Guaranteed attempt: 100% success, the item cannot break.')+'</div>';
   }else if(willEnchantDestroy(item)){
    const crystalId=getEnchantCrystalId(grade);
    const cd=crystalId?getStackDef(crystalId):null;
    const qty=getEnchantDestroyCrystalQty(item);
    html+='<div class="enchant-notice enchant-danger">⚠ '+L('Опасная заточка: при неудаче предмет разрушится','Risky enchant: on failure the item will be destroyed')+(cd?' → '+L(cd.name,cd.nameEn)+' ×'+qty:'')+'.</div>';
   }else{
    html+='<div class="enchant-notice enchant-warn">⚠ '+L('Первые +3 гарантированы. С +4 неудачная попытка разрушает предмет.','First +3 are guaranteed. From +4 a failed attempt destroys the item.')+'</div>';
   }
  }
  const can=have>0&&chance>0;
  html+='<div class="inv-action-buttons"><button class="btn" '+(can?'':'disabled')+' onclick="enchantSelectedItem()">'+L('Заточить','Enchant')+' (+'+lvl+' → +'+next+')</button></div>';
 }else{
  html+='<div class="enchant-notice enchant-safe">✦ '+L('Достигнут максимум +10.','Maximum +10 reached.')+'</div>';
 }
 html+='<div class="enchant-desc">'+itemDescHtml(item)+'</div>';
 detail.className='inv-action-panel';
 detail.innerHTML=html;
}
function renderCharacter(){
const fpEl=document.getElementById('free-points');
if(fpEl)fpEl.textContent=tempFree;
renderStatsRows();
const saveBtn=document.getElementById('btn-save-stats');
if(saveBtn){
const hasUnsaved=STAT_KEYS.some(k=>tempStats[k]!==state.baseStats[k]);
saveBtn.disabled=!hasUnsaved;
}
const d=calcDerivedStats(tempStats,state.equipped);
const classNameEl=document.getElementById('stats-class-name');
if(classNameEl){const cd=getClassDef();classNameEl.textContent=tr(cd.title);}
const lvlEl=document.getElementById('stats-level');
if(lvlEl)lvlEl.textContent=state.level;
const xpEl=document.getElementById('stats-xp');
if(xpEl){
const need=xpNeeded(state.level);
xpEl.textContent=state.level>=MAX_LEVEL?L('МАКС','MAX'):(state.xp+' / '+need);
}
renderDerivedStatsList(d);
renderSkillsTab();
renderInventoryTab();
renderEnchantTab();
}
/* ============ OFFLINE FARM REPORT ============ */
function formatOfflineDuration(ms){
const totalSec=Math.max(0,Math.floor((Number(ms)||0)/1000));
const h=Math.floor(totalSec/3600),m=Math.floor((totalSec%3600)/60),s=totalSec%60;
const parts=[];
if(h>0)parts.push(h+L(' ч','h'));
if(m>0||h>0)parts.push(m+L(' м','m'));
parts.push(s+L(' с','s'));
return parts.join(' ');
}
function buildOfflineFarmReportHtml(report){
if(!report)return '';
const zone=getHuntZone(report.zoneId);
const template=findHuntEnemy(report.templateId,report.zoneId)||null;
const zoneName=zone?L(zone.nameRu,zone.nameEn):String(report.zoneId||'');
const enemyName=template?tr(template.name):String(report.templateId||'');
const enemyIcon=(template&&template.avatar)||'🐾';
const enemyLevel=template&&template.level?template.level:'';
let html='<div class="offline-report">';
html+='<div class="or-head"><span class="or-enemy">'+enemyIcon+' '+enemyName+(enemyLevel?' <span class="or-lvl">Lvl '+enemyLevel+'</span>':'')+'</span><span class="or-zone">'+zoneName+'</span></div>';
html+='<div class="or-time">'+L('Время в отрыве: ','Time away: ')+'<strong>'+formatOfflineDuration(report.rawElapsedMs)+'</strong></div>';
if(report.capped){
const capH=Math.round((report.capMs||OFFLINE_FARM_CAP_MS)/3600000);
html+='<div class="or-cap">⏳ '+L('Достигнут лимит офлайн-фарма '+capH+' ч — награды начислены за '+capH+' ч.','Offline farm cap of '+capH+' h reached — rewards are for '+capH+' h.')+'</div>';
}
if(report.stoppedReason==='death'){
html+='<div class="or-warn">💀 '+L('Фарм остановлен: персонаж погиб через ','Farm stopped: the character fell after ')+formatOfflineDuration(report.runMs)+'. '+L('Персонаж возвращён в город с 1 HP.','The character is back in town with 1 HP.')+'</div>';
}
html+='<div class="or-grid">';
html+='<div class="or-stat"><span>'+L('Убито','Kills')+'</span><strong>'+report.kills+'</strong></div>';
html+='<div class="or-stat"><span>'+L('Золото','Gold')+'</span><strong>+'+report.credits+'</strong></div>';
html+='<div class="or-stat"><span>XP</span><strong>+'+report.xp+'</strong></div>';
html+='<div class="or-stat"><span>'+L('Уровень','Level')+'</span><strong>'+report.levelBefore+' → '+report.levelAfter+(report.levelUps>0?' <em>+'+report.levelUps+'</em>':'')+'</strong></div>';
if(report.elites>0)html+='<div class="or-stat"><span>'+L('Элитных убито','Elites slain')+'</span><strong>'+report.elites+'</strong></div>';
if(report.potionsUsed>0)html+='<div class="or-stat"><span>'+L('Зелий выпито','Potions used')+'</span><strong>'+report.potionsUsed+'</strong></div>';
html+='</div>';
html+='<div class="or-loot-title">🎁 '+L('Добыча','Loot')+'</div>';
const lootParts=[];
const mats=(report.drops&&report.drops.materials)||{};
Object.keys(mats).forEach(id=>{
 const qty=mats[id];if(!qty)return;
 const mat=MATERIALS[id];
 const label=mat?(mat.icon+' '+tr(mat.name)):id;
 lootParts.push('<span class="or-loot-item">'+label+' <strong>×'+qty+'</strong></span>');
});
const items=(report.drops&&report.drops.items)||{};
Object.keys(items).forEach(id=>{
 const count=items[id];if(!count)return;
 const item=(typeof NG_CATALOG!=='undefined'&&NG_CATALOG[id])||null;
 const label=item?(itemIconHtml(item)+' '+itemDisplayName(item)):id;
 lootParts.push('<span class="or-loot-item">'+label+' <strong>×'+count+'</strong></span>');
});
const scrolls=(report.drops&&report.drops.scrolls)||{};
Object.keys(scrolls).forEach(id=>{
 const count=scrolls[id];if(!count)return;
 const def=typeof getStackDef==='function'?getStackDef(id):null;
 const label=def?((def.icon||'')+' '+L(def.name,def.nameEn)):id;
 lootParts.push('<span class="or-loot-item">'+label+' <strong>×'+count+'</strong></span>');
});
html+='<div class="or-loot-list">'+(lootParts.length?lootParts.join(''):'<span class="or-none">'+L('Ничего не выпало','No loot')+'</span>')+'</div>';
if(!report.kills&&report.stoppedReason!=='death')html+='<div class="or-note">'+L('За это время не удалось завершить ни одного боя.','No battles were completed in that time.')+'</div>';
if(Array.isArray(report.questsReady)&&report.questsReady.length){
const qnames=report.questsReady.map(qid=>tr(QUESTS[qid]?QUESTS[qid].name:qid));
html+='<div class="or-quests">✅ '+L('Цели квестов обновлены','Quest objectives updated')+': '+qnames.join(', ')+'</div>';
}
html+='</div>';
return html;
}
function showOfflineFarmReportModal(report){
if(!report)return;
showModal(L('🏹 Отчёт об офлайн-фарме','🏹 Offline farm report'),buildOfflineFarmReportHtml(report),
[{label:L('Продолжить','Continue'),primary:true,onClick:()=>{}}],
{className:'offline-report-window'});
}
function renderAll(){
renderHeader();
updateHud();
renderCity();
renderTavern();
renderHuntGrounds();
renderTrade();
renderShop();
renderCharacter();
renderCraftQuarter();
renderMine();
renderWorkshop();
renderQuestTracker();
if(!combat){
renderArenaLobby();
renderForestLobby();
}
if(typeof applyI18n==='function')applyI18n(document.getElementById('screen-'+currentScreen));
}
