/* ============ SOUND SYSTEM ============ */
let audioCtx=null;
const MUTE_KEY='old_city_muted';
let soundMuted=false;
try{
soundMuted=localStorage.getItem(MUTE_KEY)==='1';
if(localStorage.getItem('rpg_muted')!==null)localStorage.removeItem('rpg_muted');
}catch(e){}
function initAudio(){
if(audioCtx)return;
try{audioCtx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){audioCtx=null}
}
function ensureAudioOnGesture(){
if(audioCtx&&audioCtx.state==='suspended'){audioCtx.resume().catch(()=>{})}
}
document.addEventListener('pointerdown',()=>{initAudio();ensureAudioOnGesture();if(!soundMuted&&isAuthMusicScreen())startMenuMusic()},{once:false});
document.addEventListener('keydown',()=>{initAudio();ensureAudioOnGesture();if(!soundMuted&&isAuthMusicScreen())startMenuMusic()},{once:false});
function toggleMute(){
soundMuted=!soundMuted;
try{localStorage.setItem(MUTE_KEY,soundMuted?'1':'0')}catch(e){}
updateMuteIcon();
if(soundMuted)stopMenuMusic();
else if(typeof isAuthMusicScreen==='function'&&isAuthMusicScreen())startMenuMusic();
if(!soundMuted)showToast(L('Звук включён','Sound on'));
else showToast(L('Звук выключен','Sound off'));
}
function updateMuteIcon(){
['btn-mute','btn-mute-auth'].forEach(id=>{
const btn=document.getElementById(id);
if(btn){
btn.textContent=soundMuted?'🔇':'🔊';
btn.classList.toggle('muted',soundMuted);
}
});
}
function playTone(freq,dur,type,vol){
if(soundMuted||!audioCtx)return;
try{
const now=audioCtx.currentTime;
const osc=audioCtx.createOscillator();
const gain=audioCtx.createGain();
osc.type=type||'sine';
osc.frequency.setValueAtTime(freq,now);
gain.gain.setValueAtTime(vol||0.1,now);
gain.gain.exponentialRampToValueAtTime(0.001,now+dur);
osc.connect(gain);
gain.connect(audioCtx.destination);
osc.start(now);
osc.stop(now+dur);
}catch(e){}
}
function playNoise(dur,freqStart,freqEnd,vol){
if(soundMuted||!audioCtx)return;
try{
const now=audioCtx.currentTime;
const bufferSize=Math.max(1,Math.floor(audioCtx.sampleRate*dur));
const buffer=audioCtx.createBuffer(1,bufferSize,audioCtx.sampleRate);
const data=buffer.getChannelData(0);
for(let i=0;i<bufferSize;i++)data[i]=Math.random()*2-1;
const source=audioCtx.createBufferSource();
source.buffer=buffer;
const filter=audioCtx.createBiquadFilter();
filter.type='bandpass';
filter.frequency.setValueAtTime(freqStart,now);
filter.frequency.exponentialRampToValueAtTime(freqEnd,now+dur);
const gain=audioCtx.createGain();
gain.gain.setValueAtTime(vol||0.1,now);
gain.gain.exponentialRampToValueAtTime(0.001,now+dur);
source.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);
source.start(now);source.stop(now+dur);
}catch(e){}
}
/* ============ MENU MUSIC (loginmusic.ogg) ============ */
const MENU_MUSIC_SRC='loginmusic.ogg';
const MENU_MUSIC_VOLUME=0.55;
let menuMusicAudio=null;
function isAuthMusicScreen(){return typeof currentScreen!=='undefined'&&(currentScreen==='login'||currentScreen==='creation')}
function getMenuMusicAudio(){
if(menuMusicAudio)return menuMusicAudio;
if(typeof Audio==='undefined')return null;
try{
menuMusicAudio=new Audio(MENU_MUSIC_SRC);
menuMusicAudio.loop=true;
menuMusicAudio.preload='auto';
menuMusicAudio.volume=MENU_MUSIC_VOLUME;
}catch(e){menuMusicAudio=null}
return menuMusicAudio;
}
function startMenuMusic(){
if(soundMuted||!isAuthMusicScreen())return;
const a=getMenuMusicAudio();if(!a)return;
try{
a.volume=MENU_MUSIC_VOLUME;
if(a.paused){const p=a.play();if(p&&typeof p.catch==='function')p.catch(()=>{})}
}catch(e){}
}
function stopMenuMusic(){
if(!menuMusicAudio)return;
try{menuMusicAudio.pause();if(menuMusicAudio.currentTime)menuMusicAudio.currentTime=0}catch(e){}
}
function playSound(soundId){
if(soundMuted)return;
initAudio();
if(!audioCtx)return;
ensureAudioOnGesture();
switch(soundId){
case 'sword_swish':
playNoise(0.14,1400,500,0.18);
playTone(220,0.06,'triangle',0.06);
break;
case 'spell_cast':
playTone(660,0.1,'sine',0.1);
playTone(990,0.12,'triangle',0.06);
break;
case 'dagger_swish':
playNoise(0.09,2000,900,0.14);
break;
case 'axe_thud':
playNoise(0.18,500,150,0.2);
playTone(80,0.14,'triangle',0.14);
break;
case 'bow_twang':
playTone(520,0.09,'triangle',0.12);
playNoise(0.05,2500,1200,0.08);
break;
case 'blunt_hit':
playTone(120,0.12,'sine',0.14);
playNoise(0.08,450,200,0.12);
break;
case 'beast_bite':
playNoise(0.14,320,140,0.16);
playTone(95,0.1,'sawtooth',0.1);
break;
case 'beast_growl':
playTone(70,0.24,'sawtooth',0.14);
playNoise(0.18,200,80,0.1);
break;
case 'hit_player':
playTone(100,0.08,'sine',0.05);
playNoise(0.05,300,200,0.04);
break;
case 'crit_accent':
playTone(880,0.07,'square',0.09);
break;
case 'levelup':
playTone(523,0.1,'triangle',0.1);
setTimeout(()=>{playTone(659,0.1,'triangle',0.1)},80);
setTimeout(()=>{playTone(784,0.22,'triangle',0.1)},160);
break;
case 'victory':
playTone(523,0.09,'triangle',0.09);
setTimeout(()=>{playTone(659,0.09,'triangle',0.09)},90);
setTimeout(()=>{playTone(784,0.16,'triangle',0.1)},180);
break;
case 'defeat':
playTone(196,0.25,'sawtooth',0.08);
setTimeout(()=>{playTone(147,0.35,'sawtooth',0.08)},180);
break;
case 'respawn':
playNoise(0.12,900,300,0.08);
break;
}
}
function getWeaponSound(item){
if(!item)return 'blunt_hit';
const n=(item.id||'').toLowerCase();
if(n.includes('dagger'))return 'dagger_swish';
if(n.includes('axe')||n.includes('greataxe')||n.includes('секир'))return 'axe_thud';
if(n.includes('bow'))return 'bow_twang';
if(n.includes('staff')||n.includes('посох'))return 'spell_cast';
if(n.includes('sword')||n.includes('blade')||n.includes('клинок')||n.includes('меч'))return 'sword_swish';
if(n.includes('shield')||n.includes('щит'))return 'blunt_hit';
return 'sword_swish';
}
/* ============ ANIMATION HELPERS ============ */
const ATTACK_STRIKE_MS=240;
/* Единая анимация замаха-удара: длится ровно время применения умения и стартует в момент начала каста.
   При запуске следующего каста класс перезапускается без паузы, поэтому анимация не замирает. */
