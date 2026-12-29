const fs=require('fs'),path=require('path');
const {mountGame}=require('./lib/harness');
const {readAppFile}=require('./lib/app-files');
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
function openCraftRecipe(w,recipeId){
 w.openCraftNpc('crafter');
 const id=recipeId||w.eval('getCraftNpcRecipes("crafter")[0].id');
 w.eval("(()=>{const r=getCraftNpcRecipes(craftNpc).find(x=>x.id==="+JSON.stringify(id)+");const it=getRecipeDisplayItem(r);const e={recipe:r,item:it};craftFilters={category:getTradeCategory(e),subtype:'all',grade:'all',armorType:'all'};if(craftFilters.category==='armor'){const t=getArmorType(it);craftFilters.armorType=(t==='heavy'?'heavy':((t==='magic'||t==='robe')?'magic':'light'));craftFilters.grade=it.grade||'NG';}else if(craftFilters.category==='jewelry'){craftFilters.subtype=getTradeSubtype(e);craftFilters.grade=it.grade||'NG';}else if(craftFilters.category==='weapon'){craftFilters.subtype=getTradeSubtype(e);craftFilters.grade='all';}renderWorkshop();})()");
 return w.document.querySelector('.compact-item[data-recipe-id="'+id+'"]');
}
function newChar(w){
 w.goToLogin();
 w.document.getElementById('login-user').value='Card_'+Math.random();
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('CardTester');
 w.selectCreationClass('warrior');
 w.confirmCreation();
}

/* 1. CSS карточки: центрированная фиксированная модалка, скроллится только тело, кнопки 36px */
{
 const css=readAppFile('style.css');
 assert(css.includes('.modal-backdrop.item-card-backdrop{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:12px'),'CSS: backdrop карточки — центрированный fixed-оверлей с padding 12px');
 const win=(css.match(/\.modal-window\.item-card-window\{[^}]*\}/)||[''])[0];
 assert(win.includes('width:min(350px,calc(100vw - 24px))')&&win.includes('max-width:100%')&&win.includes('max-height:calc(100vh - 24px)')&&win.includes('max-height:calc(100dvh - 24px)')&&win.includes('overflow:hidden'),'CSS: окно карточки ограничено шириной 350px/экраном и высотой 100dvh с fallback 100vh');
 assert(win.includes('background:rgba(18,15,12,.97)')&&win.includes('border:1px solid #524536'),'CSS: тёмный фон rgba(18,15,12,.97) и рамка #524536');
 const head=(css.match(/\.item-card-head\{[^}]*\}/)||[''])[0];
 const body=(css.match(/\.item-card-body\{[^}]*\}/)||[''])[0];
 const foot=(css.match(/\.item-card-foot\{[^}]*\}/)||[''])[0];
 assert(head.includes('flex:0 0 auto')&&foot.includes('flex:0 0 auto')&&body.includes('flex:1 1 auto')&&body.includes('min-height:0')&&body.includes('overflow-y:auto')&&body.includes('overflow-x:hidden'),'CSS: шапка/подвал фиксированы, скролл только в теле карточки без горизонтального скролла');
 assert(css.includes('.item-card-ench-row.active{color:#6bb8ff}')&&css.includes('.item-card-ench-row.future{color:#666058}'),'CSS: активные/будущие строки заточки окрашены (#6bb8ff / #666058)');
 assert(css.includes('.item-card-ench.ench-low{color:#6fd3e8}')&&css.includes('.item-card-ench.ench-mid{color:#e7c15a}')&&css.includes('.item-card-ench.ench-high{color:#ff7a45}'),'CSS: бейдж заточки +1..+3 циан, +4..+7 золото, +8..+10 красно-оранжевый');
 assert(css.includes('.item-card-weapon-mult{')&&css.includes('.item-card-set-bonus{')&&/\.item-card-set-bonus\{[^}]*white-space:normal[^}]*\}/.test(css)&&/\.item-card-set-bonus\{[^}]*line-height:1\.35[^}]*\}/.test(css),'CSS: множители оружия и перенос строки бонуса сета (white-space:normal, line-height:1.35)');
 assert(css.includes('.item-card-set.collapsed .item-card-set-pieces')&&css.includes('.item-card-set-toggle{'),'CSS: секция сета сворачивается по клику на заголовок');
 const btn=(css.match(/\.item-card-btn\{[^}]*\}/)||[''])[0];
 assert(btn.includes('flex:1 1 0')&&btn.includes('min-height:36px'),'CSS: кнопки подвала равной ширины и min-height 36px');
 assert(css.includes('.item-card{')&&css.includes('overflow-wrap:anywhere')&&css.includes('.item-card-close{'),'CSS: карточка переносит длинный текст и имеет кнопку закрытия');
 assert(/\.char-tabs\{[^}]*grid-template-columns:repeat\(3,1fr\)/.test(css),'CSS: в окне персонажа три равные вкладки');
 assert(css.includes('.modal-backdrop.enchant-modal-backdrop{position:fixed;inset:0;display:flex;align-items:center;justify-content:center')&&/\.modal-window\.enchant-modal-window\{[^}]*width:min\(360px,calc\(100vw - 24px\)\)[^}]*overflow:hidden[^}]*background:rgba\(18,15,12,\.97\)/.test(css),'CSS: модальное окно заточки центрировано в стиле карточки предмета');
 assert(/\.enchant-action-btn\{[^}]*width:100%[^}]*min-height:44px/.test(css)&&css.includes('.enchant-action-btn:disabled{'),'CSS: крупная кнопка заточки 44px с заблокированным состоянием');
 assert(css.includes('.enchant-feedback.success{')&&css.includes('.enchant-feedback.failure{')&&css.includes('.enchant-feedback.destroyed')&&css.includes('@keyframes enchantFailShake')&&css.includes('prefers-reduced-motion:reduce'),'CSS: зелёный/жёлтый/красный отклик и анимации с reduced-motion');
 assert(css.includes('.modal-backdrop{position:fixed;inset:0;background:var(--l2-overlay)')&&css.includes('width:min(380px,calc(100vw - 24px))')&&css.includes('.modal-actions .btn{color:#f7e8c8;border:1px solid #7a6034')&&css.includes('.modal-actions .btn-secondary{color:#d6cbbb;border:1px solid #574a3b')&&css.includes('.toast{background:var(--l2-bg)')&&css.includes('.modal-window.profession-modal-window{'),'CSS: общие модалки, их кнопки и уведомления переведены в единый L2-стиль');
 assert(css.includes('@media (max-width:412px){')&&css.includes('.modal-window{width:min(380px,calc(100vw - 16px));max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)}')&&css.includes('.modal-window.mayor-scroll-window{width:calc(100vw - 32px);padding:20px 14px 14px}')&&css.includes('.modal-window.mayor-scroll-window::before,.modal-window.mayor-scroll-window::after{left:-8px;right:-8px}')&&css.includes('.filter-chip{white-space:normal;max-width:100%;overflow-wrap:anywhere}'),'CSS: на 360–412px модалки, свиток и фильтры помещаются без горизонтального скролла');
}

