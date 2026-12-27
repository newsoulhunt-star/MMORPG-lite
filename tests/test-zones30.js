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
 w.document.getElementById('login-user').value=opts.login||('Z30_'+Math.random());
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 if(opts.nick!=null)w.setCreationNick(opts.nick);
 if(opts.classId)w.selectCreationClass(opts.classId);
 w.confirmCreation();
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.001:eps);
const ZONES=['gnoll_camp','ruins','swamps','flooded_mines','smugglers_bay','ash_graveyard'];

/* 1. Данные зон 11–30, квесты, i18n */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 assert(ev('Object.keys(HUNT_ZONES).join(",")')==='forest,gnoll_camp,ruins,swamps,flooded_mines,smugglers_bay,ash_graveyard,dragon_cliffs,lost_temple,frost_bastion,dark_cathedral,sky_fortress,halls_of_ancients','в HUNT_ZONES 13 зон: лес, 11–30 и 31–50');
 const ranges={gnoll_camp:[11,15],ruins:[13,17],swamps:[17,20],flooded_mines:[20,25],smugglers_bay:[23,27],ash_graveyard:[26,30]};
 for(const zid of ZONES){
  const z=ev(`HUNT_ZONES.${zid}`);
  assert(z&&z.icon&&z.nameRu&&z.nameEn&&z.descRu&&z.descEn&&z.minLevel===ranges[zid][0]&&z.maxLevel===ranges[zid][1],'зона '+zid+': название/описание/диапазон '+ranges[zid].join('–'));
  assert(Array.isArray(z.eliteTrophies)&&z.eliteTrophies.length===0,'зона '+zid+': пул элитных трофеев пуст до ввода материалов');
  const bosses=z.enemies.filter(e=>e.isBoss);
  assert(bosses.length===1&&bosses[0].bossMechanic&&bosses[0].mechanic&&bosses[0].archetype==='boss','зона '+zid+': один босс с механикой');
  const regular=z.enemies.filter(e=>!e.isBoss);
  assert(regular.length>=3&&regular.length<=4,'зона '+zid+': 3–4 обычных моба');
  const archs=new Set(regular.map(e=>e.archetype));
  assert(archs.size>=3,'зона '+zid+': обычные мобы разных архетипов ('+[...archs].join(', ')+')');
  assert(z.enemies.every(e=>Array.isArray(e.drops)&&e.drops.length>0&&!e.trophy&&e.drops.every(d=>(d.matId&&ev('Object.prototype.hasOwnProperty.call(MATERIALS,'+JSON.stringify(d.matId)+')'))||(d.itemId&&ev('!!NG_CATALOG['+JSON.stringify(d.itemId)+']')))),'зона '+zid+': у мобов корректные дропы материалов/предметов (без старого trophy)');
  assert(z.enemies.every(e=>e.xp===Math.round(ev('baseXp('+e.level+')')*ev('ARCHETYPES.'+e.archetype+'.xpMult'))),'зона '+zid+': XP мобов = baseXp(ур.) × архетип');
  const lvls=z.enemies.map(e=>e.level);
  assert(Math.min(...lvls)>=z.minLevel-1&&Math.max(...lvls)<=z.maxLevel,'зона '+zid+': уровни мобов в диапазоне зоны');
  assert(ev(`HUNT_ZONES.${zid}.enemies.every(e=>typeof e.name==='string'&&typeof e.classLabel==='string')`),'зона '+zid+': у мобов есть имена и классы');
 }
 const mechIds={gnoll_camp:'gnoll_totems',ruins:'crypt_runes',swamps:'swamp_mires',flooded_mines:'mountain_rockfall',smugglers_bay:'bay_cannon',ash_graveyard:'necromancer_summon'};
 for(const zid of ZONES){
  const boss=ev(`HUNT_ZONES.${zid}.enemies.find(e=>e.isBoss)`);
  assert(boss.mechanic.id===mechIds[zid]&&boss.mechanic.name&&boss.mechanic.icon&&boss.mechanic.startRu&&boss.mechanic.startEn&&boss.mechanic.descRu&&boss.mechanic.descEn&&boss.mechanic.tapRu&&boss.mechanic.tapEn,'босс '+zid+': механика '+mechIds[zid]+' содержит RU/EN-тексты');
 }
 const gnoll=ev('HUNT_ZONES.gnoll_camp.enemies.find(e=>e.isBoss).mechanic');
 assert(gnoll.circlesMin===3&&gnoll.circlesMax===3&&gnoll.missEffect==='heal'&&gnoll.healPct===0.05&&gnoll.ragePct===0.12,'Лагерь гнолов: 3 тотема, лечение 5% и ярость +12% за пропуск');
 const runes=ev('HUNT_ZONES.ruins.enemies.find(e=>e.isBoss).mechanic');
 assert(runes.mode==='rune'&&Array.isArray(runes.runes)&&runes.runes.length===6,'Руины: рунной механике задан набор из 6 рун');
 const mires=ev('HUNT_ZONES.swamps.enemies.find(e=>e.isBoss).mechanic');
 assert(mires.missEffect==='poison'&&mires.poisonPct===0.45&&mires.summonOnMiss&&mires.minion&&mires.maxAdds===2,'Топи: яд 45% и призыв болотных выползков (до 2)');
 const rock=ev('HUNT_ZONES.flooded_mines.enemies.find(e=>e.isBoss).mechanic');
 assert(rock.armorReduction===0.5&&rock.armorBreakMs===5000,'Копи: каменная броня −50% урона, трескается на 5 с');
 const necro=ev('HUNT_ZONES.ash_graveyard.enemies.find(e=>e.isBoss).mechanic');
 assert(necro.missEffect==='summon'&&necro.minion&&necro.minion.id==='risen_skeleton'&&necro.maxAdds===2&&necro.phase2Pct===0.5&&necro.phase2ExtraCircles===1,'Кладбище: призыв скелетов (до 2) и вторая фаза на 50% HP');
 /* Квесты зон */
 const newQuests=ev('Object.keys(QUESTS).filter(q=>!["story1","story2","story3","story4","story5","story6","scroll"].includes(q))');
 assert(newQuests.length===62&&ev('QUESTS.story4')===undefined,'добавлены 62 зонных квеста (зоны 11–50), story4 удалён');
 for(const zid of ZONES){
  const qids=ev(`Object.keys(QUESTS).filter(q=>getQuestZoneId(q)==='${zid}')`);
  assert(qids.length>=5,'зона '+zid+': не менее 5 квестов в группе');
  assert(qids.some(q=>ev(`!!QUESTS.${q}.repeatable`)),'зона '+zid+': есть повторяемое задание');
  assert(qids.every(q=>ev(`!!QUESTS.${q}.reward&&!!QUESTS.${q}.goal`)),'зона '+zid+': у всех квестов есть цель и награда');
  const first=ev(`QUESTS.${qids[0]}`);
  const firstReq={gnoll_camp:10,ruins:13,swamps:17,flooded_mines:20,smugglers_bay:23,ash_graveyard:26}[zid];
  assert(first.minLevel===firstReq,'зона '+zid+': первый квест требует '+firstReq+' уровень');
 }
 assert(ev('QUESTS.ash5.goal.type==="level"&&QUESTS.ash5.goal.level===25&&QUESTS.ash5.minLevel===25&&QUESTS.ash5.after==="story6"&&QUESTS.ash5.unlockProfession2===true'),'ash5 «За порогом второй профессии» — таверн-квест на 25 ур. после story6, открывает 2-ю профессию');
 assert(ev('Object.keys(state.quests).length===Object.keys(QUESTS).length'),'state.quests по умолчанию содержит все новые квесты');
 assert(ev('getTavernQuestIds().sort().join(",")')==='ash5,scroll,story1,story2,story3,story5,story6','в таверне классифицированы сюжетные (без story4), побочный квест и ash5');
 assert(ev('getZoneQuestIds("forest").length===0&&Object.keys(HUNT_ZONES).filter(z=>z!=="forest").reduce((n,z)=>n+getZoneQuestIds(z).length,0)===61'),'61 зонный квест распределён по 12 зонам 11–50, лесных зонных квестов нет');
 assert(ev('Object.keys(HUNT_ZONES).every(z=>!!HUNT_ZONES[z].npc&&HUNT_ZONES[z].npc.id&&HUNT_ZONES[z].npc.avatar&&HUNT_ZONES[z].npc.nameRu&&HUNT_ZONES[z].npc.nameEn&&HUNT_ZONES[z].npc.roleRu&&HUNT_ZONES[z].npc.roleEn&&HUNT_ZONES[z].npc.descRu&&HUNT_ZONES[z].npc.descEn)'),'у всех 13 зон охоты есть НПС-квестодатель с RU/EN полями');
 /* EN-словарь покрывает все новые имена/квесты */
 w.setLang('en');
 const cyr=/[А-Яа-яЁё]/;
 for(const zid of ZONES){
  const names=ev(`HUNT_ZONES.${zid}.enemies.map(e=>tr(e.name))`);
  assert(names.every(n=>n&&!cyr.test(n)),'EN: имена мобов зоны '+zid+' переведены');
  const qtexts=ev(`Object.keys(QUESTS).filter(q=>getQuestZoneId(q)==='${zid}').map(q=>tr(QUESTS[q].name)+' | '+tr(QUESTS[q].desc))`);
  assert(qtexts.every(t=>!cyr.test(t)),'EN: квесты зоны '+zid+' переведены');
 }
 assert(errs.length===0,'нет ошибок в данных зон 11–30: '+errs.join(' | '));
 close();
}

