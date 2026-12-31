/* combat/battle-map.js — интерактивная top-down canvas-арена: юниты, движение, дальности, снаряды и цифры. */
/* ============ BATTLE ARENA (CANVAS) ============ */
const BATTLE_MAP_RADIUS=24;
const BATTLE_MAP_ZOOM=2/3;
const BATTLE_MAP_MELEE_RANGE=Math.round(BATTLE_MAP_RADIUS*2.25);
const BATTLE_MAP_RANGED_RANGE=Math.round(BATTLE_MAP_RADIUS*4);
const BATTLE_MAP_AGGRO_RANGE=Math.round(BATTLE_MAP_RADIUS*2);
const BATTLE_MAP_LEASH_RANGE=Math.round(BATTLE_MAP_RADIUS*6);
const BATTLE_MAP_SPEED_PLAYER=127.5;
const BATTLE_MAP_SPEED_AUTO=137.5;
const BATTLE_MAP_MOB_SPEED_BOSS=41;
const BATTLE_MAP_MOB_SPEED_FAST=46;
const BATTLE_MAP_MOB_SPEED_NORMAL=32;
const BATTLE_MAP_SPEED_ROAM=16;
const BATTLE_MAP_APPROACH_MARGIN=8;
const battleMap={
 canvas:null,ctx:null,wrap:null,width:540,height:690,cssWidth:360,cssHeight:460,dpr:1,zoom:BATTLE_MAP_ZOOM,
 bound:false,canvasW:0,canvasH:0,
 combatRef:null,
 playerToken:null,allyTokens:[],mobs:[],reserves:[],
 projectiles:[],effects:[],floats:[],
 selectedTargetId:null,
 moveTarget:null,
 dragPointerId:null,
 joystick:{x:0,y:0,active:false,pointerId:null},
 attackHeld:false,
 pendingManualAction:null,
 pendingUltimate:null,
 auto:true,
 time:0,lastFrame:0,frameSeen:false,
 rngState:0x5f3759df,idSeq:1,
 autoBtn:null,attackBtn:null,joystickEl:null,joystickKnob:null,targetInfoEl:null,
 _targetText:''
};
function battleMapRand(){
 battleMap.rngState=(Math.imul(battleMap.rngState,1664525)+1013904223)>>>0;
 return battleMap.rngState/4294967296;
}
function battleMapTemplateRange(template){
 if(!template)return BATTLE_MAP_MELEE_RANGE;
 if(typeof template.weaponType==='string'&&template.weaponType)return getWeaponAttackRange(template.weaponType);
 if(template.weaponSound==='spell_cast'||template.archetype==='caster')return BATTLE_MAP_RANGED_RANGE;
 return BATTLE_MAP_MELEE_RANGE;
}
function getMobAttackRange(template){
 return Math.max(10,Math.round(battleMapTemplateRange(template)));
}
function getWeaponAttackRange(item){
 let type='';
 if(typeof item==='string'){
  type=String(item).trim().toLowerCase();
  if(typeof getWeaponType==='function'){
   const mapped=getWeaponType(type);
   if(mapped)type=String(mapped).toLowerCase();
  }
 }else if(item&&typeof item==='object'){
  const mapped=typeof getWeaponType==='function'?getWeaponType(item):item.weaponType;
  type=String(mapped||item.weaponType||'').trim().toLowerCase();
 }
 if(type==='crossbow'||type==='arbalest'||type==='heavy_crossbow')return BATTLE_MAP_RANGED_RANGE;
 if(type==='bow'||type==='longbow'||type==='shortbow')return BATTLE_MAP_RANGED_RANGE;
 if(type==='magic'||type==='staff'||type==='book'||type==='sphere'||type==='spellbook'||type==='wand'||type==='rod'||type==='orb'||type==='scepter')return BATTLE_MAP_RANGED_RANGE;
 return BATTLE_MAP_MELEE_RANGE;
}
function battleMapUnitRange(unit){
 if(!unit)return BATTLE_MAP_MELEE_RANGE;
 if(unit.isPlayer){
  const eq=(typeof state!=='undefined'&&state&&state.equipped)?state.equipped.weapon1:null;
  const r=getWeaponAttackRange(eq);
  unit.attackRange=r;
  if(unit.aggroRange==null)unit.aggroRange=BATTLE_MAP_AGGRO_RANGE;
  return r;
 }
 if(unit.attackRange==null)unit.attackRange=BATTLE_MAP_MELEE_RANGE;
 if(unit.aggroRange==null)unit.aggroRange=BATTLE_MAP_AGGRO_RANGE;
 return unit.attackRange;
}
function battleMapUnitAggro(unit){
 if(!unit)return BATTLE_MAP_AGGRO_RANGE;
 if(unit.aggroRange==null)unit.aggroRange=BATTLE_MAP_AGGRO_RANGE;
 return unit.aggroRange;
}
function battleMapSkillIsSupport(sk){
 if(!sk)return false;
 const t=String(sk.type||'').toLowerCase();
 if(t==='block'||t==='evade'||t==='guard'||t==='buff'||t==='heal'||t==='defense')return true;
 const id=String(sk.id||'').toLowerCase();
 if(id==='w_wall'||id==='m_barrier'||id==='hh_smoke'||id==='gl_iron_stance'||id==='po_vault_smoke'||id==='shield_wall')return true;
 const nm=String(sk.name||'').toLowerCase();
 if(nm.indexOf('щитовая стена')>=0||nm.indexOf('shield wall')>=0)return true;
 if(sk.healBase&&!sk.baseMult&&!sk.dot&&!sk.debuff&&!sk.trapDurationMs&&!sk.mark&&!sk.consumeMark)return true;
 return false;
}
function battleMapSkillRange(sk,player){
 if(battleMapSkillIsSupport(sk))return Infinity;
 const school=typeof getSkillSchool==='function'?getSkillSchool(sk):'phys';
 if(school==='magic')return BATTLE_MAP_RANGED_RANGE;
 if(player){
  const r=battleMapUnitRange(player);
  if(r>=BATTLE_MAP_RANGED_RANGE)return BATTLE_MAP_RANGED_RANGE;
 }
 return BATTLE_MAP_MELEE_RANGE;
}
function battleMapCastTargetToken(){
 if(!battleMap.playerToken)return null;
 if(isManualCombat()){
  const sel=battleMapSelectedToken();
  if(sel&&sel.unit&&sel.unit.hp>0)return sel;
 }
 return battleMapNearestEnemyToken();
}
function battleMapCanCastSkill(sk,player){
 const range=battleMapSkillRange(sk,player);
 if(!isFinite(range))return true;
 const target=battleMapCastTargetToken();
 if(!target||!battleMap.playerToken)return true;
 return battleMap.distance(battleMap.playerToken.x,battleMap.playerToken.y,target.x,target.y)<=range+0.0001;
}
function battleMapAttackKind(unit){
 if(!unit)return 'melee';
 if(unit.isPlayer){
  const eq=(typeof state!=='undefined'&&state&&state.equipped)?state.equipped.weapon1:null;
  let wt='';
  if(eq&&typeof eq==='object'){
   wt=String((typeof getWeaponType==='function'?getWeaponType(eq):eq.weaponType)||'').toLowerCase();
  }
  if(wt==='bow'||wt==='longbow'||wt==='shortbow'||wt==='crossbow'||wt==='arbalest')return 'arrow';
  if(wt==='magic'||wt==='staff'||wt==='book'||wt==='sphere'||wt==='spellbook'||wt==='wand'||wt==='rod'||wt==='orb'||wt==='scepter')return 'orb';
  return battleMapUnitRange(unit)>=BATTLE_MAP_RANGED_RANGE?'orb':'melee';
 }
 if(unit.weaponSound==='spell_cast'||battleMapUnitRange(unit)>=BATTLE_MAP_RANGED_RANGE)return 'orb';
 return 'melee';
}
function isManualCombat(){
 return !!(typeof combat!=='undefined'&&combat&&combat.autoMode===false);
}
function battleMapCanvasSize(){
 const c=battleMap.canvas,w=battleMap.wrap;
 let width=0,height=0;
 if(c&&c.getBoundingClientRect){const r=c.getBoundingClientRect();width=r.width||0;height=r.height||0}
 if((!width||!height)&&w&&w.getBoundingClientRect){const r=w.getBoundingClientRect();width=r.width||width;height=r.height||height}
 if(c&&c.clientWidth){width=c.clientWidth;height=c.clientHeight}
 if(!width||!height){
  const parent=c&&c.parentElement;
  if(parent&&parent.clientWidth){width=parent.clientWidth;height=parent.clientHeight}
 }
 if(!width||!height){width=360;height=460}
 return {width:Math.max(180,Math.round(width)),height:Math.max(220,Math.round(height))};
}
function battleMapResize(){
 const c=battleMap.canvas;
 if(!c)return;
 const oldW=battleMap.width||1,oldH=battleMap.height||1;
 const sz=battleMapCanvasSize();
 const cssW=sz.width,cssH=sz.height;
 const W=Math.max(180,Math.round(cssW/BATTLE_MAP_ZOOM)),H=Math.max(220,Math.round(cssH/BATTLE_MAP_ZOOM));
 const dpr=Math.max(1,Math.min(2,(typeof window!=='undefined'&&window.devicePixelRatio)||1));
 const bw=Math.round(cssW*dpr),bh=Math.round(cssH*dpr);
 if(c.width!==bw||c.height!==bh){
  c.width=bw;
  c.height=bh;
 }
 battleMap.width=W;battleMap.height=H;battleMap.dpr=dpr;
 battleMap.cssWidth=cssW;battleMap.cssHeight=cssH;battleMap.zoom=BATTLE_MAP_ZOOM;
 if(battleMap.ctx){
  try{battleMap.ctx.setTransform(dpr*BATTLE_MAP_ZOOM,0,0,dpr*BATTLE_MAP_ZOOM,0,0)}catch(e){}
 }
 if(oldW!==W||oldH!==H){
  const sx=W/oldW,sy=H/oldH;
  const scaleToken=t=>{
   if(!t)return;
   t.x*=sx;t.y*=sy;
   if(t.homeX!=null)t.homeX*=sx;else t.homeX=t.x;
   if(t.homeY!=null)t.homeY*=sy;else t.homeY=t.y;
   if(t.spawnX!=null)t.spawnX*=sx;else t.spawnX=t.x;
   if(t.spawnY!=null)t.spawnY*=sy;else t.spawnY=t.y;
   if(t.roamX!=null)t.roamX*=sx;else t.roamX=t.x;
   if(t.roamY!=null)t.roamY*=sy;else t.roamY=t.y;
   t.radius=BATTLE_MAP_RADIUS;
  };
  scaleToken(battleMap.playerToken);
  (battleMap.allyTokens||[]).forEach(scaleToken);
  (battleMap.mobs||[]).forEach(scaleToken);
  (battleMap.projectiles||[]).forEach(p=>{p.x1*=sx;p.y1*=sy;p.x2*=sx;p.y2*=sy;p.tx*=sx;p.ty*=sy;});
  (battleMap.effects||[]).forEach(e=>{e.x*=sx;e.y*=sy;});
  (battleMap.floats||[]).forEach(f=>{f.x*=sx;f.y*=sy;});
 }
}
function battleMapMakeToken(unit,x,y,isReserve){
 const token={
  unit,isPlayer:!!(unit&&unit.isPlayer),isReserve:!!isReserve,
  x,y,homeX:x,homeY:y,spawnX:x,spawnY:y,radius:BATTLE_MAP_RADIUS,
  roamX:x,roamY:y,roamNextAt:battleMap.time+1+battleMapRand()*3,
  swingStart:-1,swingDur:0,swingKind:'melee',swingTargetId:null,
  hitStart:-1,hitDur:280,hitStrength:4,flash:0,
  deadAt:unit&&unit.hp<=0?battleMap.time:0,
  respawnAt:0,returning:false,attackFirst:false,aggro:false
 };
 return token;
}
function battleMapFindToken(unitOrId){
 const id=typeof unitOrId==='string'?unitOrId:(unitOrId&&unitOrId.id);
 if(!id)return null;
 const all=[battleMap.playerToken].concat(battleMap.allyTokens||[],battleMap.mobs||[]);
 for(let i=0;i<all.length;i++){
  const t=all[i];
  if(t&&t.unit&&t.unit.id===id)return t;
 }
 return null;
}
function battleMapClampToken(token){
 if(!token)return;
 const W=battleMap.width||360,H=battleMap.height||460,r=token.radius||BATTLE_MAP_RADIUS;
 token.x=Math.max(r+4,Math.min(W-r-4,token.x));
 token.y=Math.max(r+28,Math.min(H-r-6,token.y));
}
function battleMapUnitAlive(unit){return !!(unit&&unit.hp>0)}
function battleMapSelectTarget(unitOrId){
 if(!combat||!battleMap.mobs.length)return null;
 const id=typeof unitOrId==='string'?unitOrId:(unitOrId&&unitOrId.id);
 if(!id)return null;
 let token=battleMap.mobs.find(t=>t&&t.unit&&t.unit.id===id)||null;
 if(!token)return null;
 if(token.isReserve&&!token.unit.isPlayer){
  const promoted=battleMapPromoteReserve(token.unit);
  if(promoted)token=battleMapFindToken(token.unit.id)||token;
 }
 battleMap.selectedTargetId=token.unit.id;
 if(combat)combat.targetId=token.unit.id;
 battleMap.pendingManualAction=null;
 battleMap.pendingUltimate=null;
 battleMap.moveTarget=null;
 if(isManualCombat()&&combat.playerPending){
  if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();
  combat.playerPending=null;
  combat.playerNextActionAt=Math.min(combat.playerNextActionAt||combat.currentTime,combat.currentTime);
  if(typeof updateCombatCast==='function')updateCombatCast();
  if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
 }
 battleMapSyncTargetInfo();
 return token;
}
function battleMapSelectedToken(){
 if(!combat)return null;
 if(combat.autoMode!==false){
  return battleMapNearestEnemyToken();
 }
 let token=battleMap.selectedTargetId?battleMapFindToken(battleMap.selectedTargetId):null;
 if(token&&token.isPlayer)token=null;
 if(token&&token.unit&&token.unit.hp>0)return token;
 return null;
}
function battleMapNearestActiveEnemyToken(){
 if(!combat||!battleMap.playerToken)return null;
 const px=battleMap.playerToken.x,py=battleMap.playerToken.y;
 const list=Array.isArray(combat.enemies)?combat.enemies:[];
 let best=null,bestD=Infinity;
 for(let i=0;i<list.length;i++){
  const unit=list[i];
  if(!unit||unit.hp<=0)continue;
  const t=battleMapFindToken(unit.id);
  if(!t)continue;
  const dx=t.x-px,dy=t.y-py,d=dx*dx+dy*dy;
  if(d<bestD){bestD=d;best=t}
 }
 return best;
}
function battleMapNearestEnemyToken(){
 if(!battleMap.playerToken)return null;
 const px=battleMap.playerToken.x,py=battleMap.playerToken.y;
 let best=null,bestD=Infinity;
 for(let i=0;i<battleMap.mobs.length;i++){
  const t=battleMap.mobs[i];
  if(!t||!t.unit||t.unit.hp<=0)continue;
  const dx=t.x-px,dy=t.y-py,d=dx*dx+dy*dy;
  if(d<bestD){bestD=d;best=t}
 }
 return best;
}
function battleMapPromoteReserve(unit){
 if(!combat||!unit||!Array.isArray(combat.enemies)||combat.enemies.length!==1)return false;
 const active=combat.enemies[0];
 if(active===unit)return true;
 if(!unit||unit.hp<=0)return false;
 if(combat.mode!=='1v1'||combat.isBoss)return false;
 if(typeof isHuntZone!=='function'||!isHuntZone(combat.source))return false;
 if(active&&active.templateId&&unit.templateId&&active.templateId!==unit.templateId)return false;
 if(!battleMap.mobs.some(t=>t.unit===unit))return false;
 if(active)combat.enemies[0]=unit;else combat.enemies.push(unit);
 battleMap.reserves=battleMap.reserves.filter(u=>u!==unit);
 const newToken=battleMapFindToken(unit.id);
 if(newToken)newToken.isReserve=false;
 if(active&&active!==unit){
  if(!battleMap.reserves.includes(active))battleMap.reserves.push(active);
  const oldToken=battleMapFindToken(active.id);
  if(oldToken)oldToken.isReserve=true;
 }
 if(typeof alignMobAttackReadiness==='function')alignMobAttackReadiness(unit);
 else{
  if(typeof clearMobAttackWindup==='function')clearMobAttackWindup(unit);
  if(unit.nextActionAt==null||unit.nextActionAt<=combat.currentTime){
   unit.nextActionAt=combat.currentTime+(typeof getAttackIntervalMs==='function'?getAttackIntervalMs(null,unit):(unit.attackIntervalMs||2000));
  }
 }
 combat.targetId=unit.id;
 battleMap.selectedTargetId=unit.id;
 battleMapSyncTargetInfo();
 if(typeof renderCombatUI==='function'&&typeof currentScreen!=='undefined'&&currentScreen==='combat'&&!battleMap._promoting){
  battleMap._promoting=true;
  try{renderCombatUI()}finally{battleMap._promoting=false}
 }
 return true;
}
function battleMapCreateTokenForUnit(unit,index,isReserve){
 const W=battleMap.width||360,H=battleMap.height||460;
 let x,y;
 if(unit.isPlayer){x=W*0.5;y=H*0.8}
 else if(isReserve){
  const spots=[[0.2,0.24],[0.8,0.3],[0.16,0.52],[0.84,0.6]];
  const sp=spots[(index-1)%spots.length];
  x=W*sp[0];y=H*sp[1];
 }else{
  x=W*0.5;y=Math.max(BATTLE_MAP_RADIUS+28,H*0.8-BATTLE_MAP_MELEE_RANGE+10);
 }
 const token=battleMapMakeToken(unit,x,y,isReserve);
 battleMapClampToken(token);
 return token;
}
function battleMapSpawnReserves(){
 if(!combat)return;
 if(combat.mode!=='1v1'||combat.isBoss||!Array.isArray(combat.enemies)||combat.enemies.length!==1)return;
 if(typeof isHuntZone!=='function'||!isHuntZone(combat.source))return;
 if(typeof HUNT_ZONES==='undefined'||!HUNT_ZONES[combat.source])return;
 const zone=HUNT_ZONES[combat.source];
 const tpl=zone&&zone.enemies?zone.enemies.find(e=>e.id===combat.templateId):null;
 if(!tpl||tpl.isBoss||typeof buildCombatantFromTemplate!=='function')return;
 const active=combat.enemies[0];
 if(!active)return;
 const wanted=3;
 for(let i=1;i<wanted;i++){
  const unitId=(tpl.id||'unit')+'_'+(10+i);
  if(battleMap.mobs.some(t=>t&&t.unit&&t.unit.id===unitId))continue;
  const unit=buildCombatantFromTemplate(tpl,10+i,{elite:!!active.isElite});
  if(!unit)continue;
  unit._reserveFor=battleMap.combatRef;
  if(Array.isArray(active._huntDrops))unit._huntDrops=active._huntDrops.map(d=>Object.assign({},d));
  else if(typeof buildHuntEnemyDrops==='function')unit._huntDrops=buildHuntEnemyDrops(tpl,combat.source,!!active.isElite);
  if(Array.isArray(active._huntScrollDrops))unit._huntScrollDrops=active._huntScrollDrops.map(d=>Object.assign({},d));
  else if(typeof buildHuntScrollDrops==='function')unit._huntScrollDrops=buildHuntScrollDrops(tpl,!!active.isElite);
  if(typeof alignMobAttackReadiness==='function')alignMobAttackReadiness(unit,{force:true});
  else unit.nextActionAt=combat.currentTime+(typeof getAttackIntervalMs==='function'?getAttackIntervalMs(null,unit):(unit.attackIntervalMs||2000));
  const token=battleMapCreateTokenForUnit(unit,i,true);
  battleMap.mobs.push(token);
  battleMap.reserves.push(unit);
 }
}
function battleMapBindCombat(){
 if(typeof combat==='undefined'||!combat)return;
 if(combat.autoMode===undefined)combat.autoMode=true;
 const isNew=battleMap.combatRef!==combat;
 battleMap.combatRef=combat;
 battleMap.auto=combat.autoMode!==false;
 if(isNew){
  battleMap.projectiles=[];battleMap.effects=[];battleMap.floats=[];
  battleMap.selectedTargetId=null;battleMap.moveTarget=null;
  battleMap.pendingManualAction=null;battleMap.pendingUltimate=null;battleMap.attackHeld=false;
  battleMap.joystick.x=0;battleMap.joystick.y=0;battleMap.joystick.active=false;
  battleMap.time=0;battleMap.lastFrame=0;battleMap.frameSeen=false;
  battleMap.playerToken=null;battleMap.allyTokens=[];battleMap.mobs=[];battleMap.reserves=[];
  battleMap._targetText='';
  battleMapResize();
  const player=(combat.allies||[]).find(a=>a&&a.isPlayer);
  if(player){
   battleMapUnitRange(player);
   battleMap.playerToken=battleMapCreateTokenForUnit(player,0,false);
  }
  (combat.allies||[]).forEach(a=>{
   if(!a||a.isPlayer||a.hp<=0)return;
   battleMapUnitRange(a);
   const tok=battleMapCreateTokenForUnit(a,0,false);
   const pt=battleMap.playerToken;
   if(pt){tok.x=Math.max(BATTLE_MAP_RADIUS+4,pt.x-62);tok.y=Math.max(BATTLE_MAP_RADIUS+28,pt.y+18);tok.homeX=tok.x;tok.homeY=tok.y}
   battleMap.allyTokens.push(tok);
  });
  (combat.enemies||[]).forEach((e,i)=>{
   if(!e)return;
   battleMapUnitRange(e);
   const tok=battleMapCreateTokenForUnit(e,i,false);
   if(i>0){tok.x=Math.min(battleMap.width-BATTLE_MAP_RADIUS-4,tok.x+65*i);tok.y=Math.max(BATTLE_MAP_RADIUS+28,tok.y-40*i)}
   battleMap.mobs.push(tok);
  });
  battleMapSpawnReserves();
  const active=battleMapNearestActiveEnemyToken()||battleMapNearestEnemyToken();
  if(active){
   battleMap.selectedTargetId=active.unit.id;
   if(combat.autoMode!==false)combat.targetId=active.unit.id;
  }
 }else{
  (combat.allies||[]).forEach(a=>{
   if(!a||a.isPlayer||battleMap.allyTokens.some(t=>t.unit===a))return;
   battleMapUnitRange(a);
   battleMap.allyTokens.push(battleMapCreateTokenForUnit(a,0,false));
  });
  (combat.enemies||[]).forEach((e,i)=>{
   if(!e||battleMap.mobs.some(t=>t.unit===e))return;
   battleMapUnitRange(e);
   const tok=battleMapCreateTokenForUnit(e,i,false);
   if(i>0){tok.x=Math.min(battleMap.width-BATTLE_MAP_RADIUS-4,tok.x+65*i);tok.y=Math.max(BATTLE_MAP_RADIUS+28,tok.y-30*i)}
   battleMap.mobs.push(tok);
  });
 }
 battleMapUpdateAutoUI();
 battleMapSyncTargetInfo();
}
function battleMapApplyLabels(){
 if(typeof document==='undefined')return;
 const atkLabel=document.getElementById('combat-attack-label');
 if(atkLabel){
  const txt=L('Атака','Attack');
  if(atkLabel.textContent!==txt)atkLabel.textContent=txt;
 }
 const atkBtn=battleMap.attackBtn||document.getElementById('btn-combat-attack');
 if(atkBtn){
  const title=L('Атака: нажмите или удерживайте для серии ударов','Attack: tap or hold for continuous strikes');
  atkBtn.title=title;atkBtn.setAttribute('aria-label',title);
 }
 const joy=battleMap.joystickEl||document.getElementById('combat-joystick');
 if(joy){
  const title=L('Джойстик движения','Movement joystick');
  joy.title=title;joy.setAttribute('aria-label',title);
 }
 const canvas=battleMap.canvas||document.getElementById('battle-canvas');
 if(canvas){
  const title=L('Арена боя: нажмите по мобу или по полю','Battle arena: tap a mob or the ground');
  canvas.setAttribute('aria-label',title);
 }
}
function battleMapUpdateAutoUI(){
 const manual=isManualCombat();
 const btn=battleMap.autoBtn||(typeof document!=='undefined'?document.getElementById('btn-combat-auto'):null);
 battleMap.autoBtn=btn;
 if(btn){
  const label=manual?L('РУЧН','MANUAL'):L('АВТО','AUTO');
  if(btn.textContent!==label)btn.textContent=label;
  btn.classList.toggle('manual',manual);
  btn.classList.toggle('auto',!manual);
  btn.setAttribute('aria-pressed',manual?'false':'true');
  const title=manual?L('Ручное управление: включить автобой','Manual control: enable auto-battle'):L('Автобой: переключить на ручное управление','Auto-battle: switch to manual control');
  btn.title=title;btn.setAttribute('aria-label',title);
 }
 const wrap=battleMap.wrap||(typeof document!=='undefined'?document.getElementById('combat-arena'):null);
 battleMap.wrap=wrap;
 if(wrap)wrap.classList.toggle('manual-mode',manual);
 battleMapApplyLabels();
}
function battleMapSyncTargetInfo(){
 const el=battleMap.targetInfoEl||(typeof document!=='undefined'?document.getElementById('arena-target-info'):null);
 battleMap.targetInfoEl=el;
 if(!el||!combat)return;
 const tok=battleMapSelectedToken();
 let txt='';
 if(tok&&tok.unit&&tok.unit.hp>0){
  txt=(tok.unit.isElite?'⭐ ':'')+formatUnitName(tok.unit)+' · Lvl '+tok.unit.level+' · '+Math.max(0,Math.ceil(tok.unit.hp))+'/'+tok.unit.maxHp;
 }
 if(txt!==battleMap._targetText){battleMap._targetText=txt;el.textContent=txt}
}
function battleMapSetJoystick(dx,dy){
 let x=Number(dx)||0,y=Number(dy)||0;
 const len=Math.sqrt(x*x+y*y);
 if(len>1){x/=len;y/=len}
 battleMap.joystick.x=x;battleMap.joystick.y=y;
 const knob=battleMap.joystickKnob||(typeof document!=='undefined'?document.getElementById('combat-joystick-knob'):null);
 battleMap.joystickKnob=knob;
 if(knob)knob.style.transform='translate('+(x*24).toFixed(1)+'px,'+(y*24).toFixed(1)+'px)';
}
function battleMapEndJoystick(){
 battleMap.joystick.active=false;battleMap.joystick.pointerId=null;
 battleMapSetJoystick(0,0);
}
function battleMapJoystickFromEvent(ev){
 const base=battleMap.joystickEl||(typeof document!=='undefined'?document.getElementById('combat-joystick'):null);
 if(!base)return;
 const r=base.getBoundingClientRect?base.getBoundingClientRect():null;
 const cx=r?r.left+r.width/2:0,cy=r?r.top+r.height/2:0;
 const maxR=Math.max(24,(r&&r.width?r.width/2:44));
 const dx=(ev.clientX-cx)/maxR,dy=(ev.clientY-cy)/maxR;
 battleMapSetJoystick(dx,dy);
}
function battleMapEventPoint(ev){
 const c=battleMap.canvas;
 const r=c&&c.getBoundingClientRect?c.getBoundingClientRect():null;
 const cx=ev&&ev.clientX!=null?ev.clientX:0,cy=ev&&ev.clientY!=null?ev.clientY:0;
 if(r&&r.width&&r.height)return {x:(cx-r.left)*(battleMap.width/r.width),y:(cy-r.top)*(battleMap.height/r.height)};
 const zoom=battleMap.zoom||BATTLE_MAP_ZOOM;
 const left=r&&r.left||0,top=r&&r.top||0;
 return {x:(cx-left)/zoom,y:(cy-top)/zoom};
}
function battleMapHitTestEnemy(x,y){
 let best=null,bestD=Infinity;
 for(let i=0;i<battleMap.mobs.length;i++){
  const t=battleMap.mobs[i];
  if(!t||!t.unit||t.unit.hp<=0)continue;
  const dx=t.x-x,dy=t.y-y,d=Math.sqrt(dx*dx+dy*dy);
  const hitR=t.radius+12;
  if(d<=hitR&&d<bestD){bestD=d;best=t}
 }
 return best;
}
function battleMapHandleTap(x,y){
 if(!combat||combat.finished)return false;
 const hit=battleMapHitTestEnemy(x,y);
 if(hit){battleMapSelectTarget(hit.unit);return true}
 if(isManualCombat()){
  battleMap.moveTarget={x,y};
  battleMap.pendingManualAction=null;
  battleMap.pendingUltimate=null;
  return true;
 }
 return false;
}
function battleMapCanvasPointerDown(ev){
 if(ev&&ev.cancelable)ev.preventDefault();
 if(!combat||combat.finished)return;
 if(isManualCombat()&&typeof ev.button==='number'&&ev.button!==0)return;
 const p=battleMapEventPoint(ev);
 battleMapHandleTap(p.x,p.y);
 battleMap.dragPointerId=ev.pointerId!=null?ev.pointerId:1;
 try{if(battleMap.canvas&&battleMap.canvas.setPointerCapture&&ev.pointerId!=null)battleMap.canvas.setPointerCapture(ev.pointerId)}catch(e){}
}
function battleMapCanvasPointerMove(ev){
 if(battleMap.dragPointerId==null)return;
 if(!combat||combat.finished||!isManualCombat())return;
 if(ev&&ev.cancelable)ev.preventDefault();
 if(ev.pointerId!=null&&battleMap.dragPointerId!==ev.pointerId)return;
 const p=battleMapEventPoint(ev);
 const hit=battleMapHitTestEnemy(p.x,p.y);
 if(!hit&&battleMap.moveTarget){battleMap.moveTarget={x:p.x,y:p.y};battleMap.pendingManualAction=null}
}
function battleMapCanvasPointerUp(ev){
 if(ev&&ev.cancelable&&battleMap.dragPointerId!=null)ev.preventDefault();
 battleMap.dragPointerId=null;
}
function battleMapBindControls(){
 if(battleMap.bound)return;
 battleMap.bound=true;
 if(typeof document==='undefined')return;
 const canvas=document.getElementById('battle-canvas');
 battleMap.canvas=canvas;
 battleMap.wrap=document.getElementById('combat-arena');
 battleMap.autoBtn=document.getElementById('btn-combat-auto');
 battleMap.attackBtn=document.getElementById('btn-combat-attack');
 battleMap.joystickEl=document.getElementById('combat-joystick');
 battleMap.joystickKnob=document.getElementById('combat-joystick-knob');
 battleMap.targetInfoEl=document.getElementById('arena-target-info');
 if(canvas){
  try{battleMap.ctx=canvas.getContext('2d')||null}catch(e){battleMap.ctx=null}
  canvas.addEventListener('pointerdown',battleMapCanvasPointerDown,{passive:false});
  canvas.addEventListener('pointermove',battleMapCanvasPointerMove,{passive:false});
  canvas.addEventListener('pointerup',battleMapCanvasPointerUp,{passive:false});
  canvas.addEventListener('pointercancel',battleMapCanvasPointerUp,{passive:false});
  canvas.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  if(!canvas.getAttribute('tabindex'))canvas.setAttribute('tabindex','0');
 }
 if(battleMap.joystickEl){
  const joy=battleMap.joystickEl;
  const start=e=>{
   if(e.cancelable)e.preventDefault();
   if(!isManualCombat())return;
   battleMap.joystick.active=true;battleMap.joystick.pointerId=e.pointerId!=null?e.pointerId:1;
   battleMap.moveTarget=null;battleMap.pendingManualAction=null;battleMap.pendingUltimate=null;
   try{if(joy.setPointerCapture&&e.pointerId!=null)joy.setPointerCapture(e.pointerId)}catch(err){}
   battleMapJoystickFromEvent(e);
  };
  const move=e=>{
   if(!battleMap.joystick.active)return;
   if(e.cancelable)e.preventDefault();
   if(e.pointerId!=null&&battleMap.joystick.pointerId!=null&&e.pointerId!==battleMap.joystick.pointerId)return;
   battleMapJoystickFromEvent(e);
  };
  const end=e=>{
   if(!battleMap.joystick.active)return;
   if(e&&e.cancelable)e.preventDefault();
   battleMapEndJoystick();
  };
  joy.addEventListener('pointerdown',start,{passive:false});
  joy.addEventListener('pointermove',move,{passive:false});
  joy.addEventListener('pointerup',end,{passive:false});
  joy.addEventListener('pointercancel',end,{passive:false});
  joy.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 }
 if(battleMap.attackBtn){
  const atk=battleMap.attackBtn;
  const down=e=>{if(e&&e.cancelable)e.preventDefault();battleMapSetAttackHeld(true)};
  const up=e=>{if(e&&e.cancelable)e.preventDefault();battleMapSetAttackHeld(false)};
  atk.addEventListener('pointerdown',down,{passive:false});
  atk.addEventListener('pointerup',up,{passive:false});
  atk.addEventListener('pointercancel',up,{passive:false});
  atk.addEventListener('pointerleave',up,{passive:false});
  atk.addEventListener('contextmenu',e=>e.preventDefault());
 }
 if(typeof window!=='undefined'&&window.addEventListener&&!window._battleMapResizeHooked){
  window._battleMapResizeHooked=true;
  let rid=null;
  const onResize=()=>{
   if(typeof combat==='undefined'||!combat||combat.finished)return;
   if(rid!=null)return;
   if(typeof requestAnimationFrame==='function')rid=requestAnimationFrame(()=>{rid=null;battleMapResize()});
   else battleMapResize();
  };
  window.addEventListener('resize',onResize);
  window.addEventListener('orientationchange',onResize);
 }
 battleMapApplyLabels();
}
function battleMapInit(){
 battleMapBindControls();
 if(!battleMap.canvas&&typeof document!=='undefined'){
  battleMap.canvas=document.getElementById('battle-canvas');
  if(battleMap.canvas&&!battleMap.ctx){try{battleMap.ctx=battleMap.canvas.getContext('2d')||null}catch(e){battleMap.ctx=null}}
 }
 if(battleMap.canvas)battleMapResize();
 return !!battleMap;
}
function battleMapSetAutoMode(on){
 if(!combat)return false;
 const want=!!on;
 if((combat.autoMode!==false)===want)return want;
 toggleCombatAuto();
 return combat.autoMode!==false;
}
function toggleCombatAuto(){
 if(!combat||combat.finished)return;
 const wasAuto=combat.autoMode!==false;
 combat.autoMode=!wasAuto;
 battleMap.auto=combat.autoMode;
 battleMap.pendingManualAction=null;
 battleMap.pendingUltimate=null;
 battleMap.moveTarget=null;
 battleMap.attackHeld=false;
 battleMapEndJoystick();
 if(combat.autoMode===false){
  if(typeof cancelPendingPlayerCast==='function')cancelPendingPlayerCast();
  combat.playerPending=null;
  if(combat.playerNextActionAt>combat.currentTime)combat.playerNextActionAt=combat.currentTime;
  if(typeof updateCombatCast==='function')updateCombatCast();
  if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
  if(typeof showToast==='function')showToast(L('Ручное управление','Manual control'),900);
 }else{
  combat.targetId=battleMap.selectedTargetId||null;
  combat.playerPending=null;
  if(combat.playerNextActionAt>combat.currentTime)combat.playerNextActionAt=combat.currentTime;
  if(typeof updateCombatCast==='function')updateCombatCast();
  if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
  if(typeof showToast==='function')showToast(L('Автобой включён','Auto-battle enabled'),900);
 }
 battleMapUpdateAutoUI();
}
function battleMapSetAttackHeld(held){
 battleMap.attackHeld=!!held;
 if(battleMap.attackHeld&&isManualCombat())manualCombatCast(null,true);
}
function manualCombatCast(slotIndex,isBasic){
 if(!combat||combat.finished||!isManualCombat())return false;
 const player=(combat.allies||[]).find(a=>a&&a.isPlayer);
 if(!player||player.hp<=0)return false;
 if(combat.playerPending)return false;
 if(combat.playerNextActionAt!=null&&combat.currentTime<combat.playerNextActionAt)return false;
 const cls=getClassDef?getClassDef():null;
 if(!cls||!Array.isArray(cls.active))return false;
 let sk=null,lv=1;
 const basicMode=isBasic||slotIndex==null||slotIndex==='basic';
 if(basicMode){
  sk=cls.active.find(s=>s.id===cls.basicAttackId);
  if(!sk)return false;
  lv=(state.skills&&state.skills[sk.id])||1;
 }else{
  const idx=typeof slotIndex==='number'?slotIndex:Number(slotIndex);
  const slotId=Number.isFinite(idx)&&state.skillQueue?state.skillQueue[idx]:slotIndex;
  if(!slotId)return false;
  sk=cls.active.find(s=>s.id===slotId);
  lv=(state.skills&&state.skills[slotId])||0;
  if(!sk||lv<1)return false;
  const cd=(state.skillCooldowns&&state.skillCooldowns[sk.id])||0;
  if(cd>0)return false;
 }
 if(sk.cd>0&&((state.skillCooldowns&&state.skillCooldowns[sk.id])||0)>0)return false;
 const isSupport=battleMapSkillIsSupport(sk);
 const anyLiving=typeof combatHasLivingOpponents==='function'?combatHasLivingOpponents():((Array.isArray(combat.enemies)&&combat.enemies.some(e=>e&&e.hp>0))||battleMap.mobs.some(t=>t&&t.unit&&t.unit.hp>0&&!t.unit.isPlayer));
 if(!anyLiving&&!isSupport)return false;
 let targetToken=null;
 if(!isSupport){
  targetToken=battleMapSelectedToken();
  if(!targetToken)targetToken=battleMapNearestEnemyToken();
  if(!targetToken||!targetToken.unit||targetToken.unit.hp<=0)return false;
  if(targetToken.isReserve){
   if(battleMapPromoteReserve(targetToken.unit))targetToken=battleMapFindToken(targetToken.unit.id)||targetToken;
  }
  const curSel=battleMap.selectedTargetId?battleMapFindToken(battleMap.selectedTargetId):null;
  if(!curSel||!curSel.unit||curSel.unit.hp<=0){
   battleMap.selectedTargetId=targetToken.unit.id;
  }
  combat.targetId=battleMap.selectedTargetId;
 }
 if(battleMap.playerToken) battleMapUnitRange(player);
 const range=isSupport?Infinity:battleMapSkillRange(sk,player);
 if(!isSupport){
  if(!battleMap.playerToken||!targetToken){
   battleMap.pendingManualAction={slotIndex:basicMode?null:slotIndex,isBasic:basicMode,range:range,targetId:targetToken&&targetToken.unit?targetToken.unit.id:null};
   return false;
  }
  const dx=targetToken.x-battleMap.playerToken.x,dy=targetToken.y-battleMap.playerToken.y;
  const dist=Math.sqrt(dx*dx+dy*dy);
  if(isFinite(range)&&dist>range+0.0001){
   battleMap.pendingManualAction={slotIndex:basicMode?null:slotIndex,isBasic:basicMode,range:range,targetId:targetToken&&targetToken.unit?targetToken.unit.id:null};
   battleMap.moveTarget=null;
   return false;
  }
 }
 battleMap.pendingManualAction=null;
 battleMap.pendingUltimate=null;
 battleMap.moveTarget=null;
 if(!isSupport&&targetToken&&targetToken.unit&&typeof isContinuousHuntCombat==='function'&&isContinuousHuntCombat(combat)&&typeof battleMapEngageOnCastStart==='function')battleMapEngageOnCastStart(targetToken.unit);
 const interval=getAttackIntervalMs(sk,player);
 const aligned=Math.max(TICK_MS,Math.ceil((interval||TICK_MS)/TICK_MS)*TICK_MS);
 combat.playerNextActionAt=combat.currentTime+(interval||TICK_MS);
 combat.playerPending={sk,lv,startAt:combat.currentTime,startReal:combatNow(),duration:aligned,manual:true,targetId:targetToken&&targetToken.unit?targetToken.unit.id:null};
 if(typeof startSkillCooldown==='function')startSkillCooldown(sk,player);
 if(typeof scheduleAttackSwing==='function')scheduleAttackSwing(player,true,aligned);
 if(typeof updateCombatCast==='function')updateCombatCast();
 if(typeof updateCombatSkillbar==='function')updateCombatSkillbar();
 return true;
}
function battleMapStop(){
 battleMap.attackHeld=false;battleMap.pendingManualAction=null;battleMap.pendingUltimate=null;battleMap.moveTarget=null;battleMap.dragPointerId=null;
 battleMapEndJoystick();
}
function battleMapMoveToward(token,tx,ty,speed,dt){
 if(!token)return 0;
 const dx=tx-token.x,dy=ty-token.y,d=Math.sqrt(dx*dx+dy*dy);
 if(d<0.001)return 0;
 const step=Math.min(d,speed*dt/1000);
 token.x+=dx/d*step;token.y+=dy/d*step;
 return d;
}
function battleMapApproachStop(range){
 if(!Number.isFinite(range))return 0;
 return Math.max(0,range-Math.min(BATTLE_MAP_APPROACH_MARGIN,range*0.25));
}
function battleMapEngageOnCastStart(unit){
 if(!combat||!unit||unit.isPlayer||unit.hp<=0)return;
 const tok=battleMapFindToken(unit.id);
 if(!tok||!tok.unit||tok.unit.hp<=0||tok.aggro||tok.returning)return;
 const pt=battleMap.playerToken;
 if(!pt)return;
 const dist=battleMap.distance(tok.x,tok.y,pt.x,pt.y);
 if(dist>battleMapUnitAggro(unit)+0.0001)battleMapMarkAttacked(unit.id);
}
function battleMapMoveTowardRange(token,tx,ty,speed,dt,stopDist){
 if(!token)return 0;
 const dx=tx-token.x,dy=ty-token.y,d=Math.sqrt(dx*dx+dy*dy);
 const stop=Number.isFinite(stopDist)?Math.max(0,stopDist):0;
 if(d<=stop+0.0001)return d;
 const step=Math.min(d-stop,speed*dt/1000);
 const len=d||1;
 token.x+=dx/len*step;token.y+=dy/len*step;
 return d;
}
function battleMapNextActionRange(player){
 if(!player)return BATTLE_MAP_MELEE_RANGE;
 if(!combat)return battleMapUnitRange(player);
 if(combat.playerPending&&combat.playerPending.sk)return battleMapSkillRange(combat.playerPending.sk,player);
 if(typeof getPlayerAutoAction==='function'){
  const act=getPlayerAutoAction();
  if(act&&act.sk)return battleMapSkillRange(act.sk,player);
 }
 return battleMapUnitRange(player);
}
function battleMapEnsureAutoTarget(){
 if(!combat||!battleMap.playerToken||isManualCombat())return null;
 const near=battleMapNearestEnemyToken();
 if(!near||!near.unit||near.unit.hp<=0)return null;
 if(near.isReserve&&near.unit.hp>0){
  if(battleMapPromoteReserve(near.unit)){
   const promoted=battleMapFindToken(near.unit.id)||near;
   return promoted;
  }
 }
 if(battleMap.selectedTargetId!==near.unit.id){
  battleMap.selectedTargetId=near.unit.id;
  combat.targetId=near.unit.id;
 }
 return near;
}
function battleMapAttackSwingAt(unit){
 if(!unit||!unit.id)return null;
 const tok=battleMapFindToken(unit.id);
 if(!tok)return null;
 return tok;
}
function battleMapCancelAttackSwing(unitOrId){
 const id=typeof unitOrId==='string'?unitOrId:(unitOrId&&unitOrId.id);
 if(!id)return false;
 let changed=false;
 const tok=battleMapFindToken(id);
 if(tok){
  tok.swingStart=-1;
  tok.swingDur=0;
  tok.swingKind='melee';
  tok.swingTargetId=null;
  changed=true;
 }
 if(Array.isArray(battleMap.projectiles)&&battleMap.projectiles.length){
  const before=battleMap.projectiles.length;
  battleMap.projectiles=battleMap.projectiles.filter(p=>!p||p.fromId!==id);
  if(battleMap.projectiles.length!==before)changed=true;
 }
 return changed;
}
function battleMapOnAttackSwing(unit,isPlayerSide,durationMs){
 if(!combat||combat.finished||!unit)return;
 if(battleMap.combatRef!==combat)return;
 if(!battleMap.playerToken)return;
 const attacker=battleMapFindToken(unit.id);
 if(!attacker)return;
 let target=null;
 if(unit.isPlayer){
  target=battleMapSelectedToken()||battleMapNearestActiveEnemyToken()||battleMapNearestEnemyToken();
 }else{
  target=battleMap.playerToken||null;
  if(attacker.isPlayer)target=null;
 }
 const targetId=target&&target.unit?target.unit.id:null;
 const kind=battleMapAttackKind(unit);
 const dur=Math.max(80,Number(durationMs)||100);
 attacker.swingStart=battleMap.time;
 attacker.swingDur=dur;
 attacker.swingKind=kind;
 attacker.swingTargetId=targetId;
 if(kind!=='melee'&&target){
  if(battleMap.projectiles.length>90)battleMap.projectiles.splice(0,battleMap.projectiles.length-70);
  battleMap.projectiles.push({
   id:++battleMap.idSeq,fromId:unit.id,toId:targetId,kind,
   start:battleMap.time,dur,
   x1:attacker.x,y1:attacker.y-8,x2:target.x,y2:target.y-8,tx:target.x,ty:target.y-8
  });
 }
}
function battleMapOnMobDeath(unit,respawnAt){
 if(!unit||!combat)return;
 battleMapCancelAttackSwing(unit);
 if(typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(unit);
 const tok=battleMapFindToken(unit.id);
 if(!tok)return;
 tok.respawnAt=respawnAt||0;
 tok.deadAt=battleMap.time;
 tok.aggro=false;tok.attackFirst=false;tok.returning=false;
 tok.swingStart=-1;tok.swingDur=0;tok.swingTargetId=null;tok.hitStart=-1;
 tok.unit.attackFirst=false;
}
function battleMapRespawnMob(unit){
 if(!unit)return null;
 const tok=battleMapFindToken(unit.id);
 if(!tok)return null;
 const baseX=tok.spawnX!=null?tok.spawnX:tok.homeX;
 const baseY=tok.spawnY!=null?tok.spawnY:tok.homeY;
 let placed=false;
 for(let i=0;i<8&&!placed;i++){
  const ang=battleMapRand()*Math.PI*2;
  const dist=30+battleMapRand()*20;
  tok.x=baseX+Math.cos(ang)*dist;
  tok.y=baseY+Math.sin(ang)*dist;
  battleMapClampToken(tok);
  const real=battleMap.distance(tok.x,tok.y,baseX,baseY);
  placed=real>=30&&real<=50;
 }
 if(!placed){
  /* Гарантированный откат: луч к центру карты при базовом спавне внутри границ
     не упирается в клэмп на дистанции 30–50 px. */
  const ang=Math.atan2((battleMap.height||460)/2-baseY,(battleMap.width||360)/2-baseX);
  const dist=30+battleMapRand()*20;
  tok.x=baseX+Math.cos(ang)*dist;
  tok.y=baseY+Math.sin(ang)*dist;
  battleMapClampToken(tok);
 }
 tok.deadAt=0;tok.respawnAt=0;tok.aggro=false;tok.attackFirst=false;tok.returning=false;
 battleMapCancelAttackSwing(unit);
 if(typeof cancelUnitAttackAnimation==='function')cancelUnitAttackAnimation(unit);
 tok.swingStart=-1;tok.swingDur=0;tok.swingTargetId=null;tok.hitStart=-1;
 tok.roamX=tok.x;tok.roamY=tok.y;
 tok.roamNextAt=battleMap.time+1+battleMapRand()*3;
 if(tok.unit)tok.unit.attackFirst=false;
 return tok;
}
function battleMapMarkAttacked(unitId){
 if(!combat||battleMap.combatRef!==combat)return;
 const tok=battleMapFindToken(unitId);
 if(!tok||!tok.unit||tok.unit.isPlayer||tok.isPlayer)return;
 if(battleMap.allyTokens.some(t=>t&&t.unit===tok.unit))return;
 tok.attackFirst=true;tok.unit.attackFirst=true;
}
function battleMapOnHit(unitId,isCrit,hpPct){
 if(!combat||battleMap.combatRef!==combat)return;
 const tok=battleMapFindToken(unitId);
 if(!tok)return;
 battleMapMarkAttacked(unitId);
 const pct=Math.max(0,Math.min(1,Number(hpPct)||0));
 tok.hitStart=battleMap.time;
 tok.hitDur=isCrit?330:260;
 tok.hitStrength=Math.min(16,(isCrit?7:4)+pct*80);
 if(battleMap.effects.length>120)battleMap.effects.splice(0,battleMap.effects.length-90);
 battleMap.effects.push({type:'impact',x:tok.x,y:tok.y-8,start:battleMap.time,dur:isCrit?460:340,crit:!!isCrit});
 if(battleMap.effects.length>120)battleMap.effects.splice(0,battleMap.effects.length-90);
 battleMap.effects.push({type:'slash',x:tok.x,y:tok.y,start:battleMap.time,dur:240,crit:!!isCrit});
}
function battleMapOnDamage(unitId,amount,isCrit,isMiss,isHeal){
 if(!combat||battleMap.combatRef!==combat)return;
 const tok=battleMapFindToken(unitId);
 if(!tok)return;
 if(battleMap.floats.length>80)battleMap.floats.splice(0,battleMap.floats.length-60);
 const dir=battleMapRand()<0.5?-1:1;
 const text=isMiss?L('мимо','miss'):((isHeal?'+':'')+amount);
 let color='#f2e3c8',size=14;
 if(isCrit){color='#ffd700';size=18}
 else if(isMiss){color='#9a9090';size=12}
 else if(isHeal){color='#68d391';size=15}
 battleMap.floats.push({
  text,x:tok.x+(battleMapRand()*10-5),y:tok.y-24,
  start:battleMap.time,dur:isCrit?1150:1000,
  dx:dir*(18+battleMapRand()*36),rot:(battleMapRand()*10-5),color,size
 });
}
function battleMapOnUnitHeal(unitId,amount){
 battleMapOnDamage(unitId,amount,false,false,true);
}
function battleMapHitFlash(unitId,isCrit){
 battleMapOnHit(unitId,isCrit,0.2);
}
function battleMapUpdate(dtMs){
 if(!combat||battleMap.combatRef!==combat)return;
 if(combat.finished)return;
 if(!battleMap.playerToken)return;
 const dt=Math.max(0,Math.min(120,Number(dtMs)||0));
 if(!dt)return;
 battleMap.time+=dt;
 const player=(combat.allies||[]).find(a=>a&&a.isPlayer);
 if(!player)return;
 battleMapUnitRange(player);
 const pt=battleMap.playerToken;
 const manual=isManualCombat();
 const ultBusy=!!battleMap.pendingUltimate;
 if(ultBusy){
  const pu=battleMap.pendingUltimate;
  const ultTok=pu.targetId?battleMapFindToken(pu.targetId):battleMapNearestEnemyToken();
  if(!ultTok||!ultTok.unit||ultTok.unit.hp<=0){
   battleMap.pendingUltimate=null;
  }else{
   const range=pu.range!=null?pu.range:battleMapSkillRange({school:'phys'},player);
   const stop=battleMapApproachStop(range);
   const dx=ultTok.x-pt.x,dy=ultTok.y-pt.y,dist=Math.sqrt(dx*dx+dy*dy);
   if(isFinite(range)&&dist>stop+0.0001){
    battleMapMoveTowardRange(pt,ultTok.x,ultTok.y,manual?BATTLE_MAP_SPEED_PLAYER:BATTLE_MAP_SPEED_AUTO,dt,stop);
   }else if(!combat.playerPending){
    battleMap.pendingUltimate=null;
    if(typeof useUltimate==='function')useUltimate();
   }
  }
 }
 let chaseToken=null;
 const selected=battleMapSelectedToken();
 let autoTarget=manual?null:battleMapEnsureAutoTarget();
 const target=manual?(selected||autoTarget):autoTarget;
 if(!ultBusy&&!manual&&target&&!combat.playerPending){
  const range=battleMapNextActionRange(player);
  const stop=battleMapApproachStop(range);
  const dx=target.x-pt.x,dy=target.y-pt.y,dist=Math.sqrt(dx*dx+dy*dy);
  if(dist>stop+0.0001) battleMapMoveTowardRange(pt,target.x,target.y,BATTLE_MAP_SPEED_AUTO,dt,stop);
 }
 if(ultBusy){
  /* Пока игрок идёт на дистанцию ульты, обычные действия и движение не запускаются */
 }else if(battleMap.pendingManualAction&&manual){
  const act=battleMap.pendingManualAction;
  chaseToken=act.targetId?battleMapFindToken(act.targetId):battleMapSelectedToken();
  if(!chaseToken||!chaseToken.unit||chaseToken.unit.hp<=0){battleMap.pendingManualAction=null}
  else{
   const range=act.range!=null?act.range:battleMapUnitRange(player);
   const stop=battleMapApproachStop(range);
   const dx=chaseToken.x-pt.x,dy=chaseToken.y-pt.y,dist=Math.sqrt(dx*dx+dy*dy);
   if(isFinite(range)&&dist>stop+0.0001) battleMapMoveTowardRange(pt,chaseToken.x,chaseToken.y,BATTLE_MAP_SPEED_PLAYER,dt,stop);
   else if(combat.currentTime>=combat.playerNextActionAt&&!combat.playerPending){
    const ok=manualCombatCast(act.slotIndex,act.isBasic);
    if(ok)battleMap.pendingManualAction=null;
   }
  }
 }else if(manual&&combat.playerPending){
  /* Во время каста игрок стоит на месте */
 }else if(manual&&battleMap.joystick.active&&(Math.abs(battleMap.joystick.x)>0.08||Math.abs(battleMap.joystick.y)>0.08)){
  const len=Math.sqrt(battleMap.joystick.x*battleMap.joystick.x+battleMap.joystick.y*battleMap.joystick.y)||1;
  pt.x+=battleMap.joystick.x/len*BATTLE_MAP_SPEED_PLAYER*dt/1000;
  pt.y+=battleMap.joystick.y/len*BATTLE_MAP_SPEED_PLAYER*dt/1000;
  battleMap.moveTarget=null;
 }else if(manual&&battleMap.moveTarget&&!battleMap.pendingManualAction){
  const d=battleMapMoveToward(pt,battleMap.moveTarget.x,battleMap.moveTarget.y,BATTLE_MAP_SPEED_PLAYER,dt);
  if(d<=5)battleMap.moveTarget=null;
 }
 if(manual&&battleMap.attackHeld&&!battleMap.pendingManualAction&&!battleMap.pendingUltimate&&!combat.playerPending&&combat.currentTime>=combat.playerNextActionAt){
  manualCombatCast(null,true);
 }
 battleMapClampToken(pt);
 for(let i=0;i<battleMap.mobs.length;i++){
  const tok=battleMap.mobs[i];
  if(!tok||!tok.unit)continue;
  const alive=tok.unit.hp>0;
  if(!alive)continue;
  const unit=tok.unit;
  const spawnX=tok.spawnX!=null?tok.spawnX:tok.homeX;
  const spawnY=tok.spawnY!=null?tok.spawnY:tok.homeY;
  const sp=unit.isBoss?BATTLE_MAP_MOB_SPEED_BOSS:(unit.archetype==='fast'?BATTLE_MAP_MOB_SPEED_FAST:BATTLE_MAP_MOB_SPEED_NORMAL);
  const distPlayer=battleMap.distance(tok.x,tok.y,pt.x,pt.y);
  const distSpawn=battleMap.distance(tok.x,tok.y,spawnX,spawnY);
  const playerFromSpawn=battleMap.distance(pt.x,pt.y,spawnX,spawnY);
  if(tok.returning){
   if(distSpawn>3) battleMapMoveToward(tok,spawnX,spawnY,sp,dt);
   else{
    tok.x=spawnX;tok.y=spawnY;
    tok.returning=false;tok.aggro=false;tok.attackFirst=false;unit.attackFirst=false;
    tok.roamX=tok.x;tok.roamY=tok.y;
    tok.roamNextAt=battleMap.time+1+battleMapRand()*3;
   }
   battleMapClampToken(tok);
   continue;
  }
  if((tok.aggro||tok.attackFirst||unit.attackFirst)&&playerFromSpawn>BATTLE_MAP_LEASH_RANGE){
   tok.aggro=false;tok.attackFirst=false;tok.returning=true;unit.attackFirst=false;
   battleMapClampToken(tok);
   continue;
  }
  const aggroRange=battleMapUnitAggro(unit);
  if(!tok.aggro&&(distPlayer<=aggroRange||tok.attackFirst||unit.attackFirst))tok.aggro=true;
  if(tok.aggro){
   const range=battleMapUnitRange(unit);
   if(distPlayer>range+0.0001) battleMapMoveTowardRange(tok,pt.x,pt.y,sp,dt,range);
  }else{
   if(battleMap.time>=tok.roamNextAt){
    tok.roamNextAt=battleMap.time+1800+battleMapRand()*2800;
    const ang=battleMapRand()*Math.PI*2;
    const rad=10+battleMapRand()*30;
    tok.roamX=spawnX+Math.cos(ang)*rad;
    tok.roamY=spawnY+Math.sin(ang)*rad;
   }
   const dx=tok.roamX-tok.x,dy=tok.roamY-tok.y;
   if(Math.abs(dx)>4||Math.abs(dy)>4)battleMapMoveToward(tok,tok.roamX,tok.roamY,BATTLE_MAP_SPEED_ROAM,dt);
  }
  battleMapClampToken(tok);
 }
 /* Мягкие коллизии токенов: не даём кружкам слипаться */
 const tokens=[pt].concat(battleMap.allyTokens||[],battleMap.mobs||[]).filter(t=>t&&t.unit&&t.unit.hp>0);
 for(let i=0;i<tokens.length;i++){
  for(let j=i+1;j<tokens.length;j++){
   const a=tokens[i],b=tokens[j];
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy);
   const minD=(a.radius||BATTLE_MAP_RADIUS)+(b.radius||BATTLE_MAP_RADIUS)-4;
   if(d>0&&d<minD){
    const push=(minD-d)*0.5;
    const nx=dx/d,ny=dy/d;
    if(!a.isPlayer){a.x-=nx*push;a.y-=ny*push}
    if(!b.isPlayer){b.x+=nx*push;b.y+=ny*push}
    battleMapClampToken(a);battleMapClampToken(b);
   }
  }
 }
 for(let i=battleMap.projectiles.length-1;i>=0;i--){
  const p=battleMap.projectiles[i];
  const tgt=p.toId?battleMapFindToken(p.toId):null;
  if(tgt){p.tx=tgt.x;p.ty=tgt.y-8}
  const prog=(battleMap.time-p.start)/Math.max(1,p.dur);
  if(prog>=1){
   if(battleMap.effects.length<140)battleMap.effects.push({type:'impact',x:p.tx,y:p.ty,start:battleMap.time,dur:340,crit:false});
   battleMap.projectiles.splice(i,1);
  }
 }
 battleMap.effects=battleMap.effects.filter(e=>battleMap.time-e.start<e.dur);
 battleMap.floats=battleMap.floats.filter(f=>battleMap.time-f.start<f.dur);
 battleMapSyncTargetInfo();
}
battleMap.distance=function(ax,ay,bx,by){const dx=bx-ax,dy=by-ay;return Math.sqrt(dx*dx+dy*dy)};
function battleMapFrame(nowMs){
 if(!combat||combat.finished)return;
 if(battleMap.combatRef!==combat)battleMapBindCombat();
 const now=Number(nowMs)||0;
 const dt=battleMap.frameSeen?Math.max(0,Math.min(100,now-battleMap.lastFrame)):16;
 battleMap.frameSeen=true;battleMap.lastFrame=now;
 battleMapUpdate(dt);
 if(battleMap.ctx)battleMapRender();
}
let battleMapRafId=null;
function startBattleMapLoop(){
 if(typeof requestAnimationFrame!=='function')return;
 if(battleMapRafId!=null)return;
 if(typeof combat==='undefined'||!combat||combat.finished)return;
 const step=now=>{
  battleMapRafId=null;
  if(typeof combat==='undefined'||!combat||combat.finished)return;
  battleMapFrame(now);
  if(typeof combat!=='undefined'&&combat&&!combat.finished)battleMapRafId=requestAnimationFrame(step);
 };
 battleMapRafId=requestAnimationFrame(step);
}
function stopBattleMapLoop(){
 if(battleMapRafId!=null&&typeof cancelAnimationFrame==='function'){
  try{cancelAnimationFrame(battleMapRafId)}catch(e){}
 }
 battleMapRafId=null;
}
function battleMapRoundRect(ctx,x,y,w,h,r){
 if(!ctx)return;
 const rr=Math.min(r,w/2,h/2);
 ctx.beginPath();
 ctx.moveTo(x+rr,y);
 ctx.arcTo(x+w,y,x+w,y+h,rr);
 ctx.arcTo(x+w,y+h,x,y+h,rr);
 ctx.arcTo(x,y+h,x,y,rr);
 ctx.arcTo(x,y,x+w,y,rr);
 ctx.closePath();
}
function battleMapEmojiFont(px){
 return 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
}
function battleMapLungeOffset(tok,now){
 if(!tok||tok.swingStart<0||!tok.swingDur)return {x:0,y:0};
 const p=(battleMap.time-tok.swingStart)/tok.swingDur;
 if(p<0||p>1)return {x:0,y:0};
 if(tok.swingKind!=='melee'){
  const recoil=Math.max(0,Math.sin(Math.min(1,p*4)*Math.PI))*4;
  return {x:0,y:-recoil};
 }
 let target=null;
 if(tok.isPlayer)target=tok.swingTargetId?battleMapFindToken(tok.swingTargetId):battleMapSelectedToken();
 else target=tok.swingTargetId?battleMapFindToken(tok.swingTargetId):battleMap.playerToken;
 if(!target)return {x:0,y:0};
 let amp=0;
 if(p>0.68){
  const q=(p-0.68)/0.32;
  amp=Math.sin(q*Math.PI)*Math.min(18,Math.max(8,battleMap.distance(tok.x,tok.y,target.x,target.y)*0.35));
 }else{
  const q=p/0.68;
  amp=-Math.sin(q*Math.PI)*4;
 }
 const dx=target.x-tok.x,dy=target.y-tok.y,len=Math.sqrt(dx*dx+dy*dy)||1;
 return {x:dx/len*amp,y:dy/len*amp};
}
function battleMapDrawToken(ctx,tok,now){
 if(!tok||!tok.unit)return;
 const unit=tok.unit;
 const alive=unit.hp>0;
 const isSelected=unit.id===battleMap.selectedTargetId;
 const lunge=battleMapLungeOffset(tok,now);
 let shakeX=0,shakeY=0;
 if(tok.hitStart>=0){
  const hp=(battleMap.time-tok.hitStart)/tok.hitDur;
  if(hp>=0&&hp<1){
   const decay=1-hp;
   const amp=(tok.hitStrength||4)*decay;
   shakeX=Math.sin(hp*42)*amp;
   shakeY=Math.cos(hp*35)*amp*0.4;
  }
 }
 const x=tok.x+lunge.x+shakeX,y=tok.y+lunge.y+shakeY;
 const r=tok.radius||BATTLE_MAP_RADIUS;
 ctx.save();
 ctx.globalAlpha=alive?(tok.isReserve?0.82:1):0.32;
 /* Тень */
 ctx.beginPath();
 ctx.ellipse(x,y+r*0.82,r*0.82,r*0.34,0,0,Math.PI*2);
 ctx.fillStyle='rgba(0,0,0,.42)';
 ctx.fill();
 const isEnemy=!unit.isPlayer&&!battleMap.allyTokens.some(t=>t===tok);
 let outline='#e0b468';
 if(unit.isPlayer)outline='#e0b468';
 else if(unit.isBoss)outline='#b794f4';
 else if(unit.isElite)outline='#ffd479';
 else if(isEnemy)outline='#c94a4a';
 else outline='#68d391';
 if(tok.isReserve&&isEnemy)outline='#9a6a4a';
 /* Подсветка выбранной цели / ретикл */
 if(isSelected&&alive&&isEnemy){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(battleMap.time/650);
  ctx.strokeStyle='rgba(255,224,160,.95)';
  ctx.lineWidth=2;
  ctx.setLineDash([7,5]);
  ctx.beginPath();ctx.arc(0,0,r+9,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([]);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   ctx.beginPath();
   ctx.moveTo(Math.cos(a)*(r+13),Math.sin(a)*(r+13));
   ctx.lineTo(Math.cos(a)*(r+19),Math.sin(a)*(r+19));
   ctx.stroke();
  }
  ctx.restore();
 }
 /* Круг токена */
 const grad=ctx.createRadialGradient(x-r*0.35,y-r*0.4,r*0.1,x,y,r);
 if(unit.isPlayer){grad.addColorStop(0,'#3a3224');grad.addColorStop(1,'#17140f')}
 else if(isEnemy){grad.addColorStop(0,'#3a1e1e');grad.addColorStop(1,'#1a1010')}
 else{grad.addColorStop(0,'#22342a');grad.addColorStop(1,'#101a14')}
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
 ctx.fillStyle=grad;ctx.fill();
 ctx.lineWidth=isSelected&&isEnemy?3:2.5;
 ctx.strokeStyle=outline;
 ctx.stroke();
 if(unit.isElite||unit.isBoss){
  ctx.beginPath();ctx.arc(x,y,r+4,0,Math.PI*2);
  ctx.strokeStyle=unit.isBoss?'rgba(183,148,244,.45)':'rgba(255,212,121,.45)';
  ctx.lineWidth=2;ctx.stroke();
 }
 /* Вспышка полученного урона */
 if(tok.hitStart>=0){
  const hp=(battleMap.time-tok.hitStart)/tok.hitDur;
  if(hp>=0&&hp<1){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
   ctx.fillStyle='rgba(255,235,210,'+(0.38*(1-hp)).toFixed(3)+')';
   ctx.fill();
  }
 }
 /* Иконка юнита */
 ctx.font=Math.round(r*1.12)+battleMapEmojiFont();
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#fff';
 ctx.fillText(unit.avatar||'?',x,y+1);
 /* Маленькая иконка оружия игрока */
 if(unit.isPlayer&&unit.weaponIcon){
  ctx.font='13px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
  ctx.fillText(unit.weaponIcon,x+r*0.78,y+r*0.62);
 }
 /* Имя и уровень */
 const nameStr=(unit.isElite?'⭐ ':'')+formatUnitName(unit)+' Lv'+unit.level;
 ctx.font='bold 10px system-ui,-apple-system,sans-serif';
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';
 ctx.strokeText(nameStr,x,y-r-19);
 ctx.fillStyle=unit.isElite?'#ffd479':(unit.isPlayer?'#f2e3c8':(isEnemy?'#f0b0a8':'#a8e6b8'));
 ctx.fillText(nameStr,x,y-r-19);
 /* Полоса HP */
 const bw=Math.min(66,r*2.4),bh=7,bx=x-bw/2,by=y+r+7;
 battleMapRoundRect(ctx,bx,by,bw,bh,3);
 ctx.fillStyle='rgba(10,8,6,.9)';ctx.fill();
 const ratio=unit.maxHp>0?Math.max(0,Math.min(1,unit.hp/unit.maxHp)):0;
 if(ratio>0){
  const fw=Math.max(0,(bw-2)*ratio);
  battleMapRoundRect(ctx,bx+1,by+1,fw,bh-2,2);
  ctx.fillStyle=unit.isPlayer?'#68d391':(isEnemy?'#d9534f':'#5aa0d9');
  ctx.fill();
 }
 battleMapRoundRect(ctx,bx,by,bw,bh,3);
 ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=1;ctx.stroke();
 /* Полоса каста над токеном игрока */
 if(unit.isPlayer&&combat&&!combat.finished&&combat.playerPending&&combat.playerPending.sk){
  const pend=combat.playerPending;
  const dur=Math.max(1,pend.duration||1);
  let elapsed=0;
  if(combat.tickTimer&&pend.startReal!=null)elapsed=Math.max(0,Math.min(dur,combatNow()-pend.startReal));
  else elapsed=Math.max(0,Math.min(dur,combat.currentTime-(pend.startAt||0)));
  const cw=Math.min(76,r*2.7),ch=6,cx=x-cw/2,cy=y-r-34;
  battleMapRoundRect(ctx,cx,cy,cw,ch,3);
  ctx.fillStyle='rgba(10,8,6,.92)';ctx.fill();
  if(elapsed>0){
   battleMapRoundRect(ctx,cx+1,cy+1,Math.max(0,(cw-2)*(elapsed/dur)),ch-2,2);
   ctx.fillStyle='#e0b468';ctx.fill();
  }
  battleMapRoundRect(ctx,cx,cy,cw,ch,3);
  ctx.strokeStyle='rgba(224,180,104,.85)';ctx.lineWidth=1;ctx.stroke();
  ctx.font='11px "Segoe UI Emoji","Apple Color Emoji",serif';
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillText(pend.sk.icon||'⚔',x,cy-3);
 }
 ctx.restore();
}
function battleMapRender(){
 const ctx=battleMap.ctx;
 if(!ctx)return;
 const W=battleMap.width||360,H=battleMap.height||460;
 const now=battleMap.time;
 ctx.save();
 ctx.clearRect(0,0,W,H);
 /* Фон арены */
 const bg=ctx.createLinearGradient(0,0,0,H);
 bg.addColorStop(0,'#15120e');
 bg.addColorStop(0.55,'#1d1812');
 bg.addColorStop(1,'#0f0d0b');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 /* Сетка-плитка */
 ctx.strokeStyle='rgba(224,180,104,.055)';
 ctx.lineWidth=1;
 const cell=48;
 ctx.beginPath();
 for(let x=cell/2;x<W;x+=cell){ctx.moveTo(x,0);ctx.lineTo(x,H)}
 for(let y=cell/2;y<H;y+=cell){ctx.moveTo(0,y);ctx.lineTo(W,y)}
 ctx.stroke();
 /* Виньетка */
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.25,W/2,H/2,Math.max(W,H)*0.72);
 vg.addColorStop(0,'rgba(0,0,0,0)');
 vg.addColorStop(1,'rgba(0,0,0,.55)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='rgba(224,180,104,.22)';
 ctx.lineWidth=2;
 battleMapRoundRect(ctx,2,2,W-4,H-4,8);ctx.stroke();
 const pt=battleMap.playerToken;
 const target=battleMapSelectedToken();
 /* Кольцо дальности атаки игрока */
 if(pt){
  const range=battleMapUnitRange(pt.unit);
  ctx.save();
  ctx.beginPath();ctx.arc(pt.x,pt.y,range,0,Math.PI*2);
  ctx.setLineDash([6,6]);
  ctx.strokeStyle='rgba(224,180,104,.28)';
  ctx.lineWidth=1.5;ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle='rgba(224,180,104,.035)';ctx.fill();
  ctx.restore();
  /* Линия наведения на выбранную цель */
  if(target&&target!==pt&&target.unit&&target.unit.hp>0){
   const dist=battleMap.distance(pt.x,pt.y,target.x,target.y);
   ctx.save();
   ctx.beginPath();ctx.moveTo(pt.x,pt.y);ctx.lineTo(target.x,target.y);
   ctx.setLineDash([5,6]);
   ctx.strokeStyle=dist>range?'rgba(255,120,100,.32)':'rgba(255,224,160,.24)';
   ctx.lineWidth=1.2;ctx.stroke();
   ctx.restore();
  }
 }
 /* Токены: сортировка по Y для перекрытия */
 const all=[];
 if(pt&&pt.unit&&pt.unit.hp>0)all.push(pt);
 (battleMap.allyTokens||[]).forEach(t=>{if(t&&t.unit&&t.unit.hp>0)all.push(t)});
 (battleMap.mobs||[]).forEach(t=>{if(t&&t.unit&&t.unit.hp>0&&!t.respawnAt)all.push(t)});
 all.sort((a,b)=>a.y-b.y);
 for(let i=0;i<all.length;i++)battleMapDrawToken(ctx,all[i],now);
 /* Снаряды */
 for(let i=0;i<battleMap.projectiles.length;i++){
  const p=battleMap.projectiles[i];
  const prog=Math.max(0,Math.min(1,(battleMap.time-p.start)/Math.max(1,p.dur)));
  const x=p.x1+(p.tx-p.x1)*prog,y=p.y1+(p.ty-p.y1)*prog;
  const ang=Math.atan2(p.ty-p.y1,p.tx-p.x1);
  ctx.save();
  ctx.translate(x,y);
  if(p.kind==='arrow'){
   ctx.rotate(ang);
   ctx.strokeStyle='#e8d9b0';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(8,0);ctx.stroke();
   ctx.fillStyle='#ffd27a';
   ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(5,-3.5);ctx.lineTo(5,3.5);ctx.closePath();ctx.fill();
  }else{
   const glow=ctx.createRadialGradient(0,0,1,0,0,11);
   glow.addColorStop(0,'rgba(255,255,255,.95)');
   glow.addColorStop(0.35,'rgba(160,210,255,.85)');
   glow.addColorStop(1,'rgba(100,150,255,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#dfefff';ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='rgba(160,210,255,.45)';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-Math.cos(ang)*15,-Math.sin(ang)*15);ctx.stroke();
  }
  ctx.restore();
 }
 /* Эффекты: вспышки, кольца, дуги удара */
 for(let i=0;i<battleMap.effects.length;i++){
  const e=battleMap.effects[i];
  const p=Math.max(0,Math.min(1,(battleMap.time-e.start)/Math.max(1,e.dur)));
  if(e.type==='impact'){
   const r=8+p*30;
   ctx.save();
   ctx.globalAlpha=1-p;
   ctx.beginPath();ctx.arc(e.x,e.y,r,0,Math.PI*2);
   ctx.strokeStyle=e.crit?'rgba(255,224,102,.95)':'rgba(255,224,160,.85)';
   ctx.lineWidth=e.crit?3:2;ctx.stroke();
   ctx.beginPath();ctx.arc(e.x,e.y,Math.max(1,6*(1-p)),0,Math.PI*2);
   ctx.fillStyle=e.crit?'rgba(255,236,150,.8)':'rgba(255,245,220,.7)';ctx.fill();
   ctx.restore();
  }else if(e.type==='slash'){
   ctx.save();
   ctx.translate(e.x,e.y);
   ctx.rotate(-0.8+p*1.6);
   ctx.globalAlpha=(1-p)*0.9;
   ctx.beginPath();ctx.arc(0,0,34+p*8,-0.9,0.9);
   ctx.strokeStyle=e.crit?'#ffe066':'#ffd9a0';
   ctx.lineWidth=e.crit?5:3.5;ctx.lineCap='round';ctx.stroke();
   ctx.restore();
  }
 }
 /* Всплывающие цифры */
 for(let i=0;i<battleMap.floats.length;i++){
  const f=battleMap.floats[i];
  const p=Math.max(0,Math.min(1,(battleMap.time-f.start)/Math.max(1,f.dur)));
  const ease=1-(1-p)*(1-p);
  const fx=f.x+f.dx*ease;
  const fy=f.y-ease*58;
  ctx.save();
  ctx.globalAlpha=p<0.1?p/0.1:(p>0.75?(1-p)/0.25:1);
  ctx.font='bold '+f.size+'px system-ui,-apple-system,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';
  ctx.strokeText(String(f.text),fx,fy);
  ctx.fillStyle=f.color||'#f2e3c8';
  ctx.fillText(String(f.text),fx,fy);
  ctx.restore();
 }
 ctx.restore();
}
/* Хук при смене языка/перерисовке боя */
function battleMapRefreshUI(){
 if(typeof document==='undefined')return;
 battleMapInit();
 battleMap.autoBtn=document.getElementById('btn-combat-auto');
 battleMap.targetInfoEl=document.getElementById('arena-target-info');
 battleMap.wrap=document.getElementById('combat-arena');
 battleMap.attackBtn=document.getElementById('btn-combat-attack');
 battleMap.joystickEl=document.getElementById('combat-joystick');
 battleMap.joystickKnob=document.getElementById('combat-joystick-knob');
 battleMap.canvas=battleMap.canvas||document.getElementById('battle-canvas');
 if(combat)battleMapBindCombat();
 battleMapUpdateAutoUI();
 if(combat)battleMapSyncTargetInfo();
 if(battleMap.ctx)battleMapRender();
}
