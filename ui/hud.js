/* ui/hud.js — HUD, создание персонажа и модалка умения. */
/* ============ UI: отрисовка экранов, модальные окна, инвентарь и квест-трекер ============ */
/* Загружается после data/i18n/state/sound/combat и до game.js; глобальные имена функций сохранены. */

/* ============ AUTH / SPLASH CINEMATIC ENTRY ============ */
function beginAuthCinematicEntry(){
const login=document.getElementById('screen-login');
if(!login)return;
login.classList.remove('auth-revealed');
login.classList.add('auth-cinematic');
}
function finishAuthCinematicEntry(){
const login=document.getElementById('screen-login');
if(!login)return;
login.classList.remove('auth-cinematic');
login.classList.add('auth-revealed');
}
function resetAuthCinematicEntry(){
const login=document.getElementById('screen-login');
if(!login)return;
login.classList.remove('auth-cinematic','auth-revealed');
}

/* ============ HUD / HEADER ============ */
function updateHud(){
const settingsBtn=document.getElementById('btn-settings');
if(settingsBtn){
const label=L('Настройки','Settings');
settingsBtn.title=label;
settingsBtn.setAttribute('aria-label',label);
}
const fsBtn=document.getElementById('btn-fullscreen');
if(fsBtn){
const label=L('Полный экран','Fullscreen');
fsBtn.title=label;
fsBtn.setAttribute('aria-label',label);
}
const codexBtn=document.getElementById('btn-codex');
if(codexBtn){
const label=L('Справочник','Codex');
codexBtn.title=label;
codexBtn.setAttribute('aria-label',label);
codexBtn.classList.toggle('current',currentScreen==='codex');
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