/* 2. Инвентарь, кукла, материалы, расходники, квесты: карточка, действия, тултипы */
{
 const {w,errs,close}=mountGame();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 newChar(w);
 ev("state.level=20;state.profession='knight';state.credits=500;validateState();");
 ev("state.inventory=[];state.equipped={};state.materials.mat_d=2;state.materials.mat_ng=1;state.braceletSockets=[];state.currentHp=50;");
 ev("(function(){const mk=(pred,uid,en)=>{const src=NG_ITEMS.find(pred);const it=normalizeItem(JSON.parse(JSON.stringify(src)));it.uid=uid;if(en)it.enchant=en;return it;};"+
  "const d=mk(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='weapon1','u_d',4);state.inventory.push(d);"+
  "const br=normalizeItem({id:'t_brace',name:'Браслет',nameEn:'Bracelet',icon:'📿',slot:'bracelet',grade:'NG',mDef:5,sockets:1});br.uid='u_br';state.inventory.push(br);"+
  "const pot=normalizeItem({id:'heal_potion',name:'Настойка лекаря',slot:'consumable',icon:'🧪',heal:25});pot.uid='u_pot';state.inventory.push(pot);"+
  "state.inventory.push(makeStackItem('scroll_d_weapon',3));"+
  "const dd=mk(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='helmet','eq_h',0);state.equipped.helmet=dd;"+
  "})();validateState();saveState();renderAll();");
 w.openCharacter();w.switchCharTab('inventory');
 const dagger=(uid)=>w.document.querySelector('.inv-cell[data-inv-key="u:'+uid+'"]');

 // 2.1 Карточка D-кинжала +4 из инвентаря
 dagger('u_d').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-backdrop').classList.contains('item-card-backdrop'),'клик по ячейке инвентаря открывает карточку на затемнённом backdrop');
 assert($('modal-backdrop').querySelector('.modal-window').classList.contains('item-card-window'),'модалка получает класс item-card-window');
 assert(q('#modal-body .item-card'),'внутри #modal-body рендерится .item-card');
 assert(q('.item-card-name').textContent==='+4 Кованый Кинжал','в шапке название с уровнем заточки перед названием');
 assert(q('.item-card-head-grade').textContent==='[D]'&&!q('.skill-modal-head .grade-badge')&&!q('.item-card-icon-box .grade-badge'),'справа единственный бейдж [D], на иконке бейджа грейда нет');
 assert(q('.item-card-sub').textContent.includes('Кинжал / Одноручное')&&q('.item-card-sub').textContent.includes('Ур. 10+'),'подзаголовок: тип/слот и требование Ур. 10+');
 assert(q('.item-card-name .item-card-ench').textContent==='+4'&&q('.item-card-name .item-card-ench').classList.contains('ench-mid')&&!q('.item-card-icon-box .item-card-ench'),'уровень заточки +4 перед названием золотого цвета, без бейджа на иконке');
 const mainStat=q('.item-card-main-stat[data-stat="pAtk"]');
 assert(mainStat&&mainStat.textContent.includes('45')&&mainStat.textContent.includes('(35 +10)')&&!mainStat.querySelector('.icms-value').classList.contains('icms-break'),'основная характеристика: итог 45 и разбивка (35 +10)');
 assert(!q('.item-card-main-stats').textContent.includes('М. атака'),'физическое оружие не показывает М. атаку при заточке');
 const multRows=qa('.item-card-weapon-mult');
 assert(multRows.length===2&&multRows[0].textContent.includes('Шанс крита (Кинжал):')&&multRows[0].textContent.includes('×1.40')&&multRows[1].textContent.includes('Скорость атаки (Кинжал):')&&multRows[1].textContent.includes('×1.20'),'множители крита и скорости атаки сразу под Ф. атакой');
 assert(!q('.item-card-substats')||!/Сила крита|Ф\. атака:|Макс\. MP/.test(q('.item-card-substats').textContent),'пороговые бонусы заточки не дублируются в верхнем списке статов');
 assert((!q('.item-card-desc')||(!q('.item-card-desc').textContent.includes('Ф. атака: +35')&&!q('.item-card-desc').textContent.includes('Грейд: D')&&!q('.item-card-desc').textContent.includes('Заточка: +4')&&!q('.item-card-desc').textContent.includes('Тип оружия:'))),'описание карточки не дублирует статы/грейд/заточку/тип оружия');
 assert(q('.item-card-enchant .item-card-section-title span').textContent==='Эффект модификации','секция «Эффект модификации»');
 assert(qa('.item-card-ench-row').length===7&&qa('.item-card-ench-row.active').length===1&&qa('.item-card-ench-row.future').length===6,'список +4..+10: активна только строка +4, остальные будущие');
 assert(!q('.item-card-set'),'у кинжала нет секции сета');
 assert(q('.item-card-price').textContent.includes('Цена продажи')&&q('.item-card-price .coin-icon'),'в подвале цена продажи с иконкой монеты');
 let btns=qa('.item-card-btn');
 assert(btns.length===3&&btns[0].textContent==='Надеть'&&btns[1].textContent==='Заточить'&&btns[2].textContent==='Продать'&&!btns[0].disabled&&!btns[1].disabled&&!btns[2].disabled,'кнопки инвентаря: [Надеть], [Заточить] и [Продать]');
 assert(!$('inv-detail')&&!$('shop-detail')&&!$('workshop-detail'),'старые нижние панели предпросмотра удалены из разметки');
 // клик по карточке не закрывает, закрытие крестиком и backdrop
 q('.item-card-body').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 assert($('modal-backdrop').style.display==='flex','клик внутри карточки не закрывает модалку');
 q('.item-card-close').click();
 assert($('modal-backdrop').style.display==='none'&&$('modal-backdrop').className==='modal-backdrop'&&$('modal-backdrop').querySelector('.modal-window').className==='modal-window','крестик закрывает карточку и сбрасывает классы');
 dagger('u_d').click();
 $('modal-backdrop').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 assert($('modal-backdrop').style.display==='none','клик по backdrop закрывает карточку');
 // продажа через карточку
 dagger('u_d').click();
 q('.item-card-btn[data-card-action="sell"]').click();
 assert($('modal-backdrop').style.display==='none'&&!ev("state.inventory.some(i=>i.uid==='u_d')")&&ev('state.credits')>500,'[Продать] продаёт предмет и закрывает карточку');

 // 2.2 Нельзя надеть: грейд и закрытый слот
 ev("(function(){const it=normalizeItem(JSON.parse(JSON.stringify(NG_ITEMS.find(i=>i.grade==='A'&&i.tier==='low'&&i.slot==='weapon1'))));it.uid='u_a';state.inventory.push(it);})();state.level=5;renderAll();");
 w.openCharacter();w.switchCharTab('inventory');
 dagger('u_a').click();
 btns=qa('.item-card-btn');
 assert(btns[0].textContent==='Надеть'&&btns[0].disabled&&q('.item-card-reason').textContent.includes('Нельзя надеть: грейд A требует 50 ур.'),'недостаточный уровень/грейд блокирует [Надеть] с понятной причиной');
 w.closeModal();
 ev("state.level=10;renderAll();");
 w.openCharacter();w.switchCharTab('inventory');
 dagger('u_br').click();
 const brBtn=q('.item-card-btn[data-card-action="equip"]');
 assert(brBtn&&brBtn.disabled&&q('.item-card-reason').textContent.includes('Браслет')&&q('.item-card-reason').textContent.includes('15'),'закрытый слот браслета блокирует [Надеть] с причиной и уровнем');
 w.closeModal();
 ev("state.level=20;renderAll();");

 // 2.3 Карточка надетого предмета: [Снять] и [Заточить]
 w.openCharacter();w.switchCharTab('inventory');
 const zeroHelmSlot=w.document.querySelector('.equip-slot[data-doll-slot="helmet"]');
 const zeroBrCell=w.document.querySelector('.inv-cell[data-inv-key="u:u_br"]');
 assert(!!zeroHelmSlot&&!zeroHelmSlot.querySelector('.slot-ench')&&!zeroHelmSlot.textContent.includes('+0')&&!!zeroBrCell&&!zeroBrCell.querySelector('.cell-ench')&&!zeroBrCell.textContent.includes('+0'),'незаточенные предметы на кукле и в инвентаре не показывают +0');
 zeroHelmSlot.click();
 btns=qa('.item-card-btn');
 assert($('modal-backdrop').style.display==='flex'&&btns.length===2&&btns[0].textContent==='Снять'&&btns[1].textContent==='Заточить','клик по слоту куклы открывает карточку с [Снять] и [Заточить]');
 assert(q('.item-card-name').textContent==='Шлем из Звериной Шкуры'&&!q('.item-card-name .item-card-ench')&&!q('.item-card-name').textContent.includes('+0')&&!q('.item-card-enchant .ic-ench-cur')&&!q('.item-card-body').textContent.includes('+0'),'шапка и секция эффекта модификации незаточенного предмета в карточке без +0');
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&$('modal-backdrop').querySelector('.modal-window').classList.contains('enchant-modal-window')&&ev('enchantSelected')==='eq_h'&&q('.enchant-item-location').textContent==='Надето'&&q('.enchant-scroll-row').textContent.includes('в наличии: 0')&&q('.enchant-action-btn').disabled,'[Заточить] открывает модальное окно заточки для выбранного предмета и блокирует кнопку без свитка');
 assert(q('.enchant-item-title').textContent==='Шлем из Звериной Шкуры'&&!q('.enchant-item-title .item-card-ench')&&!q('.enchant-item-title').textContent.includes('+0')&&q('.enchant-level-row').textContent.includes('Заточка: +0 -> +1')&&q('.enchant-action-btn').textContent==='Заточить (+0 -> +1)','в окне заточки незаточенный предмет без +0 в шапке, а переход +0 -> +1 сохранён');
 q('.enchant-modal-close').click();
 assert($('modal-backdrop').style.display==='none','крестик закрывает окно заточки');
 ev("switchCharTab('inventory');renderAll();");
 w.document.querySelector('.equip-slot[data-doll-slot="helmet"]').click();
 q('.item-card-btn[data-card-action="unequip"]').click();
 assert($('modal-backdrop').style.display==='none'&&ev('state.equipped.helmet===null')&&ev("state.inventory.some(i=>i.uid==='eq_h')"),'[Снять] снимает надетый предмет и закрывает карточку');

 // 2.4 Материал, расходник, свиток, квест
 w.openCharacter();w.switchInvSubTab('materials');
 const matCells=qa('#inv-grid .inv-cell');
 matCells[1].click();
 assert(q('.item-card-name').textContent==='Осколок руны'&&q('.item-card-sub').textContent.includes('Материал'),'карточка материала открывается из инвентаря');
 assert(q('.item-card-desc').textContent.includes('Базовый материал')===false&&q('.item-card-desc').textContent.includes('D-грейда')&&q('.item-card-desc').textContent.includes('В наличии: 2'),'описание материала и количество');
 assert(qa('.item-card-btn').length===1&&qa('.item-card-btn')[0].textContent==='Продать','у материала кнопка [Продать]');
 q('.item-card-btn[data-card-action="sell_mat"]').click();
 assert($('modal-backdrop').style.display==='none'&&ev('state.materials.mat_d')===1&&ev('state.credits')>500,'[Продать] у материала продаёт 1 шт. и закрывает карточку');
 w.openCharacter();w.switchInvSubTab('gear');
 dagger('u_pot').click();
 btns=qa('.item-card-btn');
 assert(btns.length===2&&btns[0].textContent==='Использовать'&&btns[1].textContent==='Продать','у расходника [Использовать] и [Продать]');
 const hpBefore=ev('state.currentHp');
 q('.item-card-btn[data-card-action="use"]').click();
 assert($('modal-backdrop').style.display==='none'&&ev('state.currentHp')>hpBefore&&!ev("state.inventory.some(i=>i.uid==='u_pot')"),'[Использовать] применяет расходник и закрывает карточку');
 w.openCharacter();w.switchInvSubTab('gear');
 w.document.querySelector('.inv-cell[data-inv-key="s:scroll_d_weapon"]').click();
 btns=qa('.item-card-btn');
 assert(btns.length===2&&btns[0].textContent==='Использовать'&&q('.item-card-desc').textContent.includes('В наличии: 3'),'у стопки свитков [Использовать] и [Продать], показано количество');
 q('.item-card-btn[data-card-action="use_stack"]').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&q('.enchant-scroll-row').textContent.includes('в наличии: 3')&&$('modal-body').textContent.includes('Нет подходящей экипировки для этого свитка.')&&q('.enchant-action-btn').disabled,'[Использовать] у свитка открывает окно заточки с сообщением, если подходящих предметов нет');
 w.closeModal();
 w.openCharacter();w.switchInvSubTab('quests');
 assert(!q('#inv-grid .inv-cell')&&$('inv-grid').textContent.includes('Нет квестовых предметов.'),'вкладка квестов пуста после удаления побочного квеста свитка');
 w.showItemModal(null,{mode:'quest',questId:'story1'});
 assert(q('.item-card-name').textContent.includes('Первый шаг добровольца')&&q('.item-card-sub').textContent.includes('Квестовый предмет')&&qa('.item-card-btn').length===1&&qa('.item-card-btn')[0].textContent==='Закрыть','карточка квестового предмета с кнопкой [Закрыть]');
 w.closeModal();

 // 2.5 Секция сета и полный бонус
 ev("(function(){const sid='set_a_top';const ids=SETS[sid].items;state.equipped={};ids.forEach((id,i)=>{const it=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG[id])));it.uid='set'+i;state.equipped[it.slot]=it;});})();state.level=50;validateState();renderAll();");
 w.openCharacter();w.switchCharTab('inventory');
 w.document.querySelector('.equip-slot[data-doll-slot="helmet"]').click();
 assert(q('.item-card-set .item-card-section-title').textContent.includes('Бонус комплекта (5/5)'),'секция сета показывает прогресс (5/5)');
 assert(qa('.item-card-set-piece.owned').length===5&&qa('.item-card-set-piece.missing').length===0,'все 5 частей сета отмечены как надетые');
 assert(q('.item-card-set-bonus').classList.contains('active')&&q('.item-card-set-bonus').textContent.includes('Полный сет'),'при 5/5 бонус сета активен');
 q('.item-card-set-toggle').click();
 assert(q('.item-card-set').classList.contains('collapsed')&&q('.item-card-set-toggle').getAttribute('aria-expanded')==='false','клик по заголовку сета сворачивает список частей');
 q('.item-card-set-toggle').click();
 assert(!q('.item-card-set').classList.contains('collapsed')&&q('.item-card-set-toggle').getAttribute('aria-expanded')==='true','повторный клик разворачивает сет');
 w.closeModal();
 const heroUid=ev("state.equipped.helmet.uid");
 const heroId=ev("state.equipped.helmet.id");
 ev("(function(){const it=state.equipped.helmet;state.equipped.helmet=null;state.inventory.push(it);})();renderAll();");
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 w.document.querySelector('.inv-cell[data-inv-key="u:'+heroUid+'"]').click();
 assert(q('.item-card-set .item-card-section-title').textContent.includes('(4/5)')&&qa('.item-card-set-piece.owned').length===4&&qa('.item-card-set-piece.missing').length===1,'при снятой части прогресс сета (4/5): 4 надетых и 1 отсутствует');
 assert(!q('.item-card-set-bonus').classList.contains('active'),'неполный сет не подсвечивает полный бонус');
 w.closeModal();
 assert(errs.length===0,'нет ошибок в инвентаре/кукле/карточке: '+errs.join(' | '));
 close();
}

