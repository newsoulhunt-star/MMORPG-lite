const fs=require('fs'),path=require('path');
const {mountGame}=require('./lib/harness');
const {readAppFile}=require('./lib/app-files');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
const dir=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
const codexSrc=readAppFile('ui/codex.js');
const {w,errs,close}=mountGame();
const $=id=>w.document.getElementById(id);
const ev=c=>w.eval(c);

/* Статические проверки подключения и стилей */
assert(html.includes('id="btn-codex"')&&html.includes('onclick="openCodex()"'),'кнопка кодекса есть в HUD');
assert(html.includes('id="screen-codex"')&&html.includes('id="codex-content"')&&html.includes('id="codex-controls"'),'экран кодекса и контейнеры в разметке');
assert(html.includes('<script src="./ui/codex.js?v=68"></script>'),'скрипт кодекса подключён');
assert(css.includes('.codex-body{')&&css.includes('.codex-content{')&&css.includes('.hud-codex{'),'стили кодекса добавлены');
assert(!codexSrc.includes('💰'),'в кодексе нет эмодзи монеты (используется COIN_ICON)');
assert(codexSrc.includes('COIN_ICON'),'монеты в кодексе выводятся через COIN_ICON');

w.goToLogin();
$('login-user').value='Codex_'+Math.random();
$('login-pass').value='x';
w.submitLogin({preventDefault(){}});
w.setCreationNick('CodexTester');
w.selectCreationClass('warrior');
w.confirmCreation();

/* Каталог: 207 предметов, категории, грейды, источники */
const catalog=ev('getCodexCatalog()');
assert(catalog.length===207,'каталог содержит 207 предметов');
assert(new Set(catalog.map(e=>e.id)).size===207,'id предметов уникальны');
const byCat={};
catalog.forEach(e=>{byCat[e.category]=(byCat[e.category]||0)+1});
assert(byCat.weapon===31&&byCat.armor===84&&byCat.jewelry===73&&byCat.scroll===11&&byCat.crystal===2&&byCat.consumable===1&&byCat.material===5,'категории предметов посчитаны верно');
assert(catalog.every(e=>e.item&&(e.item.name||e.item.nameEn)),'у всех предметов есть название');
assert(catalog.every(e=>e.grade==null||['NG','D','C','B','A','S','MYSTIC'].indexOf(e.grade)>=0),'грейды предметов корректны');
assert(catalog.every(e=>ev('getCodexItemSources('+JSON.stringify(e.id)+')').length>0),'у каждого предмета есть источник получения');
const sources=id=>ev('getCodexItemSources('+JSON.stringify(id)+')').map(g=>g.key);
assert(sources('heal_potion').indexOf('shop')>=0,'зелье лечения: покупка в лавке');
assert(sources('scroll_d_weapon').indexOf('shop')>=0&&sources('scroll_d_weapon').indexOf('drops')>=0&&sources('scroll_d_weapon').indexOf('quests')>=0,'свиток заточки: лавка, дроп и квесты');
assert(sources('brooch_ashengard').indexOf('craft')>=0&&sources('brooch_ashengard').indexOf('shop')>=0,'мистический предмет: крафт и лавка');
assert(sources('crystal_b').indexOf('destroy')>=0,'кристалл B: разрушение при заточке');
assert(sources('mat_d').indexOf('drops')>=0,'материал: добыча с монстров');

/* Открытие/закрытие и возврат */
assert(ev('currentScreen')==='city','старт в городе');
ev('openCodex()');
assert(ev('currentScreen')==='codex'&&$('screen-codex').classList.contains('active'),'кодекс открывается с экрана города');
assert($('btn-codex').classList.contains('current'),'кнопка кодекса отмечена активной');
assert($('codex-tab-btn-items').classList.contains('active'),'по умолчанию вкладка предметов');
ev("switchCodexTab('mobs')");
w.switchTab('character');
assert(ev('currentScreen')==='codex','из кодекса нельзя уйти на чужой экран');
ev('closeCodex()');
assert(ev('currentScreen')==='city','закрытие возвращает в город');
assert(!$('btn-codex').classList.contains('current'),'подсветка кнопки снимается после закрытия');
ev('openCodex()');

/* Вкладки: монстры, боссы, механики, арена и будущие зоны */
ev("switchCodexTab('mobs')");
assert(w.document.querySelectorAll('[data-codex-zone]').length===14,'13 зон охоты + арена');
assert(w.document.querySelectorAll('[data-codex-mob]').length>0&&w.document.querySelectorAll('.codex-mechanic').length===13,'монстры и 13 механик боссов');
assert(w.document.querySelectorAll('[data-codex-future]').length===4,'4 будущие зоны');
assert($('codex-content').textContent.indexOf('Арена')>=0,'блок арены отображается');
const bossCard=w.document.querySelector('.codex-mob-card.boss');
assert(bossCard&&bossCard.querySelector('.compact-card-boss-tag'),'карточка босса помечена');

/* Вкладка классов */
ev("switchCodexTab('classes')");
assert(w.document.querySelectorAll('[data-codex-class]').length===11,'2 базовых класса + 6 профессий + 3 вторых профессии');
assert(w.document.querySelectorAll('.codex-talent').length===45,'15 талантов у каждой второй профессии');
assert(w.document.querySelector('.codex-class-card').textContent.length>0,'карточка класса содержит умения');
const poacherCard=w.document.querySelector('[data-codex-class="poacher"]');
assert(poacherCard && poacherCard.textContent.includes('Браконьер') && poacherCard.textContent.includes('Стрела Смерти') && poacherCard.querySelectorAll('.codex-talent').length===15,'в кодексе есть карточка Браконьера с 15 талантами');

