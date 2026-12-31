const {mountGame}=require('./lib/harness');
const {w,errs,close}=mountGame();
const ev=c=>w.eval(c);
const $=id=>w.document.getElementById(id);
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.01:eps);
const pointer=(el,type,x,y,extra)=>{
 const opts=Object.assign({bubbles:true,cancelable:true,clientX:x||0,clientY:y||0,button:0},extra||{});
 const e=new w.MouseEvent(type,opts);
 Object.defineProperty(e,'pointerId',{value:opts.pointerId!=null?opts.pointerId:1});
 el.dispatchEvent(e);
 return e;
};

w.goToLogin();w.submitLogin({preventDefault(){}});
w.setCreationNick('HuntTester');w.selectCreationClass('warrior');w.confirmCreation();
w.Math.random=()=>0.9;

function freshCombat(zone,mob){
 ev(`(()=>{
  if(typeof combat!=='undefined'&&combat){clearRespawnTimer();stopCombatTick();combat=null;}
  farmSession=null;
  state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;
  state.skillCooldowns={};
  state.autoPotion={enabled:false,threshold:35};
 })()`);
 w.startCombat(mob||'rat',zone||'forest');
 ev('stopCombatTick();');
}

/* 1. Константы, стартовая раскладка, дальности и исключения поддержки */
freshCombat();
assert(ev('BATTLE_MAP_RADIUS')===24&&ev('BATTLE_MAP_ZOOM')===2/3,'R=24 и zoom=2/3');
assert(ev('BATTLE_MAP_MELEE_RANGE')===54&&ev('BATTLE_MAP_RANGED_RANGE')===96&&ev('BATTLE_MAP_AGGRO_RANGE')===48&&ev('BATTLE_MAP_LEASH_RANGE')===144,'дистанции 54/96/48/144');
assert(ev('BATTLE_MAP_SPEED_PLAYER')===127.5&&ev('BATTLE_MAP_SPEED_AUTO')===137.5&&ev('BATTLE_MAP_MOB_SPEED_BOSS')===41&&ev('BATTLE_MAP_MOB_SPEED_FAST')===46&&ev('BATTLE_MAP_MOB_SPEED_NORMAL')===32&&ev('BATTLE_MAP_SPEED_ROAM')===16,'скорости уменьшены ровно вдвое');
assert(ev('battleMap.width')===540&&ev('battleMap.height')===690&&ev('battleMap.zoom')===2/3,'мировые размеры 540×690 при CSS 360×460 и zoom 2/3');
assert(ev('battleMap.mobs.length')===3&&ev('battleMap.reserves.length')===2,'один активный и два резервных моба');
assert(ev('battleMap.mobs.every(t=>Number.isFinite(t.spawnX)&&Number.isFinite(t.spawnY)&&t.spawnX===t.homeX&&t.spawnY===t.homeY)'),'у каждого моба есть фиксированный базовый spawnX/spawnY');
assert(ev('battleMap.playerToken.x')===270&&ev('battleMap.playerToken.y')===552,'игрок стартует в (270,552)');
assert(ev('Math.hypot(battleMap.playerToken.x-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x,battleMap.playerToken.y-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y)<=54+0.001'),'активный моб стартует в ближней дальности');
assert(ev('battleMapSkillIsSupport({type:"block"})&&battleMapSkillIsSupport({type:"evade"})&&battleMapSkillIsSupport({type:"guard"})&&battleMapSkillIsSupport({type:"buff"})&&battleMapSkillIsSupport({id:"w_wall"})&&battleMapSkillIsSupport({name:"Щитовая стена"})&&battleMapSkillIsSupport({healBase:10})'),'поддержка/защита/лечение распознаются как exempt-умения');
assert(ev('!battleMapSkillIsSupport({id:"pr_shieldbash",type:"attack"})&&!battleMapSkillIsSupport({type:"attack"})'),'атакующие умения не считаются поддержкой');
assert(ev('battleMapSkillRange({type:"buff"},combat.allies[0])===Infinity')&&ev('battleMapSkillRange({type:"attack",school:"phys"},combat.allies[0])===54')&&ev('battleMapSkillRange({type:"attack",school:"magic"},combat.allies[0])===96'),'дальности умений: поддержка ∞, физ 54, магия 96');
assert(ev('getWeaponAttackRange({weaponType:"crossbow"})===96&&getWeaponAttackRange({weaponType:"staff"})===96&&getWeaponAttackRange({weaponType:"sphere"})===96&&getWeaponAttackRange({weaponType:"book"})===96&&getWeaponAttackRange({weaponType:"axe"})===54&&getWeaponAttackRange({weaponType:"fists"})===54&&getWeaponAttackRange({weaponType:"spear"})===54&&getWeaponAttackRange({weaponType:"dagger"})===54'),'оружие: луки/арбалеты/магия 96, ближнее 54');
/* useDefense не требует дистанции */
ev('battleMap.playerToken.x=20;battleMap.playerToken.y=70;combat.currentTime=1000;combat.defenseReadyAt=0;useDefense();');
assert(ev('combat.playerDefendUntil')>1000,'useDefense срабатывает без проверки дистанции');

/* 2. Непрерывное убийство: без сброса сцены, награды ровно один раз, HP/КД/токен сохранены */
freshCombat();
ev(`(()=>{
 window.__c=combat;window.__p=combat.allies[0];window.__pt=battleMap.playerToken;
 window.__enemy=combat.enemies[0];
 window.__mat=Object.keys(MATERIALS)[0];
 window.__enemy._huntDrops=[{matId:window.__mat,chance:1,min:1,max:1,guaranteed:true}];
 window.__enemy.maxHp=100;window.__enemy.hp=0;
 window.__p.hp=77;window.__p.maxHp=Math.max(100,window.__p.maxHp);
 battleMap.playerToken.x=123.4;battleMap.playerToken.y=345.6;
 state.skillCooldowns.w_crush=4321;
 combat.currentTime=5000;
 window.__before={credits:state.credits,xp:state.xp,level:state.level,fights:state.fights,wins:state.wins,fsKills:farmSession?farmSession.kills||0:null,fsCredits:farmSession?farmSession.credits||0:null,fsXp:farmSession?farmSession.xp||0:null,mat:state.materials[window.__mat]||0,reward:window.__enemy.rewardCredits||0,xpGain:window.__enemy.xp||0};
 window.__kill1=handleContinuousHuntKill(window.__enemy);
})()`);
assert(ev('window.__kill1')===true&&ev('combat.finished')===false&&ev('currentScreen')==='combat'&&!ev('combat.respawnTimer'),'убийство в охоте не завершает бой и не ставит старый таймер сцены');
assert(ev('combat===window.__c&&battleMap.playerToken===window.__pt&&battleMap.playerToken.x===123.4&&battleMap.playerToken.y===345.6'),'бой, токен и точные координаты игрока сохранены');
assert(ev('combat.allies[0]===window.__p&&combat.allies[0].hp===77&&state.currentHp===77'),'HP игрока и state.currentHp сохранены');
assert(ev('state.skillCooldowns.w_crush===4321'),'кулдауны умений сохраняются');
assert(ev('state.credits-window.__before.credits===window.__before.reward'),'золото начислено мгновенно один раз');
assert(ev('state.xp>window.__before.xp||state.level>window.__before.level'),'опыт начислен мгновенно');
assert(ev('(state.materials[window.__mat]||0)-window.__before.mat===1'),'гарантированный лут начислен мгновенно');
assert(ev('farmSession&&farmSession.kills===window.__before.fsKills+1&&farmSession.credits===window.__before.fsCredits+window.__before.reward&&farmSession.xp===window.__before.fsXp+window.__before.xpGain'),'серия farmSession обновлена сразу');
assert(ev('state.fights===window.__before.fights+1&&state.wins===window.__before.wins+1'),'счётчики боёв/побед увеличены один раз');
assert(ev('window.__enemy.hp===0&&window.__enemy._deathHandled===true&&battleMapFindToken(window.__enemy.id).respawnAt===8000'),'мёртвый моб помечен и получает respawnAt=+3000 мс');
assert(ev('combat.enemies[0]!==window.__enemy&&combat.enemies[0].hp>0&&battleMap.reserves.includes(window.__enemy)'),'канонический враг сразу заменён ближайшим живым резервом');
assert(ev('JSON.parse(localStorage.getItem(SAVE_KEY)).currentHp===77'),'сохранение синхронизирует currentHp');
ev(`(()=>{
 window.__after={credits:state.credits,xp:state.xp,level:state.level,fights:state.fights,wins:state.wins,fsKills:farmSession.farmSession===undefined?farmSession.kills:farmSession.kills,fsCredits:farmSession.credits,fsXp:farmSession.xp,mat:state.materials[window.__mat]||0};
 window.__kill2=handleContinuousHuntKill(window.__enemy);
 window.__same=state.credits===window.__after.credits&&state.xp===window.__after.xp&&state.level===window.__after.level&&state.fights===window.__after.fights&&state.wins===window.__after.wins&&farmSession.kills===window.__after.fsKills&&farmSession.credits===window.__after.fsCredits&&farmSession.xp===window.__after.fsXp&&(state.materials[window.__mat]||0)===window.__after.mat;
})()`);
assert(ev('window.__kill2')===true&&ev('window.__same')===true,'повторная обработка того же убийства не дублирует награды/лут/серию');
/* На мёртвого моба нельзя навестись/нажать, пока он не возродился */
assert(ev('(()=>{const t=battleMapFindToken(window.__enemy.id);return battleMapHitTestEnemy(t.x,t.y)!==t&&battleMapNearestEnemyToken()!==t})()'),'мёртвый моб не выбирается и не находится тапом');

