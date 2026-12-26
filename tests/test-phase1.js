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
function newChar(w,login,opts){
 opts=opts||{};
 w.goToLogin();
 w.document.getElementById('login-user').value=login;
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 if(opts.nick!=null)w.setCreationNick(opts.nick);
 if(opts.gender)w.selectCreationGender(opts.gender);
 if(opts.classId)w.selectCreationClass(opts.classId);
 w.confirmCreation();
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.05:eps);

/* 1. Создание персонажа: раса/тизеры, пол, ник, базовый класс */
{
 const {w,errs,close}=mount();
 w.goToLogin();
 w.document.getElementById('login-user').value='Tester';
 w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='creation','новый логин открывает создание');
 const races=[...w.document.querySelectorAll('#creation-race-selector .race-btn')];
 assert(races.length===5,'5 рас в выборе');
 assert(races.filter(b=>b.classList.contains('locked')).length===4,'орки/эльфы/тёмные эльфы/гномы — тизеры');
 assert(races[0].classList.contains('active'),'по умолчанию люди');
 races[1].click();
 assert(w.eval('creationRace')==='human','клик по закрытой расе не меняет выбор');
 w.selectCreationRace('orc');
 assert(w.eval('creationRace')==='human','setCreationRace не пускает закрытую расу');
 const genders=[...w.document.querySelectorAll('#creation-gender-selector .gender-btn')];
 assert(genders.length===2,'выбор пола: мужчина/женщина');
 genders[1].click();
 assert(w.eval('creationGender')==='female','пол переключается на женский');
 w.setCreationNick('Листик');
 const inp=w.document.getElementById('creation-nick');
 assert(inp.value==='Листик','поле ника синхронизировано');
 w.selectCreationClass('warrior');
 assert(w.document.getElementById('btn-create-confirm').disabled===false,'кнопка создания активна при нике и классе');
 const classes=[...w.document.querySelectorAll('#creation-class-selector .class-btn')];
 assert(classes.length===2,'два базовых класса: Воин и Мистик');
 w.confirmCreation();
 assert(w.eval('currentScreen')==='city' && w.eval('state.created')===true,'создание завершено');
 assert(w.eval('state.race')==='human' && w.eval('state.gender')==='female' && w.eval('state.nick')==='Листик' && w.eval('state.classId')==='warrior','раса, пол, ник и класс сохранены');
 assert(w.eval('state.equipped.weapon1')&&w.eval('state.equipped.weapon1.id')==='st_short_sword'&&w.eval('state.equipped.weapon1.pAtk')===8&&w.eval('state.equipped.weapon1.weaponType')==='sword'&&w.eval('state.equipped.weapon1.grade')==='NG','Воин стартует с NG-коротким мечом (pAtk 8)');
 assert(w.eval('state.equipped.armor.id')==='st_shirt'&&w.eval('state.equipped.armor.pDef')===36&&w.eval('state.equipped.pants.id')==='st_pants'&&w.eval('state.equipped.pants.pDef')===22&&w.eval('state.equipped.boots.id')==='st_boots'&&w.eval('state.equipped.boots.pDef')===8&&w.eval('state.equipped.gloves.id')==='st_gloves'&&w.eval('state.equipped.gloves.pDef')===8&&w.eval('state.equipped.helmet.id')==='st_hood'&&w.eval('state.equipped.helmet.pDef')===12,'стартовые лёгкие доспехи Воина: рубаха 36, штаны 22, ботинки 8, перчатки 8, капюшон 12');
 assert(w.eval('state.equipped.armor.armorType')==='light'&&w.eval('state.equipped.pants.armorType')==='light'&&w.eval('state.equipped.boots.armorType')==='light'&&w.eval('state.equipped.gloves.armorType')==='light'&&w.eval('state.equipped.helmet.armorType')==='light','все стартовые доспехи Воина — лёгкие (armorType light)');
 assert(w.eval('state.equipped.ring1.id')==='st_ring_1'&&w.eval('state.equipped.ring1.mDef')===7&&w.eval('state.equipped.ring2.id')==='st_ring_2'&&w.eval('state.equipped.ring2.mDef')===7,'два стартовых кольца по 7 М. защиты');
 assert(w.eval('state.equipped.earring1.id')==='st_earring_1'&&w.eval('state.equipped.earring1.mDef')===11&&w.eval('state.equipped.earring2.id')==='st_earring_2'&&w.eval('state.equipped.earring2.mDef')===11,'две стартовые серьги по 11 М. защиты');
 assert(w.eval('state.equipped.amulet.id')==='st_necklace'&&w.eval('state.equipped.amulet.mDef')===15,'стартовое ожерелье 15 М. защиты');
 assert(w.eval('state.inventory.length')===0,'стартовый набор сразу надет, сумка пуста');
 assert(w.document.getElementById('hud-avatar').textContent==='🧍','в HUD старая моделька персонажа во весь рост (как в инвентаре)');
 assert(errs.length===0,'нет ошибок в создании Воина');
 close();
}

