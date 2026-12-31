/* sound/combat-fx.js — боевые анимации, импакты, цифры урона и кэш геометрии. */
/* ============ ANIMATION HELPERS ============ */
/* Геометрия карточек снимается один раз при старте боя/ресайзе, чтобы удары,
   импакты и цифры урона не вызывали синхронный layout внутри rAF-цикла. */
function snapshotRect(r){
if(!r)return null;
const left=Number(r.left)||0,top=Number(r.top)||0,width=Number(r.width)||0,height=Number(r.height)||0;
return {left,top,width,height,right:left+width,bottom:top+height,x:left,y:top};
}
function getCombatUnitEl(unit){
if(!unit||!unit.id)return null;
let el=unit._el;
if(el&&el.isConnected)return el;
el=document.querySelector('[data-combat-id="'+unit.id+'"]');
if(el)unit._el=el;
return el;
}
function cacheCombatGeometry(){
if(typeof combat==='undefined'||!combat)return;
const units=combat.allies.concat(combat.enemies);
for(let i=0;i<units.length;i++){
 const unit=units[i];
 if(!unit||!unit.id)continue;
 const el=getCombatUnitEl(unit);
 if(!el)continue;
 const ur=el.getBoundingClientRect();
 const av=el.querySelector('.cu-avatar');
 const ar=av?av.getBoundingClientRect():ur;
 const wp=el.querySelector('.cu-weapon');
 const geo={
  unit:snapshotRect(ur),
  avatar:snapshotRect(ar),
  weapon:wp?snapshotRect(wp.getBoundingClientRect()):null
 };
 unit._geo=geo;el._geo=geo;
 /* После пересборки DOM (например, призыв адда боссом) возвращаем активный замах на новый узел */
 const sw=unit._swing;
 if(sw&&!sw.done){
  if(sw.anim){try{sw.anim.cancel()}catch(e){}sw.anim=null}
  sw.waapi=false;
  sw.unitEl=el;
  sw.poseEl=sw.kind==='weapon'?el.querySelector('.cu-weapon'):el.querySelector('.cu-body');
  sw._lastTransform=null;
  if(sw.side==='right')el.classList.add('attacking-right');else el.classList.add('attacking-left');
  applyUnitSwingPose(unit,el,(combatNow()-sw.start)/Math.max(1,sw.dur||1));
 }else if(sw&&sw.done){
  sw.unitEl=el;
  sw.poseEl=sw.kind==='weapon'?el.querySelector('.cu-weapon'):el.querySelector('.cu-body');
  const endPose=swingPhasePose(sw,1);
  if(sw.poseEl)sw.poseEl.style.transform=swingTransform(endPose);
 }
}
}
/* Единая rAF-анимация замаха-удара: стартует в момент начала каста и длится ровно его реальное время.
   Поза оружия/тела вычисляется каждый кадр, поэтому нет рывков при смене каста, а удар приходится
   точно на тик урона; следующий замах плавно возвращает оружие из точки удара. */
function swingLerp(a,b,t){return a+(b-a)*t}
function swingLerpPose(a,b,t){return {x:swingLerp(a.x,b.x,t),y:swingLerp(a.y,b.y,t),rot:swingLerp(a.rot,b.rot,t),scale:swingLerp(a.scale,b.scale,t)}}
function swingEaseOutCubic(t){const u=1-t;return 1-u*u*u}
function swingEaseInQuad(t){return t*t}
function swingEaseInOutSine(t){return -(Math.cos(Math.PI*t)-1)/2}
/* Одна непрерывная дуга на весь цикл атаки: 0–70% — плавный отвод от точки прошлого удара
   (или базы для первого удара) сразу к замаху, без остановки в базе; 70–100% — слитный выпад
   с дугой sin² к точке удара. Обе фазы на easeInOutSine: скорость на стыках (0, 70%, 100%) нулевая,
   поэтому нет рывков/ступенек, а удар приходится ровно на p=1 (тик урона). */
