const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const rawHtml=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const FILES=['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js'];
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
 assert(ev('QUESTS.story1.goal.type')==='kill_any'&&ev('QUESTS.story2.goal.enemyId')==='wolf'&&ev('QUESTS.story3.goal.enemyId')==='bear'&&ev('QUESTS.story4')===undefined&&ev('QUESTS.story5.goal.type')==='level'&&ev('QUESTS.story5.goal.level')===10,'сюжет 1–3: любая охота → волк → медведь; story4 удалён; story5 — 10 ур.');
 assert(ev('QUESTS.story6.goal.type')==='all'&&ev('QUESTS.story6.goal.goals.length')===2&&ev('QUESTS.story6.goal.goals[0].type')==='kill'&&ev('QUESTS.story6.goal.goals[0].enemyId')==='alpha_wolf'&&ev('QUESTS.story6.goal.goals[1].type')==='level'&&ev('QUESTS.story6.goal.goals[1].level')===10,'story6 требует одновременно убить alpha_wolf и достичь 10 уровня');
 assert(ev('QUESTS.story6.after')==='story3'&&ev('QUESTS.story6.minLevel')===9&&ev('QUESTS.story6.unlockProfession')===true,'story6 «Испытание вожака стаи» доступен с 9 ур. после story3 и открывает профессию');
 assert(ev('QUESTS.story2.after')==='story1'&&ev('QUESTS.story3.after')==='story2'&&ev('QUESTS.story5.after')==='story3','сюжетные квесты выстроены в цепочку');
 assert(ev('QUESTS.gnoll1.minLevel')===10,'первый квест лагеря гнолов доступен с 10 ур.');
 assert(ev('!!QUESTS.scroll&&QUESTS.materials===undefined&&Object.keys(QUESTS).length===68'),'побочный квест свитка сохранён, квест материалов удалён; 5 сюжетных + 1 побочный + 62 зонных квеста (всего 68)');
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
 assert(cards.length===2&&cards[0].getAttribute('data-quest-id')==='story1'&&cards[1].getAttribute('data-quest-id')==='scroll','в таверне только сюжетный story1 и побочный scroll; зонные квесты и цепочки скрыты');
 assert(cards[0].textContent.includes('Первый шаг охотника')&&!cards[0].classList.contains('locked'),'первый сюжетный квест доступен');
 assert(!w.document.querySelector('#tavern-quests [data-quest-id="story2"],#tavern-quests [data-quest-id="gnoll1"]'),'следующий сюжетный и зонный квесты не показываются в таверне');
 w.acceptQuest('story2');
 assert(ev('state.quests.story2.status')==='none','нельзя принять квест 2 до завершения квеста 1');
 w.acceptQuest('story1');
 assert(ev('state.quests.story1.status')==='active','квест 1 принят');
 cleanup();
 ev('state.currentHp=999;startCombat("rat","forest");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.story1.ready')===true,'любой зверь леса засчитывает цель «Первой охоты»');
 const c0=ev('state.credits');
 w.closeModal();
 w.completeQuest('story1');w.closeModal();
 assert(ev('state.quests.story1.status')==='completed'&&ev('state.credits')===c0+100&&ev("!('skillPoints' in state)"),'квест 1 сдан: +100 золота (40+60), без очков умений');
 {const fresh=[...w.document.querySelectorAll('#tavern-quests .quest-card')];const s2=w.document.querySelector('#tavern-quests [data-quest-id="story2"]');assert(fresh.length===2&&s2&&s2.textContent.includes('Серый Волк')&&!s2.classList.contains('locked')&&!w.document.querySelector('#tavern-quests [data-quest-id="story1"]')&&ev('state.quests.story2.status')==='none','выполненный story1 скрыт из таверны, после него открывается story2');}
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
 const c2=ev('state.credits');
 w.completeQuest('story3');w.closeModal();
 assert(ev('state.quests.story3.status')==='completed'&&ev('state.credits')===c2+150,'квест 3 сдан: +150 золота (90+60)');
 assert(ev('QUESTS.story4')===undefined&&w.document.querySelector('#tavern-quests [data-quest-id="story5"]')!==null,'story4 удалён: после story3 сразу открывается story5');
 w.acceptQuest('story5');
 assert(ev('state.quests.story5.status')==='active'&&w.checkQuestReady('story5')===false,'письмо мастера требует 10 уровень');
 ev('state.level=10;saveState();renderAll();');
 assert(w.checkQuestReady('story5')===true,'на 10 уровне письмо готово к сдаче');
 const c4=ev('state.credits');
 w.completeQuest('story5');w.closeModal();
 assert(ev('state.quests.story5.status')==='completed'&&ev('state.credits')===c4+220,'квест 5 сдан: +220 золота (100+120)');
 assert(ev('isQuestUnlocked("story6")')===true&&ev('isProfessionUnlocked()')===false,'после story5 открыт story6, но профессия ещё закрыта');
 /* story6 доступен с 9 ур., но закрывается только убийством alpha_wolf И 10 ур. */
 ev('state.level=9;state.xp=0;saveState();renderAll();');
 assert(ev('isQuestUnlocked("story6")')===true,'story6 доступен с 9 уровня после story3');
 w.acceptQuest('story6');
 assert(ev('state.quests.story6.status')==='active'&&ev('isProfessionUnlocked()')===false,'story6 принят на 9 ур., профессия закрыта');
 ev('state.bossCooldown={};');
 kill('alpha_wolf');
 assert(ev('state.quests.story6.goalDone[0]')===true&&ev('state.quests.story6.goalDone[1]')===false&&w.checkQuestReady('story6')===false&&ev('state.level')===9,'убийство alpha_wolf без 10 ур. не закрывает story6');
 assert(ev('isProfessionUnlocked()')===false,'одного убийства alpha_wolf недостаточно для профессии');
 w.closeModal();
 ev('addXp(xpNeeded(9)-state.xp);saveState();renderAll();');
 assert(ev('state.level')===10&&w.checkQuestReady('story6')===true&&ev('state.quests.story6.ready')===true,'на 10 ур. после убийства story6 готов к сдаче');
 const c5=ev('state.credits'),fp5=ev('state.freePoints');
 w.completeQuest('story6');
 assert(ev('state.quests.story6.status')==='completed'&&ev('state.credits')===c5+150&&ev('state.freePoints')===fp5+1&&ev('isProfessionUnlocked()')===true,'story6 сдан: +150 золота, +1 стат, профессия открыта');
 const storyModal=w.document.getElementById('modal-body');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex'&&w.document.getElementById('modal-title').textContent.includes('Выбор 1-й профессии')&&storyModal.querySelectorAll('.profession-choice').length===3,'сдача story6 сразу открывает модалку выбора профессии с ветками');
 assert(storyModal.textContent.includes('Награда')&&storyModal.textContent.includes('150 золота')&&storyModal.textContent.includes('500 XP')&&storyModal.textContent.includes('Рыцарь')&&storyModal.textContent.includes('Тяжёлая броня и щит: снижает урон и ослабляет врагов.'),'модалка story6 показывает награду и описания веток');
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
 assert(doll.querySelectorAll('.equip-slot.locked').length===6,'в кукле 6 закрытых слотов на старте');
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
 assert(w.document.getElementById('inv-detail').textContent.includes('Грубая нить')&&w.document.getElementById('inv-detail').textContent.includes('Базовый материал улучшения'),'детали материала показывают название и описание (RU)');
 w.closeCharacter();
 w.switchTab('mine');
 assert(w.document.getElementById('mine-skill-info').textContent.includes('Навык «Добыча руды»')&&w.document.getElementById('mine-ore-list').textContent.includes('Руды пока нет.'),'шахта: навык сохранён, список руды показывает пустое состояние (RU)');
 w.enterCityLocation('craft');w.openCraftNpc('crafter');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===30&&w.document.getElementById('workshop-detail').textContent.includes('Нажмите на рецепт.')&&w.document.getElementById('workshop-materials').querySelectorAll('.mat-chip').length===5,'мастерская крафтера: 30 рецептов, полоса из 5 материалов (RU)');
 const recipeBtns=[...w.document.getElementById('workshop-recipe-grid').children];
 const recipeTypes=recipeBtns.map(b=>b.getAttribute('data-item-type'));
 const recipeGrades=recipeBtns.map(b=>b.getAttribute('data-grade'));
 assert(recipeTypes.slice(0,25).every(t=>t==='light')&&recipeTypes.slice(25).every(t=>t==='weapon')&&recipeGrades.slice(0,25).join(',')==='NG,NG,NG,NG,NG,D,D,D,D,D,C,C,C,C,C,B,B,B,B,B,A,A,A,A,A'&&recipeGrades.slice(25).join(',')==='NG,D,C,B,A','рецепты крафтера идут по типам (лайт → оружие) и по грейдам NG→A');
 assert(recipeBtns.every(b=>b.querySelector('.ci-icon')&&b.querySelector('.grade-badge')&&b.querySelector('.grade-badge').textContent===b.getAttribute('data-grade')&&b.querySelector('.ci-name').textContent.startsWith('['+b.getAttribute('data-grade')+'] ')),'у всех рецептов крафтера грейд показан на иконке и префиксом [Грейд] в названии');
 recipeBtns[0].click();
 const craftDetail=w.document.getElementById('workshop-detail');
 assert(craftDetail.querySelector('.item-detail-head .grade-badge')&&craftDetail.querySelector('.item-detail-head .grade-badge').textContent==='NG'&&craftDetail.querySelector('.item-detail-title').textContent.startsWith('[NG] ')&&craftDetail.querySelector('.recipe-cost-item .grade-badge'),'детали рецепта и исходного предмета показывают грейд на иконках и в названии');
 const synthRecipes=ev(`sortRecipesByTypeAndGrade([
  {id:'w1',result:{name:'Меч',nameEn:'Sword',icon:'🗡',slot:'weapon1',weaponType:'sword',grade:'A'}},
  {id:'r1',result:{name:'Роба',nameEn:'Robe',icon:'👕',slot:'armor',armorType:'magic',grade:'NG'}},
  {id:'h1',result:{name:'Лат',nameEn:'Plate',icon:'👕',slot:'armor',armorType:'heavy',grade:'D'}},
  {id:'l1',result:{name:'Кожа',nameEn:'Leather',icon:'👕',slot:'armor',armorType:'light',grade:'C'}},
  {id:'l0',result:{name:'Ткань',nameEn:'Cloth',icon:'👕',slot:'armor',armorType:'light',grade:'NG'}}
 ]).map(r=>r.id)`);
 assert(synthRecipes.join(',')==='l0,l1,h1,r1,w1','рецепты сортируются по типам light/heavy/robe/weapon и грейдам');
 ev("CRAFTER_RECIPES.push({id:'test_r',name:'Тест',nameEn:'Test',icon:'⚙',desc:'Тест',descEn:'Test',cost:{future_mat:2},result:{id:'test_res',name:'Кольцо',nameEn:'Ring',icon:'💍',slot:'ring',grade:'NG'}});craftRecipeSelected='test_r';renderWorkshop();");
 const testRecipeBtn=[...w.document.getElementById('workshop-recipe-grid').children].find(b=>b.getAttribute('data-recipe-id')==='test_r');
 assert(!!testRecipeBtn&&testRecipeBtn.querySelector('.grade-badge')&&testRecipeBtn.querySelector('.grade-badge').textContent==='NG','у синтетического рецепта с result-объектом грейд берётся из результата');
 assert(w.document.getElementById('workshop-detail').textContent.includes('future_mat')&&w.document.getElementById('workshop-detail').textContent.includes('0/2'),'рецепт с будущим материалом рендерится без падения');
 ev("CRAFTER_RECIPES.pop();craftRecipeSelected=null;renderWorkshop();");
 w.openCraftNpc('alchemist');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===0&&w.document.getElementById('workshop-detail').textContent.includes('Рецептов пока нет.'),'мастерская алхимика: пустые рецепты (RU)');
 w.openCraftNpc('jeweler');
 const jewelBtns=[...w.document.getElementById('workshop-recipe-grid').children];
 assert(jewelBtns.length===15&&jewelBtns.every(b=>b.querySelector('.grade-badge'))&&jewelBtns.map(b=>b.getAttribute('data-grade')).join(',')==='NG,NG,NG,D,D,D,C,C,C,B,B,B,A,A,A','мастерская ювелира: 15 рецептов с грейдами на иконках по порядку NG→A');
 w.setLang('en');
 w.openCharacter();w.switchInvSubTab('materials');
 w.document.getElementById('inv-grid').querySelector('.inv-cell').click();
 assert(w.document.getElementById('inv-grid').querySelectorAll('.inv-cell').length===5&&w.document.getElementById('inv-detail').textContent.includes('Rough Thread')&&!cyr.test(w.document.getElementById('screen-character').textContent),'вкладка материалов EN без кириллицы');
 w.closeCharacter();
 w.switchTab('mine');
 assert(w.document.getElementById('mine-ore-list').textContent.includes('No ores yet.')&&!cyr.test(w.document.getElementById('screen-mine').textContent),'шахта EN без кириллицы');
 w.enterCityLocation('craft');w.openCraftNpc('crafter');
 assert(w.document.getElementById('workshop-recipe-grid').children.length===30&&w.document.getElementById('workshop-materials').querySelectorAll('.mat-chip').length===5&&!cyr.test(w.document.getElementById('screen-workshop').textContent),'мастерская крафтера EN без кириллицы');
 assert([...w.document.getElementById('workshop-recipe-grid').children].every(b=>b.querySelector('.grade-badge')&&b.querySelector('.ci-name').textContent.includes('['+b.getAttribute('data-grade')+'] ')),'мастерская крафтера EN: грейды на иконках и в названиях без кириллицы');
 w.openCraftNpc('alchemist');
 assert(w.document.getElementById('workshop-detail').textContent.includes('No recipes yet.')&&!cyr.test(w.document.getElementById('screen-workshop').textContent),'мастерская алхимика EN без кириллицы');
 assert(errs.length===0,'нет ошибок в состояниях материалов/мастерской: '+errs.join(' | '));
 close();
}
process.exit(process.exitCode||0);
