const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const {mountGame}=require('./lib/harness');
function mount(){return mountGame();}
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
 assert(JSON.stringify(ev('CLASSES.warrior.passive').map(s=>s.id))==='["wp_weapon","wp_armor"]','Воин: базовые пассивки (оружие/броня), без двойного владения');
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
 assert(Object.values(ev('PROFESSIONS')).every(p=>!('bonuses' in p)&&p.active.length>=1&&p.passive.length===1&&p.role&&p.desc),'у каждой профессии есть роль, описание, активки и пассивка; встроенных bonuses нет');
 assert(ev('PROFESSIONS.rogue.active.length')===2&&ev('PROFESSIONS.rogue.active.map(s=>s.id).join(",")')==='pr_rupture,pr_backstab','Разбойник: 2 активки (кровотечение + удар с крит-бонусом)');
 assert(Object.values(ev('PROFESSIONS')).every(p=>p.passive[0].pAtkFlat||p.passive[0].mAtkFlat||p.passive[0].hp||p.passive[0].critRating),'уникальные бонусы профессий вынесены в изученные пассивки');
 assert(ev('baseXp(1)')===25&&ev('baseXp(2)')===29&&ev('baseXp(4)')===38&&ev('baseXp(6)')===50&&ev('baseXp(10)')===87,'плавная формула baseXp(ур.) = round(25 × 2^((ур.−1)/5))');
 assert(ev('Object.keys(ARCHETYPES)').join(',')==='normal,tank,glass,caster,fast,elite,boss','архетипы сложности заданы');
 assert(ev('ARCHETYPES.tank.hpMult')===1.7&&ev('ARCHETYPES.fast.intervalMult')===0.75&&ev('ARCHETYPES.boss.xpMult')===15,'множители архетипов соответствуют GDD');
 assert(JSON.stringify(ev('FOREST_ENEMIES.map(e=>e.id)'))==='["rat","boar","wolf","bear","alpha_wolf"]','Тёмный лес: 4 моба + босс Альфа-волк');
 assert(ev('FOREST_ENEMIES.map(e=>e.level).join(",")')==='2,4,6,8,10','уровни мобов леса: крыса 2, кабан 4, волк 6, медведь 8, альфа-волк 10');
 assert(ev('isHuntZone("forest")&&!isHuntZone("arena")&&getHuntZone("forest")===HUNT_ZONES.forest&&findHuntEnemy("wolf").id==="wolf"')&&ev('FOREST_ENEMIES===HUNT_ZONES.forest.enemies&&ELITE_TROPHIES===HUNT_ZONES.forest.eliteTrophies'),'реестр зон охоты: HUNT_ZONES и обратная совместимость леса');
 assert(ev('FOREST_ENEMIES.find(e=>e.id==="rat").xp')===25&&ev('FOREST_ENEMIES.find(e=>e.id==="boar").xp')===42&&ev('FOREST_ENEMIES.find(e=>e.id==="wolf").xp')===44&&ev('FOREST_ENEMIES.find(e=>e.id==="bear").xp')===73&&ev('FOREST_ENEMIES.find(e=>e.id==="alpha_wolf").xp')===1305,'XP мобов леса согласован с архетипами');
 const mech=ev('FOREST_ENEMIES.find(e=>e.id==="alpha_wolf").mechanic');
 assert(mech&&mech.id==='alpha_howl'&&mech.circlesMin===2&&mech.circlesMax===3&&mech.timerMsMin===3000&&mech.timerMsMax===4000&&mech.damageMult===2.4&&mech.bonusPct===0.10,'механика Альфа-волка: 2–3 круга, 3–4 с, урон ×2.4, бонус 10%');
 assert(ev('Array.isArray(ELITE_TROPHIES)&&ELITE_TROPHIES.length===0&&getZoneEliteTrophies("forest").length===0&&pickEliteTrophy()===null'),'пул элитных трофеев пуст, pickEliteTrophy безопасно возвращает null');
 assert(ev('ELITE_CHANCE')===0.03&&ev('ELITE_STAT_MULT')===1.5&&ev('ELITE_XP_MULT')===1.5&&ev('ELITE_CREDIT_MULT')===2,'параметры элиток: 3%, статы ×1.5, XP ×1.5, кредиты ×2');
 assert(ev('FARM_PENALTY_MIN_DIFF')===3&&ev('FARM_ZERO_DIFF')===6,'порог штрафа фарма: 3–5 и 6+');
 assert(ev('Object.keys(MATERIALS).length===5&&ORES.length===0&&Object.keys(SHOP_ITEMS).every(k=>SHOP_ITEMS[k].type!=="material")'),'в MATERIALS 5 материалов улучшения, руда и материальные товары лавки отсутствуют');
 assert(ev('FOREST_ENEMIES.every(e=>Array.isArray(e.drops)&&e.drops.length>0&&!e.trophy)&&HUNT_ZONES.forest.eliteTrophies.length===0'),'у мобов леса есть дропы материалов/предметов (без старого trophy), пул элитных трофеев пуст');
 assert(ev('QUESTS.story1.goal.type')==='kill_any'&&ev('QUESTS.story1.goal.zone')==='forest'&&ev('QUESTS.story1.goal.count')===3&&ev('QUESTS.story1.minLevel')===1,'story1 — 3 любых противника в Тёмном лесу с 1 ур.');
 assert(ev('QUESTS.story1.reward.credits')===100&&ev('QUESTS.story1.reward.xp')===60&&ev('QUESTS.story1.reward.items.length')===1&&ev("QUESTS.story1.reward.items[0].id")==='heal_potion'&&ev('QUESTS.story1.reward.items[0].count')===2,'story1 награда: 100 золота, 60 XP, 2× Настойка лекаря');
 assert(ev('QUESTS.story2.goal.type')==='all'&&ev('QUESTS.story2.goal.goals.length')===2&&ev('QUESTS.story2.goal.goals[0].type')==='spent_stats'&&ev('QUESTS.story2.goal.goals[0].level')===3&&ev('QUESTS.story2.goal.goals[1].type')==='kill'&&ev('QUESTS.story2.goal.goals[1].enemyId')==='boar'&&ev('QUESTS.story2.goal.goals[1].count')===3,'story2: 3 ур. + распределить очки И 3 Диких Кабана');
 assert(ev('QUESTS.story2.after')==='story1'&&ev('QUESTS.story2.minLevel')===2&&ev('QUESTS.story2.reward.credits')===150&&ev('QUESTS.story2.reward.xp')===120&&ev('QUESTS.story2.reward.statPoints')===1&&ev('QUESTS.story2.reward.materials.mat_ng')===3,'story2: 2 ур. после story1; награда 150 золота, 120 XP, +1 стат, 3× Грубая нить');
 assert(ev('QUESTS.story3.goal.type')==='all'&&ev('QUESTS.story3.goal.goals[0].type')==='kill'&&ev('QUESTS.story3.goal.goals[0].enemyId')==='wolf'&&ev('QUESTS.story3.goal.goals[0].count')===4&&ev('QUESTS.story3.goal.goals[1].type')==='arena_wins'&&ev('QUESTS.story3.goal.goals[1].count')===1,'story3: 4 Серых Волка И 1 победа на Арене');
 assert(ev('QUESTS.story3.after')==='story2'&&ev('QUESTS.story3.minLevel')===4&&ev('QUESTS.story3.reward.credits')===220&&ev('QUESTS.story3.reward.xp')===250&&ev("QUESTS.story3.reward.scrolls.map(s=>s.id+':'+s.min+'-'+s.max).join(',')")==='scroll_ng_armor:1-1,scroll_ng_weapon:1-1','story3: 4 ур. после story2; награда 220 золота, 250 XP, NG-свитки брони и оружия');
 assert(ev('QUESTS.story4_enchant.goal.type')==='all'&&ev('QUESTS.story4_enchant.goal.goals[0].type')==='enchant'&&ev('QUESTS.story4_enchant.goal.goals[0].level')===1&&ev('QUESTS.story4_enchant.goal.goals[1].type')==='kill'&&ev('QUESTS.story4_enchant.goal.goals[1].enemyId')==='bear'&&ev('QUESTS.story4_enchant.goal.goals[1].count')===3,'story4_enchant: заточка до +1 И 3 Бурых Медведя');
 assert(ev('QUESTS.story4_enchant.after')==='story3'&&ev('QUESTS.story4_enchant.minLevel')===6&&ev('QUESTS.story4_enchant.reward.credits')===300&&ev('QUESTS.story4_enchant.reward.xp')===450&&ev('QUESTS.story4_enchant.reward.statPoints')===1&&ev("QUESTS.story4_enchant.reward.scrolls[0].id")==='scroll_ng_weapon'&&ev('QUESTS.story4_enchant.reward.scrolls[0].min')===2&&ev('QUESTS.story4_enchant.reward.scrolls[0].max')===2,'story4_enchant: 6 ур. после story3; награда 300 золота, 450 XP, +1 стат, 2× свиток оружия NG');
 assert(ev('QUESTS.story5.goal.type')==='all'&&ev('QUESTS.story5.goal.goals[0].type')==='level'&&ev('QUESTS.story5.goal.goals[0].level')===9&&ev('QUESTS.story5.goal.goals[1].type')==='skill_level'&&ev('QUESTS.story5.goal.goals[1].level')===2,'story5: 9 ур. И умение 2 ур.');
 assert(ev('QUESTS.story5.after')==='story4_enchant'&&ev('QUESTS.story5.minLevel')===8&&ev('QUESTS.story5.reward.credits')===400&&ev('QUESTS.story5.reward.xp')===700&&ev('QUESTS.story5.reward.items[0].id')==='heal_potion'&&ev('QUESTS.story5.reward.items[0].count')===3,'story5: 8 ур. после story4_enchant; награда 400 золота, 700 XP, 3× Настойка лекаря');
 assert(ev('QUESTS.story6.goal.type')==='all'&&ev('QUESTS.story6.goal.goals.length')===2&&ev('QUESTS.story6.goal.goals[0].type')==='kill'&&ev('QUESTS.story6.goal.goals[0].enemyId')==='alpha_wolf'&&ev('QUESTS.story6.goal.goals[1].type')==='level'&&ev('QUESTS.story6.goal.goals[1].level')===10,'story6 требует одновременно убить alpha_wolf и достичь 10 уровня');
 assert(ev('QUESTS.story6.after')==='story5'&&ev('QUESTS.story6.minLevel')===9&&ev('QUESTS.story6.unlockProfession')===true&&ev('QUESTS.story6.reward.credits')===500&&ev('QUESTS.story6.reward.xp')===1000&&ev('QUESTS.story6.reward.statPoints')===1,'story6 «Испытание вожака стаи» доступен с 9 ур. после story5, награда 500 золота, 1000 XP, +1 стат, открывает профессию');
 assert(ev('QUESTS.story4')===undefined&&ev('QUESTS.story4_enchant')!==undefined&&ev('Object.keys(QUESTS).length')===68,'сюжетная цепочка 1–10: 6 квестов, story4_enchant заменил story4; всего 68 квестов');
 assert(ev('QUESTS.gnoll1.minLevel')===10,'первый квест лагеря гнолов доступен с 10 ур.');
 assert(ev('QUESTS.scroll===undefined&&QUESTS.materials===undefined&&Object.keys(QUESTS).length===68'),'побочный квест свитка и квест материалов удалены; 6 сюжетных + 62 зонных квеста (всего 68)');
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assert(!html.includes('Молодой Дракон')&&!html.includes('young_dragon')&&!html.includes('Драконья чешуя'),'в разметке нет старого дракона');
 assert(html.includes('id="boss-mechanic"'),'в бою есть контейнер кругов босса');
 const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(css.includes('.boss-mechanic')&&css.includes('.boss-circle')&&css.includes('@keyframes bossPulse')&&css.includes('.combat-unit.elite .cu-avatar'),'стили кругов босса и ауры элитки добавлены');
 assert(errs.length===0,'нет JS-ошибок в данных: '+errs.join(' | '));
 close();
}