/* 3. Лавка и крафт: карточка товара/рецепта, блокировки покупки/создания, действия */
{
 const {w,errs,close}=mountGame();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 newChar(w);
 ev("state.level=20;state.profession='knight';state.credits=0;validateState();state.inventory=[];state.materials.mat_ng=0;state.materials.mat_d=0;renderAll();");

 // Лавка: недостаточно золота
 w.openShopVendor('wonder');w.switchShopTab('consumables');
 const potionOffer=w.document.querySelector('.compact-item[data-offer-id="buy_potion"]');
 potionOffer.click();
 assert(q('.item-card')&&q('.item-card-price').textContent.includes('Цена покупки')&&q('.item-card-price').textContent.includes('20'),'карточка товара лавки показывает цену покупки');
 let btns=qa('.item-card-btn');
 assert(btns.length===2&&btns[0].textContent==='Купить'&&btns[0].disabled&&q('.item-card-reason').textContent==='Недостаточно золота'&&btns[1].textContent==='Закрыть','при нехватке золота [Купить] заблокирована с причиной, есть [Закрыть]');
 q('.item-card-btn[data-card-action="close"]').click();
 assert($('modal-backdrop').style.display==='none','[Закрыть] закрывает карточку товара');
 // Покупка при достатке золота
 ev("state.credits=100;renderAll();");
 w.openShopVendor('wonder');w.switchShopTab('consumables');
 w.document.querySelector('.compact-item[data-offer-id="buy_potion"]').click();
 q('.item-card-btn[data-card-action="buy"]').click();
 assert($('modal-backdrop').style.display==='none'&&ev('state.credits')===80&&ev("state.inventory.some(i=>i.id==='heal_potion')"),'[Купить] списывает золото, выдаёт товар и закрывает карточку');
 // Карточка свитка в лавке
 w.openShopVendor('wonder');w.switchShopTab('consumables');
 w.document.querySelector('.compact-item[data-offer-id="shop_scroll_d_weapon"]').click();
 assert(q('.item-card-name').textContent.includes('Свиток заточки оружия (D)')&&q('.item-card-head-grade').textContent==='[D]'&&q('.item-card-sub').textContent.includes('Свиток заточки / Оружие'),'карточка свитка заточки в лавке: грейд-бейдж и тип/слот');
 w.closeModal();

 // Крафт: заблокировано, затем успешное создание
 w.openCraftNpc('crafter');
 const recipe=ev("getCraftNpcDef(craftNpc).recipes[0]");
 const recipeBtn=openCraftRecipe(w,recipe.id);
 recipeBtn.click();
 assert(q('.item-card-recipe')&&q('.item-card-recipe-costs').textContent.includes('Грубая нить')&&!q('.item-card-recipe-desc')&&!$('modal-body').textContent.includes('Создание Mid-предмета'),'карточка рецепта показывает стоимость материалов без текстового описания рецепта');
 btns=qa('.item-card-btn');
 assert(btns.length===2&&btns[0].textContent==='Создать'&&btns[0].disabled&&q('.item-card-reason').textContent==='Нужен исходный предмет'&&btns[1].textContent==='Закрыть','нехватка исходника блокирует [Создать] с причиной, есть [Закрыть]');
 q('.item-card-btn[data-card-action="close"]').click();
 assert($('modal-backdrop').style.display==='none','[Закрыть] закрывает карточку рецепта');
 ev("state.credits=9999;state.materials.mat_ng=2;const src=JSON.parse(JSON.stringify(NG_CATALOG["+JSON.stringify(recipe.sourceItemId)+"]));state.inventory.push(normalizeItem(src));renderAll();");
 openCraftRecipe(w,recipe.id).click();
 assert(!q('.item-card-btn[data-card-action="craft"]').disabled,'при наличии исходника, материалов и золота [Создать] активна');
 q('.item-card-btn[data-card-action="craft"]').click();
 assert($('modal-backdrop').style.display==='none'&&ev('state.materials.mat_ng')===0&&ev("state.inventory.some(i=>i.id==="+JSON.stringify(String(recipe.result))+")"),'[Создать] создаёт предмет, списывает материалы и закрывает карточку');
 assert(errs.length===0,'нет ошибок в лавке/крафте: '+errs.join(' | '));
 close();
}