/* 3. Респавн через 3000 мс: полный HP, очистка состояний, фиксированный spawn, смещение 30–50 */
freshCombat();
ev(`(()=>{
 window.__enemy=combat.enemies[0];
 window.__tok=battleMapFindToken(window.__enemy.id);
 window.__baseX=window.__tok.spawnX;window.__baseY=window.__tok.spawnY;
 window.__enemy.maxHp=123;window.__enemy.hp=0;
 window.__enemy.dots=[{kind:'poison',dmg:5,intervalMs:1000,nextTickAt:99999,expiresAt:99999,sourceId:'player'}];
 window.__enemy.debuffs=[{stat:'pDef',pct:0.2,expiresAt:99999}];
 window.__enemy.mark={pct:0.1,expiresAt:99999};window.__enemy.trap={expiresAt:99999};
 window.__enemy.shield=20;window.__enemy.finisherTriggered=true;window.__enemy.nextAttackMult=2;window.__enemy.buffUntil=9999;window.__enemy.attackFirst=true;
 combat.currentTime=1000;
 handleContinuousHuntKill(window.__enemy);
})()`);
assert(ev('HUNT_MOB_RESPAWN_MS')===3000&&ev('window.__tok.respawnAt')===4000,'респавн запланирован ровно через 3000 мс');
ev('combat.currentTime=3999;continuousHuntProcessRespawns();');
assert(ev('window.__enemy.hp')===0&&ev('window.__tok.respawnAt')===4000,'до истечения 3000 мс моб остаётся мёртвым');
ev('combat.currentTime=4000;continuousHuntProcessRespawns();');
assert(ev('window.__enemy.hp===window.__enemy.maxHp&&window.__enemy.hp===123&&window.__enemy._deathHandled===false&&window.__enemy._respawnAt===0'),'через 3000 мс моб возрождается с полным HP');
assert(ev('window.__enemy.dots.length===0&&window.__enemy.debuffs.length===0&&!window.__enemy.mark&&!window.__enemy.trap&&window.__enemy.shield===0&&window.__enemy.finisherTriggered===false&&window.__enemy.nextAttackMult===1&&window.__enemy.buffUntil===0&&window.__enemy.attackFirst===false'),'состояние/эффекты/щит/баффы моба очищены при респавне');
assert(ev('window.__tok.respawnAt===0&&window.__tok.deadAt===0&&window.__tok.attackFirst===false&&window.__tok.aggro===false'),'токен возрождённого моба снова активен и спокоен');
assert(ev('window.__tok.spawnX===window.__baseX&&window.__tok.spawnY===window.__baseY'),'базовый spawnX/spawnY не изменился при респавне');
assert(ev('(()=>{const d=Math.hypot(window.__tok.x-window.__baseX,window.__tok.y-window.__baseY);return d>=30-0.001&&d<=50+0.001})()'),'респавн происходит в точке на 30–50 px от базового спавна');
assert(ev('(()=>{const t=window.__tok;return t.x>=28&&t.x<=battleMap.width-28&&t.y>=52&&t.y<=battleMap.height-30})()'),'точка респавна учтена клэмпом границ мира');
assert(ev('battleMapHitTestEnemy(window.__tok.x,window.__tok.y)===window.__tok'),'возрождённый моб снова доступен для наведения');

/* 4. Гарантированный откат респавна у края карты и отсутствие расхода Math.random */
freshCombat();
ev(`(()=>{
 window.__tok=battleMap.mobs.find(t=>t.isReserve);
 window.__tok.spawnX=500;window.__tok.spawnY=300;window.__tok.homeX=500;window.__tok.homeY=300;
 const origRand=battleMapRand,origMath=Math.random;let mathCalls=0;
 battleMapRand=()=>0;
 Math.random=()=>{mathCalls++;return 0.5};
 battleMapRespawnMob(window.__tok.unit);
 Math.random=origMath;battleMapRand=origRand;
 window.__mathCalls=mathCalls;
})()`);
assert(ev('window.__mathCalls')===0,'респавн и арена не расходуют боевой Math.random');
assert(ev('(()=>{const t=window.__tok;const d=Math.hypot(t.x-t.spawnX,t.y-t.spawnY);return d>=30-0.001&&d<=50+0.001&&t.x<=battleMap.width-28})()'),'у правого края откат всё равно даёт смещение 30–50 px');

/* 5. Нет живых мобов: игрок стоит на месте, не бьёт и не кастует; после респавна АВТО продолжает */
freshCombat();
ev(`(()=>{
 const all=continuousHuntAllMobUnits();
 battleMap.playerToken.x=222;battleMap.playerToken.y=333;
 combat.currentTime=1000;
 all.forEach(u=>{u.hp=0;handleContinuousHuntKill(u)});
 combat.playerNextActionAt=0;combat.playerPending={sk:getClassDef().active[0],lv:1,startAt:0,startReal:0,duration:2000};
 all.forEach(u=>{u.nextActionAt=0});
})()`);
assert(ev('continuousHuntAnyLiving()')===false&&ev('continuousHuntAllMobUnits().every(u=>u.hp===0&&u._deathHandled===true)'),'все мобы мертвы и обработаны по одному разу');
ev('combat.currentTime=1800;combatTick();battleMapUpdate(120);');
assert(ev('battleMap.playerToken.x===222&&battleMap.playerToken.y===333'),'без живых мобов игрок остаётся на месте');
assert(ev('combat.playerPending===null&&continuousHuntAnyLiving()===false'),'без живых мобов каст отменён и новых атак нет');
assert(ev('combat.allies[0].hp>0&&combat.enemies[0].hp===0'),'игрок жив, урона по мёртвым нет');
ev('combat.currentTime=3799;combatTick();');
assert(ev('continuousHuntAnyLiving()')===false,'до 3000 мс после убийства мобы ещё не вернулись');
ev('combat.currentTime=4199;combatTick();');
assert(ev('continuousHuntAnyLiving()')===true&&ev('continuousHuntLivingUnits().length===3'),'после 3000 мс все мобы возрождаются');
assert(ev('combat.enemies[0].hp>0&&battleMap.selectedTargetId===combat.enemies[0].id'),'АВТО сразу выбирает живого канонического моба');
assert(ev('combat.playerPending===null'),'вне дальности каст не стартует, игрок только подходит');
const waitDist=ev('(()=>{const t=battleMapFindToken(combat.enemies[0].id);return Math.hypot(battleMap.playerToken.x-t.x,battleMap.playerToken.y-t.y)})()');
ev('for(let i=0;i<5;i++)battleMapUpdate(120);');
const waitDist2=ev('(()=>{const t=battleMapFindToken(combat.enemies[0].id);return Math.hypot(battleMap.playerToken.x-t.x,battleMap.playerToken.y-t.y)})()');
assert(waitDist2<waitDist,'после респавна АВТО сам идёт к ближайшему живому мобу');
ev('(()=>{const t=battleMapFindToken(combat.enemies[0].id);battleMap.playerToken.x=t.x;battleMap.playerToken.y=t.y+20;combat.currentTime=5000;combat.playerNextActionAt=0;})()');
ev('combatTick();');
assert(ev('!!combat.playerPending&&combat.playerPending.sk.id==="w_slash"'),'в АВТО каст начинается, как только цель в дальности');