/* 2. Мистик: посох, магические умения, DoT/дебафф, пассивки, статы */
{
 const {w,errs,close}=mount();
 w.goToLogin();
 w.document.getElementById('login-user').value='MysticTester';
 w.submitLogin({preventDefault(){}});
 w.selectCreationClass('mystic');
 assert(w.eval('creationClass')==='mystic','выбран Мистик');
 w.confirmCreation();
 assert(w.eval('state.classId')==='mystic','создан Мистик');
 assert(w.eval('state.equipped.weapon1')===null,'снаряжение удалено: Мистик стартует без экипировки');
 assert(w.eval('state.inventory.length')===0,'стартовые вещи сразу надеты');
 assert(w.eval('state.skillQueue[0]')==='m_bolt','базовое умение Мистика в слоте 1');
 const p=w.eval('buildPlayerCombatant()');
 assert(p.avatar==='🧍' && p.mAtk===p.pAtk && p.weaponIcon==='🔮','боевой профиль Мистика: моделька во весь рост, без оружия, иконка класса');

 /* Все 7 статов влияют на производные */
 const base=w.eval('calcDerivedStats({str:3,agi:3,end:3,int:3,wis:3,spr:3,luk:3},state.equipped)');
 const spread=w.eval('calcDerivedStats({str:13,agi:13,end:13,int:13,wis:13,spr:13,luk:13},state.equipped)');
 assert(spread.pAtk>base.pAtk,'STR повышает Ф. атаку');
 assert(spread.atkSpd>base.atkSpd && spread.critChance>base.critChance,'AGI повышает скорость атаки и крит');
 assert(spread.maxHp>base.maxHp && spread.pDef>base.pDef,'END повышает HP и Ф. защиту');
 assert(spread.mAtk>base.mAtk,'INT повышает М. атаку');
 assert(spread.castSpd>base.castSpd,'WIS повышает скорость каста');
 assert(spread.mDef>base.mDef && spread.buffDuration>base.buffDuration,'SPR повышает М. защиту и длительность баффов');
 assert(spread.dropChanceMult>base.dropChanceMult && spread.critChance>base.critChance,'LUK повышает крит и шанс дропа');

 /* UI умений: 3 слота пассивок, автозелья; выбор пассивки усиливает Мистика */
 {
  const before=w.eval('calcDerivedStats(state.baseStats,state.equipped).mAtk');
  w.eval("state.skills.mp_weapon=1;state.passiveSlots=[null,null,null];saveState();renderAll();");
  w.openCharacter();w.switchCharTab('skills');
  assert(w.document.querySelectorAll('#passive-slots .passive-slot').length===3,'в интерфейсе 3 слота пассивок');
  assert(!!w.document.getElementById('auto-potion-box'),'блок автозелий в умениях');
  w.setPassiveSlot(0,'mp_weapon');
  const after=w.eval('calcDerivedStats(state.baseStats,state.equipped).mAtk');
  assert(after>before,'выбранная пассивка «Базовое владение оружием» усиливает М. атаку ('+before.toFixed(1)+' → '+after.toFixed(1)+')');
  assert(w.eval('state.passiveSlots[0]')==='mp_weapon','пассивка записана в слот 0');
  /* Незалоченную пассивку выбрать нельзя, невыбранная не работает */
  const baseDef=w.eval('calcDerivedStats(state.baseStats,state.equipped)');
  w.eval("state.skills.mp_armor=1;state.passiveSlots[1]=null;saveState();renderAll();");
  const noArmor=w.eval('calcDerivedStats(state.baseStats,state.equipped)');
  assert(near(noArmor.maxHp,baseDef.maxHp,0.001) && near(noArmor.pDef,baseDef.pDef,0.001),'невыбранная пассивка не даёт бонусов');
  w.setPassiveSlot(1,'mp_armor');
  assert(w.eval('calcDerivedStats(state.baseStats,state.equipped).maxHp')>baseDef.maxHp,'выбранная «Базовое владение бронёй» повышает HP и защиту');
  w.setPassiveSlot(2,'mp_weapon');
  assert(w.eval('JSON.stringify(state.passiveSlots)')==='[null,"mp_armor","mp_weapon"]','одна пассивка не занимает два слота');
  w.clearPassiveSlot(2);
  assert(w.eval('JSON.stringify(state.passiveSlots)')==='[null,"mp_armor",null]','слот пассивки очищается');
  w.eval("state.passiveSlots=[null,null,null];saveState();calcDerivedStats(state.baseStats,state.equipped);");
  w.closeCharacter();
 }

 /* Автозелья: настройка порога и расход зелья */
 w.openCharacter();w.switchCharTab('skills');
 w.setAutoPotionEnabled(true);
 for(let i=0;i<30;i++)w.changeAutoPotionThreshold(5);
 assert(w.eval('state.autoPotion.threshold')===95,'порог автозелий ограничен 95%');
 for(let i=0;i<30;i++)w.changeAutoPotionThreshold(-5);
 assert(w.eval('state.autoPotion.threshold')===5,'порог автозелий ограничен 5%');
 for(let i=0;i<9;i++)w.changeAutoPotionThreshold(5);
 assert(w.eval('state.autoPotion.threshold')===50,'порог автозелий шагает по 5% (50%)');
 w.setAutoPotionEnabled(false);
 assert(w.eval('state.autoPotion.enabled')===false,'автозелья выключаются');
 w.closeCharacter();

 /* Бой Мистика: профессия Колдун на 10 ур., яд, дебафф защиты, тик DoT, истечение эффектов */
 w.eval('state.level=10;');
 assert(w.chooseProfession('warlock')===true && w.eval('state.profession')==='warlock','на 10 ур. выбрана профессия Колдун');
 w.startCombat('rat','forest');w.stopCombatTick();
 w.eval('combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.allies[0].hp=combat.allies[0].maxHp;combat.currentTime=0;');
 w.eval('state.skills.pr_curse=1;');
 w.Math.random=()=>0.9;
 const hpBefore=w.eval('combat.enemies[0].hp');
 w.eval("executeSkillAction(combat.allies[0],getActiveSkill('pr_curse'),1);");
 const dot=w.eval('combat.enemies[0].dots[0]');
 assert(dot && dot.kind==='poison' && dot.dmg>0,'Проклятие немощи накладывает яд');
 assert(w.eval('combat.enemies[0].hp')<hpBefore,'Проклятие немощи наносит прямой урон');
 const e=w.eval('combat.enemies[0]');
 assert(e.debuffs && e.debuffs.some(d=>d.stat==='mDef'),'Проклятие немощи вешает дебафф М. защиты');
 assert(w.eval("getEffectiveDefense(combat.enemies[0],'magic')")<e.mDef,'дебафф реально снижает М. защиту цели');
 const hpAfterSkills=w.eval('combat.enemies[0].hp');
 for(let i=0;i<5;i++)w.eval('combatTick()');
 assert(w.eval('combat.currentTime')===1000,'прошло 1000 мс боя');
 const hpAfterTick=w.eval('combat.enemies[0].hp');
 assert(hpAfterTick<hpAfterSkills,'DoT тикает раз в секунду и наносит урон');
 const dotLog=w.eval('combat.logs.join(" ")');
 assert(dotLog.includes('Яд'),'тик яда пишется в лог боя');
 w.eval('combat.currentTime=7000;tickCombatEffects();');
 assert(w.eval('combat.enemies[0].dots.length')===0,'яд истекает через 6 с');
 assert(w.eval('combat.enemies[0].debuffs.length')===0,'дебафф истекает через 6 с');

 /* Ульта Мистика: шкала, кнопка, урон и яд от ульты */
 w.eval('combat.enemies[0].hp=200;combat.enemies[0].maxHp=1000;combat.currentTime=0;');
 w.setPlayerGauge(100);
 assert(w.document.getElementById('btn-ult').disabled===false && w.document.getElementById('btn-ult').classList.contains('ready'),'кнопка ульты активна при полной шкале');
 assert(w.document.getElementById('ult-name').textContent==='Коллапс' && parseFloat(w.document.getElementById('ult-fill').style.width)===100,'кнопка ульты показывает имя и заряд 100%');
 const hpUlt=w.eval('combat.enemies[0].hp');
 w.document.getElementById('btn-ult').click();
 assert(w.eval('combat.enemies[0].hp')<hpUlt,'ульта Мистика наносит урон');
 assert(w.eval('state.gauge')===0 && w.eval('combat.allies[0].gauge')===0,'ульта тратит всю шкалу');
 assert(w.eval('combat.enemies[0].dots.some(d=>d.kind==="poison")'),'Коллапс отравляет цель');
 assert(w.eval('combat.logs[combat.logs.length-1]').includes('Коллапс'),'применение ульты пишется в лог');
 assert(w.document.getElementById('btn-ult').disabled===true,'после траты шкалы кнопка ульты недоступна');
 assert(errs.length===0,'нет ошибок в ветке Мистика: '+errs.join(' | '));
 close();
}

