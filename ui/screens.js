/* ui/screens.js — HUD/город, маркеры и трекер квестов, таверна и зоны. */
/* ============ SCREEN RENDERERS / QUEST TRACKER ============ */
function renderHeader(){
const p=calcDerivedStats(state.baseStats,state.equipped);
const curHp=Math.max(0,Math.min(state.currentHp,p.maxHp));
const hpPct=p.maxHp>0?Math.max(0,Math.min(100,(curHp/p.maxHp)*100)):0;
const xpPct=state.level>=MAX_LEVEL?100:Math.max(0,Math.min(100,(state.xp/xpNeeded(state.level))*100));
const cls=getClassDef();
const creditsEl=document.getElementById('hdr-credits');
if(creditsEl){creditsEl.textContent=typeof formatShortGold==='function'?formatShortGold(state.credits):String(state.credits);}
const goldWrap=document.getElementById('hud-gold');
if(goldWrap)goldWrap.title=L('Золото: ','Gold: ')+(typeof formatFullGold==='function'?formatFullGold(state.credits):String(state.credits));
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
if(qid.indexOf('story')===0)return null;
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
'<div class="dialogue-quote">«'+L('Приветствую, странник. Ашенгард давно не видел столь смелого взгляда. Тёмный лес уже пробудился — прими первое испытание, и пусть твой клинок не дрогнет.','Greetings, wanderer. Ashengard has not seen such a bold gaze in many a year. The Dark Forest has already stirred — take up the first trial, and may your blade hold true.')+'»</div>'+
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
if(Array.isArray(q.reward.items))q.reward.items.forEach(it=>{
 if(!it||!it.id)return;
 const def=typeof getQuestRewardItemDef==='function'?getQuestRewardItemDef(it.id):null;
 const nm=def?tr(def.name):it.id;
 rewardText.push(nm+' ×'+(Math.max(1,Math.floor(Number(it.count)||1))));
});
if(q.reward.materials&&typeof q.reward.materials==='object')Object.keys(q.reward.materials).forEach(k=>{
 const qty=Math.max(0,Math.floor(Number(q.reward.materials[k])||0));
 if(!qty)return;
 const m=typeof MATERIALS!=='undefined'?MATERIALS[k]:null;
 rewardText.push((m?tr(m.name):k)+' ×'+qty);
});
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
el.innerHTML='';
const chip=document.createElement('button');
chip.type='button';
chip.className='npc-chip zone-npc-chip';
chip.setAttribute('data-zone-npc-chip',npc.id);
chip.innerHTML='<span class="npc-avatar npc-chip-avatar">'+npc.avatar+'</span><span class="npc-chip-name">'+L(npc.nameRu,npc.nameEn)+'</span>'+(marker?questMarkerHtml(marker,'npc-quest-badge'):'')+'<span class="npc-chip-role">'+L(npc.roleRu,npc.roleEn)+'</span>';
chip.onclick=function(){openNpcModal(npc.id)};
el.appendChild(chip);
}
function findZoneNpcById(id){
 if(typeof HUNT_ZONES!=='undefined'){
  for(const zid of Object.keys(HUNT_ZONES)){
   const z=HUNT_ZONES[zid];
   const npc=z&&(z.npc||(typeof ZONE_NPCS!=='undefined'?ZONE_NPCS[z.id]:null));
   if(npc&&npc.id===id)return {npc:npc,zone:z};
  }
 }
 if(typeof ZONE_NPCS!=='undefined'){
  for(const zid of Object.keys(ZONE_NPCS)){const npc=ZONE_NPCS[zid];if(npc&&npc.id===id)return {npc:npc,zone:typeof HUNT_ZONES!=='undefined'?HUNT_ZONES[zid]:null};}
 }
 return null;
}
function openNpcModal(id){
 if(typeof showModal!=='function')return;
 if(id==='myrta'){
  const html='<div class="npc-modal-card"><div class="npc-modal-head"><span class="npc-modal-avatar">👩‍⚕️</span><div><div class="npc-modal-name">'+L('Знахарка Мирта','Healer Myrta')+'</div><div class="npc-modal-role">'+L('Таверна «Пепельный Очаг»','Ashen Hearth Tavern')+'</div></div></div><div class="npc-modal-quote">«'+L('Боль отступит, и платы я не возьму.','The pain will fade, and I will take no payment.')+'»</div></div>';
  showModal(L('Знахарка Мирта','Healer Myrta'),html,[
   {label:L('💊 Лечиться бесплатно','💊 Heal for free'),primary:true,onClick:()=>{if(typeof healAtTavern==='function')healAtTavern()}},
   {label:L('Закрыть','Close'),onClick:()=>{}}
  ],{className:'npc-modal-window'});
  return;
 }
 if(id==='aldric'){
  const canProf=typeof isProfessionUnlocked==='function'&&isProfessionUnlocked()&&!state.profession;
  const canProf2=typeof isSecondProfessionUnlocked==='function'&&isSecondProfessionUnlocked()&&!state.profession2;
  let html='<div class="npc-modal-card"><div class="npc-modal-head"><span class="npc-modal-avatar">🧙‍♂️</span><div><div class="npc-modal-name">'+L('Магистр Алдрик','Magister Aldric')+'</div><div class="npc-modal-role">'+L('Хранитель хроник','Keeper of Chronicles')+'</div></div></div><div class="npc-modal-quote">«'+L('Хранитель хроник. Все великие пути начинаются здесь.','Keeper of chronicles. All great paths begin here.')+'»</div>';
  if(canProf||canProf2){
   html+='<div class="npc-modal-prof-actions">';
   if(canProf)html+='<button type="button" class="btn" id="npc-modal-prof-btn" onclick="showProfessionChoiceModal()">✨ '+L('Выбрать профессию','Choose profession')+'</button>';
   if(canProf2)html+='<button type="button" class="btn" id="npc-modal-prof2-btn" onclick="showSecondProfessionChoiceModal()">🎯 '+L('Выбрать 2-ю профессию','Choose 2nd profession')+'</button>';
   html+='</div>';
  }
  html+='<div class="npc-modal-subtitle">'+L('Задания','Quests')+'</div><div class="npc-modal-quests" id="npc-modal-quests"></div></div>';
  showModal(L('Магистр Алдрик','Magister Aldric'),html,[{label:L('Закрыть','Close'),onClick:()=>{}}],{className:'npc-modal-window'});
  fillNpcModalQuests('npc-modal-quests',getTavernQuestIds());
  return;
 }
 const found=findZoneNpcById(id);
 if(!found)return;
 const npc=found.npc,zone=found.zone;
 let html='<div class="npc-modal-card"><div class="npc-modal-head"><span class="npc-modal-avatar">'+(npc.avatar||'🧙')+'</span><div><div class="npc-modal-name">'+L(npc.nameRu,npc.nameEn)+'</div><div class="npc-modal-role">'+L(npc.roleRu,npc.roleEn)+'</div></div></div><div class="npc-modal-quote">'+L(npc.descRu,npc.descEn)+'</div>';
 html+='<div class="npc-modal-subtitle">'+L('Задания зоны','Zone quests')+'</div><div class="npc-modal-quests" id="npc-modal-quests"></div></div>';
 showModal(L(npc.nameRu,npc.nameEn),html,[{label:L('Закрыть','Close'),onClick:()=>{}}],{className:'npc-modal-window'});
 if(zone)fillNpcModalQuests('npc-modal-quests',getZoneQuestIds(zone.id));
 return;
}
function fillNpcModalQuests(containerId,qids){
 const container=document.getElementById(containerId);
 if(!container)return;
 container.innerHTML='';
 const visible=(qids||[]).filter(qid=>{
  const st=state.quests[qid];
  if(st&&st.status==='completed')return false;
  return !isChainHidden(qid);
 });
 visible.forEach(qid=>{const card=buildQuestCard(qid);if(card)container.appendChild(card)});
 if(!visible.length){
  const empty=document.createElement('div');
  empty.className='zone-quests-empty';
  empty.textContent=L('Нет доступных заданий.','No available quests.');
  container.appendChild(empty);
 }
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