const SWING_WINDUP_END=0.7;
function swingPhasePose(sw,p){
 const base=sw.base;
 if(p<SWING_WINDUP_END){
  const t=swingEaseInOutSine(p/SWING_WINDUP_END);
  return swingLerpPose(sw.from||base,sw.pull,t);
 }
 const t=swingEaseInOutSine((p-SWING_WINDUP_END)/(1-SWING_WINDUP_END));
 const pose=swingLerpPose(sw.pull,sw.hit,t);
 if(sw.arc){
  const s=Math.sin(Math.PI*t);
  pose.y-=sw.arc*s*s;
 }
 return pose;
}
function swingTransform(pose){
return 'translate3d('+pose.x.toFixed(2)+'px,'+pose.y.toFixed(2)+'px,0) rotate('+pose.rot.toFixed(2)+'deg) scale('+pose.scale.toFixed(3)+')';
}
/* Ключевые кадры для Web Animations API: сэмплируем кривую фаз с частотой ~60 Гц плюс
   точные границы фаз (0/70%/100%), чтобы композитор вёл transform без участия main-thread rAF.
   Плотная сетка исключает «ломаные» линейные отрезки между редкими кадрами. */
function swingKeyframes(sw){
 const dur=Math.max(1,Number(sw.dur)||1);
 const parts=Math.max(2,Math.ceil(dur/(1000/60)));
 const offsets=[0,SWING_WINDUP_END,1];
 for(let i=1;i<parts;i++)offsets.push(i/parts);
 offsets.sort((a,b)=>a-b);
 const frames=[];let last=-1;
 for(let i=0;i<offsets.length;i++){
  const p=offsets[i];
  const q=Math.round(p*10000)/10000;
  if(q===last)continue;
  last=q;
  frames.push({offset:q,transform:swingTransform(swingPhasePose(sw,p))});
 }
 return frames;
}
function startSwingAnimation(unit,el,sw){
 const poseEl=sw&&sw.poseEl;
 if(!poseEl||typeof poseEl.animate!=='function'){if(sw)sw.waapi=false;return false}
 try{
  if(sw.anim)sw.anim.cancel();
  sw.anim=poseEl.animate(swingKeyframes(sw),{duration:Math.max(1,sw.dur),easing:'linear',fill:'forwards'});
  sw.waapi=true;
  return true;
 }catch(e){
  sw.waapi=false;sw.anim=null;return false;
 }
}
function cancelSwingAnim(unit){
 const sw=unit&&unit._swing;
 if(sw&&sw.anim){try{sw.anim.cancel()}catch(e){}sw.anim=null;sw.waapi=false}
}
function applyUnitSwingPose(unit,el,p){
 const sw=unit&&unit._swing;
 if(!sw)return;
 const clamped=Math.max(0,Math.min(1,p));
 const pose=swingPhasePose(sw,clamped);
 unit._swingPose=pose;
 const poseEl=sw.poseEl||(sw.poseEl=sw.kind==='weapon'?el.querySelector('.cu-weapon'):el.querySelector('.cu-body'));
 if(poseEl){
  const transform=swingTransform(pose);
  if(sw._lastTransform!==transform){sw._lastTransform=transform;poseEl.style.transform=transform;}
 }
 const striking=clamped>=SWING_WINDUP_END&&clamped<1;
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
  if(!sw||sw.done)continue;
  if(unit.hp<=0){cancelSwingAnim(unit);unit._swing=null;unit._swingPose=null;unit._swingKind=null;continue}
  const el=sw.unitEl&&sw.unitEl.isConnected?sw.unitEl:getCombatUnitEl(unit);
  if(!el||!el.isConnected){cancelSwingAnim(unit);unit._swing=null;unit._swingPose=null;unit._swingKind=null;continue}
  if(sw.unitEl!==el||(sw.poseEl&&!sw.poseEl.isConnected)){
   cancelSwingAnim(unit);
   sw.unitEl=el;
   sw.poseEl=sw.kind==='weapon'?el.querySelector('.cu-weapon'):el.querySelector('.cu-body');
   sw._lastTransform=null;
  }
  const p=(now-sw.start)/Math.max(1,sw.dur||1);
  const clamped=Math.max(0,Math.min(1,p));
  if(sw.waapi){
   /* Композиторная WAAPI-анимация двигает transform сама; JS только переключает вспышку выпада. */
   if(clamped>=1){
    sw.done=true;
    const hitTf=swingTransform(sw.hit);
    if(sw.poseEl)sw.poseEl.style.transform=hitTf;
    sw._lastTransform=hitTf;
    if(sw.anim){try{sw.anim.cancel()}catch(e){}sw.anim=null}
    sw.waapi=false;
    if(sw.striking){sw.striking=false;el.classList.remove('swing-striking')}
    unit._swingPose={x:sw.hit.x,y:sw.hit.y,rot:sw.hit.rot,scale:sw.hit.scale};
    continue;
   }
   const striking=clamped>=SWING_WINDUP_END;
   if(striking!==!!sw.striking){sw.striking=striking;el.classList.toggle('swing-striking',striking)}
   continue;
  }
  if(clamped>=1){
   applyUnitSwingPose(unit,el,1);
   sw.done=true;
   continue;
  }
  applyUnitSwingPose(unit,el,clamped);
 }
}
function scheduleAttackSwing(unit,isPlayerSide,durationMs){
 if(!unit||!unit.id)return;
 if(typeof battleMapOnAttackSwing==='function')battleMapOnAttackSwing(unit,isPlayerSide,durationMs);
 const el=getCombatUnitEl(unit);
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
 const geo=unit._geo||null;
 const weapon=el.querySelector('.cu-weapon');
 const prevKind=unit._swingKind;
 const prevSwing=unit._swing;
 let prev=null;
 if(prevSwing&&prevSwing.kind===prevKind){
  const prevP=Math.max(0,Math.min(1,(now-prevSwing.start)/Math.max(1,prevSwing.dur||1)));
  const pp=swingPhasePose(prevSwing,prevP);
  prev={x:pp.x,y:pp.y,rot:pp.rot,scale:pp.scale};
 }
 if(prevSwing&&prevSwing.anim){try{prevSwing.anim.cancel()}catch(e){}prevSwing.anim=null;prevSwing.waapi=false}
 if(weapon){
  const wr=(geo&&geo.weapon)||null;
  const wrW=wr?wr.width:0,wrH=wr?wr.height:0;
  const elW=(geo&&geo.unit)?geo.unit.width:0;
  const w=wrW>0?wrW:Math.max(40,(elW||160)*0.28);
  const h=wrH>0?wrH:w;
  const tEl=target?getCombatUnitEl(target):null;
  const tr=target&&target._geo&&target._geo.avatar?target._geo.avatar:(tEl&&tEl.querySelector('.cu-avatar')?snapshotRect(tEl.querySelector('.cu-avatar').getBoundingClientRect()):null);
  const pullXPct=-dir*(8+Math.random()*6),pullYPct=-(8+Math.random()*5);
  const pullRot=-dir*(34+Math.random()*12),hitRot=dir*(40+Math.random()*22);
  weapon.style.setProperty('--pull-x',pullXPct.toFixed(1)+'%');
  weapon.style.setProperty('--pull-y',pullYPct.toFixed(1)+'%');
  weapon.style.setProperty('--pull-rot',pullRot.toFixed(1)+'deg');
  weapon.style.setProperty('--hit-rot',hitRot.toFixed(1)+'deg');
  let aimed=false,hitX=0,hitY=0;
  if(tr&&tr.width>0&&wr&&wr.width>0){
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
   kind:'weapon',side,unitEl:el,poseEl:weapon,start:now,dur,
   base:{x:0,y:0,rot:-8,scale:1},
   pull:{x:pullXPct/100*w,y:pullYPct/100*h,rot:pullRot,scale:1.13},
   hit:{x:hitX,y:hitY,rot:hitRot,scale:1.24},
   from:prevKind==='weapon'?prev:null,
   arc:h*0.14,striking:false,done:false,_lastTransform:null
  };
 }else{
  const ur=(geo&&geo.unit)||(el.getBoundingClientRect?snapshotRect(el.getBoundingClientRect()):null);
  const w=ur&&ur.width>0?ur.width:120;
  const bodyEl=el.querySelector('.cu-body')||el;
  unit._swingKind='body';
  unit._swing={
   kind:'body',side,unitEl:el,poseEl:bodyEl,start:now,dur,
   base:{x:0,y:0,rot:0,scale:1},
   pull:{x:-dir*w*(0.055+Math.random()*0.015),y:w*0.012,rot:-dir*(3+Math.random()*2),scale:0.975},
   hit:{x:dir*w*(0.075+Math.random()*0.02),y:-w*0.018,rot:dir*(3.5+Math.random()*2),scale:1.05},
   from:prevKind==='body'?prev:null,
   arc:w*0.025,striking:false,done:false,_lastTransform:null
  };
 }
 if(typeof combat==='undefined'||!combat||!el.isConnected)return;
 el.classList.add(isPlayerSide?'attacking-right':'attacking-left');
 applyUnitSwingPose(unit,el,0);
 startSwingAnimation(unit,el,unit._swing);
}
function unitContactPoint(el,useAim){
const av=el.querySelector('.cu-avatar')||el;
const geo=el._geo;
let ur=geo&&geo.unit?geo.unit:null;
let ar=geo&&geo.avatar?geo.avatar:null;
if(!ur)ur=snapshotRect(el.getBoundingClientRect());
if(!ar)ar=snapshotRect(av.getBoundingClientRect());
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
const frag=document.createDocumentFragment();
['cu-impact-ring','cu-impact-core'].forEach(cls=>{
const fx=document.createElement('span');
fx.className='cu-impact '+cls+(isCrit?' crit':'');
fx.style.left=p.x+'px';
fx.style.top=p.y+'px';
frag.appendChild(fx);
setTimeout(()=>fx.remove(),480);
});
el.appendChild(frag);
}
function resetCombatUnitTransforms(el){
if(!el)return;
const w=el.querySelector('.cu-weapon');if(w)w.style.transform='';
const b=el.querySelector('.cu-body');if(b)b.style.transform='';
}
/* Снимает только анимацию атаки (чтобы умерший не замахивался, но импакт/шейк успели проиграться) */
function cancelUnitAttackAnimation(unit){
cancelSwingAnim(unit);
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
cancelSwingAnim(unit);
const id=unit&&unit.id?unit.id:unit;
if(!id)return;
const el=document.querySelector('[data-combat-id="'+id+'"]');
if(el){el.classList.remove('attacking-left','attacking-right','swing-striking','hit-shake','hit-flash','hit-alt');el._hitAlt=false;if(el._hitTimer){clearTimeout(el._hitTimer);el._hitTimer=null}resetCombatUnitTransforms(el)}
if(unit&&typeof unit==='object'){
 if(unit._animTimer){clearTimeout(unit._animTimer);unit._animTimer=null}
 unit._swing=null;unit._swingPose=null;unit._swingKind=null;
}
}
function clearCombatAnimations(){
if(typeof battleMapStop==='function')battleMapStop();
if(typeof combat!=='undefined'&&combat){
combat.allies.concat(combat.enemies).forEach(u=>cancelSwingAnim(u));
}
const castFillEl=document.getElementById('combat-cast-fill');
if(castFillEl&&castFillEl._castAnim){try{castFillEl._castAnim.cancel()}catch(e){}castFillEl._castAnim=null;castFillEl._castPending=null}
document.querySelectorAll('.combat-unit').forEach(el=>{
el.classList.remove('attacking-left','attacking-right','swing-striking','hit-shake','hit-flash','hit-alt');
el._hitAlt=false;
if(el._hitTimer){clearTimeout(el._hitTimer);el._hitTimer=null}
resetCombatUnitTransforms(el);
});
if(typeof combat!=='undefined'&&combat){
combat.allies.concat(combat.enemies).forEach(u=>{u._swing=null;u._swingPose=null;u._swingKind=null});
}
}
/* Бампающая тряска карточки: сила зависит от доли потерянного HP (слабый удар — лёгкий шейк, мощный — сильный).
   Без принудительного reflow: переключаем alt-имя анимации, чтобы повторный удар гарантированно перезапускал её. */
function animateHit(unitId,isCrit,hpPct){
if(typeof battleMapOnHit==='function')battleMapOnHit(unitId,isCrit,hpPct);
const el=document.querySelector('[data-combat-id="'+unitId+'"]');
if(!el)return;
const pct=Math.max(0,Math.min(1,Number(hpPct)||0));
const shake=Math.min(18,2+pct*95);
el.style.setProperty('--shake',shake.toFixed(1)+'px');
el.style.setProperty('--bump',(1+Math.min(0.09,pct*0.35)).toFixed(3));
const alt=!el._hitAlt;
el._hitAlt=alt;
el.classList.toggle('hit-alt',alt);
el.classList.add('hit-shake','hit-flash');
if(el._hitTimer)clearTimeout(el._hitTimer);
el._hitTimer=setTimeout(()=>{
 el._hitTimer=null;
 el.classList.remove('hit-shake','hit-flash','hit-alt');
 el._hitAlt=false;
},360);
spawnImpact(unitId,isCrit);
}
function spawnDamageNumber(unitId,amount,isCrit,isMiss,isHeal){
if(typeof battleMapOnDamage==='function')battleMapOnDamage(unitId,amount,isCrit,isMiss,isHeal);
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
