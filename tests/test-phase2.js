const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const rawHtml=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const FILES=['data.js','i18n.js','state.js','sound.js','combat.js','game.js'];
function mount(){
 const dom=new JSDOM(rawHtml,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of FILES){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 return {w,errs,close:()=>{try{w.stopCombatTick&&w.stopCombatTick();w.clearRespawnTimer&&w.clearRespawnTimer();w.close()}catch(e){}}};
}
function newChar(w,opts){
 opts=opts||{};
 w.goToLogin();
 w.document.getElementById('login-user').value=opts.login||('P2_'+Math.random());
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 if(opts.nick!=null)w.setCreationNick(opts.nick);
 if(opts.classId)w.selectCreationClass(opts.classId);
 w.confirmCreation();
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.02:eps);

/* 1. Данные фазы 2: классы, профессии, архетипы, лес, элитки, сюжет */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 const ids=list=>list.map(s=>s.id);
 assert(JSON.stringify(ev('CLASSES.warrior.active').map(s=>s.id))==='["w_slash","w_crush"]','Воин: базовая атака + один атакующий скилл');
 assert(JSON.stringify(ev('CLASSES.warrior.passive').map(s=>s.id))==='["wp_weapon","wp_armor","wp_dual"]','Воин: базовые пассивки (оружие/броня/двойное владение)');
 assert(JSON.stringify(ev('CLASSES.mystic.active').map(s=>s.id))==='["m_bolt","m_rift"]','Мистик: базовая атака + один атакующий скилл');
 assert(JSON.stringify(ev('CLASSES.mystic.passive').map(s=>s.id))==='["mp_weapon","mp_armor"]','Мистик: 2 базовые пассивки (оружие/броня)');
 assert(Object.keys(ev('ARMOR_TYPES')).join(',')==='heavy,light,magic','типы доспехов заданы: тяжёлые, лёгкие, магические');
 assert(ev('getArmorType("plate")')==='heavy'&&ev('getArmorType({armorType:"Кожа"})')==='light'&&ev('getArmorType({armorType:"robe"})')==='magic'&&ev('getArmorType({})')===null,'алиасы типов доспехов нормализуются');
 assert(ev('normalizeItem({id:"at1",name:"Латный доспех",nameEn:"Plate Armor",slot:"armor",armorType:"Plate"}).armorType')==='heavy','normalizeItem сохраняет и нормализует armorType');
 assert(ev('isArmorItem({slot:"helmet"})&&isArmorItem({slot:"weapon2",shield:true})&&!isArmorItem({slot:"weapon1",weaponType:"sword"})&&!isArmorItem({slot:"ring1"})'),'isArmorItem отличает броню и щиты от оружия и украшений');
 assert(ev('describeItemLines({id:"at1",name:"Латный доспех",nameEn:"Plate Armor",slot:"armor",armorType:"heavy",pDef:10},"ru").some(l=>l.includes("Тип доспеха: Тяжёлый"))&&describeItemLines({id:"at1",name:"Латный доспех",nameEn:"Plate Armor",slot:"armor",armorType:"heavy",pDef:10},"en").some(l=>l.includes("Armor type: Heavy"))'),'описание предмета показывает тип доспеха RU/EN');
 assert(JSON.stringify(ev('Object.keys(PROFESSIONS)'))==='["knight","rogue","brawler","cleric","mage","warlock"]','6 веток 1-й профессии');
 assert(ev('PROFESSIONS.knight.baseClass')==='warrior'&&ev('PROFESSIONS.rogue.baseClass')==='warrior'&&ev('PROFESSIONS.brawler.baseClass')==='warrior','Воин → Рыцарь/Разбойник/Браулер');
 assert(ev('PROFESSIONS.cleric.baseClass')==='mystic'&&ev('PROFESSIONS.mage.baseClass')==='mystic'&&ev('PROFESSIONS.warlock.baseClass')==='mystic','Мистик → Клирик/Маг/Колдун');
 assert(Object.values(ev('PROFESSIONS')).every(p=>p.bonuses&&p.active.length===1&&p.passive.length===1&&p.role&&p.desc),'у каждой профессии есть роль, бонусы, активка и пассивка');
 assert(ev('baseXp(1)')===25&&ev('baseXp(2)')===29&&ev('baseXp(4)')===38&&ev('baseXp(6)')===50&&ev('baseXp(10)')===87,'плавная формула baseXp(ур.) = round(25 × 2^((ур.−1)/5))');
 assert(ev('Object.keys(ARCHETYPES)').join(',')==='normal,tank,glass,caster,fast,elite,boss','архетипы сложности заданы');
 assert(ev('ARCHETYPES.tank.hpMult')===1.7&&ev('ARCHETYPES.fast.intervalMult')===0.75&&ev('ARCHETYPES.boss.xpMult')===15,'множители архетипов соответствуют GDD');
 assert(JSON.stringify(ev('FOREST_ENEMIES.map(e=>e.id)'))==='["rat","boar","wolf","bear","alpha_wolf"]','Тёмный лес: 4 моба + босс Альфа-волк');
 assert(ev('FOREST_ENEMIES.map(e=>e.level).join(",")')==='2,4,6,8,10','уровни мобов леса: крыса 2, кабан 4, волк 6, медведь 8, альфа-волк 10');
 assert(ev('isHuntZone("forest")&&!isHuntZone("arena")&&getHuntZone("forest")===HUNT_ZONES.forest&&findHuntEnemy("wolf").id==="wolf"')&&ev('FOREST_ENEMIES===HUNT_ZONES.forest.enemies&&ELITE_TROPHIES===HUNT_ZONES.forest.eliteTrophies'),'реестр зон охоты: HUNT_ZONES и обратная совместимость леса');
 assert(ev('FOREST_ENEMIES.find(e=>e.id==="rat").xp')===25&&ev('FOREST_ENEMIES.find(e=>e.id==="boar").xp')===42&&ev('FOREST_ENEMIES.find(e=>e.id==="wolf").xp')===44&&ev('FOREST_ENEMIES.find(e=>e.id==="bear").xp')===73&&ev('FOREST_ENEMIES.find(e=>e.id==="alpha_wolf").xp')===1305,'XP мобов леса согласован с архетипами');
 const mech=ev('FOREST_ENEMIES.find(e=>e.id==="alpha_wolf").mechanic');
 assert(mech&&mech.id==='alpha_howl'&&mech.circlesMin===2&&mech.circlesMax===3&&mech.timerMsMin===3000&&mech.timerMsMax===4000&&mech.damageMult===2.4&&mech.bonusPct===0.10,'механика Альфа-волка: 2–3 круга, 3–4 с, урон ×2.4, бонус 10%');
 assert(ev('ELITE_TROPHIES').join(',')==='rat_alpha_fang,boar_trophy_tusk,silver_wolf_pelt,bear_trophy_claw','4 коллекционных трофея элиток');
 assert(ev('ELITE_CHANCE')===0.03&&ev('ELITE_STAT_MULT')===1.5&&ev('ELITE_XP_MULT')===1.5&&ev('ELITE_CREDIT_MULT')===2,'параметры элиток: 3%, статы ×1.5, XP ×1.5, кредиты ×2');
 assert(ev('FARM_PENALTY_MIN_DIFF')===3&&ev('FARM_ZERO_DIFF')===6,'порог штрафа фарма: 3–5 и 6+');
 assert(ev('ELITE_TROPHIES.every(id=>MATERIALS[id])')&&ev('!!MATERIALS.alpha_pelt')&&ev('!MATERIALS.dragon_scale'),'материалы: трофеи элиток и шкура альфа-волка; старой чешуи дракона нет');
 assert(ev('QUESTS.story1.goal.type')==='kill_any'&&ev('QUESTS.story2.goal.enemyId')==='wolf'&&ev('QUESTS.story3.goal.enemyId')==='bear'&&ev('QUESTS.story4.goal.enemyId')==='alpha_wolf'&&ev('QUESTS.story5.goal.type')==='level'&&ev('QUESTS.story5.goal.level')===10,'сюжет 1–5: любая охота → волк → медведь → альфа-волк → 10 ур.');
 assert(ev('QUESTS.story2.after')==='story1'&&ev('QUESTS.story3.after')==='story2'&&ev('QUESTS.story4.after')==='story3'&&ev('QUESTS.story5.after')==='story4','сюжетные квесты выстроены в цепочку');
 assert(ev('!!QUESTS.scroll&&!!QUESTS.materials'),'побочные квесты свитка и материалов сохранены');
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assert(!html.includes('Молодой Дракон')&&!html.includes('young_dragon')&&!html.includes('Драконья чешуя'),'в разметке нет старого дракона');
 assert(html.includes('id="boss-mechanic"'),'в бою есть контейнер кругов босса');
 const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(css.includes('.boss-mechanic')&&css.includes('.boss-circle')&&css.includes('@keyframes bossPulse')&&css.includes('.combat-unit.elite .cu-avatar'),'стили кругов босса и ауры элитки добавлены');
 assert(errs.length===0,'нет JS-ошибок в данных: '+errs.join(' | '));
 close();
}

