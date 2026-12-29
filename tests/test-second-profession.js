const {mountGame}=require('./lib/harness');
const {readGroup}=require('./lib/app-files');
function mount(legacy){
 return mountGame({beforeParse:w=>{if(legacy)w.localStorage.setItem('old_city_rpg_v5',JSON.stringify(legacy))}});
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;

/* 1. Данные 2-й профессии, 15 талантов, слоты и база HP */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 assert(ev('BASE_PARAMS.maxHp')===100 && ev('SAVE_VERSION')===11,'база HP 100 и версия сейва 11');
 assert(ev('Object.keys(SECOND_PROFESSIONS).join(",")')==='headhunter,gladiator,poacher','реализованы ветки Разбойник → Охотник за головами/Браконьер и Браулер → Гладиатор');
 assert(ev('SECOND_PROFESSIONS.headhunter.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.headhunter.requiresProfession')==='rogue'&&ev('SECOND_PROFESSIONS.headhunter.unlockLevel')===25,'Охотник за головами доступен только Разбойнику на 25 ур.');
 assert(ev('SECOND_PROFESSIONS.poacher.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.poacher.requiresProfession')==='rogue'&&ev('SECOND_PROFESSIONS.poacher.unlockLevel')===25,'Браконьер доступен только Разбойнику на 25 ур.');
 assert(ev('SECOND_PROFESSIONS.gladiator.baseClass')==='warrior'&&ev('SECOND_PROFESSIONS.gladiator.requiresProfession')==='brawler'&&ev('SECOND_PROFESSIONS.gladiator.unlockLevel')===25,'Гладиатор доступен только Браулеру на 25 ур.');
 assert(ev('TALENTS.length')===15&&ev('getTalentPool("gladiator").length')===15&&ev('getTalentPool("poacher").length')===15,'у Охотника, Гладиатора и Браконьера по 15 уникальных талантов');
 const ids=ev('TALENTS.map(t=>t.id)'),levels=ev('TALENTS.map(t=>t.unlockLevel)');
 assert(new Set(ids).size===15,'id талантов уникальны');
 const expectedLevels=[25,27,29,31,33,35,37,39,41,43,45,47,49,50,50];
 assert(JSON.stringify(levels)===JSON.stringify(expectedLevels),'таланты открываются на 25, 27, … 49 и ещё 2 на 50');
 assert(JSON.stringify(ev('getTalentPool("poacher").map(t=>t.unlockLevel)'))===JSON.stringify(expectedLevels) && new Set(ev('getTalentPool("poacher").map(t=>t.id)')).size===15,'у Браконьера 15 уникальных талантов на 25, 27, … 49 и ещё 2 на 50');
 assert(ev('TALENT_SLOT_LEVELS.join(",")')==='25,30,35,40,45,50','6 слотов талантов: 25/30/35/40/45/50');
 assert(ev('getTalentDef("hh_t_legend").unlockLevel')===50 && ev('getTalentPool("headhunter").length')===15 && ev('getTalentPool("knight").length')===0,'хелперы пула/поиска талантов работают');
 assert(ev('SECOND_PROFESSIONS.headhunter.active.map(s=>s.id).join(",")')==='hh_garrote,hh_mark,hh_ambush,hh_sentence','активки Охотника: Удавка, Метка, Засада, Приговор');
 assert(ev('SECOND_PROFESSIONS.headhunter.passive.map(p=>p.id).join(",")')==='hhp_bounty,hhp_predator,hhp_twin_daggers' && ev('SECOND_PROFESSIONS.headhunter.ult.id')==='hh_guillotine' && ev('SECOND_PROFESSIONS.headhunter.defense.id')==='hh_smoke','три пассивки (включая парные кинжалы), ульта и защита Охотника заданы');
 assert(ev('SECOND_PROFESSIONS.gladiator.passive.map(p=>p.id).join(",")')==='glp_twin_swords' && ev('SECOND_PROFESSIONS.gladiator.ult.id')==='gl_whirlwind' && ev('SECOND_PROFESSIONS.gladiator.defense.id')==='gl_iron_stance','пассивка парных мечей, ульта и защита Гладиатора заданы');
 assert(ev('SECOND_PROFESSIONS.headhunter.passive.find(p=>p.id==="hhp_twin_daggers").dualWieldTypes.join(",")')==='dagger' && ev('SECOND_PROFESSIONS.gladiator.passive.find(p=>p.id==="glp_twin_swords").dualWieldTypes.join(",")')==='sword','парные пассивки ограничены типом оружия (кинжалы/мечи)');
 assert(ev('SECOND_PROFESSIONS.poacher.active.map(s=>s.id).join(",")')==='po_aimed_shot,po_viper_sting,po_snare_trap,po_multishot','активки Браконьера: Прицельный выстрел, Укус гадюки, Капкан, Шквальный залп');
 assert(ev('SECOND_PROFESSIONS.poacher.passive.map(p=>p.id).join(",")')==='pop_bow_mastery,pop_venoms_trophies,pop_tracker_instinct' && ev('SECOND_PROFESSIONS.poacher.ult.id')==='po_lethal_arrow' && ev('SECOND_PROFESSIONS.poacher.defense.id')==='po_vault_smoke','три пассивки, ульта и защита Браконьера заданы');
 assert(ev('SECOND_PROFESSIONS.poacher.passive[0].bowMastery')===true && ev('SECOND_PROFESSIONS.poacher.passive[1].bowMastery')===undefined && ev('SECOND_PROFESSIONS.poacher.passive[2].bowMastery')===true,'пассивки Мастерство лука и Инстинкт следопыта привязаны к луку, Яды и трофеи — нет');
 assert(ev('PROFESSIONS.rogue.active.length')===2 && ev('PROFESSIONS.rogue.passive[0].id')==='prp_shadow' && ev('PROFESSIONS.rogue.active[1].bleedBonusPct')===0.25 && ev('PROFESSIONS.rogue.active[1].bleedRefundSkillId')==='pr_rupture','ветка Разбойника: 2 активки с кровотечением/комбо и пассивка');
 assert(ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_garrote").triggerBleedTick')===true && ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_sentence").consumeMark')===true && ev('SECOND_PROFESSIONS.headhunter.active.find(s=>s.id==="hh_ambush").alwaysCritVsMarked')===true,'активки Охотника переработаны под комбо (тик кровотечений, метка, крит по метке)');
 assert(ev('SECOND_PROFESSIONS.poacher.active.find(s=>s.id==="po_viper_sting").triggerPoisonTick')===true && ev('SECOND_PROFESSIONS.poacher.active.find(s=>s.id==="po_snare_trap").trapDurationMs')===8000 && ev('SECOND_PROFESSIONS.poacher.active.find(s=>s.id==="po_multishot").multiHits')===2 && ev('SECOND_PROFESSIONS.poacher.ult.alwaysCritVsPoisoned')===true && ev('SECOND_PROFESSIONS.poacher.ult.alwaysCritVsTrapped')===true,'активки и ульта Браконьера построены на яде, капкане и крите по ним');
 assert(ev('QUESTS.ash5.minLevel')===25 && ev('QUESTS.ash5.after')==='story6' && ev('QUESTS.ash5.goal.type')==='level' && ev('QUESTS.ash5.goal.level')===25 && ev('QUESTS.ash5.unlockProfession2')===true,'ash5 — таверн-квест 25 ур. после story6');
 {
  const data=JSON.parse(ev('JSON.stringify({rogueActive:PROFESSIONS.rogue.active,roguePassive:PROFESSIONS.rogue.passive,brawlerActive:PROFESSIONS.brawler.active,brawlerPassive:PROFESSIONS.brawler.passive,hhActive:SECOND_PROFESSIONS.headhunter.active,hhPassive:SECOND_PROFESSIONS.headhunter.passive,ult:SECOND_PROFESSIONS.headhunter.ult,defense:SECOND_PROFESSIONS.headhunter.defense,talents:SECOND_PROFESSIONS.headhunter.talents,glActive:SECOND_PROFESSIONS.gladiator.active,glPassive:SECOND_PROFESSIONS.gladiator.passive,glUlt:SECOND_PROFESSIONS.gladiator.ult,glDefense:SECOND_PROFESSIONS.gladiator.defense,glTalents:SECOND_PROFESSIONS.gladiator.talents,poActive:SECOND_PROFESSIONS.poacher.active,poPassive:SECOND_PROFESSIONS.poacher.passive,poUlt:SECOND_PROFESSIONS.poacher.ult,poDefense:SECOND_PROFESSIONS.poacher.defense,poTalents:SECOND_PROFESSIONS.poacher.talents})'));
  const meta=new Set(['id','name','icon','desc','baseClass','requiresProfession','unlockLevel','school','baseMult','perLvl','cd','timeMult','type','dot','debuff','mark','bonuses']);
  const fields=new Set();
  const collect=o=>{if(!o||typeof o!=='object')return;Object.keys(o).forEach(k=>{if(!meta.has(k))fields.add(k)});};
  data.rogueActive.forEach(collect);data.roguePassive.forEach(collect);data.brawlerActive.forEach(collect);data.brawlerPassive.forEach(collect);data.hhActive.forEach(collect);data.hhPassive.forEach(collect);data.talents.forEach(collect);collect(data.ult);collect(data.defense);
  data.glActive.forEach(collect);data.glPassive.forEach(collect);data.glTalents.forEach(collect);collect(data.glUlt);collect(data.glDefense);
  data.poActive.forEach(collect);data.poPassive.forEach(collect);data.poTalents.forEach(collect);collect(data.poUlt);collect(data.poDefense);
  const logic=['state','combat','game','ui'].map(g=>readGroup(g)).join('\n');
  const dead=[...fields].filter(k=>!new RegExp('\\b'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(logic));
  assert(fields.size>80 && dead.length===0,'все поля умений/пассивок/талантов Разбойника/Охотника/Браконьера и Браулера/Гладиатора реально читаются в коде'+(dead.length?': '+dead.join(', '):''));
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
 assert(ev('getCompatibleSecondProfessions().join(",")')==='headhunter,poacher','для Разбойника доступны Охотник за головами и Браконьер');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex' && w.document.getElementById('modal-title').textContent.includes('Выбор 2-й профессии') && w.document.querySelectorAll('#modal-body .profession-choice').length===2 && w.document.getElementById('modal-body').textContent.includes('Охотник за головами') && w.document.getElementById('modal-body').textContent.includes('Браконьер'),'сдача ash5 открывает модалку выбора 2-й профессии с Охотником и Браконьером');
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

 /* 5c. Ветка Разбойник → Браконьер: выбор, лук/яды/капканы, 15 талантов, EN и офлайн */
 ev(`state=Object.assign(getDefaultState(),{created:true,nick:'PoachTest',classId:'warrior',profession:'rogue',level:25,credits:1000,baseStats:{str:10,agi:10,end:10,int:3,wis:3,spr:3,luk:10}});
 state.quests.story6={status:'completed',ready:false};state.quests.ash5={status:'completed',ready:false};validateState();saveState();`);
 assert(ev('getCompatibleSecondProfessions().join(",")')==='headhunter,poacher' && ev('isSecondProfessionUnlocked()')===true,'для Разбойника доступны Охотник за головами и Браконьер');
 w.showSecondProfessionChoiceModal();
 const poModal=w.document.getElementById('modal-body');
 assert(w.document.getElementById('modal-backdrop').style.display==='flex' && w.document.querySelectorAll('#modal-body .profession-choice').length===2 && poModal.textContent.includes('Браконьер') && poModal.textContent.includes('Мастер лука и яда') && poModal.textContent.includes('Стрела Смерти') && poModal.textContent.includes('Отрыв и Дымовая завеса') && poModal.textContent.includes('Мастерство лука'),'модалка 2-й профессии показывает Браконьера с ультой, защитой и пассивками');
 w.closeModal();
 assert(w.chooseSecondProfession('poacher')===true && ev('state.profession2')==='poacher' && ev('getClassDef().title')==='Разбойник → Браконьер','выбран Браконьер');
 assert(ev('getClassDef().ult.id')==='po_lethal_arrow' && ev('getClassDef().defense.id')==='po_vault_smoke' && ev('getClassDef().active.length')===8 && ev('getClassDef().passive.length')===6,'титул, ульта, защита и набор умений Браконьера применяются');
 assert(ev('state.skills.po_aimed_shot')===1 && ev('state.skills.po_viper_sting')===1 && ev('state.skills.po_snare_trap')===1 && ev('state.skills.po_multishot')===1 && ev('state.skills.pop_bow_mastery')===1 && ev('state.skills.pop_venoms_trophies')===1 && ev('state.skills.pop_tracker_instinct')===1,'активки и все пассивки Браконьера открыты на 1 ур.');
 assert(ev('applySecondProfession("poacher")')===false && ev('state.profession2')==='poacher','2-я профессия необратима (Браконьер)');
 w.openCharacter();w.switchCharTab('skills');
 const poSkills=w.document.getElementById('char-pane-skills').textContent;
 assert(poSkills.includes('Браконьер') && ['Прицельный выстрел','Укус гадюки','Капкан','Шквальный залп'].every(s=>poSkills.includes(s)) && ['Мастерство лука','Яды и трофеи','Инстинкт следопыта'].every(s=>poSkills.includes(s)),'вкладка умений показывает Браконьера, 4 активки и 3 пассивки');
 w.openTalentPicker(0);
 assert(w.document.querySelectorAll('#modal-body .talent-pool-item').length===15 && w.document.getElementById('modal-body').textContent.includes('Первый выстрел') && !w.document.getElementById('modal-body').textContent.includes('Первая кровь'),'выбор талантов Браконьера показывает его 15 уникальных талантов');
 w.closeModal();
 w.setLang('en');w.openCharacter();w.switchCharTab('skills');
 const poEn=w.document.getElementById('char-pane-skills').textContent;
 assert(!cyr.test(poEn) && poEn.includes('Poacher') && ['Aimed Shot','Viper Sting','Snare Trap','Multishot'].every(s=>poEn.includes(s)) && ["Bow Mastery","Venoms and Trophies","Tracker's Instinct"].every(s=>poEn.includes(s)),'вкладка умений Браконьера на EN без кириллицы');
 w.setLang('ru');w.closeCharacter();
 {
  const poTrans=ev(`(()=>{const sp=SECOND_PROFESSIONS.poacher;const f=[sp.name,sp.role,sp.desc,sp.ult.name,sp.ult.desc,sp.defense.name,sp.defense.desc];for(const arr of [sp.active,sp.passive,sp.talents])for(const it of arr)f.push(it.name,it.desc);return f.map(s=>[s,RU_EN[s]||'']);})()`);
  assert(poTrans.length===51 && poTrans.every(p=>p[0]&&p[1]&&!cyr.test(p[1])),'все названия и описания Браконьера (умения, пассивки, 15 талантов) переведены на EN без кириллицы');
 }
 ev(`state=Object.assign(getDefaultState(),{created:true,nick:'Poach',classId:'warrior',profession:'rogue',profession2:'poacher',level:50,credits:5000,baseStats:{str:30,agi:30,end:20,int:3,wis:3,spr:3,luk:20}});
 state.quests.story6={status:'completed',ready:false};state.quests.ash5={status:'completed',ready:false};
 state.equipped.weapon1=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG.ng_136)));
 validateState();saveState();`);
 {
  const g=ev(`(()=>{for(const k of Object.keys(state.skills))state.skills[k]=0;
  for(const k of ['pop_bow_mastery','pop_venoms_trophies','pop_tracker_instinct'])state.skills[k]=10;
  const pick=d=>({pAtk:d.pAtk,critPower:d.critPower,critChance:d.critChance,atkSpd:d.atkSpd,hp:d.maxHp,lifesteal:d.lifesteal,drop:d.dropChanceMult,pAtkPct:d.pAtkPct,fs:d.mechanics.firstStrikeDmgPct,pd:d.mechanics.poisonedDmgPct,dd:d.mechanics.debuffedDmgPct,pow:d.mechanics.poisonPowerMult,dur:d.mechanics.poisonDurationMult,gauge:d.mechanics.poisonTickGauge});
  const passBow=pick(calcDerivedStats(state.baseStats,state.equipped));
  const bow=state.equipped.weapon1;state.equipped.weapon1=null;
  const passNoBow=pick(calcDerivedStats(state.baseStats,state.equipped));
  for(const k of ['pop_bow_mastery','pop_venoms_trophies','pop_tracker_instinct'])state.skills[k]=0;
  const baseNoBow=pick(calcDerivedStats(state.baseStats,state.equipped));
  state.equipped.weapon1=bow;
  const baseBow=pick(calcDerivedStats(state.baseStats,state.equipped));
  return {passBow,passNoBow,baseNoBow,baseBow};})()`);
  assert(Math.abs(g.passBow.fs-0.3)<1e-9 && Math.abs(g.passBow.pd-0.15)<1e-9 && Math.abs(g.passBow.dd-0.1)<1e-9 && Math.abs(g.passBow.pAtkPct-0.15)<1e-9,'«Мастерство лука» и «Инстинкт следопыта» с луком: +15% Ф. атаки, +30% первый удар, +15%/+10% по отравленным/ослабленным');
  assert(g.passNoBow.fs===0 && g.passNoBow.pd===0 && g.passNoBow.dd===0 && g.passNoBow.pAtkPct===0 && g.passNoBow.critPower===g.baseNoBow.critPower,'без лука бонусы Мастерства лука и Инстинкта следопыта отключены');
  assert(g.passBow.pAtk>g.baseBow.pAtk && g.passBow.critChance>g.baseBow.critChance && g.passBow.critPower>g.baseBow.critPower,'с луком растут Ф. атака, шанс и сила крита');
  assert(Math.abs(g.passBow.atkSpd/g.baseBow.atkSpd-1.1)<1e-9,'Инстинкт следопыта с луком даёт +10% скорости атаки на 10 ур.');
  assert(Math.abs(g.passNoBow.pow-1.5)<1e-9 && Math.abs(g.passNoBow.dur-1.4)<1e-9 && g.passNoBow.gauge===5 && Math.abs(g.passNoBow.lifesteal-0.04)<1e-9 && g.passNoBow.hp>g.baseNoBow.hp && g.passNoBow.drop>g.baseNoBow.drop,'«Яды и трофеи» работают без лука: яды ×1.5/×1.4, +5 шкалы за тик, вампиризм, HP и дроп');
 }
 const poSetup=(talents,opts)=>{
  opts=opts||{};
  const passives=opts.passives===undefined?0:opts.passives;
  ev(`stopCombatTick();clearRespawnTimer();combat=null;
  state.talents=${JSON.stringify(talents||[])};
  for(const k of Object.keys(state.skills))state.skills[k]=0;
  for(const k of ['po_aimed_shot','po_viper_sting','po_snare_trap','po_multishot'])state.skills[k]=10;
  for(const k of ['pop_bow_mastery','pop_venoms_trophies','pop_tracker_instinct'])state.skills[k]=${passives};
  state.skillCooldowns={};state.currentHp=99999;state.skillQueue=['po_aimed_shot','po_viper_sting','po_snare_trap','po_multishot'];
  saveState();startCombat('rat','forest');stopCombatTick();
  combat.playerNextActionAt=1e9;combat.enemies[0].nextActionAt=1e9;combat.currentTime=0;
  const e=combat.enemies[0],p=combat.allies[0];
  e.maxHp=100000;e.hp=100000;e.critResist=0;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=false;e.shield=0;
  p.maxHp=10000;p.hp=5000;p.shield=0;p.gauge=0;p.firstStrikeDone=true;p.nextAttackCrit=false;p.critRate=0;p.critPower=200;
  combat.defenseReadyAt=0;combat.playerDefendUntil=0;combat.playerEvasionBonus=0;combat.playerEvasionBonusUntil=0;combat.logs=[];`);
 };
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  poSetup([]);
  const b=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];
  const reset=()=>{e.hp=100000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=true;e.nextActionAt=1e9;p.nextAttackCrit=false;p.firstStrikeDone=true;p.gauge=0;combat.logs=[];combat.currentTime=0;};
  const sk=id=>getClassDef().active.find(s=>s.id===id);
  const run=id=>{reset();const s=sk(id);const h0=e.hp;executeSkillAction(p,s,10);return {loss:h0-e.hp,logs:combat.logs.join('|')};};
  const aimedFull=run('po_aimed_shot');
  reset();e.hp=90000;const h0a=e.hp;executeSkillAction(p,sk('po_aimed_shot'),10);const aimed90={loss:h0a-e.hp};
  reset();e.trap={expiresAt:99999};const h0t=e.hp;executeSkillAction(p,sk('po_aimed_shot'),10);const aimedTrapped={loss:h0t-e.hp};
  reset();const hv=e.hp;executeSkillAction(p,sk('po_viper_sting'),10);const viperFresh={loss:hv-e.hp,dot:e.dots[0]&&{dmg:e.dots[0].dmg,exp:e.dots[0].expiresAt,stacks:e.dots[0].stacks},logs:combat.logs.join('|')};
  reset();executeSkillAction(p,sk('po_viper_sting'),10);const exp0=e.dots[0].expiresAt;combat.currentTime=1000;const h0v=e.hp;combat.logs=[];executeSkillAction(p,sk('po_viper_sting'),10);const viperStack={tickLoss:h0v-e.hp,dot:e.dots[0]&&{dmg:e.dots[0].dmg,exp:e.dots[0].expiresAt,stacks:e.dots[0].stacks},exp0,dots:e.dots.length,logs:combat.logs.join('|')};
  reset();e.nextActionAt=4000;executeSkillAction(p,sk('po_snare_trap'),10);const deb=e.debuffs.find(d=>d.isTrapDebuff);const d0=calcDerivedStats(state.baseStats,state.equipped);const baseIv=getAttackIntervalMs(null,d0);const slowIv=getAttackIntervalMs(null,Object.assign({},d0,{trap:e.trap}));const snare={loss:100000-e.hp,trap:e.trap&&{expiresAt:e.trap.expiresAt,pDefPct:e.trap.pDefPct,slowPct:e.trap.slowPct,explodePct:e.trap.explodePct},deb:deb&&{stat:deb.stat,pct:deb.pct,expiresAt:deb.expiresAt,isTrapDebuff:deb.isTrapDebuff},next:e.nextActionAt,baseIv,slowIv,logs:combat.logs.join('|')};
  reset();executeSkillAction(p,sk('po_multishot'),10);const mlog=combat.logs.join('|');const multi={loss:100000-e.hp,nums:mlog.split('<strong>-').slice(1).map(s=>parseInt(s,10)),logs:mlog};
  reset();state.skillCooldowns={po_multishot:6000,po_viper_sting:5000};executeSkillAction(p,sk('po_multishot'),10);const cleanCds={cds:{...state.skillCooldowns},logs:combat.logs.join('|')};
  reset();e.dots.push({kind:'poison',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:99999,school:'phys',sourceId:p.id});state.skillCooldowns={po_multishot:6000,po_viper_sting:5000};executeSkillAction(p,sk('po_multishot'),10);const poisonCds={cds:{...state.skillCooldowns},logs:combat.logs.join('|')};
  reset();p.nextAttackCrit=true;state.skillCooldowns={po_multishot:6000,po_viper_sting:5000};executeSkillAction(p,sk('po_multishot'),10);const critCds={cds:{...state.skillCooldowns},logs:combat.logs.join('|')};
  return {aimedFull,aimed90,aimedTrapped,viperFresh,viperStack,snare,multi,cleanCds,poisonCds,critCds};})()`);
  assert(b.aimedFull.loss>b.aimed90.loss && b.aimedTrapped.loss>b.aimedFull.loss*1.3,'Прицельный выстрел: +30% по цели с полным HP и +35% по цели в капкане');
  assert(b.viperFresh.loss>0 && b.viperFresh.dot && b.viperFresh.dot.dmg>0 && b.viperFresh.dot.exp===6000 && b.viperFresh.dot.stacks===1 && b.viperFresh.logs.includes('Яд −'),'Укус гадюки: урон и яд на 6 с');
  assert(b.viperStack.dot.exp===b.viperStack.exp0+2000 && b.viperStack.tickLoss===b.viperFresh.loss+b.viperFresh.dot.dmg && b.viperStack.dots===1 && b.viperStack.logs.includes('Яд ускорен'),'Укус гадюки по отравленной цели: мгновенный тик яда и продление на 2 с');
  assert(b.snare.loss>0 && b.snare.trap && b.snare.trap.expiresAt===8000 && Math.abs(b.snare.trap.pDefPct-0.2)<1e-9 && Math.abs(b.snare.trap.slowPct-0.25)<1e-9 && b.snare.trap.explodePct===1 && b.snare.logs.includes('Капкан'),'Капкан: −20% Ф. защиты, −25% скорости атаки, взрыв 100%, 8 с');
  assert(b.snare.deb && b.snare.deb.isTrapDebuff && Math.abs(b.snare.deb.pct-0.2)<1e-9 && b.snare.deb.expiresAt===8000 && b.snare.next===5000 && Math.abs(b.snare.slowIv/b.snare.baseIv-1.25)<0.005,'Капкан сразу замедляет атаку цели и вешает дебафф Ф. защиты');
  assert(b.multi.nums.length===2 && b.multi.nums[0]>b.multi.nums[1] && Math.abs(b.multi.nums[1]/b.multi.nums[0]-0.8)<0.02 && b.multi.nums[0]+b.multi.nums[1]===b.multi.loss,'Шквальный залп: 2 стрелы, вторая 80% урона');
  assert(b.cleanCds.cds.po_viper_sting===5000 && b.cleanCds.cds.po_multishot===6000 && b.poisonCds.cds.po_viper_sting===4000 && b.poisonCds.cds.po_multishot===6000 && b.poisonCds.logs.includes('КД умений −1'),'Шквальный залп по отравленной цели сокращает КД других умений на 1 с');
  assert(b.critCds.cds.po_viper_sting===4000 && b.critCds.cds.po_multishot===6000 && b.critCds.logs.includes('КД умений −1'),'Шквальный залп с критом сокращает КД других умений на 1 с');
  const df=ev(`(()=>{const p=combat.allies[0];combat.currentTime=0;combat.defenseReadyAt=0;combat.playerEvasionBonus=0;combat.playerEvasionBonusUntil=0;p.nextAttackCrit=false;combat.logs=[];useDefense();return {red:combat.playerDefendReduction,ev:combat.playerEvasionBonus,until:combat.playerEvasionBonusUntil,cd:combat.defenseReadyAt,nc:p.nextAttackCrit,logs:combat.logs.join('|')};})()`);
  assert(df.red===0.55 && df.ev===0.25 && df.until===4000 && df.cd===12000 && df.nc===true && df.logs.includes('следующая атака — крит'),'Отрыв и Дымовая завеса: −55% урона, +25% уклонения, гарантированный крит следующего выстрела, КД 12 с');
  const ult=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const reset=()=>{e.hp=60000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=true;p.gauge=100;p.nextAttackCrit=false;p.critRate=0;combat.logs=[];};
  const run=(hp,dots,trap)=>{reset();e.hp=hp;e.dots=dots||[];if(trap)e.trap={expiresAt:99999,sourceId:p.id,sourceName:p.name,pDefPct:0.2,slowPct:0.25,explodePct:1};const h0=e.hp;useUltimate();return {loss:h0-e.hp,logs:combat.logs.join('|'),trapAfter:!!e.trap};};
  const poison=[{kind:'poison',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:999999,school:'phys',sourceId:p.id}];
  return {high:run(80000),mid:run(60000),low:run(20000),poison:run(60000,poison),trap:run(60000,[],true)};})()`);
  assert(ult.high.loss>ult.mid.loss*1.4 && ult.low.loss>ult.mid.loss*1.4,'Стрела Смерти: +50% по цели выше 70% HP и добивание ниже 35% HP');
  assert(ult.poison.logs.includes('КРИТ') && ult.poison.loss>ult.mid.loss*1.5,'Стрела Смерти всегда критует по отравленной цели');
  assert(ult.trap.loss>ult.poison.loss && ult.trap.trapAfter===false && ult.trap.logs.includes('Взрыв капкана'),'Стрела Смерти всегда критует по цели в капкане и взрывает капкан');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  poSetup([],{passives:10});
  const pass=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];
  const reset=()=>{e.hp=100000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=true;p.nextAttackCrit=false;p.firstStrikeDone=true;p.gauge=0;combat.logs=[];combat.currentTime=0;};
  reset();const viper=getClassDef().active.find(s=>s.id==='po_viper_sting');applySkillOnHit(p,e,viper,10,'phys');
  const dot={dmg:e.dots[0].dmg,exp:e.dots[0].expiresAt};const expected=Math.max(1,Math.round(p.pAtk*(0.22+9*0.022)*p.dotPower*p.mechanics.poisonPowerMult));
  const h0=e.hp;combat.currentTime=1000;tickCombatEffects();const tickLoss=h0-e.hp,gauge=p.gauge;
  reset();const rClean=resolveStrike(p,e,false,{mult:1}).dmg;
  reset();e.dots.push({kind:'poison',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:99999,expiresAt:99999,school:'phys',sourceId:p.id});const rPoison=resolveStrike(p,e,false,{mult:1}).dmg;
  reset();e.debuffs.push({stat:'pDef',pct:0,expiresAt:99999,sourceId:p.id});const rDebuff=resolveStrike(p,e,false,{mult:1}).dmg;
  return {dot,expected,tickLoss,gauge,rClean,rPoison,rDebuff,mech:{fs:p.mechanics.firstStrikeDmgPct,pow:p.mechanics.poisonPowerMult,dur:p.mechanics.poisonDurationMult,pg:p.mechanics.poisonTickGauge,pd:p.mechanics.poisonedDmgPct,dd:p.mechanics.debuffedDmgPct}};})()`);
  assert(pass.mech.fs>0.29 && pass.mech.pow===1.5 && pass.mech.dur===1.4 && pass.mech.pg===5 && pass.mech.pd===0.15 && pass.mech.dd===0.1,'пассивки Браконьера на 10 ур.: первый выстрел, яды, урон по отравленным/ослабленным');
  assert(pass.dot.dmg===pass.expected && pass.dot.exp===8400 && pass.tickLoss===pass.dot.dmg && pass.gauge===5,'Укус гадюки с пассивками: усиленный яд 8.4 с, тик лечит шкалу +5');
  assert(Math.abs(pass.rPoison/pass.rClean-1.15)<0.01 && Math.abs(pass.rDebuff/pass.rClean-1.1)<0.01,'урон по отравленным +15% и по ослабленным +10%');
  w.Math.random=originalRandom;
 }
 {
  const originalRandom=w.Math.random;
  w.Math.random=()=>0.999;
  poSetup(['po_t_firstdraw']);
  const fd=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];e.finisherTriggered=true;p.firstStrikeDone=false;p.nextAttackCrit=false;p.critRate=0;combat.logs=[];const r=resolveStrike(p,e,false,{mult:1});const d=e.dots.find(x=>x.kind==='poison');return {isCrit:r.isCrit,dot:d&&{dmg:d.dmg,exp:d.expiresAt},expected:Math.max(1,Math.round(p.pAtk*0.2*p.dotPower*p.mechanics.poisonPowerMult)),first:p.firstStrikeDone,mechCrit:p.mechanics.firstStrikeCrit};})()`);
  assert(fd.isCrit===true && fd.first===true && fd.mechCrit===true && fd.dot && fd.dot.exp===4000 && fd.dot.dmg===fd.expected,'«Первый выстрел»: первый удар в бою критует и отравляет на 4 с');
  poSetup(['po_t_virulent']);
  const vr=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.dots=[];combat.currentTime=0;const sk=getClassDef().active.find(s=>s.id==='po_viper_sting');const out=[];for(let i=0;i<4;i++){e.hp=100000;applySkillOnHit(p,e,sk,10,'phys');const d=e.dots.find(x=>x.kind==='poison');out.push({dmg:d.dmg,stacks:d.stacks,exp:d.expiresAt});}return out;})()`);
  assert(vr.map(x=>x.stacks).join(',')==='1,2,3,3' && vr[1].dmg===Math.round(vr[0].dmg*1.18) && vr[2].dmg===Math.round(vr[0].dmg*1.36) && vr[3].dmg===vr[2].dmg && vr.map(x=>x.exp).join(',')==='6000,8000,10000,12000','«Едкий яд»: +18% за стак до 3 стаков');
  poSetup(['po_t_trapper']);
  const tr=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.nextActionAt=4000;combat.currentTime=0;const sk=getClassDef().active.find(s=>s.id==='po_snare_trap');applySkillOnHit(p,e,sk,10,'phys');const trap={...e.trap};const deb=e.debuffs.find(d=>d.isTrapDebuff);const next=e.nextActionAt;const d0=calcDerivedStats(state.baseStats,state.equipped);const baseIv=getAttackIntervalMs(null,d0);const slowIv=getAttackIntervalMs(null,Object.assign({},d0,{trap:e.trap}));combat.currentTime=100;combat.logs=[];resolveStrike(p,e,false,{mult:1});const log=combat.logs.join('|');const part=log.split('Взрыв капкана: ')[1]||'';const blast=parseInt(part.split('-')[1],10);return {trap,deb:{pct:deb&&deb.pct},next,baseIv,slowIv,blast,expectedBlast:Math.max(1,Math.round(p.pAtk*1.3)),trapAfter:!!e.trap,log};})()`);
  assert(Math.abs(tr.trap.pDefPct-0.3)<1e-9 && Math.abs(tr.trap.slowPct-0.35)<1e-9 && Math.abs(tr.trap.explodePct-1.3)<1e-9 && Math.abs(tr.deb.pct-0.3)<1e-9 && tr.next===5400 && Math.abs(tr.slowIv/tr.baseIv-1.35)<0.005,'«Мастер ловушек»: капкан −30% защиты, −35% скорости атаки, взрыв +30%');
  assert(tr.blast===tr.expectedBlast && tr.trapAfter===false && tr.log.includes('Взрыв капкана'),'«Мастер ловушек»: повторный удар взрывает капкан на 130% Ф. атаки');
  poSetup(['po_t_crittrap']);
  const ct=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];combat.currentTime=0;const sk=getClassDef().active.find(s=>s.id==='po_snare_trap');applySkillOnHit(p,e,sk,10,'phys');p.nextAttackCrit=true;p.critRate=0;combat.logs=[];const r=resolveStrike(p,e,false,{mult:1});const log=combat.logs.join('|');const part=log.split('Взрыв капкана: ')[1]||'';const blast=parseInt(part.split('-')[1],10);return {isCrit:r.isCrit,blast,expectedBlast:Math.max(1,Math.round(p.pAtk*1.6)),log,trapAfter:!!e.trap};})()`);
  assert(ct.isCrit===true && ct.blast===ct.expectedBlast && ct.trapAfter===false && ct.log.includes('Взрыв капкана'),'«Взрывной капкан»: крит по цели в капкане вызывает дополнительный взрыв на 60% Ф. атаки');
  poSetup(['po_t_smoke']);
  const sm=ev(`(()=>{const p=combat.allies[0];combat.currentTime=0;combat.defenseReadyAt=0;combat.playerEvasionBonus=0;p.nextAttackCrit=false;combat.logs=[];useDefense();return {red:combat.playerDefendReduction,ev:combat.playerEvasionBonus,until:combat.playerEvasionBonusUntil,cd:combat.defenseReadyAt,nc:p.nextAttackCrit,logs:combat.logs.join('|')};})()`);
  assert(sm.red===0.55 && Math.abs(sm.ev-0.45)<1e-9 && sm.until===4000 && sm.cd===10000 && sm.nc===true && sm.logs.includes('45%'),'«Плотная завеса»: защита даёт +20% уклонения (итого 45%) и КД 10 с');
  poSetup(['po_t_arrowstorm']);
  const ar=ev(`(()=>{const p=combat.allies[0];const sk=getClassDef().active.find(s=>s.id==='po_multishot');state.skillCooldowns={};startSkillCooldown(sk,p);const cd=state.skillCooldowns.po_multishot;state.skillCooldowns={};combat.logs=[];executeSkillAction(p,sk,10);const log=combat.logs.join('|');return {cd,nums:log.split('<strong>-').slice(1).map(s=>parseInt(s,10)),extra:p.mechanics.multishotExtraHit,cdRed:p.mechanics.multishotCdRedSec};})()`);
  assert(ar.cd===4500 && ar.extra===true && ar.cdRed===1.5 && ar.nums.length===3 && ar.nums[0]>ar.nums[1] && ar.nums[1]===ar.nums[2],'«Град стрел»: третья стрела в залпе и КД «Шквального залпа» 4.5 с');
  poSetup(['po_t_toxicburst']);
  const tb=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const sk=getClassDef().active.find(s=>s.id==='po_viper_sting');applySkillOnHit(p,e,sk,10,'phys');const e2=JSON.parse(JSON.stringify(e));e2.id='dummy2';e2.name='Dummy 2';e2.hp=100000;e2.maxHp=100000;e2.dots=[];e2.debuffs=[];delete e2.trap;combat.enemies.push(e2);combat.logs=[];handlePlayerKill(p,e);const out={loss:100000-e2.hp,expected:Math.max(1,Math.round(p.pAtk*1.2)),dot:e2.dots[0]&&{dmg:e2.dots[0].dmg,exp:e2.dots[0].expiresAt,kind:e2.dots[0].kind},expectedDot:Math.max(1,Math.round(p.pAtk*0.2*p.dotPower*p.mechanics.poisonPowerMult)),log:combat.logs.join('|')};combat.enemies.pop();return out;})()`);
  assert(tb.loss===tb.expected && tb.log.includes('Токсичный взрыв') && tb.dot && tb.dot.kind==='poison' && tb.dot.dmg===tb.expectedDot && tb.dot.exp===4000,'«Токсичный взрыв»: убийство отравленного врага бьёт по остальным на 120% и вешает яд на 4 с');
  w.Math.random=()=>0.5;
  poSetup(['po_t_venomfang']);
  const vf=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const sk=getClassDef().active.find(s=>s.id==='po_viper_sting');applySkillOnHit(p,e,sk,10,'phys');const d=e.dots[0];p.hp=9900;p.shield=0;p.gauge=0;p.critRate=1000;combat.currentTime=1000;combat.logs=[];const h0=e.hp,php0=p.hp;tickCombatEffects();return {loss:h0-e.hp,dotDmg:d.dmg,power:p.critPower,heal:p.hp-php0,expHeal:Math.round(p.maxHp*0.01*(p.healingEff||1)),gauge:p.gauge,log:combat.logs.join('|'),canCrit:p.mechanics.poisonCanCrit};})()`);
  assert(vf.canCrit===true && vf.loss===Math.round(vf.dotDmg*vf.power/100) && vf.heal===vf.expHeal && vf.gauge===3 && vf.log.includes('КРИТ'),'«Ядовитый клык»: тик яда критует, лечит 1% HP и даёт +3 шкалы');
  w.Math.random=()=>0.999;
  poSetup(['po_t_deadeye']);
  const de=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const viper=getClassDef().active.find(s=>s.id==='po_viper_sting');applySkillOnHit(p,e,viper,10,'phys');p.gauge=0;p.critRate=0;p.nextAttackCrit=true;state.skillCooldowns={po_viper_sting:5000,po_multishot:5000};combat.logs=[];const r=resolveStrike(p,e,false,{mult:1});const poisoned={isCrit:r.isCrit,gauge:p.gauge,cds:{...state.skillCooldowns}};e.dots=[];e.trap={expiresAt:99999,sourceId:p.id,sourceName:p.name,pDefPct:0.2,slowPct:0.25,explodePct:1};p.gauge=0;p.nextAttackCrit=true;state.skillCooldowns={po_viper_sting:5000,po_multishot:5000};resolveStrike(p,e,false,{mult:1});const trapped={gauge:p.gauge,cds:{...state.skillCooldowns}};return {poisoned,trapped};})()`);
  assert(de.poisoned.isCrit===true && de.poisoned.gauge===3 && de.poisoned.cds.po_viper_sting===3500 && de.poisoned.cds.po_multishot===3500 && de.trapped.gauge===3 && de.trapped.cds.po_viper_sting===3500 && de.trapped.cds.po_multishot===3500,'«Хладнокровие»: крит −1.5 с КД умений и +3 шкалы по отравленной/в капкане цели');
  w.Math.random=()=>0.5;
  poSetup(['po_t_survivalist']);
  const sv=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=100000;e.dots=[];e.debuffs=[];delete e.trap;p.hp=9900;p.shield=0;p.nextAttackCrit=false;p.critRate=1000;combat.logs=[];const r=resolveStrike(p,e,false,{mult:1});const out={isCrit:r.isCrit,hp:p.hp,max:p.maxHp,shield:p.shield,mechShield:p.mechanics.overhealShieldPct,critHeal:p.mechanics.critHealPct};applyHealing(p,99999);out.capShield=p.shield;out.capExpected=Math.round(p.maxHp*0.15);return out;})()`);
  assert(sv.isCrit===true && sv.hp===sv.max && sv.shield===100 && sv.mechShield===0.15 && sv.critHeal===0.02 && sv.capShield===1500 && sv.capShield===sv.capExpected,'«Живучесть»: крит лечит 2% HP, избыток лечения — в щит до 15% HP');
  w.Math.random=()=>0.999;
  poSetup(['po_t_executioner']);
  const ex=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const run=(hp,cds)=>{e.hp=hp;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=true;p.gauge=100;p.nextAttackCrit=false;p.critRate=0;if(cds)state.skillCooldowns={po_viper_sting:5000,po_multishot:5000};combat.logs=[];const h0=e.hp;useUltimate();return {loss:h0-e.hp,logs:combat.logs.join('|'),gauge:p.gauge,cds:{...state.skillCooldowns}};};const low=run(45000),high=run(55000);return {low,high,kill:run(1,true)};})()`);
  assert(ex.low.loss>ex.high.loss*1.4 && ex.kill.gauge===20 && ex.kill.cds.po_viper_sting===3000 && ex.kill.cds.po_multishot===3000 && ex.kill.logs.includes('+20 шкалы') && ex.kill.logs.includes('КД умений −2'),'«Добивающий выстрел»: ульта добивает ниже 50% HP, за убийство +20 шкалы и −2 с КД');
  poSetup(['po_t_deathtrap']);
  const dt=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=36000;e.maxHp=100000;e.dots=[];e.debuffs=[];delete e.trap;e.finisherTriggered=false;combat.currentTime=1000;p.critRate=0;p.nextAttackCrit=false;combat.logs=[];const hp0=e.hp;const r=resolveStrike(p,e,false,{mult:50});const trap=e.trap&&{exp:e.trap.expiresAt,pDef:e.trap.pDefPct,slow:e.trap.slowPct,explode:e.trap.explodePct};const deb=e.debuffs.find(d=>d.isTrapDebuff);const fin=e.finisherTriggered;const r2=applyFinisherIfNeeded(p,e);return {hp0,hp:e.hp,dmg:r.dmg,trap,deb:deb&&{pct:deb.pct,exp:deb.expiresAt},fin,r2};})()`);
  assert(dt.hp<35000 && dt.hp>0 && dt.fin===true && dt.r2==='' && dt.trap && dt.trap.exp===7000 && Math.abs(dt.trap.pDef-0.2)<1e-9 && Math.abs(dt.trap.slow-0.25)<1e-9 && dt.trap.explode===1 && dt.deb && Math.abs(dt.deb.pct-0.2)<1e-9 && dt.deb.exp===7000,'«Роковой капкан»: цель ниже 35% HP один раз попадает в капкан на 6 с');
  poSetup(['po_t_killchain']);
  const kc=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];e.hp=1;e.dots=[];e.debuffs=[];delete e.trap;p.gauge=0;p.nextAttackCrit=false;p.critRate=0;state.skillCooldowns={po_viper_sting:5000,po_multishot:5000};combat.logs=[];resolveStrike(p,e,false,{mult:1});return {gauge:p.gauge,cds:{...state.skillCooldowns},nextCrit:p.nextAttackCrit};})()`);
  assert(kc.gauge===15 && kc.cds.po_viper_sting===2000 && kc.cds.po_multishot===2000 && kc.nextCrit===true,'«Цепь убийств»: убийство даёт +15 шкалы, −3 с КД и крит следующей атаки');
  w.Math.random=()=>0.999;
  poSetup(['po_t_lethal']);
  const le=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];const poison=[{kind:'poison',dmg:100,baseDmg:100,stacks:1,intervalMs:1000,nextTickAt:999999,expiresAt:999999,school:'phys',sourceId:p.id}];const run=(dots,trap)=>{e.hp=60000;e.maxHp=100000;e.dots=dots||[];e.debuffs=[];delete e.trap;if(trap)e.trap={expiresAt:99999,sourceId:p.id,sourceName:p.name,pDefPct:0.2,slowPct:0.25,explodePct:1};e.finisherTriggered=true;p.gauge=100;p.critRate=0;p.nextAttackCrit=true;state.skillCooldowns={po_viper_sting:5000,po_multishot:5000};combat.logs=[];const h0=e.hp;useUltimate();return {loss:h0-e.hp,logs:combat.logs.join('|'),cds:{...state.skillCooldowns}};};return {clean:run([]),poisoned:run(poison),trapped:run([],true)};})()`);
  assert(Math.abs(le.poisoned.loss-le.clean.loss*1.3)<1.5 && le.trapped.loss>le.poisoned.loss && le.poisoned.cds.po_viper_sting===3000 && le.poisoned.cds.po_multishot===3000 && le.poisoned.logs.includes('КД умений −2') && le.clean.logs.includes('КД умений −2'),'«Смертельный выстрел»: +30% по отравленным/в капкане и −2 с КД за крит ульты');
  poSetup(['po_t_legend']);
  const lg=ev(`(()=>{const p=combat.allies[0],e=combat.enemies[0];combat.currentTime=0;const viper=getClassDef().active.find(s=>s.id==='po_viper_sting');applySkillOnHit(p,e,viper,10,'phys');const exp=e.dots[0].expiresAt;const dmg=e.dots[0].dmg;e.dots=[];p.gauge=0;const snare=getClassDef().active.find(s=>s.id==='po_snare_trap');applySkillOnHit(p,e,snare,10,'phys');const trap={exp:e.trap.expiresAt,explode:e.trap.explodePct,pDef:e.trap.pDefPct,slow:e.trap.slowPct};e.dots=[];e.debuffs=[];delete e.trap;combat.currentTime=0;applySkillOnHit(p,e,viper,10,'phys');p.gauge=0;combat.currentTime=1000;const h0=e.hp;tickCombatEffects();return {exp,dmg,trap,tickGauge:p.gauge,tickLoss:h0-e.hp,mech:{pd:p.mechanics.poisonDurationMult,td:p.mechanics.trapDurationMult,ex:p.mechanics.trapExplodeBonusPct,pg:p.mechanics.poisonTickGauge}};})()`);
  assert(lg.exp===9000 && lg.trap.exp===12000 && Math.abs(lg.trap.explode-1.5)<1e-9 && Math.abs(lg.trap.pDef-0.2)<1e-9 && Math.abs(lg.trap.slow-0.25)<1e-9 && lg.tickGauge===2 && lg.tickLoss===lg.dmg && lg.mech.pd===1.5 && lg.mech.td===1.5 && lg.mech.ex===0.5 && lg.mech.pg===2,'«Легенда лесов»: яд и капкан ×1.5 по длительности, взрыв +50%, тик яда +2 шкалы');
  w.Math.random=originalRandom;
 }
 {
  poSetup(['po_t_virulent','po_t_trapper','po_t_venomfang','po_t_legend','po_t_toxicburst','po_t_arrowstorm'],{passives:10});
  const off=ev(`(()=>{const p=combat.allies[0];const d=calcDerivedStats(state.baseStats,state.equipped);const cls=getClassDef();const e=combat.enemies[0];e.hp=100000;e.maxHp=100000;return offlineFarmRotationDps(p,d,cls,e);})()`);
  assert(off.dps>0 && off.lifesteal>0 && isFinite(off.dps),'офлайн-фарм учитывает ротацию Браконьера (яд, капканы, таланты) без ошибок');
 }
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