/* 6. АВТО выбирает ближайшего среди активного и резервов, повышая резерв */
freshCombat();
ev(`(()=>{
 combat.playerPending=null;combat.playerNextActionAt=0;
 battleMap.playerToken.x=200;battleMap.playerToken.y=300;
 const activeTok=battleMapFindToken(combat.enemies[0].id);
 activeTok.x=420;activeTok.y=100;
 window.__resTok=battleMap.mobs.find(t=>t.isReserve);
 window.__resId=window.__resTok.unit.id;
 window.__resSpawn=[window.__resTok.spawnX,window.__resTok.spawnY];
 window.__resTok.x=210;window.__resTok.y=310;
 window.__oldActiveId=combat.enemies[0].id;
 battleMapUpdate(16);
})()`);
assert(ev('combat.enemies[0].id')===ev('window.__resId')&&ev('battleMap.selectedTargetId')===ev('window.__resId'),'АВТО немедленно выбирает ближайшего живого резерва');
assert(ev('battleMap.reserves.includes(battleMapFindToken(window.__oldActiveId).unit)&&battleMapFindToken(window.__resId).isReserve===false'),'резерв повышен до канонического, старый активный отправлен в резервы');
assert(ev('battleMapFindToken(window.__resId).spawnX===window.__resSpawn[0]&&battleMapFindToken(window.__resId).spawnY===window.__resSpawn[1]'),'повышение резерва не перезаписывает его базовый spawn');

/* 7. РУЧН: подход к цели вне дальности, остановка с запасом внутри дальности и каст после готовности */
freshCombat();
$('btn-combat-auto').click();
ev(`(()=>{
 combat.currentTime=5000;combat.playerNextActionAt=0;combat.playerPending=null;
 state.skillCooldowns={};
 const e=combat.enemies[0];e.maxHp=100000;e.hp=100000;e.nextActionAt=1e9;
 battleMap.playerToken.x=100;battleMap.playerToken.y=300;
 const et=battleMapFindToken(e.id);et.x=300;et.y=300;et.spawnX=300;et.spawnY=300;et.roamX=300;et.roamY=300;et.roamNextAt=1e12;et.aggro=false;et.returning=false;
 battleMap.moveTarget=null;battleMap.pendingManualAction=null;
 window.__manualStartOk=manualCombatCast(null,true);
})()`);
assert(ev('window.__manualStartOk')===false&&ev('!!battleMap.pendingManualAction')&&ev('combat.playerPending===null'),'ручная атака вне дальности не стартует, а запоминает подход');
ev('combat.playerNextActionAt=1e9;for(let i=0;i<100&&battleMap.pendingManualAction&&Math.hypot(battleMap.playerToken.x-300,battleMap.playerToken.y-300)>46+0.0001;i++)battleMapUpdate(120);');
const stopDist=ev('Math.hypot(battleMap.playerToken.x-300,battleMap.playerToken.y-300)');
assert(near(stopDist,46,0.02),'игрок останавливается с запасом 8 px внутри границы дальности 54 px');
assert(ev('combat.playerPending===null&&!!battleMap.pendingManualAction'),'до следующего кадра каст ещё не стартовал');
ev('combat.playerNextActionAt=combat.currentTime;battleMapUpdate(16);');
assert(ev('!!combat.playerPending&&combat.playerPending.sk.id==="w_slash"&&battleMap.pendingManualAction===null'),'в пределах дальности каст стартует и подход сбрасывается');
const hpBefore=ev('combat.enemies[0].hp');
ev('for(let i=0;i<20&&combat.playerPending;i++)combatTick();');
assert(ev('combat.enemies[0].hp')<hpBefore,'начатый ручной удар наносит урон цели');

/* 8. Ручная смена цели тапом во время боя (с активным кастом) */
freshCombat();
$('btn-combat-auto').click();
ev(`(()=>{
 combat.currentTime=6000;combat.playerNextActionAt=0;combat.playerPending=null;
 const e=combat.enemies[0];e.hp=e.maxHp=100000;e.nextActionAt=1e9;
 battleMap.playerToken.x=120;battleMap.playerToken.y=150;
 const et=battleMapFindToken(e.id);et.x=150;et.y=150;et.spawnX=150;et.spawnY=150;
 window.__targetA=e.id;
 window.__resTok=battleMap.mobs.find(t=>t.isReserve);
 window.__resId=window.__resTok.unit.id;
 window.__resTok.x=350;window.__resTok.y=400;
 manualCombatCast(null,true);
})()`);
assert(ev('!!combat.playerPending&&combat.playerPending.sk.id==="w_slash"'),'ручной каст по цели A запущен');
const z=ev('battleMap.zoom');
pointer($('battle-canvas'),'pointerdown',350*z,400*z);
pointer($('battle-canvas'),'pointerup',350*z,400*z);
assert(ev('combat.enemies[0].id')===ev('window.__resId')&&ev('battleMap.selectedTargetId')===ev('window.__resId')&&ev('combat.targetId')===ev('window.__resId'),'тап по другому мобу переключает цель и повышает его до активного');
assert(ev('battleMap.reserves.includes(battleMapFindToken(window.__targetA).unit)&&battleMapFindToken(window.__resId).isReserve===false'),'старая цель уходит в резервы, новая становится активной');
assert(ev('combat.playerPending===null&&combat.playerNextActionAt<=combat.currentTime'),'смена цели отменяет незавершённый каст по старой цели');

/* 9. Смерть цели во время ручного каста: каст отменяется, новый враг не получает удар */
freshCombat();
$('btn-combat-auto').click();
ev(`(()=>{
 combat.currentTime=7000;combat.playerNextActionAt=0;combat.playerPending=null;
 const e=combat.enemies[0];e.maxHp=e.hp=100000;e.nextActionAt=1e9;
 battleMap.playerToken.x=200;battleMap.playerToken.y=200;
 const et=battleMapFindToken(e.id);et.x=200;et.y=150;et.spawnX=200;et.spawnY=150;
 window.__oldId=e.id;
 manualCombatCast(null,true);
 combat.playerNextActionAt=combat.currentTime;
 window.__oldPending=!!combat.playerPending;
 e.hp=0;
 combatTick();
})()`);
assert(ev('window.__oldPending')===true,'каст по цели A был запущен');
const newHp=ev('combat.enemies[0].hp');
assert(ev('combat.enemies[0].id')!==ev('window.__oldId')&&ev('combat.enemies[0].hp')===newHp,'после смерти A каноническим стал ближайший живой резерв без урона');
assert(ev('combat.playerPending===null'),'ожидающий ручной каст по мёртвой цели отменён');
assert(ev('combat.enemies[0].hp===combat.enemies[0].maxHp'),'новый активный враг не получил удар отменённого каста');

/* 10. Поддержка в ручном слоте и АВТО кастуется без подхода на любой дистанции */
freshCombat();
ev(`(()=>{
 const cls=getClassDef();
 window.__origActive=cls.active.slice();
 window.__mockSkill={id:'test_buff',name:'Тестовый бафф',icon:'🛡',type:'buff',buffBase:1.5,cd:0,timeMult:1};
 cls.active.push(window.__mockSkill);
 state.skills.test_buff=1;
 state.skillQueue[0]='test_buff';
 window.__origQueue=(combat.playerQueue||[]).slice();
 combat.playerQueue=['test_buff'].concat(combat.playerQueue||[]);
 combat.currentTime=8000;combat.playerNextActionAt=0;combat.playerPending=null;
 combat.enemies[0].nextActionAt=1e9;
 battleMap.playerToken.x=50;battleMap.playerToken.y=80;
 renderCombatSkillbar();
})()`);
$('btn-combat-auto').click();
$('combat-skillbar').querySelector('[data-combat-slot="0"]').click();
assert(ev('!!combat.playerPending&&combat.playerPending.sk.id==="test_buff"'),'ручной слот поддержки запускает каст на любой дистанции');
assert(ev('battleMap.playerToken.x===50&&battleMap.playerToken.y===80&&battleMap.pendingManualAction===null'),'ради поддержки игрок не подходит к цели');
ev('cancelPendingPlayerCast();combat.playerNextActionAt=0;combat.playerPending=null;state.skillCooldowns={};');
$('btn-combat-auto').click();
assert(ev('combat.autoMode')===true,'возврат в АВТО для проверки поддержки');
ev('combat.currentTime=9000;combat.playerNextActionAt=9000;combat.playerPending=null;combatTick();');
assert(ev('!!combat.playerPending&&combat.playerPending.sk.id==="test_buff"'),'в АВТО умение поддержки стартует вне дальности');
assert(ev('battleMap.playerToken.x===50&&battleMap.playerToken.y===80'),'АВТО не двигает игрока ради поддержки');
ev(`(()=>{
 cancelPendingPlayerCast();combat.playerPending=null;combat.playerNextActionAt=0;
 const cls=getClassDef();cls.active=window.__origActive;
 combat.playerQueue=window.__origQueue;
 delete state.skills.test_buff;state.skillQueue[0]=null;state.skillCooldowns={};
 renderCombatSkillbar();
})()`);

