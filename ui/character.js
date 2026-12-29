/* ui/character.js — статы, умения, таланты и профессии. */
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
infoEl.innerHTML=L('Класс: ','Class: ')+'<strong>'+(cls.titleIcon||cls.icon)+' '+tr(cls.title)+'</strong>'+(cls.profession?' <span style="color:var(--muted)">('+tr(cls.role||'')+')</span>':'')+' • '+L('Золото: ','Gold: ')+'<strong style="color:var(--accent)" title="'+(typeof formatFullGold==='function'?formatFullGold(state.credits||0):String(state.credits||0))+'">'+(typeof formatShortGold==='function'?formatShortGold(state.credits||0):String(state.credits||0))+'</strong>';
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
