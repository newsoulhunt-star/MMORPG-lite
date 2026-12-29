/* game/quests.js — квесты, цели, награды и таверна. */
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
function hasEnchantedItem(level){
const need=Math.max(1,Math.floor(Number(level)||1));
if(typeof state==='undefined'||!state)return false;
const check=it=>!!(it&&typeof isEquipmentItem==='function'&&isEquipmentItem(it)&&typeof getEnchantLevel==='function'&&getEnchantLevel(it)>=need);
if(state.equipped){
 for(const sl of ALL_SLOTS){if(check(state.equipped[sl]))return true}
}
return Array.isArray(state.inventory)&&state.inventory.some(check);
}
function hasSkillLevel(level){
const need=Math.max(1,Math.floor(Number(level)||1));
if(typeof state==='undefined'||!state||!state.skills)return false;
return Object.keys(state.skills).some(id=>(Number(state.skills[id])||0)>=need);
}
function questGoalDynamicDone(goal){
if(!goal)return false;
if(goal.type==='level')return state.level>=(goal.level||1);
if(goal.type==='spent_stats')return state.level>=(goal.level||3)&&(state.freePoints||0)===0;
if(goal.type==='arena_wins')return (state.arenaWins||0)>=questGoalCount(goal);
if(goal.type==='enchant')return hasEnchantedItem(goal.level||1);
if(goal.type==='skill_level')return hasSkillLevel(goal.level||2);
return false;
}
function isDynamicQuestGoal(goal){
return !!goal&&(goal.type==='level'||goal.type==='spent_stats'||goal.type==='arena_wins'||goal.type==='enchant'||goal.type==='skill_level');
}
function questSubGoalDone(goal,index,st){
if(!goal)return false;
if(goal.type==='kill'||goal.type==='kill_any')return !!(st&&Array.isArray(st.goalDone)&&st.goalDone[index]===true);
if(isDynamicQuestGoal(goal))return questGoalDynamicDone(goal);
return true;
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
 return goals.every((g,i)=>questSubGoalDone(g,i,st));
}
if(isDynamicQuestGoal(goal))return questGoalDynamicDone(goal);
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
if(goal.type==='spent_stats')return L('уровень ','level ')+(goal.level||3)+' + '+L('распределить все очки характеристик','spend all stat points');
if(goal.type==='arena_wins')return L('победа на Арене','Arena victory');
if(goal.type==='enchant')return L('заточить предмет до +','enchant an item to +')+(goal.level||1);
if(goal.type==='skill_level')return L('улучшить умение до ур. ','upgrade a skill to Lv. ')+(goal.level||2);
return '';
}
function getQuestProgressText(qid){
const q=QUESTS[qid];
if(!q||!q.goal)return '';
const st=state.quests[qid]||{};
if(q.goal.type==='all'){
return L('Цель: ','Target: ')+(q.goal.goals||[]).map((g,i)=>{
 const ok=questSubGoalDone(g,i,st);
 const suffix=(g.type==='kill'||g.type==='kill_any')?questGoalKillProgressText(g,st,i):(g.type==='arena_wins'?' ('+Math.min(state.arenaWins||0,questGoalCount(g))+'/'+questGoalCount(g)+')':'');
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
function getQuestRewardItemDef(id){
 if(!id)return null;
 if(typeof SHOP_ITEMS!=='undefined'){
  const offer=SHOP_ITEMS.find(o=>o&&o.item&&o.item.id===id);
  if(offer)return offer.item;
 }
 if(typeof NG_CATALOG!=='undefined'&&NG_CATALOG[id])return NG_CATALOG[id];
 if(typeof MYSTIC_CATALOG!=='undefined'&&MYSTIC_CATALOG[id])return MYSTIC_CATALOG[id];
 return null;
}
function grantQuestRewardItems(list){
 const out=[];
 (Array.isArray(list)?list:[]).forEach(entry=>{
  const id=entry&&entry.id;
  if(!id)return;
  const qty=Math.max(1,Math.floor(Number(entry.count)||1));
  if(typeof isStackDefId==='function'&&isStackDefId(id)){
   addStackToInventory(id,qty);
   const sd=getStackDef(id);
   out.push({id,name:sd?sd.name:id,count:qty});
   return;
  }
  const def=getQuestRewardItemDef(id);
  if(!def)return;
  for(let i=0;i<qty;i++)state.inventory.push(normalizeItem(JSON.parse(JSON.stringify(def))));
  out.push({id,name:def.name||id,count:qty});
 });
 return out;
}
function grantQuestRewardMaterials(map){
 const out=[];
 Object.keys(map||{}).forEach(k=>{
  const qty=Math.max(0,Math.floor(Number(map[k])||0));
  if(!qty)return;
  if(!state.materials)state.materials={};
  state.materials[k]=(Number(state.materials[k])||0)+qty;
  const def=typeof MATERIALS!=='undefined'?MATERIALS[k]:null;
  out.push({id:k,name:def?def.name:k,count:qty});
 });
 return out;
}
function questRewardExtraHtml(itemRewards,materialRewards,scrollRewards){
 let html='';
 if(itemRewards&&itemRewards.length)html+='<br>'+L('Предметы: ','Items: ')+itemRewards.map(r=>tr(r.name)+' ×'+r.count).join(', ');
 if(materialRewards&&materialRewards.length)html+='<br>'+L('Материалы: ','Materials: ')+materialRewards.map(r=>tr(r.name)+' ×'+r.count).join(', ');
 if(scrollRewards&&scrollRewards.length)html+='<br>'+L('Свитки заточки: ','Enchant scrolls: ')+questScrollRewardHtml(scrollRewards);
 return html;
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
const itemRewards=grantQuestRewardItems(q.reward.items);
const materialRewards=grantQuestRewardMaterials(q.reward.materials);
const extraLine=questRewardExtraHtml(itemRewards,materialRewards,scrollRewards);
const xpRes=q.reward.xp?addXp(q.reward.xp):{leveledUp:false};
refreshQuestGoalStates();
saveState();
renderAll();
const rewardHtml='<div style="margin-bottom:6px;text-align:center">'+L('Награда','Reward')+': <strong>'+totalGold+' '+L('золота','gold')+'</strong>'+(q.reward.xp?' • +'+q.reward.xp+' XP':'')+(q.reward.statPoints?' • +'+q.reward.statPoints+' '+L('очков характеристик','stat points'):'')+(itemRewards.length?' • '+L('предметы','items'):'')+(materialRewards.length?' • '+L('материалы','materials'):'')+(scrollRewards.length?' • '+L('свитки заточки','enchant scrolls'):'')+(xpRes.leveledUp?' • '+L('Уровень ','Level ')+state.level:'')+'</div>'+extraLine;
if(q.unlockProfession&&typeof showProfessionChoiceModal==='function'){
 showProfessionChoiceModal({rewardHtml:rewardHtml});
 return;
}
if(q.unlockProfession2&&typeof showSecondProfessionChoiceModal==='function'){
 showSecondProfessionChoiceModal({rewardHtml:rewardHtml});
 return;
}
showModal(L('Квест выполнен!','Quest completed!'),
'<div>'+L('Награда','Reward')+': <strong>'+totalGold+' '+L('золота','gold')+'</strong>'+(q.reward.xp?'<br>+'+q.reward.xp+' XP':'')+(q.reward.statPoints?'<br>+'+q.reward.statPoints+' '+L('очков характеристик','stat points'):'')+extraLine+'</div>'+(xpRes.leveledUp?'<div style="margin-top:6px;color:#68d391">'+L('Уровень повышен до ','Level increased to ')+state.level+'!</div>':''),
[{label:'OK',primary:true,onClick:()=>{}}]);
}
