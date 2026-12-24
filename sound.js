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
document.addEventListener('pointerdown',()=>{initAudio();ensureAudioOnGesture();if(!soundMuted&&isAuthMusicScreen())startMenuMusic()},{once:false});
document.addEventListener('keydown',()=>{initAudio();ensureAudioOnGesture();if(!soundMuted&&isAuthMusicScreen())startMenuMusic()},{once:false});
function toggleMute(){
soundMuted=!soundMuted;
try{localStorage.setItem('rpg_muted',soundMuted?'1':'0')}catch(e){}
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
/* ============ MENU MUSIC (оригинальная процедурная тема, WebAudio) ============ */
let menuMusicTimer=null;
let menuMusicBus=null;
let menuMusicNodes=[];
let menuMusicPlaying=false;
const MENU_BPM=68;
const MENU_CHORDS=[
[45,52,57,60,64], /* Am */
[41,48,53,57,60], /* F */
[48,55,60,64,67], /* C */
[43,50,55,59,62], /* G */
[45,52,57,60,64], /* Am */
[41,48,53,57,60], /* F */
[38,45,50,53,57], /* Dm */
[40,47,52,55,59]  /* Em */
];
/* Оригинальная мелодия (MIDI, длительность в долях): спокойный флейтовый напев в ля-миноре */
const MENU_MELODY=[
[[76,2],[74,1],[72,1]],
[[72,2],[69,1],[72,1]],
[[76,1.5],[74,0.5],[72,1],[67,1]],
[[74,2],[71,1],[74,1]],
[[76,1],[79,1],[76,2]],
[[77,1.5],[76,0.5],[72,2]],
[[74,1],[77,1],[81,1],[79,1]],
[[76,2],[71,1],[76,1]]
];
function isAuthMusicScreen(){return typeof currentScreen!=='undefined'&&(currentScreen==='login'||currentScreen==='creation')}
function musicFreq(midi){return 440*Math.pow(2,(midi-69)/12)}
function musicNoteStart(start){return Math.max(start,audioCtx?audioCtx.currentTime:0)}
function musicPad(midi,start,dur,vol,isBass){
if(!audioCtx||!menuMusicBus)return;
try{
 const now=musicNoteStart(start),f=musicFreq(midi);
 const filter=audioCtx.createBiquadFilter();
 filter.type='lowpass';filter.frequency.setValueAtTime(isBass?260:820,now);filter.Q.value=0.4;
 const g=audioCtx.createGain();
 const o1=audioCtx.createOscillator(),o2=audioCtx.createOscillator();
 o1.type=isBass?'triangle':'sawtooth';o2.type='triangle';
 o1.frequency.setValueAtTime(f*0.997,now);o2.frequency.setValueAtTime(f*1.003,now);
 const peak=Math.max(0.0002,vol);
 g.gain.setValueAtTime(0.0001,now);
 g.gain.exponentialRampToValueAtTime(peak,now+Math.min(1.3,dur*0.35));
 g.gain.setValueAtTime(peak,now+Math.max(0.2,dur*0.65));
 g.gain.exponentialRampToValueAtTime(0.0001,now+dur);
 o1.connect(filter);o2.connect(filter);filter.connect(g);g.connect(menuMusicBus);
 o1.start(now);o2.start(now);o1.stop(now+dur+0.05);o2.stop(now+dur+0.05);
}catch(e){}
}
function musicHarp(midi,start,dur,vol){
if(!audioCtx||!menuMusicBus)return;
try{
 const now=musicNoteStart(start),f=musicFreq(midi);
 const o=audioCtx.createOscillator(),o2=audioCtx.createOscillator();
 o.type='triangle';o2.type='sine';
 o.frequency.setValueAtTime(f,now);o2.frequency.setValueAtTime(f*2,now);
 const g=audioCtx.createGain(),g2=audioCtx.createGain();
 g.gain.setValueAtTime(0.0001,now);
 g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),now+0.012);
 g.gain.exponentialRampToValueAtTime(0.0001,now+dur);
 g2.gain.value=0.18;o2.connect(g2);g2.connect(g);o.connect(g);g.connect(menuMusicBus);
 o.start(now);o2.start(now);o.stop(now+dur+0.05);o2.stop(now+dur+0.05);
}catch(e){}
}
function musicFlute(midi,start,dur,vol){
if(!audioCtx||!menuMusicBus)return;
try{
 const now=musicNoteStart(start),f=musicFreq(midi);
 const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(1900,now);
 const g=audioCtx.createGain();
 const o1=audioCtx.createOscillator(),o2=audioCtx.createOscillator();
 o1.type='sine';o2.type='triangle';
 o1.frequency.setValueAtTime(f,now);o2.frequency.setValueAtTime(f*1.002,now);
 const lfo=audioCtx.createOscillator(),lfoGain=audioCtx.createGain();
 lfo.frequency.setValueAtTime(4.7,now);lfoGain.gain.setValueAtTime(2.2,now);
 lfo.connect(lfoGain);lfoGain.connect(o1.frequency);lfoGain.connect(o2.frequency);
 const peak=Math.max(0.0002,vol),attack=Math.min(0.18,dur*0.25),release=Math.min(0.45,dur*0.3);
 g.gain.setValueAtTime(0.0001,now);
 g.gain.exponentialRampToValueAtTime(peak,now+attack);
 g.gain.setValueAtTime(peak,Math.max(now+attack,now+dur-release));
 g.gain.exponentialRampToValueAtTime(0.0001,now+dur);
 o1.connect(filter);o2.connect(filter);filter.connect(g);g.connect(menuMusicBus);
 o1.start(now);o2.start(now);lfo.start(now);
 const end=now+dur+0.05;o1.stop(end);o2.stop(end);lfo.stop(end);
}catch(e){}
}
function scheduleMenuPhrase(){
if(!audioCtx||!menuMusicBus||!menuMusicPlaying)return;
const beat=60/MENU_BPM,bar=beat*4,t0=audioCtx.currentTime+0.08;
MENU_CHORDS.forEach((ch,i)=>{
 const start=t0+i*bar;
 ch.forEach((m,idx)=>musicPad(m,start,bar*0.98,idx===0?0.035:0.028));
 musicPad(ch[0]-12,start,bar,0.065,true);
 const arp=[ch[0]+12,ch[1]+12,ch[2]+12,ch[3]+12,ch[4]+12,ch[3]+12,ch[2]+12,ch[1]+12];
 for(let j=0;j<8;j++){
  if(j===3||j===7)continue;
  musicHarp(arp[j],start+j*(bar/8),0.66,0.085);
 }
 let mt=start;
 (MENU_MELODY[i]||[]).forEach(pair=>{
  musicFlute(pair[0],mt,pair[1]*beat*0.95,0.072);
  mt+=pair[1]*beat;
 });
});
const loopMs=Math.max(500,(t0+MENU_CHORDS.length*bar-audioCtx.currentTime-0.6)*1000);
menuMusicTimer=setTimeout(()=>{
 menuMusicTimer=null;
 if(menuMusicPlaying&&!soundMuted&&isAuthMusicScreen())scheduleMenuPhrase();
 else menuMusicPlaying=false;
},loopMs);
}
function startMenuMusic(){
if(menuMusicPlaying||soundMuted)return;
initAudio();
if(!audioCtx)return;
ensureAudioOnGesture();
if(audioCtx.state==='suspended'){
 try{audioCtx.resume().then(()=>{if(!soundMuted&&isAuthMusicScreen())startMenuMusic()}).catch(()=>{})}catch(e){}
 return;
}
try{
 const bus=audioCtx.createGain();
 const delay=audioCtx.createDelay(1);
 const wet=audioCtx.createGain();
 bus.gain.setValueAtTime(0.0001,audioCtx.currentTime);
 bus.gain.exponentialRampToValueAtTime(0.115,audioCtx.currentTime+1.2);
 delay.delayTime.setValueAtTime(0.37,audioCtx.currentTime);
 wet.gain.value=0.22;
 bus.connect(audioCtx.destination);
 bus.connect(delay);delay.connect(wet);wet.connect(audioCtx.destination);
 menuMusicBus=bus;menuMusicNodes=[bus,delay,wet];
 menuMusicPlaying=true;
 scheduleMenuPhrase();
}catch(e){menuMusicBus=null;menuMusicNodes=[];menuMusicPlaying=false}
}
function stopMenuMusic(){
if(menuMusicTimer){clearTimeout(menuMusicTimer);menuMusicTimer=null}
menuMusicPlaying=false;
const nodes=menuMusicNodes,bus=menuMusicBus;
menuMusicBus=null;menuMusicNodes=[];
if(!nodes.length)return;
if(bus&&audioCtx){
 try{
  const now=audioCtx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(Math.max(0.0001,bus.gain.value),now);
  bus.gain.exponentialRampToValueAtTime(0.0001,now+0.35);
 }catch(e){}
}
setTimeout(()=>{nodes.forEach(n=>{try{n.disconnect()}catch(e){}})},420);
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