/* 2. 1-я профессия на 10 уровне: выбор, умения, бонусы, необратимость, EN */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'P2_prof',classId:'warrior'});
 assert(ev('state.profession')===null,'новый персонаж без профессии');
 assert(ev('state.skillQueue[0]')==='w_slash'&&ev('getClassDef().title')==='Воин','стартовая очередь и базовый титул Воина');
 assert(w.chooseProfession('knight')===false&&ev('state.profession')===null,'до 10 уровня профессия недоступна');
 ev('state.level=10;saveState();renderAll();');
 w.openCharacter();w.switchCharTab('stats');
 const box=w.document.getElementById('profession-box');
 assert(box&&box.querySelectorAll('.profession-choice').length===3,'на 10 ур. показаны 3 ветки Воина');
 assert(box.textContent.includes('Рыцарь')&&box.textContent.includes('Разбойник')&&box.textContent.includes('Браулер'),'названия веток Воина видны');
 assert(!box.textContent.includes('Клирик'),'ветки Мистика не показаны Воину');
 assert(w.chooseProfession('mage')===false&&ev('state.profession')===null,'чужая ветка (Маг) недоступна Воину');
 const before=ev('calcDerivedStats(state.baseStats,state.equipped)');
 assert(w.chooseProfession('knight')===true&&ev('state.profession')==='knight','Рыцарь выбран на 10 ур.');
 const after=ev('calcDerivedStats(state.baseStats,state.equipped)');
 assert(ev('getClassDef().title')==='Рыцарь'&&ev('getClassDef().role')==='Защитник','титул и роль профессии применяются');
 assert(ev('getClassDef().active.some(s=>s.id==="pr_shieldbash")')&&ev('getClassDef().passive.some(s=>s.id==="prp_fortress")'),'ветка добавляет Щитовой удар и Твердыню');
 assert(ev('state.skills.pr_shieldbash')===1&&ev('state.skills.prp_fortress')===1,'умения профессии открыты на 1 ур.');
 assert(after.pAtk>before.pAtk&&after.maxHp>before.maxHp&&after.pDef>before.pDef,'бонусы Рыцаря усиливают Ф. атаку, HP и Ф. защиту');
 assert(w.document.getElementById('hud-class-icon').textContent==='🛡','иконка класса в HUD меняется на профессию');
 assert(box.textContent.includes('Рыцарь')&&box.querySelector('.profession-chosen'),'выбранная профессия отображается в блоке профессии');
 const pdefBefore=ev('calcDerivedStats(state.baseStats,state.equipped).pDef');
 w.setPassiveSlot(0,'prp_fortress');
 assert(ev('state.passiveSlots[0]')==='prp_fortress'&&ev('calcDerivedStats(state.baseStats,state.equipped).pDef')>pdefBefore,'пассивка Твердыня работает в слоте');
 w.setQueueSlot(1,'pr_shieldbash');
 assert(ev('state.skillQueue[1]')==='pr_shieldbash','умение профессии ставится в очередь');
 assert(w.chooseProfession('rogue')===false&&ev('state.profession')==='knight','выбор профессии необратим');
 /* EN-локализация профессии */
 w.setLang('en');
 w.openCharacter();w.switchCharTab('stats');
 const cyr=/[А-Яа-яЁё]/;
 assert(!cyr.test(w.document.getElementById('char-pane-stats').textContent),'вкладка характеристик с Рыцарем на английском без русского');
 assert(w.document.getElementById('profession-box').textContent.includes('Knight')&&w.document.getElementById('profession-box').textContent.includes('Defender'),'профессия переведена на английский');
 w.switchCharTab('skills');
 assert(!cyr.test(w.document.getElementById('char-pane-skills').textContent)&&w.document.getElementById('active-skills-list').textContent.includes('Shield Bash')&&w.document.getElementById('passive-skills-list').textContent.includes('Fortress'),'умения профессии переведены');
 assert(errs.length===0,'нет ошибок в ветке профессии: '+errs.join(' | '));
 close();
}

