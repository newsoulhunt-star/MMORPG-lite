const {mountGame}=require('./lib/harness');
const {w,errs}=mountGame();
const ev=c=>w.eval(c);
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.02:eps);
/* Детерминированный «не критует» */
w.Math.random=()=>0.9;

/* 1. Новый персонаж с нуля: Воин */
w.localStorage.clear();
w.goToLogin();
w.document.getElementById('login-user').value='fresh_warrior';
w.submitLogin({preventDefault(){}});
assert(ev('currentScreen')==='creation','новый аккаунт открывает создание персонажа');
for(let i=0;i<10;i++)w.changeCreationStat('str',1);
w.setCreationNick('fresh_warrior');w.selectCreationClass('warrior');
w.confirmCreation();
assert(ev('currentScreen')==='city','после создания — город');
assert(ev('state.classId')==='warrior' && ev('state.level')===1,'создан Воин 1 уровня');
const eq=ev('state.equipped');
assert(eq.weapon1&&eq.weapon1.id==='st_short_sword'&&eq.weapon2===null&&eq.helmet&&eq.helmet.id==='st_hood'&&eq.armor&&eq.armor.id==='st_shirt'&&eq.pants&&eq.pants.id==='st_pants'&&eq.boots&&eq.boots.id==='st_boots'&&eq.gloves&&eq.gloves.id==='st_gloves'&&eq.ring1&&eq.ring2&&eq.earring1&&eq.earring2&&eq.amulet&&eq.amulet.id==='st_necklace','Воин стартует в стартовом NG-наборе');
assert(ev('state.inventory.length')===0,'в сумке не осталось стартовых вещей');
assert(ev('state.baseStats.str')===13,'10 свободных очков вложены в STR');

/* 2. Плоские + процентные бонусы статов */
const d=ev('calcDerivedStats(state.baseStats,state.equipped)');
assert(near(d.pAtk,29.38),'STR 13 + меч 8: Ф. атака = (5+8+13)×1.13 = 29.38 (сейчас '+d.pAtk.toFixed(2)+')');
assert(d.maxHp===106,'END 3: HP = floor((100+3)×1.03) = 106 (сейчас '+d.maxHp+')');
assert(near(d.pDef,101.97),'END 3 + лёгкие доспехи 86: Ф. защита = (10+86+3)×1.03 = 101.97 (сейчас '+d.pDef.toFixed(2)+')');
assert(near(d.atkSpd,33.99),'AGI 3: скорость атаки = (30+3)×1.0×1.03 = 33.99 (сейчас '+d.atkSpd.toFixed(2)+')');
assert(near(d.buffDurationFlat,0.3),'SPR 3: +0.3 с к длительности баффов (сейчас '+d.buffDurationFlat+')');
w.openCharacter();w.switchCharTab('stats');
assert(w.document.getElementById('derived-stats-list').textContent.includes('+0.3 с'),'плоская прибавка длительности баффов видна в статах');
w.closeCharacter();

/* 3. Тайминг первого удара: Воин не бьёт мгновенно */
const rate={
 slash:ev('getAttackIntervalMs(CLASSES.warrior.active.find(s=>s.id==="w_slash"),buildPlayerCombatant())'),
 crush:ev('getAttackIntervalMs(CLASSES.warrior.active.find(s=>s.id==="w_crush"),buildPlayerCombatant())')
};
assert(rate.slash===1765,'базовая атака: 1765 мс (сейчас '+rate.slash+')');
assert(rate.crush===1589,'timeMult Выпада 0.9 → 1589 мс (сейчас '+rate.crush+')');
assert(ev(`(()=>{
 const dps=(sk,lv)=>{let total=(sk.baseMult||1)+lv*(sk.perLvl||0);if(sk.dot)total+=(sk.dot.basePct+lv*(sk.dot.perLvl||0))*(sk.dot.durationMs/sk.dot.intervalMs);return total/(sk.timeMult||1)};
 const basics={warrior:CLASSES.warrior.active.find(s=>s.isBasic),mystic:CLASSES.mystic.active.find(s=>s.isBasic)};
 const list=[CLASSES.warrior.active.find(s=>s.id==='w_crush'),CLASSES.mystic.active.find(s=>s.id==='m_rift')];
 Object.keys(PROFESSIONS).forEach(pid=>list.push({sk:PROFESSIONS[pid].active[0],base:basics[PROFESSIONS[pid].baseClass]}));
 return list.every(x=>{const sk=x.sk||x,base=x.base||basics[x.school==='magic'?'mystic':'warrior'];return [1,5,10].every(lv=>dps(sk,lv)>dps(base,lv))});
})()`),'все активные атакующие умения классов и профессий математически сильнее базовой атаки (1/5/10 ур., с учётом DoT и времени применения)');

