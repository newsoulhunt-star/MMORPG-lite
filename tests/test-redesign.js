const {mountGame}=require('./lib/harness');
const {readAppFile}=require('./lib/app-files');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
const delay=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
 const {w,errs,close}=mountGame();
 const $=id=>w.document.getElementById(id);
 const ev=code=>w.eval(code);
 const html=readAppFile('index.html');
 const css=readAppFile('style.css');
 const audioSrc=readAppFile('sound/audio.js');

 w.goToLogin();
 $('login-user').value='Redesign_'+Math.random();
 $('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('RedesignTester');
 w.selectCreationClass('warrior');
 w.confirmCreation();
 w.closeModal();
 assert(ev('currentScreen')==='city','старт в городе');

 /* 1. HUD: однострочный компактный flex, без старой городской кнопки и сброса */
 assert(!$('hdr-city')&&!$('hdr-reset')&&!$('btn-mute')&&!$('btn-lang'),'в HUD нет старых кнопок города/сброса/звука/языка');
 assert(/header\{[^}]*width:100%;max-width:100vw;box-sizing:border-box;overflow:hidden/.test(css)&&/header\{[^}]*flex-wrap:nowrap/.test(css),'HUD — однострочный flex без переполнения по ширине');
 assert(css.includes('.hud-settings{display:flex;align-items:center;gap:2px;flex-shrink:0;min-width:0;flex-wrap:nowrap}')&&!css.includes('.hud-settings{display:grid'),'блок настроек HUD — flex вместо сетки 3×2');
 const settings=$('hud-settings');
 assert(settings&&settings.children.length===4&&settings.children[0]===$('btn-settings')&&settings.children[1]===$('btn-fullscreen')&&settings.children[2]===$('quest-tracker')&&settings.children[3].classList.contains('hud-gold'),'HUD справа: ⚙️ настройки, полный экран, трекер, золото');
 assert($('btn-settings').textContent.includes('⚙️')&&$('btn-codex').textContent.includes('📖')&&$('btn-codex').parentElement.classList.contains('hud-right')&&$('btn-codex').parentElement.lastElementChild===$('btn-codex'),'⚙️ настройки в hud-settings и 📖 справочник крайний справа');

 /* 2. Формат золота и полная сумма */
 assert(ev('formatShortGold(0)')==='0'&&ev('formatShortGold(999)')==='999','formatShortGold: до 999 точно');
 assert(ev('formatShortGold(1000)')==='1k'&&ev('formatShortGold(2500)')==='2.5k'&&ev('formatShortGold(999999)')==='999.9k','formatShortGold: 1000..999999 в k, floor до 1 знака без .0');
 assert(ev('formatShortGold(1000000)')==='1kk'&&ev('formatShortGold(1566329)')==='1.5kk','formatShortGold: от миллиона в kk');
 assert(ev('formatFullGold(1566329)')==='1 566 329'&&ev('formatFullGold(999)')==='999','formatFullGold: полная сумма с пробелами');
 ev('state.credits=1566329;renderAll();');
 assert($('hdr-credits').textContent==='1.5kk','HUD показывает сокращённое золото через formatShortGold');
 assert($('hud-gold').title.includes('1 566 329'),'тултип золота HUD содержит полную сумму');
 w.openCharacter();
 assert($('char-gold-full').textContent.includes('1 566 329')&&$('char-gold-full').querySelector('.coin-icon'),'внизу справа окна персонажа — полная сумма с монетой');
 assert($('skills-info').textContent.includes('1.5kk')&&$('skills-info').querySelector('strong[title*="1 566 329"]'),'вкладка умений: короткое золото и полное в подсказке');
 w.closeCharacter();
 assert(ev('currentScreen')==='city','закрытие персонажа возвращает в город');

 /* 3. Настройки: язык, звук, 3 ползунка, сохранение и сброс */
 $('btn-settings').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-title').textContent==='Настройки','⚙️ открывает модалку настроек');
 const sliders=[...w.document.querySelectorAll('#modal-body .settings-slider')];
 assert(sliders.length===3&&sliders.map(x=>x.id).join(',')==='settings-music-range,settings-sfx-range,settings-notify-range'&&sliders.every(x=>x.min==='0'&&x.max==='100'),'3 ползунка громкости 0–100%');
 assert($('settings-lang-ru')&&$('settings-lang-en')&&$('settings-fullscreen-btn')&&$('settings-mute-toggle'),'в настройках есть RU/EN, Fullscreen, звук Вкл/Выкл');
 w.settingsVolumeInput('music','40');
 w.settingsVolumeInput('sfx','60');
 w.settingsVolumeInput('notify','20');
 const stored=JSON.parse(w.localStorage.getItem('old_city_volumes'));
 assert(stored&&stored.musicVolume===40&&stored.sfxVolume===60&&stored.notifyVolume===20,'громкости сохраняются в localStorage');
 assert(ev('getMusicVolume()')===40&&ev('getSfxVolume()')===60&&ev('getNotifyVolume()')===20,'геттеры громкостей возвращают сохранённые значения');
 assert($('settings-music-val').textContent==='40%'&&$('settings-notify-val').textContent==='20%','подписи ползунков обновляются');
 ev('startCityMusic()');
 const cityVol=ev('cityMusicAudio&&cityMusicAudio.volume');
 assert(typeof cityVol==='number'&&Math.abs(cityVol-ev('CITY_MUSIC_VOLUME')*0.4)<1e-6,'musicVolume применяется к музыке города');
 w.settingsVolumeInput('music','0');
 assert(ev('cityMusicAudio.volume')===0,'громкость музыки 0% глушит трек');
 w.settingsVolumeInput('music','100');
 assert(audioSrc.includes('gain.gain.setValueAtTime(0.05*(notifyVolume/100)')&&audioSrc.includes('(sfxVolume/100)'),'SFX и уведомления используют свои громкости');
 w.settingsToggleMute();
 assert(ev('soundMuted')===true&&$('settings-mute-toggle').textContent.includes('Выкл'),'кнопка звука в настройках выключает звук');
 w.settingsToggleMute();
 assert(ev('soundMuted')===false&&$('settings-mute-toggle').textContent.includes('Вкл'),'повторное нажатие включает звук');
 w.settingsChangeLang('en');
 assert(ev('uiLang')==='en'&&$('modal-title').textContent==='Settings','смена языка из настроек перерисовывает модалку на EN');
 assert(!cyr.test($('modal-backdrop').textContent),'модалка настроек EN без кириллицы');
 w.settingsChangeLang('ru');
 assert(ev('uiLang')==='ru'&&$('modal-title').textContent==='Настройки','возврат на русский из настроек');
 const resetAction=[...w.document.querySelectorAll('#modal-actions button')].find(b=>b.textContent.includes('Сбросить прогресс'));
 assert(!!resetAction,'внизу настроек есть кнопка сброса прогресса');
 resetAction.click();
 await delay(30);
 assert($('modal-backdrop').style.display==='flex'&&/Сброс/.test($('modal-title').textContent)&&[...w.document.querySelectorAll('#modal-actions button')][0].textContent==='Да, сбросить','сброс из настроек открывает подтверждение');
 [...w.document.querySelectorAll('#modal-actions button')][1].click();
 assert($('modal-backdrop').style.display==='none','отмена подтверждения закрывает модалку');
 assert(ev('currentScreen')==='city'&&ev('state.created')===true,'отмена сброса сохраняет игру');

 /* 4. Навигация «Назад» на всех экранах */
 for(const s of ['tavern','trade','hunt','arena','craft','mine']){
  w.switchTab('city');
  w.switchTab(s);
  const btn=w.document.querySelector('#screen-'+s+' .card-header button');
  assert(!!btn&&btn.textContent.includes('← Ашенгард'),'экран '+s+': кнопка ← Ашенгард в шапке');
  btn.click();
  assert(ev('currentScreen')==='city','экран '+s+': возврат в город одним кликом');
 }
 w.enterCityLocation('trade');
 w.openShopVendor('wonder');
 assert($('shop-back-btn').textContent==='← Торговый квартал','магазин: кнопка ← Торговый квартал');
 $('shop-back-btn').click();
 assert(ev('currentScreen')==='trade','магазин возвращает в торговый квартал');
 w.enterCityLocation('craft');
 w.openCraftNpc('crafter');
 assert($('workshop-back-btn').textContent==='← Ремесленный квартал','мастерская: кнопка ← Ремесленный квартал');
 $('workshop-back-btn').click();
 assert(ev('currentScreen')==='craft','мастерская возвращает в ремесленный квартал');
 w.enterCityLocation('hunt');
 w.openHuntZone('forest');
 assert($('forest-back-btn').textContent==='← Охотничьи угодья','зона охоты: кнопка ← Охотничьи угодья');
 $('forest-back-btn').click();
 assert(ev('currentScreen')==='hunt','зона возвращает в охотничьи угодья');
 w.switchTab('city');
 w.openCharacter();
 const charBack=w.document.querySelector('.char-footer button');
 assert(charBack&&charBack.textContent.includes('← Ашенгард'),'окно персонажа: кнопка ← Ашенгард внизу');
 w.eval("state.created=true;");
 w.enterCityLocation('hunt');
 w.openCharacter();
 assert(ev('currentScreen')==='character','персонаж открывается из охотничьих угодий');
 w.document.querySelector('.char-footer button').click();
 assert(ev('currentScreen')==='city','из персонажа (открыт из охоты) возврат сразу в город');
 w.openCodex();
 assert($('codex-back-btn').textContent.includes('← Назад'),'справочник: кнопка ← Назад');
 $('codex-back-btn').click();
 assert(ev('currentScreen')==='city','справочник закрывается в город');

 /* 5. NPC-чипы и модалка NPC */
 w.switchTab('tavern');
 assert(!w.document.querySelector('#screen-tavern .npc-box')&&!w.document.querySelector('#screen-tavern .npc-card'),'в теле таверны нет громоздких карточек NPC');
 const chips=[...w.document.querySelectorAll('#tavern-npc-chips .npc-chip')];
 assert(chips.length===2&&$('tavern-npc-myrta')&&$('tavern-npc-aldric')&&$('npc-quest-badge-aldric').style.display==='block'&&$('npc-quest-badge-aldric').textContent==='!','в таверне компактные кликабельные чипы NPC с маркером квеста');
 ev('state.currentHp=1;state.credits=0;saveState();renderAll();');
 $('tavern-npc-myrta').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-title').textContent.includes('Мирта')&&$('modal-body').querySelector('.npc-modal-avatar')&&$('modal-body').querySelector('.npc-modal-quote'),'чип Мирты открывает модалку NPC L2-стиля');
 const healBtn=[...w.document.querySelectorAll('#modal-actions button')].find(b=>b.textContent.includes('Лечиться бесплатно'));
 assert(!!healBtn,'в модалке Мирты есть кнопка Лечиться бесплатно');
 healBtn.click();
 await delay(30);
 assert(ev('state.currentHp')===ev('calcDerivedStats(state.baseStats,state.equipped).maxHp')&&ev('state.credits')===0,'бесплатное лечение из модалки Мирты восстанавливает HP за 0 золота');
 $('tavern-npc-aldric').click();
 assert($('modal-title').textContent.includes('Алдрик')&&w.document.querySelectorAll('#npc-modal-quests .quest-card').length>=1&&$('npc-modal-quests').textContent.includes('Первый шаг'),'модалка Алдрика показывает список квестов');
 w.closeModal();
 w.switchTab('city');
 w.switchTab('hunt');
 w.openHuntZone('forest');
 const zoneChip=w.document.querySelector('#forest-npc .npc-chip');
 assert(!!zoneChip&&$('forest-npc').classList.contains('npc-box')&&!zoneChip.textContent.includes('«'),'в зоне охоты — компактный чип NPC без цитаты в теле локации');
 zoneChip.click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-body').querySelector('.npc-modal-avatar')&&$('modal-body').querySelector('.npc-modal-quests'),'чип зонного NPC открывает модалку с заданиями');
 w.closeModal();

 /* 6. Художественное описание зоны внизу лесного лобби */
 const note=$('forest-note');
 const noteText=note.textContent;
 assert(noteText.length>10&&!/элит|штраф|трофе|фарм/i.test(noteText),'#forest-note содержит только художественное описание без системного текста про элиту/штраф');
 const list=$('forest-enemy-list');
 assert((list.compareDocumentPosition(note)&4)!==0,'#forest-note расположен внизу под списком врагов');
 assert(/\.forest-note\{font-family:'Cinzel','Cormorant Garamond',Georgia,serif;[^}]*color:#d9c18f;[^}]*text-shadow:/.test(css),'.forest-note оформлен фэнтези-шрифтом с золотисто-пергаментным оттенком и тенью');

 /* 7. Drill-down: категории → подкатегории/грейды (сводно) */
 w.switchTab('city');
 w.openShopVendor('wonder');
 assert([...w.document.querySelectorAll('#shop-tabs .filter-chip')].map(b=>b.getAttribute('data-filter-category')).join(',')==='jewelry,consumables','лавка: уровень 1 — только непустые категории');
 w.document.querySelector('#shop-tabs [data-filter-category="consumables"]').click();
 assert(w.document.querySelectorAll('#shop-grid .compact-item').length===6&&$('shop-crumbs').querySelector('[data-drill-back]'),'расходники показываются сразу сеткой, есть кнопка Назад');
 $('shop-crumbs').querySelector('[data-drill-back]').click();
 assert(w.document.querySelectorAll('#shop-grid .compact-item').length===0&&$('shop-crumbs').style.display==='none','Назад в лавке возвращает к категориям');
 w.leaveShop();
 w.switchTab('city');
 w.openCodex();
 assert(ev("codexFilters.category==='all'")&&w.document.querySelectorAll('#codex-cats .filter-chip').length===6,'кодекс: 6 категорий на первом уровне, включая Особое снаряжение');
 w.document.querySelector('#codex-cats [data-filter-category="armor"]').click();
 assert(w.document.querySelectorAll('#codex-subtypes .filter-chip').length>0&&w.document.querySelectorAll('#codex-content [data-codex-item]').length===0,'кодекс: броня — типы без списка');
 w.document.querySelector('#codex-subtypes .filter-chip').click();
 assert(!w.document.getElementById('codex-grades')&&w.document.querySelectorAll('#codex-content [data-codex-item]').length===80,'кодекс: выбор типа брони сразу показывает все предметы по грейдам без кнопок грейдов');
 assert(w.document.querySelectorAll('#codex-content .codex-drill-group').length>0,'кодекс: броня разбита на блоки сетов по грейдам');
 w.document.querySelector('#codex-cats [data-filter-category="special"]').click();
 assert(w.document.querySelectorAll('#codex-content [data-codex-item]').length===27&&w.document.querySelectorAll('#codex-content .tier-special').length>=27,'кодекс: особое снаряжение показывается сразу с фиолетовыми рамками');
 w.document.querySelector('#codex-cats [data-filter-category="jewelry"]').click();
 assert(w.document.querySelectorAll('#codex-content [data-codex-item]').length===50&&w.document.querySelectorAll('#codex-content .codex-drill-group').length===5,'кодекс: аксессуары сразу по грейдам');
 $('codex-back-btn').click();
 assert(ev('currentScreen')==='city','кодекс закрывается в город');
 assert(errs.length===0,'нет ошибок окна: '+errs.join(' | '));
 close();
})();