/* 11. Агрессия 48, атака первой, лиш/возврат на спавн, гейт дальности атаки моба */
freshCombat();
ev(`(()=>{
 combat.playerPending=null;combat.playerNextActionAt=1e9;combat.autoMode=true;
 battleMap.playerToken.x=270;battleMap.playerToken.y=400;
 const all=continuousHuntAllMobUnits();
 all.forEach(u=>{const t=battleMapFindToken(u.id);if(t){t.aggro=false;t.attackFirst=false;t.returning=false;u.attackFirst=false;}});
 const others=all.filter(u=>u!==combat.enemies[0]);
 others.forEach(u=>{const t=battleMapFindToken(u.id);t.x=40;t.y=70;t.spawnX=40;t.spawnY=70;t.homeX=40;t.homeY=70;u.aggroRange=48;u.attackRange=54;u.nextActionAt=1e9;});
 window.__tok=battleMapFindToken(combat.enemies[0].id);
 window.__mob=combat.enemies[0];
 window.__spawn=[window.__tok.spawnX,window.__tok.spawnY];
 window.__tok.x=270;window.__tok.y=450;window.__tok.roamX=270;window.__tok.roamY=450;window.__tok.roamNextAt=battleMap.time+1000;
 window.__mob.nextActionAt=0;window.__mob.attackRange=54;window.__mob.aggroRange=48;
 combat.currentTime=1000;
 combatTick();
})()`);
assert(ev('window.__tok.aggro')===false&&ev('window.__mob.nextActionAt')===ev('combat.currentTime'),'спокойный моб на дистанции 50 (>48) не агрится и не бьёт');
assert(ev('battleMap.playerToken.x')===270&&ev('battleMap.playerToken.y')===400,'игрок не двигался в этом сценарии');
ev('window.__tok.x=270;window.__tok.y=447;combat.currentTime=1400;combatTick();');
assert(ev('window.__tok.aggro')===true&&ev('window.__mob.nextActionAt')>ev('combat.currentTime'),'в пределах 48 px моб агрится и атакует');
/* Атака первой: вне 48, но в пределах attackRange 54 */
ev(`(()=>{
 window.__mob.hp=window.__mob.maxHp;window.__mob.nextActionAt=0;
 window.__tok.aggro=false;window.__tok.attackFirst=false;window.__mob.attackFirst=false;
 window.__tok.x=270;window.__tok.y=450;
 window.__mob.attackRange=54;
 battleMapOnHit(window.__mob.id,false,0.9);
})()`);
assert(ev('window.__tok.attackFirst===true&&window.__mob.attackFirst===true'),'удар игрока помечает моба атакованным первым');
ev('combat.currentTime=1800;combatTick();');
assert(ev('window.__tok.aggro')===true&&ev('window.__mob.nextActionAt')>ev('combat.currentTime'),'атакованный первым моб агрится и бьёт даже вне 48 px');
/* Гейт дальности атаки моба: агр есть, но дистанция > attackRange */
ev(`(()=>{
 window.__mob.nextActionAt=0;window.__tok.aggro=true;
 window.__mob.attackRange=40;
 window.__tok.x=270;window.__tok.y=445;
})()`);
ev('combat.currentTime=2000;combatTick();');
assert(ev('window.__mob.nextActionAt')===ev('combat.currentTime'),'моб не атакует, пока дистанция больше его attackRange');
ev('window.__tok.x=270;window.__tok.y=435;combat.currentTime=2200;combatTick();');
assert(ev('window.__mob.nextActionAt')>ev('combat.currentTime'),'в пределах attackRange атака моба разрешена');
ev('window.__mob.attackRange=54;');
/* Лиш: игрок ушёл дальше 144 px от базового спавна — моб возвращается и игнорирует агро */
ev(`(()=>{
 window.__mob.hp=window.__mob.maxHp;window.__mob.nextActionAt=0;
 window.__tok.aggro=true;window.__tok.attackFirst=true;window.__mob.attackFirst=true;
 window.__tok.x=80;window.__tok.y=80;
 battleMap.playerToken.x=70;battleMap.playerToken.y=70;
 window.__leashSpawn=[window.__tok.spawnX,window.__tok.spawnY];
 battleMapUpdate(16);
})()`);
assert(ev('window.__tok.returning')===true&&ev('window.__tok.aggro')===false&&ev('window.__tok.attackFirst')===false&&ev('window.__mob.attackFirst')===false,'при уходе игрока >144 px от спавна моб прекращает агро и возвращается');
ev('combat.currentTime=3000;combatTick();');
assert(ev('window.__mob.nextActionAt')===ev('combat.currentTime'),'возвращающийся моб не атакует даже при nextActionAt=0');
ev('for(let i=0;i<250&&(window.__tok.returning||Math.hypot(window.__tok.x-window.__leashSpawn[0],window.__tok.y-window.__leashSpawn[1])>3);i++)battleMapUpdate(120);');
assert(ev('window.__tok.returning')===false&&near(ev('window.__tok.x'),ev('window.__leashSpawn[0]'),0.01)&&near(ev('window.__tok.y'),ev('window.__leashSpawn[1]'),0.01),'моб доходит до базового спавна и успокаивается');
assert(ev('window.__tok.aggro===false&&window.__tok.attackFirst===false'),'после возврата моб снова спокоен');