/* 3. Воин: усиленная Казнь, защитная кнопка, автозелья в бою */
{
 const {w,errs,close}=mount();
 newChar(w,'WarriorTester',{classId:'warrior'});
 assert(w.eval('state.classId')==='warrior','создан Воин');
 w.Math.random=()=>0.9;
 w.startCombat('rat','forest');w.stopCombatTick();
 w.eval('combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.allies[0].hp=combat.allies[0].maxHp;combat.currentTime=0;');
 w.eval('combat.enemies[0].maxHp=1000;combat.enemies[0].hp=1000;');
 w.setPlayerGauge(100);
 assert(w.document.getElementById('ult-name').textContent==='Казнь','у Воина ульта «Казнь»');
 w.useUltimate();
 const dmgFull=1000-w.eval('combat.enemies[0].hp');
 assert(dmgFull>0 && w.eval('combat.enemies[0].hp')>0,'Казнь бьёт по полному HP');
 w.setPlayerGauge(100);
 w.eval('combat.enemies[0].hp=200;');
 w.useUltimate();
 const dmgLow=200-w.eval('combat.enemies[0].hp');
 assert(dmgLow>dmgFull*1.35 && dmgLow<dmgFull*1.65,'Казнь по цели ниже 30% HP наносит +50% урона ('+dmgFull+' → '+dmgLow+')');

 /* Защитная кнопка: снижает входящий урон и уходит на КД */
 w.eval('combat.enemies[0].hp=1000;combat.allies[0].hp=combat.allies[0].maxHp;');
 const hp0=w.eval('combat.allies[0].hp');
 const d1=w.eval('resolveStrike(combat.enemies[0],combat.allies[0],false,{}).dmg');
 w.eval('combat.allies[0].hp='+hp0+';');
 assert(w.document.getElementById('def-name').textContent==='Щитовая стена','у Воина защита «Щитовая стена»');
 w.document.getElementById('btn-defense').click();
 assert(w.eval('combat.playerDefendUntil')===4000 && w.eval('combat.playerDefendReduction')===0.7,'защита Воина: −70% урона на 4 с');
 const d2=w.eval('resolveStrike(combat.enemies[0],combat.allies[0],false,{}).dmg');
 assert(d2<d1*0.5,'защитная кнопка заметно снижает входящий урон ('+d1+' → '+d2+')');
 w.eval('combat.allies[0].hp=combat.allies[0].maxHp;');
 const readyAt=w.eval('combat.defenseReadyAt');
 assert(readyAt===12000,'защита уходит на КД 12 с');
 w.useDefense();
 assert(w.eval('combat.defenseReadyAt')===readyAt,'во время КД защита не срабатывает повторно');
 for(let i=0;i<60;i++)w.eval('combatTick()');
 assert(w.eval('combat.currentTime')>=12000 && w.document.getElementById('btn-defense').disabled===false,'после 12 с защита снова доступна');

 /* Автозелья с порогом */
 w.eval("state.inventory.push(JSON.parse(JSON.stringify(SHOP_ITEMS.find(o=>o.type==='item'&&o.item.slot==='consumable').item)));state.inventory.push(JSON.parse(JSON.stringify(SHOP_ITEMS.find(o=>o.type==='item'&&o.item.slot==='consumable').item)));state.autoPotion={enabled:true,threshold:50};saveState();");
 const potionsBefore=w.eval("state.inventory.filter(i=>i.slot==='consumable'&&i.heal>0).length");
 assert(potionsBefore===2,'в сумке 2 зелья');
 w.eval('combat.allies[0].hp=Math.floor(combat.allies[0].maxHp*0.6);');
 assert(w.eval('tryAutoPotion(combat.allies[0])')===false,'выше порога автозелья не тратятся');
 const hpLow=w.eval('Math.floor(combat.allies[0].maxHp*0.2)');
 w.eval('combat.allies[0].hp='+hpLow+';');
 assert(w.eval('tryAutoPotion(combat.allies[0])')===true,'ниже порога автозелье применяется автоматически');
 assert(w.eval('combat.allies[0].hp')>hpLow,'автозелье лечит игрока в бою');
 assert(w.eval("state.inventory.filter(i=>i.slot==='consumable'&&i.heal>0).length")===1,'израсходовано ровно одно зелье');
 assert(w.eval('combat.logs.join(" ")').includes('Автозелье'),'применение автозелья пишется в лог');
 w.eval("state.inventory=state.inventory.filter(i=>i.slot!=='consumable');state.autoPotion={enabled:true,threshold:95};combat.autoPotionUsed=0;for(let i=0;i<7;i++)state.inventory.push(JSON.parse(JSON.stringify(SHOP_ITEMS.find(o=>o.type==='item'&&o.item.slot==='consumable').item)));");
 let autoUsed=0;
 for(let i=0;i<7;i++){w.eval('combat.allies[0].hp=1;');if(w.eval('tryAutoPotion(combat.allies[0])'))autoUsed++;}
 assert(autoUsed===7,'автозелья без лимита за бой (сейчас '+autoUsed+')');
 assert(w.eval("state.inventory.filter(i=>i.slot==='consumable'&&i.heal>0).length")===0,'все зелья израсходованы без лимита');
 w.eval("state.inventory=state.inventory.filter(i=>i.slot!=='consumable');state.autoPotion.enabled=false;");
 assert(errs.length===0,'нет ошибок в ветке Воина: '+errs.join(' | '));
 close();
}