/* 4. EN-локализация карточки: без кириллицы во всех режимах */
{
 const {w,errs,close}=mountGame();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 newChar(w);
 ev("state.level=50;state.profession='knight';state.credits=500;validateState();");
 ev("state.inventory=[];state.equipped={};state.materials.mat_d=2;");
 ev("(function(){const src=NG_ITEMS.find(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='weapon1');const it=normalizeItem(JSON.parse(JSON.stringify(src)));it.uid='u_en';it.enchant=4;state.inventory.push(it);"+
  "const h=normalizeItem(JSON.parse(JSON.stringify(NG_ITEMS.find(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='helmet'))));h.uid='eq_en';state.equipped.helmet=h;"+
  "const br=normalizeItem({id:'br_en',name:'Браслет',nameEn:'Bracelet',icon:'📿',slot:'bracelet',grade:'D',mDef:5,sockets:1});br.uid='t_br_en';state.equipped.bracelet=br;state.braceletSockets=[null];"+
  "const p=normalizeItem({id:'heal_potion',name:'Настойка лекаря',slot:'consumable',icon:'🧪',heal:25});p.uid='but_en';state.inventory.push(p);"+
  "state.inventory.push(makeStackItem('scroll_d_weapon',2));})();validateState();renderAll();");
 w.setLang('en');
 const assertEn=(name)=>{
  const text=$('modal-body').textContent;
  assert($('modal-backdrop').style.display==='flex'&&!cyr.test(text),'EN-карточка «'+name+'» без кириллицы');
  const attrs=qa('#modal-body [title],#modal-body [aria-label]').map(el=>el.getAttribute('title')+'|'+el.getAttribute('aria-label')).join('|');
  assert(!cyr.test(attrs)||name==='quest','EN-карточка «'+name+'»: title/aria-label без кириллицы');
 };
 w.openCharacter();w.switchCharTab('inventory');
 w.document.querySelector('.inv-cell[data-inv-key="u:u_en"]').click();
 assertEn('inventory weapon');
 assert(q('.item-card-name').textContent==='+4 Crafted Dagger'&&q('.item-card-sub').textContent.includes('Dagger / One-handed')&&q('.item-card-sub').textContent.includes('Lv. 10+'),'EN-шапка: название с заточкой, тип/слот и уровень');
 assert(qa('.item-card-weapon-mult').length===2&&qa('.item-card-weapon-mult')[0].textContent.includes('Crit chance (Dagger)')&&qa('.item-card-weapon-mult')[1].textContent.includes('Attack speed (Dagger)'),'EN: множители оружия переведены');
 assert(q('.item-card-enchant .item-card-section-title span').textContent==='Enchant Effects'&&q('.item-card-price').textContent.includes('Sale price'),'EN-подписи: Enchant Effects и Sale price');
 assert(q('.item-card-btn[data-card-action="equip"]').textContent==='Equip'&&q('.item-card-btn[data-card-action="sell"]').textContent==='Sell','EN-кнопки: Equip/Sell');
 w.closeModal();
 // материал
 w.openCharacter();w.switchInvSubTab('materials');
 qa('#inv-grid .inv-cell')[1].click();
 assertEn('material');
 assert(q('.item-card-sub').textContent.includes('Material')&&q('.item-card-desc').textContent.includes('In stock: 2')&&q('.item-card-btn').textContent==='Sell','EN-материал: Material/In stock/Sell');
 w.closeModal();
 // квест
 w.showItemModal(null,{mode:'quest',questId:'story1'});
 assertEn('quest');
 assert(q('.item-card-name').textContent==='🏹 Volunteer’s First Step'&&q('.item-card-btn').textContent==='Close','EN-квестовый предмет');
 w.closeModal();
 // расходник и свиток
 w.openCharacter();w.switchInvSubTab('gear');
 w.document.querySelector('.inv-cell[data-inv-key="u:but_en"]').click();
 assertEn('consumable');
 assert(q('.item-card-btn[data-card-action="use"]').textContent==='Use'&&q('.item-card-btn[data-card-action="sell"]').textContent==='Sell','EN-расходник: Use/Sell');
 w.closeModal();
 w.openCharacter();w.switchInvSubTab('gear');
 w.document.querySelector('.inv-cell[data-inv-key="s:scroll_d_weapon"]').click();
 assertEn('scroll');
 assert(q('.item-card-sub').textContent.includes('Enchant scroll / Weapon')&&q('.item-card-desc').textContent.includes('In stock: 2'),'EN-свиток: тип и количество');
 w.closeModal();
 // надетое оружие/броня (сет) и браслет с гнёздами
 w.openCharacter();w.switchCharTab('inventory');
 w.document.querySelector('.equip-slot[data-doll-slot="helmet"]').click();
 assertEn('equipped helmet');
 assert(q('.item-card-set .item-card-section-title').textContent.includes('Set Bonus')&&q('.item-card-set-bonus').textContent.includes('Full set:'),'EN-секция сета: Set Bonus и Full set');
 assert(q('.item-card-btn[data-card-action="unequip"]').textContent==='Unequip'&&q('.item-card-btn[data-card-action="enchant"]').textContent==='Enchant','EN-кнопки надетого предмета: Unequip/Enchant');
 w.closeModal();
 w.document.querySelector('.equip-slot[data-doll-slot="bracelet"]').click();
 w.document.querySelector('.equip-slot[data-doll-slot="bracelet"]').click();
 assertEn('equipped bracelet');
 assert(!cyr.test(q('.item-card-sub').textContent)&&q('.item-card-sub').textContent.includes('Jewelry / Bracelet'),'EN-браслет: Jewelry / Bracelet');
 w.closeModal();
 // лавка
 w.openShopVendor('wonder');w.switchShopTab('consumables');
 w.document.querySelector('.compact-item[data-offer-id="buy_potion"]').click();
 assertEn('shop potion');
 assert(q('.item-card-price').textContent.includes('Purchase price')&&q('.item-card-btn[data-card-action="buy"]').textContent==='Buy'&&q('.item-card-btn[data-card-action="close"]').textContent==='Close','EN-лавка: Purchase price/Buy/Close');
 w.closeModal();
 w.openShopVendor('wonder');w.switchShopTab('consumables');
 w.document.querySelector('.compact-item[data-offer-id="shop_scroll_d_weapon"]').click();
 assertEn('shop scroll');
 w.closeModal();
 // крафт
 openCraftRecipe(w).click();
 assertEn('craft');
 assert(q('.item-card-btn[data-card-action="craft"]').textContent==='Craft'&&q('.item-card-btn[data-card-action="close"]').textContent==='Close'&&q('.item-card-price').textContent.includes('Sale price'),'EN-крафт: Craft/Close/Sale price');
 w.closeModal();
 assert(q('.item-card-close')===null||q('.item-card-close').getAttribute('aria-label')==='Close','EN-крестик карточки имеет aria-label Close');
 assert(errs.length===0,'нет ошибок в EN-карточке: '+errs.join(' | '));
 w.setLang('ru');
 close();
}

