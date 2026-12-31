const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const {mountGame}=require('./lib/harness');

const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};

const {w,errs,close}=mountGame();
const $=id=>w.document.getElementById(id),ev=c=>w.eval(c);
const pointer=(el,type,x,y,extra)=>{
 const opts=Object.assign({bubbles:true,cancelable:true,clientX:x||0,clientY:y||0,button:0},extra||{});
 const e=new w.MouseEvent(type,opts);
 Object.defineProperty(e,'pointerId',{value:opts.pointerId!=null?opts.pointerId:1});
 el.dispatchEvent(e);
 return e;
};

w.goToLogin();w.submitLogin({preventDefault(){}});
w.setCreationNick('MapTester');w.selectCreationClass('warrior');w.confirmCreation();
w.startCombat('rat','forest');w.stopCombatTick();

/* Разметка и стили арены */
assert(!!$('combat-arena')&&!!$('battle-canvas')&&!!$('arena-target-info'),'арена, canvas и строка цели добавлены в разметку боя');
assert(!!$('btn-combat-auto')&&!!$('combat-joystick')&&!!$('combat-joystick-knob')&&!!$('btn-combat-attack')&&!!$('combat-attack-label'),'кнопка AUTO, джойстик и кнопка атаки присутствуют');
assert(html.indexOf('./combat/battle-map.js')>html.indexOf('./combat/boss.js'),'battle-map.js подключён после combat/boss.js');
assert(/\.\/combat\/battle-map\.js\?v=\d+/.test(html),'battle-map.js подключается с cache-busting версией');
assert(css.includes('.combat-top>.combat-groups-wrap{display:none}'),'старые карточки бойцов скрыты, но DOM сохранён для тестов');
assert(css.includes('.combat-arena{')&&css.includes('touch-action:none')&&css.includes('overscroll-behavior:contain'),'арена отключает прокрутку и масштабирование касаниями');
assert(css.includes('.combat-arena:not(.manual-mode) .combat-joystick')&&css.includes('.combat-attack-btn.pressed'),'элементы ручного управления имеют стили и скрыты в автобое');

/* Стартовое состояние: автобой, активный моб + резервы, дальности */
assert(ev('combat.autoMode')===true&&ev('isManualCombat()')===false,'новый бой стартует в режиме АВТО');
assert(ev('battleMap.mobs.length')>=2&&ev('battleMap.reserves.length')>=1,'в зоне охоты на арене есть активный моб и резервные бродячие мобы');
assert(ev('battleMap.playerToken&&battleMap.playerToken.unit.id')==='player','токен игрока создан');
assert(ev('battleMap.mobs.filter(t=>!t.isReserve).length')===1,'канонический активный враг один, остальные — резервы');
assert(ev('combat.allies[0].attackRange')===54&&ev('battleMapUnitRange(combat.allies[0])')===54,'воин с коротким мечом имеет ближнюю дальность 54');
assert(ev('combat.enemies[0].attackRange')===54&&ev('combat.enemies[0].aggroRange')===48,'у моба есть attackRange 54 и aggroRange 48');
assert(ev('getWeaponAttackRange("dagger")')===54&&ev('getWeaponAttackRange("bow")')===96&&ev('getWeaponAttackRange("magic")')===96,'дальности оружия: ближнее 54, лук/магия 96');
assert(ev('getMobAttackRange(HUNT_ZONES.gnoll_camp.enemies.find(e=>e.archetype==="caster"))')===96,'дальность кастера-моба 96');
assert(ev('battleMap.selectedTargetId')===ev('combat.enemies[0].id')&&ev('battleMapSelectedToken().isReserve')===false,'в АВТО выбрана каноническая активная цель');
const farReserve=ev('battleMap.mobs.find(t=>t.isReserve).x=10,battleMap.mobs.find(t=>t.isReserve).y=30,battleMap.selectedTargetId');
assert(ev('battleMapSelectedToken().unit.id')===ev('combat.enemies[0].id')&&ev('battleMapNearestActiveEnemyToken().isReserve')===false,'АВТО игнорирует далёкий резерв, пока активный враг ближе');
void farReserve;

