/* ui/offline.js — отчёт офлайн-фарма и renderAll. */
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
 const item=(typeof NG_CATALOG!=='undefined'&&NG_CATALOG[id])||(typeof MYSTIC_CATALOG!=='undefined'&&MYSTIC_CATALOG[id])||null;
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
if(typeof refreshQuestGoalStates==='function')refreshQuestGoalStates();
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
if(currentScreen==='codex'&&typeof renderCodex==='function')renderCodex();
if(!combat){
renderArenaLobby();
renderForestLobby();
}
if(typeof applyI18n==='function')applyI18n(document.getElementById('screen-'+currentScreen));
}