/* 11b. Спокойный бродячий моб не убегает: подход с запасом входит в агро, roam ограничен 48 px, каст стартует */
freshCombat();
ev(`(()=>{
 combat.autoMode=true;combat.currentTime=1000;combat.playerNextActionAt=0;combat.playerPending=null;
 const e=combat.enemies[0];e.maxHp=100000;e.hp=100000;e.nextActionAt=1e9;
 battleMap.playerToken.x=270;battleMap.playerToken.y=552;
 const all=continuousHuntAllMobUnits();
 all.filter(u=>u!==e).forEach((u,i)=>{const ot=battleMapFindToken(u.id);ot.x=30+i*30;ot.y=60+i*20;ot.spawnX=ot.x;ot.spawnY=ot.y;ot.homeX=ot.x;ot.homeY=ot.y;ot.roamX=ot.x;ot.roamY=ot.y;ot.roamNextAt=1e12;ot.aggro=false;ot.attackFirst=false;u.attackFirst=false;});
 const t=battleMapFindToken(e.id);
 t.x=270;t.y=380;t.spawnX=270;t.spawnY=380;t.homeX=270;t.homeY=380;
 t.roamX=270;t.roamY=300;t.roamNextAt=0;t.aggro=false;t.attackFirst=false;t.returning=false;e.attackFirst=false;
 window.__calmHp0=e.hp;
 let sim=0,lastTick=0,guard=0;
 while(!combat.playerPending&&sim<4000&&guard++<400){
  battleMapUpdate(16);sim+=16;
  if(sim-lastTick>=200){lastTick+=200;combatTick();}
 }
 window.__calmState={pending:!!combat.playerPending,sk:combat.playerPending&&combat.playerPending.sk.id,dist:Math.hypot(battleMap.playerToken.x-t.x,battleMap.playerToken.y-t.y),aggro:t.aggro,ret:t.returning,hp:e.hp,sim};
})()`);
assert(ev('window.__calmState.pending&&window.__calmState.sk==="w_slash"&&window.__calmState.dist<=54+0.001&&window.__calmState.aggro&&!window.__calmState.ret&&window.__calmState.hp===window.__calmHp0'),'АВТО догоняет спокойного бродячего моба, входит в агро и начинает каст без дрейфа');
freshCombat();
ev(`(()=>{
 const all=continuousHuntAllMobUnits();
 const tok=battleMapFindToken(all.find(u=>u!==combat.enemies[0]).id);
 tok.spawnX=270;tok.spawnY=350;tok.homeX=270;tok.homeY=350;tok.x=270;tok.y=350;
 tok.aggro=false;tok.attackFirst=false;tok.returning=false;tok.unit.attackFirst=false;tok.roamNextAt=0;
 battleMap.playerToken.x=40;battleMap.playerToken.y=650;
 battleMapUpdate(16);
 window.__roamDist=Math.hypot(tok.roamX-tok.spawnX,tok.roamY-tok.spawnY);
})()`);
assert(ev('window.__roamDist<=48+0.001'),'бродячий моб держится в радиусе 48 px от базового спавна');
freshCombat();
ev(`(()=>{
 const e=combat.enemies[0];e.maxHp=100000;e.hp=100000;e.nextActionAt=1e9;
 const t=battleMapFindToken(e.id);
 battleMap.playerToken.x=100;battleMap.playerToken.y=300;
 t.x=188;t.y=300;t.spawnX=188;t.spawnY=300;t.homeX=188;t.homeY=300;t.roamX=188;t.roamY=300;t.roamNextAt=1e12;t.aggro=false;t.attackFirst=false;t.returning=false;e.attackFirst=false;
 battleMapEngageOnCastStart(e);
 window.__rangedStart={first:t.attackFirst,unitFirst:e.attackFirst};
 battleMapUpdate(16);
 window.__rangedAfter={aggro:t.aggro,ret:t.returning};
})()`);
assert(ev('window.__rangedStart.first&&window.__rangedStart.unitFirst&&window.__rangedAfter.aggro&&!window.__rangedAfter.ret'),'старт каста по дальней спокойной цели агрит её без возврата на спавн');

/* 12. DoT на резерве тикает и помечает атаку первым, даже пока резерв не канонический */
freshCombat();
ev(`(()=>{
 const r=battleMap.mobs.find(t=>t.isReserve);
 window.__resTok=r;window.__resUnit=r.unit;
 window.__resHp=r.unit.hp;
 r.unit.dots=[{kind:'poison',dmg:5,baseDmg:5,stacks:1,intervalMs:1000,nextTickAt:1000,expiresAt:6000,sourceId:'player'}];
 window.__resTok.attackFirst=false;window.__resUnit.attackFirst=false;
 combat.currentTime=1250;
 tickCombatEffects();
})()`);
assert(ev('window.__resUnit.hp')===ev('window.__resHp')-5,'DoT продолжает тикать на резервном мобе');
assert(ev('window.__resTok.attackFirst===true&&window.__resUnit.attackFirst===true'),'урон по времени от игрока помечает резерв атакованным первым');

/* 13. Синхронизация currentHp: saveState в бою, сдача, поражение */
freshCombat();
ev('combat.allies[0].hp=42;saveState();');
assert(ev('state.currentHp===42&&JSON.parse(localStorage.getItem(SAVE_KEY)).currentHp===42'),'saveState в активном бою сохраняет текущее HP игрока');
ev('combat.allies[0].hp=33;surrenderCombat();');
assert(ev('state.currentHp===33&&combat===null&&JSON.parse(localStorage.getItem(SAVE_KEY)).currentHp===33'),'выход из боя сохраняет HP игрока');
freshCombat();
ev('combat.allies[0].hp=1;endCombatDefeat();');
assert(ev('state.currentHp===0&&JSON.parse(localStorage.getItem(SAVE_KEY)).currentHp===0'),'поражение сохраняет currentHp=0');
ev('revivePlayer();');

/* 14. Зум: преобразование экран→мир, тап с учётом zoom и offset, масштабирование resize, transform dpr*zoom */
freshCombat();
assert(ev('battleMap.zoom===2/3&&battleMap.width===540&&battleMap.height===690'),'зум 2/3 и мир 540×690');
ev(`(()=>{
 const c=battleMap.canvas;
 window.__origRect=c.getBoundingClientRect;
 c.getBoundingClientRect=()=>({left:10,top:20,width:360,height:460,right:370,bottom:480});
 window.__p1=battleMapEventPoint({clientX:110,clientY:170});
 c.getBoundingClientRect=()=>({left:10,top:20,width:0,height:0,right:10,bottom:20});
 window.__p2=battleMapEventPoint({clientX:110,clientY:170});
})()`);
assert(ev('window.__p1.x===150&&window.__p1.y===225'),'экранные координаты с учётом offset/zoom переводятся в мировые (rect с размерами)');
assert(ev('Math.abs(window.__p2.x-150)<0.001&&Math.abs(window.__p2.y-225)<0.001'),'fallback-перевод экран→мир делит на zoom и учитывает offset');
/* Тап по мобу с ненулевым offset канваса */
$('btn-combat-auto').click();
ev(`(()=>{
 window.__resTok=battleMap.mobs.find(t=>t.isReserve);
 window.__resId=window.__resTok.unit.id;
 window.__resTok.x=80;window.__resTok.y=90;
 const c=battleMap.canvas;
 c.getBoundingClientRect=()=>({left:10,top:20,width:360,height:460,right:370,bottom:480});
})()`);
pointer($('battle-canvas'),'pointerdown',10+80*(2/3),20+90*(2/3));
pointer($('battle-canvas'),'pointerup',10+80*(2/3),20+90*(2/3));
assert(ev('combat.enemies[0].id')===ev('window.__resId')&&ev('battleMap.selectedTargetId')===ev('window.__resId'),'тап с учётом zoom/offset попадает по мобу и переключает цель');
/* Resize: CSS 540×460? Проверим масштаб мира и токенов при удвоении CSS-размера */
ev(`(()=>{
 const c=battleMap.canvas;
 battleMap.ctx={setTransform:function(){window.__st=Array.prototype.slice.call(arguments)}};
 window.__beforeResize={
  width:battleMap.width,height:battleMap.height,
  px:battleMap.playerToken.x,py:battleMap.playerToken.y,
  sx:battleMap.mobs[0].spawnX,sy:battleMap.mobs[0].spawnY,
  mx:battleMap.mobs[0].x,my:battleMap.mobs[0].y
 };
 battleMap.projectiles=[{x1:10,y1:20,x2:30,y2:40,tx:30,ty:40}];
 battleMap.effects=[{type:'impact',x:50,y:60,start:0,dur:300}];
 battleMap.floats=[{text:'1',x:70,y:80,start:0,dur:300}];
 c.getBoundingClientRect=()=>({left:0,top:0,width:540,height:690,right:540,bottom:690});
 battleMapResize();
})()`);
assert(ev('battleMap.width===810&&battleMap.height===1035&&battleMap.zoom===2/3'),'resize пересчитывает мировой размер как CSS/zoom');
assert(ev('battleMap.canvas.width===540&&battleMap.canvas.height===690'),'resize задаёт физический размер канваса css*dpr');
assert(ev('Math.abs(window.__st[0]-2/3)<1e-9&&Math.abs(window.__st[3]-2/3)<1e-9&&window.__st[1]===0&&window.__st[2]===0'),'контекст получает transform dpr*zoom');
assert(ev('Math.abs(battleMap.playerToken.x-window.__beforeResize.px*1.5)<0.001&&Math.abs(battleMap.playerToken.y-window.__beforeResize.py*1.5)<0.001'),'resize масштабирует мировые координаты токена игрока');
assert(ev('Math.abs(battleMap.mobs[0].spawnX-window.__beforeResize.sx*1.5)<0.001&&Math.abs(battleMap.mobs[0].spawnY-window.__beforeResize.sy*1.5)<0.001&&Math.abs(battleMap.mobs[0].x-window.__beforeResize.mx*1.5)<0.001&&Math.abs(battleMap.mobs[0].y-window.__beforeResize.my*1.5)<0.001'),'resize масштабирует позиции и базовый spawn мобов');
assert(ev('battleMap.projectiles[0].x1===15&&battleMap.projectiles[0].tx===45&&battleMap.effects[0].x===75&&battleMap.effects[0].y===90&&battleMap.floats[0].x===105&&battleMap.floats[0].y===120'),'resize масштабирует снаряды, эффекты и всплывающие цифры');
ev(`(()=>{
 const c=battleMap.canvas;
 c.getBoundingClientRect=window.__origRect;
 battleMap.ctx=null;
 battleMapResize();
 battleMap.projectiles=[];battleMap.effects=[];battleMap.floats=[];
})()`);
assert(ev('battleMap.width===540&&battleMap.height===690'),'возврат размера восстанавливает мир 540×690');
assert(ev('Math.abs(battleMap.playerToken.x-window.__beforeResize.px)<0.001&&Math.abs(battleMap.playerToken.y-window.__beforeResize.py)<0.001'),'обратный resize возвращает прежние мировые координаты');
assert(ev('battleMap.ctx')===null,'ctx снова null в jsdom');

