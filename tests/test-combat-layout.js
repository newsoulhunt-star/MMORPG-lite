const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
for(const f of ['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js']){
 const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);
}
const $=id=>w.document.getElementById(id),ev=c=>w.eval(c);
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
w.goToLogin();w.submitLogin({preventDefault(){}});
w.setCreationNick('Tester');w.selectCreationClass('warrior');w.confirmCreation();
w.startCombat('rat','forest');w.stopCombatTick();
assert(ev('currentScreen')==='combat','открыт экран боя');
/* Лог */
const panel=$('combat-log-panel');
assert(!!panel && !panel.classList.contains('open'),'лог по умолчанию свёрнут');
assert(css.includes('.combat-log-box{display:none}'),'лог скрыт через CSS');
assert(css.includes('.combat-log-panel.open{position:fixed;inset:0;z-index:260;display:flex;flex-direction:column'),'развёрнутый лог — на весь экран');
assert(css.includes('.combat-log-panel.open .combat-log-box{display:block;flex:1 1 auto;min-height:0'),'лог занимает всю высоту экрана');
w.toggleCombatLog();
assert(panel.classList.contains('open') && $('combat-log-toggle').getAttribute('aria-expanded')==='true','клик разворачивает лог на весь экран');
w.toggleCombatLog();
assert(!panel.classList.contains('open'),'повторный клик сворачивает лог');
assert(Number($('combat-log-count').textContent)>=1,'счётчик записей обновляется');
/* Иконки и оружие */
const pUnit=w.document.querySelector('[data-combat-id="player"]');
const eUnit=w.document.querySelector('[data-combat-id="rat_0"]');
assert(pUnit.classList.contains('is-player'),'юнит игрока помечен is-player');
assert(pUnit.querySelector('.cu-body').textContent==='🧍','тело игрока — старая моделька во весь рост');
assert(pUnit.querySelector('.cu-weapon')&&pUnit.querySelector('.cu-weapon').textContent==='🗡'&&pUnit.querySelector('.cu-weapon-glyph'), 'у воина — иконка стартового короткого меча');
assert(!eUnit.querySelector('.cu-weapon'),'у крысы нет оружия');
assert(css.includes('.cu-avatar{flex:1 1 auto')&&css.includes('font-size:min(34vh,17vw,13rem)'),'базовая иконка большая');
assert(css.includes('.combat-unit.is-player .cu-avatar{font-size:min(100vh,50vw,38rem)}'),'иконка игрока в 3 раза больше');
assert(css.includes('.combat-group>div[id].duo .combat-unit.is-player .cu-avatar{font-size:min(56vh,34vw,21rem)}'),'в 2v2 иконка игрока тоже ×3');
/* Анимация атаки: длительность = времени до удара, выровнена по тикам (1765 → 1800) */
assert(pUnit.classList.contains('attacking-right'),'анимация удара стартует сразу в момент начала каста');
assert(pUnit.style.getPropertyValue('--atk-dur')==='1800ms','анимация длится 1800 мс — ровно время применения умения (сейчас '+pUnit.style.getPropertyValue('--atk-dur')+')');
assert(eUnit.classList.contains('attacking-left')&&eUnit.style.getPropertyValue('--atk-dur')==='2800ms','крыса тоже анимирует удар 2800 мс');
assert(ev('typeof updateCombatAnimations')==='function'&&ev('typeof swingPhasePose')==='function','анимация удара ведётся rAF и подстраивается под длительность каста');
assert(css.includes('.combat-unit.swing-striking .cu-weapon{filter:')&&!css.includes('@keyframes weaponSwingRight')&&!css.includes('@keyframes bodySwingLeft'),'плавная rAF-анимация без рывков старых keyframes + вспышка удара');
assert(!css.includes('.combat-unit.attacking-right .cu-body{animation'),'модель персонажа в атаке не двигается');
assert(css.includes('.cu-weapon{position:absolute;right:6%;top:36%;z-index:15')&&css.includes('.cu-weapon{position:absolute;right:6%;top:36%;z-index:15;line-height:1;font-size:min(24vh,12vw,9rem)')&&css.includes('.combat-unit.is-player .cu-weapon{font-size:min(36vh,18vw,13.5rem)'),'топор увеличен в 1.5 раза и вынесен над карточкой (z-index)');
assert(pUnit.querySelector('.cu-weapon')&&!pUnit.querySelector('.cu-avatar .cu-weapon'),'топор вне обрезки аватара и может улетать на карточку врага');
const pW=pUnit.querySelector('.cu-weapon');
assert(pW.style.getPropertyValue('--pull-x').endsWith('%')&&parseFloat(pW.style.getPropertyValue('--pull-x'))<-8&&pW.style.getPropertyValue('--pull-rot').endsWith('deg')&&pW.style.getPropertyValue('--hit-rot').endsWith('deg'),'оттяжка и угол полёта топора рандомизируются каждый удар');
const weaponPose0=pW.style.transform;
assert(weaponPose0&&weaponPose0.includes('rotate(-8'),'в старте замаха оружие в базовой позе без рывка: '+weaponPose0);
assert(!!ev('combat.allies[0]._swing'),'состояние замаха хранится у юнита');
ev('updateCombatAnimations(combat.allies[0]._swing.start+combat.allies[0]._swing.dur*0.9)');
const weaponPoseStrike=pW.style.transform;
assert(weaponPoseStrike!==weaponPose0&&weaponPoseStrike.includes('translate('),'rAF двигает оружие к цели по фазе каста: '+weaponPoseStrike);
assert(pUnit.querySelector('.cu-weapon-glyph')&&css.includes('.cu-weapon-glyph{display:inline-block;line-height:1;transform:scaleX(-1)}'),'топор отзеркален и бьёт лезвием вперёд');
assert(css.includes('.combat-cast-fill{display:block;height:100%;width:0%')&&!css.includes('.combat-cast-fill{display:block;height:100%;width:0%;background:linear-gradient(90deg,#7a5a22,#e0b468 60%,#ffe6a8);box-shadow:0 0 6px rgba(224,180,104,.6);transition:width'),'полоска каста без ступенчатого CSS-перехода — её ведёт rAF');
assert(typeof w.requestAnimationFrame==='function'&&ev('typeof startCastLoop')==='function','цикл плавной отрисовки каста существует');
const hpBefore=ev('combat.enemies[0].hp');
/* До прихода тайминга удара урона/лога нет */
for(let i=0;i<8;i++)ev('combatTick()');
assert(ev('combat.currentTime')===1600 && ev('combat.enemies[0].hp')===hpBefore && ev('combat.logs.length')===1,'до 1765 мс удара и записи в логе нет');
/* Тик 1800 — удар, лог, импакт и цифры одновременно */
ev('combatTick()');
assert(ev('combat.currentTime')===1800 && ev('combat.enemies[0].hp')<hpBefore,'на 1800 мс удар нанесён');
assert(ev('combat.logs.length')===2 && ev('combat.logs[1]').includes('Крыса'),'лог боя записан в момент удара');
assert(pUnit.classList.contains('attacking-right'),'в момент удара игрок рубит');
assert(eUnit.classList.contains('hit-shake'),'цель вздрагивает в момент удара');
assert(css.includes('@keyframes hitShake')&&css.includes('translateX(calc(var(--shake,4px) * -1))')&&css.includes('.combat-unit.hit-shake.hit-flash .cu-avatar{animation:hitShake 0.3s cubic-bezier(.36,.07,.19,.97),hitFlash 0.3s ease}'),'иконка карточки делает бамп+вспышку одной анимацией от --shake (flash не перезаписывает shake)');
assert(css.includes('.combat-unit.hit-shake .cu-avatar{animation:hitShake')&&!css.includes('.combat-unit.hit-flash{animation:'),'анимация тряски/вспышки на рамке-иконке .cu-avatar');
const shakeHit=parseFloat(eUnit.style.getPropertyValue('--shake'));
assert(shakeHit>0&&shakeHit<=18,'сила шейка от % потерянного HP: '+shakeHit+'px');
const impacts=eUnit.querySelectorAll('.cu-impact');
assert(impacts.length===2,'в точке контакта создан импакт (ядро + кольцо)');
ev('animateHit("rat_0",false,0.01);');
const weakShake=parseFloat(eUnit.style.getPropertyValue('--shake'));
ev('animateHit("rat_0",false,0.4);');
const strongShake=parseFloat(eUnit.style.getPropertyValue('--shake'));
assert(weakShake<strongShake&&strongShake<=18&&weakShake<5,'слабый удар — минимальный шейк ('+weakShake+'px), мощный — сильный ('+strongShake+'px)');
/* Импакт совпадает с точкой попадания топора (dataset impactX/Y цели) */
ev('document.querySelector(\'[data-combat-id="rat_0"]\').dataset.impactX="12";document.querySelector(\'[data-combat-id="rat_0"]\').dataset.impactY="-8";');
const aimPt=ev('unitContactPoint(document.querySelector(\'[data-combat-id="rat_0"]\'),true)');
assert(Math.abs(aimPt.x-(60+12))<0.01&&Math.abs(aimPt.y-(60-8))<0.01,'импакт ставится в точку попадания топора: '+aimPt.x+','+aimPt.y);
ev('delete document.querySelector(\'[data-combat-id="rat_0"]\').dataset.impactX;delete document.querySelector(\'[data-combat-id="rat_0"]\').dataset.impactY;');
const nums=eUnit.querySelectorAll('.dmg-float');
assert(nums.length===1,'цифра урона появилась в точке контакта');
const num=nums[0];
const dx=parseFloat(num.style.getPropertyValue('--dx'));
assert(Number.isFinite(dx)&&Math.abs(dx)>=24&&Math.abs(dx)<=90,'случайное отклонение цифры по X: '+dx);
assert(num.style.left&&num.style.top&&num.style.left!=='50%','цифра позиционирована в точке контакта: '+num.style.left+','+num.style.top);
assert(parseFloat(num.style.animationDuration)>=940&&parseFloat(num.style.animationDuration)<=1150,'средняя скорость полёта: '+num.style.animationDuration);
assert(num.style.getPropertyValue('--rot')&&css.includes('rotate(calc(var(--rot')&&css.includes('translate(calc(var(--dx'),'цифра покачивается и летит с отклонением');
assert(css.includes('@keyframes impactCore')&&css.includes('@keyframes impactRing'),'лёгкая анимация импакта');
/* Панель каста и слоты умений */
assert(!!$('combat-cast')&&!$('combat-cast').classList.contains('hidden'),'панель применяемого умения видна');
assert($('combat-cast-icon').textContent==='⚔'&&$('combat-cast-name').textContent==='Разрубающий удар','показаны иконка и название умения');
const fill0=parseFloat($('combat-cast-fill').style.width);
assert(fill0===0,'новый каст стартует с 0% сразу в момент удара (без паузы-рассинхрона): '+fill0);
assert($('combat-cast').classList.contains('cast-hit'),'панель каста коротко вспыхивает в момент применения умения');
for(let i=0;i<4;i++)ev('combatTick()');
const fillMid=parseFloat($('combat-cast-fill').style.width);
assert(fillMid>44&&fillMid<45,'полоска нового каста заполняется по прошедшему времени: '+fillMid+'% (800 из 1800 мс)');
assert($('combat-cast-time').textContent.endsWith('с'),'таймер каста отображается: '+$('combat-cast-time').textContent);
/* Перед ударом прогресс доходит почти до 100%, а на тике удара — ровно 100% */
ev('combat.currentTime=3500;updateCombatCast();');
const fillLate=parseFloat($('combat-cast-fill').style.width);
assert(fillLate>90&&fillLate<100,'перед ударом полоска почти заполнена: '+fillLate+'%');
/* В реальном бою полоска считается от реального времени старта каста */
assert(ev('combat.playerPending.startReal')>0,'у активного каста есть реальная метка старта');
ev('combat.tickTimer=1;combat.playerPending.startReal=combatNow()-900;updateCombatCast();');
const fillReal=parseFloat($('combat-cast-fill').style.width);
assert(fillReal>49&&fillReal<51,'полоска каста идёт по реальному времени применения: '+fillReal+'%');
ev('combat.tickTimer=null;combat.playerPending.startReal=undefined;');
const slots=w.document.querySelectorAll('.combat-skill-slot');
assert(slots.length===4,'в бою 4 слота умений');
assert(slots[0].classList.contains('filled')&&slots[0].querySelector('.css-icon').textContent==='⚔','слот 1 занят базовым умением');
assert(slots[1].classList.contains('empty'),'пустой слот показывает +');
slots[1].click();
assert($('modal-backdrop').style.display==='flex'&&$('modal-body').innerHTML.includes('Выберите умение для слота 2'),'клик по слоту открывает настройку в бою');
ev('state.skills.w_crush=1;');
w.setQueueSlot(1,'w_crush');
assert(ev('state.skillQueue[1]')==='w_crush' && ev('combat.playerQueue[1]')==='w_crush','настройка слота сразу применяется к бою');
assert(w.document.querySelector('[data-combat-slot="1"]').classList.contains('filled'),'слот перерисован после настройки');
/* Лог не сворачивается сам при респавне на охоте */
w.toggleCombatLog(true);
const logsBefore=ev('combat.logs.length');
ev('combat.finished=true;');
w.startCombat('rat','forest',true);w.stopCombatTick();
assert($('combat-log-panel').classList.contains('open'),'после победы и нового моба лог остаётся развёрнутым');
assert(ev('combat.logs.length')>logsBefore&&ev('combat.logs[0]').includes('Крыса'),'история лога сохранена при респавне');
/* КД умений привязаны к персонажу и не сбрасываются при обновлении противника */
ev('state.skillCooldowns.w_crush=5000;');
w.startCombat('rat','forest',true);w.stopCombatTick();
assert(ev('state.skillCooldowns.w_crush')===5000,'КД умения сохранился при смене противника ('+ev('state.skillCooldowns.w_crush')+')');
ev('combatTick()');
assert(ev('state.skillCooldowns.w_crush')===4800,'КД тикает в бою и привязан к персонажу');
/* Вне боя и в паузе между мобами КД не замораживается (и обновляет слоты) */
const queue0Before=ev('state.skillQueue[0]');
ev('state.skills.w_crush=1;state.skillQueue[0]="w_crush";renderCombatSkillbar();');
ev('combat.finished=true;tickCooldownsOutsideCombat();');
assert(ev('state.skillCooldowns.w_crush')===4600,'КД тикает и вне боя');
assert(w.document.querySelector('[data-combat-slot="0"] .css-cd').textContent==='4.6'&&w.document.querySelector('[data-combat-slot="0"]').classList.contains('cooling'),'слот показывает идущий КД в паузе после победы: '+w.document.querySelector('[data-combat-slot="0"] .css-cd').textContent);
ev('state.skillCooldowns.w_crush=0;delete state.skillCooldowns.w_crush;combat.finished=false;state.skillQueue[0]='+JSON.stringify(queue0Before)+';renderCombatSkillbar();');
/* Мёртвый враг не атакует и его анимация отменяется */
const pUnit2=w.document.querySelector('[data-combat-id="player"]');
const eUnit2=w.document.querySelector('[data-combat-id="rat_0"]');
assert(pUnit2&&eUnit2,'новый бой отрисован');
const phpBefore=ev('combat.allies[0].hp');
ev('combat.enemies[0].hp=0;cancelUnitAnimation(combat.enemies[0]);updateCombatBars();');
assert(!eUnit2.classList.contains('attacking-left')&&!eUnit2.classList.contains('hit-shake'),'анимация умершего врага отменена');
ev('combat.enemies[0].hp=0;executeUnitBasicAttack(combat.enemies[0]);');
assert(ev('combat.allies[0].hp')===phpBefore&&!pUnit2.classList.contains('hit-shake')&&!pUnit2.classList.contains('hit-flash'),'мёртвый враг не бьёт игрока и игрок не реагирует');
ev('setTimeout(()=>{},0);');
assert(errs.length===0,'нет ошибок: '+errs.join(' | '));
console.log('done');
process.exit(process.exitCode||0);
