const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
for(const f of ['data.js','i18n.js','state.js','sound.js','combat.js','game.js']){
 const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);
}
const ev=c=>w.eval(c);
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.02:eps);
/* Детерминированный «не критует» */
w.Math.random=()=>0.9;

/* 1. Новый персонаж с нуля: берсерк */
w.localStorage.clear();
w.goToLogin();
w.document.getElementById('login-user').value='fresh_berserk';
w.submitLogin({preventDefault(){}});
assert(ev('currentScreen')==='creation','новый аккаунт открывает создание персонажа');
for(let i=0;i<10;i++)w.changeCreationStat('str',1);
w.selectCreationClass('berserker');
w.confirmCreation();
assert(ev('currentScreen')==='city','после создания — город');
assert(ev('state.classId')==='berserker' && ev('state.level')===1,'создан берсерк 1 уровня');
const eq=ev('state.equipped');
assert(eq.weapon1&&eq.weapon1.id==='ng_sword_low','стартовый NG-меч сразу надет');
assert(eq.weapon1.twoHanded===true && eq.weapon1.pAtk===12 && eq.weapon1.speedMult===0.8,'Low NG-меч: 12 Ф. атаки, двуручный, ×0.8');
assert(!eq.weapon1.dmgMin&&!eq.weapon1.dmgMax&&!eq.weapon1.crit,'Low NG-меч без дополнительных статов');
assert(eq.weapon2===null,'слот Оружие II пуст');
assert(eq.helmet&&eq.helmet.id==='helmet_leather'&&eq.armor&&eq.armor.id==='armor_tunic'&&eq.boots&&eq.boots.id==='boots_simple','стартовая экипировка надета');
assert(ev('state.inventory.length')===0,'в сумке не осталось стартовых вещей');
assert(ev('state.baseStats.str')===13,'10 свободных очков вложены в STR');

/* 2. Плоские + процентные бонусы статов */
const d=ev('calcDerivedStats(state.baseStats,state.equipped)');
assert(near(d.pAtk,33.9),'STR 13: Ф. атака = (5+12+13)×1.13 = 33.9 (сейчас '+d.pAtk.toFixed(2)+')');
assert(d.maxHp===29,'END 3: HP = floor((20+6+3)×1.03) = 29 (сейчас '+d.maxHp+')');
assert(near(d.pDef,22.66),'END 3: Ф. защита = (10+9+3)×1.03 = 22.66 (сейчас '+d.pDef.toFixed(2)+')');
assert(near(d.atkSpd,27.19),'AGI 3: скорость атаки = (30+3)×0.8×1.03 = 27.19 (сейчас '+d.atkSpd.toFixed(2)+')');
assert(near(d.buffDurationFlat,0.3),'SPR 3: +0.3 с к длительности баффов (сейчас '+d.buffDurationFlat+')');
w.openCharacter();w.switchCharTab('stats');
assert(w.document.getElementById('derived-stats-list').textContent.includes('+0.3 с'),'плоская прибавка длительности баффов видна в статах');
w.closeCharacter();

/* 3. Тайминг первого удара: берсерк не бьёт мгновенно */
const rate={
 cleave:ev('getAttackIntervalMs(CLASSES.berserker.active.find(s=>s.id==="b_cleave"),buildPlayerCombatant())'),
 rage:ev('getAttackIntervalMs(CLASSES.berserker.active.find(s=>s.id==="b_rage"),buildPlayerCombatant())'),
 heavy:ev('getAttackIntervalMs(CLASSES.berserker.active.find(s=>s.id==="b_heavy"),buildPlayerCombatant())'),
 blood:ev('getAttackIntervalMs(CLASSES.berserker.active.find(s=>s.id==="b_blood"),buildPlayerCombatant())')
};
assert(rate.cleave===2207,'базовая атака: 2207 мс (сейчас '+rate.cleave+')');
assert(rate.rage===1324 && rate.heavy===3751 && rate.blood===2648,'timeMult умений: 0.6/1.7/1.2 → 1324/3751/2648 мс');