/* 15. Ульта в непрерывной охоте: подход на дистанцию, затем каст; смена цели отменяет подход */
freshCombat();
ev(`(()=>{
 combat.currentTime=1000;
 combat.playerNextActionAt=1e9;
 const p=combat.allies[0],e=combat.enemies[0];
 e.maxHp=10000;e.hp=10000;e.nextActionAt=1e9;
 const pt=battleMap.playerToken,tok=battleMapFindToken(e.id);
 pt.x=100;pt.y=400;tok.x=400;tok.y=400;tok.homeX=400;tok.homeY=400;tok.spawnX=400;tok.spawnY=400;
 tok.roamX=tok.x;tok.roamY=tok.y;tok.roamNextAt=1e9;tok.aggro=false;tok.attackFirst=false;e.attackFirst=false;
 setPlayerGauge(100);
 window.__ultHp0=e.hp;
 useUltimate();
 window.__ultQueued={hp:e.hp,gauge:p.gauge,pending:!!battleMap.pendingUltimate};
 battleMapUpdate(500);
 window.__ultMid={px:pt.x,hp:e.hp,gauge:p.gauge,pending:!!battleMap.pendingUltimate,dist:Math.hypot(tok.x-pt.x,tok.y-pt.y)};
 let guard=0;
 while(battleMap.pendingUltimate&&guard++<200)battleMapUpdate(50);
 window.__ultDone={hp:e.hp,gauge:p.gauge,pending:!!battleMap.pendingUltimate,dist:Math.hypot(tok.x-pt.x,tok.y-pt.y),px:pt.x};
})()`);
assert(ev('window.__ultQueued.hp===window.__ultHp0&&window.__ultQueued.gauge===100&&window.__ultQueued.pending===true'),'ульта вне дальности не тратит шкалу и не бьёт сразу — ставится подход');
assert(ev('window.__ultMid.px>100&&window.__ultMid.hp===window.__ultHp0&&window.__ultMid.gauge===100&&window.__ultMid.pending===true'),'во время подхода игрок движется к цели, урон ещё не нанесён');
assert(ev('window.__ultDone.hp<window.__ultHp0&&window.__ultDone.gauge===0&&window.__ultDone.pending===false&&window.__ultDone.dist<=54+0.05'),'на границе дальности ульта применяется и тратит шкалу');
freshCombat();
ev(`(()=>{
 combat.currentTime=1000;
 combat.playerNextActionAt=1e9;
 const p=combat.allies[0],e=combat.enemies[0];
 e.maxHp=10000;e.hp=10000;e.nextActionAt=1e9;
 const pt=battleMap.playerToken,tok=battleMapFindToken(e.id);
 pt.x=100;pt.y=400;tok.x=400;tok.y=400;tok.homeX=400;tok.spawnX=400;tok.spawnY=400;tok.roamNextAt=1e9;
 setPlayerGauge(100);
 useUltimate();
 window.__ultBeforeSwitch=!!battleMap.pendingUltimate;
 const res=battleMap.mobs.find(t=>t.isReserve&&t.unit.hp>0);
 battleMapSelectTarget(res.unit);
 window.__ultAfterSwitch={pending:!!battleMap.pendingUltimate,gauge:p.gauge};
})()`);
assert(ev('window.__ultBeforeSwitch===true&&window.__ultAfterSwitch.pending===false&&window.__ultAfterSwitch.gauge===100'),'смена цели во время подхода к ульте отменяет отложенный каст и сохраняет шкалу');

/* 16. Замах мобов: урон не раньше полного интервала, сброс/перезапуск и отмена анимации/снарядов */
freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const p=combat.allies[0],e=combat.enemies[0];
 p.maxHp=100000;p.hp=100000;
 window.__mobA=e;window.__hpA=p.hp;window.__tokA=battleMapFindToken(e.id);
 const el=document.querySelector('[data-combat-id="'+e.id+'"]');
 window.__initA={next:e.nextActionAt,wind:e._attackWindup,start:e._attackWindupStart,min:e._attackWindupMinAt,cls:el?el.className:'',dur:el?el.style.getPropertyValue('--atk-dur'):''};
})()`);
assert(ev('window.__initA.next===2800&&window.__initA.wind===true&&window.__initA.start===0&&window.__initA.min===2800&&window.__initA.cls.includes("attacking-left")&&window.__initA.dur==="2800ms"'),'стартовый замах крысы начинается в t=0 с полным интервалом 2800 мс и анимацией');
for(let i=0;i<13;i++)ev('combatTick()');
assert(ev('combat.currentTime===2600&&combat.allies[0].hp===window.__hpA&&window.__mobA._attackWindup===true'),'до 2800 мс крыса не наносит урон и не сбрасывает замах');
ev('combatTick()');
assert(ev('combat.currentTime===2800&&combat.allies[0].hp<window.__hpA&&window.__mobA.nextActionAt===5600'),'на 2800 мс крыса бьёт и начинает следующий полный замах до 5600 мс');
ev('window.__hpA=combat.allies[0].hp;window.__mobA.nextActionAt=2900;combatTick();');
assert(ev('combat.currentTime===3000&&combat.allies[0].hp===window.__hpA&&window.__mobA.nextActionAt===5800&&window.__mobA._attackWindupMinAt===5800&&window.__mobA._attackWindupStart===3000'),'сокращённый дедлайн (< minAt) перезапускает полный замах и не бьёт сразу');
assert(ev('(()=>{const el=document.querySelector(\'[data-combat-id="rat_0"]\');return el&&el.classList.contains("attacking-left")&&el.style.getPropertyValue("--atk-dur")==="2800ms"})()'),'перезапуск замаха заново включает анимацию и --atk-dur');
ev('window.__mobA.nextActionAt=0;combatTick();');
assert(ev('combat.currentTime===3200&&combat.allies[0].hp===window.__hpA&&window.__mobA.nextActionAt===6000&&window.__mobA._attackWindupStart===3200'),'просроченный nextActionAt=0 перезапускает полный замах, а не бьёт мгновенно');

/* 17. Капкан замедляет текущий замах: minAt и дедлайн сдвигаются, удар не раньше 3500 мс */
freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const p=combat.allies[0],e=combat.enemies[0];
 p.maxHp=100000;p.hp=100000;window.__hpT=p.hp;window.__mobT=e;
 applyTrap(p,e,{trapDurationMs:8000,trapDefShred:0.2,trapSlowPct:0.25,trapExplodePct:1},1);
 window.__trapInit={next:e.nextActionAt,min:e._attackWindupMinAt,wind:e._attackWindup};
})()`);
assert(ev('window.__trapInit.next===3500&&window.__trapInit.min===3500&&window.__trapInit.wind===true'),'капкан продлевает текущий замах крысы с 2800 до 3500 мс и поднимает minAt');
for(let i=0;i<17;i++)ev('combatTick()');
assert(ev('combat.currentTime===3400&&combat.allies[0].hp===window.__hpT'),'замедленный замах не бьёт до 3500 мс');
ev('combatTick()');
assert(ev('combat.currentTime===3600&&combat.allies[0].hp<window.__hpT&&window.__mobT.nextActionAt>3600'),'на тике после 3500 мс крыса бьёт и уходит в новый замедленный замах');

