const {mountGame}=require('./lib/harness');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
function newChar(w){
 w.goToLogin();
 w.document.getElementById('login-user').value='Mystic_'+Math.random();
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('MysticTester');
 w.selectCreationClass('warrior');
 w.confirmCreation();
 w.closeModal();
}
(async()=>{
 /* 1. Данные, статы, сокеты, заточка, миграция, крафт и дропы */
 {
  const {w,errs,close}=mountGame();
  const ev=c=>w.eval(c);
  newChar(w);
  assert(ev('MYSTIC_ITEMS.length===27&&Object.keys(MYSTIC_CATALOG).length===27&&MYSTIC_ITEMS.every(i=>i.grade==="SPECIAL"&&MYSTIC_TABLES[i.id].length===11&&i.reqLevel>0)'),'27 предметов особого снаряжения: грейд SPECIAL, 11 строк таблицы +0..+10, reqLevel');
  assert(ev('[0,1,2,3,4,5,6,7,8,9,10].map(l=>getContainerSocketCapacity({id:"brooch_ashengard",slot:"brooch",enchant:l})).join(",")')==='2,2,3,3,4,4,5,5,6,6,7','контейнеры: ёмкость 2..7 ячеек на +0..+10');
  assert(ev('(()=>{const r=MYSTIC_TABLES.brooch_ashengard;return r[4].pDef===40&&r[4].mDef===40&&r[4].hp===80&&MYSTIC_TABLES.bracelet_talisman[4].mDef===34&&MYSTIC_TABLES.bracelet_talisman[4].hp===150})()'),'исправлены опечатки спеки: Брошь +4 (Ф/М защита 40, HP 80) и Браслет +4 (М защита 34, HP 150)');
  assert(ev('MYSTIC_CATALOG.pendant_dragon.reqLevel===20&&MYSTIC_CATALOG.belt_guardian.reqLevel===10&&MYSTIC_CATALOG.crown_hero.reqLevel>=40'),'требования уровней мистических предметов заданы через reqLevel');
  assert(ev('isItemGradeLocked(MYSTIC_CATALOG.crown_hero,44)&&!isItemGradeLocked(MYSTIC_CATALOG.crown_hero,45)&&!isItemGradeLocked(MYSTIC_CATALOG.belt_guardian,10)'),'блокировка по reqLevel, а не по грейду');
  assert(ev('ENCHANT_SCROLLS.scroll_mystic&&ENCHANT_SHOP_OFFERS.some(o=>o.scrollId==="scroll_mystic"&&o.vendor==="wonder"&&o.price===25000)&&isStackDefId("scroll_mystic")'),'scroll_mystic: определение стопки и оффер в Лавке чудес');
  assert(ev('getEnchantScrollId(MYSTIC_CATALOG.brooch_ashengard)==="scroll_mystic"&&getEnchantScrollId(MYSTIC_CATALOG.gem_ruby)==="scroll_mystic"&&getEnchantScrollId(MYSTIC_CATALOG.mask_piercing)==="scroll_mystic"'),'все мистические предметы заточаются scroll_mystic');
  assert(ev('isEnchantSafeGrade("SPECIAL")&&isEnchantSafeGrade("MYSTIC")&&!isEnchantRiskyGrade("SPECIAL")&&willEnchantDestroy({id:"brooch_ashengard",slot:"brooch",grade:"SPECIAL",enchant:7})===false')&&ev('getEnchantChance({id:"brooch_ashengard",slot:"brooch",grade:"SPECIAL",enchant:3})')===65,'SPECIAL — безопасная заточка, шансы бижутерии (65% на +4), старый MYSTIC совместим');
  assert(ev('(()=>{const b=MYSTIC_CATALOG.brooch_ashengard;const f4=getEnchantFlatStats(Object.assign({},b,{enchant:4}));const e4=getEffectiveItemStats(Object.assign({},b,{enchant:4}));return f4.pDef===30&&f4.mDef===30&&f4.hp===80&&e4.pDef===40&&e4.mDef===40&&e4.hp===80&&Object.keys(getEnchantFlatStats(Object.assign({},b,{enchant:0}))).length===0})()'),'табличная заточка: прирост +4 = разница строк (+0 → +4), эффективные статы совпадают со строкой +4');
  assert(ev('(()=>{const lines=getEnchantStatPreviewLines(MYSTIC_CATALOG.bracelet_talisman,4);return lines.length>=2&&lines.every(l=>l.after>=l.before&&l.delta>=0)&&lines.some(l=>l.key==="mDef")})()'),'предпросмотр заточки показывает все изменяющиеся статы таблицы');
  assert(ev('MYSTIC_CATALOG.gem_ruby&&MYSTIC_CATALOG.gem_ruby.slot==="gem"&&MYSTIC_CATALOG.talisman_valendor.slot==="talisman"&&MYSTIC_CATALOG.agathion_ignis.slot==="agathion"'),'камни/талисманы/агатионы имеют типы вставок');

  // Сокеты: статы всех контейнеров, лимит открытых ячеек и правило «старший из одинаковых»
  const sock=ev(`(()=>{
   state.level=50;state.profession='knight';state.equipped={};state.inventory=[];
   state.broochSockets=[];state.braceletSockets=[];state.bracelet2Sockets=[];
   const mk=(id,uid,en)=>{const it=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG[id])));it.uid=uid;it.enchant=en||0;state.inventory.push(it);return it};
   const brooch=mk('brooch_ashengard','br0',4);state.equipped.brooch=brooch;
   const r0=mk('gem_ruby','ruby0',0),r5=mk('gem_ruby','ruby5',5),sap=mk('gem_sapphire','sapp0',0),onx=mk('gem_onyx','ony0',0);
   const tal=mk('talisman_valendor','tal0',0);state.equipped.bracelet=mk('bracelet_talisman','bt0',0);
   const ag=mk('agathion_ignis','ag0',0);state.equipped.bracelet2=mk('bracelet_agathion','ba0',0);
   const d=(arr)=>calcDerivedStats(state.baseStats,state.equipped).pAtk;
   const dm=(arr)=>calcDerivedStats(state.baseStats,state.equipped).mAtk;
   const baseOnly=d();
   state.broochSockets=['ruby0',null,null,null];const withR0=d();
   state.broochSockets=['ruby5',null,null,null];const withR5=d();const mWithR5=dm();
   state.broochSockets=['ruby0','ruby5',null,null];const withBoth=d();
   state.broochSockets=['ruby5',null,null,null,'sapp0'];const withExtraLocked=d();
   state.broochSockets=['ruby5','sapp0',null,null];const withTwo=d();const mWithTwo=dm();
   state.broochSockets=['ruby0',null,null,null];state.braceletSockets=['tal0'];state.bracelet2Sockets=['ag0'];
   const allThree=calcDerivedStats(state.baseStats,state.equipped).pAtk;
   const emptyD=calcDerivedStats(state.baseStats,{});
   const talOnly=calcDerivedStats(state.baseStats,{bracelet:state.equipped.bracelet}).maxHp-emptyD.maxHp;
   const agOnly=calcDerivedStats(state.baseStats,{bracelet2:state.equipped.bracelet2}).pAtk-emptyD.pAtk;
   return {baseOnly,withR0,withR5,withBoth,withExtraLocked,withTwo,mWithR5,mWithTwo,allThree,talOnly,agOnly};
  })()`);
  assert(sock.withR0>sock.baseOnly&&sock.withR5>sock.withR0,'камни в открытых ячейках броши дают статы');
  assert(sock.withBoth===sock.withR5,'одинаковые камни не суммируются: работает старший по заточке');
  assert(sock.withExtraLocked===sock.withR5,'ячейки сверх лимита контейнера (+4 = 4) игнорируются');
  assert(sock.mWithTwo>sock.mWithR5&&sock.withTwo>=sock.withR5&&sock.allThree>sock.baseOnly&&sock.talOnly>0&&sock.agOnly>0,'разные камни суммируются (физический и магический); талисманы и агатионы дают статы');
  assert(ev('(()=>{state.broochSockets=["ruby5","sapp0",null,null];const withGems=calcDerivedStats(state.baseStats,state.equipped).pAtk;state.broochSockets=["tal0",null,null,null];const wrongKind=calcDerivedStats(state.baseStats,state.equipped).pAtk;return withGems>wrongKind})()'),'предмет неподходящего типа (талисман) в броши не даёт статов');

  // Миграция сейва
  assert(ev(`(()=>{
   const legacy={version:11,created:true,classId:'warrior',level:50,profession:'knight',xp:0,baseStats:{str:10,agi:10,end:10,int:10,wis:10,spr:10,luk:10},currentHp:100,credits:100,
    inventory:[normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.gem_ruby)))],
    equipped:{bracelet:normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.bracelet_talisman)))},
    bracelet1Sockets:['legacy_uid'],braceletSockets:[],skills:{},quests:{},talents:[null,null,null,null,null,null],skillQueue:[null,null,null,null],materials:{},miningSkill:{level:1,xp:0}};
   legacy.inventory[0].uid='legacy_uid';
   state=legacy;validateState();
   return state.braceletSockets[0]==='legacy_uid'&&state.bracelet1Sockets[0]==='legacy_uid'&&state.broochSockets.length===0&&state.bracelet2Sockets.length===0;
  })()`),'миграция: старый braceletSockets/bracelet1Sockets переносятся, новые массивы нормализуются');
  assert(ev(`(()=>{
   state.braceletSockets=['legacy_uid'];state.equipped.bracelet=null;state.equipped.bracelet2=null;state.equipped.brooch=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.brooch_ashengard)));state.equipped.brooch.enchant=0;state.broochSockets=['a','b','c'];
   validateState();
   return state.broochSockets.length===2&&state.braceletSockets.length===0&&state.bracelet1Sockets.length===0;
  })()`),'validateState обрезает сокеты до ёмкости контейнера и очищает сокеты отсутствующего контейнера');
  assert(ev(`(()=>{
   const lvl=state.level;state.level=1;state.equipped.brooch=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.brooch_ashengard)));state.broochSockets=['a','b'];validateState();
   const ok=state.equipped.brooch===null&&state.broochSockets.length===0&&state.inventory.some(i=>i.id==='brooch_ashengard');state.level=lvl;validateState();return ok;
  })()`),'закрытый слот контейнера снимается, его сокеты очищаются');

  // Крафт, квесты, дропы
  assert(ev(`(()=>{state.materials.mat_a=5;state.credits=100000;const r=findCraftRecipe('mystic_craft_brooch_ashengard');if(!r||!canCraftRecipe(r))return false;craftRecipe(r.id);return state.inventory.some(i=>i.id==='brooch_ashengard')&&state.materials.mat_a===0&&state.credits===40000})()`),'мистический рецепт ювелира: крафт броши за mat_a x5 и 60000 золота');
  assert(ev(`(()=>{state.materials.mat_d=3;state.credits=10000;const r=findCraftRecipe('mystic_craft_belt_guardian');if(!r||!canCraftRecipe(r))return false;craftRecipe(r.id);return state.inventory.some(i=>i.id==='belt_guardian')&&state.credits===4000})()`),'мистический рецепт крафтера: крафт пояса');
  assert(ev('getQuestRewardItemDef("crown_hero")&&getQuestRewardItemDef("talisman_terminus")&&QUESTS.halls5.reward.scrolls.some(s=>s.id==="scroll_mystic")&&QUESTS.halls5.reward.items.some(i=>i.id==="crown_hero")&&QUESTS.halls_rep.reward.scrolls.some(s=>s.id==="scroll_mystic")'),'эндгейм-квесты Чертогов дают scroll_mystic и мистические предметы');
  assert(ev('(()=>{const z=HUNT_ZONES.halls_of_ancients.enemies.find(e=>e.id==="ancient_guardian");const b=HUNT_ZONES.swamps.enemies.find(e=>e.id==="swamp_mother");return z.drops.some(d=>d.itemId==="crown_hero")&&z.drops.some(d=>d.itemId==="talisman_terminus")&&z.scrollDrops.some(s=>s.scrollId==="scroll_mystic")&&b.scrollDrops.some(s=>s.scrollId==="scroll_mystic")&&b.drops.some(d=>d.itemId==="pendant_dragon")})()'),'боссы 20+: scroll_mystic и мистические предметы в дропе (включая Подвеску Дракона)');
  assert(ev('(()=>{state.inventory=[];state.materials={};rollDrops([{itemId:"crown_hero",chance:1,min:1,max:1},{scrollId:"scroll_mystic",chance:1,min:2,max:2}],1);return state.inventory.some(i=>i.id==="crown_hero")&&state.inventory.some(i=>i.id==="scroll_mystic"&&i.count===2)})()'),'rollDrops выдаёт мистические предметы и стопку scroll_mystic');
  assert(errs.length===0,'нет JS-ошибок в блоке данных ('+errs.join(' | ')+')');
  close();
 }

 /* 2. UI: карточка, сокеты, кукла, заточка, RU/EN */
 {
  const {w,errs,close}=mountGame();
  const ev=c=>w.eval(c);
  const $=id=>w.document.getElementById(id);
  const q=s=>w.document.querySelector(s);
  const qa=s=>[...w.document.querySelectorAll(s)];
  newChar(w);
  const origRandom=w.Math.random;
  ev(`(()=>{
   state.level=50;state.profession='knight';state.credits=100000;state.inventory=[];state.equipped={};
   state.broochSockets=[null,null,null];state.braceletSockets=[];state.bracelet2Sockets=[];
   const mk=(id,uid,en)=>{const it=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG[id])));it.uid=uid;it.enchant=en||0;state.inventory.push(it);return it};
   const br=mk('brooch_ashengard','u_br',2);state.equipped.brooch=br;
   mk('gem_ruby','u_ruby',0);mk('gem_sapphire','u_sap',0);mk('talisman_valendor','u_tal',0);mk('agathion_ignis','u_ag',0);
   addStackToInventory('scroll_mystic',5);saveState();renderAll();
  })();`);
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  assert(q('.item-card')&&q('.item-card-sockets .ic-ench-cur').textContent==='0 / 3'&&q('.item-card-sockets').textContent.includes('Камни')&&q('.item-card-inline-btn[data-card-action="sockets"]').textContent.includes('Открыть ячейки'),'карточка надетой броши: секция камней 0 / 3 и кнопка открытия ячеек');
  assert($('modal-body').textContent.includes('Ячеек: 3 / 7')&&$('modal-body').textContent.includes('+1')&&$('modal-body').textContent.includes('+10'),'карточка контейнера показывает число ячеек и таблицу заточки +1..+10');
  q('.item-card-inline-btn[data-card-action="sockets"]').click();
  assert(qa('.bracelet-socket').length===3&&q('.modal-window').textContent.includes('Брошь'),'окно ячеек броши показывает 3 открытые ячейки');
  qa('.bracelet-socket')[0].click();
  const picker=qa('.queue-picker-item');
  assert(picker.length===2&&picker.every(b=>b.textContent.includes('Рубин')||b.textContent.includes('Сапфир')),'в выборе для броши только камни из инвентаря');
  picker[0].click();
  assert(ev('state.broochSockets[0]')==='u_ruby'&&$('toast-container').textContent.includes('Камень вставлен'),'камень вставлен в ячейку 0, показан тост');
  const patkWith=ev('calcDerivedStats(state.baseStats,state.equipped).pAtk');
  assert(qa('.bracelet-socket.filled').length===1,'после вставки ячейка отмечена заполненной');
  qa('.bracelet-socket')[0].click();
  assert(ev('state.broochSockets[0]')===null&&ev('calcDerivedStats(state.baseStats,state.equipped).pAtk')<patkWith,'повторный клик извлекает камень и снимает его статы');
  w.closeModal();

  // Вставка через карточку предмета из инвентаря
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  const rubyCell=q('.inv-cell[data-inv-key="u:u_ruby"]');
  assert(!!rubyCell,'камень виден в инвентаре');
  rubyCell.click();
  assert(q('.item-card-btn[data-card-action="insert_socket"]')&&!q('.item-card-btn[data-card-action="insert_socket"]').disabled&&q('.item-card-btn[data-card-action="insert_socket"]').textContent==='Вставить в брошь','карточка камня: активная кнопка вставки в брошь');
  q('.item-card-btn[data-card-action="insert_socket"]').click();
  assert(ev('state.broochSockets[0]')==='u_ruby'&&ev('isItemSocketed(state.inventory.find(i=>i.uid==="u_ruby"))'),'вставка через карточку сохраняет uid в сокете');
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  const rubyCell2=q('.inv-cell[data-inv-key="u:u_ruby"]');
  assert(rubyCell2.classList.contains('socketed'),'вставленный камень помечен в инвентаре');
  rubyCell2.click();
  assert(q('.item-card-btn[data-card-action="sell"]').disabled&&$('modal-body').textContent.includes('контейнере'),'вставленный камень нельзя продать до извлечения');
  w.closeModal();

  // Кукла: 7 слотов и замок сверх лимита (брошь +2 = 3 ячейки)
  w.openCharacter();w.switchCharTab('inventory');
  const minis=qa('.equip-mini-slot');
  assert(minis.length===7&&minis[0].classList.contains('filled')&&minis.slice(1,3).every(m=>!m.classList.contains('locked'))&&minis.slice(3).every(m=>m.classList.contains('locked')),'кукла: 7 ячеек, 3 открыты для броши +2, остальные заблокированы');
  minis[3].click();
  assert($('toast-container').textContent.includes('Предел ячеек: 3'),'клик по закрытой ячейке показывает лимит ячеек');

  // Заточка мистической броши +2 -> +3 и безопасная неудача
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  q('.item-card-btn[data-card-action="enchant"]').click();
  assert($('modal-body').textContent.includes('Безопасная заточка')&&$('modal-body').textContent.includes('Свиток модификации особого снаряжения')&&$('modal-body').textContent.includes('в наличии: 5'),'окно заточки: безопасная заточка, строка свитка и остаток 5');
  const statLines=qa('.enchant-stat-line').map(el=>el.textContent).join(' | ');
  assert(statLines.includes('Ф. защита')&&statLines.includes('М. защита')&&q('.enchant-level-row').textContent.includes('+3'),'предпросмотр +3 показывает изменяющиеся статы таблицы');
  w.Math.random=()=>0;
  q('.enchant-action-btn').click();
  assert(ev('state.equipped.brooch.enchant')===3&&ev('getEnchantScrollCount(state.equipped.brooch)')===4&&$('modal-body').textContent.includes('Успех! Заточка +3'),'успешная заточка +3 расходует свиток и обновляет окно');
  assert(ev('getContainerSocketCapacity(state.equipped.brooch)')===3&&q('.enchant-scroll-row')&&$('modal-body').textContent.includes('в наличии: 4'),'после +3 ёмкость контейнера 3, свитков 4');
  w.Math.random=()=>0.99;
  q('.enchant-action-btn').click();
  assert(ev('state.equipped.brooch.enchant')===3&&ev('state.equipped.brooch')!==null&&ev('getEnchantScrollCount(state.equipped.brooch)')===3&&$('modal-body').textContent.includes('Неудача: свиток сгорел, предмет сохранён (+3)'),'безопасная неудача: свиток сгорел, брошь сохранилась на +3');
  q('.enchant-modal-close').click();

  // Универсальные сокеты для браслетов талисманов и агатионов
  ev(`(()=>{
   state.equipped.bracelet=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.bracelet_talisman)));
   state.equipped.bracelet.uid='u_bt';state.equipped.bracelet.enchant=0;state.braceletSockets=[null,null];state.bracelet1Sockets=[null,null];
   state.equipped.bracelet2=normalizeItem(JSON.parse(JSON.stringify(MYSTIC_CATALOG.bracelet_agathion)));
   state.equipped.bracelet2.uid='u_ba';state.equipped.bracelet2.enchant=0;state.bracelet2Sockets=[null,null];
   validateState();saveState();renderAll();
  })();`);
  ev('insertItemIntoContainer(state.inventory.find(i=>i.uid==="u_tal"))');
  ev('insertItemIntoContainer(state.inventory.find(i=>i.uid==="u_ag"))');
  assert(ev('state.braceletSockets[0]==="u_tal"&&state.bracelet2Sockets[0]==="u_ag"&&state.bracelet1Sockets[0]==="u_tal"'),'талисманы и агатионы вставляются в свои браслеты, bracelet1Sockets синхронизируется');
  const beforeAg=ev('calcDerivedStats(state.baseStats,state.equipped).pAtk');
  assert(ev('state.bracelet2Sockets.length')===2&&beforeAg>0,'вставленный агатион учитывается в статах');

  // EN-локализация карточек и окна сокетов
  w.setLang('en');
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  assert(!cyr.test($('modal-body').textContent)&&!cyr.test(qa('#modal-body [title],#modal-body [aria-label]').map(e=>(e.getAttribute('title')||'')+(e.getAttribute('aria-label')||'')).join('|')),'EN-карточка мистического контейнера без кириллицы');
  q('.item-card-inline-btn[data-card-action="sockets"]').click();
  assert(!cyr.test($('modal-body').textContent)&&!!q('.bracelet-socket')&&q('.modal-window').textContent.includes('Brooch')&&$('modal-body').textContent.includes('Gems'),'EN-окно ячеек броши без кириллицы');
  w.closeModal();
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  w.document.querySelector('.inv-cell[data-inv-key="u:u_sap"]').click();
  assert(!cyr.test($('modal-body').textContent)&&q('.item-card-btn[data-card-action="insert_socket"]').textContent==='Insert into brooch','EN-карточка камня: Insert into brooch без кириллицы');
  w.closeModal();
  w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  w.document.querySelector('.equip-slot[data-doll-slot="brooch"]').click();
  q('.item-card-btn[data-card-action="enchant"]').click();
  const enBody=$('modal-body');
  assert(!cyr.test(enBody.textContent)&&enBody.textContent.includes('Safe enchant')&&enBody.textContent.includes('Special Equipment Modification Scroll')&&qa('.enchant-stat-line').length>=2,'EN-окно заточки мистического предмета без кириллицы, со строкой свитка и предпросмотром');
  w.closeModal();
  w.setLang('ru');
  w.Math.random=origRandom;
  assert(errs.length===0,'нет JS-ошибок в UI-блоке ('+errs.join(' | ')+')');
  close();
 }
 if(process.exitCode)process.exit(process.exitCode);
})().catch(e=>{console.error(e);process.exit(1)});