/* 2. 1-я профессия на 10 уровне: модалка выбора, умения, пассивки, необратимость, EN */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 const cyr=/[А-Яа-яЁё]/;
 newChar(w,{login:'P2_prof',classId:'warrior'});
 assert(ev('state.profession')===null,'новый персонаж без профессии');
 assert(ev('state.skillQueue[0]')==='w_slash'&&ev('getClassDef().title')==='Воин','стартовая очередь и базовый титул Воина');
 assert(w.chooseProfession('knight')===false&&ev('state.profession')===null,'до 10 уровня профессия недоступна');
 ev('state.level=10;saveState();renderAll();');
 w.openCharacter();w.switchCharTab('stats');
 assert(!w.document.getElementById('profession-box')&&!w.document.getElementById('char-pane-stats').querySelector('.profession-choice'),'блок профессии убран из окна характеристик');
 assert(w.chooseProfession('knight')===false&&ev('state.profession')===null,'без квеста «Испытание вожака стаи» профессия недоступна');
 w.closeCharacter();
 w.switchTab('city');w.switchTab('tavern');
 const profBtn=w.document.getElementById('btn-profession-choice');
 assert(profBtn&&profBtn.style.display==='none','кнопка выбора профессии скрыта до квеста story6');
 ev("state.quests.story6.status='completed';saveState();renderAll();");
 w.switchTab('city');w.switchTab('tavern');
 assert(profBtn.style.display==='inline-block','после story6 на 10 ур. кнопка выбора профессии доступна в таверне');
 profBtn.click();
 const modalBody=w.document.getElementById('modal-body');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex'&&modalBody.querySelectorAll('.profession-choice').length===3,'кнопка открывает модалку с 3 ветками Воина');
 assert(modalBody.textContent.includes('Рыцарь')&&modalBody.textContent.includes('Разбойник')&&modalBody.textContent.includes('Браулер')&&modalBody.textContent.includes('Защитник')&&modalBody.textContent.includes('Тяжёлая броня и щит: снижает урон и ослабляет врагов.'),'названия, роли и описания веток видны в модалке');
 assert(!modalBody.textContent.includes('Клирик'),'ветки Мистика не показаны Воину');
 assert(w.chooseProfession('mage')===false&&ev('state.profession')===null,'чужая ветка (Маг) недоступна Воину');
 w.closeModal();
 w.setLang('en');
 w.switchTab('city');w.switchTab('tavern');
 w.document.getElementById('btn-profession-choice').click();
 const modalEn=w.document.getElementById('modal-body');
 assert(!cyr.test(modalEn.textContent)&&modalEn.textContent.includes('Knight')&&modalEn.textContent.includes('Rogue')&&modalEn.textContent.includes('Brawler')&&modalEn.textContent.includes('Defender')&&modalEn.textContent.includes('Heavy armor and shield'),'модалка выбора профессии на EN переведена без кириллицы');
 w.closeModal();
 w.setLang('ru');
 w.switchTab('city');w.switchTab('tavern');
 w.document.getElementById('btn-profession-choice').click();
 const before=ev('calcDerivedStats(state.baseStats,state.equipped)');
 w.chooseProfessionFromModal('knight');
 assert(ev('state.profession')==='knight'&&w.document.getElementById('modal-backdrop').style.display==='none','Рыцарь выбран из модалки на 10 ур., модалка закрыта');
 const after=ev('calcDerivedStats(state.baseStats,state.equipped)');
 assert(ev('getClassDef().title')==='Рыцарь'&&ev('getClassDef().role')==='Защитник','титул и роль профессии применяются');
 assert(ev('getClassDef().active.some(s=>s.id==="pr_shieldbash")')&&ev('getClassDef().passive.some(s=>s.id==="prp_fortress")'),'ветка добавляет Щитовой удар и Твердыню');
 assert(ev('state.skills.pr_shieldbash')===1&&ev('state.skills.prp_fortress')===1,'умения профессии открыты на 1 ур.');
 assert(after.pAtk>before.pAtk&&after.maxHp>before.maxHp&&after.pDef>before.pDef,'бонусы Рыцаря усиливают Ф. атаку, HP и Ф. защиту');
 assert(w.document.getElementById('hud-class-icon').textContent==='🛡','иконка класса в HUD меняется на профессию');
 assert(profBtn.style.display==='none','после выбора профессии кнопка выбора скрыта');
 const pdefBefore=ev('calcDerivedStats(state.baseStats,state.equipped).pDef');
 ev('state.skills.prp_fortress=0;');
 const pdefWithout=ev('calcDerivedStats(state.baseStats,state.equipped).pDef');
 ev('state.skills.prp_fortress=1;saveState();renderAll();');
 assert(ev('state.passiveSlots===undefined')&&pdefWithout<pdefBefore&&ev('calcDerivedStats(state.baseStats,state.equipped).pDef')===pdefBefore,'пассивка профессии Твердыня работает автоматически, без слотов');
 w.setQueueSlot(1,'pr_shieldbash');
 assert(ev('state.skillQueue[1]')==='pr_shieldbash','умение профессии ставится в очередь');
 assert(w.chooseProfession('rogue')===false&&ev('state.profession')==='knight','выбор профессии необратим');
 /* EN-локализация профессии */
 w.setLang('en');
 w.openCharacter();w.switchCharTab('stats');
 assert(!cyr.test(w.document.getElementById('char-pane-stats').textContent),'вкладка характеристик с Рыцарем на английском без русского');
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
 /* Элитный моб: статы ×1.5, XP ×1.5, кредиты ×2; дроп материалов/предметов дублируется 2–3 раза */
 ev('state.level=1;state.xp=0;state.credits=50;state.currentHp=999;saveState();');
 w.Math.random=()=>0.01;
 start('rat');
 const el=ev('combat.enemies[0]');
 assert(el.isElite&&el.maxHp===90&&el.pAtk===6&&el.pDef===15,'элитная крыса: HP 90, атака 6, защита 15 (×1.5)');
 assert(ev('combat.xpReward')===38&&ev('combat.rewardCredits')===4,'элитка: XP 38 (×1.5), кредиты 4 (×2)');
 assert(ev('formatUnitName(combat.enemies[0])').startsWith('Элитный '),'отображаемое имя «Элитный …»');
 const unitDom=w.document.querySelector('[data-combat-id="rat_0"]');
 assert(unitDom&&unitDom.classList.contains('elite')&&unitDom.querySelector('.cu-elite-star'),'в бою у элитки есть значок/аура');
 assert(ev('Array.isArray(combat.drops)&&combat.drops.length===6'),'элитка дублирует роллы дропа крысы (2 набора × 3 записи = 6)');
 assert(ev('combat.logs.join(" ")').includes('элитный'),'появление элитки пишется в лог');
 ev('combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.materials.mat_ng===2&&state.inventory.filter(i=>i.id==="ng_97").length===2&&state.inventory.filter(i=>i.id==="ng_29").length===2'),'после победы над элитной крысой выпали материал и Top-предметы (по 2 ролла)');
 assert(ev('state.xp')===38&&ev('state.credits')===54,'элитная крыса дала 38 XP и 4 кредита');
 cleanup();
 /* Пустой пул трофеев и безопасная работа с будущими материалами */
 w.Math.random=()=>0.01;
 assert(ev("pickEliteTrophy('rat_alpha_fang')")===null,'при пустом пуле pickEliteTrophy возвращает null даже с preferred');
 ev("MATERIALS.test_mat={name:'Тестовый материал',icon:'🧪',desc:'Для теста.',sellPrice:5};state.materials.test_mat=0;");
 assert(ev("pickEliteTrophy('rat_alpha_fang')")===null,'неизвестный preferred не возвращается, если его нет в MATERIALS');
 /* Штраф лута и гарантированный дроп на тестовом материале */
 w.Math.random=()=>0.6;
 assert(ev("rollDrops([{matId:'test_mat',chance:0.8,min:1,max:1}],0.5).length")===0,'штраф ×0.5 снижает шанс обычного лута');
 assert(ev("rollDrops([{matId:'test_mat',chance:0.8,min:1,max:1}],1).length")===1&&ev('state.materials.test_mat')===1,'без штрафа обычный лут падает');
 assert(ev("rollDrops([{matId:'test_mat',chance:1,min:1,max:1,guaranteed:true}],0.5).length")===1&&ev('state.materials.test_mat')===2,'гарантированный дроп не теряется при штрафе лута');
 assert(ev("rollDrops([{matId:'missing_mat',chance:1,min:1,max:1}],1).length")===0&&ev('state.materials.missing_mat===undefined'),'неизвестный материал в дропе игнорируется и не создаёт ключ');
 assert(ev("dropResultsToText([{matId:'missing_mat',qty:2}])")==='missing_mat ×2','dropResultsToText не падает на неизвестном материале');
 ev("delete MATERIALS.test_mat;delete state.materials.test_mat;state.materials.leather=5;saveState();validateState();");
 assert(ev('JSON.stringify(Object.keys(state.materials).sort())===JSON.stringify(Object.keys(MATERIALS).sort())&&!Object.prototype.hasOwnProperty.call(state.materials,"leather")&&!Object.prototype.hasOwnProperty.call(state.materials,"test_mat")&&state.materials.mat_ng===2'),'validateState очищает неизвестные материалы (leather/test_mat) и сохраняет 5 материалов');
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