/* 18. Кастер: дальность 96 / агро 48; отмена замаха, анимации и снаряда при спокойствии, дистанции и лише */
freshCombat('gnoll_camp','gnoll_shaman');
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const p=combat.allies[0],e=combat.enemies[0],t=battleMapFindToken(e.id),pt=battleMap.playerToken;
 p.maxHp=100000;p.hp=100000;
 t.spawnX=100;t.spawnY=300;t.homeX=100;t.homeY=300;t.x=100;t.y=300;t.aggro=false;t.attackFirst=false;t.returning=false;e.attackFirst=false;
 pt.x=172;pt.y=300;
 window.__gnoll=e;window.__gtok=t;window.__gpt=pt;window.__ghp=p.hp;
 const el=document.querySelector('[data-combat-id="'+e.id+'"]');
 window.__gnollInit={range:e.attackRange,aggro:e.aggroRange,wind:e._attackWindup,proj:battleMap.projectiles.filter(x=>x.fromId===e.id).length,cls:el?el.className:''};
})()`);
assert(ev('window.__gnollInit.range===96&&window.__gnollInit.aggro===48&&window.__gnollInit.wind===true&&window.__gnollInit.proj===1&&window.__gnollInit.cls.includes("attacking-left")'),'кастер-моб имеет дальность 96, агро 48; стартовый замах создаёт снаряд и анимацию');
ev('combatTick();');
assert(ev(`combat.currentTime===200&&combat.allies[0].hp===window.__ghp&&window.__gnoll._attackWindup===false&&window.__gnoll.nextActionAt===combat.currentTime&&window.__gtok.swingStart===-1&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===0&&!document.querySelector('[data-combat-id="'+window.__gnoll.id+'"]').classList.contains("attacking-left")`),'спокойный моб на 72 px (>агро 48, но <дальности 96) отменяет замах, анимацию и снаряд');
ev('window.__gpt.x=145;window.__gpt.y=300;combatTick();');
assert(ev(`combat.currentTime===400&&window.__gtok.aggro===true&&window.__gnoll._attackWindup===true&&window.__gnoll.nextActionAt===2800&&window.__gtok.swingStart>=0&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===1&&document.querySelector('[data-combat-id="'+window.__gnoll.id+'"]').classList.contains("attacking-left")&&combat.allies[0].hp===window.__ghp`),'в пределах агро 48 моб начинает полный замах 2400 мс со снарядом и анимацией, но не бьёт сразу');
ev('window.__gpt.x=200;window.__gpt.y=300;combatTick();');
assert(ev(`combat.currentTime===600&&combat.allies[0].hp===window.__ghp&&window.__gnoll._attackWindup===false&&window.__gnoll.nextActionAt===combat.currentTime&&window.__gtok.swingStart===-1&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===0&&!document.querySelector('[data-combat-id="'+window.__gnoll.id+'"]').classList.contains("attacking-left")`),'выход за attackRange 96 отменяет замах, снаряд и анимацию, готовность = currentTime');
ev('window.__gpt.x=160;window.__gpt.y=300;combatTick();');
assert(ev('combat.currentTime===800&&window.__gnoll._attackWindup===true&&window.__gnoll.nextActionAt===3200&&window.__gnoll._attackWindupMinAt===3200&&window.__gnoll._attackWindupStart===800&&window.__gtok.swingStart>=0&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===1&&combat.allies[0].hp===window.__ghp'),'возврат в дальность запускает новый полный замах до 3200 мс');
ev('while(combat.currentTime<3000)combatTick();');
assert(ev('combat.currentTime===3000&&combat.allies[0].hp===window.__ghp'),'новый замах не бьёт раньше 3200 мс');
ev('combatTick();');
assert(ev('combat.currentTime===3200&&combat.allies[0].hp<window.__ghp&&window.__gnoll._attackWindup===true&&window.__gnoll.nextActionAt===5600&&window.__gtok.swingStart>=0&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===1'),'на 3200 мс дальний удар проходит и начинается следующий замах');
ev('window.__ghp=combat.allies[0].hp;window.__gpt.x=300;window.__gpt.y=300;combatTick();');
assert(ev(`combat.currentTime===3400&&window.__gtok.returning===true&&window.__gtok.aggro===false&&window.__gnoll.attackFirst===false&&window.__gnoll._attackWindup===false&&window.__gnoll.nextActionAt===combat.currentTime&&window.__gtok.swingStart===-1&&battleMap.projectiles.filter(x=>x.fromId===window.__gnoll.id).length===0&&combat.allies[0].hp===window.__ghp&&(()=>{const el=document.querySelector('[data-combat-id="'+window.__gnoll.id+'"]');return !el||!el.classList.contains("attacking-left");})()`),'лиш (>144 px от спавна) отменяет замах, анимацию и снаряд и переводит моба в возврат');

/* 19. Далёкий nextActionAt (1e9) сохраняется и отключает атаку; force-выравнивание сбрасывает в currentTime+interval */
freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const p=combat.allies[0],e=combat.enemies[0];
 p.maxHp=100000;p.hp=100000;
 combat.currentTime=1000;
 clearMobAttackWindup(e);e.nextActionAt=1e9;
 window.__hpF=p.hp;
 processMobAttackTick(e,p,true);
 window.__far1={wind:e._attackWindup,next:e.nextActionAt,hp:p.hp,swing:battleMapFindToken(e.id).swingStart};
 combat.currentTime=5000;
 processMobAttackTick(e,p,true);
 window.__far2={wind:e._attackWindup,next:e.nextActionAt,hp:p.hp};
 alignMobAttackReadiness(e);
 window.__far3={wind:e._attackWindup,next:e.nextActionAt};
 alignMobAttackReadiness(e,{force:true});
 window.__far4={wind:e._attackWindup,next:e.nextActionAt};
})()`);
assert(ev('window.__far1.wind===false&&window.__far1.next===1e9&&window.__far1.hp===window.__hpF&&window.__far1.swing===-1'),'дальний дедлайн 1e9 не запускает замах и не бьёт');
assert(ev('window.__far2.wind===false&&window.__far2.next===1e9&&window.__far2.hp===window.__hpF'),'дальний дедлайн 1e9 сохраняется между тиками');
assert(ev('window.__far3.wind===false&&window.__far3.next===1e9&&window.__far4.wind===false&&window.__far4.next===7800'),'выравнивание сохраняет 1e9, а force-режим ставит готовность currentTime+2800');

/* 20. Отмена замаха/снарядов по юниту и id, в том числе без токена */
freshCombat();
ev(`(()=>{
 const e=combat.enemies[0],tok=battleMapFindToken(e.id);
 battleMap.projectiles=[{id:11,fromId:e.id,toId:'player',kind:'orb',start:0,dur:1000},{id:12,fromId:'ghost',toId:'player',kind:'arrow',start:0,dur:1000},{id:13,fromId:e.id,toId:'player',kind:'orb',start:0,dur:1000}];
 tok.swingStart=7;tok.swingDur=900;tok.swingKind='orb';tok.swingTargetId='player';
 window.__cancel1=battleMapCancelAttackSwing(e);
 window.__cancelAfter1={swingStart:tok.swingStart,swingDur:tok.swingDur,swingKind:tok.swingKind,swingTargetId:tok.swingTargetId,proj:battleMap.projectiles.map(p=>p.id)};
 battleMap.projectiles.push({id:14,fromId:e.id,toId:'player',kind:'orb',start:0,dur:1000});
 tok.swingStart=7;
 window.__cancel2=battleMapCancelAttackSwing(e.id);
 window.__cancelNoTok=battleMapCancelAttackSwing('ghost');
 window.__cancelAfter2={swingStart:tok.swingStart,proj:battleMap.projectiles.map(p=>p.id)};
 window.__cancelBad=battleMapCancelAttackSwing(null);
})()`);
assert(ev('window.__cancel1===true&&window.__cancelAfter1.swingStart===-1&&window.__cancelAfter1.swingDur===0&&window.__cancelAfter1.swingKind==="melee"&&window.__cancelAfter1.swingTargetId===null&&JSON.stringify(window.__cancelAfter1.proj)==="[12]"'),'battleMapCancelAttackSwing сбрасывает замах токена и удаляет только снаряды этого юнита');
assert(ev('window.__cancel2===true&&window.__cancelNoTok===true&&window.__cancelAfter2.swingStart===-1&&window.__cancelAfter2.proj.length===0&&window.__cancelBad===false'),'отмена работает по id и без токена, а null безопасен');

