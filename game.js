/* ============ SCREENS / NAV ============ */
var loginUser='';
function hudPlayerKey(e){
if(e.key==='Enter'||e.key===' '){e.preventDefault();openCharacter()}
}
function updateHud(){
const cityBtn=document.getElementById('hdr-city');
if(cityBtn){
cityBtn.classList.toggle('current',currentScreen==='city');
cityBtn.title=currentScreen==='city'?L('Вы в городе','You are in the city'):L('Вернуться в город','Return to the city');
}
}
function handleHudCity(){
if(currentScreen==='city')return;
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
switchTab('city');
}
function showScreen(tabId){
currentScreen=tabId;
document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
const el=document.getElementById('screen-'+tabId);
if(el)el.classList.add('active');
document.body.classList.toggle('in-combat',tabId==='combat');
document.body.classList.toggle('in-creation',tabId==='creation');
document.body.classList.toggle('in-auth',tabId==='login');
const fs=document.getElementById('farm-strip');
if(fs&&tabId!=='combat')fs.style.display='none';
updateHud();
if(tabId==='forest'){
if(!forestTimer)forestTimer=setInterval(()=>{if(currentScreen==='forest')renderForestLobby()},1000);
}else if(forestTimer){clearInterval(forestTimer);forestTimer=null}
if(typeof applyI18n==='function'&&el)applyI18n(el);
if(tabId==='tavern'&&!state.tavernIntroShown){state.tavernIntroShown=true;saveState();showTavernIntroDialog();}
if(typeof isAuthMusicScreen==='function'&&isAuthMusicScreen()){if(!soundMuted&&typeof startMenuMusic==='function')startMenuMusic()}else if(typeof stopMenuMusic==='function')stopMenuMusic();
}
function openCharacter(){
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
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
if(combat&&!combat.finished){showToast(L('Сначала завершите бой','Finish the battle first'));return}
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null}
if(tabId==='character'){openCharacter();return}
if(currentScreen==='character'){
if(tabId!=='city'&&tabId!==characterReturnScreen){showToast(L('Сначала вернитесь назад или в город','Go back or return to the city first'));return}
}else if(currentScreen!=='city'&&tabId!=='city'&&tabId!==currentScreen){
showToast(L('Сначала вернитесь в город','Return to the city first'));return;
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
function confirmCreation(){
const race=RACES[creationRace];
if(!race||!race.playable){showToast(L('Выберите расу','Choose a race'));return}
if(!GENDERS[creationGender]){showToast(L('Выберите пол','Choose gender'));return}
if(!creationClass||!CLASSES[creationClass]){showToast(L('Выберите класс','Choose a class'));return}
const nick=String(creationNick||'').trim().slice(0,24);
if(!nick){showToast(L('Введите ник','Enter a nickname'));return}
state.race=creationRace;
state.gender=creationGender;
state.nick=nick;
state.classId=creationClass;
state.profession=null;
state.bossCooldown={};
state.skillCooldowns={};
state.skills=getDefaultSkills();
state.baseStats={...creationTempStats};
state.freePoints=creationTempFree;
state.skillPoints=2;
state.created=true;
state.level=1;
state.xp=0;
state.gauge=0;
state.quests=getDefaultQuests();
state.passiveSlots=new Array(PASSIVE_SLOT_COUNT).fill(null);
state.skillQueue=[CLASSES[creationClass].basicAttackId,null,null,null];
/* Стартовое NG-оружие класса и простая экипировка сразу надеваются, а не лежат в сумке */
state.equipped=getDefaultEquipped();
state.inventory=[];
getStarterItems(creationClass).forEach(it=>{
 const copy=normalizeItem(JSON.parse(JSON.stringify(it)));
 let slot=copy.slot;
 if(slot==='ring'||slot==='earring'){
  const pair=slot==='earring'?['earring1','earring2']:['ring1','ring2'];
  slot=!state.equipped[pair[0]]?pair[0]:(!state.equipped[pair[1]]?pair[1]:pair[0]);
 }
 if(slot&&ALL_SLOTS.includes(slot)&&!isItemGradeLocked(copy,1)){
  if(state.equipped[slot])state.inventory.push(state.equipped[slot]);
  state.equipped[slot]=copy;
 } else state.inventory.push(copy);
});
const p=calcDerivedStats(state.baseStats,state.equipped);
state.currentHp=p.maxHp;
tempStats={...state.baseStats};
tempFree=state.freePoints;
const hadLetter=state.mayorLetterSeen;
state.mayorLetterSeen=true;
saveState();
showScreen('city');
renderAll();
if(!hadLetter){
showModal(L('Письмо мэра','Mayor letter'),
'<div>'+L('Уважаемый странник!','Dear wanderer!')+'<br>'+L('Мы знаем, что ты пришёл в Старый Город.','We know you have arrived in the Old City.')+'<br>'+L('Совет: загляни в таверну — за первое задание дают награду и опыт.','Tip: visit the tavern — the first quest gives a reward and XP.')+'</div>',
[{label:L('К таверне','Go to the tavern'),primary:true,onClick:()=>{showScreen('tavern');renderAll();}},
{label:L('Закрыть','Close'),onClick:()=>{}}]);
}
}
/* ============ CLASS / SKILLS ============ */
function getActiveSkill(skillId){
const cls=getClassDef();
if(!cls)return null;
return cls.active.find(s=>s.id===skillId)||null;
}
function getActiveEffectText(sk,lv){
if(lv<1)lv=1;
const b=lv-1;
switch(sk.type){
case 'attack':case 'heavy':case 'lifesteal_attack':{
const mult=(sk.baseMult||1)+b*(sk.perLvl||0.06);
let s=L('Урон: ×','Damage: ×')+mult.toFixed(2);
if(sk.critBonusPerLvl)s+=', '+L('Крит','Crit')+': +'+(b*sk.critBonusPerLvl).toFixed(1)+'%';
if(sk.lifestealBase){const ls=(sk.lifestealBase+b*(sk.lifestealPerLvl||0))*100;s+=', '+L('Вампиризм','Lifesteal')+': '+Math.round(ls)+'%'}
if(sk.dot){const dp=((sk.dot.basePct||0)+b*(sk.dot.perLvl||0))*100;s+=', '+L('DoT','DoT')+': '+Math.round(dp)+L('% атаки/с','% attack/s')}
if(sk.debuff){const db=Math.round(((sk.debuff.basePct||0)+b*(sk.debuff.perLvl||0))*100);s+=', '+L(sk.debuff.stat==='mDef'?'М. защита':'Ф. защита',sk.debuff.stat==='mDef'?'M. Defense':'P. Defense')+' −'+db+'%'}
return s;
}
case 'block':case 'evade':return L('Блок: ','Block: ')+Math.round(Math.min(0.9,(sk.blockBase||0.5)+b*(sk.blockPerLvl||0.02))*100)+L('% урона','% damage');
case 'guard':return L('Блок ','Block ')+Math.round(Math.min(0.9,(sk.blockBase||0.4)+b*(sk.blockPerLvl||0.02))*100)+L('%, лечит ','%, heals ')+Math.round(((sk.healBase||0.08)+b*(sk.healPerLvl||0.015))*100)+'% HP';
case 'buff':return L('Следующая атака ×','Next attack ×')+((sk.buffBase||1.5)+b*(sk.buffPerLvl||0.05)).toFixed(2);
default:return tr(sk.desc);
}
}
function getPassiveEffectText(sk,lv){
const parts=[];
const add=(v,txt)=>{if(v)parts.push((v>0?'+':'')+v+txt)};
const num=v=>Number((Math.round(v*100)/100).toString());
if(sk.pAtkFlatPerLvl)add(num(sk.pAtkFlatPerLvl*lv),' '+L('Ф. атака','P. Attack'));
if(sk.mAtkFlatPerLvl)add(num(sk.mAtkFlatPerLvl*lv),' '+L('М. атака','M. Attack'));
if(sk.pDefFlatPerLvl)add(num(sk.pDefFlatPerLvl*lv),' '+L('Ф. защита','P. Defense'));
if(sk.mDefFlatPerLvl)add(num(sk.mDefFlatPerLvl*lv),' '+L('М. защита','M. Defense'));
if(sk.hpPerLvl)add(num(sk.hpPerLvl*lv),' HP');
if(sk.critRatingPerLvl)add(num(sk.critRatingPerLvl*lv/10),'% '+L('Крит','Crit'));
if(sk.critResistPerLvl)add(num(sk.critResistPerLvl*lv),'% '+L('сопрот. криту','crit resist'));
if(sk.dmgTakenReductionPerLvl)add(num(sk.dmgTakenReductionPerLvl*lv*100),'% '+L('снижение урона','damage reduction'));
if(sk.lifestealPerLvl)add(num(sk.lifestealPerLvl*lv*100),'% '+L('Вампиризм','Lifesteal'));
if(sk.pPenPerLvl)add(num(sk.pPenPerLvl*lv),' '+L('Ф. пробивание','P. Penetration'));
if(sk.mPenPerLvl)add(num(sk.mPenPerLvl*lv),' '+L('М. пробивание','M. Penetration'));
if(sk.physSkillPowerPerLvl)add(num(sk.physSkillPowerPerLvl*lv*100),'% '+L('мощность физ. умений','phys. skill power'));
if(sk.magSkillPowerPerLvl)add(num(sk.magSkillPowerPerLvl*lv*100),'% '+L('мощность маг. умений','magic skill power'));
if(sk.physCdRedPerLvl)add(num(sk.physCdRedPerLvl*lv*100),'% '+L('сниж. КД физ. умений','phys. skill CD'));
if(sk.magCdRedPerLvl)add(num(sk.magCdRedPerLvl*lv*100),'% '+L('сниж. КД маг. умений','magic skill CD'));
if(sk.healingEffPerLvl)add(num(sk.healingEffPerLvl*lv*100),'% '+L('эффект лечения','healing effect'));
if(sk.buffDurationPerLvl)add(num(sk.buffDurationPerLvl*lv*100),'% '+L('длит. баффов','buff duration'));
if(sk.buffDurationFlatPerLvl)add(num(sk.buffDurationFlatPerLvl*lv),L('с','s')+' '+L('длит. баффов','buff duration'));
if(sk.buffEffectPerLvl)add(num(sk.buffEffectPerLvl*lv*100),'% '+L('эффект баффов','buff effect'));
if(sk.debuffResistPerLvl)add(num(sk.debuffResistPerLvl*lv*100),'% '+L('сопрот. дебаффам','debuff resist'));
if(sk.dropChancePerLvl)add(num(sk.dropChancePerLvl*lv*100),'% '+L('шанс дропа','drop chance'));
if(sk.enchantChancePerLvl)add(num(sk.enchantChancePerLvl*lv*100),'% '+L('шанс заточки','enchant chance'));
if(sk.doubleAttackPerLvl)add(num(sk.doubleAttackPerLvl*lv*100),'% '+L('дабл-атака','double attack'));
if(sk.doubleCastPerLvl)add(num(sk.doubleCastPerLvl*lv*100),'% '+L('двойной каст','double cast'));
if(sk.dotPowerPerLvl)add(num(sk.dotPowerPerLvl*lv*100),'% '+L('урон периодических эффектов','DoT damage'));
if(sk.gaugeGainPerLvl)add(num(sk.gaugeGainPerLvl*lv*100),'% '+L('заряд шкалы','gauge charge'));
if(sk.dualWield)parts.push(L('двойное владение','dual wield'));
if(parts.length)return parts.join(', ');
return tr(sk.desc);
}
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
const canUp=state.skillPoints>0&&curLv<10;
const btnLabel=curLv>=10?L('Макс. уровень','Max level'):(curLv===0?L('Открыть (1 очко)','Unlock (1 point)'):L('Улучшить до ','Upgrade to ')+(curLv+1));
const body='<div class="skill-modal-head">'+
'<span class="skill-modal-icon">'+sk.icon+'</span>'+
'<div><div class="skill-modal-title">'+tr(sk.name)+'</div>'+
'<div class="skill-modal-sub">'+(isPassive?L('Пассив','Passive'):L('Актив','Active'))+extra+' • '+(curLv===0?L('Закрыто','Locked'):L('Ур. ','Lv. ')+curLv+'/10')+'</div></div>'+
'</div>'+
'<div>'+tr(sk.desc)+'</div>'+
'<div class="skill-level-table">'+rows+'</div>'+
'<div style="font-size:0.72rem;color:var(--muted)">'+L('Очки умений','Skill points')+': <strong style="color:var(--accent)">'+state.skillPoints+'</strong></div>';
const actions=[
{label:btnLabel,primary:true,disabled:!canUp,onClick:()=>{unlockOrUpgradeSkill(sk.id);openSkillDetail(sk.id)}},
{label:L('Закрыть','Close'),onClick:()=>{}}
];
showModal(langTitle(sk.name),body,actions);
}
function langTitle(name){return tr(name)}
function unlockOrUpgradeSkill(skillId){
const cls=getClassDef();
if(!cls||(!cls.active.some(s=>s.id===skillId)&&!cls.passive.some(s=>s.id===skillId)))return;
const lv=state.skills[skillId]||0;
if(lv>=10){showToast(L('Максимальный уровень','Maximum level'));return}
if(state.skillPoints<=0){showToast(L('Нет очков умений','No skill points'));return}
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
showToast(L('Использовано: ','Used: ')+itemDisplayName(item)+' (+'+heal+' HP)','success');
}
function resolveEquipSlot(item){
if(!isOneHandedWeapon(item))return item.slot;
const eq=state.equipped;
if(!eq.weapon1||eq.weapon1.twoHanded)return 'weapon1';
if(hasDualWieldPassive(state.classId,state.skills)){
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
if(hasDualWieldPassive(state.classId,state.skills))return false;
const it=eq.weapon2;
eq.weapon2=null;
if(it)state.inventory.push(it);
return true;
}
function equipFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(isItemGradeLocked(item,state.level)){
 const grade=getItemGrade(item);const req=GRADE_LEVELS[grade]||0;
 showToast(L('Нельзя надеть: грейд '+grade+' требует '+req+' ур.','Cannot equip: grade '+grade+' requires Lv. '+req),'error');
 return;
}
if(item.slot==='consumable'){useConsumable(itemId);return}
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
if(isOneHandedWeapon(item)&&state.equipped.weapon1&&!hasDualWieldPassive(state.classId,state.skills)){
showToast(L('Нужна пассивка «Двойное владение оружием»','Dual Wield passive required'),'error');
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
function sellFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(state.braceletSockets.includes(itemId)){
showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');
return;
}
const price=getItemSellPrice(item);
state.inventory.splice(idx,1);
state.credits+=price;
invSelected=null;
saveState();
renderAll();
showToast(L('Продано: ','Sold: ')+itemDisplayName(item)+' (+'+price+' '+L('золота','gold')+')','success');
}
function discardFromInventory(itemId){
const idx=state.inventory.findIndex(it=>it.id===itemId);
if(idx<0)return;
const item=state.inventory[idx];
if(state.braceletSockets.includes(itemId)){
showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');
return;
}
showModal(L('Выбросить предмет?','Discard item?'),
'<div>'+L('Вы уверены, что хотите выбросить ','Are you sure you want to discard ')+'<strong>'+itemDisplayName(item)+'</strong>?'+L('<br>Предмет исчезнет безвозвратно.','<br>The item will disappear permanently.')+'</div>',
[
{label:L('Да, выбросить','Yes, discard'),danger:true,onClick:()=>{
if(state.braceletSockets.includes(itemId)){showToast(L('Талисман в браслете — сначала извлеките','Talisman is in the bracelet — remove it first'),'error');return}
const i=state.inventory.findIndex(it=>it.id===itemId);
if(i>=0)state.inventory.splice(i,1);
invSelected=null;
saveState();
renderAll();
showToast(L('Выброшено: ','Discarded: ')+itemDisplayName(item));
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
let cls='equip-slot';
if(item)cls+=' filled';
if(item&&item.quality==='exceptional')cls+=' exceptional';
if(isTwoHandedBlocked)cls+=' disabled';
if(locked)cls+=' locked';
const slotName=tr(SLOT_NAMES[slot]||slot);
const shortLabel=slotName.split(' ')[0];
const inner=locked
?'<span class="slot-lock-icon">🔒</span><span class="slot-lock-lv">'+getSlotUnlockLevel(slot)+'</span>'
:(item
?itemIconHtml(item,'slot-icon')+
'<span class="slot-mini-label">'+(item.quality==='exceptional'?'✦':'')+'</span>'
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
if(!groups[item.id])groups[item.id]={item,count:0};
groups[item.id].count++;
});
const ids=Object.keys(groups);
if(ids.length===0){
invGrid.innerHTML='<div style="grid-column:1/-1;color:var(--muted);font-size:0.68rem;text-align:center;padding:6px">'+L('Рюкзак пуст.','Backpack is empty.')+'</div>';
}
ids.forEach(id=>{
const g=groups[id];
const btn=document.createElement('button');
btn.className='inv-cell'+(invSelected&&invSelected.type==='gear'&&invSelected.id===id?' selected':'');
if(g.item.quality==='exceptional')btn.classList.add('exceptional');
if(state.braceletSockets.includes(id))btn.classList.add('socketed');
btn.onclick=function(){invSelected={type:'gear',id:id};renderInventoryTab()};
btn.innerHTML=itemIconHtml(g.item,'')+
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
actionButtons+='<button class="btn" onclick="useConsumable(\''+item.id+'\')">'+L('Использовать','Use')+'</button>';
}else if(isTalisman){
if(isSocketed)actionButtons+='<button class="btn-secondary" disabled>'+L('В браслете','In bracelet')+'</button>';
else actionButtons+='<button class="btn" onclick="socketTalismanFromInv(\''+item.id+'\')">'+L('Вставить в браслет','Insert into bracelet')+'</button>';
}else if(item.slot==='bracelet'){
actionButtons+='<button class="btn" onclick="equipFromInventory(\''+item.id+'\');showBraceletModal()">'+L('Надеть и открыть','Equip and open')+'</button>';
}else{
actionButtons+='<button class="btn" onclick="equipFromInventory(\''+item.id+'\')">'+L('Надеть','Equip')+'</button>';
}
actionButtons+='<button class="btn-secondary" onclick="sellFromInventory(\''+item.id+'\')">'+L('💰 Продать','💰 Sell')+' ('+getItemSellPrice(item)+' '+L('золота','gold')+')</button>';
actionButtons+='<button class="btn-danger" onclick="discardFromInventory(\''+item.id+'\')">'+L('Выбросить','Discard')+'</button>';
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
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\',1)">'+L('💰 Продать 1','💰 Sell 1')+' ('+price+' '+L('золота','gold')+')</button>':'')+
(count>0?'<button class="btn-secondary" onclick="sellMaterial(\''+invSelected.id+'\','+count+')">'+L('💰 Продать всё','💰 Sell all')+' ('+price*count+' '+L('золота','gold')+')</button>':'')+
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
function socketTalismanFromInv(itemId){
const br=state.equipped.bracelet;
if(!br||!br.sockets){showToast(L('Нет браслета','No bracelet'),'error');return}
if(state.braceletSockets.includes(itemId)){showToast(L('Уже вставлен','Already inserted'));return}
const talisman=state.inventory.find(it=>it.id===itemId);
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
/* ============ QUEST / TAVERN / SHOP / MINE / BLACKSMITH ============ */
function getQuestLockReason(qid){
const q=QUESTS[qid];
if(!q)return '';
if(q.minLevel&&state.level<q.minLevel)return L('Достигните ','Reach level ')+q.minLevel+L(' уровня','');
if(q.after){
const prev=state.quests[q.after];
if(!prev||prev.status!=='completed'){
const pq=QUESTS[q.after];
return L('Сначала завершите: ','Complete first: ')+(pq?tr(pq.name):'');
}
}
return '';
}
function isQuestUnlocked(qid){
const q=QUESTS[qid];
if(!q)return false;
if(q.minLevel&&state.level<q.minLevel)return false;
if(q.after){
const prev=state.quests[q.after];
if(!prev||prev.status!=='completed')return false;
}
return true;
}
function acceptQuest(qid){
if(!state.quests[qid]||!QUESTS[qid])return;
if(!isQuestUnlocked(qid)){showToast(getQuestLockReason(qid)||L('Сначала завершите предыдущий квест','Complete the previous quest first'),'error');return}
state.quests[qid].status='active';
if(state.quests[qid].ready===undefined)state.quests[qid].ready=false;
saveState();renderTavern();showToast(L('Квест принят: ','Quest accepted: ')+tr(QUESTS[qid].name));
renderQuestTracker();
}
function checkQuestReady(qid){
const q=QUESTS[qid];
if(!q)return false;
const st=state.quests[qid];
if(!st||st.status!=='active')return false;
if(q.cost){
const ok=Object.keys(q.cost).every(m=>(state.materials[m]||0)>=q.cost[m]);
if(!ok)return false;
}
if(!q.goal)return st.ready===true;
if(q.goal.type==='level')return state.level>=(q.goal.level||1);
return st.ready===true;
}
function getQuestProgressText(qid){
const q=QUESTS[qid];
if(!q||!q.goal)return '';
if(q.goal.type==='kill'){
const t=findHuntEnemy(q.goal.enemyId);
return t?L('Цель: ','Target: ')+tr(t.name):'';
}
if(q.goal.type==='level')return L('Цель: уровень ','Target: level ')+(q.goal.level||1)+' ('+Math.min(state.level,q.goal.level||1)+'/'+(q.goal.level||1)+')';
if(q.goal.type==='kill_any'){
const z=getHuntZone(q.goal.zone);
if(q.goal.zone==='forest')return L('Цель: любой зверь в Тёмном лесу','Target: any beast in the Dark Forest');
return L('Цель: любой противник: ','Target: any enemy: ')+(z?L(z.nameRu,z.nameEn):'');
}
return '';
}
function completeQuest(qid){
const q=QUESTS[qid];
if(!q)return;
if(!checkQuestReady(qid)){showToast(L('Условия не выполнены','Conditions not met'));return}
if(q.cost)Object.keys(q.cost).forEach(m=>{state.materials[m]-=q.cost[m]});
state.quests[qid].status=q.repeatable?'none':'completed';
state.quests[qid].ready=false;
if(q.reward.credits)state.credits+=q.reward.credits;
if(q.reward.statPoints){state.freePoints+=q.reward.statPoints;tempFree+=q.reward.statPoints}
if(q.reward.skillPoints)state.skillPoints+=q.reward.skillPoints;
const xpRes=q.reward.xp?addXp(q.reward.xp):{leveledUp:false};
saveState();
renderAll();
showModal(L('Квест выполнен!','Quest completed!'),
'<div>'+L('Награда','Reward')+': <strong>'+(q.reward.credits||0)+' '+L('золота','gold')+'</strong>'+(q.reward.xp?'<br>+'+q.reward.xp+' XP':'')+(q.reward.statPoints?'<br>+'+q.reward.statPoints+' '+L('очков характеристик','stat points'):'')+(q.reward.skillPoints?'<br>+'+q.reward.skillPoints+' '+L('очков умений','skill points'):'')+'</div>'+(xpRes.leveledUp?'<div style="margin-top:6px;color:#68d391">'+L('Уровень повышен до ','Level increased to ')+state.level+'!</div>':''),
[{label:'OK',primary:true,onClick:()=>{}}]);
}
function healAtTavern(){
const d=calcDerivedStats(state.baseStats,state.equipped);
const missing=d.maxHp-state.currentHp;
if(missing<=0){showToast(L('Вы полностью здоровы','You are fully healed'));return}
state.currentHp=d.maxHp;
saveState();
renderAll();
showToast(L('Вылечено ','Healed ')+missing+' HP '+L('бесплатно','for free'),'success');
}
function buyShopItem(id){
const offer=SHOP_ITEMS.find(x=>x.id===id);
if(!offer)return;
if(state.credits<offer.price){showToast(L('Недостаточно золота','Not enough gold'),'error');return}
state.credits-=offer.price;
if(offer.type==='material')state.materials[offer.matId]=(state.materials[offer.matId]||0)+1;
else if(offer.type==='item')state.inventory.push(JSON.parse(JSON.stringify(offer.item)));
saveState();
renderAll();
showToast(L('Куплено: ','Purchased: ')+offerDisplayName(offer),'success');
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
function findCraftRecipe(recipeId){
for(const npcId of Object.keys(CRAFT_NPCS)){
const r=(CRAFT_NPCS[npcId].recipes||[]).find(x=>x.id===recipeId);
if(r)return r;
}
return null;
}
function getRecipeGold(recipe){return recipe?Math.max(0,Number(recipe.gold!=null?recipe.gold:recipe.goldCost)||0):0}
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

/* ============ RENDERERS ============ */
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
if(getQuestNodeBadge(loc.target))btn.innerHTML+='<span class="node-badge">!</span>';
if(loc.target==='tavern'&&state.mayorLetterSeen)btn.classList.add('tavern-glow');
nodesWrap.appendChild(btn);
});
}
const questZoneOpen={};
function getQuestZoneId(qid){
const q=QUESTS[qid];
if(!q)return 'forest';
if(q.zone&&isHuntZone(q.zone))return q.zone;
if(q.goal&&q.goal.zone&&isHuntZone(q.goal.zone))return q.goal.zone;
if(q.goal&&q.goal.enemyId){
for(const zid of Object.keys(HUNT_ZONES)){if((HUNT_ZONES[zid].enemies||[]).some(e=>e.id===q.goal.enemyId))return zid}
}
if(q.after&&q.after!==qid){
const pz=getQuestZoneId(q.after);
if(pz)return pz;
}
return 'forest';
}
function hasAvailableQuest(){
return Object.keys(QUESTS).some(qid=>{
if(!isQuestUnlocked(qid))return false;
const st=state.quests[qid];
return !st||st.status==='none';
});
}
function getQuestNodeBadge(target){
const qids=Object.keys(QUESTS).filter(qid=>{
if(!isQuestUnlocked(qid))return false;
const st=state.quests[qid];
if(st&&st.status!=='none')return false;
if(target==='tavern')return qid.indexOf('story')===0;
if(target==='hunt')return isHuntZone(getQuestZoneId(qid));
return getQuestZoneId(qid)===target;
});
return qids.length?L('Новый доступный квест','New quest available'):null;
}
function isChainHidden(qid){
const q=QUESTS[qid];
if(!q||!q.after)return false;
const prev=state.quests[q.after];
return !prev||prev.status!=='completed';
}
function setTavernNpcBadges(){
const b=document.getElementById('npc-quest-badge-aldric');
if(b)b.style.display=hasAvailableQuest()?'block':'none';
}
function showTavernIntroDialog(){
showModal(L('Сюжетный диалог','Story dialog'),
'<div>'+L('Магистр Алдрик: ','Magister Aldric: ')+L('Хочешь принять первое задание?','Do you want to accept the first quest?')+'</div>',
[{label:L('Принять задание','Accept quest'),primary:true,onClick:()=>{if(isQuestUnlocked('story1'))acceptQuest('story1');closeModal();}},
{label:L('Позже','Later'),onClick:()=>{}}]);
}
function getQuestTrackerActive(){
const ids=[];
Object.keys(QUESTS).forEach(qid=>{
const st=state.quests[qid];
if(st&&(st.status==='active'||st.ready===true))ids.push(qid);
});
return ids;
}
function renderQuestTracker(){
const btn=document.getElementById('quest-tracker-btn');
const panel=document.getElementById('quest-tracker-panel');
if(!btn||!panel)return;
const collapsed=state.questTracker?state.questTracker.collapsed!==false:true;
btn.title=tr(L('Квест-трекер','Quest tracker'));
const active=getQuestTrackerActive();
const hasWork=active.length>0;
btn.classList.toggle('pulse',hasWork);
btn.textContent='📜';
panel.style.display=collapsed?'none':'block';
if(!collapsed){
let html='<div>'+L('Активные квесты','Active quests')+'</div>';
if(active.length){
active.forEach(qid=>{const q=QUESTS[qid];html+='<div class="qt-row">'+tr(q.name)+': '+(state.quests[qid].ready?L('Готово!','Ready!'):L('В процессе','In progress'))+'</div>';});
}else{html+='<div>'+L('Нет активных квестов.','No active quests.')+'</div>';}
panel.innerHTML=html;
}
}
function toggleQuestTracker(){
if(!state.questTracker||typeof state.questTracker!=='object')state.questTracker={collapsed:true};
state.questTracker.collapsed=!state.questTracker.collapsed;
renderQuestTracker();
}
function renderTavern(){
const container=document.getElementById('tavern-quests');
if(!container)return;
container.innerHTML='';
Object.keys(HUNT_ZONES).forEach(zid=>{
const zone=HUNT_ZONES[zid];
const qids=Object.keys(QUESTS).filter(qid=>getQuestZoneId(qid)===zid&&!isChainHidden(qid));
if(!qids.length)return;
const hasActive=qids.some(qid=>{const st=state.quests[qid];return st&&(st.status==='active'||st.ready)});
const doneCount=qids.filter(qid=>{const st=state.quests[qid];return st&&st.status==='completed'}).length;
const opened=Object.prototype.hasOwnProperty.call(questZoneOpen,zid)?questZoneOpen[zid]:(zid==='forest'||hasActive);
const details=document.createElement('details');
details.className='quest-zone';
details.setAttribute('data-quest-zone',zid);
details.open=opened;
const summary=document.createElement('summary');
summary.className='quest-zone-summary';
summary.innerHTML='<span class="qzs-icon">'+zone.icon+'</span><span class="qzs-name">'+L(zone.nameRu,zone.nameEn)+'</span><span class="qzs-lvl">Lvl '+zone.minLevel+'–'+zone.maxLevel+'</span><span class="qzs-progress">'+doneCount+'/'+qids.length+'</span>';
details.appendChild(summary);
details.addEventListener('toggle',()=>{questZoneOpen[zid]=details.open});
qids.forEach(qid=>{
const q=QUESTS[qid];
const st=state.quests[qid]||{status:'none'};
const unlocked=isQuestUnlocked(qid);
const card=document.createElement('div');
card.className='quest-card'+(unlocked?'':' locked');
card.setAttribute('data-quest-id',qid);
let statusText='',btnHtml='';
if(!unlocked){
 statusText='<span style="color:var(--muted)">'+getQuestLockReason(qid)+'</span>';
}else if(st.status==='none'){statusText=L('Не принято.','Not accepted.')+' <span style="color:var(--muted);font-size:0.68rem">'+getQuestProgressText(qid)+'</span>';btnHtml='<button class="btn" onclick="acceptQuest(\''+qid+'\')">'+L('Принять','Accept')+'</button>'}
else if(st.status==='active'){
if(checkQuestReady(qid)){statusText='<strong style="color:#68d391">'+L('Готово!','Ready!')+'</strong>';btnHtml='<button class="btn" onclick="completeQuest(\''+qid+'\')">'+L('Сдать','Turn in')+'</button>'}
else{statusText='<strong>'+L('В процессе','In progress')+'</strong>. <span style="color:var(--muted);font-size:0.68rem">'+getQuestProgressText(qid)+'</span>'}
}else if(st.status==='completed'){statusText='<strong style="color:#68d391">'+L('Завершено.','Completed.')+'</strong>'}
const rewardText=[];
if(q.reward.credits)rewardText.push(q.reward.credits+' '+L('золота','gold'));
if(q.reward.xp)rewardText.push(q.reward.xp+' XP');
if(q.reward.statPoints)rewardText.push('+'+q.reward.statPoints+' '+L('стат','stats'));
if(q.reward.skillPoints)rewardText.push('+'+q.reward.skillPoints+' '+L('умений','skills'));
card.innerHTML='<div class="quest-title">'+tr(q.name)+(q.repeatable?' <span class="quest-repeat">'+L('Повторяемое','Repeatable')+'</span>':'')+'</div>'+
'<div class="quest-desc">'+tr(q.desc)+'</div>'+
'<div class="quest-status'+(st.status==='active'&&unlocked&&checkQuestReady(qid)?' ready':'')+'">'+statusText+' <span style="color:var(--accent)">'+L('Награда','Reward')+': '+rewardText.join(', ')+'</span></div>'+
(btnHtml?'<div class="quest-actions">'+btnHtml+'</div>':'');
details.appendChild(card);
});
container.appendChild(details);
});
setTavernNpcBadges();
}
function isJewelryShopItem(it){
 if(!it||typeof it!=='object')return false;
 return ['amulet','earring','earring1','earring2','ring','ring1','ring2','bracelet','talisman'].indexOf(it.slot)>=0;
}
function isShieldShopItem(it){
 if(!it||typeof it!=='object')return false;
 if(isShieldItem(it))return true;
 return it.slot==='weapon2'&&!it.weaponType&&!isOneHandedWeapon(it);
}
function getShopOfferVendor(offer){
 if(!offer)return null;
 if(offer.vendor&&SHOP_VENDORS[offer.vendor])return offer.vendor;
 const it=offer.type==='item'?offer.item:null;
 if(offer.type==='material'||!it)return 'wonder';
 if(it.slot==='consumable'||isJewelryShopItem(it))return 'wonder';
 if(isShieldShopItem(it))return 'armor';
 if(it.weaponType||it.slot==='weapon1'||it.slot==='weapon2'||isOneHandedWeapon(it))return 'weapon';
 return 'armor';
}
function getShopOfferTab(offer){
 if(!offer)return null;
 if(offer.tab)return offer.tab;
 const it=offer.type==='item'?offer.item:null;
 if(offer.type==='material'||!it)return 'consumables';
 if(it.slot==='consumable')return 'consumables';
 if(isJewelryShopItem(it))return 'jewelry';
 if(isShieldShopItem(it))return 'shield';
 if(it.weaponType||it.slot==='weapon1'||it.slot==='weapon2'||isOneHandedWeapon(it)){
  const t=getWeaponType(it);
  return t&&SHOP_VENDORS.weapon.tabs.some(tab=>tab.id===t)?t:'sword';
 }
 const slot=it.slot;
 if(slot==='helmet'||slot==='mask'||slot==='crown')return 'helmet';
 if(slot==='armor')return 'armor';
 if(slot==='pants')return 'pants';
 if(slot==='boots')return 'boots';
 if(slot==='gloves')return 'gloves';
 if(slot==='belt')return 'belt';
 if(slot==='cloak')return 'cloak';
 if(slot==='shoulders')return 'shoulders';
 if(slot==='weapon2'||slot==='shield')return 'shield';
 return 'armor';
}
function getShopOffers(vendorId,tabId){
 return SHOP_ITEMS.filter(o=>getShopOfferVendor(o)===vendorId&&getShopOfferTab(o)===tabId);
}
function getShopVendorDef(id){return SHOP_VENDORS[id]||SHOP_VENDORS.wonder}
function openShopVendor(vendorId){
 const v=SHOP_VENDORS[vendorId]?vendorId:'wonder';
 shopVendor=v;shopSelectedOffer=null;
 const def=SHOP_VENDORS[v];
 shopTab=def&&def.tabs&&def.tabs[0]?def.tabs[0].id:'';
 showScreen('shop');
 renderShop();
}
function leaveShop(){
 shopSelectedOffer=null;
 enterCityLocation('trade');
}
function switchShopTab(tabId){
 const def=getShopVendorDef(shopVendor);
 if(!def.tabs.some(t=>t.id===tabId))return;
 shopTab=tabId;shopSelectedOffer=null;
 renderShop();
}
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
  btn.onclick=function(){shopSelectedOffer=offer.id;renderShop()};
  btn.innerHTML=iconWithGradeHtml(offer.icon,getOfferGrade(offer),'ci-icon')+'<span class="ci-name">'+offerDisplayName(offer)+'</span><span class="ci-price">'+offer.price+' '+L('золота','gold')+'</span>';
  grid.appendChild(btn);
 });
 const detail=document.getElementById('shop-detail');
 if(!detail)return;
 const offer=SHOP_ITEMS.find(o=>o.id===shopSelectedOffer&&getShopOfferVendor(o)===def.id&&getShopOfferTab(o)===shopTab);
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
function getCraftNpcDef(npcId){return CRAFT_NPCS[npcId]||CRAFT_NPCS.crafter}
function openCraftNpc(npcId){
if(!CRAFT_NPCS[npcId])return;
craftNpc=npcId;craftRecipeSelected=null;
showScreen('workshop');
renderWorkshop();
}
function leaveWorkshop(){
craftRecipeSelected=null;
enterCityLocation('craft');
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
const recipes=Array.isArray(n.recipes)?n.recipes:[];
recipes.forEach(recipe=>{
const canCraft=canCraftRecipe(recipe);
const btn=document.createElement('button');
btn.className='compact-item'+(craftRecipeSelected===recipe.id?' selected':'');
btn.onclick=function(){craftRecipeSelected=recipe.id;renderWorkshop()};
btn.innerHTML='<span class="ci-icon">'+recipe.icon+'</span><span class="ci-name">'+tr(recipe.name)+'</span>'+(canCraft?'<span class="ci-badge">✓</span>':'');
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
sourceHtml='<span class="recipe-cost-item '+(have>=1?'have-enough':'not-enough')+'">'+(src?src.icon+' '+itemDisplayName(src):r.sourceItemId)+': '+have+'/1</span>';
}
const goldCost=getRecipeGold(r);
const goldHtml=goldCost?'<span class="recipe-cost-item '+((state.credits||0)>=goldCost?'have-enough':'not-enough')+'">💰 '+L('Золото','Gold')+': '+(state.credits||0)+'/'+goldCost+'</span>':'';
const resultItem=typeof r.result==='string'?NG_CATALOG[r.result]:r.result;
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head"><span class="item-detail-icon">'+r.icon+'</span><span class="item-detail-title">'+tr(r.name)+'</span></div>'+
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
function openHuntZone(zoneId){
if(!getHuntZone(zoneId))return;
huntZone=zoneId;
showScreen('forest');
renderAll();
}
function leaveHuntZone(){
if(combat&&!combat.finished)return;
enterCityLocation('hunt');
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
card.className='compact-card';
card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+z.icon+'</span><span class="compact-card-name">'+L(z.nameRu,z.nameEn)+'</span><span class="compact-card-lvl">Lvl '+z.minLevel+'–'+z.maxLevel+'</span></div>'+
'<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(z.descRu,z.descEn)+'</div>'+
'<button class="btn" data-hunt-zone="'+zid+'">'+L('Войти','Enter')+'</button>';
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
infoEl.innerHTML=L('Класс: ','Class: ')+'<strong>'+(cls.titleIcon||cls.icon)+' '+tr(cls.title)+'</strong>'+(cls.profession?' <span style="color:var(--muted)">('+tr(cls.role||'')+')</span>':'')+' • '+L('Очки умений: ','Skill points: ')+'<strong>'+state.skillPoints+'</strong>';
const titleEl=document.getElementById('passive-col-title');
if(titleEl)titleEl.textContent=L('Пассивные (выберите ','Passive (choose ')+getPassiveSlotCount()+')';
renderQueueSlots();
renderAutoPotionBox();
renderPassiveSlots();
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
showToast(L('Слот ','Slot ')+(slotIndex+1)+L(' очищен',' cleared'));
}
function setQueueSlot(slotIndex,skillId){
const cls=getClassDef();
if(!cls||!cls.active.some(s=>s.id===skillId)||(state.skills[skillId]||0)<1)return;
state.skillQueue[slotIndex]=skillId;
saveState();
syncCombatQueue();
renderSkillsTab();
closeModal();
showToast(L('Слот ','Slot ')+(slotIndex+1)+': '+tr(getActiveSkill(skillId).name));
}
function getPassiveSlotCount(){return typeof PASSIVE_SLOT_COUNT==='number'?PASSIVE_SLOT_COUNT:3}
function renderPassiveSlots(){
const el=document.getElementById('passive-slots');
if(!el)return;
const cls=getClassDef();
if(!cls)return;
el.innerHTML='';
for(let i=0;i<getPassiveSlotCount();i++){
 const id=Array.isArray(state.passiveSlots)?state.passiveSlots[i]:null;
 const sk=id?cls.passive.find(p=>p.id===id):null;
 const lv=sk?(state.skills[sk.id]||0):0;
 const slot=document.createElement('div');
 slot.className='passive-slot'+(sk&&lv>0?' filled':'');
 slot.id='passive-slot-'+i;
 slot.title=L('Слот пассивки ','Passive slot ')+(i+1);
 slot.onclick=function(){openPassivePicker(i)};
 if(sk&&lv>0){
  slot.innerHTML='<span class="ps-num">'+(i+1)+'</span><span class="ps-icon">'+sk.icon+'</span><span class="ps-name">'+tr(sk.name)+'</span>';
 }else{
  slot.innerHTML='<span class="ps-num">'+(i+1)+'</span><span class="ps-empty">+</span>';
 }
 el.appendChild(slot);
}
}
function openPassivePicker(slotIndex){
const cls=getClassDef();
if(!cls)return;
const unlocked=cls.passive.filter(sk=>(state.skills[sk.id]||0)>0);
let html='<div style="margin-bottom:6px;font-size:0.74rem;color:var(--muted)">'+L('Выберите пассивное умение для слота ','Choose a passive skill for slot ')+(slotIndex+1)+'. '+L('Работают только выбранные пассивки (слотов: ','Only selected passives take effect (slots: ')+getPassiveSlotCount()+').</div>';
if(unlocked.length===0){
 html+='<div class="login-hint">'+L('Нет открытых пассивных умений','No unlocked passive skills')+'</div>';
}else{
 html+='<div class="queue-picker-list">';
 unlocked.forEach(sk=>{
  const lv=state.skills[sk.id]||0;
  const cur=state.passiveSlots&&state.passiveSlots[slotIndex]===sk.id;
  const inOther=state.passiveSlots&&state.passiveSlots.indexOf(sk.id)>=0&&!cur;
  html+='<button class="queue-picker-item'+(inOther?' disabled':'')+'"'+(inOther?' disabled':'')+' onclick="setPassiveSlot('+slotIndex+',\''+sk.id+'\')">'+
  '<span class="qp-icon">'+sk.icon+'</span>'+
  '<div><div class="qp-name">'+tr(sk.name)+(cur?' ✓':'')+'</div>'+
  '<div class="qp-desc">'+L('Ур. ','Lv. ')+lv+' • '+getPassiveEffectText(sk,lv)+(inOther?' • '+L('уже в другом слоте','already in another slot'):'')+'</div></div>'+
  '</button>';
 });
 html+='</div>';
}
const actions=[];
if(state.passiveSlots&&state.passiveSlots[slotIndex]){
 actions.push({label:L('Очистить слот','Clear slot'),onClick:()=>{clearPassiveSlot(slotIndex)}});
}
actions.push({label:L('Закрыть','Close'),onClick:()=>{}});
showModal(L('Слот пассивки ','Passive slot ')+(slotIndex+1),html,actions);
}
function setPassiveSlot(slotIndex,skillId){
const cls=getClassDef();
if(!cls||slotIndex<0||slotIndex>=getPassiveSlotCount())return;
const sk=cls.passive.find(p=>p.id===skillId);
if(!sk)return;
if((state.skills[skillId]||0)<1){showToast(L('Сначала откройте умение','Unlock the skill first'),'error');return}
if(!Array.isArray(state.passiveSlots))state.passiveSlots=[];
while(state.passiveSlots.length<getPassiveSlotCount())state.passiveSlots.push(null);
state.passiveSlots=state.passiveSlots.slice(0,getPassiveSlotCount());
for(let i=0;i<state.passiveSlots.length;i++){
 if(i!==slotIndex&&state.passiveSlots[i]===skillId)state.passiveSlots[i]=null;
}
state.passiveSlots[slotIndex]=skillId;
const dualLost=enforceDualWieldRequirement();
closeModal();
const p=calcDerivedStats(state.baseStats,state.equipped);
if(state.currentHp>p.maxHp)state.currentHp=p.maxHp;
saveState();
renderAll();
showToast(L('Пассивка: ','Passive: ')+tr(sk.name)+(dualLost?L(' • второе оружие снято',' • off-hand weapon unequipped'):''));
}
function clearPassiveSlot(slotIndex){
if(!Array.isArray(state.passiveSlots))return;
state.passiveSlots[slotIndex]=null;
const dualLost=enforceDualWieldRequirement();
saveState();
closeModal();
renderAll();
showToast(L('Слот пассивки очищен','Passive slot cleared')+(dualLost?L(' • второе оружие снято',' • off-hand weapon unequipped'):''));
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
function setAutoPotionEnabled(on){
if(!state.autoPotion||typeof state.autoPotion!=='object')state.autoPotion={enabled:false,threshold:35};
state.autoPotion.enabled=!!on;
saveState();
renderAutoPotionBox();
}
function changeAutoPotionThreshold(delta){
if(!state.autoPotion||typeof state.autoPotion!=='object')state.autoPotion={enabled:false,threshold:35};
let th=Math.round((state.autoPotion.threshold||35)/5)*5+(delta||0);
th=Math.max(5,Math.min(95,th));
state.autoPotion.threshold=th;
saveState();
renderAutoPotionBox();
}
function renderSkillTiles(container,list,isPassive){
container.innerHTML='';
list.forEach(sk=>{
const lv=state.skills[sk.id]||0;
const tile=document.createElement('div');
const selected=isPassive&&Array.isArray(state.passiveSlots)&&state.passiveSlots.indexOf(sk.id)>=0;
tile.className='skill-tile'+(lv===0?' locked':'')+(selected?' selected':'');
tile.onclick=function(){openSkillDetail(sk.id)};
const lvlText=lv===0?'🔒':(lv>=10?L('МАКС','MAX'):lv+'/10');
const lvlClass=lv>=10?' max':'';
tile.innerHTML=
'<div class="skill-tile-icon">'+sk.icon+'</div>'+
'<div class="skill-tile-name">'+tr(sk.name)+'</div>'+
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
function getProfessionBonusText(bonuses){
if(!bonuses)return '';
const parts=[];
const add=(v,txt)=>{if(v)parts.push('+'+v+' '+txt)};
add(bonuses.pAtkFlat,L('Ф. атака','P. Attack'));
add(bonuses.mAtkFlat,L('М. атака','M. Attack'));
add(bonuses.pDefFlat,L('Ф. защита','P. Defense'));
add(bonuses.mDefFlat,L('М. защита','M. Defense'));
add(bonuses.hp,'HP');
if(bonuses.critRating)parts.push('+'+bonuses.critRating/10+'% '+L('Крит','Crit'));
return parts.join(', ');
}
function chooseProfession(profId){
const prof=PROFESSIONS[profId];
if(!prof)return false;
if(state.level<10){showToast(L('Профессия откроется на 10 уровне','Profession unlocks at level 10'),'error');return false}
if(prof.baseClass!==state.classId){showToast(L('Эта ветка недоступна для вашего класса','This branch is unavailable for your class'),'error');return false}
if(state.profession===profId)return true;
if(state.profession){showToast(L('Профессия уже выбрана','Profession already chosen'),'error');return false}
if(!applyProfession(profId)){showToast(L('Не удалось выбрать профессию','Could not choose profession'),'error');return false}
saveState();
renderAll();
showToast(L('Профессия выбрана: ','Profession chosen: ')+tr(prof.name),'success');
return true;
}
function renderProfessionBox(){
const el=document.getElementById('profession-box');
if(!el)return;
const cd=getClassDef();
if(state.level<10){
el.innerHTML='<div class="profession-locked">🔒 '+L('1-я профессия откроется на 10 уровне','1st profession unlocks at level 10')+'</div>';
return;
}
if(state.profession&&cd){
const prof=PROFESSIONS[state.profession];
let html='<div class="profession-chosen"><span class="prof-role-icon">'+prof.icon+'</span><div><div class="prof-chosen-title">'+tr(prof.name)+' <span class="prof-role">'+tr(prof.role)+'</span></div><div class="prof-desc">'+tr(prof.desc)+'</div>';
const bt=getProfessionBonusText(prof.bonuses);
if(bt)html+='<div class="prof-bonus">'+L('Бонусы','Bonuses')+': '+bt+'</div>';
html+='<div class="prof-unlocks">'+L('Умения ветки','Branch skills')+': '+([].concat(prof.active||[],prof.passive||[]).map(s=>s.icon+' '+tr(s.name)).join(', '))+'</div></div></div>';
el.innerHTML=html;
return;
}
el.innerHTML='<div class="profession-prompt">✨ '+L('1-я профессия: выберите ветку (выбор необратим)','1st profession: choose a branch (irreversible)')+'</div>'+
'<div class="profession-choices">'+Object.keys(PROFESSIONS).filter(pid=>PROFESSIONS[pid].baseClass===state.classId).map(pid=>{
const prof=PROFESSIONS[pid];
return '<button class="profession-choice" onclick="chooseProfession(\''+pid+'\')" title="'+tr(prof.desc)+'">'+
'<span class="prof-choice-icon">'+prof.icon+'</span>'+
'<span class="prof-choice-name">'+tr(prof.name)+'</span>'+
'<span class="prof-choice-role">'+tr(prof.role)+'</span>'+
'<span class="prof-choice-desc">'+tr(prof.desc)+'</span>'+
'<span class="prof-choice-bonus">'+getProfessionBonusText(prof.bonuses)+'</span>'+
'</button>';
}).join('')+'</div>';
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
renderProfessionBox();
renderSkillsTab();
renderInventoryTab();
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
function goToLogin(){
showScreen('login');
setTimeout(()=>{const inp=document.getElementById('login-user');if(inp&&currentScreen==='login')try{inp.focus()}catch(e){}},60);
}
function enterGameAfterLogin(){
if(!state.created){
creationClass=null;
creationRace='human';
creationGender='male';
creationNick=(loginUser&&loginUser!==L('Странник','Wanderer'))?loginUser:(state.nick||'');
if(!creationNick||creationNick==='Странник')creationNick='';
creationTempStats=getDefaultBaseStats();
creationTempFree=10;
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
loginUser=user||L('Странник','Wanderer');
state.nick=loginUser;
saveState();
renderHeader();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent=L('Вход выполнен: ','Signed in: ')+loginUser;
if(passEl)passEl.value='';
showToast(L('Добро пожаловать, ','Welcome, ')+loginUser+'!','success');
enterGameAfterLogin();
}
function confirmResetProgress(){
showModal(L('Сбросить прогресс?','Reset progress?'),
'<div>'+L('Весь прогресс персонажа будет удалён без возможности восстановления.','All character progress will be deleted permanently.')+L('<br>Вы вернётесь на экран входа.','<br>You will return to the sign-in screen.')+'</div>',
[
{label:L('Да, сбросить','Yes, reset'),danger:true,onClick:()=>resetProgress()},
{label:L('Отмена','Cancel'),onClick:()=>{}}
]);
}
function resetProgress(){
clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;
if(forestTimer){clearInterval(forestTimer);forestTimer=null}
try{localStorage.removeItem(SAVE_KEY)}catch(e){}
state=getDefaultState();
validateState();
tempStats={...state.baseStats};
tempFree=state.freePoints;
invSelected=null;shopSelectedOffer=null;shopVendor='wonder';shopTab='consumables';craftNpc='crafter';craftRecipeSelected=null;invSubTab='gear';charTab='inventory';
characterReturnScreen='city';miningCooldownUntil=0;huntZone='forest';
creationClass=null;creationRace='human';creationGender='male';creationNick='';creationTempStats=getDefaultBaseStats();creationTempFree=10;loginUser='';
closeModal();
const hint=document.querySelector('.login-hint');
if(hint)hint.textContent=L('Тестовый режим: подойдёт любой логин и пароль','Test mode: any login and password will work');
const lu=document.getElementById('login-user');if(lu)lu.value='';
const lp=document.getElementById('login-pass');if(lp)lp.value='';
goToLogin();
showToast(L('Прогресс сброшен. Можно войти заново.','Progress reset. You can sign in again.'));
}
function startAuthFlow(){goToLogin()}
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
refreshLangUI();
if(typeof updateMuteIcon==='function')updateMuteIcon();
startAuthFlow();
initLang();
/* PWA: установка приложения и регистрация service worker (оболочка кэшируется для установки и офлайн-тестов) */
var deferredInstallPrompt=null;
function isPwaStandalone(){
 try{return (typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(display-mode: standalone)').matches)||(typeof navigator!=='undefined'&&navigator.standalone===true)}catch(e){return false}
}
function updateInstallButtons(){
 const standalone=isPwaStandalone();
 document.querySelectorAll('.btn-install').forEach(b=>{b.style.display=standalone?'none':''});
}
function installPwa(){
 if(isPwaStandalone()){showToast(L('Приложение уже установлено','The app is already installed'));return}
 if(deferredInstallPrompt){
  const promptEvent=deferredInstallPrompt;deferredInstallPrompt=null;
  try{promptEvent.prompt()}catch(e){}
  if(promptEvent.userChoice&&typeof promptEvent.userChoice.then==='function')promptEvent.userChoice.then(()=>updateInstallButtons()).catch(()=>{});
  updateInstallButtons();
  return;
 }
 const ios=/iPad|iPhone|iPod/.test((navigator&&navigator.userAgent)||'');
 const html=ios
  ?'<div style="line-height:1.6">'+L('Чтобы установить игру на iPhone/iPad:<br><br>1. Нажмите кнопку «Поделиться» <b>⎋</b> в Safari.<br>2. Выберите «На экран „Домой“».<br>3. Нажмите «Добавить».','To install the game on iPhone/iPad:<br><br>1. Tap the Share button <b>⎋</b> in Safari.<br>2. Choose “Add to Home Screen”.<br>3. Tap “Add”.')+'</div>'
  :'<div style="line-height:1.6">'+L('Чтобы установить игру, откройте её в браузере:<br><br><b>Chrome / Edge (Android, ПК):</b> меню <b>⋮</b> → «Установить приложение» или «Добавить на главный экран».<br><br><b>Safari (iPhone/iPad):</b> «Поделиться» <b>⎋</b> → «На экран „Домой“».<br><br>Если игра открыта внутри Telegram или другого приложения, сначала нажмите «Открыть в браузере».','To install the game, open it in a browser:<br><br><b>Chrome / Edge (Android, desktop):</b> menu <b>⋮</b> → “Install app” or “Add to Home screen”.<br><br><b>Safari (iPhone/iPad):</b> Share <b>⎋</b> → “Add to Home Screen”.<br><br>If the game is open inside Telegram or another app, first tap “Open in browser”.')+'</div>';
 showModal(L('Установка приложения','Install app'),html,[{label:L('Понятно','Got it'),primary:true,onClick:()=>{}}]);
}
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;updateInstallButtons()});
 window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;updateInstallButtons();showToast(L('Приложение установлено','App installed'),'success')});
 try{if(typeof window.matchMedia==='function'){const mq=window.matchMedia('(display-mode: standalone)');if(mq&&typeof mq.addEventListener==='function')mq.addEventListener('change',updateInstallButtons)}}catch(e){}
}
updateInstallButtons();