/* 2. UI охотничьих угодий, локаций, таверны и квестов */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 const cyr=/[А-Яа-яЁё]/;
 newChar(w,{login:'Z30_ui',classId:'warrior'});
 w.enterCityLocation('hunt');
 const groundText=w.document.getElementById('hunt-zone-list').textContent;
 assert(ZONES.every(zid=>groundText.includes(ev(`HUNT_ZONES.${zid}.nameRu`))),'хаб охотничьих угодий показывает все новые зоны');
 for(const zid of ZONES){
  w.openHuntZone(zid);
  const txt=w.document.getElementById('screen-forest').textContent;
  const z=ev(`HUNT_ZONES.${zid}`);
  assert(ev('currentScreen')==='forest'&&txt.includes(z.nameRu)&&txt.includes(z.enemies.find(e=>e.isBoss).name)&&txt.includes(z.enemies.find(e=>e.isBoss).mechanic.name),'зона '+zid+': лобби показывает название, мобов, босса и механику');
  w.leaveHuntZone();
 }
 /* Таверна: только сюжетные/побочные квесты; зонные квесты и НПС — в зонах охоты */
 w.switchTab('city');w.switchTab('tavern');
 const tavernCards=[...w.document.querySelectorAll('#tavern-quests .quest-card')];
 assert(w.document.querySelectorAll('#tavern-quests details.quest-zone').length===0&&tavernCards.length===2&&tavernCards.every(c=>['story1','scroll'].includes(c.getAttribute('data-quest-id'))),'в таверне только сюжетные/побочные квесты, без зонных групп');
 assert(!w.document.querySelector('#tavern-quests [data-quest-id="gnoll1"],#tavern-quests [data-quest-id="gnoll_rep"]'),'зонные и повторяемые зонные квесты убраны из таверны');
 /* Зона гнолов: НПС-квестодатель, доступ по уровню, цепочка и повторяемое */
 w.openHuntZone('gnoll_camp');
 const npcBox=w.document.getElementById('forest-npc');
 assert(npcBox&&npcBox.style.display!=='none'&&npcBox.getAttribute('data-zone-npc')==='gnoll_camp_npc'&&npcBox.textContent.includes('Разведчица Мира')&&npcBox.textContent.includes('Следопыт лагеря гнолов')&&npcBox.querySelector('.npc-avatar'),'в зоне гнолов НПС-квестодатель с именем/ролью');
 const gnollCards=[...w.document.querySelectorAll('#forest-quests .quest-card')];
 assert(gnollCards.length===1&&gnollCards[0].getAttribute('data-quest-id')==='gnoll1'&&gnollCards[0].classList.contains('locked')&&gnollCards[0].textContent.includes('10'),'в зоне гнолов первый квест закрыт требованием 10 уровня');
 assert(w.document.getElementById('forest-quests').textContent.includes('Задания зоны'),'в зоне заголовок заданий зоны');
 assert(!w.document.querySelector('#forest-quests [data-quest-id="gnoll2"]'),'следующий квест цепочки скрыт до завершения предыдущего');
 w.acceptQuest('gnoll1');
 assert(ev('state.quests.gnoll1.status')==='none','нельзя принять зонный квест раньше нужного уровня');
 ev('state.level=10;state.xp=0;state.currentHp=9999;saveState();renderAll();');
 const g1=w.document.querySelector('#forest-quests [data-quest-id="gnoll1"]');
 assert(g1&&!g1.classList.contains('locked')&&g1.textContent.includes('Принять'),'на 10 уровне первый квест лагеря доступен в зоне');
 assert(npcBox.querySelector('.npc-quest-badge.quest-marker.quest-marker-available')!==null,'над НПС зоны объёмный маркер доступного квеста');
 const g2=w.document.querySelector('#forest-quests [data-quest-id="gnoll2"]');
 assert(g2===null,'следующий квест цепочки скрыт до завершения предыдущего');
 w.acceptQuest('gnoll1');
 assert(ev('state.quests.gnoll1.status')==='active','квест лагеря принят в зоне');
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;state.bossCooldown={};');
 cleanup();
 ev('startCombat("gnoll_hunter","gnoll_camp");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.gnoll1.ready')===true,'убийство гнолла-охотника закрывает квест');
 w.closeModal();
 w.completeQuest('gnoll1');w.closeModal();
 assert(ev('state.quests.gnoll1.status')==='completed'&&ev('state.quests.gnoll_rep.status')==='none'&&ev('isQuestUnlocked("gnoll_rep")')===true,'после первого квеста открывается повторяемое задание');
 cleanup();
 w.openHuntZone('gnoll_camp');
 assert(!w.document.querySelector('#forest-quests [data-quest-id="gnoll1"]'),'выполненный gnoll1 скрыт из зоны');
 assert(!w.document.querySelector('#tavern-quests [data-quest-id="gnoll1"]'),'зонный квест не попадает в таверну');
 const g2b=w.document.querySelector('#forest-quests [data-quest-id="gnoll2"]');
 assert(g2b&&!g2b.classList.contains('locked')&&g2b.textContent.includes('Принять'),'после завершения gnoll1 квест gnoll2 появляется в зоне');
 const repCard=w.document.querySelector('#forest-quests [data-quest-id="gnoll_rep"]');
 assert(repCard&&repCard.textContent.includes('Повторяемое')&&repCard.textContent.includes('Принять'),'повторяемое задание перенесено в зону и доступно');
 assert(ev('getQuestTrackerCompleted().includes("gnoll1")'),'выполненный квест попадает в историю трекера');
 w.acceptQuest('gnoll_rep');
 assert(ev('state.quests.gnoll_rep.status')==='active'&&ev('state.quests.gnoll_rep.killCount')===0,'повторяемое задание принято с нулевым счётчиком убийств');
 cleanup();
 ev('startCombat("gnoll_brute","gnoll_camp");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.gnoll_rep.ready')===false&&ev('state.quests.gnoll_rep.killCount')===1&&ev('getQuestProgressText("gnoll_rep")').includes('1/3'),'kill_any копит убийства и показывает прогресс 1/3');
 ev('startCombat("gnoll_brute","gnoll_camp");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.gnoll_rep.ready')===false&&ev('state.quests.gnoll_rep.killCount')===2,'после второго убийства квест ещё не готов (2/3)');
 ev('startCombat("gnoll_brute","gnoll_camp");stopCombatTick();combat.enemies[0].hp=0;endCombatVictory();clearRespawnTimer();');
 assert(ev('state.quests.gnoll_rep.ready')===true&&ev('state.quests.gnoll_rep.killCount')===3&&ev('checkQuestReady("gnoll_rep")')===true,'третье убийство закрывает повторяемое задание (3/3)');
 w.closeModal();
 const c0=ev('state.credits'),xp0=ev('state.xp'),lvl0=ev('state.level');
 w.completeQuest('gnoll_rep');w.closeModal();
 assert(ev('state.quests.gnoll_rep.status')==='none'&&ev('state.quests.gnoll_rep.ready')===false&&ev('state.quests.gnoll_rep.killCount')===0,'повторяемое задание после сдачи снова доступно и счётчик сброшен');
 assert(ev('state.credits')===c0+120&&(ev('state.xp')===xp0+250||ev('state.level')>lvl0),'повторяемое задание выдаёт награду');
 cleanup();
 w.openHuntZone('gnoll_camp');
 assert(w.document.querySelector('#forest-quests [data-quest-id="gnoll_rep"]'),'повторяемое задание остаётся в зоне после сдачи');
 w.acceptQuest('gnoll_rep');
 assert(ev('state.quests.gnoll_rep.status')==='active','повторяемое задание можно принять снова');
 cleanup();
 /* EN-экраны новых зон и таверны */
 w.setLang('en');
 w.switchTab('city');w.switchTab('tavern');
 assert(!cyr.test(w.document.getElementById('screen-tavern').textContent),'таверна на EN без кириллицы');
 assert(!w.document.querySelector('#tavern-quests [data-quest-id="gnoll1"],#tavern-quests [data-quest-id="gnoll_rep"]'),'зонные квесты не возвращаются в таверну на EN');
 w.switchTab('city');w.enterCityLocation('hunt');
 assert(!cyr.test(w.document.getElementById('screen-hunt').textContent),'хаб охотничьих угодий на EN без кириллицы');
 for(const zid of ['forest',...ZONES]){
  w.openHuntZone(zid);
  const screen=w.document.getElementById('screen-forest');
  const npcName=ev('HUNT_ZONES.'+zid+'.npc.nameEn');
  assert(!cyr.test(screen.textContent)&&screen.textContent.includes(npcName),'лобби зоны '+zid+' на EN без кириллицы, НПС переведён');
  if(zid!=='forest')assert(screen.querySelector('#forest-quests .zone-quests-title')&&screen.querySelector('#forest-quests .zone-quests-title').textContent.includes('Zone quests'),'задания зоны '+zid+' на EN');
  else assert(screen.querySelector('#forest-npc').textContent.includes('Warden Bran')&&screen.querySelector('#forest-quests').style.display==='none','лесной НПС подсказывает про таверну, заданий зоны в лесу нет');
  w.leaveHuntZone();
 }
 assert(errs.length===0,'нет ошибок в UI зон/квестов: '+errs.join(' | '));
 close();
}