/* 4. RU/EN для новых элементов (создание, пассивки, автозелья, кнопки боя) */
{
 const {w,errs,close}=mount();
 w.setLang('en');
 w.goToLogin();
 w.document.getElementById('login-user').value='LangTester';
 w.submitLogin({preventDefault(){}});
 const cyr=/[А-Яа-яЁё]/;
 const creation=w.document.getElementById('screen-creation');
 w.applyI18n(creation);
 assert(!cyr.test(creation.textContent),'создание персонажа полностью на английском');
 assert(creation.textContent.includes('Humans') && creation.textContent.includes('Orcs') && creation.textContent.includes('Female') && creation.textContent.includes('Base Class'),'раса/пол/класс переведены');
 w.selectCreationClass('mystic');w.confirmCreation();
 w.openCharacter();w.switchCharTab('skills');
 const skills=w.document.getElementById('char-pane-skills');
 assert(!cyr.test(skills.textContent),'вкладка умений с пассивками и автозельями без русского');
 assert(skills.textContent.includes('Auto Potions') && skills.textContent.includes('Passive (choose 3)'),'новые блоки умений переведены');
 w.closeCharacter();
 w.startCombat('rat','forest');w.stopCombatTick();
 assert(!cyr.test(w.document.getElementById('screen-combat').textContent),'экран боя с ультой и защитой без русского');
 assert(w.document.getElementById('ult-name').textContent==='Collapse' && w.document.getElementById('def-name').textContent==='Spirit Barrier','названия ручных кнопок переведены');
 w.toggleLang();
 assert(w.document.getElementById('ult-name').textContent==='Коллапс' && w.document.getElementById('def-name').textContent==='Барьер духа','кнопки боя перерисовываются на русский в бою');
 assert(errs.length===0,'нет ошибок при EN/RU переключении новых элементов');
 close();
}
process.exit(process.exitCode||0);