/* Дальность от экипированного оружия */
ev('window.__origWeapon1=state.equipped.weapon1;');
ev('state.equipped.weapon1=NG_ITEMS.find(i=>i.weaponType==="bow");');
const rangedPlayer=ev('buildPlayerCombatant()');
assert(rangedPlayer.attackRange===96,'buildPlayerCombatant выводит attackRange 96 из надетого лука');
ev('state.equipped.weapon1=NG_ITEMS.find(i=>i.id==="st_short_sword"||i.weaponType==="sword");');
const meleePlayer=ev('buildPlayerCombatant()');
assert(meleePlayer.attackRange===54,'лук сменён на меч — дальность снова 54');
ev('state.equipped.weapon1=window.__origWeapon1;');

/* Хуки эффектов: снаряды, всплывающие цифры, импакт; canvas в jsdom безопасен */
assert(ev('battleMap.ctx')===null,'в jsdom 2D-контекст отсутствует, логика арены не падает');
ev('battleMap.playerToken.x=battleMap.mobs[0].x;battleMap.playerToken.y=battleMap.mobs[0].y+40;battleMap.projectiles=[];battleMap.floats=[];battleMap.effects=[];');
ev('state.equipped.weapon1=NG_ITEMS.find(i=>i.weaponType==="bow");battleMapUnitRange(combat.allies[0]);battleMapOnAttackSwing(combat.allies[0],true,300);');
assert(ev('battleMap.projectiles.length')===1&&ev('battleMap.projectiles[0].kind')==='arrow','выстрел из лука создаёт снаряд-стрелу');
ev('scheduleAttackSwing(combat.allies[0],true,200);');
assert(ev('battleMap.projectiles.length')===2,'scheduleAttackSwing форвардит выстрел в арену');
ev('state.equipped.weapon1=window.__origWeapon1;battleMapUnitRange(combat.allies[0]);');
ev('battleMap.projectiles=[];battleMap.effects=[];battleMap.floats=[];spawnDamageNumber("rat_0",77,true,false,false);animateHit("rat_0",true,0.4);');
assert(ev('battleMap.floats.some(f=>f.text==="77"&&f.color==="#ffd700"&&f.size===18)'),'крит-урон создаёт золотую всплывающую цифру');
assert(ev('battleMap.effects.some(e=>e.type==="impact"&&e.crit)&&battleMap.effects.some(e=>e.type==="slash")'),'animateHit создаёт импакт и дугу удара');
ev('spawnDamageNumber("rat_0",0,false,true,false);spawnDamageNumber("rat_0",12,false,false,true);');
assert(ev('battleMap.floats.some(f=>f.text==="мимо")&&battleMap.floats.some(f=>f.text==="+12"&&f.color==="#68d391")'),'промах и лечение получают свои подписи и цвета');
ev('battleMapRender();battleMapFrame(1000);battleMapFrame(1050);');
assert(ev('battleMap.canvas.width')>0&&ev('battleMap.canvas.height')>0,'canvas получает размеры, кадр арены обновляется без ctx');

/* Ручной режим: переключатель, отсутствие авто-ротации */
$('btn-combat-auto').click();
assert(ev('combat.autoMode')===false&&ev('isManualCombat()')===true,'клик по кнопке включает ручное управление');
assert($('btn-combat-auto').textContent==='РУЧН'&&$('combat-arena').classList.contains('manual-mode'),'кнопка и арена переходят в ручной режим');
ev('combat.playerPending=null;combat.playerNextActionAt=0;combat.currentTime=5000;combat.enemies[0].nextActionAt=1e9;window.__hp=combat.enemies[0].hp;');
ev('combatTick();');
assert(ev('combat.playerPending')===null&&ev('combat.enemies[0].hp')===ev('window.__hp'),'в ручном режиме тик не запускает авто-умение');
assert(ev('combat.currentTime')===5200,'тик боя продолжает идти в ручном режиме');