/* 3. Механики боссов 11–30 */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);
 newChar(w,{login:'Z30_boss',classId:'warrior'});
 w.Math.random=()=>0.5;
 const cleanup=()=>ev('clearRespawnTimer();stopCombatTick();combat=null;farmSession=null;state.bossCooldown={};state.currentHp=99999;');
 const prep=(id,zone)=>{
  cleanup();
  ev(`state.currentHp=99999;startCombat('${id}','${zone}');stopCombatTick();combat.playerNextActionAt=1e9;combat.enemies.forEach(e=>e.nextActionAt=1e9);combat.allies[0].maxHp=50000;combat.allies[0].hp=50000;`);
 };
 const waveAt=ms=>{ev(`combat.currentTime=${ms};combatTick();`)};
 const stagger=()=>{ev('if(combat.bossMechanic&&combat.bossMechanic.wave){const b=combat.currentTime;combat.bossMechanic.wave.circles.forEach((c,i)=>{if(!c.resolved){c.expiresAt=b+1000*(i+1);if(c.durationMs<1000*(i+1))c.durationMs=1000*(i+1)}})}')};
 /* Вождь гнолов: тотемы => пропуск лечит и усиливает */
 prep('gnoll_chief','gnoll_camp');
 assert(ev('combat.bossMechanic.def.id')==='gnoll_totems'&&ev('document.getElementById("boss-mechanic").style.display')==='none','Вождь гнолов: механика тотемов, панель скрыта до волны');
 waveAt(16000);stagger();
 let wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.circles.length===3&&wv.mode==='standard','Вождь гнолов: волна из 3 тотемов');
 const pHp=ev('combat.allies[0].hp');
 ev('combat.enemies[0].hp=2000;combat.currentTime=combat.bossMechanic.wave.circles[0].expiresAt;combatTick();');
 assert(ev('combat.bossMechanic.wave.circles[0].resolved')==='miss'&&ev('combat.allies[0].hp')<pHp,'пропущенный тотем бьёт игрока');
 assert(ev('combat.enemies[0].hp')===2000+Math.round(ev('combat.enemies[0].maxHp')*0.05),'пропущенный тотем лечит вождя на 5% max HP');
 assert(near(ev('combat.enemies[0].pAtk'),ev('HUNT_ZONES.gnoll_camp.enemies.find(e=>e.isBoss).pAtk')*1.12),'пропущенный тотем усиливает атаку вождя на 12%');
 assert(ev('combat.logs.join(" ")').includes('Тотем упущен'),'пропуск тотема пишется в лог');
 ev('combat.currentTime=combat.bossMechanic.wave.circles[1].expiresAt;combatTick();');
 const eHp0=ev('combat.enemies[0].hp');
 ev('clickBossCircle(2)');
 assert(ev('combat.enemies[0].hp')===eHp0-Math.round(ev('combat.enemies[0].maxHp')*0.07),'разбитый тотем наносит 7% max HP боссу');
 assert(ev('combat.logs.join(" ")').includes('тотем разбит'),'разбитый тотем пишется в лог');
 assert(ev('combat.bossMechanic.nextAt')===ev('combat.currentTime')+10000,'следующая волна тотемов через 10 с');
 cleanup();
 /* Хранитель склепа: руны — верная/неверная */
 prep('crypt_keeper','ruins');
 waveAt(17000);
 wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.mode==='rune'&&wv.targetRune&&wv.circles.length>=3&&wv.circles.length<=4,'Хранитель: рунная волна 3–4 круга с целевой руной');
 const runeSet=new Set(wv.circles.map(c=>c.rune));
 assert(runeSet.size===wv.circles.length,'в рунной волне уникальные руны');
 const panel=w.document.getElementById('boss-mechanic');
 assert(panel.style.display==='flex'&&panel.textContent.includes(wv.targetRune),'панель показывает целевую руну');
 const wrong=wv.circles.find(c=>c.rune!==wv.targetRune);
 const right=wv.circles.find(c=>c.rune===wv.targetRune);
 const hpBeforeWrong=ev('combat.allies[0].hp');
 w.document.querySelector('[data-boss-circle="'+wrong.id+'"]').click();
 assert(ev('combat.bossMechanic.wave.circles.find(c=>c.id==='+wrong.id+').resolved')==='miss','неверная руна закрывает круг промахом');
 assert(ev('combat.logs.join(" ")').includes('неверная руна')&&ev('combat.allies[0].hp')<hpBeforeWrong,'неверная руна наносит урон и пишется в лог');
 const bossHp=ev('combat.enemies[0].hp');
 w.document.querySelector('[data-boss-circle="'+right.id+'"]').click();
 assert(ev('combat.enemies[0].hp')===bossHp-Math.round(ev('combat.enemies[0].maxHp')*0.10),'верная руна пробивает щит: −10% max HP');
 assert(ev('combat.logs.join(" ")').includes('верная руна'),'верная руна пишется в лог');
 cleanup();
 /* Мать Топей: яд и призыв выползков */
 prep('swamp_mother','swamps');
 waveAt(16000);stagger();
 wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.circles.length>=2&&wv.circles.length<=3,'Мать Топей: 2–3 ядовитые лужи');
 const firstMire=wv.circles[0];
 ev('combat.currentTime=combat.bossMechanic.wave.circles[0].expiresAt;combatTick();');
 assert(ev('combat.allies[0].dots.some(d=>d.kind==="poison")'),'пропущенная лужа накладывает яд');
 assert(ev('combat.logs.join(" ")').includes('яд')&&ev('combat.enemies.length')===2&&ev('combat.enemies[1].templateId')==='bog_spawn','пропущенная лужа призывает болотного выползка');
 for(const c of wv.circles.slice(1)){
  if(!ev('!!combat.bossMechanic.wave'))break;
  ev('combat.currentTime='+c.expiresAt+';combatTick();');
 }
 const adds=ev('combat.enemies.filter(e=>e.templateId==="bog_spawn").length');
 assert(adds===2,'призыв Матери Топей ограничен maxAdds=2 (сейчас '+adds+')');
 cleanup();
 /* Горный дух: броня, трещина от круга, восстановление */
 prep('mountain_spirit','flooded_mines');
 assert(near(ev('combat.enemies[0].dmgTakenReduction'),0.5),'Горный дух начинает бой в каменной броне (−50% урона)');
 waveAt(17000);stagger();
 wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.circles.length>=2&&wv.circles.length<=4,'Горный дух: 2–4 камнепада');
 assert(w.document.getElementById('boss-mechanic').textContent.includes('50%'),'в панели механики показана броня 50%');
 ev('clickBossCircle('+wv.circles[0].id+')');
 assert(ev('combat.enemies[0].dmgTakenReduction')===0&&ev('combat.bossMechanic.armorBreakUntil')>ev('combat.currentTime'),'попадание по кругу раскалывает броню на время');
 assert(ev('combat.logs.join(" ")').includes('броня треснула'),'раскалывание брони пишется в лог');
 ev('combat.currentTime=combat.bossMechanic.armorBreakUntil+1;combatTick();');
 assert(near(ev('combat.enemies[0].dmgTakenReduction'),0.5)&&ev('combat.logs.join(" ")').includes('броня восстановлена'),'через 5 с броня восстанавливается');
 cleanup();
 /* Капитан Мёртвый Глаз: пушечные залпы */
 prep('captain_deadeye','smugglers_bay');
 waveAt(15000);stagger();
 wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.circles.length>=2&&wv.circles.length<=3&&wv.circles[0].durationMs>=2500&&wv.circles[0].durationMs<=3500,'Капитан: 2–3 залпа с таймером 2.5–3.5 с');
 const capHp=ev('combat.enemies[0].hp');
 ev('clickBossCircle('+wv.circles[0].id+')');
 assert(ev('combat.enemies[0].hp')===capHp-Math.round(ev('combat.enemies[0].maxHp')*0.09),'успешное уклонение от залпа наносит 9% max HP');
 ev('combat.currentTime=combat.bossMechanic.wave.circles[1].expiresAt;combatTick();');
 assert(ev('combat.bossMechanic.wave.circles[1].resolved')==='miss'&&ev('combat.logs.join(" ")').includes('залп'),'пропущенный залп пишется в лог');
 cleanup();
 /* Первый некромант: фаза 2, ускорение волн, призыв скелетов */
 prep('first_necromancer','ash_graveyard');
 waveAt(16000);
 wv=ev('combat.bossMechanic.wave');
 assert(wv&&wv.circles.length>=2&&wv.circles.length<=3,'Первый некромант: 2–3 круга призыва в первой фазе');
 for(const c of wv.circles)ev('clickBossCircle('+c.id+')');
 assert(ev('combat.bossMechanic.wave')===null,'первая волна кругов закрывается после кликов');
 ev('combat.enemies[0].hp=Math.round(combat.enemies[0].maxHp*0.4);combat.currentTime=combat.bossMechanic.nextAt;combatTick();');
 assert(ev('combat.bossMechanic.phase')===2&&ev('combat.logs.join(" ")').includes('тёмную фазу'),'на 50% HP некромант переходит во вторую фазу');
 assert(ev('combat.bossMechanic.intervalMs')===Math.round(9500*0.7),'во второй фазе интервал волн сокращается');
 assert(ev('combat.bossMechanic.wave.circles.length')>=3,'во второй фазе добавляется круг призыва');
 stagger();
 ev('combat.currentTime=combat.bossMechanic.wave.circles[0].expiresAt;combatTick();');
 assert(ev('combat.enemies.some(e=>e.templateId==="risen_skeleton")'),'пропущенный круг призывает восставшего скелета');
 const skel=ev('combat.enemies.find(e=>e.templateId==="risen_skeleton")');
 assert(skel&&skel.xp===0&&skel.rewardCredits===0,'призванный скелет не даёт опыта и кредитов');
 assert(ev('combat.logs.join(" ")').includes('Восставший скелет'),'призыв скелета пишется в лог');
 const skelHp=skel.hp;
 assert(ev('resolveStrike(combat.allies[0],combat.enemies.find(e=>e.templateId==="risen_skeleton"),false,{mult:1}).dmg')>=1&&ev('combat.enemies.find(e=>e.templateId==="risen_skeleton").hp')<skelHp,'призванный скелет участвует в бою как противник');
 cleanup();
 /* EN: панель и лог каждой механики без кириллицы */
 w.setLang('en');
 const cyr=/[А-Яа-яЁё]/;
 const enBosses=[['gnoll_chief','gnoll_camp'],['crypt_keeper','ruins'],['swamp_mother','swamps'],['mountain_spirit','flooded_mines'],['captain_deadeye','smugglers_bay'],['first_necromancer','ash_graveyard']];
 for(const [bid,zone] of enBosses){
  prep(bid,zone);
  ev('combat.currentTime=combat.bossMechanic.def.firstDelayMs+50;combatTick();');
  const pTxt=w.document.getElementById('boss-mechanic').textContent;
  const lTxt=ev('combat.logs.join(" ")');
  assert(pTxt.length>0&&!cyr.test(pTxt)&&!cyr.test(lTxt),'EN: механика '+bid+' без кириллицы');
 }
 cleanup();
 assert(errs.length===0,'нет ошибок в механиках боссов 11–30: '+errs.join(' | '));
 close();
}
