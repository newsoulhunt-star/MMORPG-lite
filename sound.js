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
/* Единая rAF-анимация замаха-удара: стартует в момент начала каста и длится ровно его реальное время.
   Поза оружия/тела вычисляется каждый кадр, поэтому нет рывков при смене каста, а удар приходится
   точно на тик урона; следующий замах плавно возвращает оружие из точки удара. */
function swingLerp(a,b,t){return a+(b-a)*t}
function swingLerpPose(a,b,t){return {x:swingLerp(a.x,b.x,t),y:swingLerp(a.y,b.y,t),rot:swingLerp(a.rot,b.rot,t),scale:swingLerp(a.scale,b.scale,t)}}
function swingEaseOutCubic(t){const u=1-t;return 1-u*u*u}
function swingEaseInQuad(t){return t*t}
function swingEaseInOutSine(t){return -(Math.cos(Math.PI*t)-1)/2}
function swingPhasePose(sw,p){
 const RECOVER=0.14,WINDUP_END=0.78;
 const base=sw.base;
 if(p<RECOVER){
  const t=sw.from?swingEaseOutCubic(p/RECOVER):1;
  return swingLerpPose(sw.from||base,base,t);
 }
 if(p<WINDUP_END){
  const t=swingEaseInOutSine((p-RECOVER)/(WINDUP_END-RECOVER));
  return swingLerpPose(base,sw.pull,t);
 }
 const t=swingEaseInQuad((p-WINDUP_END)/(1-WINDUP_END));
 const pose=swingLerpPose(sw.pull,sw.hit,t);
 if(sw.arc){
  const s=Math.sin(Math.PI*t);
  pose.y-=sw.arc*s;
 }
 return pose;
}
function applyUnitSwingPose(unit,el,p){
 const sw=unit&&unit._swing;
 if(!sw||!el)return;
 const dur=Math.max(1,sw.dur||1);
 const clamped=Math.max(0,Math.min(1,p));
 const pose=swingPhasePose(sw,clamped);
 unit._swingPose=pose;
 const transform='translate('+pose.x.toFixed(2)+'px,'+pose.y.toFixed(2)+'px) rotate('+pose.rot.toFixed(2)+'deg) scale('+pose.scale.toFixed(3)+')';
 const targetEl=sw.kind==='weapon'?el.querySelector('.cu-weapon'):el.querySelector('.cu-body');
 if(targetEl)targetEl.style.transform=transform;
 const striking=clamped>=(sw.kind==='weapon'?0.78:0.82)&&clamped<1;
 if(striking!==!!sw.striking){
  sw.striking=striking;
  el.classList.toggle('swing-striking',striking);
 }
}
function updateCombatAnimations(now){
 if(typeof combat==='undefined'||!combat)return;
 const units=combat.allies.concat(combat.enemies);
 for(let i=0;i<units.length;i++){
  const unit=units[i];
  const sw=unit&&unit._swing;
  if(!sw)continue;
  if(unit.hp<=0){unit._swing=null;unit._swingPose=null;unit._swingKind=null;continue}
  const el=document.querySelector('[data-combat-id="'+unit.id+'"]');
  if(!el||!el.isConnected){unit._swing=null;unit._swingPose=null;unit._swingKind=null;continue}
  const p=(now-sw.start)/Math.max(1,sw.dur||1);
  applyUnitSwingPose(unit,el,p);
 }
}
function scheduleAttackSwing(unit,isPlayerSide,durationMs){
 if(!unit||!unit.id)return;
 const el=document.querySelector('[data-combat-id="'+unit.id+'"]');
 if(!el)return;
 if(unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
 const dur=Math.max(80,durationMs||0);
 const side=isPlayerSide?'right':'left';
 const dir=isPlayerSide?1:-1;
 el.style.setProperty('--atk-dur',dur+'ms');
 el.classList.remove('attacking-left','attacking-right','swing-striking');
 const now=combatNow();
 let target=null;
 if(typeof combat!=='undefined'&&combat){
  target=isPlayerSide?combat.enemies.find(e=>e.hp>0):(combat.allies.find(a=>a.isPlayer&&a.hp>0)||combat.allies.find(a=>a.hp>0));
 }
 const weapon=el.querySelector('.cu-weapon');
 const prevKind=unit._swingKind;
 const prev=unit._swingPose?{x:unit._swingPose.x,y:unit._swingPose.y,rot:unit._swingPose.rot,scale:unit._swingPose.scale}:null;
 if(weapon){
  const wr=weapon.getBoundingClientRect();
  const tEl=target?document.querySelector('[data-combat-id="'+target.id+'"]'):null;
  const tAv=tEl?tEl.querySelector('.cu-avatar'):null;
  const tr=tAv?tAv.getBoundingClientRect():null;
  const elW=el.getBoundingClientRect().width;
  const w=wr.width>0?wr.width:Math.max(40,(elW||160)*0.28);
  const h=wr.height>0?wr.height:w;
  const pullXPct=-dir*(8+Math.random()*6),pullYPct=-(8+Math.random()*5);
  const pullRot=-dir*(34+Math.random()*12),hitRot=dir*(40+Math.random()*22);
  weapon.style.setProperty('--pull-x',pullXPct.toFixed(1)+'%');
  weapon.style.setProperty('--pull-y',pullYPct.toFixed(1)+'%');
  weapon.style.setProperty('--pull-rot',pullRot.toFixed(1)+'deg');
  weapon.style.setProperty('--hit-rot',hitRot.toFixed(1)+'deg');
  let aimed=false,hitX=0,hitY=0;
  if(tr&&tr.width>0&&wr.width>0){
   const jx=(Math.random()*0.3-0.15)*tr.width,jy=(Math.random()*0.3-0.15)*tr.height;
   hitX=(tr.left+tr.width/2+jx)-(wr.left+wr.width/2);
   hitY=(tr.top+tr.height/2+jy)-(wr.top+wr.height/2);
   if(tEl){tEl.dataset.impactX=jx.toFixed(1);tEl.dataset.impactY=jy.toFixed(1)}
   aimed=true;
  }
  if(aimed){
   weapon.style.setProperty('--hit-x',hitX.toFixed(1)+'px');
   weapon.style.setProperty('--hit-y',hitY.toFixed(1)+'px');
  }else{
   weapon.style.removeProperty('--hit-x');
   weapon.style.removeProperty('--hit-y');
   if(tEl){delete tEl.dataset.impactX;delete tEl.dataset.impactY}
   hitX=dir*w*1.8;hitY=h*1.1;
  }
  unit._swingKind='weapon';
  unit._swing={
   kind:'weapon',start:now,dur,
   base:{x:0,y:0,rot:-8,scale:1},
   pull:{x:pullXPct/100*w,y:pullYPct/100*h,rot:pullRot,scale:1.13},
   hit:{x:hitX,y:hitY,rot:hitRot,scale:1.24},
   from:prevKind==='weapon'?prev:null,
   arc:h*0.14,striking:false
  };
 }else{
  const ur=el.getBoundingClientRect();
  const w=ur.width>0?ur.width:120;
  unit._swingKind='body';
  unit._swing={
   kind:'body',start:now,dur,
   base:{x:0,y:0,rot:0,scale:1},
   pull:{x:-dir*w*(0.055+Math.random()*0.015),y:w*0.01,rot:-dir*(3+Math.random()*2),scale:0.975},
   hit:{x:dir*w*(0.07+Math.random()*0.02),y:-w*0.01,rot:dir*(3+Math.random()*2),scale:1.035},
   from:prevKind==='body'?prev:null,
   arc:0,striking:false
  };
 }
 void el.offsetWidth;
 if(typeof combat==='undefined'||!combat||!el.isConnected)return;
 el.classList.add(isPlayerSide?'attacking-right':'attacking-left');
 applyUnitSwingPose(unit,el,0);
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
function resetCombatUnitTransforms(el){
if(!el)return;
const w=el.querySelector('.cu-weapon');if(w)w.style.transform='';
const b=el.querySelector('.cu-body');if(b)b.style.transform='';
}
/* Снимает только анимацию атаки (чтобы умерший не замахивался, но импакт/шейк успели проиграться) */
function cancelUnitAttackAnimation(unit){
const id=unit&&unit.id?unit.id:unit;
if(!id)return;
const el=document.querySelector('[data-combat-id="'+id+'"]');
if(el){el.classList.remove('attacking-left','attacking-right','swing-striking');resetCombatUnitTransforms(el)}
if(unit&&typeof unit==='object'){
 if(unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
 unit._swing=null;unit._swingPose=null;unit._swingKind=null;
}
}
/* Снимает анимацию атаки/получения урона с умершего юнита */
function cancelUnitAnimation(unit){
const id=unit&&unit.id?unit.id:unit;
if(!id)return;
const el=document.querySelector('[data-combat-id="'+id+'"]');
if(el){el.classList.remove('attacking-left','attacking-right','swing-striking','hit-shake','hit-flash');resetCombatUnitTransforms(el)}
if(unit&&typeof unit==='object'){
 if(unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
 unit._swing=null;unit._swingPose=null;unit._swingKind=null;
}
}
function clearCombatAnimations(){
document.querySelectorAll('.combat-unit').forEach(el=>{
el.classList.remove('attacking-left','attacking-right','swing-striking','hit-shake','hit-flash');
resetCombatUnitTransforms(el);
});
if(typeof combat!=='undefined'&&combat){
combat.allies.concat(combat.enemies).forEach(u=>{u._swing=null;u._swingPose=null;u._swingKind=null});
}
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
if(el._hitTimer)clearTimeout(el._hitTimer);
el._hitTimer=setTimeout(()=>{el._hitTimer=null;el.classList.remove('hit-shake','hit-flash')},360);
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
function showToast(message,duration,type){
const container=document.getElementById('toast-container');
if(!container)return;
if(typeof duration==='string'){type=duration;duration=0}
const toast=document.createElement('div');
toast.className='toast'+(type?' toast-'+type:'');
toast.textContent=message;
if(typeof applyI18n==='function')applyI18n(toast);
container.appendChild(toast);
const dur=duration||2400;
setTimeout(()=>{toast.style.animation='toastOut .2s ease forwards';setTimeout(()=>toast.remove(),200)},dur);
}
function showModal(title,bodyHtml,actions,options){
const backdrop=document.getElementById('modal-backdrop');
if(!backdrop)return;
const win=backdrop.querySelector('.modal-window');
if(win)win.className='modal-window'+(options&&options.className?' '+options.className:'');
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