/* Фильтры и поиск предметов */
ev("switchCodexTab('items')");
ev("setCodexCategory('weapon')");
assert(ev('getCodexFilteredItems().length')===31,'фильтр категории «Оружие»');
assert(w.document.querySelectorAll('[data-codex-item]').length===0&&w.document.querySelectorAll('#codex-subtypes .filter-chip').length>=2,'drill-down: на 1 уровне подкатегории оружия без списка предметов');
w.document.querySelector('#codex-subtypes [data-filter-subtype="dagger"]').click();
assert(w.document.querySelectorAll('#codex-content [data-codex-item]').length===15&&w.document.querySelectorAll('.codex-drill-group').length===5,'drill-down: подкатегория Кинжал даёт список по грейдам NG→A (3 предмета на грейд)');
assert(w.document.getElementById('codex-crumbs').textContent.includes('Назад')&&w.document.getElementById('codex-crumbs').textContent.includes('Оружие'),'хлебные крошки и кнопка Назад в кодексе');
w.document.querySelector('#codex-crumbs [data-codex-back]').click();
assert(w.document.querySelectorAll('#codex-subtypes .filter-chip').length>=2&&w.document.querySelectorAll('[data-codex-item]').length===0,'Назад возвращает к подкатегориям');
w.document.querySelector('#codex-crumbs [data-codex-back]').click();
assert(w.document.querySelectorAll('#codex-cats .filter-chip').length===5,'Назад возвращает к категориям');
w.document.querySelector('#codex-cats [data-filter-category="armor"]').click();
assert(w.document.querySelectorAll('#codex-subtypes .filter-chip').length>0&&w.document.querySelectorAll('[data-codex-item]').length===0,'броня: уровень 2 — типы брони');
w.document.querySelector('#codex-subtypes .filter-chip').click();
assert(w.document.querySelectorAll('#codex-grades .filter-chip').length>0&&w.document.querySelectorAll('[data-codex-item]').length===0,'броня: уровень 3 — грейды');
w.document.querySelector('#codex-grades [data-filter-grade="NG"]').click();
assert(w.document.querySelectorAll('#codex-content .codex-drill-group').length===4&&w.document.querySelectorAll('#codex-content [data-codex-item]').length===20,'броня: список разбит на блоки сетов (3 сета по 5 + стартовые предметы)');
w.document.querySelector('#codex-cats [data-filter-category="consumables"]').click();
assert(w.document.querySelectorAll('#codex-subtypes .filter-chip').length===0&&w.document.querySelectorAll('#codex-content [data-codex-item]').length===14,'расходники показываются сразу компактной сеткой');
ev("setCodexCategory('all');setCodexGrade('D')");
assert(ev('getCodexFilteredItems().length')===32,'фильтр грейда D');
ev("setCodexGrade('none')");
assert(ev('getCodexFilteredItems().length')===6,'фильтр «Без грейда»');
ev("setCodexGrade('all');applyCodexSearch('Кинжал')");
const ruSearch=ev('getCodexFilteredItems().length');
assert(ruSearch>0,'поиск по русскому названию');
ev("applyCodexSearch('zzzz-no-such-item')");
assert($('codex-content').querySelector('.codex-empty'),'пустой поиск показывает заглушку');
ev("applyCodexSearch('')");

/* Карточка предмета и источники */
ev("openCodexItem('heal_potion')");
assert($('modal-backdrop').style.display!=='none'&&!!$('modal-body').querySelector('.item-card'),'карточка предмета открывается из кодекса');
assert(!!$('modal-body').querySelector('.codex-sources'),'в карточке есть блок «Как получить»');
assert($('modal-body').querySelectorAll('[data-source-group]').length>0,'группы источников отрисованы');
const closeBtn=$('modal-body').querySelector('[data-card-action="close"]');
assert(!!closeBtn,'в карточке есть кнопка закрытия');
closeBtn.click();
assert($('modal-backdrop').style.display==='none','кнопка закрытия закрывает карточку');
assert(ev('currentScreen')==='codex','после закрытия карточки кодекс остаётся открыт');

/* Бой блокирует открытие кодекса */
ev('closeCodex()');
w.startCombat('rat','forest');
w.stopCombatTick();
const before=ev('currentScreen');
ev('openCodex()');
assert(before==='combat'&&ev('currentScreen')==='combat','во время боя кодекс не открывается');
ev('combat.finished=true');

/* EN-локализация без кириллицы */
ev("setLang('en')");
ev('openCodex()');
for(const tab of ['items','mobs','classes']){
 ev("switchCodexTab('"+tab+"')");
 const text=$('screen-codex').textContent;
 const m=text.match(cyr);
 assert(!m,'EN-вкладка '+tab+' без кириллицы');
}
ev("switchCodexTab('items')");
ev("openCodexItem('heal_potion')");
assert(!cyr.test($('modal-body').textContent),'EN-карточка предмета без кириллицы');
assert($('modal-body').querySelector('.codex-sources-title').textContent==='How to obtain','EN-заголовок источников');
ev('closeModal()');
assert($('codex-title').textContent==='Codex','EN-заголовок экрана');
assert(errs.length===0,'нет ошибок выполнения');
close();
process.exit(process.exitCode||0);
