const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const rawHtml=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const FILES=['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js'];
function mount(legacy){
 const dom=new JSDOM(rawHtml,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true,
  beforeParse(w){if(legacy)w.localStorage.setItem('old_city_rpg_v5',JSON.stringify(legacy))}});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of FILES){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 return {w,errs,close:()=>{try{w.stopCombatTick&&w.stopCombatTick();w.clearRespawnTimer&&w.clearRespawnTimer();w.close()}catch(e){}}};
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;

/* 1. Данные 2-й профессии, 15 талантов, слоты и база HP */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 assert(ev('BASE_PARAMS.maxHp')===100 && ev('SAVE_VERSION')===11,'база HP 100 и версия сейва 11');
 assert(ev('Object.keys(SECOND_PROFESSIONS).join(",")')==='headhunter','реализована ветка Разбойник → Охотник за головами');
 assert(ev('SECOND_PROFESSIONS.headhunter.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.headhunter.requiresProfession')==='rogue'&&ev('SECOND_PROFESSIONS.headhunter.unlockLevel')===25,'Охотник за головами доступен только Разбойнику на 25 ур.');
 assert(ev('TALENTS.length')===15,'у Охотника 15 уникальных талантов');
 const ids=ev('TALENTS.map(t=>t.id)'),levels=ev('TALENTS.map(t=>t.unlockLevel)');
 assert(new Set(ids).size===15,'id талантов уникальны');
 const expectedLevels=[25,27,29,31,33,35,37,39,41,43,45,47,49,50,50];
 assert(JSON.stringify(levels)===JSON.stringify(expectedLevels),'таланты открываются на 25, 27, … 49 и ещё 2 на 50');
 assert(ev('TALENT_SLOT_LEVELS.join(",")')==='25,30,35,40,45,50','6 слотов талантов: 25/30/35/40/45/50');
 assert(ev('getTalentDef("hh_t_legend").unlockLevel')===50 && ev('getTalentPool("headhunter").length')===15 && ev('getTalentPool("knight").length')===0,'хелперы пула/поиска талантов работают');
 assert(ev('SECOND_PROFESSIONS.headhunter.active.map(s=>s.id).join(",")')==='hh_garrote,hh_mark,hh_ambush,hh_sentence','активки Охотника: Удавка, Метка, Засада, Приговор');
 assert(ev('SECOND_PROFESSIONS.headhunter.passive[0].id')==='hhp_bounty' && ev('SECOND_PROFESSIONS.headhunter.ult.id')==='hh_guillotine' && ev('SECOND_PROFESSIONS.headhunter.defense.id')==='hh_smoke','пассивка, ульта и защита Охотника заданы');
 assert(ev('PROFESSIONS.rogue.active.length')===2 && ev('PROFESSIONS.rogue.passive[0].id')==='prp_shadow','ветка Разбойника переработана (2 активки + пассивка)');
 assert(ev('QUESTS.ash5.minLevel')===25 && ev('QUESTS.ash5.after')==='story6' && ev('QUESTS.ash5.goal.type')==='level' && ev('QUESTS.ash5.goal.level')===25 && ev('QUESTS.ash5.unlockProfession2')===true,'ash5 — таверн-квест 25 ур. после story6');

 /* 2. Квест ash5, модалка выбора 2-й профессии и необратимость */
 ev(`state=Object.assign(getDefaultState(),{created:true,nick:'HunterTest',classId:'warrior',profession:'rogue',level:25,credits:1000,baseStats:{str:10,agi:10,end:10,int:3,wis:3,spr:3,luk:10}});
 state.quests.story6={status:'completed',ready:false};validateState();saveState();`);
 assert(ev('isProfessionUnlocked()')===true && ev('isSecondProfessionUnlocked()')===false && ev('isTalentsUnlocked()')===false,'до сдачи ash5 2-я профессия и таланты закрыты');
 w.acceptQuest('ash5');
 assert(ev('state.quests.ash5.status')==='active' && ev('checkQuestReady("ash5")')===true,'ash5 принимается и готов к сдаче на 25 ур.');
 const creditsBefore=ev('state.credits'),fpBefore=ev('state.freePoints');
 w.completeQuest('ash5');
 assert(ev('state.quests.ash5.status')==='completed' && ev('state.credits')===creditsBefore+620 && ev('state.freePoints')===fpBefore+2,'награда ash5: 620 золота и +2 характеристики');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex' && w.document.getElementById('modal-title').textContent.includes('Выбор 2-й профессии') && w.document.querySelectorAll('#modal-body .profession-choice').length===1 && w.document.getElementById('modal-body').textContent.includes('Охотник за головами'),'сдача ash5 открывает модалку выбора 2-й профессии с Охотником за головами');
 w.closeModal();
 assert(ev('isSecondProfessionUnlocked()')===true && ev('state.profession2')===null,'после закрытия модалки профессия ещё не выбрана');
 w.switchTab('city');w.switchTab('tavern');
 const p2btn=w.document.getElementById('btn-profession2-choice');
 assert(p2btn&&p2btn.style.display==='inline-block','в таверне доступна кнопка выбора 2-й профессии');
 assert(w.chooseProfession('knight')===false && ev('state.profession')==='rogue','1-я профессия необратима');
 assert(w.chooseSecondProfession('knight')===false && ev('state.profession2')===null,'чужая ветка 2-й профессии недоступна');
 assert(w.chooseSecondProfession('headhunter')===true && ev('state.profession2')==='headhunter' && ev('state.profession')==='rogue','выбран Охотник за головами');
 assert(ev('getClassDef().title')==='Разбойник → Охотник за головами' && ev('getClassDef().ult.id')==='hh_guillotine' && ev('getClassDef().defense.id')==='hh_smoke','титул, ульта и защита 2-й профессии применяются');
 assert(ev('state.skills.hh_garrote')===1 && ev('state.skills.hh_mark')===1 && ev('state.skills.hh_ambush')===1 && ev('state.skills.hh_sentence')===1 && ev('state.skills.hhp_bounty')===1,'умения и пассивка 2-й профессии открыты на 1 ур.');
 assert(ev('getClassDef().active.length')===8 && ev('getClassDef().passive.length')===5,'в классе объединены базовые, 1-я и 2-я профессии (8 активок, 5 пассивок)');
 assert(ev('applySecondProfession("headhunter")')===false && ev('state.profession2')==='headhunter','2-я профессия необратима');
 assert(ev('chooseSecondProfessionFromModal')!==undefined && ev('typeof showSecondProfessionChoiceModal')==='function','UI 2-й профессии экспортирована');
 w.switchTab('city');w.switchTab('tavern');
 assert(p2btn.style.display==='none','после выбора 2-й профессии кнопка скрыта');
 assert(ev('isTalentsUnlocked()')===true,'таланты открываются вместе со 2-й профессией');

 /* 3. UI умений и талантов, RU/EN */
 w.openCharacter();w.switchCharTab('skills');
 assert(w.document.getElementById('skills-info').textContent.includes('Охотник за головами'),'вкладка умений показывает 2-ю профессию');
 const activeText=w.document.getElementById('active-skills-list').textContent;
 assert(['Удавка','Метка охотника','Засада','Приговор'].every(s=>activeText.includes(s)),'активки Охотника видны в списке умений');
 assert(w.document.getElementById('passive-skills-list').textContent.includes('Охотничий азарт'),'пассивка Охотника видна в списке умений');
 assert(w.document.querySelectorAll('#talents-box .talent-tile').length===6 && w.document.getElementById('talents-box').textContent.includes('Открыто') && w.document.getElementById('talents-box').textContent.includes('Смена бесплатна'),'блок талантов показывает 6 слотов и бесплатную смену');
 assert(w.document.getElementById('talents-box').textContent.includes('Ур. 30') && w.document.getElementById('talents-box').textContent.includes('Ур. 50'),'закрытые слоты показывают уровни открытия');
 w.openTalentPicker(0);
 assert(w.document.getElementById('modal-title').textContent.includes('Таланты: слот 1') && w.document.querySelectorAll('#modal-body .talent-pool-item').length===15 && w.document.querySelectorAll('#modal-body .talent-pool-item:not([disabled])').length===1,'в выборе талантов 15 талантов, на 25 ур. открыт только первый');
 w.closeModal();
 w.setLang('en');w.openCharacter();w.switchCharTab('skills');
 const skillPaneText=w.document.getElementById('char-pane-skills').textContent;
 assert(!cyr.test(skillPaneText)&&skillPaneText.includes('Garrote')&&skillPaneText.includes('Headhunter')&&skillPaneText.includes('Talents'),'вкладка умений Охотника на EN без кириллицы');
 w.setLang('ru');w.closeCharacter();

 /* 4. Таланты: слоты, бесплатная смена, уникальность, блокировка в бою */
 const cr0=ev('state.credits');
 assert(w.chooseTalent(0,'hh_t_legend')===false && ev('state.talents[0]')===null,'талант 50 ур. недоступен на 25 ур.');
 assert(w.chooseTalent(1,'hh_t_hemorrhage')===false,'закрытый слот не принимает талант');
 assert(w.chooseTalent(0,'hh_t_firstblood')===true && ev('state.talents[0]')==='hh_t_firstblood' && ev('state.credits')===cr0,'талант выбран бесплатно');
 ev('state.level=27;');
 assert(w.chooseTalent(0,'hh_t_hemorrhage')===true,'на 27 ур. открылся новый талант (замена в том же слоте бесплатна)');
 ev('state.level=30;');
 assert(w.chooseTalent(0,'hh_t_firstblood')===true && w.chooseTalent(1,'hh_t_hemorrhage')===true && ev('state.talents.join(",")')==='hh_t_firstblood,hh_t_hemorrhage,,,,','на 30 ур. открылся второй слот');
 assert(w.chooseTalent(1,'hh_t_firstblood')===true && ev('state.talents.join(",")')==='hh_t_hemorrhage,hh_t_firstblood,,,,','повторный талант меняет слоты местами без дубля');
 ev('combat={finished:false};');
 assert(w.chooseTalent(0,'hh_t_keen_edge')===false,'в бою таланты менять нельзя');
 ev('combat=null;');
 assert(w.chooseTalent(0,null)===true && ev('state.talents[0]')===null,'слот можно очистить');
 ev('state.level=50;state.talents=TALENT_SLOT_LEVELS.map(()=>null);validateState();saveState();');
 assert(w.chooseTalent(0,'hh_t_firstblood')===true && w.chooseTalent(1,'hh_t_hemorrhage')===true && w.chooseTalent(2,'hh_t_keen_edge')===true && w.chooseTalent(3,'hh_t_executioner')===true && w.chooseTalent(4,'hh_t_mark')===true && w.chooseTalent(5,'hh_t_ambush')===true,'на 50 ур. доступны все 6 слотов');
 assert(ev('state.talents.filter(Boolean).length')===6 && ev('state.credits')===cr0,'все 6 талантов выбраны без затрат золота');

 /* 5. Механики Охотника в бою */
 ev(`for(const k of Object.keys(state.skills))if(k.startsWith('hh')||k.startsWith('pr'))state.skills[k]=10;
 state.skillQueue=['hh_garrote','hh_mark','hh_ambush','hh_sentence'];state.currentHp=99999;saveState();
 startCombat('rat','forest');stopCombatTick();
 combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.currentTime=0;combat.enemies[0].maxHp=100000;combat.enemies[0].hp=100000;combat.allies[0].maxHp=10000;combat.allies[0].hp=5000;combat.allies[0].firstStrikeDone=false;`);
 assert(ev('combat.allies[0].mechanics.firstStrikeCrit')===true && ev('combat.allies[0].mechanics.executeBonusPct')===0.4 && ev('combat.allies[0].mechanics.markDurationMult')===1.4 && ev('combat.allies[0].mechanics.ambushCritCondition')===true,'выбранные таланты собираются в mechanics');
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const r1=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  const r2=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(r1.isCrit===true && r2.isCrit===false,'первый удар в бою гарантированно критует');
  assert(r1.dmg>r2.dmg*2,'первый удар усилен (крит + бонус первого удара)');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.allies[0].firstStrikeDone=true;');
  const base=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  ev('combat.enemies[0].hp=100000;const msk=getClassDef().active.find(s=>s.id==="hh_mark");applySkillOnHit(combat.allies[0],combat.enemies[0],msk,10,"phys");');
  assert(ev('combat.enemies[0].mark.pct')===0.15 && ev('combat.enemies[0].mark.expiresAt')===14000,'метка даёт +15% урона и длится 14 с (талант)');
  assert(ev('combat.enemies[0].debuffs.some(d=>d.isMarkDebuff&&Math.abs(d.pct-0.2)<1e-9)')===true,'метка снижает Ф. защиту цели на 20%');
  const marked=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(marked.dmg>base.dmg,'метка усиливает урон по цели');
  w.Math.random=originalRandom;
 }
 const dotCalc=ev('(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];const g=getClassDef().active.find(s=>s.id==="hh_garrote");applySkillOnHit(p,e,g,10,"phys");const d=e.dots[0];return {pct:g.dot.basePct+(10-1)*g.dot.perLvl,dur:g.dot.durationMs*1.5,dmg:d.dmg,exp:d.expiresAt,pAtk:p.pAtk,dotPower:p.dotPower,mech:p.mechanics.bleedPowerMult};})()');
 assert(dotCalc && Math.abs(dotCalc.mech-1.5)<1e-9 && dotCalc.exp===12000 && dotCalc.dmg===Math.max(1,Math.round(dotCalc.pAtk*dotCalc.pct*dotCalc.dotPower*1.5)),'кровотечение усилено ×1.5 по урону и длительности (таланты)');
 {
  const originalRandom=w.Math.random;
  ev('combat.enemies[0].hp=100000;combat.allies[0].hp=1000;combat.allies[0].gauge=0;combat.currentTime=0;combat.allies[0].firstStrikeDone=true;combat.enemies[0].dots=[];const m=getClassDef().active.find(s=>s.id==="hh_ambush");state.skillCooldowns={};startSkillCooldown(m,combat.allies[0]);');
  assert(ev('state.skillCooldowns.hh_ambush')===8000,'талант «Мастер засады» сокращает КД «Засады» на 2 с');
  ev('combat.allies[0].mechanics.dotCanCrit=true;combat.allies[0].mechanics.bleedTickHealPct=0.01;combat.allies[0].mechanics.bleedTickGauge=4;const g=getClassDef().active.find(s=>s.id==="hh_garrote");applySkillOnHit(combat.allies[0],combat.enemies[0],g,10,"phys");combat.currentTime=1000;');
  w.Math.random=()=>0;
  const hpBefore=ev('combat.allies[0].hp'),gBefore=ev('combat.allies[0].gauge'),ehpBefore=ev('combat.enemies[0].hp');
  ev('tickCombatEffects();');
  assert(ev('combat.enemies[0].hp')<ehpBefore && ev('combat.allies[0].hp')>hpBefore && ev('combat.allies[0].gauge')>gBefore,'тик кровотечения лечит, даёт шкалу и может критовать');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  ev('combat.allies[0].firstStrikeDone=true;combat.allies[0].gauge=100;combat.enemies[0].hp=3000;combat.enemies[0].maxHp=10000;combat.enemies[0].dots=[];combat.enemies[0].dots.push({kind:"bleed",dmg:1,intervalMs:1000,nextTickAt:999999,expiresAt:999999,school:"phys",sourceId:combat.allies[0].id});');
  w.Math.random=()=>0.999;
  const hpBefore=ev('combat.enemies[0].hp');
  ev('useUltimate();');
  const logs=ev('combat.logs.join("|")');
  assert(ev('combat.enemies[0].hp')<hpBefore && logs.includes('КРИТ') && logs.includes('Гильотинный удар'),'ульта «Гильотинный удар» всегда критует по кровоточащей цели');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  ev('combat.allies[0].hp=100;combat.allies[0].gauge=0;state.skillCooldowns={hh_sentence:12000};combat.enemies[0].hp=1;combat.currentTime=2000;');
  w.Math.random=()=>0.999;
  ev('const s=getClassDef().active.find(x=>x.id==="hh_sentence");executeSkillAction(combat.allies[0],s,10);');
  assert(ev('combat.enemies[0].hp')===0 && ev('state.skillCooldowns.hh_sentence')===undefined,'«Приговор» добивает цель и сбрасывает свой КД (талант «Палач»)');
  w.Math.random=originalRandom;
 }
 {
  ev('combat.enemies[0].hp=100000;combat.currentTime=3000;combat.allies[0].gauge=0;state.skillCooldowns={hh_mark:10000};combat.enemies[0].mark={pct:0.15,expiresAt:99999,sourceId:"player"};combat.allies[0].mechanics.killHealPct=0.1;combat.allies[0].mechanics.killGauge=20;combat.allies[0].mechanics.killCdRedSec=3;combat.allies[0].mechanics.markKillBuffPct=0.25;combat.allies[0].mechanics.markKillBuffMs=8000;combat.allies[0].hp=100;');
  const oldHp=ev('combat.allies[0].maxHp');
  ev('handlePlayerKill(combat.allies[0],combat.enemies[0]);');
  assert(ev('combat.allies[0].hp')===100+Math.round(oldHp*0.1) && ev('combat.allies[0].gauge')===20 && ev('state.skillCooldowns.hh_mark')===7000 && ev('combat.allies[0].deathMarkBuffPct')===0.25 && ev('combat.allies[0].deathMarkBuffUntil')===11000,'таланты убийства: лечение 10%, +20 шкалы, КД −3 с и бафф «Печати смерти»');
 }
 {
  ev('combat.finished=false;combat.currentTime=0;combat.defenseReadyAt=0;combat.playerDefendUntil=0;combat.allies[0].hp=100;combat.allies[0].nextAttackCrit=false;combat.allies[0].mechanics.defEvasionBonus=0.5;combat.allies[0].mechanics.defEmpowerCrit=true;combat.allies[0].mechanics.defCdRedSec=3;');
  ev('useDefense();');
  assert(ev('combat.playerDefendReduction')===0.6 && ev('combat.playerEvasionBonus')===0.5 && ev('combat.playerEvasionBonusUntil')===4000 && ev('combat.allies[0].nextAttackCrit')===true && ev('combat.defenseReadyAt')===9000,'«Теневой шаг»: −60% урона, +50% уклонения, гарантированный крит следующей атаки, КД 9 с');
  const logs=ev('combat.logs.join("|")');
  assert(logs.includes('следующая атака — крит'),'лог защиты сообщает о гарантированном крите');
 }
 {
  const res=ev('(()=>{const p=combat.allies[0];const e=combat.enemies[0];const cls=getClassDef();const d=calcDerivedStats(state.baseStats,state.equipped);e.hp=10000;e.maxHp=10000;return offlineFarmRotationDps(p,d,cls,e).dps;})()');
  assert(res>0,'офлайн-фарм учитывает умения Охотника без ошибок');
 }

 /* 6. Сброс профессии/талантов при создании нового персонажа */
 assert(ev('typeof confirmCreation')==='function','создание персонажа доступно');
 ev("state.profession2='headhunter';state.talents=['hh_t_firstblood',null,null,null,null,null];state.quests.story6.status='completed';state.profession='rogue';");
 ev("creationRace='human';creationGender='male';creationClass='warrior';creationNick='Newbie';creationTempStats={str:6,agi:4,end:4,int:3,wis:3,spr:3,luk:4};creationTempFree=7;");
 w.confirmCreation();
 assert(ev('state.profession')===null && ev('state.profession2')===null && ev('Array.isArray(state.talents)&&state.talents.length===6&&state.talents.every(x=>x===null)') && ev('state.level')===1,'новый персонаж сбрасывает профессии и таланты');
 assert(errs.length===0,'нет JS-ошибок в ветке Охотника: '+errs.join(' | '));
 close();
}

/* 7. Миграция старого сейва (version 10): HP ×5 и таланты-массив */
{
 const legacy={version:10,created:true,classId:'warrior',level:12,xp:0,profession:'knight',baseStats:{str:6,agi:4,end:3,int:3,wis:3,spr:3,luk:4},currentHp:5,inventory:[],equipped:{},skills:{},skillQueue:['w_slash',null,null,null],quests:{story6:{status:'completed'}},talents:{tal_vitality:3},wins:0,fights:0,credits:100};
 const {w,errs,close}=mount(legacy);const ev=c=>w.eval(c);
 assert(ev('state.version')===11 && ev('state.currentHp')===25,'сейв version 10: currentHp ×5 (5 → 25) и версия 11');
 assert(ev('Array.isArray(state.talents)&&state.talents.length===6&&state.talents.every(x=>x===null)'),'старый объект талантов мигрирует в 6 пустых слотов');
 assert(ev('state.profession')==='knight','1-я профессия старого сейва сохраняется');
 assert(errs.length===0,'нет JS-ошибок при миграции: '+errs.join(' | '));
 close();
}