function scheduleAttackSwing(unit,isPlayerSide,durationMs){
if(!unit||!unit.id)return;
const el=document.querySelector('[data-combat-id="'+unit.id+'"]');
if(!el)return;
if(unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
const dur=Math.max(80,durationMs||0);
el.style.setProperty('--atk-dur',dur+'ms');
el.classList.remove('attacking-left','attacking-right');
/* Случайный разброс оттяжки/полёта топора, чтобы каждый удар ощущался живым */
const weapon=el.querySelector('.cu-weapon');
if(weapon){
const pullX=-(8+Math.random()*6),pullY=-(8+Math.random()*5);
const pullRot=-(34+Math.random()*12),hitRot=40+Math.random()*22;
weapon.style.setProperty('--pull-x',pullX.toFixed(1)+'%');
weapon.style.setProperty('--pull-y',pullY.toFixed(1)+'%');
weapon.style.setProperty('--pull-rot',pullRot.toFixed(1)+'deg');
weapon.style.setProperty('--hit-rot',hitRot.toFixed(1)+'deg');
/* Вектор полёта до иконки врага (с небольшим разбросом точки попадания) */
let target=null;
if(typeof combat!=='undefined'&&combat){
target=isPlayerSide?combat.enemies.find(e=>e.hp>0):(combat.allies.find(a=>a.isPlayer&&a.hp>0)||combat.allies.find(a=>a.hp>0));
}
let aimed=false;
if(target){
const tEl=document.querySelector('[data-combat-id="'+target.id+'"]');
const tAv=tEl?tEl.querySelector('.cu-avatar'):null;
const wr=weapon.getBoundingClientRect(),tr=tAv?tAv.getBoundingClientRect():null;
if(wr.width>0&&tr&&tr.width>0){
const jx=(Math.random()*0.3-0.15)*tr.width,jy=(Math.random()*0.3-0.15)*tr.height;
const tx=(tr.left+tr.width/2+jx)-(wr.left+wr.width/2);
const ty=(tr.top+tr.height/2+jy)-(wr.top+wr.height/2);
weapon.style.setProperty('--hit-x',tx.toFixed(1)+'px');
weapon.style.setProperty('--hit-y',ty.toFixed(1)+'px');
if(tEl){tEl.dataset.impactX=jx.toFixed(1);tEl.dataset.impactY=jy.toFixed(1)}
aimed=true;
}
}
if(!aimed){
weapon.style.removeProperty('--hit-x');
weapon.style.removeProperty('--hit-y');
if(target){const tEl=document.querySelector('[data-combat-id="'+target.id+'"]');if(tEl){delete tEl.dataset.impactX;delete tEl.dataset.impactY}}
}
}
void el.offsetWidth;
if(!combat||!el.isConnected)return;
el.classList.add(isPlayerSide?'attacking-right':'attacking-left');
}
function animateAttack(unitId,isPlayerSide){
/* Обратная совместимость: анимация теперь запускается на старте каста через scheduleAttackSwing */
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
if(!el.classList.contains(isPlayerSide?'attacking-right':'attacking-left')){
void el.offsetWidth;
el.classList.add(isPlayerSide?'attacking-right':'attacking-left');
}
}
function unitContactPoint(el,useAim){
const av=el.querySelector('.cu-avatar')||el;
const ur=el.getBoundingClientRect();
const ar=av.getBoundingClientRect();
const haveLayout=ur.width>0&&ar.width>0;
const w=haveLayout?ar.width:120,h=haveLayout?ar.height:120;
const ox=haveLayout?(ar.left-ur.left):0,oy=haveLayout?(ar.top-ur.top):0;
if(useAim&&el.dataset&&el.dataset.impactX!=null&&el.dataset.impactY!=null){
return {x:ox+w/2+Number(el.dataset.impactX),y:oy+h/2+Number(el.dataset.impactY),w,h};
}
return {x:ox+w*(0.28+Math.random()*0.44),y:oy+h*(0.3+Math.random()*0.38),w,h};
}
function spawnImpact(unitId,isCrit){
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
const p=unitContactPoint(el,true);
['cu-impact-ring','cu-impact-core'].forEach(cls=>{
const fx=document.createElement('span');
fx.className='cu-impact '+cls+(isCrit?' crit':'');
fx.style.left=p.x+'px';
fx.style.top=p.y+'px';
el.appendChild(fx);
setTimeout(()=>fx.remove(),480);
});
}
/* Снимает только анимацию атаки (чтобы умерший не замахивался, но импакт/шейк успели проиграться) */
function cancelUnitAttackAnimation(unit){
const id=unit&&unit.id?unit.id:unit;
if(!id)return;
const el=document.querySelector('[data-combat-id="'+id+'"]');
if(el)el.classList.remove('attacking-left','attacking-right');
if(unit&&typeof unit==='object'&&unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
}
/* Снимает анимацию атаки/получения урона с умершего юнита */
function cancelUnitAnimation(unit){
const id=unit&&unit.id?unit.id:unit;
if(!id)return;
const el=document.querySelector('[data-combat-id="'+id+'"]');
if(el)el.classList.remove('attacking-left','attacking-right','hit-shake','hit-flash');
if(unit&&typeof unit==='object'&&unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
}
function clearCombatAnimations(){
document.querySelectorAll('.combat-unit').forEach(el=>{
el.classList.remove('attacking-left','attacking-right','hit-shake','hit-flash');
});
}
/* Бампающая тряска карточки: сила зависит от доли потерянного HP (слабый удар — лёгкий шейк, мощный — сильный) */
function animateHit(unitId,isCrit,hpPct){
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
const pct=Math.max(0,Math.min(1,Number(hpPct)||0));
const shake=Math.min(18,2+pct*95);
el.style.setProperty('--shake',shake.toFixed(1)+'px');
el.style.setProperty('--bump',(1+Math.min(0.09,pct*0.35)).toFixed(3));
el.classList.remove('hit-shake','hit-flash');
void el.offsetWidth;
el.classList.add('hit-shake','hit-flash');
setTimeout(()=>el.classList.remove('hit-shake','hit-flash'),360);
spawnImpact(unitId,isCrit);
}
function spawnDamageNumber(unitId,amount,isCrit,isMiss,isHeal){
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
const p=unitContactPoint(el);
const num=document.createElement('div');
num.className='dmg-float';
if(isCrit)num.classList.add('crit');
if(isMiss)num.classList.add('miss');
if(isHeal)num.classList.add('heal');
num.textContent=isMiss?L('мимо','miss'):((isHeal?'+':'')+amount);
/* Случайное отклонение в сторону + покачивание, чтобы цифры не слипались */
const dir=Math.random()<0.5?-1:1;
const dx=dir*(24+Math.random()*66);
const rot=(Math.random()*10-5);
const dur=isCrit?1150:(940+Math.round(Math.random()*160));
num.style.setProperty('--dx',dx.toFixed(1)+'px');
num.style.setProperty('--rot',rot.toFixed(1)+'deg');
num.style.left=(p.x+(Math.random()*12-6)).toFixed(1)+'px';
num.style.top=(p.y+(Math.random()*14-7)).toFixed(1)+'px';
num.style.animationDuration=dur+'ms';
num.style.animationDelay=(Math.random()*40).toFixed(0)+'ms';
el.appendChild(num);
setTimeout(()=>num.remove(),dur+160);
}
/* ============ NOTIFICATIONS ============ */
function showToast(message,duration){
const container=document.getElementById('toast-container');
if(!container)return;
const toast=document.createElement('div');
toast.className='toast';
toast.textContent=message;
if(typeof applyI18n==='function')applyI18n(toast);
container.appendChild(toast);
const dur=duration||2400;
setTimeout(()=>{toast.style.animation='toastOut .2s ease forwards';setTimeout(()=>toast.remove(),200)},dur);
}
function showModal(title,bodyHtml,actions){
const backdrop=document.getElementById('modal-backdrop');
if(!backdrop)return;
document.getElementById('modal-title').textContent=title;
document.getElementById('modal-body').innerHTML=bodyHtml;
const actionsEl=document.getElementById('modal-actions');
actionsEl.innerHTML='';
(actions||[]).forEach(a=>{
const btn=document.createElement('button');
btn.className=a.primary?'btn':(a.danger?'btn-danger':'btn-secondary');
btn.textContent=a.label;
btn.disabled=!!a.disabled;
btn.onclick=()=>{closeModal();if(a.onClick)setTimeout(()=>a.onClick(),10)};
actionsEl.appendChild(btn);
});
backdrop.style.display='flex';
if(typeof applyI18n==='function')applyI18n(backdrop);
}
function closeModal(){
const backdrop=document.getElementById('modal-backdrop');
if(backdrop)backdrop.style.display='none';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
/* ============ FULLSCREEN ============ */
function toggleFullscreen(){
const el=document.documentElement;
if(!document.fullscreenElement){if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})}
else if(document.exitFullscreen){document.exitFullscreen().catch(()=>{})}
}
let autoFsTried=false;
function tryAutoFullscreen(){
if(autoFsTried)return;
autoFsTried=true;
if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
document.documentElement.requestFullscreen().catch(()=>{});
}
}
document.addEventListener('pointerdown',tryAutoFullscreen,{once:true});