/* 4. Бой с крысой с нуля: 2–3 удара, враг не бьёт в начале боя */
function cleanupFight(){
 ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;');
 const m=ev('calcDerivedStats(state.baseStats,state.equipped).maxHp');
 ev('state.currentHp='+m+';');
}
ev('state.currentHp=state.currentHp;');
ev('startCombat("rat","forest");stopCombatTick();');
assert(ev('combat.enemies[0].nextActionAt')===2800,'крыса планирует первый укус через 2800 мс');
assert(ev('combat.playerNextActionAt')===rate.slash,'игрок планирует первый удар через интервал оружия (1765 мс)');
ev('window.__rat0=battleMap.mobs.find(t=>t.unit.id==="rat_0").unit;window.__token0=battleMap.playerToken;window.__tx0=battleMap.playerToken.x;window.__ty0=battleMap.playerToken.y;');
function runFight(maxTicks){
 const events={enemyHits:[],enemyLosses:[],playerLosses:[]};
 let lastE=ev('window.__rat0.hp'),lastP=ev('combat.allies[0].hp'),ticks=0;
 while(ev('window.__rat0.hp')>0&&ticks<(maxTicks||200)){
  ev('combatTick()');ticks++;
  const s=ev('({t:combat.currentTime,eh:window.__rat0.hp,ph:combat.allies[0].hp})');
  if(s.eh<lastE)events.enemyLosses.push({t:s.t,dmg:lastE-s.eh});
  if(s.ph<lastP){events.playerLosses.push(s.t);}
  if(s.eh<=0&&lastE>0)events.enemyHits.push(s.t);
  lastE=s.eh;lastP=s.ph;
 }
 return events;
}
const r1=runFight();
assert(ev('window.__rat0.hp')===0 && ev('window.__rat0._deathHandled')===true,'крыса побеждена в непрерывной охоте');
assert(ev('combat.finished')===false,'после убийства крысы бой не завершается и не сбрасывает сцену');
assert(ev('battleMap.playerToken')===ev('window.__token0')&&ev('battleMap.playerToken.x')===ev('window.__tx0')&&ev('battleMap.playerToken.y')===ev('window.__ty0'),'позиция токена игрока сохранена после убийства');
assert(ev('combat.enemies[0].id')!=='rat_0'&&ev('combat.enemies[0].hp')>0,'следующий резервный моб сразу становится активной целью');
assert(r1.enemyLosses.length===3,'крыса умирает за 3 удара (сейчас '+r1.enemyLosses.length+', урон '+r1.enemyLosses.map(x=>x.dmg).join('+')+')');
assert(r1.enemyLosses[0].t===1800,'первый удар игрока не раньше 1765 мс (тик 1800)');
assert(r1.playerLosses.length>=1 && r1.playerLosses[0]>=2800,'крыса впервые бьёт не раньше 2800 мс');
assert(ev('state.xp')===25 && ev('state.credits')===52,'награда за крысу: 25 XP и 2 кр.');
const hpAfter=ev('state.currentHp');
assert(hpAfter>0&&hpAfter>=Math.floor(ev('calcDerivedStats(state.baseStats,state.equipped).maxHp')*0.5),'после крысы осталось много HP ('+hpAfter+')');
cleanupFight();