/* 5. Сюжетная цепочка 1–10: квесты, живые цели, награды, доступ к профессии */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'P2_story',classId:'warrior'});
 w.Math.random=()=>0.9;
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;');
 const kill=id=>{
  cleanup();
  ev(`state.currentHp=999;startCombat('${id}','forest');stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();`);
 };
 const potions=()=>ev("state.inventory.filter(i=>i&&i.id==='heal_potion').length");
 const stackCount=id=>{const s=ev('state.inventory').find(i=>i&&i.id===id);return s?(s.count||0):0};
 w.closeModal();
 w.switchTab('tavern');
 const cards=[...w.document.querySelectorAll('#tavern-quests .quest-card')];
 assert(cards.length===1&&cards[0].getAttribute('data-quest-id')==='story1','в таверне на старте только сюжетный story1; зонные квесты и цепочки скрыты');
 assert(cards[0].textContent.includes('Первый шаг добровольца')&&!cards[0].classList.contains('locked'),'первый сюжетный квест доступен');
 assert(!w.document.querySelector('#tavern-quests [data-quest-id="story2"],#tavern-quests [data-quest-id="gnoll1"]'),'следующий сюжетный и зонный квесты не показываются в таверне');
 w.acceptQuest('story2');
 assert(ev('state.quests.story2.status')==='none','нельзя принять квест 2 до завершения квеста 1');
 w.acceptQuest('story1');
 assert(ev('state.quests.story1.status')==='active'&&ev('state.quests.story1.killCount')===0,'квест 1 принят');
 kill('rat');
 assert(ev('state.quests.story1.ready')===false&&ev('state.quests.story1.killCount')===1,'одного зверя недостаточно для story1');
 kill('boar');kill('wolf');
 assert(ev('state.quests.story1.ready')===true&&ev('state.quests.story1.killCount')===3,'три любых зверя леса закрывают story1');
 const c0=ev('state.credits'),p0=potions();
 w.closeModal();
 w.completeQuest('story1');w.closeModal();
 assert(ev('state.quests.story1.status')==='completed'&&ev('state.credits')===c0+100&&ev("!('skillPoints' in state)"),'квест 1 сдан: +100 золота, без очков умений');
 assert(potions()===p0+2,'story1 выдаёт 2× Настойка лекаря');
 ev('state.level=1;saveState();renderAll();');
 assert(ev('isQuestUnlocked("story2")')===false&&w.getQuestLockReason('story2').includes('2'),'story2 дополнительно требует 2 уровень');
 ev('state.level=2;state.xp=0;saveState();renderAll();');
 assert(ev('state.level')===2&&ev('isQuestUnlocked("story2")')===true,'после story1 и 2 ур. открывается story2');
 {const fresh=[...w.document.querySelectorAll('#tavern-quests .quest-card')];const s2=w.document.querySelector('#tavern-quests [data-quest-id="story2"]');assert(fresh.length===1&&s2&&s2.textContent.includes('Снаряжение и сталь')&&!s2.classList.contains('locked')&&!w.document.querySelector('#tavern-quests [data-quest-id="story1"]')&&ev('state.quests.story2.status')==='none','выполненный story1 скрыт из таверны, после него открывается story2');}
 w.acceptQuest('story2');
 assert(ev('state.quests.story2.status')==='active'&&ev('state.quests.story2.goalDone.length')===2,'квест 2 принят');
 kill('boar');kill('boar');kill('boar');
 assert(ev('state.quests.story2.goalDone[1]')===true&&ev('state.quests.story2.goalDone[0]')===false&&ev('state.quests.story2.ready')===false,'3 Кабана засчитаны, но без 3 ур. и распределённых очков story2 не готова');
 ev('addXp(xpNeeded(2)-state.xp);saveState();renderAll();');
 assert(ev('state.level')===3&&ev('state.freePoints')>0&&ev('state.quests.story2.goalDone[0]')===false,'на 3 ур. со свободными очками цель spent_stats не закрыта');
 assert(w.getQuestProgressText('story2').includes('3/3')&&w.getQuestProgressText('story2').includes('распределить все очки'),'текст прогресса story2 показывает убийства и очки характеристик');
 ev('tempStats={...state.baseStats};tempFree=state.freePoints;while(tempFree>0)changeTempStat("str",1);saveStats();');
 assert(ev('state.freePoints')===0&&ev('state.quests.story2.ready')===true&&w.checkQuestReady('story2')===true,'распределение всех очков через saveStats сразу закрывает story2 без перезагрузки');
 const c1=ev('state.credits'),fp1=ev('state.freePoints'),p1=potions(),matBefore=ev('state.materials.mat_ng');
 w.completeQuest('story2');w.closeModal();
 assert(ev('state.quests.story2.status')==='completed'&&ev('state.credits')===c1+150&&ev('state.freePoints')===fp1+1,'квест 2 сдан: +150 золота, +1 стат');
 assert(ev('state.materials.mat_ng')===matBefore+3,'story2 выдаёт 3× Грубая нить');
 ev('state.level=4;state.xp=0;saveState();renderAll();');
 assert(ev('isQuestUnlocked("story3")')===true,'story3 открывается на 4 ур. после story2');
 w.acceptQuest('story3');
 kill('wolf');kill('wolf');kill('wolf');kill('wolf');
 assert(ev('state.quests.story3.goalDone[0]')===true&&ev('state.quests.story3.goalDone[1]')===false&&ev('state.quests.story3.ready')===false,'4 Волка засчитаны, но победы на Арене ещё нет');
 assert(w.getQuestProgressText('story3').includes('4/4')&&w.getQuestProgressText('story3').includes('0/1'),'прогресс story3 показывает волков 4/4 и Арену 0/1');
 cleanup();
 ev('state.currentHp=9999;startCombat("scarecrow","arena");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 w.closeModal();
 assert(ev('state.arenaWins')===1&&ev('state.quests.story3.ready')===true&&w.checkQuestReady('story3')===true,'победа на Арене засчитывается и сразу закрывает story3');
 const c2=ev('state.credits'),armorScroll=stackCount('scroll_ng_armor'),weaponScroll=stackCount('scroll_ng_weapon');
 w.completeQuest('story3');w.closeModal();
 assert(ev('state.quests.story3.status')==='completed'&&ev('state.credits')===c2+220,'квест 3 сдан: +220 золота');
 assert(stackCount('scroll_ng_armor')===armorScroll+1&&stackCount('scroll_ng_weapon')===weaponScroll+1,'story3 выдаёт свитки заточки брони и оружия NG');
 ev('state.level=6;state.xp=0;saveState();renderAll();');
 assert(ev('isQuestUnlocked("story4_enchant")')===true,'story4_enchant открыт на 6 ур. после story3');
 w.acceptQuest('story4_enchant');
 kill('bear');kill('bear');kill('bear');
 assert(ev('state.quests.story4_enchant.goalDone[1]')===true&&ev('state.quests.story4_enchant.goalDone[0]')===false&&ev('state.quests.story4_enchant.ready')===false,'3 Медведя засчитаны, но без заточки story4_enchant не готова');
 const weaponScrollBefore=stackCount('scroll_ng_weapon');
 const enchRes=w.enchantItem(ev('state.equipped.weapon1'));
 assert(enchRes.ok&&enchRes.success&&ev('getEnchantLevel(state.equipped.weapon1)')>=1,'предмет заточен до +1 свитком NG');
 assert(ev('state.quests.story4_enchant.ready')===true&&w.checkQuestReady('story4_enchant')===true,'заточка через enchantItem сразу закрывает story4_enchant без перезагрузки');
 assert(stackCount('scroll_ng_weapon')===weaponScrollBefore-1,'свиток заточки потрачен');
 const c4=ev('state.credits'),fp4=ev('state.freePoints');
 w.completeQuest('story4_enchant');w.closeModal();
 assert(ev('state.quests.story4_enchant.status')==='completed'&&ev('state.credits')===c4+300&&ev('state.freePoints')===fp4+1,'story4_enchant сдан: +300 золота, +1 стат');
 assert(stackCount('scroll_ng_weapon')===weaponScrollBefore-1+2,'story4_enchant выдаёт 2× свиток заточки оружия NG');
 ev('state.level=8;state.xp=0;saveState();renderAll();');
 assert(ev('isQuestUnlocked("story5")')===true,'story5 открыт на 8 ур. после story4_enchant');
 w.acceptQuest('story5');
 ev('state.level=9;state.xp=0;saveState();renderAll();');
 assert(ev('state.quests.story5.ready')===false&&w.checkQuestReady('story5')===false,'9 ур. недостаточно без улучшенного умения');
 assert(w.getQuestProgressText('story5').includes('✓ уровень 9')&&w.getQuestProgressText('story5').includes('• улучшить умение'),'прогресс story5 показывает уровень и умение');
 ev('state.credits+=200;saveState();');
 assert(w.unlockOrUpgradeSkill('w_crush')===true&&ev('state.quests.story5.ready')===false,'умение 1 ур. не закрывает story5');
 assert(w.unlockOrUpgradeSkill('w_crush')===true&&ev('state.skills.w_crush')===2&&ev('state.quests.story5.ready')===true,'улучшение умения до 2 ур. сразу закрывает story5');
 const c5s=ev('state.credits'),p5=potions();
 w.completeQuest('story5');w.closeModal();
 assert(ev('state.quests.story5.status')==='completed'&&ev('state.credits')===c5s+400,'квест 5 сдан: +400 золота');
 assert(potions()===p5+3,'story5 выдаёт 3× Настойка лекаря');
 assert(ev('isQuestUnlocked("story6")')===true&&ev('isProfessionUnlocked()')===false,'после story5 открыт story6, но профессия ещё закрыта');
 w.acceptQuest('story6');
 assert(ev('state.quests.story6.status')==='active'&&ev('isProfessionUnlocked()')===false,'story6 принят на 9 ур., профессия закрыта');
 ev('state.bossCooldown={};');
 kill('alpha_wolf');
 assert(ev('state.quests.story6.goalDone[0]')===true&&ev('state.quests.story6.goalDone[1]')===false&&w.checkQuestReady('story6')===false&&ev('state.level')===9,'убийство alpha_wolf без 10 ур. не закрывает story6');
 assert(ev('isProfessionUnlocked()')===false,'одного убийства alpha_wolf недостаточно для профессии');
 w.closeModal();
 ev('addXp(xpNeeded(9)-state.xp);');
 assert(ev('state.level')===10&&ev('state.quests.story6.ready')===true&&w.checkQuestReady('story6')===true,'на 10 ур. addXp сразу обновляет готовность story6');
 const c5=ev('state.credits'),fp5=ev('state.freePoints');
 w.completeQuest('story6');
 assert(ev('state.quests.story6.status')==='completed'&&ev('state.credits')===c5+500&&ev('state.freePoints')===fp5+1&&ev('isProfessionUnlocked()')===true,'story6 сдан: +500 золота, +1 стат, профессия открыта');
 const storyModal=w.document.getElementById('modal-body');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex'&&w.document.getElementById('modal-title').textContent.includes('Выбор 1-й профессии')&&storyModal.querySelectorAll('.profession-choice').length===3,'сдача story6 сразу открывает модалку выбора профессии с ветками');
 assert(storyModal.textContent.includes('Награда')&&storyModal.textContent.includes('500 золота')&&storyModal.textContent.includes('1000 XP')&&storyModal.textContent.includes('Рыцарь')&&storyModal.textContent.includes('Тяжёлая броня и щит: снижает урон и ослабляет врагов.'),'модалка story6 показывает награду и описания веток');
 assert(storyModal.textContent.includes('Щитовой удар')&&storyModal.textContent.includes('Твердыня'),'в модалке видны активка и пассивка ветки');
 w.closeModal();
 assert(ev('state.profession')===null&&ev('isProfessionUnlocked()')===true,'после закрытия модалки профессия ещё не выбрана');
 w.switchTab('city');w.switchTab('tavern');
 const reopenBtn=w.document.getElementById('btn-profession-choice');
 assert(reopenBtn&&reopenBtn.style.display==='inline-block','в таверне остаётся кнопка повторного открытия выбора профессии');
 reopenBtn.click();
 assert(w.document.getElementById('modal-body').querySelectorAll('.profession-choice').length===3,'кнопка в таверне снова открывает модалку профессии');
 w.closeModal();
 /* Сброс профессии при несоответствии уровню/классу/квесту */
 ev('state.profession="knight";state.level=5;validateState();');
 assert(ev('state.profession')===null,'validateState сбрасывает профессию ниже 10 уровня');
 ev('state.classId="mystic";state.level=10;state.profession="knight";validateState();');
 assert(ev('state.profession')===null,'validateState сбрасывает чужую профессию');
 ev('state.classId="warrior";state.level=10;state.profession="knight";state.quests.story6.status="active";validateState();');
 assert(ev('state.profession')===null,'validateState сбрасывает профессию без завершённого story6');
 assert(errs.length===0,'нет ошибок в сюжетной цепочке: '+errs.join(' | '));
 close();
}

