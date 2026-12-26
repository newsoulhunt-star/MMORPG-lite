const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const rawHtml=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const FILES=['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js'];
function boot(){
 const dom=new JSDOM(rawHtml,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of FILES){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 return {w,errs};
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
const HOUR=3600000;
(async()=>{
 const {w,errs}=boot();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 w.goToLogin();
 $('login-user').value='OffTester';
 $('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('OffTester');
 w.selectCreationClass('warrior');
 w.confirmCreation();
 w.closeModal();

 /* 1. Поле offlineFarm, нормализация и миграция в validateState */
 assert(ev("state.offlineFarm && state.offlineFarm.active===false && state.offlineFarm.zoneId===null && state.offlineFarm.lastSeenAt===0"),'по умолчанию офлайн-фарм выключен');
 ev("const t=Date.now();state.offlineFarm={active:true,zoneId:'forest',templateId:'rat',lastSeenAt:t-5000,startedAt:t-5000};validateState();");
 assert(ev("state.offlineFarm.active===true && state.offlineFarm.templateId==='rat'"),'валидный снимок фарма сохраняется');
 ev("state.offlineFarm={active:true,zoneId:'no_such_zone',templateId:'rat',lastSeenAt:1,startedAt:1};validateState();");
 assert(ev("state.offlineFarm.active===false && state.offlineFarm.zoneId===null && state.offlineFarm.templateId===null"),'неизвестная зона сбрасывает снимок фарма');
 ev("state.offlineFarm={active:true,zoneId:'forest',templateId:'alpha_wolf',lastSeenAt:Date.now(),startedAt:Date.now()};validateState();");
 assert(ev("state.offlineFarm.active===false"),'босс не может быть целью офлайн-фарма');
 const legacy={created:true,classId:'warrior',level:5,xp:0,baseStats:{str:7,agi:5,end:6,int:3,wis:3,spr:3,luk:4},currentHp:100,inventory:[],equipped:{},skills:{},skillQueue:['w_slash',null,null,null],quests:{},credits:100};
 ev("state=Object.assign(getDefaultState(),"+JSON.stringify(legacy)+");delete state.offlineFarm;validateState();");
 assert(ev("state.offlineFarm && state.offlineFarm.active===false"),'старый сейв без offlineFarm мигрирует без ошибок');
 assert(ev("JSON.parse(localStorage.getItem(SAVE_KEY)).version===SAVE_VERSION"),'версия сейва сохраняется');

 /* 2. Хуки непрерывной охоты: старт, выгрузка вкладки, выход из боя */
 ev("state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;");
 ev("startCombat('rat','forest');");
 assert(ev("state.offlineFarm.active===true && state.offlineFarm.zoneId==='forest' && state.offlineFarm.templateId==='rat' && state.offlineFarm.lastSeenAt>0"),'старт охоты включает отслеживание фарма');
 assert(ev("JSON.parse(localStorage.getItem(SAVE_KEY)).offlineFarm.active===true"),'снимок фарма сразу пишется в сейв');
 ev("window.__oldSeen=state.offlineFarm.lastSeenAt;state.offlineFarm.lastSeenAt=1;");
 ev("recordOfflineFarmAway();");
 assert(ev("state.offlineFarm.lastSeenAt>1 && state.offlineFarm.lastSeenAt>=window.__oldSeen"),'уход в фон сохраняет актуальную метку времени');
 ev("surrenderCombat();");
 assert(ev("state.offlineFarm.active===false && !combat && !farmSession"),'выход из боя очищает отслеживание фарма');
 ev("startCombat('scarecrow','arena');");
 assert(ev("state.offlineFarm.active===false"),'арена не включает офлайн-фарм');
 ev("surrenderCombat();");

 /* 3. Возврат через вход: лимит 24 ч, награды, отчёт и отсутствие двойного начисления */
 ev("state.baseStats={str:2000,agi:20,end:2000,int:10,wis:10,spr:10,luk:10};state.equipped=getDefaultEquipped();state.skills=getDefaultSkills();state.skillQueue=['w_slash',null,null,null];state.level=5;state.xp=0;state.credits=100;state.materials={};state.inventory=[];state.autoPotion={enabled:false,threshold:35};state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;");
 const before={credits:ev('state.credits')};
 const oldSeen=Date.now()-48*HOUR;
 ev("state.offlineFarm={active:true,zoneId:'forest',templateId:'rat',lastSeenAt:"+oldSeen+",startedAt:"+oldSeen+"};saveState();");
 ev("window.__lastReport=null;const __origShowReport=showOfflineFarmReportModal;showOfflineFarmReportModal=function(r){window.__lastReport=r;return __origShowReport(r)};");
 w.submitLogin({preventDefault(){}});
 assert(ev('currentScreen')==='city','после входа открывается город');
 const rep=ev('window.__lastReport');
 assert(rep&&rep.capped===true && rep.capMs===24*HOUR && rep.farmMs===24*HOUR,'офлайн-фарм ограничен 24 часами');
 assert(rep.rawElapsedMs>=48*HOUR && rep.runMs<=24*HOUR && rep.stoppedReason===null && rep.runMs>23*HOUR,'реальное отсутствие зафиксировано, фарм отработан почти полностью в пределах 24 ч');
 assert(rep.kills>0 && rep.credits>0 && rep.levelBefore===5 && rep.levelAfter>=5,'симуляция начислила убийства, золото и опыт');
 assert(rep.drops&&rep.drops.materials&&rep.drops.materials.mat_ng>0,'в отчёт попал добытый материал');
 assert(ev('state.credits')===before.credits+rep.credits,'золото начислено ровно по отчёту');
 assert(ev('state.materials.mat_ng')===rep.drops.materials.mat_ng,'материалы начислены в состояние');
 assert(ev('state.offlineFarm.active===false') && ev("JSON.parse(localStorage.getItem(SAVE_KEY)).offlineFarm.active===false"),'после расчёта снимок очищен и сохранён');
 assert(ev('state.level')===rep.levelAfter,'уровень после фарма совпадает с отчётом');
 assert($('modal-backdrop').style.display==='flex'&&$('modal-title').textContent.includes('Отчёт об офлайн-фарме'),'после входа показан отчёт об офлайн-фарме');
 const bodyText=$('modal-body').textContent;
 assert(bodyText.includes('Серая Крыса')&&bodyText.includes('Тёмный лес'),'в отчёте указаны враг и зона');
 assert(bodyText.includes('Достигнут лимит офлайн-фарма 24 ч')&&bodyText.includes('Время в отрыве'),'в отчёте показан достигнутый лимит и время отсутствия');
 assert(bodyText.includes('Убито')&&bodyText.includes(String(rep.kills))&&bodyText.includes('+'+rep.credits),'в отчёте показаны убийства и золото');
 assert(bodyText.includes('Грубая нить'),'в отчёте показана добыча');
 const creditsAfter=ev('state.credits');
 assert(ev("settleOfflineFarmIfDue({fromLogin:true})")===null && ev('state.credits')===creditsAfter,'повторный расчёт не начисляет награды дважды');
 ev("handleOfflineFarmVisibility();");
 assert(ev('state.credits')===creditsAfter,'событие возврата вкладки не начисляет награды повторно');

 /* 4. EN-отчёт без кириллицы */
 w.closeModal();
 w.setLang('en');
 ev("showOfflineFarmReportModal(window.__lastReport)");
 const enTitle=$('modal-title').textContent;
 const enBody=$('modal-body').textContent;
 assert(enTitle.includes('Offline farm report')&&!cyr.test(enTitle),'EN: заголовок отчёта без кириллицы');
 assert(enBody.includes('Gray Rat')&&enBody.includes('Dark Forest')&&enBody.includes('Offline farm cap of 24 h reached')&&enBody.includes('Kills')&&enBody.includes('Loot'),'EN: отчёт переведён');
 assert(!cyr.test(enBody),'EN: тело отчёта без кириллицы ('+enBody.slice(0,120)+')');
 w.closeModal();
 w.setLang('ru');

 /* 5. Короткая пауза (<1 мин) не даёт отчёт и очищает снимок при входе */
 ev("state.level=5;state.credits=555;state.materials={};const t=Date.now();state.offlineFarm={active:true,zoneId:'forest',templateId:'rat',lastSeenAt:t-10000,startedAt:t-10000};saveState();");
 ev("window.__shortReport=settleOfflineFarmIfDue({fromLogin:true})");
 assert(ev('window.__shortReport===null') && ev('state.credits')===555 && ev('state.offlineFarm.active===false'),'короткая отлучка не начисляет награды и закрывает сессию фарма');

 /* 6. Ранняя остановка при гибели в офлайне */
 ev("state.level=1;state.baseStats={str:3,agi:3,end:3,int:3,wis:3,spr:3,luk:3};state.equipped={};state.inventory=[];state.autoPotion={enabled:false,threshold:35};state.currentHp=1;const dt=Date.now();state.offlineFarm={active:true,zoneId:'forest',templateId:'bear',lastSeenAt:dt-3600000,startedAt:dt-3600000};");
 ev("window.__deathReport=simulateOfflineFarm('forest','bear',24*3600000)");
 assert(ev("window.__deathReport.stoppedReason==='death'") && ev('window.__deathReport.kills')===0 && ev('state.currentHp')===1,'симуляция останавливается при гибели и оставляет 1 HP');
 w.setLang('en');
 ev("showOfflineFarmReportModal(window.__deathReport);");
 assert($('modal-body').textContent.includes('Farm stopped'),'отчёт умеет показывать причину остановки на EN');
 assert(!cyr.test($('modal-title').textContent+$('modal-body').textContent),'EN: отчёт о гибели без кириллицы');
 w.closeModal();
 w.setLang('ru');

 /* 7. Враг бьёт только в свои интервалы: убийство быстрее первого удара не наносит урона */
 assert(ev("offlineFarmEnemyHitsBeforeKill(2000,3000)===0&&offlineFarmEnemyHitsBeforeKill(3000,3000)===0&&offlineFarmEnemyHitsBeforeKill(3200,3000)===1&&offlineFarmEnemyHitsBeforeKill(6000,3000)===1&&offlineFarmEnemyHitsBeforeKill(6200,3000)===2"),'учёт ударов врага: на границе тика убийства удар не проходит');
 ev("state.level=9;state.xp=0;state.classId='warrior';state.baseStats={str:20,agi:15,end:20,int:5,wis:5,spr:5,luk:10};state.equipped=getDefaultEquipped();state.equipped.weapon1=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_3'])));state.equipped.armor=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_27'])));state.equipped.pants=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_28'])));state.equipped.helmet=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_26'])));state.skills=getDefaultSkills();state.skills.w_slash=5;state.skills.w_crush=5;state.skillQueue=['w_crush','w_slash',null,null];state.skillCooldowns={};state.inventory=[];state.autoPotion={enabled:false,threshold:35};state.materials={};state.quests=getDefaultQuests();state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;");
 const bearMaxHp=ev('calcDerivedStats(state.baseStats,state.equipped).maxHp');
 assert(ev("(()=>{const d=calcDerivedStats(state.baseStats,state.equipped);const p=buildPlayerCombatant();const cls=getClassDef();const e=buildCombatantFromTemplate(HUNT_ZONES.forest.enemies.find(x=>x.id==='bear'),0,{elite:false});const off=offlineFarmRotationDps(p,d,cls,e);const killMs=Math.ceil((e.hp/off.dps*1000)/TICK_MS)*TICK_MS;return killMs<e.attackIntervalMs&&offlineFarmEnemyHitsBeforeKill(killMs,offlineFarmEnemyAttackIntervalMs(e))===0})()"),'воин 9 уровня убивает медведя двумя умениями раньше первого удара (3 с)');
 const bearReport=ev("(function(){const old=Math.random;Math.random=function(){return 0.5};const r=simulateOfflineFarm('forest','bear',20000);Math.random=old;return r})()");
 assert(bearReport&&bearReport.kills>=5&&bearReport.stoppedReason===null,'офлайн-фарм медведя идёт без преждевременной смерти');
 assert(ev('state.currentHp')===bearMaxHp&&ev('state.level')===9,'медведь не успевает ударить: HP и уровень в офлайне не пострадали');
 ev("state.quests=getDefaultQuests();state.quests.gnoll_rep.status='active';state.quests.gnoll_rep.ready=false;state.quests.gnoll_rep.killCount=0;state.baseStats={str:5000,agi:100,end:500,int:10,wis:10,spr:10,luk:10};state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;");
 const repQuest=ev("(function(){const old=Math.random;Math.random=function(){return 0.5};const r=simulateOfflineFarm('gnoll_camp','gnoll_hunter',20000);Math.random=old;return r})()");
 assert(repQuest.kills>=3&&ev('state.quests.gnoll_rep.killCount')===3&&ev('state.quests.gnoll_rep.ready')===true&&repQuest.questsReady.includes('gnoll_rep'),'офлайн-фарм засчитывает все убийства в счётчик kill_any (3/3) и попадает в отчёт');

 assert(errs.length===0,'нет JS-ошибок ('+errs.join(' | ')+')');
 process.exit(process.exitCode||0);
})().catch(e=>{console.error(e);process.exit(1)});
