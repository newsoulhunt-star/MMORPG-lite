/* ============ SCREENS / NAV ============ */
var loginUser='';
function hudPlayerKey(e){
if(e.key==='Enter'||e.key===' '){e.preventDefault();openCharacter()}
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
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking()}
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
if(combat&&combat.finished){clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;clearOfflineFarmTracking()}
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
['inventory','stats','skills','enchant'].forEach(t=>{
const pane=document.getElementById('char-pane-'+t);
if(pane)pane.classList.toggle('active',t===tab);
const btn=document.getElementById('char-tab-btn-'+t);
if(btn)btn.classList.toggle('active',t===tab);
});
if(tab==='enchant'&&typeof renderEnchantTab==='function')renderEnchantTab();
}
function toggleVendorInfo(id){
const el=document.getElementById('vendor-info-'+id);
if(!el)return;
el.style.display=(el.style.display==='none'||!el.style.display)?'block':'none';
}
/* ============ CREATION ============ */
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
state.profession2=null;
state.bossCooldown={};
state.skillCooldowns={};
state.skills=getDefaultSkills();
state.baseStats={...creationTempStats};
state.freePoints=creationTempFree;
state.created=true;
state.level=1;
state.xp=0;
state.gauge=0;
state.quests=getDefaultQuests();
state.talents=TALENT_SLOT_LEVELS.map(()=>null);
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
const letterHtml='<div class="mayor-letter-body">'+
'<div class="mayor-letter-flourish" aria-hidden="true">✦ ❖ ✦</div>'+
'<p class="mayor-letter-salutation">'+L('Страннику, ступившему под сень Старого Города!','To the wanderer who has stepped beneath the shade of the Old City!')+'</p>'+
'<p class="mayor-letter-drop">'+L('Пусть факелы ратуши озарят твой путь: туман уже лижет древние стены, а город ждёт героя, способного развеять тьму.','May the town hall torches light your path: mist already licks the ancient walls, and the city awaits a hero who can dispel the dark.')+'</p>'+
'<p>'+L('Не вступай во тьму с пустыми руками. Загляни в таверну «Пьяный Вепрь» — там Магистр Алдрик укажет тебе первую охоту, достойную твоего клинка.','Do not walk into the dark empty-handed. Visit the Drunken Boar Tavern — Magister Aldric there will point you to the first hunt worthy of your blade.')+'</p>'+
'<p class="mayor-letter-tip">'+L('Совет мэра: первое задание принесёт золото и опыт.','The Mayor’s advice: your first quest will bring gold and experience.')+'</p>'+
'<div class="mayor-letter-sign"><span>'+L('Мэр Старого Города','Mayor of the Old City')+'</span><span class="mayor-letter-seal" aria-hidden="true">⚜</span></div>'+
'</div>';
showModal(L('Письмо мэра','Mayor letter'),letterHtml,
[{label:L('К таверне','Go to the tavern'),primary:true,onClick:()=>{showScreen('tavern');renderAll();}},
{label:L('Закрыть','Close'),onClick:()=>{}}],{className:'mayor-scroll-window'});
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
if(sk.mark){s+=', '+L('Метка','Mark')+': +'+Math.round((sk.mark.pct||0)*100)+'%'}
if(sk.executeUnderPct)s+=', '+L('Добивание','Execute')+': +'+Math.round(((sk.executeMult||1.5)-1)*100)+'% '+L('ниже','below')+' '+Math.round(sk.executeUnderPct*100)+'% HP';
if(sk.alwaysCritVsBleeding)s+=', '+L('крит по кровоточащим','crit vs bleeding');
if(sk.alwaysCritVsMarked)s+=', '+L('крит по меченым','crit vs marked');
if(sk.bleedBonusPct)s+=', '+L('по кровоточащим +','vs bleeding +')+Math.round(sk.bleedBonusPct*100)+'%';
if(sk.triggerBleedTick)s+=', '+L('тик кровотечений +','bleed tick +')+Math.round((sk.extendBleedMs||0)/1000)+L(' с',' s');
if(sk.consumeMark)s+=', '+L('по метке +','vs marked +')+Math.round((sk.consumeMarkDmgPct||0)*100)+'%, '+L('снимает метку','consumes mark')+(sk.consumeMarkCdRedSec?', '+L('КД −','CD −')+sk.consumeMarkCdRedSec+L(' с',' s'):'');
if(sk.bleedRefundSkillId)s+=', '+L('по кровоточащим КД −','vs bleeding CD −')+(sk.bleedRefundSec||0)+L(' с',' s');
if(sk.alwaysCrit)s+=', '+L('всегда крит','always crit');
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
if(sk.pAtkFlat)add(num(sk.pAtkFlat),' '+L('Ф. атака','P. Attack'));
if(sk.mAtkFlat)add(num(sk.mAtkFlat),' '+L('М. атака','M. Attack'));
if(sk.pDefFlat)add(num(sk.pDefFlat),' '+L('Ф. защита','P. Defense'));
if(sk.mDefFlat)add(num(sk.mDefFlat),' '+L('М. защита','M. Defense'));
if(sk.hp)add(num(sk.hp),' HP');
if(sk.critRating)add(num(sk.critRating/10),'% '+L('Крит','Crit'));
if(sk.critResist)add(num(sk.critResist),' '+L('сопрот. криту','crit resist'));
if(sk.dmgTakenReduction)add(num(sk.dmgTakenReduction*100),'% '+L('снижение урона','damage reduction'));
if(sk.lifesteal)add(num(sk.lifesteal*100),'% '+L('Вампиризм','Lifesteal'));
if(sk.pPen)add(num(sk.pPen),' '+L('Ф. пробивание','P. Penetration'));
if(sk.mPen)add(num(sk.mPen),' '+L('М. пробивание','M. Penetration'));
if(sk.physSkillPower)add(num(sk.physSkillPower*100),'% '+L('мощность физ. умений','phys. skill power'));
if(sk.magSkillPower)add(num(sk.magSkillPower*100),'% '+L('мощность маг. умений','magic skill power'));
if(sk.healingEff)add(num(sk.healingEff*100),'% '+L('эффект лечения','healing effect'));
if(sk.buffDuration)add(num(sk.buffDuration*100),'% '+L('длит. баффов','buff duration'));
if(sk.buffDurationFlat)add(num(sk.buffDurationFlat),L('с','s')+' '+L('длит. баффов','buff duration'));
if(sk.buffEffect)add(num(sk.buffEffect*100),'% '+L('эффект баффов','buff effect'));
if(sk.debuffResist)add(num(sk.debuffResist*100),'% '+L('сопрот. дебаффам','debuff resist'));
if(sk.dropChance)add(num(sk.dropChance*100),'% '+L('шанс дропа','drop chance'));
if(sk.enchantChance)add(num(sk.enchantChance*100),'% '+L('шанс заточки','enchant chance'));
if(sk.doubleAttackChance)add(num(sk.doubleAttackChance*100),'% '+L('дабл-атака','double attack'));
if(sk.doubleCastChance)add(num(sk.doubleCastChance*100),'% '+L('двойной каст','double cast'));
if(sk.dotPower)add(num(sk.dotPower*100),'% '+L('урон периодических эффектов','DoT damage'));
if(sk.critPowerPct)add(num(sk.critPowerPct*100),'% '+L('крит. урон','crit damage'));
if(sk.firstStrikeDmgPct)add(num(sk.firstStrikeDmgPct*100),'% '+L('первый удар','first strike'));
if(sk.gaugeGain)add(num(sk.gaugeGain*100),'% '+L('заряд шкалы','gauge charge'));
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
if(sk.critPowerPctPerLvl)add(num(sk.critPowerPctPerLvl*lv*100),'% '+L('крит. урон','crit damage'));
if(sk.gaugeGainPerLvl)add(num(sk.gaugeGainPerLvl*lv*100),'% '+L('заряд шкалы','gauge charge'));
if(sk.pAtkPctPerLvl)add(num(sk.pAtkPctPerLvl*lv*100),'% '+L('Ф. атака','P. Attack'));
if(sk.hpPctPerLvl)add(num(sk.hpPctPerLvl*lv*100),'% HP');
if(sk.pveDmgPctPerLvl)add(num(sk.pveDmgPctPerLvl*lv*100),'% '+L('весь урон','all damage'));
if(sk.bleedPowerPerLvl)add(num(sk.bleedPowerPerLvl*lv*100),'% '+L('сила кровотечений','bleed power'));
if(sk.bleedDurationPerLvl)add(num(sk.bleedDurationPerLvl*lv*100),'% '+L('длит. кровотечений','bleed duration'));
if(sk.lowHpDmgUnder50PerLvl)add(num(sk.lowHpDmgUnder50PerLvl*lv*100),'% '+L('урон по целям <50% HP','damage vs targets <50% HP'));
if(sk.lowHpDmgUnder25PerLvl)add(num(sk.lowHpDmgUnder25PerLvl*lv*100),'% '+L('урон по целям <25% HP','damage vs targets <25% HP'));
if(sk.dualWieldAtkSpdPct||sk.dualWieldAtkSpdPctPerLvl)add(num(((sk.dualWieldAtkSpdPct||0)+(sk.dualWieldAtkSpdPctPerLvl||0)*lv)*100),'% '+L('скорость атаки','attack speed'));
if(sk.dualWieldCritPowerPct||sk.dualWieldCritPowerPctPerLvl)add(num(((sk.dualWieldCritPowerPct||0)+(sk.dualWieldCritPowerPctPerLvl||0)*lv)*100),'% '+L('сила крита','crit power'));
if(sk.dualWieldPAtkPct||sk.dualWieldPAtkPctPerLvl)add(num(((sk.dualWieldPAtkPct||0)+(sk.dualWieldPAtkPctPerLvl||0)*lv)*100),'% '+L('Ф. атака','P. Attack'));
if(sk.dualWieldDoubleAttack||sk.dualWieldDoubleAttackPerLvl)add(num(((sk.dualWieldDoubleAttack||0)+(sk.dualWieldDoubleAttackPerLvl||0)*lv)*100),'% '+L('дабл-атака','double attack'));
if(sk.dualWield)parts.push(L('двойное владение','dual wield'));
if(parts.length)return parts.join(', ');
return tr(sk.desc);
}
function unlockOrUpgradeSkill(skillId){
const cls=getClassDef();
if(!cls||(!cls.active.some(s=>s.id===skillId)&&!cls.passive.some(s=>s.id===skillId)))return false;
const lv=state.skills[skillId]||0;
if(lv>=10){showToast(L('Максимальный уровень','Maximum level'));return false}
const cost=getSkillGoldCost(skillId,lv+1);
if((state.credits||0)<cost){
 showToast(L('Недостаточно золота: нужно ','Not enough gold: need ')+cost+L(' золота',' gold'),'error');
 return false;
}
state.credits-=cost;
state.skills[skillId]=lv+1;
saveState();
renderAll();
return true;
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
function questGoalKillMatches(goal,enemyId,zoneId){
if(!goal)return false;
if(goal.type==='kill')return enemyId===goal.enemyId;
if(goal.type==='kill_any')return (zoneId||'forest')===(goal.zone||'forest');
return false;
}
function questGoalCount(goal){
 const n=Math.floor(Number(goal&&goal.count)||1);
 return n>1?n:1;
}
function questGoalProgress(st,index){
 if(index===undefined)return Math.max(0,Math.floor(Number(st&&st.killCount)||0));
 const arr=st&&Array.isArray(st.goalCounts)?st.goalCounts:[];
 return Math.max(0,Math.floor(Number(arr[index])||0));
}
function questGoalKillProgressText(goal,st,index){
 const need=questGoalCount(goal);
 if(need<=1)return '';
 let cur=questGoalProgress(st,index);
 if(index===undefined&&st&&st.ready===true&&cur<need)cur=need;
 if(index!==undefined&&st&&st.goalDone&&st.goalDone[index]===true&&cur<need)cur=need;
 return ' ('+Math.min(cur,need)+'/'+need+')';
}
function questGoalDone(qid,q,st){
if(!q||!q.goal)return !!(st&&st.ready===true);
const goal=q.goal;
if(goal.type==='all'){
 const goals=goal.goals||[];
 return goals.every((g,i)=>{
  if(g.type==='level')return state.level>=(g.level||1);
  if(g.type==='kill'||g.type==='kill_any')return !!(st&&st.goalDone&&st.goalDone[i]===true);
  return true;
 });
}
if(goal.type==='level')return state.level>=(goal.level||1);
if(goal.type==='kill'||goal.type==='kill_any'){
 if(st&&st.ready===true)return true;
 return questGoalProgress(st)>=questGoalCount(goal);
}
return !!(st&&st.ready===true);
}
function markQuestGoalKill(qid,enemyId,zoneId,count){
const q=QUESTS[qid],st=state.quests[qid];
if(!q||!st||!q.goal)return {changed:false,ready:false};
if(st.status==='completed')return {changed:false,ready:false};
const step=Math.max(1,Math.floor(Number(count)||1));
const goal=q.goal;
if(goal.type==='all'){
 if(st.status!=='active'&&st.status!=='none')return {changed:false,ready:false};
 const goals=goal.goals||[];
 if(!Array.isArray(st.goalDone))st.goalDone=goals.map(()=>false);
 let changed=false;
 goals.forEach((g,i)=>{
  if(!questGoalKillMatches(g,enemyId,zoneId)||st.goalDone[i])return;
  const need=questGoalCount(g);
  if(need<=1){st.goalDone[i]=true;changed=true;return}
  if(!Array.isArray(st.goalCounts))st.goalCounts=goals.map(()=>0);
  const cur=Math.max(0,Math.floor(Number(st.goalCounts[i])||0));
  const next=Math.min(need,cur+step);
  if(next!==cur){st.goalCounts[i]=next;changed=true}
  if(next>=need)st.goalDone[i]=true;
 });
 if(st.status==='active')st.ready=questGoalDone(qid,q,st);
 return {changed,ready:st.status==='active'&&st.ready===true};
}
if(st.status!=='active'||st.ready)return {changed:false,ready:false};
if(!questGoalKillMatches(goal,enemyId,zoneId))return {changed:false,ready:false};
const need=questGoalCount(goal);
const cur=Math.max(0,Math.floor(Number(st.killCount)||0));
const next=Math.min(need,cur+step);
if(next!==cur)st.killCount=next;
const done=next>=need;
if(done)st.ready=true;
return {changed:next!==cur||done,ready:done};
}
function refreshQuestGoalStates(){
if(typeof state==='undefined'||!state||!state.quests)return;
Object.keys(QUESTS).forEach(qid=>{
 const q=QUESTS[qid],st=state.quests[qid];
 if(!q||!st||st.status!=='active')return;
 st.ready=questGoalDone(qid,q,st);
});
}
function acceptQuest(qid){
if(!state.quests[qid]||!QUESTS[qid])return;
if(!isQuestUnlocked(qid)){showToast(getQuestLockReason(qid)||L('Сначала завершите предыдущий квест','Complete the previous quest first'),'error');return}
state.quests[qid].status='active';
if(QUESTS[qid].goal&&QUESTS[qid].goal.type==='all'){
 const n=(QUESTS[qid].goal.goals||[]).length;
 state.quests[qid].goalDone=Array(n).fill(false);
 state.quests[qid].goalCounts=Array(n).fill(0);
}else{
 state.quests[qid].killCount=0;
}
state.quests[qid].ready=questGoalDone(qid,QUESTS[qid],state.quests[qid]);
saveState();renderTavern();if(currentScreen==='forest'&&typeof renderForestLobby==='function')renderForestLobby();showToast(L('Квест принят: ','Quest accepted: ')+tr(QUESTS[qid].name));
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
return questGoalDone(qid,q,st);
}
function getGoalLabel(goal){
if(!goal)return '';
if(goal.type==='kill'){
const t=findHuntEnemy(goal.enemyId);
return t?tr(t.name):String(goal.enemyId||'');
}
if(goal.type==='level')return L('уровень ','level ')+(goal.level||1)+' ('+Math.min(state.level,goal.level||1)+'/'+(goal.level||1)+')';
if(goal.type==='kill_any'){
const z=getHuntZone(goal.zone);
if(goal.zone==='forest')return L('любой зверь в Тёмном лесу','any beast in the Dark Forest');
return L('любой противник: ','any enemy: ')+(z?L(z.nameRu,z.nameEn):'');
}
return '';
}
function getQuestProgressText(qid){
const q=QUESTS[qid];
if(!q||!q.goal)return '';
const st=state.quests[qid]||{};
if(q.goal.type==='all'){
return L('Цель: ','Target: ')+(q.goal.goals||[]).map((g,i)=>{
 const ok=g.type==='level'?state.level>=(g.level||1):!!(st.goalDone&&st.goalDone[i]);
 const suffix=(g.type==='kill'||g.type==='kill_any')?questGoalKillProgressText(g,st,i):'';
 return (ok?'✓ ':'• ')+getGoalLabel(g)+suffix;
}).join(' + ');
}
return L('Цель: ','Target: ')+getGoalLabel(q.goal)+questGoalKillProgressText(q.goal,st);
}
function rollQuestScrollRewards(q){
 const out=[];
 const list=q&&q.reward&&Array.isArray(q.reward.scrolls)?q.reward.scrolls:[];
 list.forEach(entry=>{
  if(!entry||typeof isStackDefId!=='function'||!isStackDefId(entry.id))return;
  const min=Math.max(1,Math.floor(Number(entry.min)||1));
  const max=Math.max(min,Math.floor(Number(entry.max)||min));
  out.push({id:entry.id,count:randInt(min,max)});
 });
 return out;
}
function questScrollRewardHtml(rewards){
 return (rewards||[]).map(r=>{
  const d=typeof getStackDef==='function'?getStackDef(r.id):null;
  return (d?(d.icon||'')+' '+L(d.name,d.nameEn):String(r.id))+' ×'+(r.count||0);
 }).join(', ');
}
function completeQuest(qid){
const q=QUESTS[qid];
if(!q)return;
if(!checkQuestReady(qid)){showToast(L('Условия не выполнены','Conditions not met'));return}
if(q.cost)Object.keys(q.cost).forEach(m=>{state.materials[m]-=q.cost[m]});
state.quests[qid].status=q.repeatable?'none':'completed';
state.quests[qid].ready=false;
if(q.repeatable){
 if(Array.isArray(state.quests[qid].goalDone))state.quests[qid].goalDone=state.quests[qid].goalDone.map(()=>false);
 if(Array.isArray(state.quests[qid].goalCounts))state.quests[qid].goalCounts=state.quests[qid].goalCounts.map(()=>0);
 state.quests[qid].killCount=0;
}
const totalGold=(q.reward.credits||0)+(q.reward.bonusGold||0);
if(totalGold)state.credits+=totalGold;
if(q.reward.statPoints){state.freePoints+=q.reward.statPoints;tempFree+=q.reward.statPoints}
const scrollRewards=rollQuestScrollRewards(q);
scrollRewards.forEach(r=>addStackToInventory(r.id,r.count));
const scrollLine=scrollRewards.length?'<br>'+L('Свитки заточки: ','Enchant scrolls: ')+questScrollRewardHtml(scrollRewards):'';
const xpRes=q.reward.xp?addXp(q.reward.xp):{leveledUp:false};
refreshQuestGoalStates();
saveState();
renderAll();
const rewardHtml='<div style="margin-bottom:6px;text-align:center">'+L('Награда','Reward')+': <strong>'+totalGold+' '+L('золота','gold')+'</strong>'+(q.reward.xp?' • +'+q.reward.xp+' XP':'')+(q.reward.statPoints?' • +'+q.reward.statPoints+' '+L('очков характеристик','stat points'):'')+(scrollRewards.length?' • '+L('свитки заточки','enchant scrolls'):'')+(xpRes.leveledUp?' • '+L('Уровень ','Level ')+state.level:'')+'</div>'+scrollLine;
if(q.unlockProfession&&typeof showProfessionChoiceModal==='function'){
 showProfessionChoiceModal({rewardHtml:rewardHtml});
 return;
}
if(q.unlockProfession2&&typeof showSecondProfessionChoiceModal==='function'){
 showSecondProfessionChoiceModal({rewardHtml:rewardHtml});
 return;
}
showModal(L('Квест выполнен!','Quest completed!'),
'<div>'+L('Награда','Reward')+': <strong>'+totalGold+' '+L('золота','gold')+'</strong>'+(q.reward.xp?'<br>+'+q.reward.xp+' XP':'')+(q.reward.statPoints?'<br>+'+q.reward.statPoints+' '+L('очков характеристик','stat points'):'')+scrollLine+'</div>'+(xpRes.leveledUp?'<div style="margin-top:6px;color:#68d391">'+L('Уровень повышен до ','Level increased to ')+state.level+'!</div>':''),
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
function findShopOfferById(id){
 return SHOP_ITEMS.find(x=>x.id===id)||((typeof ENCHANT_SHOP_OFFERS!=='undefined')?ENCHANT_SHOP_OFFERS.find(x=>x.id===id):null);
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
   if(sl==='bracelet')state.braceletSockets=[];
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
function findCraftRecipe(recipeId){
for(const npcId of Object.keys(CRAFT_NPCS)){
const r=(CRAFT_NPCS[npcId].recipes||[]).find(x=>x.id===recipeId);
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
  slot:(res&&res.slot)||recipe.slot,
  armorType:(res&&res.armorType)||recipe.armorType,
  weaponType:(res&&res.weaponType)||recipe.weaponType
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
function sortShopOffersByTypeAndGrade(offers){
 return (Array.isArray(offers)?offers:[]).map((offer,idx)=>({offer,idx,item:getTradeSortItem(offer)}))
  .sort((a,b)=>compareTradeItems(a.item,b.item)||a.idx-b.idx)
  .map(x=>x.offer);
}
function getShopOffers(vendorId,tabId){
 const all=SHOP_ITEMS.concat(typeof ENCHANT_SHOP_OFFERS!=='undefined'?ENCHANT_SHOP_OFFERS:[]);
 return sortShopOffersByTypeAndGrade(all.filter(o=>getShopOfferVendor(o)===vendorId&&getShopOfferTab(o)===tabId));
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
function chooseTalent(slotIndex,talentId){
if(typeof combat!=='undefined'&&combat&&!combat.finished){showToast(L('Таланты нельзя менять в бою','Talents cannot be changed in combat'),'error');return false}
if(!isTalentsUnlocked()){showToast(L('Таланты откроются на 25 уровне (после 2-й профессии)','Talents unlock at level 25 (after 2nd profession)'),'error');return false}
if(state.level<getTalentSlotUnlockLevel(slotIndex)){showToast(L('Слот таланта ещё закрыт','Talent slot is still locked'),'error');return false}
if(!setTalentSlot(slotIndex,talentId||null)){showToast(L('Талант недоступен','Talent unavailable'),'error');return false}
const p=calcDerivedStats(state.baseStats,state.equipped);
if(state.currentHp>p.maxHp)state.currentHp=p.maxHp;
saveState();
renderAll();
const t=talentId?getTalentDef(talentId):null;
showToast(t?L('Талант выбран: ','Talent selected: ')+tr(t.name):L('Слот таланта очищен','Talent slot cleared'),'success');
return true;
}
function clearTalentSlot(slotIndex){return chooseTalent(slotIndex,null)}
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
function goToLogin(){
showScreen('login');
setTimeout(()=>{const inp=document.getElementById('login-user');if(inp&&currentScreen==='login')try{inp.focus()}catch(e){}},60);
}
function settleOfflineFarmIfDue(opts){
opts=opts||{};
if(!state||!state.created)return null;
const of=state.offlineFarm;
if(!of||of.active!==true||!of.zoneId||!of.templateId)return null;
const now=Date.now();
const last=of.lastSeenAt||now;
const rawElapsed=Math.max(0,now-last);
const wasHunting=isOfflineFarmHuntingActive();
if(rawElapsed<OFFLINE_FARM_MIN_MS){
 if(opts.fromLogin||!wasHunting){clearOfflineFarmTracking();saveState()}
 else{touchOfflineFarmTracking();saveState()}
 return null;
}
const zoneId=of.zoneId,templateId=of.templateId;
const wasCombatScreen=currentScreen==='combat';
const report=simulateOfflineFarm(zoneId,templateId,rawElapsed);
if(!report){clearOfflineFarmTracking();saveState();return null}
clearOfflineFarmTracking();
if(wasCombatScreen||combat||farmSession){
 clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;
 if(typeof renderBossMechanicUI==='function')renderBossMechanicUI();
 if(typeof showScreen==='function'){
  if(report.stoppedReason==='death')showScreen('city');
  else{huntZone=zoneId;showScreen('forest')}
 }
}
saveState();
return report;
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
const offlineReport=settleOfflineFarmIfDue({fromLogin:true});
switchCharTab(charTab);
showScreen('city');
renderAll();
if(offlineReport&&typeof showOfflineFarmReportModal==='function')showOfflineFarmReportModal(offlineReport);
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
invSelected=null;enchantSelected=null;shopSelectedOffer=null;shopVendor='wonder';shopTab='consumables';craftNpc='crafter';craftRecipeSelected=null;invSubTab='gear';charTab='inventory';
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
let offlineFarmLastHeartbeatAt=0;
function tickCooldownsOutsideCombat(){
if(typeof isOfflineFarmHuntingActive==='function'&&isOfflineFarmHuntingActive()&&(typeof document==='undefined'||document.visibilityState!=='hidden')){
 const now=Date.now();
 if(now-offlineFarmLastHeartbeatAt>=OFFLINE_FARM_HEARTBEAT_MS){
  offlineFarmLastHeartbeatAt=now;touchOfflineFarmTracking();saveState();
 }
}
if(typeof currentScreen!=='undefined'&&currentScreen==='combat'&&typeof combat!=='undefined'&&combat&&!combat.finished)return;
if(!state||!state.skillCooldowns)return;
const before=Object.keys(state.skillCooldowns).length;
if(typeof degradeCooldowns==='function')degradeCooldowns();
const after=Object.keys(state.skillCooldowns).length;
if(after!==before)saveState();
if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
}
if(typeof setInterval==='function')setInterval(tickCooldownsOutsideCombat,TICK_MS);
/* Офлайн-фарм: при уходе в фон/закрытии сохраняем метку, при возврате начисляем до 24 ч и показываем отчёт */
function recordOfflineFarmAway(){
if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;
if(isOfflineFarmHuntingActive()){touchOfflineFarmTracking();saveState()}
}
function handleOfflineFarmVisibility(){
if(typeof document==='undefined')return;
if(document.visibilityState==='hidden'){recordOfflineFarmAway();return}
if(!state||!state.created)return;
if(typeof currentScreen!=='undefined'&&(currentScreen==='login'||currentScreen==='creation'))return;
if(!state.offlineFarm||state.offlineFarm.active!==true)return;
const report=settleOfflineFarmIfDue({fromLogin:false});
if(report){renderAll();if(typeof showOfflineFarmReportModal==='function')showOfflineFarmReportModal(report)}
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',handleOfflineFarmVisibility);
if(typeof window!=='undefined'){
window.addEventListener('pagehide',recordOfflineFarmAway);
window.addEventListener('beforeunload',recordOfflineFarmAway);
}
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

