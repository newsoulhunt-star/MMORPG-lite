/* ============ SCREENS / NAV ============ */
var splashTimer=null;
var loginUser='';
function hudPlayerKey(e){
if(e.key==='Enter'||e.key===' '){e.preventDefault();openCharacter()}
}
function updateHud(){
const cityBtn=document.getElementById('hdr-city');
if(cityBtn){
cityBtn.classList.toggle('current',currentScreen==='city');
cityBtn.title=currentScreen==='city'?'Вы в городе':'Вернуться в город';
}
}
function handleHudCity(){
if(currentScreen==='city')return;
if(combat&&!combat.finished){showToast('Сначала завершите бой');return}
switchTab('city');
}
function showScreen(tabId){
currentScreen=tabId;
document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
const el=document.getElementById('screen-'+tabId);
if(el)el.classList.add('active');
document.body.classList.toggle('in-combat',tabId==='combat');
document.body.classList.toggle('in-creation',tabId==='creation');
document.body.classList.toggle('in-auth',tabId==='splash'||tabId==='login');
const fs=document.getElementById('farm-strip');
if(fs&&tabId!=='combat')fs.style.display='none';
updateHud();
if(tabId==='forest'){
if(!forestTimer)forestTimer=setInterval(()=>{if(currentScreen==='forest')renderForestLobby()},1000);
}else if(forestTimer){clearInterval(forestTimer);forestTimer=null}
}
function openCharacter(){
if(combat&&!combat.finished){showToast('Сначала завершите бой');return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null}
if(currentScreen!=='character')characterReturnScreen=currentScreen;
tempStats={...state.baseStats};
tempFree=state.freePoints;
showScreen('character');
switchCharTab(charTab);
renderAll();
}
function closeCharacter(){
if(currentScreen!=='character')return;
showScreen(characterReturnScreen||'city');
renderAll();
}
function switchTab(tabId){
if(combat&&!combat.finished){showToast('Сначала завершите бой');return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null}
if(tabId==='character'){openCharacter();return}
if(currentScreen==='character'){
if(tabId!=='city'&&tabId!==characterReturnScreen){showToast('Сначала вернитесь назад или в город');return}
}else if(currentScreen!=='city'&&tabId!=='city'&&tabId!==currentScreen){
showToast('Сначала вернитесь в город');return;
}
showScreen(tabId);
renderAll();
}
function enterCityLocation(target){
showScreen(target);
renderAll();
}
function switchCharTab(tab){
charTab=tab;
['inventory','stats','skills'].forEach(t=>{
const pane=document.getElementById('char-pane-'+t);
if(pane)pane.classList.toggle('active',t===tab);
const btn=document.getElementById('char-tab-btn-'+t);
if(btn)btn.classList.toggle('active',t===tab);
});
}
function toggleVendorInfo(id){
const el=document.getElementById('vendor-info-'+id);
if(!el)return;
el.style.display=(el.style.display==='none'||!el.style.display)?'block':'none';
}
/* ============ CREATION ============ */
function renderCreationClassSelector(){
const el=document.getElementById('creation-class-selector');
if(!el)return;
el.innerHTML='';
Object.keys(CLASSES).forEach(cid=>{
const c=CLASSES[cid];
const btn=document.createElement('button');
btn.className='class-btn'+(creationClass===cid?' active':'');
btn.onclick=function(){selectCreationClass(cid)};
btn.innerHTML='<span class="cb-icon">'+c.icon+'</span><span><span class="cb-name">'+c.name+'</span><br><span class="cb-desc">'+c.desc+'</span></span>';
el.appendChild(btn);
});
}
function selectCreationClass(cid){creationClass=cid;renderCreation()}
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
const status=active?'<span style="color:#68d391">✓ активно</span>':(isNext?'<span style="color:var(--accent)">осталось '+(bp.value-cur)+'</span>':'<span style="color:var(--muted)">закрыто</span>');
rows+='<div class="stat-bp-row'+(active?' active':'')+'"><span class="stat-bp-num">'+bp.value+'</span><span class="stat-bp-text">'+bp.text+'</span>'+status+'</div>';
});
const body='<div class="skill-modal-head"><span class="skill-modal-icon">'+def.icon+'</span><div><div class="skill-modal-title">'+def.name+' <span style="color:var(--muted);font-size:0.7rem">'+def.short+'</span></div><div class="skill-modal-sub">Текущее значение: <strong style="color:var(--accent)">'+cur+'</strong></div></div></div>'+
'<div>За 1 очко: <strong>'+def.perPoint+'</strong></div>'+
'<div style="font-size:0.68rem;color:var(--muted);margin-top:4px">Пороги (считаются по итоговому значению, бонусы суммируются):</div>'+
'<div class="skill-level-table">'+rows+'</div>';
showModal(def.icon+' '+def.name,body,[{label:'Закрыть',primary:true,onClick:()=>{}}]);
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
'<div class="stat-row"><span class="stat-name" onclick="openStatDetail(\''+k+'\',true)" title="'+def.perPoint+'">'+def.icon+' '+def.name+' <span class="stat-short">'+def.short+'</span></span>'+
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
renderCreationClassSelector();
renderCreationStats();
const fp=document.getElementById('c-free-points');
if(fp)fp.textContent=creationTempFree;
const confirmBtn=document.getElementById('btn-create-confirm');
if(confirmBtn)confirmBtn.disabled=!creationClass;
}
function confirmCreation(){
if(!creationClass){showToast('Выберите класс');return}
state.classId=creationClass;
state.baseStats={...creationTempStats};
state.freePoints=creationTempFree;
state.skillPoints=2;
state.created=true;
state.level=1;
state.xp=0;
state.quests=getDefaultQuests();
state.skillQueue=[CLASSES[creationClass].basicAttackId,null,null,null];
/* Стартовый NG-меч и простая экипировка сразу надеваются, а не лежат в сумке */
state.equipped=getDefaultEquipped();
state.inventory=[];
STARTER_ITEMS.forEach(it=>{
 const copy=JSON.parse(JSON.stringify(it));
 if(copy.slot&&ALL_SLOTS.includes(copy.slot))state.equipped[copy.slot]=copy;
 else state.inventory.push(copy);
});
const p=calcDerivedStats(state.baseStats,state.equipped);
state.currentHp=p.maxHp;
tempStats={...state.baseStats};
tempFree=state.freePoints;
saveState();
showScreen('city');
renderAll();
}
/* ============ CLASS / SKILLS ============ */
function getActiveSkill(skillId){
const cls=CLASSES[state.classId];
if(!cls)return null;
return cls.active.find(s=>s.id===skillId)||null;
}
function getActiveEffectText(sk,lv){
if(lv<1)lv=1;
const b=lv-1;
switch(sk.type){
case 'attack':case 'heavy':case 'lifesteal_attack':{
const mult=(sk.baseMult||1)+b*(sk.perLvl||0.06);
let s='Урон: ×'+mult.toFixed(2);
if(sk.critBonusPerLvl)s+=', Крит: +'+(b*sk.critBonusPerLvl).toFixed(1)+'%';
if(sk.lifestealBase){const ls=(sk.lifestealBase+b*(sk.lifestealPerLvl||0))*100;s+=', Вампиризм: '+Math.round(ls)+'%'}
return s;
}
case 'block':case 'evade':return 'Блок: '+Math.round(Math.min(0.9,(sk.blockBase||0.5)+b*(sk.blockPerLvl||0.02))*100)+'% урона';
case 'guard':return 'Блок '+Math.round(Math.min(0.9,(sk.blockBase||0.4)+b*(sk.blockPerLvl||0.02))*100)+'%, лечит '+Math.round(((sk.healBase||0.08)+b*(sk.healPerLvl||0.015))*100)+'% HP';
case 'buff':return 'Следующая атака ×'+((sk.buffBase||1.5)+b*(sk.buffPerLvl||0.05)).toFixed(2);
default:return sk.desc;
}
}
function getPassiveEffectText(sk,lv){
switch(sk.id){
case 'kp_armor':return 'Броня всех зон: +'+(lv*0.5).toFixed(1);
case 'kp_vit':return 'Макс. HP: +'+(lv*4);
case 'kp_wall':return 'Сниж. урона: +'+(lv*2)+'%';
case 'kp_ret':return 'Крит и антикрит: +'+(lv*1)+'%';
case 'ap_precision':return 'Крит: +'+(lv*2)+'%';
case 'ap_evasion':return 'Уворот: +'+(lv*2)+'%';
case 'ap_hawk':return 'Антиуворот: +'+(lv*1.5).toFixed(1)+'%';
case 'ap_nimble':return 'Уворот: +'+lv+'%, Урон: +'+(lv*0.5).toFixed(1)+'..+'+(lv*0.8).toFixed(1);
case 'bp_might':return 'Ф. атака: +'+(lv*1.5).toFixed(1);
case 'bp_frenzy':return 'Крит: +'+(lv*5)+'%, Антикрит: +'+(lv*2)+'%';
case 'bp_skin':return 'HP: +'+(lv*3)+', Ф. защита: +'+(lv*1.5).toFixed(1);
case 'bp_blood':return 'Вампиризм: +'+(lv*3)+'%';
default:return sk.desc;
}
}
function openSkillDetail(skillId){
const cls=CLASSES[state.classId];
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
rows+='<div class="skill-level-row" style="'+style+'">Ур. '+lv+': '+eff+'</div>';
}
const extra=isPassive?'':(' • КД: '+(sk.cd||0)+'с • Время: ×'+(sk.timeMult||1.0).toFixed(1));
const canUp=state.skillPoints>0&&curLv<10;
const btnLabel=curLv>=10?'Макс. уровень':(curLv===0?'Открыть (1 очко)':'Улучшить до '+(curLv+1));
const body='<div class="skill-modal-head">'+
'<span class="skill-modal-icon">'+sk.icon+'</span>'+
'<div><div class="skill-modal-title">'+sk.name+'</div>'+
'<div class="skill-modal-sub">'+(isPassive?'Пассив':'Актив')+extra+' • '+(curLv===0?'Закрыто':'Ур. '+curLv+'/10')+'</div></div>'+
'</div>'+
'<div>'+sk.desc+'</div>'+
'<div class="skill-level-table">'+rows+'</div>'+
'<div style="font-size:0.72rem;color:var(--muted)">Очки умений: <strong style="color:var(--accent)">'+state.skillPoints+'</strong></div>';
const actions=[
{label:btnLabel,primary:true,disabled:!canUp,onClick:()=>{unlockOrUpgradeSkill(sk.id);openSkillDetail(sk.id)}},
{label:'Закрыть',onClick:()=>{}}
];
showModal('',body,actions);
}
function unlockOrUpgradeSkill(skillId){
const lv=state.skills[skillId]||0;
if(lv>=10){showToast('Максимальный уровень');return}
if(state.skillPoints<=0){showToast('Нет очков умений');return}
state.skills[skillId]=lv+1;
state.skillPoints-=1;
saveState();
renderAll();
}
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
function useConsumable(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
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
showToast('Использовано: '+item.name+' (+'+heal+' HP)','success');
}
function equipFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(item.slot==='consumable'){useConsumable(itemId);return}
if(item.slot==='talisman'){showToast('Талисман вставляется в браслет');return}
let slot=item.slot;
if(item.twoHanded){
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
showToast('Двуручное оружие — второй слот заблокирован');
return;
}
if(slot==='weapon2'){
if(state.equipped.weapon1&&state.equipped.weapon1.twoHanded){
showToast('Сначала снимите двуручное оружие');
return;
}
}
if(!ALL_SLOTS.includes(slot)){showToast('Нельзя надеть');return}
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
function getItemSellPrice(item){
let sum=0;
if(item.pAtk)sum+=item.pAtk*2;
if(item.mAtk)sum+=item.mAtk*2;
if(item.dmgMin)sum+=(item.dmgMin+(item.dmgMax||0))*2;
if(item.crit)sum+=item.crit*2;
if(item.armHead)sum+=item.armHead*3;
if(item.armChest)sum+=item.armChest*3;
if(item.armBelly)sum+=item.armBelly*3;
if(item.armLegs)sum+=item.armLegs*3;
if(item.hp)sum+=item.hp*1.5;
if(item.acrit)sum+=item.acrit*2;
if(item.dodge)sum+=item.dodge*2;
if(item.adodge)sum+=item.adodge*2;
if(item.heal)sum+=item.heal*1.2;
if(item.sockets)sum+=item.sockets*25;
return Math.max(5,Math.floor(sum));
}
function sellFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(state.braceletSockets.includes(itemId)){
showToast('Талисман в браслете — сначала извлеките','error');
return;
}
const price=getItemSellPrice(item);
state.inventory.splice(idx,1);
state.credits+=price;
invSelected=null;
saveState();
renderAll();
showToast('Продано: '+item.name+' (+'+price+' кр.)','success');
}
function discardFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(state.braceletSockets.includes(itemId)){
showToast('Талисман в браслете — сначала извлеките','error');
return;
}
showModal('Выбросить предмет?',
'<div>Вы уверены, что хотите выбросить <strong>'+item.name+'</strong>?<br>Предмет исчезнет безвозвратно.</div>',
[
{label:'Да, выбросить',danger:true,onClick:()=>{
if(state.braceletSockets.includes(itemId)){showToast('Талисман в браслете — сначала извлеките','error');return}
const i=state.inventory.findIndex(it=>it.id===itemId);
if(i>=0)state.inventory.splice(i,1);
invSelected=null;
saveState();
renderAll();
showToast('Выброшено: '+item.name);
}},
{label:'Отмена',onClick:()=>{}}
]);
}
function switchInvSubTab(tab){
invSubTab=tab;
invSelected=null;
renderInventoryTab();
}
function equipSlotClick(slot){
const item=state.equipped[slot];
if(!item)return;
let body='<div class="skill-modal-head"><span class="skill-modal-icon">'+item.icon+'</span><div><div class="skill-modal-title">'+item.name+'</div><div class="skill-modal-sub">'+(SLOT_NAMES[slot]||slot)+(item.quality==='exceptional'?' • Исключительный':'')+'</div></div></div>';
if(item.desc)body+='<div>'+item.desc+'</div>';
if(item.speedMult)body+='<div>Скорость атаки: <strong>×'+item.speedMult.toFixed(1)+'</strong></div>';
if(item.twoHanded)body+='<div style="color:#ff9b9b">Двуручное — блокирует второй слот</div>';
if(item.sockets)body+='<div>Гнёзд под талисманы: <strong>'+item.sockets+'</strong></div>';
const actions=[];
if(slot==='bracelet'&&item.sockets){
actions.push({label:'🔮 Открыть гнёзда',primary:true,onClick:()=>showBraceletModal()});
}
actions.push({label:'Снять',primary:slot!=='bracelet'||!item.sockets,onClick:()=>{unequipItem(slot);renderAll()}});
actions.push({label:'Закрыть',onClick:()=>{}});
showModal('',body,actions);
}
function showBraceletModal(){
const br=state.equipped.bracelet;
if(!br||!br.sockets)return;
const sockets=state.braceletSockets;
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">Талисманы: '+sockets.filter(x=>x).length+' / '+br.sockets+'</div>';
html+='<div class="bracelet-sockets">';
for(let i=0;i<br.sockets;i++){
const tid=sockets[i];
const t=tid?state.inventory.find(it=>it.id===tid):null;
html+='<div class="bracelet-socket'+(t?' filled':'')+'" onclick="braceletSocketClick('+i+')">'+(t?t.icon:'+')+'</div>';
}
html+='</div>';
showModal('🔮 Браслет',html,[{label:'Закрыть',onClick:()=>{}}]);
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
showToast('Талисман извлечён');
return;
}
const talismans=state.inventory.filter(it=>it.slot==='talisman'&&!state.braceletSockets.includes(it.id));
if(talismans.length===0){showToast('Нет свободных талисманов');return}
let html='<div style="margin-bottom:6px;font-size:0.76rem;color:var(--muted)">Выберите талисман:</div><div class="queue-picker-list">';
talismans.forEach(t=>{
html+='<button class="queue-picker-item" onclick="insertTalismanIntoSlot(\''+t.id+'\','+index+')">'+
'<span class="qp-icon">'+t.icon+'</span>'+
'<div><div class="qp-name">'+t.name+'</div><div class="qp-desc">'+(t.desc||'')+'</div></div>'+
'</button>';
});
html+='</div>';
showModal('Выбор талисмана',html,[{label:'Назад',onClick:()=>showBraceletModal()}]);
}
function insertTalismanIntoSlot(tid,slotIndex){
const br=state.equipped.bracelet;
if(!br||slotIndex>=br.sockets)return;
if(state.braceletSockets.includes(tid)){showToast('Уже вставлен');return}
state.braceletSockets[slotIndex]=tid;
saveState();
renderAll();
showBraceletModal();
showToast('Талисман вставлен','success');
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
let cls='equip-slot';
if(item)cls+=' filled';
if(item&&item.quality==='exceptional')cls+=' exceptional';
if(isTwoHandedBlocked)cls+=' disabled';
const shortLabel=(SLOT_NAMES[slot]||slot).split(' ')[0];
const inner=item
?'<span class="slot-icon">'+item.icon+'</span>'+
'<span class="slot-mini-label">'+(item.quality==='exceptional'?'✦':'')+'</span>'
:'<span class="slot-mini-label">'+shortLabel+'</span>';
return '<div class="'+cls+'" data-doll-slot="'+slot+'" onclick="equipSlotClick(\''+slot+'\')" title="'+SLOT_NAMES[slot]+'">'+inner+'</div>';
}
let html='';
html+='<div class="doll-col">';
leftCol.forEach(s=>{html+=slotHtml(s)});
html+='</div>';
html+='<div class="doll-center">';
html+=slotHtml('crown');
html+='<div class="doll-emoji">🧍</div>';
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
detail.textContent='Нажмите на предмет.';
if(invSubTab==='gear'){
const groups={};
state.inventory.forEach(item=>{
if(!groups[item.id])groups[item.id]={item,count:0};
groups[item.id].count++;
});
const ids=Object.keys(groups);
if(ids.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">Рюкзак пуст.</div>';
}
ids.forEach(id=>{
const g=groups[id];
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='gear'&&invSelected.id===id?' selected':'');
if(g.item.quality==='exceptional')btn.classList.add('exceptional');
if(state.braceletSockets.includes(id))btn.classList.add('socketed');
btn.onclick=function(){invSelected={type:'gear',id:id};renderInventoryTab()};
btn.innerHTML='<span>'+g.item.icon+'</span>'+
(g.item.quality==='exceptional'?'<span class="cell-star">✦</span>':'')+
(g.count>1?'<span class="cell-count">'+g.count+'</span>':'');
invGrid.appendChild(btn);
});
if(invSelected&&invSelected.type==='gear'&&groups[invSelected.id]){
const g=groups[invSelected.id];
const item=g.item;
const isConsumable=item.slot==='consumable';
const isTalisman=item.slot==='talisman';
const isSocketed=state.braceletSockets.includes(item.id);
let actionButtons='';
if(isConsumable){
actionButtons+='<button class="btn" onclick="useConsumable(\''+item.id+'\')">Использовать</button>';
}else if(isTalisman){
if(isSocketed)actionButtons+='<button class="btn-secondary" disabled>В браслете</button>';
else actionButtons+='<button class="btn" onclick="socketTalismanFromInv(\''+item.id+'\')">Вставить в браслет</button>';
}else if(item.slot==='bracelet'){
actionButtons+='<button class="btn" onclick="equipFromInventory(\''+item.id+'\');showBraceletModal()">Надеть и открыть</button>';
}else{
actionButtons+='<button class="btn" onclick="equipFromInventory(\''+item.id+'\')">Надеть</button>';
}
actionButtons+='<button class="btn-secondary" onclick="sellFromInventory(\''+item.id+'\')">💰 Продать ('+getItemSellPrice(item)+' кр.)</button>';
actionButtons+='<button class="btn-danger" onclick="discardFromInventory(\''+item.id+'\')">Выбросить</button>';
detail.className='inv-action-panel';
detail.innerHTML=
'<div class="item-detail-head"><span class="item-detail-icon">'+item.icon+'</span><span class="item-detail-title">'+item.name+'</span></div>'+
'<div style="color:var(--muted);font-size:0.68rem">'+(SLOT_NAMES[item.slot]||item.slot)+(g.count>1?' • ×'+g.count:'')+'</div>'+
'<div>'+item.desc+'</div>'+
(item.speedMult?'<div style="font-size:0.68rem">Скорость: ×'+item.speedMult.toFixed(1)+'</div>':'')+
(isSocketed?'<div style="color:#63b3ed;font-size:0.68rem">Вставлен в браслет</div>':'')+
'<div class="inv-action-buttons">'+actionButtons+'</div>';
}
} else if(invSubTab==='materials'){
Object.keys(MATERIALS).forEach(matId=>{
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
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+mat.icon+'</span><span class="item-detail-title">'+mat.name+'</span></div>'+
'<div>'+mat.desc+'</div>'+
'<div>В наличии: <strong>'+count+'</strong></div>'+
'<div class="inv-action-buttons">'+
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\',1)">💰 Продать 1 ('+price+' кр.)</button>':'')+
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\','+count+')">💰 Продать всё ('+price*count+' кр.)</button>':'')+
(count>0?'<button class="btn-danger" onclick="discardMaterial(\''+invSelected.id+'\')">Выбросить всё</button>':'')+
'</div>';
}
} else {
const questItems=[];
if(state.quests&&state.quests.scroll&&state.quests.scroll.ready){
questItems.push({id:'scroll',name:'Древний свиток рун',icon:'📜',desc:'Отнесите Магистру Алдрику.'});
}
if(questItems.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">Нет квестовых предметов.</div>';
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
'<div style="color:var(--muted);font-size:0.68rem">Квестовый предмет (нельзя продать)</div>'+
'<div class="inv-action-buttons">'+
'<button class="btn-danger" onclick="discardQuestItem(\''+q.id+'\')">Выбросить</button>'+
'</div>';
}
}
}
}
function socketTalismanFromInv(itemId){
const br=state.equipped.bracelet;
if(!br||!br.sockets){showToast('Нет браслета','error');return}
if(state.braceletSockets.includes(itemId)){showToast('Уже вставлен');return}
const idx=state.braceletSockets.indexOf(null);
if(idx<0){showToast('Браслет полон','error');return}
state.braceletSockets[idx]=itemId;
saveState();
renderAll();
showToast('Талисман вставлен','success');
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
showToast('Продано: '+mat.name+' ×'+sellCount+' (+'+price+' кр.)','success');
}
function discardMaterial(matId){
const mat=MATERIALS[matId];
if(!mat)return;
const have=state.materials[matId]||0;
if(have<=0)return;
showModal('Выбросить материал?',
'<div>Вы уверены, что хотите выбросить <strong>'+mat.name+' ×'+have+'</strong>?</div>',
[
{label:'Да, выбросить',danger:true,onClick:()=>{state.materials[matId]=0;saveState();renderAll();showToast('Выброшено: '+mat.name)}},
{label:'Отмена',onClick:()=>{}}
]);
}
function discardQuestItem(qid){
showModal('Выбросить квестовый предмет?',
'<div>Вы уверены, что хотите выбросить квестовый предмет? Это может усложнить выполнение задания.</div>',
[
{label:'Да, выбросить',danger:true,onClick:()=>{if(qid==='scroll'){state.quests.scroll.ready=false;state.quests.scroll.status='active'}saveState();renderAll();showToast('Квестовый предмет выброшен')}},
{label:'Отмена',onClick:()=>{}}
]);
}
/* ============ QUEST / TAVERN / SHOP / MINE / BLACKSMITH ============ */
function acceptQuest(qid){if(!state.quests[qid])return;state.quests[qid].status='active';saveState();renderTavern();showToast('Квест принят: '+QUESTS[qid].name)}
function checkQuestReady(qid){
const q=QUESTS[qid];
if(!q)return false;
if(qid==='scroll')return state.quests.scroll.status==='active'&&state.quests.scroll.ready===true;
if(qid==='materials'){if(state.quests.materials.status!=='active')return false;return Object.keys(q.cost).every(m=>(state.materials[m]||0)>=q.cost[m])}
if(qid==='dragon')return state.quests.dragon.status==='active'&&state.quests.dragon.ready===true;
return false;
}
function completeQuest(qid){
const q=QUESTS[qid];
if(!q)return;
if(!checkQuestReady(qid)){showToast('Условия не выполнены');return}
if(qid==='materials')Object.keys(q.cost).forEach(m=>{state.materials[m]-=q.cost[m]});
if(qid==='scroll')state.quests.scroll.ready=false;
if(qid==='dragon')state.quests.dragon.ready=false;
state.quests[qid].status='completed';
if(q.reward.credits)state.credits+=q.reward.credits;
if(q.reward.statPoints){state.freePoints+=q.reward.statPoints;tempFree+=q.reward.statPoints}
if(q.reward.skillPoints)state.skillPoints+=q.reward.skillPoints;
const xpRes=addXp(100);
saveState();
renderAll();
showModal('Квест выполнен!',
'<div>Награда: <strong>'+q.reward.credits+' кр.</strong>'+(q.reward.statPoints?'<br>+'+q.reward.statPoints+' очков характеристик':'')+(q.reward.skillPoints?'<br>+'+q.reward.skillPoints+' очков умений':'')+'</div>'+(xpRes.leveledUp?'<div style="margin-top:6px;color:#68d391">Уровень повышен до '+state.level+'!</div>':''),
[{label:'OK',primary:true,onClick:()=>{}}]);
}
function healAtTavern(){
const d=calcDerivedStats(state.baseStats,state.equipped);
const missing=d.maxHp-state.currentHp;
if(missing<=0){showToast('Вы полностью здоровы');return}
state.currentHp=d.maxHp;
saveState();
renderAll();
showToast('Вылечено '+missing+' HP бесплатно','success');
}
function buyShopItem(id){
const offer=SHOP_ITEMS.find(x=>x.id===id);
if(!offer)return;
if(state.credits<offer.price){showToast('Недостаточно кредитов','error');return}
state.credits-=offer.price;
if(offer.type==='material')state.materials[offer.matId]=(state.materials[offer.matId]||0)+1;
else if(offer.type==='item')state.inventory.push(JSON.parse(JSON.stringify(offer.item)));
saveState();
renderAll();
showToast('Куплено: '+offer.name,'success');
}
function mineOre(oreId){
const ore=ORES.find(o=>o.id===oreId);
if(!ore)return;
if(Date.now()<miningCooldownUntil)return;
if(state.miningSkill.level<ore.reqLevel){showToast('Нужен навык добычи ур. '+ore.reqLevel,'error');return}
state.materials[oreId]=(state.materials[oreId]||0)+1;
const leveled=addMiningXp(ore.xp);
miningCooldownUntil=Date.now()+800;
saveState();
renderAll();
if(leveled)showToast('Навык добычи: ур. '+state.miningSkill.level,'success');
else showToast('Добыто: '+ore.name,'success');
setTimeout(()=>{if(currentScreen==='mine')renderMine()},850);
}
function craftBlacksmith(recipeId){
const r=BLACKSMITH_RECIPES.find(x=>x.id===recipeId);
if(!r)return;
if(state.blacksmithSkill.level<r.reqLevel){showToast('Нужен навык кузнеца ур. '+r.reqLevel,'error');return}
const matsOk=Object.keys(r.cost).every(m=>(state.materials[m]||0)>=r.cost[m]);
if(!matsOk){showToast('Недостаточно руды','error');return}
Object.keys(r.cost).forEach(m=>{state.materials[m]-=r.cost[m]});
const chance=getExceptionalChance();
const isExc=Math.random()*100<chance;
let item=JSON.parse(JSON.stringify(r.result));
if(isExc)item=makeExceptionalItem(item);
state.inventory.push(item);
addBlacksmithXp(30);
saveState();
renderAll();
if(isExc){
showModal('✨ Исключительный предмет!',
'<div>Вы выковали <strong>'+item.name+'</strong>!<br>Характеристики улучшены на 20%.</div>',
[{label:'OK',primary:true,onClick:()=>{}}]);
} else {
showToast('Создано: '+item.name,'success');
}
}
function craftRecipe(recipeId){
const recipe=RECIPES.find(r=>r.id===recipeId);
if(!recipe)return;
const canCraft=Object.keys(recipe.cost).every(matId=>(state.materials[matId]||0)>=recipe.cost[matId]);
if(!canCraft){showToast('Недостаточно материалов','error');return}
Object.keys(recipe.cost).forEach(matId=>{state.materials[matId]-=recipe.cost[matId]});
state.inventory.push(JSON.parse(JSON.stringify(recipe.result)));
saveState();
showToast('Создано: '+recipe.name,'success');
renderAll();
}