/* 21. Респавн, повышение резерва и канонический fallback: свежая готовность без мгновенного удара, 1e9 сохраняется */
freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const e=combat.enemies[0],tok=battleMapFindToken(e.id);
 combat.currentTime=5000;
 e.hp=0;e._deathHandled=true;e.nextActionAt=1e9;
 tok.swingStart=10;tok.swingDur=2800;tok.swingKind='orb';tok.swingTargetId='player';
 battleMap.projectiles=[{id:1,fromId:e.id,toId:'player',kind:'orb',start:0,dur:2800},{id:2,fromId:'other',toId:'player',kind:'arrow',start:0,dur:2800}];
 continuousRespawnMob(e);
 window.__resp1={hp:e.hp,max:e.maxHp,wind:e._attackWindup,next:e.nextActionAt,swing:tok.swingStart,proj:battleMap.projectiles.map(p=>p.id)};
 e.hp=0;e._deathHandled=true;e.nextActionAt=4000;tok.aggro=true;
 combat.currentTime=6000;
 continuousRespawnMob(e);
 window.__resp2={hp:e.hp,max:e.maxHp,wind:e._attackWindup,next:e.nextActionAt,swing:tok.swingStart,aggro:tok.aggro};
})()`);
assert(ev('window.__resp1.hp===window.__resp1.max&&window.__resp1.wind===false&&window.__resp1.next===1e9&&window.__resp1.swing===-1&&JSON.stringify(window.__resp1.proj)==="[2]"'),'респавн сохраняет валидный дальний nextActionAt=1e9, снимает замах и чистит снаряды');
assert(ev('window.__resp2.hp===window.__resp2.max&&window.__resp2.wind===false&&window.__resp2.next===8800&&window.__resp2.swing===-1&&window.__resp2.aggro===false'),'респавн со старым дедлайном ставит готовность currentTime+2800 и спокойное состояние');

freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const rt=battleMap.mobs.find(t=>t.isReserve&&t.unit&&t.unit.hp>0),r=rt.unit;
 combat.currentTime=1000;
 r._attackWindup=true;r._attackWindupStart=0;r._attackWindupMinAt=2800;r.nextActionAt=2800;
 rt.swingStart=5;rt.swingDur=2800;rt.swingKind='orb';rt.swingTargetId='player';
 battleMap.projectiles=[{id:31,fromId:r.id,toId:'player',kind:'orb',start:0,dur:2800},{id:32,fromId:'other',toId:'player',kind:'arrow',start:0,dur:1000}];
 window.__promoteOk=battleMapPromoteReserve(r);
 const el=document.querySelector('[data-combat-id="'+r.id+'"]');
 window.__promote={active:combat.enemies[0]===r,wind:r._attackWindup,next:r.nextActionAt,swing:rt.swingStart,proj:battleMap.projectiles.map(p=>p.id),cls:el?el.className:''};
})()`);
assert(ev('window.__promoteOk===true&&window.__promote.active===true&&window.__promote.wind===false&&window.__promote.next===3800&&window.__promote.swing===-1&&JSON.stringify(window.__promote.proj)==="[32]"&&!window.__promote.cls.includes("attacking-left")'),'повышение резерва сбрасывает старый замах/снаряд и ставит готовность currentTime+2800 без анимации');

freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const rt=battleMap.mobs.find(t=>t.isReserve&&t.unit&&t.unit.hp>0),r=rt.unit;
 combat.currentTime=1000;
 r._attackWindup=false;r._attackWindupStart=0;r._attackWindupMinAt=0;r.nextActionAt=1e9;
 rt.swingStart=7;rt.swingDur=2800;rt.swingKind='orb';rt.swingTargetId='player';
 battleMap.projectiles=[{id:41,fromId:r.id,toId:'player',kind:'orb',start:0,dur:2800}];
 window.__promoteFarOk=battleMapPromoteReserve(r);
 window.__promoteFar={active:combat.enemies[0]===r,wind:r._attackWindup,next:r.nextActionAt,swing:rt.swingStart,proj:battleMap.projectiles.filter(p=>p.fromId===r.id).length};
})()`);
assert(ev('window.__promoteFarOk===true&&window.__promoteFar.active===true&&window.__promoteFar.wind===false&&window.__promoteFar.next===1e9&&window.__promoteFar.swing===-1&&window.__promoteFar.proj===0'),'повышение резерва сохраняет дальний nextActionAt=1e9 и чистит снаряд');

freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const rt=battleMap.mobs.find(t=>t.isReserve&&t.unit&&t.unit.hp>0),r=rt.unit;
 combat.currentTime=1000;
 r._attackWindup=true;r._attackWindupStart=0;r._attackWindupMinAt=2800;r.nextActionAt=2800;
 rt.swingStart=9;rt.swingDur=2800;rt.swingKind='orb';rt.swingTargetId='player';
 battleMap.projectiles=[{id:51,fromId:r.id,toId:'player',kind:'orb',start:0,dur:2800}];
 const orig=battleMapPromoteReserve;battleMapPromoteReserve=()=>false;
 let ok=false;try{ok=continuousHuntSetCanonical(r);}finally{battleMapPromoteReserve=orig;}
 window.__canon={ok,active:combat.enemies[0]===r,wind:r._attackWindup,next:r.nextActionAt,swing:rt.swingStart,proj:battleMap.projectiles.filter(p=>p.fromId===r.id).length};
})()`);
assert(ev('window.__canon.ok===true&&window.__canon.active===true&&window.__canon.wind===false&&window.__canon.next===3800&&window.__canon.swing===-1&&window.__canon.proj===0'),'канонический fallback сбрасывает старый замах/снаряд и ставит готовность currentTime+2800');

/* 22. Миньон босса получает полный замах с анимацией и не бьёт раньше интервала */
freshCombat();
ev(`(()=>{
 combat.playerNextActionAt=1e9;combat.playerPending=null;
 const p=combat.allies[0],active=combat.enemies[0];
 p.maxHp=100000;p.hp=100000;
 clearMobAttackWindup(active);active.nextActionAt=1e9;
 combat.currentTime=1000;
 const def=HUNT_ZONES.swamps.enemies.find(x=>x.id==='swamp_mother').mechanic;
 window.__minion=spawnBossMinion(def,active);
 const at=battleMapFindToken(window.__minion.id),pt=battleMap.playerToken;
 at.x=pt.x;at.y=pt.y-40;at.spawnX=at.x;at.spawnY=at.y;at.homeX=at.x;at.homeY=at.y;
 at.aggro=false;at.attackFirst=false;window.__minion.attackFirst=false;
 const el=document.querySelector('[data-combat-id="'+window.__minion.id+'"]');
 window.__minionInit={wind:window.__minion._attackWindup,start:window.__minion._attackWindupStart,min:window.__minion._attackWindupMinAt,next:window.__minion.nextActionAt,iv:getAttackIntervalMs(null,window.__minion),swing:at.swingStart,cls:el?el.className:'',dur:el?el.style.getPropertyValue('--atk-dur'):''};
 window.__minionHp=p.hp;
})()`);
assert(ev('window.__minionInit.wind===true&&window.__minionInit.iv===1350&&window.__minionInit.next===2350&&window.__minionInit.start===1000&&window.__minionInit.min===2350&&window.__minionInit.swing>=0&&window.__minionInit.cls.includes("attacking-left")&&window.__minionInit.dur==="1400ms"'),'призыв босса запускает свежий полный замах миньона с анимацией и дедлайном currentTime+интервал');
for(let i=0;i<6;i++)ev('combatTick()');
assert(ev('combat.currentTime===2200&&combat.allies[0].hp===window.__minionHp&&window.__minion._attackWindup===true'),'миньон не бьёт раньше полного интервала 1350 мс');
ev('combatTick()');
assert(ev('combat.currentTime===2400&&combat.allies[0].hp<window.__minionHp&&window.__minion.nextActionAt===3750&&window.__minion._attackWindup===true'),'миньон бьёт на первом тике после 2350 мс и начинает новый полный замах');

assert(errs.length===0,'нет ошибок выполнения: '+errs.join(' | '));
close();
console.log('done');
process.exit(process.exitCode||0);
