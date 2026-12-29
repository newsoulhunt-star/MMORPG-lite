const {mountGame}=require('./lib/harness');
function mount(savedLang){return mountGame({savedLang});}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
(async()=>{
 /* 1. RU по умолчанию, переключатель на объединённом экране, сохранение выбора */
 const a=mount();
 let w=a.w;
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 assert(w.eval('uiLang')==='ru' && w.document.documentElement.lang==='ru','по умолчанию русский язык');
 assert(w.document.title==='Браузерная РПГ — Ашенгард'&&w.eval("CITIES.ashengard.name==='Ашенгард'&&CITIES.ashengard.nameEn==='Ashengard'&&SAVE_KEY==='old_city_rpg_v5'"),'заголовок и данные столицы Ашенгард, ключ сейва прежний');
 assert(cyr.test(q('#screen-login').textContent) && q('#screen-login').textContent.includes('CROWN OF ASHES') && q('#screen-login').textContent.includes('ВОЙТИ В МИР'),'экран входа на русском: бренд CROWN OF ASHES и кнопка ВОЙТИ В МИР');
 assert(!q('.login-hint')&&!q('#screen-login .login-label')&&$('login-user').getAttribute('placeholder')==='Логин'&&$('login-pass').getAttribute('placeholder')==='Пароль'&&$('login-user').getAttribute('aria-label')==='Логин'&&$('login-pass').getAttribute('aria-label')==='Пароль','русские плейсхолдеры Логин/Пароль и aria-label без текстовых меток и подсказки');
 assert(q('#screen-splash').textContent.includes('CROWN OF ASHES') && q('#screen-splash').textContent.includes('CHRONICLE I: NEW DAWN') && q('.splash-start-label').textContent==='НАЖМИТЕ, ЧТОБЫ НАЧАТЬ' && q('#screen-splash .splash-rune-ornament-svg'),'сплэш на русском: логотип, рунический орнамент и НАЖМИТЕ, ЧТОБЫ НАЧАТЬ');
 assert($('lang-fab').textContent==='RU' && $('btn-lang-combat').textContent==='RU','кнопки языка показывают RU');
 $('lang-fab').click();
 assert(w.eval('uiLang')==='en' && w.document.documentElement.lang==='en','клик по кнопке включает английский');
 assert(w.localStorage.getItem('old_city_lang')==='en','выбор языка сохранён в localStorage');
 assert(w.document.title==='Browser RPG — Ashengard'&&w.eval("RU_EN['Ашенгард']==='Ashengard'&&RU_EN['Старый Город']===undefined&&!Object.values(RU_EN).includes('Old City')"),'EN: заголовок Ashengard и обновлённый словарь без Old City');
 assert(w.eval('state.lang')==='en','язык синхронизирован с state.lang');
 assert($('lang-fab').textContent==='EN' && $('btn-lang-combat').textContent==='EN','кнопки языка показывают EN');
 assert(q('#screen-login').textContent.includes('CROWN OF ASHES') && q('#screen-login').textContent.includes('CHRONICLE I: NEW DAWN') && q('#screen-login').textContent.includes('ENTER WORLD') && !cyr.test(q('#screen-login').textContent),'экран входа переведён на английский, бренд не меняется, ENTER WORLD без кириллицы');
 assert(q('#screen-splash').textContent.includes('TAP TO START') && q('.splash-start-label').textContent==='TAP TO START' && !cyr.test(q('#screen-splash').textContent),'сплэш на английском: TAP TO START без кириллицы');
 assert($('login-user').getAttribute('placeholder')==='Login'&&$('login-pass').getAttribute('placeholder')==='Password'&&$('login-user').getAttribute('aria-label')==='Login'&&$('login-pass').getAttribute('aria-label')==='Password','плейсхолдеры и aria-label логина/пароля переведены');
 $('btn-lang-combat').click();
 assert(w.eval('uiLang')==='ru' && w.localStorage.getItem('old_city_lang')==='ru'&&w.document.title==='Браузерная РПГ — Ашенгард','повторный клик возвращает русский и заголовок Ашенгарда');
 assert(q('#screen-login').textContent.includes('CROWN OF ASHES') && q('#screen-login').textContent.includes('ВОЙТИ В МИР') && $('login-user').getAttribute('placeholder')==='Логин' && $('login-pass').getAttribute('placeholder')==='Пароль','русские тексты восстановлены');
 assert(q('#screen-splash').textContent.includes('НАЖМИТЕ, ЧТОБЫ НАЧАТЬ') && q('.splash-start-label').textContent==='НАЖМИТЕ, ЧТОБЫ НАЧАТЬ','русские тексты сплэша восстановлены');
 assert(a.errs.length===0,'нет ошибок при переключении языка на экране входа');

 /* 2. Сохранённый EN применяется сразу при загрузке, проходит по всем экранам */
 const b=mount('en');
 w=b.w;
 assert(w.eval('uiLang')==='en' && w.document.documentElement.lang==='en','сохранённый английский применён при загрузке');
 assert(w.document.title==='Browser RPG — Ashengard','сохранённый EN: заголовок Ashengard');
 assert(q('#screen-login').textContent.includes('ENTER WORLD') && !cyr.test(q('#screen-login').textContent),'экран входа сразу английский');
 assert(q('#screen-splash').textContent.includes('TAP TO START') && q('.splash-start-label').textContent==='TAP TO START' && !cyr.test(q('#screen-splash').textContent),'сплэш сразу английский при сохранённом EN');
 w.goToLogin();
 assert(w.eval('currentScreen')==='login','переход на экран входа');
 $('login-user').value='Hero';$('login-pass').value='x';w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='creation','после входа открывается создание персонажа');
 assert(q('#screen-creation').textContent.includes('Character Creation'),'заголовок создания переведён');
 assert(q('.cb-name').textContent==='Warrior' && q('.cb-desc').textContent==='Weapon master: armor crushing and heavy strikes.','классы и описания переведены');
 $('btn-create-confirm').disabled=true;
 w.selectCreationClass('warrior');
 assert(q('#screen-creation').textContent.includes('Warrior') && q('#screen-creation').textContent.includes('Weapon master: armor crushing and heavy strikes.'),'выбранный класс переведён');
 assert(q('#screen-creation').textContent.includes('Humans') && q('#screen-creation').textContent.includes('Male') && q('#screen-creation').textContent.includes('Base Class'),'раса, пол и класс переведены');
 w.confirmCreation();
 assert(w.eval('currentScreen')==='city','создание завершено');
 for(const label of ['Town Square','Hunting Grounds','Tavern','Trade Quarter','Craft Quarter','Arena','Mine']){
  assert($('screen-city').textContent.includes(label),'карта города: '+label);
 }
 assert($('hud-gold')&&/^Gold: /.test($('hud-gold').title),'подсказка золота HUD переведена');
 w.switchTab('tavern');
 assert(!cyr.test($('screen-tavern').textContent),'таверна без русских строк');
 for(const s of ['Ashen Hearth Tavern','Volunteer’s First Step','Volunteer, your path begins in the Dark Forest: defeat any three beasts. Set up your skill queue in the 4 auto-battle slots and remember manual defence and the ultimate in combat.']){
  assert($('screen-tavern').textContent.includes(s),'таверна: '+s);
 }
 /* квест ещё не принят: проверим кнопку Accept, затем примем квест */
 const acceptBtn=q('#tavern-quests .quest-actions .btn');
 assert(acceptBtn && acceptBtn.textContent==='Accept','кнопка принятия квеста переведена');
 acceptBtn.click();
 assert($('tavern-quests').textContent.includes('In progress'),'статус квеста переведён');
 w.enterCityLocation('trade');
 assert(!cyr.test($('screen-trade').textContent),'торговый квартал без русских строк');
 assert($('screen-trade').textContent.includes('Trade Quarter') && $('screen-trade').textContent.includes('Wonder Shop') && $('screen-trade').textContent.includes('Weapon Seller') && $('screen-trade').textContent.includes('Armor Seller'),'продавцы торгового квартала переведены');
 w.openShopVendor('wonder');
 assert(!cyr.test($('screen-shop').textContent),'лавка чудес без русских строк');
 assert($('shop-tabs').textContent.includes('Consumables') && $('shop-tabs').textContent.includes('Accessories') && !cyr.test($('shop-tabs').textContent),'категории-фильтры лавки чудес переведены');
 const jewelryTab=q('#shop-tabs [data-filter-category="jewelry"]');
 jewelryTab.click();
 assert($('shop-subtypes').textContent.includes('Rings') && !cyr.test($('shop-subtypes').textContent),'подтипы аксессуаров переведены');
 q('#shop-subtypes [data-filter-subtype="ring"]').click();
 assert($('shop-grades').textContent.includes('NG') && !cyr.test($('shop-grades').textContent),'фильтр грейдов лавки переведён');
 $('shop-tabs').querySelector('[data-filter-category="consumables"]').click();
 const potionItem=q('#shop-grid .compact-item[data-offer-id="buy_potion"]');
 assert(potionItem && potionItem.getAttribute('aria-label').includes("Healer's Tonic") && !cyr.test(potionItem.textContent),'товар лавки переведён');
 potionItem.click();
 assert($('modal-body').textContent.includes('Restores 25 HP.') && $('modal-body').textContent.includes('Buy') && !$('shop-detail'),'карточка товара переведена, нижней панели нет');
 assert($('modal-body').textContent.includes('Purchase price'),'выбранный товар показывает цену');
 w.closeModal();
 w.openCharacter();w.switchCharTab('stats');
 assert(!cyr.test($('screen-character').textContent),'персонаж (характеристики) без русских строк');
 for(const s of ['Class: Warrior','Strength','Dexterity','P. Attack (pAtk)','Crit Chance','Final Stats','Tap a stat to view details.']){
  assert($('screen-character').textContent.includes(s),'характеристики: '+s);
 }
 w.openStatDetail('str');
 assert($('modal-title').textContent.includes('Strength') && $('modal-body').textContent.includes('+1% P. Attack') && $('modal-body').textContent.includes('Breakpoints'),'модалка характеристики переведена');
 w.closeModal();
 w.switchCharTab('skills');
 assert($('screen-character').textContent.includes('Skill Queue (auto-battle)') && $('skills-info').textContent.includes('Warrior'),'вкладка умений переведена');
 assert($('active-skills-list').textContent.includes('Cleaving Slash') && $('active-skills-list').textContent.includes('Lunge'),'названия умений переведены');
 assert($('passive-skills-list').textContent.includes('Basic Weapon Mastery') && $('passive-skills-list').textContent.includes('Basic Armor Mastery'),'пассивки переведены');
 w.openSkillDetail('w_crush');
 assert($('modal-title').textContent.includes('Lunge') && $('modal-body').textContent.includes('A quick lunge that surpasses the basic attack.') && $('modal-body').textContent.includes('Gold:') && $('modal-body').textContent.includes('Cost:') && q('#modal-actions').textContent.includes('Unlock (20 gold)'),'модалка умения переведена, показывает золото/цену');
 assert(!cyr.test($('char-pane-skills').textContent) && $('passive-col-title').textContent==='Passive (learned active)' && $('talents-box').textContent.includes('Talents'),'вкладка умений и блок талантов EN без кириллицы');
 w.closeModal();
 w.openQueuePicker(0);
 assert($('modal-title').textContent==='Skill queue slot 1' && $('modal-body').textContent.includes('Choose a skill for slot 1'),'выбор умений в очередь переведён');
 w.closeModal();
 w.eval("state.inventory.push(JSON.parse(JSON.stringify(SHOP_ITEMS[0].item))); saveState(); renderAll();");
 w.switchCharTab('inventory');
 const cell=q('#inv-grid .inv-cell');
 assert(cell,'предмет появился в инвентаре');
 cell.click();
 assert($('modal-body').textContent.includes("Healer's Tonic") && $('modal-body').textContent.includes('Restores 25 HP.') && $('modal-body').textContent.includes('Use') && $('modal-body').textContent.includes('Sell'),'карточка предмета в инвентаре переведена');
 assert(!cyr.test($('modal-body').textContent) && !cyr.test($('doll-area').textContent),'карточка предмета, инвентарь и кукла без русских строк');
 w.closeModal();
 assert([...w.document.querySelectorAll('#doll-area .equip-slot.locked')].every(el=>!cyr.test(el.title)),'подсказки закрытых слотов куклы без русских строк');
 w.switchInvSubTab('materials');
 assert(!cyr.test($('screen-character').textContent) && $('inv-grid').querySelectorAll('.inv-cell').length===5,'вкладка материалов EN: 5 материалов без кириллицы');
 w.document.querySelector('#inv-grid .inv-cell').click();
 assert(!cyr.test($('modal-body').textContent) && $('modal-body').textContent.includes('Rough Thread') && $('modal-body').textContent.includes('Basic upgrade material for crafting NG-grade Mid items.'),'карточка материала EN переведена');
 w.closeModal();
 w.switchInvSubTab('gear');
 w.closeCharacter();
 w.enterCityLocation('craft');
 assert(!cyr.test($('screen-craft').textContent) && $('screen-craft').textContent.includes('Craft Quarter') && $('screen-craft').textContent.includes('Crafter') && $('screen-craft').textContent.includes('Alchemist') && $('screen-craft').textContent.includes('Jeweler'),'ремесленный квартал переведён');
 for(const [npcId,npcName,recipeCount] of [['crafter','Master Garrett',39],['alchemist','Alchemist Vesta',0],['jeweler','Jeweler Lyra',38]]){
  w.openCraftNpc(npcId);
  assert(!cyr.test($('screen-workshop').textContent) && $('screen-workshop').textContent.includes(npcName) && $('workshop-materials').querySelectorAll('.mat-chip').length===5 && $('workshop-materials').textContent.includes('Rough Thread'),'ремесленник переведён: '+npcId);
  assert(!$('workshop-detail')&&!cyr.test($('screen-workshop').textContent),'мастерская без нижней панели и кириллицы: '+npcId);
  if(npcId==='alchemist'){
   assert($('workshop-categories').children.length===0&&$('workshop-recipe-grid').children.length===0,'пустой алхимик EN');
  }else if(npcId==='crafter'){
   assert(q('#workshop-categories').textContent.includes('Weapon')&&q('#workshop-categories').textContent.includes('Armor')&&!cyr.test($('workshop-categories').textContent),'категории крафтера EN');
   q('#workshop-categories [data-filter-category="armor"]').click();
   assert($('workshop-subtypes').textContent.includes('Light')&&!cyr.test($('workshop-subtypes').textContent),'типы брони EN');
   q('#workshop-subtypes .filter-chip').click();
   assert($('workshop-grades').textContent.includes('SPECIAL')&&!cyr.test($('workshop-grades').textContent),'грейды брони EN');
   q('#workshop-grades [data-filter-grade="NG"]').click();
   assert($('workshop-recipe-grid').querySelectorAll('.compact-item').length===5&&!cyr.test($('workshop-recipe-grid').textContent),'список рецептов EN: crafter');
  }else{
   assert(q('#workshop-categories').textContent.includes('Accessories')&&!cyr.test($('workshop-categories').textContent),'категория ювелира EN');
   q('#workshop-categories [data-filter-category="jewelry"]').click();
   assert($('workshop-subtypes').textContent.includes('Rings')&&!cyr.test($('workshop-subtypes').textContent),'подтипы ювелира EN');
   q('#workshop-subtypes [data-filter-subtype="ring"]').click();
   assert($('workshop-grades').textContent.includes('NG')&&!cyr.test($('workshop-grades').textContent),'грейды ювелира EN');
   q('#workshop-grades [data-filter-grade="NG"]').click();
   assert($('workshop-recipe-grid').querySelectorAll('.compact-item').length===1&&!cyr.test($('workshop-recipe-grid').textContent),'список рецептов EN: jeweler');
  }
 }
 w.leaveWorkshop();
 assert(w.eval('currentScreen')==='craft' && !cyr.test($('screen-craft').textContent),'возврат в ремесленный квартал');
 w.switchTab('city');
 w.switchTab('mine');
 assert(!cyr.test($('screen-mine').textContent) && $('mine-skill-info').textContent.includes('Skill “Mining”:') && $('mine-ore-list').textContent.includes('No ores yet.'),'шахта переведена, пустой список руды');
 w.switchTab('city');
 /* охотничьи угодья и бой на английском */
 w.enterCityLocation('hunt');
 assert(!cyr.test($('screen-hunt').textContent) && $('screen-hunt').textContent.includes('Hunting Grounds') && $('screen-hunt').textContent.includes('Dark Forest') && $('screen-hunt').textContent.includes('Lvl 1–10'),'охотничьи угодья переведены');
 w.openHuntZone('forest');
 assert(w.eval('currentScreen')==='forest' && !cyr.test($('screen-forest').textContent) && $('screen-forest').textContent.includes('Gray Rat') && $('screen-forest').textContent.includes('BOSS') && $('screen-forest').textContent.includes('Alpha Wolf'),'лес и босс переведены');
 w.leaveHuntZone();
 assert(w.eval('currentScreen')==='hunt' && !cyr.test($('screen-hunt').textContent),'возврат в охотничьи угодья');
 w.openHuntZone('forest');
 w.startCombat('rat','forest');
 assert(w.eval('currentScreen')==='combat' && w.eval('!!combat && !combat.finished'),'бой начался');
 assert($('combat-enemies').textContent.includes('Gray Rat') && $('combat-allies').textContent.includes('Hero'),'имена в бою переведены');
 assert(!cyr.test($('screen-combat').textContent),'экран боя без русских строк');
 assert($('combat-log').textContent.includes('Battle started!') && /Enemy: (Elite )?Gray Rat\./.test($('combat-log').textContent),'стартовый лог боя переведён');
 assert($('combat-skillbar').textContent.includes('Cleaving Slash'),'панель умений в бою переведена');
 assert($('btn-surrender').textContent.includes('Leave Battle') && $('combat-log-toggle').textContent.includes('Battle Log'),'кнопки боя переведены');
 /* переключение языка прямо в бою не сбрасывает бой и перерисовывает UI */
 w.eval('combat.enemies[0].hp=17;');
 w.toggleLang();
 assert(w.eval('currentScreen')==='combat' && w.eval('!!combat && !combat.finished'),'смена языка в бою не сбрасывает бой');
 assert(w.eval('combat.enemies[0].hp')===17,'состояние боя сохранено при смене языка');
 assert($('combat-enemies').textContent.includes('Серая Крыса') && $('combat-skillbar').textContent.includes('Разрубающий удар') && $('btn-surrender').textContent.includes('Покинуть бой'),'бой перерисован на русский');
 w.toggleLang();
 assert($('combat-enemies').textContent.includes('Gray Rat') && $('combat-skillbar').textContent.includes('Cleaving Slash'),'бой перерисован обратно на английский');
 w.surrenderCombat();
 /* сброс прогресса сохраняет выбранный язык */
 w.confirmResetProgress();
 assert($('modal-title').textContent==='Reset progress?' && q('#modal-actions').textContent.includes('Yes, reset'),'модалка сброса переведена');
 w.resetProgress();
 assert(w.eval('currentScreen')==='login' && w.eval('state.created')===false,'сброс возвращает на вход');
 assert(w.localStorage.getItem('old_city_lang')==='en' && w.eval('uiLang')==='en','сброс прогресса не сбрасывает язык');
 assert(w.localStorage.getItem('SAVE_KEY')===null,'сейв очищен');
 assert($('screen-login').textContent.includes('ENTER WORLD') && $('login-user').getAttribute('placeholder')==='Login' && $('login-pass').getAttribute('placeholder')==='Password','после сброса вход остаётся английским');
 $('login-user').value='';$('login-pass').value='';w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='creation' && q('#screen-creation').textContent.includes('Character Creation'),'после сброса создание персонажа на английском');
 assert(b.errs.length===0,'нет ошибок при английском прохождении');
 process.exit(process.exitCode||0);
})().catch(e=>{console.error('TEST ERROR',e);process.exit(1)});