/* 3. Архетипы, штраф фарма, редкие элитки, трофеи */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'P2_farm',classId:'warrior'});
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;');
 const start=(id,src)=>ev(`state.currentHp=999;startCombat('${id}','${src||'forest'}');stopCombatTick();`);
 w.Math.random=()=>0.9;
 start('boar');
 assert(ev('combat.enemies[0].maxHp')===129&&ev('combat.enemies[0].pAtk')===6.8&&ev('combat.enemies[0].xp')===42,'архетип танка (кабан): HP ×1.7, атака ×0.85, XP 42');
 cleanup();
 start('wolf');
 const wolf=ev('combat.enemies[0]');
 assert(wolf.maxHp===90&&near(wolf.pAtk,8.1)&&wolf.attackIntervalMs===1125&&ev('combat.xpReward')===44,'архетип быстрого (волк): HP/атака ×0.9, интервал ×0.75, XP 44');
 cleanup();
 /* Штраф фарма diff 3–5: опыт и лут ×0.5, кредиты/квесты без штрафа */
 ev('state.level=6;state.xp=0;saveState();');
 start('rat');
 assert(ev('combat.penaltyKind')==='half'&&ev('combat.xpReward')===13&&ev('combat.rewardCredits')===2&&ev('combat.dropPenaltyMult')===0.5,'diff 3–5: опыт 25→13, лут ×0.5, кредиты 2 без штрафа');
 assert(ev('combat.logs.join(" ")').includes('Фарм ниже уровня'),'предупреждение о штрафе пишется в лог боя');
 cleanup();
 /* diff 6+: опыт 0, лута нет, элитка не спавнится даже при Math.random=0 */
 ev('state.level=8;state.xp=0;state.currentHp=999;');
 w.Math.random=()=>0;
 start('rat');
 assert(ev('combat.penaltyKind')==='zero'&&ev('combat.xpReward')===0&&ev('combat.rewardCredits')===2&&!ev('combat.enemies[0].isElite'),'diff 6+: 0 опыта, без элитки и лута, кредиты 2');
 assert(ev('combat.logs.join(" ")').includes('не начисляются'),'в логе отмечен нулевой штраф фарма');
 cleanup();
 /* Элитный моб: статы ×1.5, XP ×1.5, кредиты ×2, 2–3 ролла + гарантированный трофей */
 ev('state.level=1;state.xp=0;state.credits=50;state.currentHp=999;Object.keys(state.materials).forEach(k=>state.materials[k]=0);saveState();');
 w.Math.random=()=>0.01;
 start('rat');
 const el=ev('combat.enemies[0]');
 assert(el.isElite&&el.maxHp===90&&el.pAtk===6&&el.pDef===15,'элитная крыса: HP 90, атака 6, защита 15 (×1.5)');
 assert(ev('combat.xpReward')===38&&ev('combat.rewardCredits')===4,'элитка: XP 38 (×1.5), кредиты 4 (×2)');
 assert(ev('formatUnitName(combat.enemies[0])').startsWith('Элитный '),'отображаемое имя «Элитный …»');
 const unitDom=w.document.querySelector('[data-combat-id="rat_0"]');
 assert(unitDom&&unitDom.classList.contains('elite')&&unitDom.querySelector('.cu-elite-star'),'в бою у элитки есть значок/аура');
 assert(ev('combat.drops.length')===3&&ev('combat.drops[0].matId')==='leather'&&ev('combat.drops[1].matId')==='leather'&&ev('combat.drops[2].matId')==='rat_alpha_fang'&&ev('combat.drops[2].guaranteed')===true,'элитка: 2 ролла обычного лута + гарантированный трофей зоны');
 assert(ev('combat.logs.join(" ")').includes('элитный'),'появление элитки пишется в лог');
 ev('combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.materials.rat_alpha_fang')===1&&ev('state.materials.leather')===2,'трофей гарантированно и обычный лут попали в материалы');
 assert(ev('state.xp')===38&&ev('state.credits')===54,'элитная крыса дала 38 XP и 4 кредита');
 cleanup();
 /* Приоритет несобранных трофеев */
 ev('state.materials.rat_alpha_fang=1;state.materials.boar_trophy_tusk=0;state.materials.silver_wolf_pelt=0;state.materials.bear_trophy_claw=0;');
 w.Math.random=()=>0.01;
 assert(ev("pickEliteTrophy('rat_alpha_fang')")==='boar_trophy_tusk','приоритет отдаётся ещё не собранному трофею');
 ev('ELITE_TROPHIES.forEach(id=>state.materials[id]=1);');
 assert(ev("pickEliteTrophy('silver_wolf_pelt')")==='silver_wolf_pelt','когда все собраны — падает трофей зоны (дубль)');
 /* Штраф лута и гарантированный трофей */
 ev('state.materials.leather=0;state.materials.rat_alpha_fang=0;');
 w.Math.random=()=>0.6;
 assert(ev("rollDrops([{matId:'leather',chance:0.8,min:1,max:1}],0.5).length")===0,'штраф ×0.5 снижает шанс обычного лута');
 assert(ev("rollDrops([{matId:'leather',chance:0.8,min:1,max:1}],1).length")===1&&ev('state.materials.leather')===1,'без штрафа обычный лут падает');
 assert(ev("rollDrops([{matId:'rat_alpha_fang',chance:1,min:1,max:1,guaranteed:true}],0.5).length")===1&&ev('state.materials.rat_alpha_fang')===1,'гарантированный трофей элитки не теряется при штрафе лута');
 assert(errs.length===0,'нет ошибок в штрафах/элитках: '+errs.join(' | '));
 close();
}