/* ============ RENDERERS ============ */
function renderHeader(){
const p=calcDerivedStats(state.baseStats,state.equipped);
const curHp=Math.max(0,Math.min(state.currentHp,p.maxHp));
const hpPct=p.maxHp>0?Math.max(0,Math.min(100,(curHp/p.maxHp)*100)):0;
const xpPct=state.level>=MAX_LEVEL?100:Math.max(0,Math.min(100,(state.xp/xpNeeded(state.level))*100));
const cls=CLASSES[state.classId];
const creditsEl=document.getElementById('hdr-credits');
if(creditsEl)creditsEl.textContent=state.credits;
const lvlEl=document.getElementById('hdr-char-lvl');
if(lvlEl)lvlEl.textContent=''+getPlayerLevel();
const nameEl=document.getElementById('hud-name');
const nick=state.nick||loginUser||'Странник';
if(nameEl)nameEl.textContent=nick;
const playerEl=document.getElementById('hud-player');
if(playerEl)playerEl.title='Персонаж: '+nick;
const hpBarEl=document.getElementById('hdr-hp-bar');
if(hpBarEl)hpBarEl.style.width=hpPct+'%';
const hpTextEl=document.getElementById('hdr-hp-text');
if(hpTextEl)hpTextEl.textContent=curHp+'/'+p.maxHp;
const xpBarEl=document.getElementById('hdr-xp-bar');
if(xpBarEl)xpBarEl.style.width=xpPct+'%';
const xpTextEl=document.getElementById('hdr-xp-text');
if(xpTextEl)xpTextEl.textContent=Math.round(xpPct)+'%';
const hpWrap=document.getElementById('hud-hp-wrap');
if(hpWrap)hpWrap.title='Здоровье: '+curHp+' / '+p.maxHp;
const xpWrap=document.getElementById('hud-xp-wrap');
if(xpWrap)xpWrap.title='Опыт: '+(state.level>=MAX_LEVEL?'МАКС':state.xp+' / '+xpNeeded(state.level));
const classIconEl=document.getElementById('hud-class-icon');
if(classIconEl&&cls)classIconEl.textContent=cls.icon;
const hudAvatar=document.getElementById('hud-avatar');
if(hudAvatar)hudAvatar.textContent='🧍';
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
btn.innerHTML='<span class="node-icon">'+loc.icon+'</span><span class="node-label">'+loc.short+'</span>';
nodesWrap.appendChild(btn);
});
}
function renderTavern(){
const container=document.getElementById('tavern-quests');
if(!container)return;
container.innerHTML='';
Object.keys(QUESTS).forEach(qid=>{
const q=QUESTS[qid];
const st=state.quests[qid]||{status:'none'};
const card=document.createElement('div');
card.className='quest-card';
let statusText='',btnHtml='';
if(st.status==='none'){statusText='Не принято.';btnHtml='<button class="btn" onclick="acceptQuest(\''+qid+'\')">Принять</button>'}
else if(st.status==='active'){
if(checkQuestReady(qid)){statusText='<strong style="color:#68d391">Готово!</strong>';btnHtml='<button class="btn" onclick="completeQuest(\''+qid+'\')">Сдать</button>'}
else{statusText='<strong>В процессе</strong>.'}
}else if(st.status==='completed'){statusText='<strong style="color:#68d391">Завершено.</strong>'}
const rewardText=[];
if(q.reward.credits)rewardText.push(q.reward.credits+' кр.');
if(q.reward.statPoints)rewardText.push('+'+q.reward.statPoints+' стат');
if(q.reward.skillPoints)rewardText.push('+'+q.reward.skillPoints+' умений');
card.innerHTML='<div class="quest-title">'+q.name+'</div>'+
'<div class="quest-desc">'+q.desc+'</div>'+
'<div class="quest-status'+(st.status==='active'&&checkQuestReady(qid)?' ready':'')+'">'+statusText+' <span style="color:var(--accent)">Награда: '+rewardText.join(', ')+'</span></div>'+
(btnHtml?'<div class="quest-actions">'+btnHtml+'</div>':'');
container.appendChild(card);
});
}
function renderShop(){
const grid=document.getElementById('shop-grid');
if(!grid)return;
grid.innerHTML='';
SHOP_ITEMS.forEach(offer=>{
const btn=document.createElement('button');
btn.className='compact-item'+(shopSelectedOffer===offer.id?' selected':'');
btn.onclick=function(){shopSelectedOffer=offer.id;renderShop()};
btn.innerHTML='<span class="ci-icon">'+offer.icon+'</span><span class="ci-name">'+offer.name+'</span><span class="ci-price">'+offer.price+' кр.</span>';
grid.appendChild(btn);
});
const detail=document.getElementById('shop-detail');
if(!detail)return;
const offer=SHOP_ITEMS.find(o=>o.id===shopSelectedOffer);
if(!offer){detail.className='inv-action-panel empty';detail.innerHTML='Нажмите на товар.';return}
const canBuy=state.credits>=offer.price;
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+offer.icon+'</span><span class="item-detail-title">'+offer.name+'</span></div>'+
'<div>'+offer.desc+'</div>'+
'<div>Цена: <strong style="color:var(--accent)">'+offer.price+' кр.</strong></div>'+
'<div class="inv-action-buttons"><button class="btn" '+(canBuy?'':'disabled')+' onclick="buyShopItem(\''+offer.id+'\')">Купить</button></div>';
}
function renderMaterialsStrip(elId){
const el=document.getElementById(elId);
if(!el)return;
el.innerHTML='';
Object.keys(MATERIALS).forEach(matId=>{
const count=state.materials[matId]||0;
const mat=MATERIALS[matId];
const chip=document.createElement('div');
chip.className='mat-chip';
chip.title=mat.desc;
chip.innerHTML='<span style="font-size:0.78rem">'+mat.icon+'</span><span>'+mat.name+'</span><span style="color:var(--accent);font-weight:bold">'+count+'</span>';
el.appendChild(chip);
});
}
function renderCraftsman(){
renderMaterialsStrip('craft-materials');
const grid=document.getElementById('recipe-grid');
if(!grid)return;
grid.innerHTML='';
RECIPES.forEach(recipe=>{
const canCraft=Object.keys(recipe.cost).every(matId=>(state.materials[matId]||0)>=recipe.cost[matId]);
const btn=document.createElement('button');
btn.className='compact-item'+(recipeSelected===recipe.id?' selected':'');
btn.onclick=function(){recipeSelected=recipe.id;renderCraftsman()};
btn.innerHTML='<span class="ci-icon">'+recipe.icon+'</span><span class="ci-name">'+recipe.name+'</span>'+(canCraft?'<span class="ci-badge">✓</span>':'');
grid.appendChild(btn);
});
const detail=document.getElementById('recipe-detail');
if(!detail)return;
const r=RECIPES.find(x=>x.id===recipeSelected);
if(!r){detail.className='inv-action-panel empty';detail.innerHTML='Нажмите на рецепт.';return}
const canCraft=Object.keys(r.cost).every(matId=>(state.materials[matId]||0)>=r.cost[matId]);
const costHtml=Object.keys(r.cost).map(matId=>{
const need=r.cost[matId];const have=state.materials[matId]||0;const mat=MATERIALS[matId];
const cls=have>=need?'have-enough':'not-enough';
return '<span class="recipe-cost-item '+cls+'">'+mat.icon+' '+mat.name+': '+have+'/'+need+'</span>';
}).join('');
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+r.icon+'</span><span class="item-detail-title">'+r.name+'</span></div>'+
'<div>'+r.desc+'</div>'+
'<div style="color:var(--accent)">'+r.result.desc+'</div>'+
'<div style="display:flex;gap:3px;flex-wrap:wrap;font-size:0.66rem">'+costHtml+'</div>'+
'<div class="inv-action-buttons"><button class="btn" '+(canCraft?'':'disabled')+' onclick="craftRecipe(\''+r.id+'\')">🔨 Создать</button></div>';
}
function renderMine(){
const info=document.getElementById('mine-skill-info');
const list=document.getElementById('mine-ore-list');
if(!info||!list)return;
const ms=state.miningSkill;
const need=miningXpNeeded(ms.level);
info.innerHTML='Навык «Добыча руды»: <strong>ур. '+ms.level+'</strong> • Опыт: <strong>'+ms.xp+' / '+(ms.level>=10?'МАКС':need)+'</strong>';
list.innerHTML='';
const cooldown=Date.now()<miningCooldownUntil;
ORES.forEach(ore=>{
const canMine=ms.level>=ore.reqLevel&&!cooldown;
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML=
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+ore.icon+'</span>'+
'<span class="compact-card-name">'+ore.name+'</span>'+
'</div>'+
'<button class="btn" '+(canMine?'':'disabled')+' onclick="mineOre(\''+ore.id+'\')">'+(ms.level<ore.reqLevel?'Нужен ур. '+ore.reqLevel:(cooldown?'Добыча...':'⛏ Добыть'))+'</button>';
list.appendChild(card);
});
}
function renderBlacksmith(){
const info=document.getElementById('blacksmith-skill-info');
const grid=document.getElementById('blacksmith-recipe-grid');
const detail=document.getElementById('blacksmith-detail');
if(!info||!grid||!detail)return;
const bs=state.blacksmithSkill;
const need=blacksmithXpNeeded(bs.level);
info.innerHTML='Навык «Кузнец»: <strong>ур. '+bs.level+'</strong> • Опыт: <strong>'+bs.xp+' / '+(bs.level>=10?'МАКС':need)+'</strong> • Шанс искл.: <strong>'+getExceptionalChance()+'%</strong>';
grid.innerHTML='';
BLACKSMITH_RECIPES.forEach(recipe=>{
const canCraft=bs.level>=recipe.reqLevel&&Object.keys(recipe.cost).every(m=>(state.materials[m]||0)>=recipe.cost[m]);
const btn=document.createElement('button');
btn.className='compact-item'+(blacksmithSelected===recipe.id?' selected':'');
btn.onclick=function(){blacksmithSelected=recipe.id;renderBlacksmith()};
btn.innerHTML='<span class="ci-icon">'+recipe.icon+'</span><span class="ci-name">'+recipe.name+'</span>'+(canCraft?'<span class="ci-badge">✓</span>':'');
grid.appendChild(btn);
});
const r=BLACKSMITH_RECIPES.find(x=>x.id===blacksmithSelected);
if(!r){detail.className='inv-action-panel empty';detail.innerHTML='Нажмите на рецепт.';return}
const levelOk=bs.level>=r.reqLevel;
const matsOk=Object.keys(r.cost).every(m=>(state.materials[m]||0)>=r.cost[m]);
const canCraft=levelOk&&matsOk;
const costHtml=Object.keys(r.cost).map(m=>{
const need=r.cost[m];const have=state.materials[m]||0;const mat=MATERIALS[m];
const cls=have>=need?'have-enough':'not-enough';
return '<span class="recipe-cost-item '+cls+'">'+mat.icon+' '+mat.name+': '+have+'/'+need+'</span>';
}).join('');
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+r.icon+'</span><span class="item-detail-title">'+r.name+'</span></div>'+
'<div>'+r.desc+'</div>'+
'<div style="color:var(--accent)">'+r.result.desc+'</div>'+
'<div style="display:flex;gap:3px;flex-wrap:wrap;font-size:0.66rem">'+costHtml+'</div>'+
'<div>Требуемый навык: <strong>'+r.reqLevel+'</strong> • Шанс искл.: <strong>'+getExceptionalChance()+'%</strong></div>'+
'<div class="inv-action-buttons"><button class="btn" '+(canCraft?'':'disabled')+' onclick="craftBlacksmith(\''+r.id+'\')">'+(levelOk?'🔥 Выковать':'Нужен ур. '+r.reqLevel)+'</button></div>';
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
'<span class="compact-card-name">'+bot.name+'</span>'+
'<span class="compact-card-lvl">Lvl '+bot.level+'</span>'+
'</div>'+
'<button class="btn" onclick="startCombat(\''+bot.id+'\',\'arena\')">⚔ Напасть</button>';
botListEl.appendChild(card);
});
}
function renderForestLobby(){
const listEl=document.getElementById('forest-enemy-list');
if(!listEl)return;
listEl.innerHTML='';
const now=Date.now();
FOREST_ENEMIES.forEach(enemy=>{
let cdSec=0;
if(enemy.id==='young_dragon'&&state.bossCooldown&&state.bossCooldown[enemy.id]>now){
cdSec=Math.ceil((state.bossCooldown[enemy.id]-now)/1000);
}
const card=document.createElement('div');
card.className='compact-card'+(enemy.isBoss?' boss':'');
let btnHtml=cdSec>0
?'<button class="btn" disabled>⏳ '+cdSec+'с</button>'
:'<button class="btn" onclick="startCombat(\''+enemy.id+'\',\'forest\')">🏹 Охотиться</button>';
card.innerHTML=
(enemy.isBoss?'<div class="compact-card-boss-tag">🐉 БОСС</div>':'')+
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+enemy.avatar+'</span>'+
'<span class="compact-card-name">'+enemy.name+'</span>'+
'<span class="compact-card-lvl">Lvl '+enemy.level+'</span>'+
'</div>'+
btnHtml;
listEl.appendChild(card);
});
}
function renderDerivedStatsList(d){
const el=document.getElementById('derived-stats-list');
if(!el)return;
const curHp=Math.min(state.currentHp,d.maxHp);
const n1=v=>(Math.round(v*10)/10).toFixed(1);
const pc=v=>Math.round(v*100)+'%';
const sec=v=>(60/Math.max(1,v)).toFixed(2)+' с';
const row=(label,val)=>'<div class="derived-row"><span>'+label+'</span><strong>'+val+'</strong></div>';
const group=(title,rows)=>'<div class="derived-group">'+title+'</div>'+rows.map(r=>row(r[0],r[1])).join('');
let html='';
html+=group('Атака',[
 ['Ф. атака (pAtk)',n1(d.pAtk)],
 ['М. атака (mAtk)',n1(d.mAtk)],
 ['Шанс крита',n1(d.critChance)+'% <span class="dr-sub">('+Math.round(d.critRate)+' рейт.)</span>'],
 ['Сила крита','×'+(d.critPower/100).toFixed(2)],
 ['Ф. пробивание',Math.round(d.pPen)+'%'],
 ['М. пробивание',Math.round(d.mPen)+'%'],
 ['Мощн. физ. умений',pc(d.physSkillPower)],
 ['Мощн. маг. умений',pc(d.magSkillPower)],
 ['Дабл-атака (физ.)',pc(d.doubleAttackChance)],
 ['Двойной каст (маг.)',pc(d.doubleCastChance)]
]);
html+=group('Защита и здоровье',[
 ['Здоровье',curHp+' / '+d.maxHp],
 ['Регенерация',n1(d.hpRegen)+' HP/с'],
 ['Ф. защита',n1(d.pDef)+' <span class="dr-sub">('+n1(d.pDefPct)+'% резист)</span>'],
 ['М. защита',n1(d.mDef)+' <span class="dr-sub">('+n1(d.mDefPct)+'% резист)</span>'],
 ['Снижение урона',pc(d.dmgTakenReduction||0)],
 ['Сопрот. криту',n1(d.critResist||0)+'%'],
 ['Вампиризм',pc(d.lifesteal||0)],
 ['Эффект лечения',pc(d.healingEff)],
 ['Длит. баффов',pc(d.buffDuration)+(d.buffDurationFlat?' <span class="dr-sub">(+'+n1(d.buffDurationFlat)+' с)</span>':'')],
 ['Эффект баффов',pc(d.buffEffect)],
 ['Сопрот. дебаффам',pc(d.debuffResist)]
]);
html+=group('Скорость и прочее',[
 ['Скор. атаки',n1(d.atkSpd)+' <span class="dr-sub">('+sec(d.atkSpd)+')</span>'],
 ['Скор. каста',n1(d.castSpd)+' <span class="dr-sub">('+sec(d.castSpd)+')</span>'],
 ['Сниж. КД физ. умений',pc(d.physCdRed)],
 ['Сниж. КД маг. умений',pc(d.magCdRed)],
 ['Шанс дропа','+'+n1(d.dropChanceBonus)+'%'],
 ['Шанс заточки','+'+Math.round((d.enchantChanceMult-1)*100)+'% <span class="dr-sub">(×'+d.enchantChanceMult.toFixed(2)+')</span>']
]);
el.innerHTML=html;
}
function renderSkillsTab(){
const infoEl=document.getElementById('skills-info');
const activeEl=document.getElementById('active-skills-list');
const passiveEl=document.getElementById('passive-skills-list');
if(!infoEl||!activeEl||!passiveEl)return;
const cls=CLASSES[state.classId];
if(!cls)return;
infoEl.innerHTML='Класс: <strong>'+cls.icon+' '+cls.name+'</strong> • Очки умений: <strong>'+state.skillPoints+'</strong>';
renderQueueSlots();
renderSkillTiles(activeEl,cls.active);
renderSkillTiles(passiveEl,cls.passive);
}
function renderQueueSlots(){
const el=document.getElementById('queue-slots');
if(!el)return;
el.innerHTML='';
const cls=CLASSES[state.classId];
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
'<span class="qs-name">'+sk.name+'</span>';
}else{
slot.innerHTML=
'<span class="qs-num">'+(i+1)+'</span>'+
'<span class="qs-empty">+</span>'+
'<span class="qs-name" style="color:var(--muted)">пусто</span>';
}
el.appendChild(slot);
}
}
function openQueuePicker(slotIndex){
const cls=CLASSES[state.classId];
if(!cls)return;
let html='<div style="margin-bottom:6px;font-size:0.74rem;color:var(--muted)">Выберите умение для слота '+(slotIndex+1)+'. В автобою сначала применяются готовые умения из очереди, базовая атака — когда остальные недоступны.</div><div class="queue-picker-list">';
cls.active.forEach(sk=>{
const lv=state.skills[sk.id]||0;
const locked=lv<1;
const cur=state.skillQueue[slotIndex]===sk.id;
html+='<button class="queue-picker-item'+(locked?' disabled':'')+'"'+(locked?' disabled':'')+' onclick="setQueueSlot('+slotIndex+',\''+sk.id+'\')">'+
'<span class="qp-icon">'+sk.icon+'</span>'+
'<div><div class="qp-name">'+sk.name+(cur?' ✓':'')+'</div>'+
'<div class="qp-desc">'+(locked?'Закрыто':'Ур. '+lv)+' • КД '+(sk.cd||0)+'с</div></div>'+
'</button>';
});
html+='</div>';
const actions=[];
if(state.skillQueue[slotIndex]){
actions.push({label:'Очистить слот',onClick:()=>{clearQueueSlot(slotIndex)}});
}
actions.push({label:'Закрыть',onClick:()=>{}});
showModal('Очередь умений слот '+(slotIndex+1),html,actions);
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
showToast('Слот '+(slotIndex+1)+' очищен');
}
function setQueueSlot(slotIndex,skillId){
state.skillQueue[slotIndex]=skillId;
saveState();
syncCombatQueue();
renderSkillsTab();
closeModal();
showToast('Слот '+(slotIndex+1)+': '+getActiveSkill(skillId).name);
}
function renderSkillTiles(container,list){
container.innerHTML='';
list.forEach(sk=>{
const lv=state.skills[sk.id]||0;
const tile=document.createElement('div');
tile.className='skill-tile'+(lv===0?' locked':'');
tile.onclick=function(){openSkillDetail(sk.id)};
const lvlText=lv===0?'🔒':(lv>=10?'МАКС':lv+'/10');
const lvlClass=lv>=10?' max':'';
tile.innerHTML=
'<div class="skill-tile-icon">'+sk.icon+'</div>'+
'<div class="skill-tile-name">'+sk.name+'</div>'+
'<div class="skill-tile-lvl'+lvlClass+'">'+lvlText+'</div>';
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
'<div class="stat-row"><span class="stat-name" onclick="openStatDetail(\''+k+'\')" title="'+def.perPoint+'">'+def.icon+' '+def.name+' <span class="stat-short">'+def.short+'</span></span>'+
'<div class="stat-controls">'+
'<button class="stat-btn" id="btn-minus-'+k+'" onclick="changeTempStat(\''+k+'\',-1)" '+(val<=state.baseStats[k]?'disabled':'')+'>-</button>'+
'<strong id="val-'+k+'" class="stat-val">'+val+'</strong>'+
'<button class="stat-btn" id="btn-plus-'+k+'" onclick="changeTempStat(\''+k+'\',1)" '+(tempFree<=0?'disabled':'')+'>+</button>'+
'</div></div>'+
'</div>';
});
el.innerHTML=html;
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
if(classNameEl)classNameEl.textContent=CLASSES[state.classId].name;
const lvlEl=document.getElementById('stats-level');
if(lvlEl)lvlEl.textContent=state.level;
const xpEl=document.getElementById('stats-xp');
if(xpEl){
const need=xpNeeded(state.level);
xpEl.textContent=state.level>=MAX_LEVEL?'МАКС':(state.xp+' / '+need);
}
renderDerivedStatsList(d);
renderSkillsTab();
renderInventoryTab();
}
function renderAll(){
renderHeader();
updateHud();
renderCity();
renderTavern();
renderShop();
renderCharacter();
renderCraftsman();
renderMine();
renderBlacksmith();
if(!combat){
renderArenaLobby();
renderForestLobby();
}
}
function goToLogin(){
if(splashTimer){clearTimeout(splashTimer);splashTimer=null}
if(currentScreen==='login')return;
showScreen('login');
setTimeout(()=>{const inp=document.getElementById('login-user');if(inp&&currentScreen==='login')try{inp.focus()}catch(e){}},60);
}
function enterGameAfterLogin(){
if(splashTimer){clearTimeout(splashTimer);splashTimer=null}
if(!state.created){
showScreen('creation');
renderCreation();
}else{
switchCharTab(charTab);
showScreen('city');
renderAll();
}
}
function submitLogin(ev){
if(ev&&ev.preventDefault)ev.preventDefault();
const userEl=document.getElementById('login-user');
const passEl=document.getElementById('login-pass');
const user=(userEl&&userEl.value||'').trim();
/* Тестовый вход: подходит любой логин и пароль (в том числе пустые) */
loginUser=user||'Странник';
state.nick=loginUser;
saveState();
renderHeader();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent='Вход выполнен: '+loginUser;
if(passEl)passEl.value='';
showToast('Добро пожаловать, '+loginUser+'!','success');
enterGameAfterLogin();
}
function confirmResetProgress(){
showModal('Сбросить прогресс?',
'<div>Весь прогресс персонажа будет удалён без возможности восстановления.<br>Вы вернётесь на экран входа.</div>',
[
{label:'Да, сбросить',danger:true,onClick:()=>resetProgress()},
{label:'Отмена',onClick:()=>{}}
]);
}
function resetProgress(){
clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;
if(forestTimer){clearInterval(forestTimer);forestTimer=null}
if(splashTimer){clearTimeout(splashTimer);splashTimer=null}
try{localStorage.removeItem(SAVE_KEY)}catch(e){}
state=getDefaultState();
validateState();
tempStats={...state.baseStats};
tempFree=state.freePoints;
invSelected=null;shopSelectedOffer=null;recipeSelected=null;blacksmithSelected=null;invSubTab='gear';charTab='inventory';
characterReturnScreen='city';miningCooldownUntil=0;
creationClass=null;creationTempStats=getDefaultBaseStats();creationTempFree=10;loginUser='';
closeModal();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent='Тестовый режим: подойдёт любой логин и пароль';
const lu=document.getElementById('login-user');if(lu)lu.value='';
const lp=document.getElementById('login-pass');if(lp)lp.value='';
goToLogin();
showToast('Прогресс сброшен. Можно войти заново.');
}
function startAuthFlow(){
showScreen('splash');
if(splashTimer)clearTimeout(splashTimer);
splashTimer=setTimeout(()=>{if(currentScreen==='splash')goToLogin()},2200);
}
/* КД умений тикают и вне боя (в бою их двигает combatTick) */
function tickCooldownsOutsideCombat(){
if(typeof currentScreen!=='undefined'&&currentScreen==='combat'&&typeof combat!=='undefined'&&combat&&!combat.finished)return;
if(!state||!state.skillCooldowns)return;
const before=Object.keys(state.skillCooldowns).length;
if(typeof degradeCooldowns==='function')degradeCooldowns();
const after=Object.keys(state.skillCooldowns).length;
if(after!==before)saveState();
if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
}
if(typeof setInterval==='function')setInterval(tickCooldownsOutsideCombat,TICK_MS);
/* Init */
startAuthFlow();