/* 5. Единый слот иконки (Шаги 1–3): кукла, инвентарь, лавка, крафт, мобильная сетка */
{
 const css=readAppFile('style.css');
 const itemsSrc=readAppFile('state/items.js');
 const tradeSrc=readAppFile('ui/trade.js');
 assert(itemsSrc.includes('function itemEnchantBadgeHtml')&&itemsSrc.includes('function itemCountBadgeHtml')&&itemsSrc.includes('function iconWithGradeHtml(icon,grade,iconClass,opts)'),'JS: единый шаблон слота — itemEnchantBadgeHtml/itemCountBadgeHtml/iconWithGradeHtml(opts)');
 assert(/\.grade-badge\{position:absolute;top:0;left:0;/.test(css)&&/\.icon-ench-badge,\.icon-count-badge\{position:absolute;bottom:0;right:0;/.test(css),'CSS: грейд вплотную в левом верхнем углу, заточка/количество — в правом нижнем');
 assert(css.includes('@media (max-width:430px){\n .compact-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}'),'CSS: на мобильном 360–412px сетки лавки/крафта — 5 колонок');
 assert(!tradeSrc.includes('ci-name')&&tradeSrc.includes('formatCellPrice')&&tradeSrc.includes('ci-bottom ci-price')&&tradeSrc.includes('ci-bottom ci-craft'),'JS: ячейки лавки/крафта без названий, с нижней плашкой цены/крафта');
 const {w,errs,close}=mountGame();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 newChar(w);
 ev("state.level=50;state.profession='knight';state.credits=500;validateState();");
 ev("state.inventory=[];state.equipped={};state.materials={};state.materials.mat_d=2;");
 ev("(function(){const src=NG_ITEMS.find(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='weapon1');const it=normalizeItem(JSON.parse(JSON.stringify(src)));it.uid='u_slot';it.enchant=4;state.inventory.push(it);"+
  "state.inventory.push(makeStackItem('scroll_d_weapon',3));"+
  "const h=normalizeItem(JSON.parse(JSON.stringify(NG_ITEMS.find(i=>i.grade==='C'&&i.tier==='low'&&i.slot==='helmet'))));h.uid='eq_slot';h.enchant=2;state.equipped.helmet=h;})();validateState();renderAll();");
 w.openCharacter();w.switchCharTab('inventory');
 // Кукла
 const helmSlot=q('.equip-slot[data-doll-slot="helmet"]');
 assert(helmSlot.querySelector('.icon-grade-wrap .grade-badge')&&helmSlot.querySelector('.icon-grade-wrap .grade-badge').textContent==='C'&&helmSlot.querySelector('.icon-grade-wrap .icon-ench-badge')&&helmSlot.querySelector('.icon-grade-wrap .icon-ench-badge').textContent==='+2'&&!helmSlot.querySelector('.slot-ench'),'кукла: единый слот с грейдом C и плашкой заточки +2');
 // Инвентарь: снаряжение
 const gearCell=q('.inv-cell[data-inv-key="u:u_slot"]');
 assert(gearCell.querySelector('.icon-grade-wrap .grade-badge').textContent==='D'&&gearCell.querySelector('.icon-grade-wrap .icon-ench-badge').textContent==='+4'&&!gearCell.querySelector('.cell-ench'),'инвентарь (снаряжение): грейд D и заточка +4 в едином слоте');
 gearCell.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card'),'клик по ячейке снаряжения открывает карточку предмета');
 w.closeModal();
 const stackCell=q('.inv-cell[data-inv-key="s:scroll_d_weapon"]');
 assert(stackCell.querySelector('.icon-grade-wrap .grade-badge')&&stackCell.querySelector('.icon-grade-wrap .icon-count-badge').textContent==='3'&&!stackCell.querySelector('.icon-ench-badge'),'инвентарь (стак): грейд и количество 3 в правом нижнем углу');
 stackCell.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card'),'клик по стаку открывает карточку предмета');
 w.closeModal();
 // Инвентарь: материалы и квесты
 w.switchInvSubTab('materials');
 const matCell=qa('#inv-grid .inv-cell').find(c=>c.querySelector('.icon-count-badge'));
 assert(!!matCell&&matCell.querySelector('.icon-grade-wrap .icon-count-badge').textContent==='2'&&matCell.querySelector('.inv-icon'),'инвентарь (материалы): количество 2 в единой плашке');
 matCell.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card'),'клик по материалу открывает карточку предмета');
 w.closeModal();
 w.switchInvSubTab('quests');
 assert(!q('#inv-grid .inv-cell')&&$('inv-grid').textContent.includes('Нет квестовых предметов.'),'инвентарь (квесты): пустая вкладка после удаления квеста свитка');
 // Лавка и крафт
 w.openShopVendor('armor');
 w.document.querySelector('#shop-tabs [data-filter-category="armor"]').click();
 w.document.querySelector('#shop-subtypes .filter-chip').click();
 w.document.querySelector('#shop-grades [data-filter-grade="NG"]').click();
 const shopCell=q('#shop-grid .compact-item');
 assert(shopCell.querySelector('.icon-grade-wrap .grade-badge')&&shopCell.querySelector('.ci-bottom.ci-price .coin-icon')&&!shopCell.querySelector('.ci-name')&&!/[А-Яа-яЁё]/.test(shopCell.querySelector('.ci-bottom').textContent.replace(/[^0-9 ]/g,'')),'лавка: ячейка — иконка с грейдом и нижняя плашка цены без названия');
 shopCell.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card'),'клик по товару лавки открывает карточку предмета');
 w.closeModal();
 const craftCell=openCraftRecipe(w);
 assert(craftCell.querySelector('.icon-grade-wrap .grade-badge')&&craftCell.querySelector('.ci-bottom.ci-craft')&&!craftCell.querySelector('.ci-name'),'крафт: ячейка — иконка с грейдом и нижняя плашка статуса крафта без названия');
 craftCell.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card'),'клик по рецепту крафта открывает карточку предмета');
 w.closeModal();
 assert(errs.length===0,'нет ошибок единого слота иконок: '+errs.join(' | '));
 close();
}

/* 6. Сетка надетых предметов в стиле L2 Essence: две половины 6 колонок, переключатели и мини-слоты */
{
 const css=readAppFile('style.css');
 const dollCss=(css.match(/\.doll-area\{[^}]*\}/)||[''])[0];
 const halfCss=(css.match(/\.doll-half\{[^}]*\}/)||[''])[0];
 assert(dollCss.includes('gap:10px')&&dollCss.includes('display:flex'),'CSS: блок надетых предметов разделён на половины с отступом 10px');
 assert(halfCss.includes('flex:1')&&halfCss.includes('grid-template-columns:repeat(6, 1fr)')&&halfCss.includes('gap:3px'),'CSS: обе половины flex:1 с сеткой repeat(6, 1fr) и gap 3px');
 assert(/\.equip-slot\{[^}]*grid-column:span 2/.test(css)&&/\.equip-slot\.slot-weapon1\{[^}]*grid-column:2 \/ span 2/.test(css)&&/\.equip-slot\.slot-weapon2\{[^}]*grid-column:4 \/ span 2/.test(css),'CSS: обычный слот span 2, оружие 2/span 2, щит 4/span 2');
 assert(/\.equip-slot \.icon-grade-wrap\{[^}]*padding:2px/.test(css)&&/\.equip-slot \.grade-badge\{[^}]*font-size:/.test(css)&&/\.equip-slot \.icon-ench-badge,\.equip-slot \.icon-count-badge\{[^}]*height:11px/.test(css),'CSS: у основных слотов padding иконки 2px и компактные бейджи грейда/заточки');
 assert(/\.equip-mini-slot\{[^}]*grid-column:span 1/.test(css)&&/\.equip-mini-slot\{[^}]*aspect-ratio:1\/1/.test(css),'CSS: 6 квадратных мини-слотов по span 1');
 assert(/\.equip-slot\.doll-slot-toggle\.toggle-active\{[^}]*border-color:#f6c453/.test(css),'CSS: активный слот-переключатель подсвечен цветной рамкой');

 const {w,errs,close}=mountGame();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 newChar(w);
 w.openCharacter();w.switchCharTab('inventory');
 const doll=$('doll-area');
 assert(qa('#doll-area .doll-half').length===2&&!q('#doll-area .doll-center')&&!q('#doll-area .doll-emoji'),'кукла: две половины, фигурка персонажа из центра убрана');
 const leftIds=qa('#doll-area .doll-left .equip-slot').map(el=>el.getAttribute('data-doll-slot'));
 assert(leftIds.join(',')==='crown,helmet,mask,gloves,armor,cloak,boots,pants,belt,weapon1,weapon2','левая половина: Венец|Шлем|Маска, Перчатки|Верх|Плащ, Сапоги|Низ|Пояс, Оружие|Щит');
 const rightIds=qa('#doll-area .doll-right .equip-slot').map(el=>el.getAttribute('data-doll-slot'));
 assert(rightIds.join(',')==='earring1,earring2,pendant,ring1,ring2,amulet,brooch,bracelet,bracelet2','правая половина: Серьга 1|Серьга 2|Подвеска, Кольцо 1|Кольцо 2|Ожерелье, Брошка|Браслет 1|Браслет 2');
 const w1=q('.equip-slot[data-doll-slot="weapon1"]'),w2=q('.equip-slot[data-doll-slot="weapon2"]');
 assert(/grid-column:\s*2 \/ span 2/.test(w1.getAttribute('style')||'')&&/grid-column:\s*4 \/ span 2/.test(w2.getAttribute('style')||''),'Оружие и Щит отцентрированы: grid-column 2/span 2 и 4/span 2');
 ['pendant','brooch','bracelet2'].forEach(sl=>{
  const el=q('.equip-slot[data-doll-slot="'+sl+'"]');
  assert(el&&el.classList.contains('locked')&&el.textContent.includes('🔒'),'новый слот '+sl+' — заглушка с замком');
 });
 const brooch=q('.equip-slot[data-doll-slot="brooch"]');
 assert(brooch.classList.contains('toggle-active')&&qa('.equip-slot.toggle-active').length===1,'по умолчанию активен переключатель Брошка');
 let minis=qa('.equip-mini-slot');
 assert(minis.length===7&&minis.every(m=>m.getAttribute('data-mini-kind')==='gem'&&m.classList.contains('locked')),'ряд 3 по умолчанию: 7 заблокированных слотов под Камни');
 q('.equip-slot[data-doll-slot="bracelet"]').click();
 assert(q('.equip-slot[data-doll-slot="bracelet"]').classList.contains('toggle-active'),'клик по Браслету 1 переключает активную вкладку');
 minis=qa('.equip-mini-slot');
 assert(minis.length===7&&minis.every(m=>m.getAttribute('data-mini-kind')==='talisman'),'Браслет 1 показывает 7 слотов под Талисманы');
 q('.equip-slot[data-doll-slot="bracelet2"]').click();
 assert(q('.equip-slot[data-doll-slot="bracelet2"]').classList.contains('toggle-active'),'клик по Браслету 2 переключает активную вкладку');
 minis=qa('.equip-mini-slot');
 assert(minis.length===7&&minis.every(m=>m.getAttribute('data-mini-kind')==='agathion'),'Браслет 2 показывает 7 слотов под Агатионы');
 // На высоком уровне браслет с талисманом виден в мини-слотах, а повторный клик открывает карточку
 ev("state.level=50;state.profession='knight';validateState();");
 ev("(function(){const br=normalizeItem({id:'t_br_doll',name:'Браслет',nameEn:'Bracelet',icon:'📿',slot:'bracelet',grade:'NG',mDef:5,sockets:1});br.uid='u_br_doll';state.equipped.bracelet=br;state.braceletSockets=['talisman_doll'];state.inventory.push({id:'talisman_doll',name:'Талисман',nameEn:'Talisman',icon:'🔮',slot:'talisman',grade:'NG',mDef:1});})();saveState();renderAll();");
 q('.equip-slot[data-doll-slot="bracelet"]').click();
 minis=qa('.equip-mini-slot');
 assert(minis.length===7&&minis[0].classList.contains('filled')&&minis[0].getAttribute('data-mini-kind')==='talisman'&&minis[0].textContent.includes('🔮'),'в активном Браслете 1 мини-слот показывает вставленный талисман');
 q('.equip-slot[data-doll-slot="bracelet"]').click();
 assert($('modal-backdrop').style.display==='flex'&&q('#modal-body .item-card'),'повторный клик по активному Браслету 1 открывает карточку предмета');
 w.closeModal();
 const oldBrooch=q('.equip-slot[data-doll-slot="weapon1"]');
 oldBrooch.click();
 assert($('modal-backdrop').style.display==='flex'&&q('#modal-body .item-card'),'обычные слоты по-прежнему открывают карточку предмета с первого клика');
 w.closeModal();
 assert(errs.length===0,'нет ошибок сетки куклы: '+errs.join(' | '));
 close();
}

if(process.exitCode)process.exit(process.exitCode);