/* Ручное перемещение: тап по пустому полю и джойстик */
ev('battleMap.playerToken.x=180;battleMap.playerToken.y=300;battleMap.mobs.forEach(t=>{t.x=330;t.y=80;t.homeX=330;t.homeY=80});battleMap.moveTarget=null;');
const zoom=ev('battleMap.zoom');
const sx=x=>x*zoom,sy=y=>y*zoom;
pointer($('battle-canvas'),'pointerdown',sx(30),sy(330));
pointer($('battle-canvas'),'pointerup',sx(30),sy(330));
assert(ev('!!battleMap.moveTarget'),'тап по пустому месту задаёт точку движения');
ev('for(let i=0;i<4;i++)battleMapUpdate(120);');
assert(ev('battleMap.playerToken.x')<175&&ev('battleMap.playerToken.y')>300,'игрок движется к точке тапа');
ev('battleMap.moveTarget=null;battleMap.playerToken.x=120;battleMap.playerToken.y=300;');
pointer($('combat-joystick'),'pointerdown',44,0);
assert(ev('battleMap.joystick.active')===true&&ev('battleMap.joystick.x')>0.9,'джойстик активируется касанием и задаёт направление');
ev('battleMapUpdate(120);');
assert(ev('battleMap.playerToken.x')>120,'джойстик двигает токен игрока');
pointer($('combat-joystick'),'pointerup',44,0);
assert(ev('battleMap.joystick.active')===false&&ev('battleMap.joystick.x')===0,'отпускание джойстика сбрасывает направление');

/* Тап по резервному мобу в ручном режиме делает его целью и меняет активного врага */
const reserveId=ev('battleMap.mobs.find(t=>t.isReserve).unit.id');
ev('(()=>{const t=battleMap.mobs.find(t=>t.isReserve);t.x=70;t.y=70;})()');
pointer($('battle-canvas'),'pointerdown',sx(70),sy(70));
pointer($('battle-canvas'),'pointerup',sx(70),sy(70));
assert(ev('combat.enemies[0].id')===reserveId&&ev('battleMap.selectedTargetId')===reserveId,'тап по резерву выбирает его и повышает до активного врага');
assert(ev('battleMap.reserves.map(u=>u.id).includes("rat_0")')&&ev('battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).isReserve')===false,'старый активный враг становится резервом, выбранный — активным');
assert(ev('combat.targetId')===reserveId,'выбранная цель синхронизирована с combat.targetId');

/* Кнопка атаки: нажатие и удержание, серия базовых ударов, остановка после отпускания */
ev('combat.currentTime=8000;combat.playerNextActionAt=8000;combat.playerPending=null;combat.enemies[0].hp=100000;combat.enemies[0].maxHp=100000;combat.enemies[0].nextActionAt=1e9;');
ev('battleMap.playerToken.x=180;battleMap.playerToken.y=320;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x=180;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y=275;');
pointer($('btn-combat-attack'),'pointerdown',0,0);
assert(ev('battleMap.attackHeld')===true&&ev('!!combat.playerPending')&&ev('combat.playerPending.sk.id')==='w_slash','нажатие кнопки атаки запускает базовый удар');
assert(ev('combat.playerNextActionAt')>ev('combat.currentTime'),'удар получает интервал до следующего действия');
const hpBeforeHit=ev('combat.enemies[0].hp');
for(let i=0;i<10&&ev('!!combat.playerPending');i++)ev('combatTick()');
assert(ev('combat.enemies[0].hp')<hpBeforeHit,'базовый удар в ручном режиме наносит урон по выбранной цели');
assert(ev('combat.playerPending')===null&&ev('combat.playerNextActionAt')===ev('combat.currentTime'),'после ручного удара следующий каст не планируется автоматически');
ev('battleMapUpdate(50);');
assert(ev('!!combat.playerPending')&&ev('battleMap.attackHeld')===true,'удержание кнопки запускает следующий удар');
pointer($('btn-combat-attack'),'pointerup',0,0);
assert(ev('battleMap.attackHeld')===false,'отпускание кнопки снимает удержание');
for(let i=0;i<10&&ev('!!combat.playerPending');i++)ev('combatTick()');
ev('battleMapUpdate(50);');
assert(ev('combat.playerPending')===null,'после отпускания кнопки серия ударов прекращается');