/* 4. Босс Альфа-волк и механика «Яростный вой» (круги с таймером) */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'P2_boss',classId:'warrior'});
 w.Math.random=()=>0.5;
 ev('state.currentHp=999;startCombat("alpha_wolf","forest");stopCombatTick();');
 const boss=ev('combat.enemies[0]');
 assert(boss.maxHp===560&&boss.pAtk===22&&boss.pDef===26&&ev('combat.xpReward')===1305&&ev('combat.rewardCredits')===250,'Альфа-волк: 560 HP, 22 атака, 26 защита, 1305 XP, 250 кр.');
 assert(ev('combat.isBoss')===true&&ev('combat.bossMechanic.def.id')==='alpha_howl','бой с боссом запускает механику Яростного воя');
 assert(ev('!document.getElementById("boss-mechanic").style.display||document.getElementById("boss-mechanic").style.display==="none"')||ev('document.getElementById("boss-mechanic").style.display')==='none','до начала волны круги скрыты');
 ev('combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.allies[0].maxHp=5000;combat.allies[0].hp=5000;combat.currentTime=0;');
 for(let i=0;i<17;i++)ev('combatTick()');
 assert(ev('combat.bossMechanic.wave')===null,'до 3.5 с волна ещё не начинается');
 ev('combatTick()');
 const wave=ev('combat.bossMechanic.wave');
 assert(wave&&wave.circles.length>=2&&wave.circles.length<=3,'появляется 2–3 круга');
 assert(wave.circles.every(c=>c.durationMs>=3000&&c.durationMs<=4000&&c.expiresAt===wave.startedAt+c.durationMs),'у каждого круга таймер 3–4 с');
 const panel=w.document.getElementById('boss-mechanic');
 assert(panel.style.display==='flex'&&panel.querySelectorAll('.boss-circle').length===wave.circles.length,'круги отрисованы в интерфейсе боя');
 assert(panel.querySelector('.bm-title').textContent.includes('Яростный вой'),'название механики в панели кругов');
 const pHp0=ev('combat.allies[0].hp');
 const eHp0=ev('combat.enemies[0].hp');
 panel.querySelector('[data-boss-circle="0"]').click();
 assert(ev('combat.enemies[0].hp')===eHp0-56&&ev('combat.bossMechanic.wave.circles[0].resolved')==='hit','клик по кругу вовремя: блок вой и +10% урона боссу (56)');
 assert(ev('combat.allies[0].hp')===pHp0,'успешный круг не наносит урона игроку');
 assert(ev('combat.logs.join(" ")').includes('отражает вой'),'успешное отражение пишется в лог');
 for(let i=0;i<18&&ev('combat.bossMechanic.wave');i++)ev('combatTick()');
 assert(ev('combat.bossMechanic.wave')===null,'просроченные круги закрывают волну');
 const missDmg=ev('(()=>{const d=getEffectiveDefense(combat.allies[0],"phys");return Math.round(22*2.4*(1-d/(d+500)))})()');
 const missed=wave.circles.filter(c=>c.resolved==='miss').length;
 assert(missed>=1&&ev('combat.allies[0].hp')===pHp0-missDmg*missed,'пропущенные круги наносят урон ×2.4 атаки босса за круг ('+missed+' × '+missDmg+' = '+missDmg*missed+')');
 assert(ev('combat.logs.join(" ")').includes('промах'),'промах по кругу пишется в лог');
 assert(ev('combat.bossMechanic.nextAt')===ev('combat.currentTime')+9000,'следующая волна воя — через 9 с');
 assert(panel.style.display==='none','после волны панель кругов скрывается');
 /* Победа над боссом: КД 10 с, повторный вход заблокирован */
 ev('combat.allies[0].hp=5000;state.currentHp=5000;combat.enemies[0].hp=0;endCombatVictory();');
 assert(ev('state.bossCooldown.alpha_wolf')>Date.now()+8000&&ev('state.bossCooldown.alpha_wolf')<=Date.now()+10000,'босс уходит на КД 10 секунд');
 w.closeModal();
 ev('combat=null;farmSession=null;state.currentHp=5000;startCombat("alpha_wolf","forest");');
 assert(ev('combat')===null,'во время КД бой с боссом не начинается');
 assert(errs.length===0,'нет ошибок в механике босса: '+errs.join(' | '));
 close();
}