/* 4. Бой с крысой с нуля: 2–3 удара, враг не бьёт в начале боя */
function cleanupFight(){
 ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;');
 const m=ev('calcDerivedStats(state.baseStats,state.equipped).maxHp');
 ev('state.currentHp='+m+';');
}
ev('state.currentHp=state.currentHp;');
ev('startCombat("rat","forest");stopCombatTick();');
assert(ev('combat.enemies[0].nextActionAt')===2800,'крыса планирует первый укус через 2800 мс');
assert(ev('combat.playerNextActionAt')===rate.cleave,'игрок планирует первый удар через интервал оружия (2207 мс)');
function runFight(maxTicks){
 const events={enemyHits:[],enemyLosses:[],playerLosses:[]};
 let lastE=ev('combat.enemies[0].hp'),lastP=ev('combat.allies[0].hp'),ticks=0;
 while(!ev('combat.finished')&&ticks<(maxTicks||200)){
  ev('combatTick()');ticks++;
  const s=ev('({t:combat.currentTime,eh:combat.enemies[0].hp,ph:combat.allies[0].hp,fin:combat.finished})');
  if(s.eh<lastE)events.enemyLosses.push({t:s.t,dmg:lastE-s.eh});
  if(s.ph<lastP){events.playerLosses.push(s.t);}
  if(s.eh<=0&&lastE>0)events.enemyHits.push(s.t);
  lastE=s.eh;lastP=s.ph;
 }
 return events;
}
const r1=runFight();
assert(ev('combat.finished') && ev('combat.enemies[0].hp')===0,'крыса побеждена');
assert(r1.enemyLosses.length===2,'крыса умирает за 2 удара (сейчас '+r1.enemyLosses.length+', урон '+r1.enemyLosses.map(x=>x.dmg).join('+')+')');
assert(r1.enemyLosses[0].t===2400,'первый удар игрока не раньше 2207 мс (тик 2400)');
assert(r1.playerLosses.length>=1 && r1.playerLosses[0]>=2800,'крыса впервые бьёт не раньше 2800 мс');
assert(ev('state.xp')===25 && ev('state.credits')===52,'награда за крысу: 25 XP и 2 кр.');
const hpAfter=ev('state.currentHp');
assert(hpAfter>=25,'после крысы осталось много HP ('+hpAfter+')');
cleanupFight();

/* 5. Прогрессия с нуля: 4 крысы → 2 уровень */
for(let i=0;i<3;i++){
 ev('startCombat("rat","forest");stopCombatTick();');
 const evs=runFight();
 assert(evs.enemyLosses.length<=3,'крыса снова умирает за 2–3 удара');
 cleanupFight();
}
assert(ev('state.level')===2,'4 крысы дают 2 уровень');
assert(ev('state.skillPoints')===4,'на 2 уровне 4 очка умений (2 старт + 2 за уровень)');
assert(ev('state.freePoints')===1 && ev('state.baseStats.str')===13,'за уровень дано +1 очко характеристик (свободное очко)');

/* 6. Прокачка умений и время первого умения в очереди */
w.unlockOrUpgradeSkill('b_rage');
w.unlockOrUpgradeSkill('b_heavy');
w.unlockOrUpgradeSkill('b_blood');
w.setQueueSlot(0,'b_rage');w.setQueueSlot(1,'b_heavy');w.setQueueSlot(2,'b_blood');
assert(ev('JSON.stringify(state.skillQueue)')==='["b_rage","b_heavy","b_blood",null]','очередь умений настроена');
assert(ev('state.skillPoints')===1,'списано 3 очка умений');
ev('state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;');
ev('startCombat("rat","forest");stopCombatTick();');
assert(ev('combat.playerNextActionAt')===rate.rage,'первый удар по Ярости — через 1324 мс (timeMult 0.6)');
let tRage=0;
for(let i=0;i<8;i++){ev('combatTick()');if(ev('combat.allies[0].nextAttackMult')>1.5){tRage=ev('combat.currentTime');break;}}
assert(tRage===1400,'Ярость применена на тике 1400 мс, а не мгновенно');
const nextAt=ev('combat.playerNextActionAt');
assert(nextAt===tRage+rate.rage,'после Ярости следующий удар через 1324 мс (сейчас '+(nextAt-tRage)+' мс)');
const evs2=runFight(20);
assert(evs2.enemyLosses.length===1,'усиленный Тяжёлый удар убивает крысу одним ударом');
assert(ev('combat.finished')&&ev('combat.currentTime')===2800,'крыса погибает раньше своего первого укуса (2800 мс)');
cleanupFight();

/* 7. Миграция старых сейвов и удалённого оружия/щитов */
ev('state=loadState();');
w.localStorage.setItem('old_city_rpg_v5',JSON.stringify({version:5,created:true,classId:'berserker',level:3,xp:0,skillPoints:4,freePoints:2,baseStats:{str:9,agi:6,end:7,int:3,wis:3,spr:3,luk:4},currentHp:30,credits:500,wins:1,fights:1,inventory:[{id:'dagger_common',name:'Кинжал'},{id:'steel_shield',name:'Крепкий щит'},{id:'leather',name:'Кожа'}],skills:{},skillQueue:['b_cleave',null,null,null],equipped:{weapon1:{id:'greataxe_common',name:'Секира'},weapon2:{id:'bear_shield',name:'Медвежий щит'},helmet:{id:'hunter_helmet',name:'Шлем Охотника'}}}));
ev('state=loadState();validateState();');
const old=ev('state.equipped');
assert(old.weapon1.id==='ng_sword_mid' && old.weapon1.twoHanded,'старая секира → NG-меч Mid');
assert(old.weapon2===null,'старый щит снят');
assert(ev('state.inventory.map(x=>x.id).join(",")==="ng_sword_low,leather"'),'старый кинжал → NG-меч Low, щит удалён из сумки');
assert(old.helmet&&old.helmet.id==='hunter_helmet','обычная экипировка сохранена');

assert(errs.length===0,'нет JS-ошибок ('+errs.join(' | ')+')');
process.exit(process.exitCode||0);