/* 5. Прогрессия с нуля: новая таблица опыта и 2 уровень */
assert(ev('XP_TABLE.length')===49,'в таблице опыта 49 переходов (1→50)');
assert(ev('XP_TABLE[0]')===150 && ev('xpNeeded(1)')===6*ev('FOREST_ENEMIES.find(e=>e.id==="rat").xp'),'2 уровень с 6 крыс: 6 × 25 = 150 XP (+50% к раннему старту)');
assert(ev('XP_TABLE.reduce((a,b)=>a+b,0)')===220993915,'1→50 = 220 993 915 XP с учётом роста XP/ч');
assert(ev('XP_TABLE.slice(0,9).reduce((a,b)=>a+b,0)')===9315,'1→10 = 9 315 XP (+50% к прежним 6 210)');
assert(ev('XP_TABLE.slice(0,9).join(",")')==='150,270,420,600,825,1125,1500,1950,2475','ранняя кривая: 150→2475 XP за уровни 1–9, плавный рост');
assert(ev('XP_TABLE.slice(0,29).reduce((a,b)=>a+b,0)')===1583815,'1→30 = 1 583 815 XP');
assert(ev('XP_TABLE.slice(29,39).reduce((a,b)=>a+b,0)')===17133900,'30→40 = 17 133 900 XP');
assert(ev('XP_TABLE.slice(39).reduce((a,b)=>a+b,0)')===202276200,'40→50 = 202 276 200 XP');
assert(ev('XP_TABLE[9]===3200&&XP_TABLE[10]===4100'),'после 10 ур. плавный рекурсивный рост ×1.28 без стены 10→11 (3200→4100)');
assert(ev('XP_TABLE.every((v,i)=>Number.isInteger(v)&&v>0&&(i===0||v>XP_TABLE[i-1]))'),'требования опыта растут монотонно');
assert(ev('xpNeeded(1)')===150 && ev('xpNeeded(10)')===3200 && ev('xpNeeded(30)')===444000 && ev('xpNeeded(50)')===Infinity,'xpNeeded берёт значения из таблицы');
const pace=L=>ev(`XP_PACE_PER_HOUR*Math.pow(XP_PACE_GROWTH_MULT,(${L}-1)/XP_PACE_GROWTH_LEVELS)`);
const hoursTo=(a,b)=>{let h=0;for(let L=a;L<b;L++)h+=ev(`XP_TABLE[${L-1}]`)/pace(L);return h};
const nearMs=(a,b,eps)=>Math.abs(a-b)<=eps;
assert(nearMs(pace(6)/pace(1),2,1e-9)&&nearMs(pace(11)/pace(6),2,1e-9),'XP/ч растёт ×2 каждые 5 уровней');
assert(nearMs(hoursTo(1,10),0.1448,0.002),'1→10 ≈ 8,7 мин по формуле темпа (9 315 XP)');
assert(nearMs(hoursTo(10,30),2.0585,0.02),'10→30 ≈ 2,1 ч (плавный рост)');
assert(nearMs(hoursTo(30,40),4.5348,0.03),'30→40 ≈ 4,5 ч');
assert(nearMs(hoursTo(40,50),13.384,0.1),'40→50 ≈ 13,4 ч');
assert(nearMs(hoursTo(1,50),20.122,0.1),'1→50 ≈ 20,1 ч');
ev('addXp(xpNeeded(state.level)-state.xp)');
assert(ev('state.level')===2&&ev('state.xp')===0,'накопление 150 XP даёт 2 уровень (после 6 крыс)');
assert(ev("!('skillPoints' in state)")===true,'очки умений не начисляются за уровень');
assert(ev('state.freePoints')===1 && ev('state.baseStats.str')===13,'за уровень дано +1 очко характеристик (свободное очко)');