/* 5. Сюжетная цепочка 1–10: квесты, награды, доступ к профессии */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'P2_story',classId:'warrior'});
 w.Math.random=()=>0.9;
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;');
 const kill=id=>{
  cleanup();
  ev(`state.currentHp=999;startCombat('${id}','forest');stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();`);
 };
 w.switchTab('tavern');
 const cards=[...w.document.querySelectorAll('#tavern-quests .quest-card')];
 assert(cards.length===7,'в таверне 5 сюжетных + 2 побочных квеста');
 assert(cards[0].textContent.includes('Первая охота')&&!cards[0].classList.contains('locked'),'первый сюжетный квест доступен');
 assert(cards[1].classList.contains('locked')&&cards[2].classList.contains('locked')&&cards[3].classList.contains('locked')&&cards[4].classList.contains('locked'),'остальные сюжетные квесты закрыты цепочкой');
 w.acceptQuest('story2');
 assert(ev('state.quests.story2.status')==='none','нельзя принять квест 2 до завершения квеста 1');
 w.acceptQuest('story1');
 assert(ev('state.quests.story1.status')==='active','квест 1 принят');
 cleanup();
 ev('state.currentHp=999;startCombat("rat","forest");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.story1.ready')===true,'любой зверь леса засчитывает цель «Первой охоты»');
 const c0=ev('state.credits'),sp0=ev('state.skillPoints');
 w.closeModal();
 w.completeQuest('story1');w.closeModal();
 assert(ev('state.quests.story1.status')==='completed'&&ev('state.credits')===c0+40&&ev('state.skillPoints')===sp0+1,'квест 1 сдан: +40 кр., +1 очко умений');
 {const fresh=[...w.document.querySelectorAll('#tavern-quests .quest-card')];assert(fresh.length===7&&fresh[1].textContent.includes('Серый Волк')&&!fresh[1].classList.contains('locked')&&ev('state.quests.story2.status')==='none','после квеста 1 открывается ветка 2');}
 w.acceptQuest('story2');
 assert(ev('state.quests.story2.status')==='active','квест 2 принят после квеста 1');
 kill('wolf');
 assert(ev('state.quests.story2.ready')===true,'Серый Волк закрывает квест 2');
 w.closeModal();
 const c1=ev('state.credits'),fp1=ev('state.freePoints');
 w.completeQuest('story2');w.closeModal();
 assert(ev('state.quests.story2.status')==='completed'&&ev('state.credits')===c1+60&&ev('state.freePoints')===fp1+1,'квест 2 сдан: +60 кр., +1 стат');
 w.acceptQuest('story3');
 kill('bear');
 assert(ev('state.quests.story3.ready')===true,'Бурый Медведь закрывает квест 3');
 w.closeModal();
 const c2=ev('state.credits'),sp2=ev('state.skillPoints');
 w.completeQuest('story3');w.closeModal();
 assert(ev('state.quests.story3.status')==='completed'&&ev('state.credits')===c2+90&&ev('state.skillPoints')===sp2+1,'квест 3 сдан: +90 кр., +1 очко умений');
 w.acceptQuest('story4');
 kill('alpha_wolf');
 assert(ev('state.quests.story4.ready')===true,'Альфа-волк закрывает квест 4');
 w.closeModal();
 const c3=ev('state.credits'),fp3=ev('state.freePoints');
 w.completeQuest('story4');w.closeModal();
 assert(ev('state.quests.story4.status')==='completed'&&ev('state.credits')===c3+300&&ev('state.freePoints')===fp3+5,'квест 4 сдан: +300 кр., +5 стат');
 w.acceptQuest('story5');
 assert(ev('state.quests.story5.status')==='active'&&w.checkQuestReady('story5')===false,'письмо мастера требует 10 уровень');
 ev('state.level=10;saveState();renderAll();');
 assert(w.checkQuestReady('story5')===true,'на 10 уровне письмо готово к сдаче');
 const c4=ev('state.credits'),sp4=ev('state.skillPoints');
 w.completeQuest('story5');w.closeModal();
 assert(ev('state.quests.story5.status')==='completed'&&ev('state.credits')===c4+100&&ev('state.skillPoints')===sp4+2,'квест 5 сдан: +100 кр., +2 очка умений');
 w.openCharacter();w.switchCharTab('stats');
 const box=w.document.getElementById('profession-box');
 assert(box.querySelectorAll('.profession-choice').length===3,'после сюжета 1–10 на 10 ур. доступен выбор 1-й профессии');
 w.closeCharacter();
 /* Сброс профессии при несоответствии уровню/классу */
 ev('state.profession="knight";state.level=5;validateState();');
 assert(ev('state.profession')===null,'validateState сбрасывает профессию ниже 10 уровня');
 ev('state.classId="mystic";state.level=10;state.profession="knight";validateState();');
 assert(ev('state.profession')===null,'validateState сбрасывает чужую профессию');
 assert(errs.length===0,'нет ошибок в сюжетной цепочке: '+errs.join(' | '));
 close();
}
/* 6. Грейды предметов: уровни доступа NG→S и отображение в иконках/названиях */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 assert(ev('ITEM_GRADES.join(",")')==='NG,D,C,B,A,S','грейды предметов: NG, D, C, B, A, S');
 assert(ev('GRADE_LEVELS.NG')===0&&ev('GRADE_LEVELS.D')===10&&ev('GRADE_LEVELS.C')===25&&ev('GRADE_LEVELS.B')===40&&ev('GRADE_LEVELS.A')===50&&ev('GRADE_LEVELS.S')===60,'уровни доступа грейдов: NG без ограничений, D 10, C 25, B 40, A 50, S 60');
 assert(ev('normalizeGrade("d")')==='D'&&ev('normalizeGrade(" s ")')==='S'&&ev('normalizeGrade("x")')===null&&ev('getItemGrade({grade:"c"})')==='C'&&ev('getItemGrade({})')===null,'грейд нормализуется, отсутствие грейда допустимо');
 assert(ev('!isItemGradeLocked({grade:"NG"},1)&&isItemGradeLocked({grade:"D"},9)&&!isItemGradeLocked({grade:"D"},10)&&isItemGradeLocked({grade:"C"},24)&&!isItemGradeLocked({grade:"C"},25)&&isItemGradeLocked({grade:"B"},39)&&!isItemGradeLocked({grade:"B"},40)&&isItemGradeLocked({grade:"A"},49)&&!isItemGradeLocked({grade:"A"},50)&&isItemGradeLocked({grade:"S"},59)&&!isItemGradeLocked({grade:"S"},60)'),'проверка уровня по грейду на всех порогах');
 assert(ev('STARTER_ITEMS.length')===11&&ev('STARTER_ITEMS.every(it=>it.grade==="NG")')&&ev('normalizeItem({id:"g1",grade:"d",slot:"helmet",pDef:1}).grade')==='D','стартовые вещи — NG, normalizeItem нормализует грейд');
 assert(ev("iconWithGradeHtml('🗡','NG','ci-icon')")==='<span class="icon-grade-wrap"><span class="ci-icon">🗡</span><span class="grade-badge grade-ng">NG</span></span>'&&ev("iconWithGradeHtml('🧪',null,'ci-icon')")==='<span class="ci-icon">🧪</span>','бейдж грейда выводится в левом верхнем углу иконки; без грейда разметка прежняя');
 newChar(w,{login:'P2_grade',classId:'warrior'});
 ev("state.inventory.push(normalizeItem({id:'d_helm',name:'Шлем',nameEn:'Helmet',icon:'⛑',slot:'helmet',grade:'D',pDef:20}));saveState();renderAll();");
 assert(ev('isItemGradeLocked(state.inventory[0],state.level)')===true,'D-предмет заблокирован на 1 уровне');
 w.openCharacter();w.switchCharTab('inventory');
 const dCell=w.document.querySelector('#inv-grid .inv-cell');
 assert(dCell&&dCell.querySelector('.grade-badge')&&dCell.querySelector('.grade-badge').textContent==='D','на иконке предмета в инвентаре — бейдж грейда D');
 dCell.click();
 assert(w.document.getElementById('inv-detail').textContent.includes('[D] Шлем'),'в названии предмета перед именем стоит [D]');
 ev("equipFromInventory('d_helm')");
 assert(ev("state.equipped.helmet.id")==='st_hood'&&ev("state.inventory.some(i=>i.id==='d_helm')"),'D-шлем нельзя надеть ниже 10 уровня');
 ev('state.level=10;saveState();renderAll();');
 ev("equipFromInventory('d_helm')");
 assert(ev("state.equipped.helmet.id")==='d_helm'&&ev("state.equipped.helmet.grade")==='D'&&!ev("state.inventory.some(i=>i.id==='d_helm')"),'на 10 уровне D-шлем надевается');
 const badges=[...w.document.querySelectorAll('#doll-area .equip-slot .grade-badge')];
 assert(badges.length===11&&badges.filter(b=>b.textContent==='NG').length===10&&badges.some(b=>b.textContent==='D'),'бейджи грейдов показаны на всех 11 надетых предметах в кукле');
 w.eval("equipSlotClick('helmet')");
 assert(w.document.getElementById('modal-body').textContent.includes('[D] Шлем')&&w.document.querySelector('#modal-body .skill-modal-head .grade-badge').textContent==='D','в модалке надетого предмета — [D] в названии и бейдж на иконке');
 w.closeModal();
 assert(ev("describeItemLines(state.equipped.helmet,'ru').some(l=>l.includes('Грейд: D')&&l.includes('требуется уровень 10'))")&&ev("describeItemLines(state.equipped.helmet,'en').some(l=>l.includes('Grade: D')&&l.includes('requires level 10'))")&&ev("describeItemLines(state.equipped.weapon1,'ru').some(l=>l.includes('Грейд: NG')&&l.includes('без ограничения по уровню'))"),'описание предмета показывает грейд и требование RU/EN');
 ev('state.level=9;validateState();');
 assert(ev("state.equipped.helmet===null&&state.inventory.some(i=>i.id==='d_helm')&&state.inventory.some(i=>i.id==='st_hood')"),'validateState снимает слишком высокий грейд в инвентарь');
 ev("setLang('en');renderAll();");
 assert(ev("itemDisplayName(state.equipped.weapon1)")==='[NG] Short Sword'&&ev("itemDisplayName(state.equipped.armor)")==='[NG] Shirt'&&ev("offerDisplayName({name:'Кольцо',item:{grade:'C',name:'Кольцо'}})")==='[C] Ring','в EN название предмета тоже с префиксом [Грейд]');
 w.openCharacter();w.switchCharTab('inventory');
 assert(!/[А-Яа-яЁё]/.test(w.document.getElementById('doll-area').textContent),'кукла в EN с бейджами грейдов без кириллицы');
 assert(errs.length===0,'нет ошибок в проверке грейдов: '+errs.join(' | '));
 close();
}
process.exit(process.exitCode||0);