/* 5b. Миграция старых сейвов сюжетной цепочки и указа */
{
 const legacyBase=extra=>Object.assign({version:10,created:true,classId:'warrior',level:12,xp:0,baseStats:{str:6,agi:4,end:3,int:3,wis:3,spr:3,luk:4},currentHp:5,inventory:[],equipped:{},skills:{},skillQueue:['w_slash',null,null,null],wins:0,fights:0,credits:100},extra||{});
 const mountLegacy=legacy=>mountGame({beforeParse:w=>w.localStorage.setItem('old_city_rpg_v5',JSON.stringify(legacy))});
 {
  const {w,errs,close}=mountLegacy(legacyBase({profession:'knight',quests:{story6:{status:'completed',ready:false}},mayorLetterSeen:true}));
  const ev=c=>w.eval(c);
  assert(ev('state.quests.story1.status')==='completed'&&ev('state.quests.story4_enchant.status')==='completed'&&ev('state.quests.story6.status')==='completed','старый завершённый story6 переносит всю новую цепочку в completed');
  assert(ev('state.profession')==='knight'&&ev('isProfessionUnlocked()')===true,'миграция сохраняет выбранную профессию после завершённой цепочки');
  assert(ev('state.mayorLetterSeen')===true&&ev('state.royalDecreeSeen')===true,'старый mayorLetterSeen синхронизируется с royalDecreeSeen');
  assert(ev('state.arenaWins')===0&&ev('Object.keys(QUESTS).length')===68&&ev('Object.keys(state.quests).length')===68,'миграция добавляет arenaWins и все 68 квестов');
  assert(errs.length===0,'нет ошибок миграции завершённой цепочки: '+errs.join(' | '));
  close();
 }
 {
  const {w,errs,close}=mountLegacy(legacyBase({quests:{story1:{status:'completed'},story2:{status:'completed'},story3:{status:'completed'},story5:{status:'none'},story6:{status:'none'}}}));
  const ev=c=>w.eval(c);
  assert(ev('state.quests.story1.status')==='completed'&&ev('state.quests.story2.status')==='completed'&&ev('state.quests.story3.status')==='completed','старые story1–3 сохраняются как completed');
  assert(ev('state.quests.story4_enchant.status')==='none'&&ev('state.quests.story5.status')==='none'&&ev('state.quests.story6.status')==='none','новый story4_enchant доступен после story3, story5/6 ещё не выполнены');
  assert(ev('isQuestUnlocked("story4_enchant")')===true,'после миграции story3 открывает story4_enchant');
  assert(ev('state.royalDecreeSeen')===false&&ev('state.mayorLetterSeen')===false,'без письма флаги указа остаются false');
  assert(errs.length===0,'нет ошибок миграции частичной цепочки: '+errs.join(' | '));
  close();
 }
 {
  const {w,errs,close}=mountLegacy(legacyBase({quests:{story1:{status:'completed'},story2:{status:'completed'},story3:{status:'completed'},story5:{status:'completed'},story6:{status:'active',goalDone:[true,false],goalCounts:[1,0]}},royalDecreeSeen:true}));
  const ev=c=>w.eval(c);
  assert(ev('state.quests.story1.status')==='completed'&&ev('state.quests.story5.status')==='completed'&&ev('state.quests.story4_enchant.status')==='completed','старый story5 переносит story1–5 (включая story4_enchant) в completed');
  assert(ev('state.quests.story6.status')==='active'&&ev('state.quests.story6.goalDone[0]')===true,'старый активный story6 сохраняет прогресс');
  assert(ev('state.mayorLetterSeen')===true&&ev('state.royalDecreeSeen')===true,'новый royalDecreeSeen синхронизируется с mayorLetterSeen');
  assert(errs.length===0,'нет ошибок миграции story5/story6: '+errs.join(' | '));
  close();
 }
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
 assert(w.document.getElementById('modal-body').textContent.includes('Шлем')&&w.document.querySelector('#modal-body .item-card-head-grade').textContent==='[D]'&&!w.document.getElementById('inv-detail'),'карточка D-шлема показывает грейд-бейдж без нижней панели');
 w.closeModal();
 ev("equipFromInventory('d_helm')");
 assert(ev("state.equipped.helmet.id")==='st_hood'&&ev("state.inventory.some(i=>i.id==='d_helm')"),'D-шлем нельзя надеть ниже 10 уровня');
 ev('state.level=10;saveState();renderAll();');
 ev("equipFromInventory('d_helm')");
 assert(ev("state.equipped.helmet.id")==='d_helm'&&ev("state.equipped.helmet.grade")==='D'&&!ev("state.inventory.some(i=>i.id==='d_helm')"),'на 10 уровне D-шлем надевается');
 const badges=[...w.document.querySelectorAll('#doll-area .equip-slot .grade-badge')];
 assert(badges.length===11&&badges.filter(b=>b.textContent==='NG').length===10&&badges.some(b=>b.textContent==='D'),'бейджи грейдов показаны на всех 11 надетых предметах в кукле');
 w.eval("equipSlotClick('helmet')");
 assert(w.document.querySelector('#modal-body .item-card-name').textContent==='Шлем'&&w.document.querySelector('#modal-body .item-card-head-grade').textContent==='[D]'&&!w.document.querySelector('#modal-body .item-card-icon-box .grade-badge'),'в модалке надетого предмета — название без [D], единственный бейдж [D] справа, иконка без бейджа');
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
/* 7. Постепенное открытие слотов экипировки: уровни, профессия, кукла, блокировка статов/сетов */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 const cyr=/[А-Яа-яЁё]/;
 assert(ev('getSlotUnlockLevel("shoulders")')===10&&ev('getSlotUnlockLevel("bracelet")')===15&&ev('getSlotUnlockLevel("belt")')===20&&ev('getSlotUnlockLevel("mask")')===25&&ev('getSlotUnlockLevel("cloak")')===30&&ev('getSlotUnlockLevel("crown")')===40,'уровни открытия слотов: наплечники 10, браслет 15, пояс 20, маска 25, плащ 30, венец 40');
 assert(ev('ALL_SLOTS.filter(s=>isSlotUnlocked(s,1,null)).length')===12&&ev('["weapon1","weapon2","helmet","armor","pants","boots","gloves","amulet","ring1","ring2","earring1","earring2"].every(s=>isSlotUnlocked(s,1,null))'),'на 1 уровне открыты 12 стартовых слотов, включая щит/левую руку');
 assert(ev('!isSlotUnlocked("shoulders",9,"knight")&&!isSlotUnlocked("shoulders",10,null)&&isSlotUnlocked("shoulders",10,"knight")'),'наплечники: 10 уровень + выбранная профессия');
 assert(ev('!isSlotUnlocked("bracelet",14,null)&&isSlotUnlocked("bracelet",15,null)&&!isSlotUnlocked("belt",19,null)&&isSlotUnlocked("belt",20,null)&&!isSlotUnlocked("mask",24,null)&&isSlotUnlocked("mask",25,null)&&!isSlotUnlocked("cloak",29,null)&&isSlotUnlocked("cloak",30,null)&&!isSlotUnlocked("crown",39,null)&&isSlotUnlocked("crown",40,null)'),'пороги открытия браслета/пояса/маски/плаща/венца');
 newChar(w,{login:'P2_slots',classId:'warrior'});
 w.openCharacter();w.switchCharTab('inventory');
 const doll=w.document.getElementById('doll-area');
 assert(doll.querySelectorAll('.equip-slot.locked').length===8,'в кукле 8 закрытых слотов на старте (5 брони/бижутерии + подвеска, брошка, браслет 2)');
 const lockedBrace=doll.querySelector('.equip-slot.locked[data-doll-slot="bracelet"]');
 assert(lockedBrace&&lockedBrace.textContent.includes('🔒')&&lockedBrace.textContent.includes('15')&&lockedBrace.title.includes('15'),'закрытый слот показывает замок и уровень открытия');
 w.equipSlotClick('bracelet');
 assert(w.document.getElementById('toast-container').textContent.includes('откроется на 15 уровне'),'клик по закрытому слоту объясняет причину (RU)');
 ev("state.inventory.push(normalizeItem({id:'t_brace',name:'Браслет',nameEn:'Bracelet',icon:'📿',slot:'bracelet',grade:'NG',mDef:5,sockets:1}));saveState();renderAll();");
 w.equipFromInventory('t_brace');
 assert(ev("!state.equipped.bracelet&&state.inventory.some(i=>i.id==='t_brace')"),'на 1 ур. браслет нельзя надеть');
 assert(w.document.getElementById('toast-container').textContent.includes('«Браслет»')&&w.document.getElementById('toast-container').textContent.includes('15'),'отказ надеть в закрытый слот содержит название и уровень');
 ev("state.level=15;saveState();renderAll();");
 w.equipFromInventory('t_brace');
 assert(ev("state.equipped.bracelet&&state.equipped.bracelet.id==='t_brace'&&!state.inventory.some(i=>i.id==='t_brace')"),'на 15 ур. браслет надевается');
 /* validateState снимает предметы из закрытых слотов и чистит гнёзда */
 ev("state.level=1;state.profession=null;state.equipped.bracelet=null;state.equipped.mask=normalizeItem({id:'t_mask',name:'Маска',nameEn:'Mask',icon:'🎭',slot:'mask',grade:'NG',mDef:5});state.equipped.bracelet=normalizeItem({id:'t_b2',name:'Браслет',nameEn:'Bracelet',icon:'📿',slot:'bracelet',grade:'NG',mDef:5,sockets:2});state.braceletSockets=['tal1',null];validateState();");
 assert(ev("state.equipped.mask===null&&state.equipped.bracelet===null&&state.inventory.some(i=>i.id==='t_mask')&&state.inventory.some(i=>i.id==='t_b2')&&state.braceletSockets.length===0"),'validateState снимает предметы из закрытых слотов и очищает braceletSockets');
 /* Статы и сеты из закрытых слотов игнорируются */
 const pdef0=ev('calcDerivedStats(state.baseStats,state.equipped).pDef');
 ev("state.equipped.mask=normalizeItem({id:'t_mask3',name:'Маска',nameEn:'Mask',icon:'🎭',slot:'mask',grade:'NG',pDef:999});");
 assert(ev('calcDerivedStats(state.baseStats,state.equipped).pDef')===pdef0,'статы предмета в закрытом слоте не учитываются');
 ev("state.equipped.mask=null;SETS.test={id:'test',name:'Тест',nameEn:'Test',items:['sm1','sm2'],bonuses:{pDefPct:0.5}};state.equipped.mask={id:'sm1',slot:'mask',baseId:'sm1'};state.equipped.helmet={id:'sm2',slot:'helmet',baseId:'sm2'};");
 assert(ev('getActiveSets(state.equipped).length')===0,'сет не активен, если часть предметов в закрытых слотах');
 ev('state.level=25;');
 assert(ev('getActiveSets(state.equipped).length')===1,'на 25 ур. с маской сет активируется');
 ev("state.equipped.mask=null;state.equipped.helmet=null;delete SETS.test;state.level=10;state.profession=null;");
 /* Наплечники требуют профессию */
 ev("validateState();state.inventory.push(normalizeItem({id:'t_sh',name:'Наплечники',nameEn:'Shoulders',icon:'🛡',slot:'shoulders',grade:'NG',pDef:5}));saveState();renderAll();");
 w.equipFromInventory('t_sh');
 assert(ev("!state.equipped.shoulders&&state.inventory.some(i=>i.id==='t_sh')"),'наплечники не надеваются на 10 ур. без профессии');
 assert(w.document.getElementById('toast-container').textContent.includes('после выбора профессии'),'отказ для наплечников упоминает профессию');
 ev("state.quests.story6.status='completed';saveState();renderAll();");
 assert(w.chooseProfession('knight')===true,'профессия выбрана на 10 ур.');
 w.equipFromInventory('t_sh');
 assert(ev("state.equipped.shoulders&&state.equipped.shoulders.id==='t_sh'"),'после выбора профессии наплечники надеваются');
 /* EN-подсказки и отказы без кириллицы */
 w.setLang('en');
 ev('state.level=1;state.profession=null;validateState();renderAll();');
 w.openCharacter();w.switchCharTab('inventory');
 const dollEn=w.document.getElementById('doll-area');
 assert(!cyr.test(dollEn.textContent),'кукла с закрытыми слотами в EN без кириллицы');
 const enBrace=dollEn.querySelector('.equip-slot.locked[data-doll-slot="bracelet"]');
 assert(enBrace&&enBrace.title.includes('Unlocks at level 15')&&!cyr.test(enBrace.title),'подсказка закрытого слота EN');
 w.document.getElementById('toast-container').innerHTML='';
 w.equipSlotClick('bracelet');
 const toastEn=w.document.getElementById('toast-container').textContent;
 assert(toastEn.includes('Slot “Bracelet” unlocks at level 15')&&!cyr.test(toastEn),'отказ по закрытому слоту EN без кириллицы');
 assert(errs.length===0,'нет ошибок в слотах экипировки: '+errs.join(' | '));
 close();
}

