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
 assert(ev('Object.keys(SECOND_PROFESSIONS).join(",")')==='headhunter,gladiator','реализованы ветки Разбойник → Охотник за головами и Браулер → Гладиатор');
 assert(ev('SECOND_PROFESSIONS.headhunter.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.headhunter.requiresProfession')==='rogue'&&ev('SECOND_PROFESSIONS.headhunter.unlockLevel')===25,'Охотник за головами доступен только Разбойнику на 25 ур.');
 assert(ev('SECOND_PROFESSIONS.gladiator.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.gladiator.requiresProfession')==='brawler'&&ev('SECOND_PROFESSIONS.gladiator.unlockLevel')===25,'Гладиатор доступен только Браулеру на 25 ур.');
 assert(ev('TALENTS.length')===15&&ev('getTalentPool("gladiator").length')===15,'у Охотника и Гладиатора по 15 уникальных талантов');
 const ids=ev('TALENTS.map(t=>t.id)'),levels=ev('TALENTS.map(t=>t.unlockLevel)');
 assert(new Set(ids).size===15,'id талантов уникальны');
 const expectedLevels=[25,27,29,31,33,35,37,39,41,43,45,47,49,50,50];
 assert(JSON.stringify(levels)===JSON.stringify(expectedLevels),'таланты открываются на 25, 27, … 49 и ещё 2 на 50');
 assert(ev('TALENT_SLOT_LEVELS.join(",")')==='25,30,35,40,45,50','6 слотов талантов: 25/30/35/40/45/50');
 assert(ev('getTalentDef("hh_t_legend").unlockLevel')===50 && ev('getTalentPool("headhunter").length')===15 && ev('getTalentPool("knight").length')===0,'хелперы пула/поиска талантов работают');
 assert(ev('SECOND_PROFESSIONS.headhunter.active.map(s=>s.id).join(",")')==='hh_garrote,hh_mark,hh_ambush,hh_sentence','активки Охотника: Удавка, Метка, Засада, Приговор');
 assert(ev('SECOND_PROFESSIONS.headhunter.passive.map(p=>p.id).join(",")')==='hhp_bounty,hhp_predator,hhp_twin_daggers' && ev('SECOND_PROFESSIONS.headhunter.ult.id')==='hh_guillotine' && ev('SECOND_PROFESSIONS.headhunter.defense.id')==='hh_smoke','три пассивки (включая парные кинжалы), ульта и защита Охотника заданы');
 assert(ev('SECOND_PROFESSIONS.gladiator.passive.map(p=>p.id).join(",")')==='glp_twin_swords' && ev('SECOND_PROFESSIONS.gladiator.ult.id')==='gl_whirlwind' && ev('SECOND_PROFESSIONS.gladiator.defense.id')==='gl_iron_stance','пассивка парных мечей, ульта и защита Гладиатора заданы');
 assert(ev('SECOND_PROFESSIONS.headhunter.passive.find(p=>p.id==="hhp_twin_daggers").dualWieldTypes.join(",")')==='dagger' && ev('SECOND_PROFESSIONS.gladiator.passive.find(p=>p.id==="glp_twin_swords").dualWieldTypes.join(",")')==='sword','парные пассивки ограничены типом оружия (кинжалы/мечи)');
 assert(ev('PROFESSIONS.rogue.active.length')===2 && ev('PROFESSIONS.rogue.passive[0].id')==='prp_shadow' && ev('PROFESSIONS.rogue.active[1].bleedBonusPct')===0.25 && ev('PROFESSIONS.rogue.active[1].bleedRefundSkillId')==='pr_rupture','ветка Разбойника: 2 активки с кровотечением/комбо и пассивка');
 assert(ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_garrote").triggerBleedTick')===true && ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_sentence").consumeMark')===true && ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_ambush").alwaysCritVsMarked')===true,'активки Охотника переработаны под комбо (тик кровотечений, метка, крит по метке)');
 assert(ev('QUESTS.ash5.minLevel')===25 && ev('QUESTS.ash5.after')==='story6' && ev('QUESTS.ash5.goal.type')==='level' && ev('QUESTS.ash5.goal.level')===25 && ev('QUESTS.ash5.unlockProfession2')===true,'ash5 — таверн-квест 25 ур. после story6');
 {
  const data=JSON.parse(ev('JSON.stringify({rogueActive:PROFESSIONS.rogue.active,roguePassive:PROFESSIONS.rogue.passive,brawlerActive:PROFESSIONS.brawler.active,brawlerPassive:PROFESSIONS.brawler.passive,hhActive:SECOND_PROFESSIONS.headhunter.active,hhPassive:SECOND_PROFESSIONS.headhunter.passive,ult:SECOND_PROFESSIONS.headhunter.ult,defense:SECOND_PROFESSIONS.headhunter.defense,talents:SECOND_PROFESSIONS.headhunter.talents,glActive:SECOND_PROFESSIONS.gladiator.active,glPassive:SECOND_PROFESSIONS.gladiator.passive,glUlt:SECOND_PROFESSIONS.gladiator.ult,glDefense:SECOND_PROFESSIONS.gladiator.defense,glTalents:SECOND_PROFESSIONS.gladiator.talents})'));
  const meta=new Set(['id','name','icon','desc','baseClass','requiresProfession','unlockLevel','school','baseMult','perLvl','cd','timeMult','type','dot','debuff','mark','bonuses']);
  const fields=new Set();
  const collect=o=>{if(!o||typeof o!=='object')return;Object.keys(o).forEach(k=>{if(!meta.has(k))fields.add(k)});};
  data.rogueActive.forEach(collect);data.roguePassive.forEach(collect);data.brawlerActive.forEach(collect);data.brawlerPassive.forEach(collect);data.hhActive.forEach(collect);data.hhPassive.forEach(collect);data.talents.forEach(collect);collect(data.ult);collect(data.defense);
  data.glActive.forEach(collect);data.glPassive.forEach(collect);data.glTalents.forEach(collect);collect(data.glUlt);collect(data.glDefense);
  const logic=['state.js','combat.js','game.js','ui.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  const dead=[...fields].filter(k=>!new RegExp('\\b'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(logic));
  assert(fields.size>80 && dead.length===0,'все поля умений/пассивок/талантов Разбойника/Охотника и Браулера/Гладиатора реально читаются в коде'+(dead.length?': '+dead.join(', '):''));
 }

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
 assert(ev('state.skills.hh_garrote')===1 && ev('state.skills.hh_mark')===1 && ev('state.skills.hh_ambush')===1 && ev('state.skills.hh_sentence')===1 && ev('state.skills.hhp_bounty')===1 && ev('state.skills.hhp_predator')===1 && ev('state.skills.hhp_twin_daggers')===1,'умения и все пассивки 2-й профессии открыты на 1 ур.');
 assert(ev('getClassDef().active.length')===8 && ev('getClassDef().passive.length')===6,'в классе объединены базовые, 1-я и 2-я профессии (8 активок, 6 пассивок)');
 assert(ev('applySecondProfession("headhunter")')===false && ev('state.profession2')==='headhunter','2-я профессия необратима');
 assert(ev('chooseSecondProfessionFromModal')!==undefined && ev('typeof showSecondProfessionChoiceModal')==='function','UI 2-й профессии экспортирована');
 w.switchTab('city');w.switchTab('tavern');
 assert(p2btn.style.display==='none','после выбора 2-й профессии кнопка скрыта');
 assert(ev('isTalentsUnlocked()')===true,'таланты открываются вместе со 2-й профессией');

 /* 3. UI умений и талантов, RU/EN */
 w.openCharacter();w.switchCharTab('skills');
 assert(w.document.getElementById('skills-info').textContent.includes('Охотник за головами'),'вкладка умений показывает 2-ю профессию');
 const activeText=w.document.getElementById('active-skills-list').textContent;
 assert(['Удавка','Метка добычи','Засада','Приговор'].every(s=>activeText.includes(s)),'активки Охотника видны в списке умений');
 const passiveText=w.document.getElementById('passive-skills-list').textContent;
 assert(passiveText.includes('Охотничий азарт') && passiveText.includes('Хищный инстинкт') && passiveText.includes('Владение парными кинжалами'),'все пассивки Охотника видны в списке умений');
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

 /* 5. Механики Охотника и Разбойника в бою */
 ev(`for(const k of Object.keys(state.skills))if(k.startsWith('hh')||k.startsWith('pr'))state.skills[k]=10;
 state.skillQueue=['hh_garrote','hh_mark','hh_ambush','hh_sentence'];state.currentHp=99999;saveState();
 startCombat('rat','forest');stopCombatTick();
 combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.currentTime=0;combat.enemies[0].maxHp=100000;combat.enemies[0].hp=100000;combat.enemies[0].critResist=0;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=false;combat.allies[0].maxHp=10000;combat.allies[0].hp=5000;combat.allies[0].shield=0;combat.allies[0].gauge=0;combat.allies[0].firstStrikeDone=false;combat.allies[0].nextAttackCrit=false;`);
 {
  const mech=ev('combat.allies[0].mechanics');
  assert(mech.firstStrikeCrit===true && mech.firstStrikeBleedPct===0.2 && mech.firstStrikeBleedMs===4000 && mech.bleedStackPct===0.2 && mech.bleedMaxStacks===4 && mech.critAppliesBleedPct===0.25 && mech.critAppliesBleedMs===4000,'выбранные таланты собираются в mechanics (первый удар, стаки, крит-кровотечение)');
  assert(mech.ultExecuteThresholdBonus===0.15 && mech.ultKillGauge===25 && mech.ultKillCdRedSec===3 && mech.markDurationMult===1.4 && mech.critVsMarked===15 && mech.markDefPen===0.2 && mech.ambushDmgPct===0.25 && mech.ambushCdRedSec===2 && mech.ambushGrantsNextCrit===true,'выбранные таланты собираются в mechanics (ульта, метка, засада)');
  assert(Math.abs(mech.firstStrikeDmgPct-0.75)<1e-9 && Math.abs(mech.bleedPowerMult-1.5)<1e-9 && Math.abs(mech.bleedDurationMult-1.5)<1e-9 && Math.abs(mech.lowHpDmgUnder50-0.2)<1e-9 && Math.abs(mech.lowHpDmgUnder25-0.2)<1e-9,'пассивки Охотника/Разбойника: первый удар +75%, кровотечения ×1.5, урон по раненым <50%/<25%');
  const der=ev('calcDerivedStats(state.baseStats,state.equipped)');
  assert(Math.abs(der.pveDmgPct-0.15)<1e-9 && Math.abs(der.pAtkPct-0.10)<1e-9 && der.lifesteal>0.18 && Math.abs(der.mechanics.firstStrikeDmgPct-0.75)<1e-9,'перенесённые в пассивки статы работают: +10% Ф. атаки, +15% всего урона, вампиризм');
  const hpRatio=ev('(()=>{const a=calcDerivedStats(state.baseStats,state.equipped).maxHp;const lv=state.skills.hhp_predator;state.skills.hhp_predator=0;const b=calcDerivedStats(state.baseStats,state.equipped).maxHp;state.skills.hhp_predator=lv;return a/b;})()');
  assert(Math.abs(hpRatio-1.1)<0.01,'«Хищный инстинкт» даёт +10% макс. HP на 10 ур.');
 }
 {
  const originalRandom=w.Math.random;
  const origCrit=ev('combat.allies[0].critRate');
  w.Math.random=()=>0.999;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=true;combat.allies[0].firstStrikeDone=false;combat.allies[0].nextAttackCrit=false;combat.allies[0].critRate=0;');
  const r1=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(r1.isCrit===true,'первый удар в бою гарантированно критует («Первая кровь»)');
  assert(ev('combat.enemies[0].dots.some(d=>d.kind==="bleed"&&d.expiresAt>0)'),'первый удар накладывает кровотечение («Первая кровь»)');
  ev('combat.enemies[0].dots=[];');
  const r2=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(r2.isCrit===false,'второй удар уже не гарантированный крит');
  assert(r1.dmg>r2.dmg*2,'первый удар усилен критом и бонусом первого удара +75%');
  ev('combat.allies[0].critRate='+origCrit+';');
  w.Math.random=originalRandom;
 }
 {
  const dotCalc=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];e.debuffs=[];delete e.mark;combat.currentTime=0;const g=getClassDef().active.find(s=>s.id==='hh_garrote');const extra=applySkillOnHit(p,e,g,10,'phys');const d=e.dots[0];const expected=Math.max(1,Math.round(p.pAtk*((g.dot.basePct+9*g.dot.perLvl))*p.dotPower*p.mechanics.bleedPowerMult));return {dur:d.expiresAt,dmg:d.dmg,expected,extra,dots:e.dots.length};})()`);
  assert(dotCalc && dotCalc.dur===7500 && dotCalc.dmg===dotCalc.expected && dotCalc.dots===1,'«Удавка» накладывает усиленное кровотечение на 7.5 с');
  const stackCalc=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];combat.currentTime=0;const cls=getClassDef();const g=cls.active.find(s=>s.id==='hh_garrote'),r=cls.active.find(s=>s.id==='pr_rupture');applySkillOnHit(p,e,g,10,'phys');const dmg1=e.dots[0].dmg;applySkillOnHit(p,e,r,10,'phys');const d2=e.dots[0];const stacks2=d2.stacks,dmg2=d2.dmg;const baseMax=Math.max(Math.round(p.pAtk*((g.dot.basePct+9*g.dot.perLvl))*p.dotPower*p.mechanics.bleedPowerMult),Math.round(p.pAtk*((r.dot.basePct+9*r.dot.perLvl))*p.dotPower*p.mechanics.bleedPowerMult));applySkillOnHit(p,e,r,10,'phys');applySkillOnHit(p,e,r,10,'phys');applySkillOnHit(p,e,r,10,'phys');const d5=e.dots[0];return {stacks2,dmg2,dmg1,stacks5:d5.stacks,dmg5:d5.dmg,expected2:Math.round(baseMax*1.2),expected4:Math.round(baseMax*(1+3*0.2))};})()`);
  assert(stackCalc.stacks2===2 && stackCalc.dmg2===stackCalc.expected2 && stackCalc.dmg2>stackCalc.dmg1,'«Кровопускание» усиливает кровотечение на +20% за стак');
  assert(stackCalc.stacks5===4 && stackCalc.dmg5===stackCalc.expected4,'стаки кровотечения ограничены 4 и усиливают урон до +60%');
  const garroteCalc=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];combat.currentTime=1000;const g=getClassDef().active.find(s=>s.id==='hh_garrote');e.dots.push({kind:'bleed',dmg:77,baseDmg:77,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:15500,school:'phys',sourceId:p.id});const hp0=e.hp;const extra=applySkillOnHit(p,e,g,10,'phys');return {hp0,hp1:e.hp,extra,dots:e.dots.length,exp:e.dots[0].expiresAt};})()`);
  assert(garroteCalc.hp1===garroteCalc.hp0-77 && garroteCalc.extra.includes('Раны сжаты') && garroteCalc.dots===1,'«Удавка» по кровоточащей цели мгновенно вызывает тик кровотечения');
  assert(garroteCalc.exp===17000,'«Удавка» продлевает кровотечение на 2 с с потолком 16 с');
 }
 {
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.currentTime=0;');
  const markRes=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const m=getClassDef().active.find(s=>s.id==='hh_mark');applySkillOnHit(p,e,m,10,'phys');return {pct:e.mark.pct,exp:e.mark.expiresAt,debuff:e.debuffs.find(d=>d.isMarkDebuff)};})()`);
  assert(markRes.pct===0.15 && markRes.exp===14000,'«Метка добычи»: +15% урона и 14 с (талант «Метка охотника»)');
  assert(markRes.debuff && Math.abs(markRes.debuff.pct-0.2)<1e-9 && markRes.debuff.expiresAt===14000,'метка снижает Ф. защиту цели на 20%');
 }
 {
  const originalRandom=w.Math.random;
  const origCrit=ev('combat.allies[0].critRate');
  w.Math.random=()=>0.999;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=true;combat.allies[0].firstStrikeDone=true;combat.allies[0].nextAttackCrit=false;');
  const base=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];const m=getClassDef().active.find(s=>s.id==="hh_mark");applySkillOnHit(combat.allies[0],combat.enemies[0],m,10,"phys");');
  const marked=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(marked.dmg>base.dmg,'метка усиливает урон по цели');
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.allies[0].critRate=0;combat.allies[0].nextAttackCrit=false;');
  w.Math.random=()=>0.10;
  const noMarkCrit=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  ev('combat.enemies[0].hp=100000;combat.enemies[0].dots=[];const m2=getClassDef().active.find(s=>s.id==="hh_mark");applySkillOnHit(combat.allies[0],combat.enemies[0],m2,10,"phys");');
  const markCrit=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(noMarkCrit.isCrit===false && markCrit.isCrit===true,'талант «Метка охотника» даёт +15% шанса крита по меченой цели');
  ev('combat.allies[0].critRate='+origCrit+';combat.enemies[0].dots=[];delete combat.enemies[0].mark;combat.enemies[0].debuffs=[];');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const res=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];p.firstStrikeDone=true;p.nextAttackCrit=false;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;e.maxHp=100000;e.hp=100000;const dFull=resolveStrike(p,e,false,{mult:1}).dmg;e.hp=45000;const d45=resolveStrike(p,e,false,{mult:1}).dmg;e.hp=20000;const d20=resolveStrike(p,e,false,{mult:1}).dmg;return {dFull,d45,d20};})()`);
  assert(res.d45>res.dFull && res.d20>res.d45,'«Хищный инстинкт» усиливает урон по целям ниже 50% и 25% HP');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].maxHp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=true;combat.allies[0].firstStrikeDone=true;combat.allies[0].nextAttackCrit=true;combat.allies[0].hp=1000;combat.allies[0].shield=0;combat.allies[0].gauge=0;combat.currentTime=5000;combat.allies[0].mechanics.critHealPct=0.02;combat.allies[0].mechanics.critCdRedSec=1.5;combat.allies[0].mechanics.critBonusVsMarkedBleedCdRedSec=1.5;combat.allies[0].mechanics.critBonusVsMarkedBleedGauge=3;state.skillCooldowns={hh_garrote:5000,hh_mark:5000,hh_sentence:5000};');
  ev('applySkillOnHit(combat.allies[0],combat.enemies[0],getClassDef().active.find(s=>s.id==="hh_mark"),10,"phys");');
  w.Math.random=()=>0.999;
  const critRes=ev('resolveStrike(combat.allies[0],combat.enemies[0],false,{mult:1})');
  assert(critRes.isCrit===true && ev('combat.enemies[0].dots.some(d=>d.kind==="bleed")'),'«Острый край»: крит накладывает кровотечение');
  assert(ev('combat.allies[0].hp')===1200,'«Кровавая жажда»: крит лечит на 2% макс. HP');
  assert(ev('state.skillCooldowns.hh_garrote')===2000 && ev('state.skillCooldowns.hh_mark')===2000 && ev('state.skillCooldowns.hh_sentence')===2000,'«Безупречная серия»: крит по меченой/кровоточащей цели сокращает КД на 3 с суммарно');
  assert(ev('combat.allies[0].gauge')===3,'«Безупречная серия»: крит по меченой/кровоточащей цели даёт +3 шкалы');
  ev('combat.allies[0].mechanics.critHealPct=0;combat.allies[0].mechanics.critCdRedSec=0;combat.allies[0].mechanics.critBonusVsMarkedBleedCdRedSec=0;combat.allies[0].mechanics.critBonusVsMarkedBleedGauge=0;combat.allies[0].nextAttackCrit=false;state.skillCooldowns={};combat.enemies[0].dots=[];');
  w.Math.random=originalRandom;
 }
 {
  const sh=ev('(()=>{const p=combat.allies[0];p.hp=p.maxHp-50;p.shield=0;p.mechanics.overhealShieldPct=0.15;const r=applyHealing(p,500);return {hp:p.hp,max:p.maxHp,shield:p.shield,healed:r.healed,shielded:r.shielded};})()');
  assert(sh.hp===sh.max && sh.healed===50 && sh.shielded===450 && sh.shield===450,'«Кровавая жажда»: избыточное лечение превращается в щит');
  const cap=ev('(()=>{const p=combat.allies[0];applyHealing(p,99999);return p.shield;})()');
  assert(cap===Math.round(sh.max*0.15),'щит от сверхлечения ограничен 15% макс. HP');
  ev('combat.allies[0].shield=0;combat.allies[0].mechanics.overhealShieldPct=0;combat.allies[0].hp=5000;');
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const back=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0],cls=getClassDef();p.firstStrikeDone=true;p.nextAttackCrit=false;e.hp=100000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;combat.currentTime=1000;const rup=cls.active.find(s=>s.id==='pr_rupture');applySkillOnHit(p,e,rup,10,'phys');state.skillCooldowns={pr_rupture:5000};const bsk=cls.active.find(s=>s.id==='pr_backstab');const hp0=e.hp;combat.logs=[];executeSkillAction(p,bsk,10);const dmgBleed=hp0-e.hp;const logs=combat.logs.join('|');const cd=state.skillCooldowns.pr_rupture;e.dots=[];e.hp=100000;state.skillCooldowns={};const hp1=e.hp;executeSkillAction(p,bsk,10);const dmgPlain=hp1-e.hp;return {dmgBleed,dmgPlain,cd,logs};})()`);
  assert(back.cd===3000 && back.logs.includes('КД умения −2'),'«Удар в спину» по кровоточащей цели сокращает КД «Кровавого пореза» на 2 с');
  assert(back.dmgBleed>back.dmgPlain,'«Удар в спину» наносит +25% урона по кровоточащей цели');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].maxHp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=true;combat.allies[0].firstStrikeDone=true;combat.allies[0].nextAttackCrit=false;combat.currentTime=2000;state.skillCooldowns={};');
  ev('const amb=getClassDef().active.find(s=>s.id==="hh_ambush");startSkillCooldown(amb,combat.allies[0]);');
  assert(ev('state.skillCooldowns.hh_ambush')===8000,'«Мастер засады» сокращает КД «Засады» до 8 с');
  const amb=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];applySkillOnHit(p,e,getClassDef().active.find(s=>s.id==='hh_mark'),10,'phys');const hp0=e.hp;combat.logs=[];executeSkillAction(p,getClassDef().active.find(s=>s.id==='hh_ambush'),10);return {dmg:hp0-e.hp,logs:combat.logs.join('|'),nextCrit:p.nextAttackCrit};})()`);
  assert(amb.dmg>0 && amb.logs.includes('КРИТ'),'«Засада» всегда критует по меченой цели');
  assert(amb.nextCrit===true,'«Мастер засады»: после «Засады» следующая атака гарантированно критует');
  const amb2=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];delete e.mark;e.debuffs=[];p.nextAttackCrit=false;applySkillOnHit(p,e,getClassDef().active.find(s=>s.id==='pr_rupture'),10,'phys');combat.logs=[];executeSkillAction(p,getClassDef().active.find(s=>s.id==='hh_ambush'),10);return combat.logs.join('|');})()`);
  assert(amb2.includes('КРИТ'),'«Засада» всегда критует по кровоточащей цели');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const res=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0],cls=getClassDef();p.firstStrikeDone=true;p.nextAttackCrit=false;e.hp=100000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;combat.currentTime=3000;applySkillOnHit(p,e,cls.active.find(s=>s.id==='hh_mark'),10,'phys');state.skillCooldowns={hh_garrote:5000,hh_mark:9000,hh_sentence:11000};const s=cls.active.find(s=>s.id==='hh_sentence');const hp0=e.hp;combat.logs=[];executeSkillAction(p,s,10);const dmgMarked=hp0-e.hp;const logs=combat.logs.join('|');const markAfter=!!e.mark;const cds={...state.skillCooldowns};e.hp=100000;e.dots=[];e.debuffs=[];delete e.mark;state.skillCooldowns={};const hp1=e.hp;executeSkillAction(p,s,10);const dmgPlain=hp1-e.hp;return {dmgMarked,dmgPlain,logs,markAfter,cds};})()`);
  assert(res.dmgMarked>res.dmgPlain && res.markAfter===false && res.logs.includes('КД умений −3'),'«Приговор»: +60% по метке, снимает метку и сокращает КД остальных умений на 3 с');
  assert(res.cds.hh_garrote===2000 && res.cds.hh_mark===6000 && res.cds.hh_sentence===11000,'КД самого «Приговора» не сокращается');
  const kept=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0],cls=getClassDef();e.hp=100000;e.dots=[];e.debuffs=[];delete e.mark;combat.currentTime=4000;p.mechanics.sentenceKeepsMark=true;p.mechanics.sentenceKeepMarkMs=4000;applySkillOnHit(p,e,cls.active.find(s=>s.id==='hh_mark'),10,'phys');const before=e.mark.expiresAt;combat.logs=[];executeSkillAction(p,cls.active.find(s=>s.id==='hh_sentence'),10);const out={before,after:e.mark?e.mark.expiresAt:0,logs:combat.logs.join('|')};p.mechanics.sentenceKeepsMark=false;p.mechanics.sentenceKeepMarkMs=0;return out;})()`);
  assert(kept.after===kept.before+4000 && kept.logs.includes('Метка продлена на 4 с'),'«Легенда гильдии»: «Приговор» продлевает метку на 4 с вместо снятия');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  ev('combat.enemies[0].hp=100000;combat.enemies[0].maxHp=100000;combat.enemies[0].dots=[];combat.enemies[0].debuffs=[];delete combat.enemies[0].mark;combat.enemies[0].finisherTriggered=true;combat.allies[0].firstStrikeDone=true;combat.allies[0].hp=1000;combat.allies[0].gauge=0;combat.currentTime=0;combat.allies[0].mechanics.dotCanCrit=true;combat.allies[0].mechanics.bleedTickHealPct=0.01;combat.allies[0].mechanics.bleedTickGauge=4;applySkillOnHit(combat.allies[0],combat.enemies[0],getClassDef().active.find(s=>s.id==="hh_garrote"),10,"phys");combat.currentTime=1000;');
  w.Math.random=()=>0;
  const hpBefore=ev('combat.allies[0].hp'),gBefore=ev('combat.allies[0].gauge'),ehpBefore=ev('combat.enemies[0].hp'),dotDmg=ev('combat.enemies[0].dots[0].dmg'),critPow=ev('combat.allies[0].critPower');
  ev('combat.logs=[];tickCombatEffects();');
  assert(ehpBefore-ev('combat.enemies[0].hp')===Math.max(1,Math.round(dotDmg*critPow/100)) && ev('combat.logs.join("|")').includes('КРИТ'),'«Перерезанное горло»: тик кровотечения может критовать');
  assert(ev('combat.allies[0].hp')===hpBefore+Math.round(ev('combat.allies[0].maxHp')*0.01*ev('combat.allies[0].healingEff')),'«Кровавый гончий»: тик кровотечения лечит на 1% макс. HP');
  assert(ev('combat.allies[0].gauge')===gBefore+4,'«Кровавый гончий»: тик кровотечения даёт +4 шкалы');
  ev('combat.allies[0].mechanics.dotCanCrit=false;combat.allies[0].mechanics.bleedTickHealPct=0;combat.allies[0].mechanics.bleedTickGauge=0;');
  w.Math.random=originalRandom;
 }
 {
  const fin=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.maxHp=100000;e.hp=30000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=false;combat.currentTime=5000;p.mechanics.finisherTriggerPct=0.35;p.mechanics.finisherMarkMs=6000;p.mechanics.finisherBleedPct=0.25;p.mechanics.finisherBleedMs=4000;const r1=applyFinisherIfNeeded(p,e);const mark={pct:e.mark&&e.mark.pct,exp:e.mark&&e.mark.expiresAt};const dot=e.dots.find(d=>d.kind==='bleed');const out={r1,r2:applyFinisherIfNeeded(p,e),mark,dotDmg:dot&&dot.dmg,dotExp:dot&&dot.expiresAt,expected:Math.max(1,Math.round(p.pAtk*0.25*p.dotPower*p.mechanics.bleedPowerMult))};p.mechanics.finisherTriggerPct=0;p.mechanics.finisherMarkMs=0;p.mechanics.finisherBleedPct=0;p.mechanics.finisherBleedMs=0;return out;})()`);
  assert(fin.r1.includes('Метка добычи') && fin.mark.pct===0.15 && fin.mark.exp===13400,'«Жажда финала»: при падении ниже 35% HP вешает метку на 6 с (8.4 с с талантом)');
  assert(fin.dotDmg===fin.expected && fin.dotExp===11000 && fin.r2==='','«Жажда финала» вешает кровотечение 25% атаки/с на 4 с (6 с с пассивкой) один раз за бой');
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const ultRes=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];p.firstStrikeDone=true;p.nextAttackCrit=false;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;combat.currentTime=6000;const run=(hp)=>{e.hp=hp;p.gauge=100;combat.logs=[];const h0=e.hp;useUltimate();return {dmg:h0-e.hp,logs:combat.logs.join('|')};};const low=run(45000);const high=run(55000);e.hp=30000;e.dots=[];e.dots.push({kind:'bleed',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:999999,school:'phys',sourceId:p.id});p.gauge=100;combat.logs=[];const h0=e.hp;useUltimate();const bleedUlt={dmg:h0-e.hp,logs:combat.logs.join('|')};return {low,high,bleedUlt};})()`);
  assert(ultRes.low.dmg>ultRes.high.dmg*1.4,'«Палач»: ульта добивает цели ниже 50% HP (+60% урона)');
  assert(ultRes.bleedUlt.logs.includes('КРИТ') && ultRes.bleedUlt.logs.includes('Гильотинный удар'),'«Гильотинный удар» всегда критует по кровоточащей цели');
  ev('combat.allies[0].mechanics.ultTriggersBleedTick=true;');
  const ultTick=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.maxHp=100000;e.hp=90000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;p.gauge=100;e.dots.push({kind:'bleed',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:999999,school:'phys',sourceId:p.id});combat.logs=[];useUltimate();return combat.logs.join('|');})()`);
  assert(ultTick.includes('Кровотечения: −'),'«Легенда гильдии»: ульта мгновенно вызывает тик кровотечений');
  ev('combat.allies[0].mechanics.ultTriggersBleedTick=false;');
  w.Math.random=originalRandom;
 }
 {
  const dm=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;combat.currentTime=8000;p.mechanics.deathMarkExplodePct=1.5;p.mechanics.deathMarkSpreadMs=6000;const e2=JSON.parse(JSON.stringify(e));e2.id='dummy2';e2.name='Dummy 2';e2.hp=100000;e2.maxHp=100000;e2.dots=[];e2.debuffs=[];delete e2.mark;combat.enemies.push(e2);e.hp=1;e.mark={pct:0.15,expiresAt:99999,sourceId:p.id};const hp2=e2.hp;const pAtk=p.pAtk;combat.logs=[];handlePlayerKill(p,e);const out={dmg:hp2-e2.hp,expected:Math.max(1,Math.round(pAtk*1.5)),markPct:e2.mark&&e2.mark.pct,markExp:e2.mark&&e2.mark.expiresAt,logs:combat.logs.join('|')};combat.enemies.pop();p.mechanics.deathMarkExplodePct=0;p.mechanics.deathMarkSpreadMs=0;return out;})()`);
  assert(dm.dmg===dm.expected && dm.logs.includes('Печать смерти'),'«Печать смерти»: убийство меченой цели взрывается по остальным врагам на 150% Ф. атаки');
  assert(dm.markPct===0.15 && dm.markExp===16400,'«Печать смерти» вешает метку добычи на выживших (6 с ×1.4)');
 }
 {
  ev('combat.finished=false;combat.currentTime=0;combat.defenseReadyAt=0;combat.playerDefendUntil=0;combat.allies[0].hp=100;combat.allies[0].nextAttackCrit=false;combat.logs=[];');
  ev('useDefense();');
  assert(ev('combat.playerDefendReduction')===0.6 && ev('combat.allies[0].nextAttackCrit')===false && ev('combat.defenseReadyAt')===12000,'базовый «Теневой шаг»: −60% урона на 4 с, КД 12 с');
  ev('combat.currentTime=13000;combat.defenseReadyAt=0;combat.allies[0].mechanics.defEvasionBonus=0.5;combat.allies[0].mechanics.defEmpowerCrit=true;combat.allies[0].mechanics.defCdRedSec=3;combat.allies[0].nextAttackCrit=false;combat.logs=[];');
  ev('useDefense();');
  assert(ev('combat.playerDefendReduction')===0.6 && ev('combat.playerEvasionBonus')===0.5 && ev('combat.playerEvasionBonusUntil')===17000 && ev('combat.allies[0].nextAttackCrit')===true && ev('combat.defenseReadyAt')===22000,'«Исчезновение»: «Теневой шаг» даёт +50% уклонения, крит следующей атаки и КД 9 с');
  assert(ev('combat.logs.join("|")').includes('следующая атака — крит'),'лог защиты сообщает о гарантированном крите');
  ev('combat.allies[0].mechanics.defEvasionBonus=0;combat.allies[0].mechanics.defEmpowerCrit=false;combat.allies[0].mechanics.defCdRedSec=0;combat.playerDefendUntil=0;combat.playerEvasionBonusUntil=0;combat.allies[0].nextAttackCrit=false;combat.allies[0].hp=5000;');
 }
 {
  const res=ev('(()=>{const p=combat.allies[0];const e=combat.enemies[0];const cls=getClassDef();const d=calcDerivedStats(state.baseStats,state.equipped);e.hp=10000;e.maxHp=10000;return offlineFarmRotationDps(p,d,cls,e);})()');
  assert(res.dps>0 && res.lifesteal>0,'офлайн-фарм учитывает новые механики Охотника без ошибок');
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  const res=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];p.firstStrikeDone=true;p.nextAttackCrit=false;e.dots=[];e.debuffs=[];delete e.mark;e.finisherTriggered=true;e.maxHp=100000;e.hp=1;combat.currentTime=7000;p.gauge=100;state.skillCooldowns={hh_garrote:5000};combat.logs=[];useUltimate();return {hp:e.hp,gauge:p.gauge,cd:state.skillCooldowns.hh_garrote,logs:combat.logs.join('|')};})()`);
  assert(res.hp===0 && res.gauge===25 && res.cd===2000 && res.logs.includes('шкалы') && res.logs.includes('КД умений −3'),'«Палач»: убийство ультой возвращает 25 шкалы и сокращает КД умений на 3 с');
  ev('stopCombatTick();clearRespawnTimer();combat=null;');
  w.Math.random=originalRandom;
 }

 /* 5b. Ветка Браулер → Гладиатор: модалка, выбор, умения и EN */
 ev(`state=Object.assign(getDefaultState(),{created:true,nick:'GladTest',classId:'warrior',profession:'brawler',level:25,credits:1000,baseStats:{str:10,agi:10,end:10,int:3,wis:3,spr:3,luk:10}});
 state.quests.story6={status:'completed',ready:false};state.quests.ash5={status:'completed',ready:false};validateState();saveState();`);
 assert(ev('getCompatibleSecondProfessions().join(",")')==='gladiator' && ev('isSecondProfessionUnlocked()')===true,'для Браулера доступна ветка Гладиатора');
 w.showSecondProfessionChoiceModal();
 assert(w.document.getElementById('modal-backdrop').style.display==='flex' && w.document.querySelectorAll('#modal-body .profession-choice').length===1 && w.document.getElementById('modal-body').textContent.includes('Гладиатор') && w.document.getElementById('modal-body').textContent.includes('Владение парными мечами'),'модалка 2-й профессии показывает Гладиатора с парными мечами');
 w.closeModal();
 assert(w.chooseSecondProfession('gladiator')===true && ev('state.profession2')==='gladiator' && ev('getClassDef().title')==='Браулер → Гладиатор','выбран Гладиатор');
 assert(ev('getClassDef().ult.id')==='gl_whirlwind' && ev('getClassDef().defense.id')==='gl_iron_stance' && ev('getClassDef().active.length')===5 && ev('getClassDef().passive.length')===4,'титул, ульта, защита и набор умений Гладиатора применяются');
 assert(ev('state.skills.gl_double_slash')===1 && ev('state.skills.gl_pierce')===1 && ev('state.skills.glp_twin_swords')===1,'активки и парная пассивка Гладиатора открыты на 1 ур.');
 w.openCharacter();w.switchCharTab('skills');
 const glSkills=w.document.getElementById('char-pane-skills').textContent;
 assert(glSkills.includes('Гладиатор') && glSkills.includes('Двойной разрез') && glSkills.includes('Пробивающий выпад') && glSkills.includes('Владение парными мечами'),'вкладка умений показывает Гладиатора и его пассивку');
 w.setLang('en');w.openCharacter();w.switchCharTab('skills');
 const glEn=w.document.getElementById('char-pane-skills').textContent;
 assert(!cyr.test(glEn) && glEn.includes('Gladiator') && glEn.includes('Double Slash') && glEn.includes('Piercing Lunge') && glEn.includes('Twin Sword Mastery'),'вкладка умений Гладиатора на EN без кириллицы');
 w.setLang('ru');w.closeCharacter();
 ev('stopCombatTick();clearRespawnTimer();combat=null;');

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
