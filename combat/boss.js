/* combat/boss.js — босс-механики, HUD боя, полоса фарма и геометрия. */
function getBossMechanicEnemy(){
if(!combat||!combat.bossMechanic)return null;
return combat.enemies.find(e=>e.id===combat.bossMechanic.enemyId)||null;
}
function bossMechText(def,key,fallbackRu,fallbackEn){
if(def&&def[key+'Ru'])return L(def[key+'Ru'],def[key+'En']||def[key+'Ru']);
return L(fallbackRu,fallbackEn);
}
function spawnBossMinion(def,enemy){
if(!combat||!def||!def.minion)return null;
const maxAdds=Math.max(0,def.maxAdds||1);
const aliveAdds=combat.enemies.filter(e=>e.templateId===def.minion.id&&e.hp>0).length;
if(aliveAdds>=maxAdds)return null;
const add=buildCombatantFromTemplate(def.minion,combat.enemies.length);
const iv=typeof getAttackIntervalMs==='function'?getAttackIntervalMs(null,add):(add.attackIntervalMs||2000);
add.nextActionAt=combat.currentTime+iv;
combat.enemies.push(add);
if(typeof renderCombatUI==='function')renderCombatUI();
if(typeof startMobAttackWindup==='function')startMobAttackWindup(add,{deadline:combat.currentTime+iv});
else if(typeof scheduleAttackSwing==='function')scheduleAttackSwing(add,false,Math.ceil(iv/TICK_MS)*TICK_MS);
addCombatLog('<span class="log-boss">'+(def.icon||'💀')+' '+formatUnitName(add)+' '+bossMechText(def,'summon','восстаёт из круга! ','rises from the circle! ')+'</span>');
updateCombatBars();
return add;
}
function applyBossMiss(enemy,def,opts){
opts=opts||{};
const player=combat&&combat.allies?combat.allies.find(a=>a.isPlayer):null;
if(!player||player.hp<=0||!enemy||enemy.hp<=0)return;
const res=resolveStrike(enemy,player,combat.playerBlocking,{mult:def.damageMult||2.4});
const missTxt=opts.timeout&&def.mode==='rune'?L('время вышло! ','too slow! '):bossMechText(def,'miss','промах! ','missed! ');
addCombatLog('<span class="log-crit">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+missTxt+'</span>'+res.msg);
if(res.dmg>0){
animateHit(player.id,res.isCrit,res.hpPct);
spawnDamageNumber(player.id,res.dmg,res.isCrit,false,false);
if(res.isCrit)playSound('crit_accent');
}else{
spawnDamageNumber(player.id,0,false,true,false);
}
const now=combat.currentTime;
if(def.missEffect==='heal'){
const heal=Math.max(1,Math.round(enemy.maxHp*(def.healPct||0)));
enemy.hp=Math.min(enemy.maxHp,enemy.hp+heal);
let extra='';
if(def.ragePct){enemy.pAtk=Math.round(enemy.pAtk*(1+def.ragePct)*100)/100;extra=' '+L('Ярость: атака +','Rage: attack +')+Math.round(def.ragePct*100)+'%';}
addCombatLog('<span class="log-boss">'+bossMechText(def,'heal','Тотем упущен: ','Totem lost: ')+formatUnitName(enemy)+' +'+heal+' HP'+extra+'</span>');
updateCombatBars();
}else if(def.missEffect==='poison'){
const pdmg=Math.max(1,Math.round((enemy.mAtk||enemy.pAtk||1)*(def.poisonPct||0.4)));
const dur=def.poisonMs||6000;
if(!Array.isArray(player.dots))player.dots=[];
const ex=player.dots.find(d=>d.kind==='poison'&&d.sourceId===enemy.id);
if(ex){ex.dmg=Math.max(ex.dmg,pdmg);ex.expiresAt=now+dur;ex.nextTickAt=Math.min(ex.nextTickAt,now+1000)}
else player.dots.push({kind:'poison',dmg:pdmg,intervalMs:1000,nextTickAt:now+1000,expiresAt:now+dur,school:'magic',sourceId:enemy.id,sourceName:enemy.name});
addCombatLog('<span class="log-dot">'+bossMechText(def,'poison','яд отравляет! ','poison courses through you! ')+'−'+pdmg+L('/с','/s')+'</span>');
}else if(def.missEffect==='summon'){
spawnBossMinion(def,enemy);
}
if(def.summonOnMiss)spawnBossMinion(def,enemy);
}
function tickBossMechanic(){
if(!combat||combat.finished||!combat.bossMechanic)return;
const bm=combat.bossMechanic;
const enemy=getBossMechanicEnemy();
if(!enemy||enemy.hp<=0){
if(bm.wave){bm.wave=null;renderBossMechanicUI()}
return;
}
const def=bm.def||{};
const now=combat.currentTime;
if(def.armorReduction&&bm.armorBreakUntil&&now>=bm.armorBreakUntil){
bm.armorBreakUntil=0;
enemy.dmgTakenReduction=Math.max(enemy.dmgTakenReduction||0,def.armorReduction);
addCombatLog('<span class="log-boss">'+(def.icon||'🪨')+' '+tr(def.name||'')+L(': броня восстановлена! ',' — armor restored! ')+'</span>');
}
if(def.phase2Pct&&bm.phase<2&&enemy.maxHp>0&&enemy.hp/enemy.maxHp<=def.phase2Pct){
bm.phase=2;
bm.intervalMs=Math.max(2000,Math.round((bm.intervalMs||def.intervalMs||9000)*(def.phase2IntervalMult||1)));
addCombatLog('<span class="log-boss">'+(def.icon||'🕯')+' '+tr(def.name||'')+L(': ',' — ')+bossMechText(def,'phase','босс входит во вторую фазу! ','the boss enters phase two! ')+'</span>');
}
if(!bm.wave&&now>=bm.nextAt){
const minC=Math.max(1,def.circlesMin||2);
const maxC=Math.max(minC,def.circlesMax||3);
const extra=bm.phase>=2?(def.phase2ExtraCircles||0):0;
const count=Math.max(minC,Math.min(maxC+extra,randInt(minC,maxC)+extra));
const runeMode=def.mode==='rune';
const runePool=runeMode&&Array.isArray(def.runes)?def.runes.slice():[];
const circles=[];
for(let i=0;i<count;i++){
const tMin=Math.max(500,def.timerMsMin||3000);
const tMax=Math.max(tMin,def.timerMsMax||4000);
const dur=randInt(tMin,tMax);
const circle={id:i,expiresAt:now+dur,durationMs:dur,resolved:null};
if(runeMode){
let rune='🔮';
if(runePool.length){const ri=randInt(0,runePool.length-1);rune=runePool.splice(ri,1)[0]}
circle.rune=rune;
}
circles.push(circle);
}
const targetRune=runeMode&&circles.length?circles[randInt(0,circles.length-1)].rune:null;
bm.wave={startedAt:now,circles:circles,mode:runeMode?'rune':'standard',targetRune:targetRune};
let logHtml='<span class="log-boss">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+bossMechText(def,'start','кликайте по кругам, чтобы отразить вой! ','click the circles to reflect the howl! ');
if(runeMode&&targetRune)logHtml+=bossMechText(def,'rune','Нажмите руну: ','Tap the rune: ')+targetRune+' ';
logHtml+='('+count+')</span>';
addCombatLog(logHtml);
renderBossMechanicUI();
return;
}
if(bm.wave){
bm.wave.circles.forEach(c=>{
if(c.resolved)return;
if(now>=c.expiresAt){
c.resolved='miss';
applyBossMiss(enemy,bm.def||{},{timeout:true});
}
});
if(bm.wave.circles.every(c=>c.resolved)){
bm.wave=null;
bm.nextAt=now+(bm.intervalMs||9000);
}
renderBossMechanicUI();
}
}
function clickBossCircle(circleId){
if(!combat||combat.finished||!combat.bossMechanic||!combat.bossMechanic.wave)return;
const bm=combat.bossMechanic;
const def=bm.def||{};
const c=bm.wave.circles.find(x=>x.id===Number(circleId));
if(!c||c.resolved)return;
if(combat.currentTime>=c.expiresAt)return;
const enemy=getBossMechanicEnemy();
if(bm.wave.mode==='rune'&&c.rune!==bm.wave.targetRune){
c.resolved='miss';
if(enemy&&enemy.hp>0)applyBossMiss(enemy,def,{});
if(bm.wave&&bm.wave.circles.every(x=>x.resolved)){
bm.wave=null;
bm.nextAt=combat.currentTime+(bm.intervalMs||9000);
}
updateCombatBars();
renderBossMechanicUI();
if(combat.enemies.every(e=>e.hp<=0))endCombatVictory();
return;
}
c.resolved='hit';
if(enemy&&enemy.hp>0){
if(def.armorReduction&&(!bm.armorBreakUntil||combat.currentTime>=bm.armorBreakUntil)){
bm.armorBreakUntil=combat.currentTime+(def.armorBreakMs||5000);
enemy.dmgTakenReduction=0;
addCombatLog('<span class="log-block">'+(def.icon||'🪨')+' '+tr(def.name||'')+L(': броня треснула! ',' — armor cracked! ')+'</span>');
}
const bonus=Math.max(1,Math.round(enemy.maxHp*(def.bonusPct||0.1)));
enemy.hp=Math.max(0,enemy.hp-bonus);
addCombatLog('<span class="log-block">'+(def.icon||'🐺')+' '+tr(def.name||'Яростный вой')+L(': ',' — ')+bossMechText(def,'hit','круг отражает вой! ','circle reflects the howl! ')+formatUnitName(enemy)+' <strong>−'+bonus+' HP</strong></span>');
if(enemy.hp<=0)cancelUnitAttackAnimation(enemy);
animateHit(enemy.id,false,bonus/enemy.maxHp);
spawnDamageNumber(enemy.id,bonus,false,false,false);
}
if(bm.wave&&bm.wave.circles.every(x=>x.resolved)){
bm.wave=null;
bm.nextAt=combat.currentTime+(bm.intervalMs||9000);
}
updateCombatBars();
renderBossMechanicUI();
if(combat.enemies.every(e=>e.hp<=0))endCombatVictory();
}
function renderBossMechanicUI(){
const el=document.getElementById('boss-mechanic');
if(!el)return;
if(!combat||combat.finished||!combat.bossMechanic||!combat.bossMechanic.wave){
el.style.display='none';
el.innerHTML='';
return;
}
const bm=combat.bossMechanic;
const def=bm.def||{};
const runeMode=bm.wave.mode==='rune';
const mechEnemy=getBossMechanicEnemy();
el.style.display='flex';
let title=(def.icon||'🐺')+' '+tr(def.name||'Яростный вой');
if(runeMode&&bm.wave.targetRune)title+=' · '+bossMechText(def,'rune','Нажмите руну: ','Tap the rune: ')+bm.wave.targetRune;
if(def.armorReduction&&mechEnemy&&mechEnemy.dmgTakenReduction>0)title+=' • '+L('броня ','armor ')+Math.round(def.armorReduction*100)+'%';
let html='<div class="bm-title">'+title+'</div><div class="bm-circles">';
const tapTitle=bossMechText(def,'tap','Нажмите, чтобы отразить вой','Tap to reflect the howl');
bm.wave.circles.forEach(c=>{
const left=Math.max(0,c.expiresAt-combat.currentTime);
const ratio=c.durationMs>0?Math.max(0,Math.min(1,left/c.durationMs)):0;
const cls='boss-circle'+(c.resolved==='hit'?' hit':(c.resolved==='miss'?' miss':''));
const idleIcon=c.rune||def.icon||'🐺';
html+='<button type="button" class="'+cls+'" data-boss-circle="'+c.id+'" '+(c.resolved?'disabled':'onclick="clickBossCircle('+c.id+')"')+' title="'+tapTitle+'">'+
'<span class="bc-ring" style="transform:scale('+ratio.toFixed(3)+')"></span>'+
'<span class="bc-icon">'+(c.resolved==='hit'?(def.hitIcon||'🛡'):(c.resolved==='miss'?(def.missIcon||'💥'):idleIcon))+'</span>'+
'<span class="bc-time">'+(c.resolved?'':(left/1000).toFixed(1)+L('с','s'))+'</span>'+
'</button>';
});
html+='</div>';
el.innerHTML=html;
}
function renderCombatUI(){
if(!combat)return;
buildCombatSide('combat-allies',combat.allies);
buildCombatSide('combat-enemies',combat.enemies);
updateCombatBars();
updateCombatActions();
renderBossMechanicUI();
if(typeof cacheCombatGeometry==='function')cacheCombatGeometry(true);
if(typeof battleMapRefreshUI==='function')battleMapRefreshUI();
}
function buildCombatSide(containerId,units){
const c=document.getElementById(containerId);
if(!c)return;
c.innerHTML='';
c.classList.toggle('duo',units.length>1);
units.forEach(unit=>{
const unitEl=document.createElement('div');
unitEl.className='combat-unit'+(unit.isPlayer?' is-player':'')+(unit.isElite?' elite':'')+(unit.isBoss?' boss':'');
unitEl.setAttribute('data-combat-id',unit.id);
unitEl.innerHTML=
'<div class="cu-avatar"><span class="cu-body">'+unit.avatar+'</span></div>'+(unit.weaponIcon?'<span class="cu-weapon"><span class="cu-weapon-glyph">'+unit.weaponIcon+'</span></span>':'')+
'<div class="cu-info">'+
'<div class="cu-name-row"><span class="cu-name">'+(unit.isElite?'<span class="cu-elite-star">⭐</span> ':'')+formatUnitName(unit)+'</span><span class="cu-lvl">Lvl '+unit.level+'</span></div>'+
'<div class="cu-hp"><div class="cu-hp-fill" data-hp-fill style="width:100%"></div><div class="cu-hp-text" data-hp-text></div></div>'+
'</div>';
c.appendChild(unitEl);
unit._el=unitEl;
unit._fillEl=unitEl.querySelector('[data-hp-fill]');
unit._hpTextEl=unitEl.querySelector('[data-hp-text]');
unit._uiDead=false;unit._uiHpPct=100;unit._uiHpText='';
});
}
function updateCombatBars(){
if(!combat)return;
combat.allies.concat(combat.enemies).forEach(unit=>{
if(unit._el&&!unit._el.isConnected)unit._el=null;
const el=unit._el||document.querySelector('[data-combat-id="'+unit.id+'"]');
if(!el)return;
unit._el=el;
const dead=unit.hp<=0;
if(unit._uiDead!==dead){
 unit._uiDead=dead;
 if(dead)cancelUnitAttackAnimation(unit);
 if(el.classList.contains('dead')!==dead)el.classList.toggle('dead',dead);
}
const hpPct=Math.max(0,Math.min(100,(unit.hp/unit.maxHp)*100));
const fill=unit._fillEl||(unit._fillEl=el.querySelector('[data-hp-fill]'));
if(fill){
 /* Полоса HP двигается только transform'ом (GPU), без layout-перехода width */
 const sx='scaleX('+(hpPct/100).toFixed(4)+')';
 if(fill._lastSx!==sx){fill._lastSx=sx;fill.style.transform=sx}
}
const text=unit.hp+' / '+unit.maxHp;
const textEl=unit._hpTextEl||(unit._hpTextEl=el.querySelector('[data-hp-text]'));
if(textEl&&textEl.textContent!==text)textEl.textContent=text;
});
if(typeof battleMapSyncTargetInfo==='function')battleMapSyncTargetInfo();
}
function renderFarmStrip(){
const el=document.getElementById('farm-strip');
if(!el)return;
if(!combat||!isHuntZone(combat.source)||combat.isBoss||!farmSession){
el.style.display='none';
return;
}
const enemy=combat.enemies[0];
el.style.display='flex';
const penBadge=combat.penaltyKind==='zero'?'<span class="fs-penalty">'+L('штраф: без опыта/лута','penalty: no XP/loot')+'</span>':(combat.penaltyKind==='half'?'<span class="fs-penalty">'+L('штраф ×0.5','penalty ×0.5')+'</span>':'');
el.innerHTML=
'<span class="fs-name">🏹 '+(enemy.isElite?'⭐ ':'')+formatUnitName(enemy)+' <span style="color:var(--muted);font-weight:normal">Lvl '+enemy.level+'</span></span>'+
'<span>'+L('Серия: ','Streak: ')+'<strong>'+farmSession.kills+'</strong></span>'+
'<span>'+COIN_ICON+' <strong>+'+farmSession.credits+'</strong></span>'+
'<span>✨ <strong>+'+farmSession.xp+'</strong></span>'+
penBadge+
'<span class="fs-hint">'+L('непрерывная охота','continuous hunt')+'</span>';
}

/* При повороте экрана/фуллскрине пересчитываем кэш геометрии в следующем кадре (без layout в бою). */
if(typeof window!=='undefined'&&window.addEventListener&&!window._combatGeoResizeHooked){
window._combatGeoResizeHooked=true;
let geoResizeRafId=null;
const refreshCombatGeometry=()=>{
 geoResizeRafId=null;
 if(typeof combat==='undefined'||!combat||combat.finished)return;
 if(typeof cacheCombatGeometry==='function')cacheCombatGeometry(true);
};
const onCombatResize=()=>{
 if(typeof combat==='undefined'||!combat||combat.finished)return;
 if(geoResizeRafId!=null)return;
 if(typeof requestAnimationFrame==='function')geoResizeRafId=requestAnimationFrame(refreshCombatGeometry);
 else refreshCombatGeometry();
};
window.addEventListener('resize',onCombatResize);
window.addEventListener('orientationchange',onCombatResize);
}