/* 6. Прокачка умений и время первого умения в очереди */
assert(ev('state.skills.w_crush')===0 && ev('state.skills.wp_weapon')===0,'Выпад и пассивки стартуют закрытыми');
ev('state.credits=200;saveState();');
assert(w.unlockOrUpgradeSkill('w_crush')===true && ev('state.skills.w_crush')===1 && ev('state.credits')===180,'открытие Выпада за 20 золота');
assert(w.unlockOrUpgradeSkill('w_crush')===true && ev('state.skills.w_crush')===2 && ev('state.credits')===155,'улучшение Выпада до 2 уровня за 25 золота');
assert(w.unlockOrUpgradeSkill('wp_weapon')===true && ev('state.skills.wp_weapon')===1 && ev('state.credits')===140,'открытие пассивки за 15 золота');
w.setQueueSlot(0,'w_crush');
assert(ev('JSON.stringify(state.skillQueue)')==='["w_crush",null,null,null]','очередь умений настроена');
assert(ev('state.credits')===140 && ev("!('skillPoints' in state)"),'золото списано, поле skillPoints удалено');
assert(w.eval('getSkillGoldCost("w_crush",3)')===35 && w.eval('getSkillGoldCost("wp_weapon",2)')===20,'цена умений растёт с уровнем (×1.35, округление до 5)');
ev('state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;');
ev('startCombat("rat","forest");stopCombatTick();');
assert(ev('combat.playerNextActionAt')===rate.crush,'первый удар по Выпаду — через 1589 мс (timeMult 0.9)');
assert(ev('combat.playerPending.sk.id')==='w_crush','в начале боя выбран слот очереди с Выпадом');
ev('combat.enemies[0].nextActionAt=1e9;combat.enemies[0].hp=10;window.__crushRat=combat.enemies[0];');
let firstHitT=0;
for(let i=0;i<30&&ev('window.__crushRat.hp')>0;i++){
 ev('combatTick()');
 if(!firstHitT&&ev('window.__crushRat.hp')<10)firstHitT=ev('combat.currentTime');
}
assert(firstHitT===1600,'Выпад применяется на тике 1600 мс (не мгновенно, быстрее базовой 1765 мс)');
assert(ev('window.__crushRat.hp')===0&&ev('window.__crushRat._deathHandled')===true&&ev('combat.finished')===false,'Выпад добивает крысу, непрерывная охота продолжается');
cleanupFight();

/* 7. Смерть без штрафа: бесплатное воскрешение в городе, опыт и золото сохраняются */
assert(w.eval('isTalentsUnlocked()')===false && w.eval('TALENTS.length')===15 && w.eval('TALENT_UNLOCK_LEVEL')===25,'таланты закрыты до 25 ур./2-й профессии (15 уникальных талантов)');
assert(w.eval('TALENT_SLOT_LEVELS.join(",")')==='25,30,35,40,45,50' && w.eval('getTalentSlotUnlockLevel(5)')===50 && w.eval('getTalentPool("headhunter").length')===15,'6 слотов талантов открываются на 25/30/35/40/45/50 ур.');
assert(w.eval('getSkillGoldBase("hh_garrote")')===120 && w.eval('getSkillGoldCost("hh_garrote",1)')===120 && w.eval('getSkillGoldBase("hhp_bounty")')===80,'цена умений 2-й профессии: 120 золота активка / 80 пассивка');
ev('state.credits=55;state.xp=12;saveState();');
ev('state.currentHp=1;startCombat("rat","forest");stopCombatTick();combat.allies[0].hp=0;endCombatDefeat();');
assert(ev('state.credits')===55 && ev('state.xp')===12 && ev('combat.finished')===true,'поражение не списывает золото и опыт');
assert(w.document.getElementById('modal-title').textContent.includes('погибли') && w.document.getElementById('modal-actions').textContent.includes('Воскреснуть в городе'),'модалка поражения предлагает бесплатное воскрешение');
w.revivePlayer();
assert(ev('state.currentHp')===1 && ev('currentScreen')==='city' && ev('combat')===null && ev('state.credits')===55 && ev('state.xp')===12,'воскрешение бесплатно, HP=1, возврат в город');

/* 8. Ошибки JS */
assert(errs.length===0,'нет JS-ошибок ('+errs.join(' | ')+')');
process.exit(process.exitCode||0);