/* Ручной слот умения и подход к цели при нажатии атаки вне дальности */
ev('state.skills.w_crush=1;state.skillQueue[0]="w_crush";state.skillCooldowns={};renderCombatSkillbar();combat.currentTime=12000;combat.playerNextActionAt=0;combat.playerPending=null;');
ev('battleMap.playerToken.x=180;battleMap.playerToken.y=320;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x=180;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y=270;');
$('combat-skillbar').querySelector('[data-combat-slot="0"]').click();
assert(ev('!!combat.playerPending')&&ev('combat.playerPending.sk.id')==='w_crush','клик по слоту умения в ручном режиме запускает это умение');
ev('combat.playerPending=null;combat.playerNextActionAt=0;');
ev('battleMap.playerToken.x=40;battleMap.playerToken.y=380;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x=300;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y=120;battleMap.moveTarget=null;battleMap.pendingManualAction=null;');
assert(ev('manualCombatCast(null,true)')===false&&ev('!!battleMap.pendingManualAction'),'атака вне дальности запоминает намерение и не бьёт сразу');
const dist0=ev('Math.hypot(battleMap.playerToken.x-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x,battleMap.playerToken.y-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y)');
ev('for(let i=0;i<3;i++)battleMapUpdate(120);');
const dist1=ev('Math.hypot(battleMap.playerToken.x-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x,battleMap.playerToken.y-battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y)');
assert(dist1<dist0,'при нажатии атаки вне дальности игрок сам подходит к выбранной цели');
ev('battleMap.pendingManualAction=null;');

/* Возврат в АВТО: авто-подход и авто-очередь снова работают */
$('btn-combat-auto').click();
assert(ev('combat.autoMode')===true&&ev('isManualCombat()')===false&&!$('combat-arena').classList.contains('manual-mode'),'повторный клик возвращает автобой');
ev('combat.currentTime=20000;combat.playerNextActionAt=20000;combat.playerPending=null;combat.enemies[0].nextActionAt=1e9;');
ev('battleMap.playerToken.x=40;battleMap.playerToken.y=400;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).x=300;battleMap.mobs.find(t=>t.unit.id===combat.enemies[0].id).y=100;');
ev('battleMapUpdate(120);');
assert(ev('Math.hypot(battleMap.playerToken.x-40,battleMap.playerToken.y-400)>5'),'АВТО сам подводит игрока к цели');
const hpAuto=ev('combat.enemies[0].hp');
ev('combatTick();');
assert(ev('combat.enemies[0].hp')===hpAuto&&ev('combat.playerPending')===null,'АВТО не начинает удар вне дальности, пока не подойдёт');
ev('battleMap.playerToken.x=300;battleMap.playerToken.y=150;combat.currentTime=20200;combat.playerNextActionAt=20000;');
ev('combatTick();');
assert(ev('!!combat.playerPending')&&ev('combat.playerPending.sk&&combat.playerPending.sk.type!=="block"'),'АВТО начинает каст, когда цель в дальности');

/* Остановка боя корректно сбрасывает ввод арены */
pointer($('btn-combat-attack'),'pointerdown',0,0);
ev('stopCombatTick();');
assert(ev('battleMap.attackHeld')===false&&ev('battleMap.joystick.active')===false&&ev('battleMap.pendingManualAction')===null,'остановка боя сбрасывает удержание, джойстик и отложенное действие');
ev('clearRespawnTimer();combat=null;farmSession=null;');
assert(errs.length===0,'нет ошибок выполнения: '+errs.join(' | '));
close();
console.log('done');
process.exit(process.exitCode||0);