/* 8. Материалы, шахта и мастерская: новые таблицы и пустые состояния шахты/алхимика */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 const cyr=/[А-Яа-яЁё]/;
 newChar(w,{login:'P2_empty',classId:'warrior'});
 assert(ev('Object.keys(getDefaultState().materials).length===5&&Object.values(getDefaultState().materials).every(v=>v===0)'),'стартовые материалы: 5 материалов по 0');
 w.openCharacter();w.switchInvSubTab('materials');
 assert(w.document.getElementById('inv-grid').querySelectorAll('.inv-cell').length===5,'во вкладке материалов 5 ячеек материалов');
 w.document.getElementById('inv-grid').querySelector('.inv-cell').click();
 assert(w.document.getElementById('modal-body').textContent.includes('Грубая нить')&&w.document.getElementById('modal-body').textContent.includes('Базовый материал улучшения')&&!w.document.getElementById('inv-detail'),'карточка материала показывает название и описание (RU) без нижней панели');
 w.closeModal();
 w.closeCharacter();
 w.switchTab('mine');
 assert(w.document.getElementById('mine-skill-info').textContent.includes('Навык «Добыча руды»')&&w.document.getElementById('mine-ore-list').textContent.includes('Руды пока нет.'),'шахта: навык сохранён, список руды показывает пустое состояние (RU)');
 w.enterCityLocation('craft');w.openCraftNpc('crafter');
 const wf=id=>w.document.getElementById(id);
 const wChips=sel=>[...w.document.querySelectorAll(sel)];
 assert(ev('getCraftNpcRecipes("crafter").length')===39&&wf('workshop-recipe-grid').children.length===0&&!wf('workshop-detail')&&wf('workshop-materials').querySelectorAll('.mat-chip').length===5,'мастерская крафтера: 39 рецептов, уровень 1 — только категории, полоса из 5 материалов (RU), нижней панели нет');
 assert(wChips('#workshop-categories .filter-chip').map(b=>b.getAttribute('data-filter-category')).join(',')==='weapon,armor','категории крафтера: только непустые Оружие и Броня');
 assert(wChips('#workshop-subtypes .filter-chip').length===0&&wChips('#workshop-grades .filter-chip').length===0,'уровень 1: подтипы и грейды скрыты');
 wf('workshop-categories').querySelector('[data-filter-category="weapon"]').click();
 assert(wChips('#workshop-subtypes .filter-chip').map(b=>b.getAttribute('data-filter-subtype')).join(',')==='dagger,bow','подтипы оружия крафтера строятся динамически: Кинжал и Лук');
 assert(wf('workshop-recipe-grid').children.length===0,'уровень 2 оружия: список ещё пуст');
 wf('workshop-subtypes').querySelector('[data-filter-subtype="dagger"]').click();
 let recipeBtns=[...wf('workshop-recipe-grid').querySelectorAll('.compact-item')];
 assert(recipeBtns.length===5&&recipeBtns.map(b=>b.getAttribute('data-grade')).join(',')==='NG,D,C,B,A'&&recipeBtns.every(b=>b.getAttribute('data-subtype')==='dagger')&&wf('workshop-recipe-grid').querySelectorAll('.drill-group').length===5,'подтип Кинжал показывает 5 рецептов по грейдам NG→A отдельными блоками');
 assert(recipeBtns.every(b=>b.querySelector('.ci-icon')&&b.querySelector('.grade-badge')&&b.querySelector('.grade-badge').textContent===b.getAttribute('data-grade')&&!b.querySelector('.ci-name')&&b.querySelector('.ci-bottom.ci-craft')&&/\d/.test(b.querySelector('.ci-bottom.ci-craft').textContent)),'у всех рецептов крафтера грейд на иконке, названия в сетке нет, внизу стоимость крафта');
 assert(wf('workshop-crumbs').textContent.includes('Оружие → Кинжал')&&!!wf('workshop-crumbs').querySelector('[data-drill-back]'),'хлебные крошки и кнопка Назад в мастерской');
 wf('workshop-crumbs').querySelector('[data-drill-back]').click();
 assert(wChips('#workshop-subtypes .filter-chip').map(b=>b.getAttribute('data-filter-subtype')).join(',')==='dagger,bow'&&wf('workshop-recipe-grid').children.length===0,'Назад возвращает к подтипам оружия');
 wf('workshop-subtypes').querySelector('[data-filter-subtype="bow"]').click();
 recipeBtns=[...wf('workshop-recipe-grid').querySelectorAll('.compact-item')];
 assert(recipeBtns.length===5&&recipeBtns.map(b=>b.getAttribute('data-grade')).join(',')==='NG,D,C,B,A'&&recipeBtns.every(b=>b.getAttribute('data-subtype')==='bow'),'подтип Лук показывает 5 рецептов по грейдам NG→A');
 wf('workshop-crumbs').querySelector('[data-drill-back]').click();
 wf('workshop-crumbs').querySelector('[data-drill-back]').click();
 wf('workshop-categories').querySelector('[data-filter-category="armor"]').click();
 assert(wChips('#workshop-subtypes .filter-chip').map(b=>b.getAttribute('data-filter-armor-type')).join(',')==='light'&&wf('workshop-recipe-grid').children.length===0,'уровень 2 брони крафтера: тип Лёгкая, список пуст до грейда');
 wf('workshop-subtypes').querySelector('[data-filter-armor-type="light"]').click();
 assert(wChips('#workshop-grades .filter-chip').map(b=>b.getAttribute('data-filter-grade')).join(',')==='NG,D,C,B,A,SPECIAL'&&wChips('#workshop-grades .filter-chip.grade-chip').every(b=>/grade-(ng|d|c|b|a|special)/.test(b.className)),'грейды брони крафтера: NG/D/C/B/A/SPECIAL бейджами');
 assert(wf('workshop-recipe-grid').children.length===0,'до выбора грейда список пуст');
 wf('workshop-grades').querySelector('[data-filter-grade="NG"]').click();
 const armorBtns=[...wf('workshop-recipe-grid').querySelectorAll('.compact-item')];
 assert(armorBtns.length===5&&armorBtns.every(b=>b.getAttribute('data-category')==='armor'&&b.getAttribute('data-grade')==='NG')&&wf('workshop-recipe-grid').querySelectorAll('.drill-group').length===1&&wf('workshop-recipe-grid').querySelector('.drill-group-title').textContent.length>0,'грейд NG брони: 5 рецептов одним блоком сета');
 armorBtns[0].click();
 const craftModal=w.document.getElementById('modal-body');
 assert(craftModal.querySelector('.item-card-head-grade').textContent==='[NG]'&&craftModal.querySelector('.recipe-cost-item .grade-badge')&&!craftModal.querySelector('.item-card-recipe-desc')&&!craftModal.textContent.includes('Создание Mid-предмета'),'карточка рецепта показывает грейд и стоимость без текстового описания рецепта');
 w.closeModal();
 wf('workshop-grades').querySelector('[data-filter-grade="D"]').click();
 assert(wf('workshop-recipe-grid').querySelectorAll('.compact-item').length===5&&wChips('#workshop-recipe-grid .compact-item').every(b=>b.getAttribute('data-grade')==='D')&&wChips('#workshop-recipe-grid .compact-item').some(b=>b.getAttribute('aria-label').includes('Шлем')),'фильтр грейда D оставляет 5 D-рецептов брони');
 wf('workshop-grades').querySelector('[data-filter-grade="SPECIAL"]').click();
 assert(wf('workshop-recipe-grid').querySelectorAll('.compact-item').length===4&&wChips('#workshop-recipe-grid .compact-item').every(b=>b.getAttribute('data-grade')==='SPECIAL'&&b.querySelector('.icon-grade-wrap.tier-special')&&!b.querySelector('.grade-badge'))&&wf('workshop-recipe-grid').querySelector('[data-drill-group="special_armor"]'),'особое снаряжение крафтера: 4 рецепта отдельным блоком, фиолетовая рамка без бейджа');
 w.openCraftNpc('crafter');
 const synthRecipes=ev(`sortRecipesByTypeAndGrade([
  {id:'w1',result:{name:'Меч',nameEn:'Sword',icon:'🗡',slot:'weapon1',weaponType:'sword',grade:'A'}},
  {id:'r1',result:{name:'Роба',nameEn:'Robe',icon:'👕',slot:'armor',armorType:'magic',grade:'NG'}},
  {id:'h1',result:{name:'Лат',nameEn:'Plate',icon:'👕',slot:'armor',armorType:'heavy',grade:'D'}},
  {id:'l1',result:{name:'Кожа',nameEn:'Leather',icon:'👕',slot:'armor',armorType:'light',grade:'C'}},
  {id:'l0',result:{name:'Ткань',nameEn:'Cloth',icon:'👕',slot:'armor',armorType:'light',grade:'NG'}}
 ]).map(r=>r.id)`);
 assert(synthRecipes.join(',')==='l0,l1,h1,r1,w1','рецепты сортируются по типам light/heavy/robe/weapon и грейдам');
 ev("CRAFTER_RECIPES.push({id:'test_r',name:'Тест',nameEn:'Test',icon:'⚙',desc:'Тест',descEn:'Test',cost:{future_mat:2},result:{id:'test_res',name:'Кольцо',nameEn:'Ring',icon:'💍',slot:'ring',grade:'NG'}});craftRecipeSelected='test_r';craftFilters={category:'jewelry',subtype:'ring',grade:'NG',armorType:'all'};renderWorkshop();");
 const testRecipeBtn=[...w.document.getElementById('workshop-recipe-grid').querySelectorAll('.compact-item')].find(b=>b.getAttribute('data-recipe-id')==='test_r');
 assert(!!testRecipeBtn&&testRecipeBtn.querySelector('.grade-badge')&&testRecipeBtn.querySelector('.grade-badge').textContent==='NG','у синтетического рецепта с result-объектом грейд берётся из результата');
 testRecipeBtn.click();
 assert(w.document.getElementById('modal-body').textContent.includes('future_mat')&&w.document.getElementById('modal-body').textContent.includes('0/2'),'рецепт с будущим материалом открывается без падения');
 w.closeModal();
 ev("CRAFTER_RECIPES.pop();craftRecipeSelected=null;renderWorkshop();");
 w.openCraftNpc('alchemist');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===0&&wChips('#workshop-categories .filter-chip').length===0&&!w.document.getElementById('workshop-detail'),'мастерская алхимика: пустые рецепты (RU) без нижней панели');
 w.openCraftNpc('jeweler');
 assert(ev('getCraftNpcRecipes("jeweler").length')===38&&wChips('#workshop-categories .filter-chip').map(b=>b.getAttribute('data-filter-category')).join(',')==='jewelry'&&wf('workshop-recipe-grid').children.length===0,'мастерская ювелира: 38 рецептов, категория Аксессуары');
 wf('workshop-categories').querySelector('[data-filter-category="jewelry"]').click();
 assert(wChips('#workshop-subtypes .filter-chip').map(b=>b.getAttribute('data-filter-subtype')).join(',')==='ring,earring,amulet,bracelet,talisman,pendant,brooch,gem,agathion,bracelet2','подтипы ювелира (Кольца/Серьги/Ожерелья + особое снаряжение)');
 assert(wf('workshop-recipe-grid').children.length===0,'уровень 2 ювелира: список пуст до подтипа');
 wf('workshop-subtypes').querySelector('[data-filter-subtype="ring"]').click();
 assert(wChips('#workshop-grades .filter-chip').map(b=>b.getAttribute('data-filter-grade')).join(',')==='NG,D,C,B,A','грейды колец ювелира: NG→A');
 wf('workshop-grades').querySelector('[data-filter-grade="NG"]').click();
 const ringBtns=[...wf('workshop-recipe-grid').querySelectorAll('.compact-item')];
 assert(ringBtns.length===1&&ringBtns[0].getAttribute('data-grade')==='NG'&&ringBtns[0].querySelector('.grade-badge')&&!ringBtns[0].querySelector('.ci-name')&&!!ringBtns[0].querySelector('.ci-bottom.ci-craft')&&wf('workshop-recipe-grid').querySelector('.drill-group-title').textContent.includes('Светлячка'),'кольцо NG ювелира: 1 рецепт в блоке сета Светлячка, ячейка без названия');
 wf('workshop-subtypes').querySelector('[data-filter-subtype="brooch"]').click();
 wf('workshop-grades').querySelector('[data-filter-grade="SPECIAL"]').click();
 assert(wChips('#workshop-recipe-grid .compact-item').length>=1&&wChips('#workshop-recipe-grid .compact-item').every(b=>b.getAttribute('data-subtype')==='brooch'&&b.getAttribute('data-grade')==='SPECIAL'&&b.querySelector('.icon-grade-wrap.tier-special')&&!b.querySelector('.grade-badge')),'особая брошь ювелира отображается после выбора подтипа и грейда, рамка special без бейджа');
 w.setLang('en');
 w.openCharacter();w.switchInvSubTab('materials');
 w.document.getElementById('inv-grid').querySelector('.inv-cell').click();
 assert(w.document.getElementById('inv-grid').querySelectorAll('.inv-cell').length===5&&w.document.getElementById('modal-body').textContent.includes('Rough Thread')&&!cyr.test(w.document.getElementById('modal-body').textContent)&&!cyr.test(w.document.getElementById('screen-character').textContent),'вкладка материалов EN без кириллицы');
 w.closeModal();
 w.closeCharacter();
 w.switchTab('mine');
 assert(w.document.getElementById('mine-ore-list').textContent.includes('No ores yet.')&&!cyr.test(w.document.getElementById('screen-mine').textContent),'шахта EN без кириллицы');
 w.enterCityLocation('craft');w.openCraftNpc('crafter');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===0&&w.document.getElementById('workshop-materials').querySelectorAll('.mat-chip').length===5&&!cyr.test(w.document.getElementById('screen-workshop').textContent),'мастерская крафтера EN без кириллицы (уровень 1)');
 w.document.querySelector('#workshop-categories [data-filter-category="weapon"]').click();
 w.document.querySelector('#workshop-subtypes [data-filter-subtype="dagger"]').click();
 const enCraftBtns=[...w.document.querySelectorAll('#workshop-recipe-grid .compact-item')];
 assert(enCraftBtns.length===5&&enCraftBtns.every(b=>b.querySelector('.grade-badge')&&!b.querySelector('.ci-name')&&b.querySelector('.ci-bottom.ci-craft')&&!cyr.test(b.textContent))&&!cyr.test(w.document.getElementById('screen-workshop').textContent),'мастерская крафтера EN: грейды на иконках, ячейки без названий и без кириллицы');
 w.openCraftNpc('alchemist');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===0&&!w.document.getElementById('workshop-detail')&&!cyr.test(w.document.getElementById('screen-workshop').textContent),'мастерская алхимика EN без кириллицы');
 assert(errs.length===0,'нет ошибок в состояниях материалов/мастерской: '+errs.join(' | '));
 close();
}
process.exit(process.exitCode||0);
