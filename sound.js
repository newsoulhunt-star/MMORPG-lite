/* ============ SOUND SYSTEM ============ */
let audioCtx=null;
let soundMuted=false;
try{soundMuted=localStorage.getItem('rpg_muted')==='1'}catch(e){}
function initAudio(){
if(audioCtx)return;
try{audioCtx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){audioCtx=null}
}
function ensureAudioOnGesture(){
if(audioCtx&&audioCtx.state==='suspended'){audioCtx.resume().catch(()=>{})}
}
document.addEventListener('pointerdown',()=>{initAudio();ensureAudioOnGesture()},{once:false});
function toggleMute(){
soundMuted=!soundMuted;
try{localStorage.setItem('rpg_muted',soundMuted?'1':'0')}catch(e){}
updateMuteIcon();
if(!soundMuted)showToast('Звук включён');
else showToast('Звук выключен');
}
function updateMuteIcon(){
const btn=document.getElementById('btn-mute');
if(btn){
btn.textContent=soundMuted?'🔇':'🔊';
btn.classList.toggle('muted',soundMuted);
}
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
function unitContactPoint(el){
const av=el.querySelector('.cu-avatar')||el;
const ur=el.getBoundingClientRect();
const ar=av.getBoundingClientRect();
const haveLayout=ur.width>0&&ar.width>0;
const w=haveLayout?ar.width:120,h=haveLayout?ar.height:120;
const ox=haveLayout?(ar.left-ur.left):0,oy=haveLayout?(ar.top-ur.top):0;
return {x:ox+w*(0.28+Math.random()*0.44),y:oy+h*(0.3+Math.random()*0.38),w,h};
}
function spawnImpact(unitId,isCrit){
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
const p=unitContactPoint(el);
['cu-impact-ring','cu-impact-core'].forEach(cls=>{
const fx=document.createElement('span');
fx.className='cu-impact '+cls+(isCrit?' crit':'');
fx.style.left=p.x+'px';
fx.style.top=p.y+'px';
el.appendChild(fx);
setTimeout(()=>fx.remove(),480);
});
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
function animateHit(unitId,isCrit){
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
el.classList.remove('hit-shake','hit-flash');
void el.offsetWidth;
el.classList.add('hit-shake','hit-flash');
setTimeout(()=>el.classList.remove('hit-shake','hit-flash'),330);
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
num.textContent=isMiss?'мимо':((isHeal?'+':'')+amount);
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