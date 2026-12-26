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
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
const ZONES=['dragon_cliffs','lost_temple','frost_bastion','dark_cathedral','sky_fortress','halls_of_ancients'];
const RANGES={dragon_cliffs:[31,35],lost_temple:[34,38],frost_bastion:[36,40],dark_cathedral:[41,45],sky_fortress:[44,48],halls_of_ancients:[47,50]};
const GRADES={dragon_cliffs:'C',lost_temple:'C',frost_bastion:'C',dark_cathedral:'B',sky_fortress:'B',halls_of_ancients:'B'};
const MECH={dragon_cliffs:'dragon_breath',lost_temple:'temple_sigils',frost_bastion:'frost_armor',dark_cathedral:'abyss_rift',sky_fortress:'sky_storm',halls_of_ancients:'ancient_wrath'};
const FIRST_LEVEL={dragon_cliffs:31,lost_temple:34,frost_bastion:36,dark_cathedral:41,sky_fortress:44,halls_of_ancients:47};
const QUEST_COUNTS={dragon_cliffs:5,lost_temple:5,frost_bastion:5,dark_cathedral:5,sky_fortress:5,halls_of_ancients:6};

/* 1. Данные зон 31–50, рост сложности, боссы, механики, квесты и i18n */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 assert(ev('Object.keys(HUNT_ZONES).join(",")')==='forest,gnoll_camp,ruins,swamps,flooded_mines,smugglers_bay,ash_graveyard,dragon_cliffs,lost_temple,frost_bastion,dark_cathedral,sky_fortress,halls_of_ancients','HUNT_ZONES покрывают уровни 1–50: 13 зон');
 const statRows=[];
 for(const zid of ZONES){
  const z=ev(`HUNT_ZONES.${zid}`);
  assert(z&&z.nameRu&&z.nameEn&&z.descRu&&z.descEn&&z.minLevel===RANGES[zid][0]&&z.maxLevel===RANGES[zid][1],'зона '+zid+': название/описание и уровни '+RANGES[zid].join('–'));
  assert(ev(`ZONE_GRADES.${zid}`)===GRADES[zid],'зона '+zid+': грейд '+GRADES[zid]);
  const reg=z.enemies.filter(e=>!e.isBoss),bosses=z.enemies.filter(e=>e.isBoss);
  assert(reg.length===4&&bosses.length===1&&bosses[0].level===z.maxLevel&&bosses[0].bossMechanic===true,'зона '+zid+': 4 обычных моба и босс на '+z.maxLevel+' уровне');
  assert(reg.every(e=>e.level>=z.minLevel&&e.level<=z.maxLevel&&e.xp===Math.round(ev('baseXp('+e.level+')')*ev('ARCHETYPES.'+e.archetype+'.xpMult'))),'зона '+zid+': уровни и XP обычных мобов по формуле');
  const boss=bosses[0];
  assert(boss.mechanic.id===MECH[zid]&&boss.mechanic.name&&boss.mechanic.icon,'зона '+zid+': босс '+boss.id+' с механикой '+MECH[zid]);
  if(zid==='halls_of_ancients')assert(boss.id==='ancient_guardian'&&boss.bossGrade==='A','Чертоги Древних: финальный босс ancient_guardian 50 ур. с bossGrade A');
  else assert(!boss.bossGrade,'зона '+zid+': босс грейда зоны '+GRADES[zid]);
  assert(z.enemies.every(e=>(e.mechanic?['startRu','startEn','missRu','missEn','hitRu','hitEn','tapRu','tapEn','descRu','descEn']:[]).every(k=>typeof e.mechanic[k]==='string'&&e.mechanic[k].length>0)),'зона '+zid+': у механики босса все RU/EN-тексты');
  const avgHp=Math.round(reg.reduce((s,e)=>s+e.hp,0)/reg.length),avgAtk=Math.round(reg.reduce((s,e)=>s+e.pAtk,0)/reg.length);
  statRows.push({zid,bossHp:boss.hp,bossXp:boss.xp,bossAtk:boss.pAtk,bossDef:boss.pDef,avgHp,avgAtk});
 }
 assert(statRows.every((r,i)=>!i||(r.avgHp>statRows[i-1].avgHp&&r.avgAtk>statRows[i-1].avgAtk)),'средние HP и атака обычных мобов растут от зоны к зоне');
 assert(statRows.every((r,i)=>!i||(r.bossHp>statRows[i-1].bossHp&&r.bossXp>statRows[i-1].bossXp&&r.bossAtk>statRows[i-1].bossAtk&&r.bossDef>statRows[i-1].bossDef)),'HP/XP/атака/защита боссов растут от зоны к зоне');

 let prevBossReward=null;
 for(const zid of ZONES){
  const qids=ev(`Object.keys(QUESTS).filter(q=>getQuestZoneId(q)==='${zid}')`);
  assert(qids.length===QUEST_COUNTS[zid],'зона '+zid+': '+QUEST_COUNTS[zid]+' квестов');
  const first=ev(`QUESTS.${qids[0]}`);
  assert(first.minLevel===FIRST_LEVEL[zid],'зона '+zid+': первый квест доступен с '+FIRST_LEVEL[zid]+' уровня');
  const rep=qids.find(q=>ev(`!!QUESTS.${q}.repeatable`));
  assert(rep&&ev(`QUESTS.${rep}.goal.type`)==='kill_any'&&ev(`QUESTS.${rep}.goal.zone`)===zid&&ev(`QUESTS.${rep}.goal.count`)>=3,'зона '+zid+': повторяемое задание kill_any по зоне требует несколько убийств');
  const chain=qids.filter(q=>q!==rep);
  assert(chain.every((q,i)=>i===0?ev(`QUESTS.${q}.minLevel`)===FIRST_LEVEL[zid]:ev(`QUESTS.${q}.after`)===chain[i-1]),'зона '+zid+': цепочка квестов выстроена по after');
  const bossQuest=chain[chain.length-1];
  const reward=ev(`QUESTS.${bossQuest}.reward`);
  if(prevBossReward)assert(reward.credits>prevBossReward.credits&&reward.xp>prevBossReward.xp,'зона '+zid+': награда босс-квеста растёт ('+reward.credits+' зол. / '+reward.xp+' XP)');
  prevBossReward=reward;
  assert(ev(`HUNT_ZONES.${zid}.npc&&!!HUNT_ZONES.${zid}.npc.nameRu&&!!HUNT_ZONES.${zid}.npc.nameEn&&!!HUNT_ZONES.${zid}.npc.roleEn&&!!HUNT_ZONES.${zid}.npc.descEn`),'зона '+zid+': НПС-квестодатель с RU/EN-полями');
 }
 assert(ev('QUESTS.halls5.minLevel')===50&&ev('QUESTS.halls5.goal.enemyId')==='ancient_guardian','финальный квест halls5 требует 50 уровень и убийство ancient_guardian');
 assert(ev('QUESTS.halls4.reward.scrolls.some(s=>s.id==="scroll_a_armor")&&QUESTS.halls5.reward.scrolls.some(s=>s.id==="scroll_a_armor")&&QUESTS.halls_rep.reward.scrolls.some(s=>s.id==="scroll_a_armor")'),'квесты Чертогов Древних дают A-свитки');
 const reps=ev('Object.keys(QUESTS).filter(q=>q.endsWith("_rep")).map(q=>QUESTS[q].goal.count)');
 assert(reps.length===12&&reps.every((n,i)=>n>=3&&(i===0||n>reps[i-1])),'счётчики всех 12 повторяемых квестов растут 3→15 и требуют больше одного убийства: '+reps.join('/'));

 /* EN: все новые данные и квесты без кириллицы */
 w.setLang('en');
 const bad=ev(`(function(){
  const cyr=${cyr.toString()};const bad=[];
  const zs=${JSON.stringify(ZONES)};
  zs.forEach(zid=>{
   const z=HUNT_ZONES[zid];
   [tr(z.nameRu),tr(z.descRu),z.npc.nameEn,z.npc.roleEn,z.npc.descEn].forEach(t=>{if(!t||cyr.test(t))bad.push(zid+':zone:'+t)});
   z.enemies.forEach(e=>{
    [tr(e.name),tr(e.classLabel)].forEach(t=>{if(!t||cyr.test(t))bad.push(zid+':'+e.id+':'+t)});
    if(e.mechanic)Object.keys(e.mechanic).filter(k=>/En$/.test(k)).forEach(k=>{const t=e.mechanic[k];if(typeof t!=='string'||cyr.test(t))bad.push(zid+':'+e.id+':mech.'+k+':'+t)});
   });
   Object.keys(QUESTS).filter(q=>getQuestZoneId(q)===zid).forEach(q=>{[tr(QUESTS[q].name),tr(QUESTS[q].desc)].forEach(t=>{if(!t||cyr.test(t))bad.push(q+':'+t)})});
  });
  return bad;
 })()`);
 assert(bad.length===0,'EN: зоны 31–50, мобы, классы, механики, квесты и НПС переведены без кириллицы'+(bad.length?' ('+bad.slice(0,4).join(' | ')+')':''));
 w.setLang('ru');

 /* Счётчик убийств, шаг офлайн-фарма и миграция старых сейвов */
 ev("state.quests.dragon_rep={status:'active',ready:false,killCount:0};");
 assert(ev("markQuestGoalKill('dragon_rep','cliff_wyvern','dragon_cliffs',4)")&&ev('state.quests.dragon_rep.killCount')===4&&ev('state.quests.dragon_rep.ready')===false,'kill_any копит убийства с шагом 4 (4/9)');
 assert(ev("markQuestGoalKill('dragon_rep','cliff_wyvern','forest',1)")&&ev('state.quests.dragon_rep.killCount')===4,'убийство в другой зоне не засчитывается в kill_any зоны');
 assert(ev("markQuestGoalKill('dragon_rep','cliff_wyvern','dragon_cliffs',4)")&&ev('state.quests.dragon_rep.killCount')===8&&ev('state.quests.dragon_rep.ready')===false,'второй пакет 4 убийств даёт 8/9');
 assert(ev("markQuestGoalKill('dragon_rep','cliff_wyvern','dragon_cliffs',5)")&&ev('state.quests.dragon_rep.killCount')===9&&ev('state.quests.dragon_rep.ready')===true&&ev('getQuestProgressText("dragon_rep")').includes('9/9'),'третий пакет закрывает квест (9/9), прогресс не превышает цель');
 ev("state.quests.gnoll_rep={status:'active',ready:true};validateState();");
 assert(ev('state.quests.gnoll_rep.killCount')===3&&ev('state.quests.gnoll_rep.ready')===true,'миграция старого сейва: ready-задание получает недостающий killCount');
 assert(errs.length===0,'нет JS-ошибок: '+errs.join(' | '));
 close();
}

/* 2. Бой в новой зоне: убийства через endCombatVictory накапливают счётчик */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 w.goToLogin();w.document.getElementById('login-user').value='Z50_fight';w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});w.setCreationNick('Z50_fight');w.selectCreationClass('warrior');w.confirmCreation();w.closeModal();
 ev("state.level=31;state.quests.dragon_rep={status:'active',ready:false,killCount:0};state.baseStats={str:5000,agi:10,end:500,int:10,wis:10,spr:10,luk:10};state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;");
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;state.bossCooldown={};');
 for(let i=1;i<=9;i++){
  ev('startCombat("cliff_wyvern","dragon_cliffs");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
  if(i<9)assert(ev('state.quests.dragon_rep.ready')===false&&ev('state.quests.dragon_rep.killCount')===i,'боевой килл '+i+' из 9 не закрывает dragon_rep');
  else assert(ev('state.quests.dragon_rep.ready')===true&&ev('state.quests.dragon_rep.killCount')===9,'девятое убийство в бою закрывает dragon_rep (9/9)');
  cleanup();
 }
 assert(errs.length===0,'нет JS-ошибок в бою: '+errs.join(' | '));
 close();
}
