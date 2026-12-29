const path=require('path');
const dir=path.resolve(__dirname,'..');
const {mountGame}=require('./lib/harness');
function mount(){return mountGame();}
function newChar(w){
 w.goToLogin();
 w.document.getElementById('login-user').value='CAT_'+Math.random();
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('Catalog');
 w.confirmCreation();
}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const near=(a,b,eps)=>Math.abs(a-b)<=(eps==null?0.001:eps);
const cyr=/[А-Яа-яЁё]/;
const GRADES=['NG','D','C','B','A'];
const TIERS=['low','mid','top'];
const WEAPON_CURVE={NG:[6,16,27],D:[35,56,80],C:[96,115,136],B:[154,170,188],A:[206,225,245]};
const BOW_CURVE={NG:[15,30,50],D:[75,105,140],C:[180,225,275],B:[330,390,455],A:[525,600,680]};
const ARMOR_SUM={NG:[88,121,171],D:[182,200,220],C:[247,266,286],B:[305,326,348],A:[372,424,477]};
const JEWELRY_SUM={NG:[33,48,63],D:[72,90,108],C:[118,132,148],B:[162,177,193],A:[211,232,255]};
const JEWELRY_HP={B:[[27,42,57],[27,42,57],[39,60,78]],A:[[39,60,78],[51,75,99],[66,96,126]]};
const SET_BONUSES={
 set_ng_low:{pDefPct:0.02,hp:30},
 set_ng_mid:{pDefPct:0.03,hp:50,atkSpdPct:0.01},
 set_ng_top:{agi:1,pDefPct:0.04,hp:80,atkSpdPct:0.02},
 set_d_low:{str:1,atkSpdPct:0.02,pDefPct:0.045,hp:110},
 set_d_mid:{str:1,agi:1,atkSpdPct:0.03,pDefPct:0.05,hp:140},
 set_d_top:{str:2,agi:1,atkSpdPct:0.05,pDefPct:0.055,hp:180},
 set_c_low:{str:2,agi:1,atkSpdPct:0.05,pAtkPct:0.02,pDefPct:0.06,hp:220},
 set_c_mid:{str:2,agi:2,atkSpdPct:0.06,pAtkPct:0.03,pDefPct:0.065,hp:260},
 set_c_top:{str:3,agi:2,atkSpdPct:0.07,pAtkPct:0.04,critRating:15,pDefPct:0.07,hp:310},
 set_b_low:{str:3,agi:2,atkSpdPct:0.08,pAtkPct:0.05,pDefPct:0.075,hp:370},
 set_b_mid:{str:3,agi:3,atkSpdPct:0.09,pAtkPct:0.06,critRating:20,pDefPct:0.08,hp:440},
 set_b_top:{str:4,agi:3,atkSpdPct:0.10,pAtkPct:0.08,critPowerPct:0.05,pDefPct:0.09,hp:520},
 set_a_low:{str:4,agi:3,atkSpdPct:0.11,pAtkPct:0.09,critPowerPct:0.07,pDefPct:0.10,hp:620},
 set_a_mid:{str:4,agi:4,atkSpdPct:0.13,pAtkPct:0.11,critRating:30,pDefPct:0.12,hp:750},
 set_a_top:{str:5,agi:4,atkSpdPct:0.15,pAtkPct:0.14,critPowerPct:0.12,lifesteal:0.03,pDefPct:0.15,hp:900}
};
const ICONS={helmet:'🪖',armor:'👕',pants:'👖',gloves:'🧤',boots:'🥾',ring:'💍',earring:'💎',amulet:'📿'};

/* 1. Каталог NG–A: 150 предметов, 15 сетов, кривые, названия, иконки, типы */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);const j=c=>JSON.parse(ev('JSON.stringify('+c+')'));
 newChar(w);
 const items=j('NG_ITEMS');
 const sets=j('SETS');
 const byId={};items.forEach(it=>{byId[it.id]=it});
 const daggers=items.filter(it=>it.slot==='weapon1'&&it.weaponType==='dagger');
 const bows=items.filter(it=>it.slot==='weapon1'&&it.weaponType==='bow');
 const weapons=items.filter(it=>it.slot==='weapon1');
 const armor=items.filter(it=>['helmet','armor','pants','gloves','boots'].includes(it.slot));
 const jewelry=items.filter(it=>['ring','earring','amulet'].includes(it.slot));
 assert(items.length===150&&Object.keys(j('NG_CATALOG')).length===150,'каталог: 150 предметов и 150 записей NG_CATALOG');
 assert(daggers.length===15&&bows.length===15&&weapons.length===30&&armor.length===75&&jewelry.length===45,'состав каталога: 15 кинжалов, 15 луков, 75 частей брони, 45 украшений');
 assert(items.every((it,i)=>it.id==='ng_'+(i+1))&&ev('NG_ITEMS.every(it=>NG_CATALOG[it.id]===it)'),'ID сквозные ng_1…ng_150 и NG_CATALOG ссылается на те же объекты');
 assert(new Set(items.map(it=>it.name)).size===items.length&&new Set(items.map(it=>it.nameEn)).size===items.length,'имена RU/EN в каталоге уникальны (без дублей)');
 assert(items.every(it=>it.name&&it.nameEn&&it.grade&&it.tier&&it.icon),'у всех предметов есть RU/EN-имя, грейд, тир и иконка');
 const bad=/латн|кольчуг|бронз|plate|composite|chain|mail/i;
 assert(armor.every(it=>!bad.test(it.name)&&!bad.test(it.nameEn)),'в названиях лёгкой брони нет лат/кольчуг/бронзы/plate/composite');
 assert(armor.every(it=>it.armorType==='light'&&it.icon===ICONS[it.slot]),'броня: armorType light и иконки по слотам');
 assert(daggers.every(it=>it.weaponType==='dagger'&&it.icon==='🗡'&&Object.keys(it).filter(k=>!['id','name','nameEn','icon','slot','grade','tier','weaponType'].includes(k)).join(',')==='pAtk'),'кинжалы: weaponType dagger, иконка 🗡, единственный стат pAtk');
 assert(bows.every(it=>it.slot==='weapon1'&&it.weaponType==='bow'&&it.icon==='🏹'&&it.twoHanded===true&&Object.keys(it).filter(k=>!['id','name','nameEn','icon','slot','grade','tier','weaponType'].includes(k)).join(',')==='pAtk,twoHanded'),'луки: weaponType bow, иконка 🏹, двуручные, статы pAtk и twoHanded');
 assert(bows.map(it=>it.id).join(',')==='ng_136,ng_137,ng_138,ng_139,ng_140,ng_141,ng_142,ng_143,ng_144,ng_145,ng_146,ng_147,ng_148,ng_149,ng_150'&&bows.map(it=>it.nameEn).join('|')==='Short Bow|Forest Bow|Composite Bow|Reinforced Bow|Gastraphetes|Light Bow|Crystallized Ice Bow|Elemental Bow|Eminence Bow|Sel Mahum Sniper|Dark Elven Long Bow|Bow of Peril|Carnage Bow|Soul Bow|Shyeed\'s Bow','луки ng_136…ng_150 в порядке NG/D/C/B/A low/mid/top с EN-названиями из источника');
 assert(jewelry.every(it=>it.icon===ICONS[it.slot]&&typeof it.mDef==='number'&&!it.setId),'бижутерия: иконки по слотам, mDef и без setId (без сетов)');
 let curveOk=true,bowCurveOk=true;
 for(const g of GRADES)TIERS.forEach((t,i)=>{
  const w=daggers.find(it=>it.grade===g&&it.tier===t);
  if(!w||w.pAtk!==WEAPON_CURVE[g][i])curveOk=false;
  const b=bows.find(it=>it.grade===g&&it.tier===t);
  if(!b||b.pAtk!==BOW_CURVE[g][i])bowCurveOk=false;
 });
 assert(curveOk,'кривая pAtk кинжалов Low/Mid/Top: NG 6/16/27, D 35/56/80, C 96/115/136, B 154/170/188, A 206/225/245');
 assert(bowCurveOk,'кривая pAtk луков Low/Mid/Top: NG 15/30/50, D 75/105/140, C 180/225/275, B 330/390/455, A 525/600/680');
 assert(Object.keys(sets).length===15&&Object.values(sets).every(s=>s.items.length===5),'15 сетов брони по 5 частей');
 assert(ev('Object.values(SETS).every(set=>set.items.every(id=>NG_CATALOG[id]&&NG_CATALOG[id].setId===set.id))'),'все части сетов ссылаются на свой setId');
 assert(ev('Object.values(SETS).every(set=>set.items.every(id=>["helmet","armor","pants","gloves","boots"].includes(NG_CATALOG[id].slot)))'),'каждый сет состоит из шлема, верха, низа, перчаток и сапог');
 let sumOk=true,bonusOk=true,tierOk=true;
 for(const g of GRADES)TIERS.forEach((t,i)=>{
  const s=Object.values(sets).find(x=>x.grade===g&&x.tier===t);
  if(!s){tierOk=false;return;}
  const sum=s.items.reduce((a,id)=>a+byId[id].pDef,0);
  if(sum!==ARMOR_SUM[g][i]){sumOk=false;console.error('sum mismatch',s.id,sum,ARMOR_SUM[g][i]);}
  const actual=Object.keys(s.bonuses).sort().map(k=>[k,s.bonuses[k]]);
  const expected=Object.keys(SET_BONUSES[s.id]).sort().map(k=>[k,SET_BONUSES[s.id][k]]);
  if(JSON.stringify(actual)!==JSON.stringify(expected)){bonusOk=false;console.error('bonus mismatch',s.id,JSON.stringify(actual),JSON.stringify(expected));}
 });
 assert(tierOk,'на каждый грейд NG–A есть сет Low/Mid/Top');
 assert(sumOk,'суммы pDef сетов: NG 88/121/171, D 182/200/220, C 247/266/286, B 305/326/348, A 372/424/477');
 assert(bonusOk,'бонусы 15 сетов совпадают с утверждёнными (включая первичные статы, pAtkPct, critRating, critPowerPct, lifesteal)');
 assert(ev('Object.values(SETS).every(set=>!("dodge" in set.bonuses)&&!("evasion" in set.bonuses))'),'уклонения в бонусах сетов нет');
 let jewOk=true,hpOk=true,ratioOk=true;
 for(const g of GRADES)TIERS.forEach((t,i)=>{
  const grp=items.filter(it=>it.grade===g&&it.tier===t&&['ring','earring','amulet'].includes(it.slot));
  if(grp.length!==3||!['ring','earring','amulet'].every(sl=>grp.some(it=>it.slot===sl))){jewOk=false;return;}
  const mdef=grp.reduce((a,it)=>a+it.mDef,0);
  if(mdef!==JEWELRY_SUM[g][i]){jewOk=false;console.error('jewelry sum',g,t,mdef);}
  const r=grp.find(it=>it.slot==='ring'),e=grp.find(it=>it.slot==='earring'),a=grp.find(it=>it.slot==='amulet');
  if(!(r.mDef<e.mDef&&e.mDef<a.mDef)||Math.abs(e.mDef/r.mDef-1.5)>0.15||Math.abs(a.mDef/r.mDef-2)>0.15)ratioOk=false;
  const hps=['ring','earring','amulet'].map(sl=>grp.find(it=>it.slot===sl).hp||0);
  if(g==='NG'||g==='D'||g==='C'){if(hps.some(v=>v!==0))hpOk=false;}
  else if(JSON.stringify(hps)!==JSON.stringify(JEWELRY_HP[g][i])){hpOk=false;console.error('jewelry hp',g,t,hps);}
 });
 assert(jewOk,'бижутерия: 3 набора на грейд (кольцо/серьга/ожерелье), суммы mDef NG 33/48/63, D 72/90/108, C 118/132/148, B 162/177/193, A 211/232/255');
 assert(ratioOk,'бижутерия: пропорция mDef кольцо:серьга:ожерелье ≈ 1:1.5:2');
 assert(hpOk,'бижутерия B/A: MP переведён в HP ×3 (27/42/57, 39/60/78, 51/75/99, 66/96/126); у NG/D/C бонусов HP нет');
 assert(ev('Object.values(SETS).every(s=>!s.items.some(id=>NG_CATALOG[id].slot==="ring"||NG_CATALOG[id].slot==="earring"||NG_CATALOG[id].slot==="amulet"))'),'бижутерия не входит в сеты и бонусов за набор не имеет');
 assert(errs.length===0,'нет JS-ошибок при проверке каталога: '+errs.join(' | '));
 close();
}

/* 2. Магазин: Low продаётся, Mid/Top — нет */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);const j=c=>JSON.parse(ev('JSON.stringify('+c+')'));
 newChar(w);
 const shop=j('SHOP_ITEMS');
 const catalogOffers=shop.filter(o=>o.type==='item'&&o.item&&String(o.item.id||'').startsWith('ng_'));
 const lowItems=j('NG_ITEMS.filter(it=>it.tier==="low")');
 assert(catalogOffers.length===lowItems.length&&catalogOffers.length===50,'в лавке 50 Low-предметов каталога (5 кинжалов + 5 луков + 25 брони + 15 бижутерии)');
 assert(catalogOffers.every(o=>o.item.tier==='low'&&o.id==='buy_'+o.item.id&&o.price>0&&Number.isInteger(o.price)),'в лавке только Low-предметы, у каждого цена в золоте');
 assert(lowItems.every(it=>catalogOffers.some(o=>o.item.id===it.id)),'каждый Low-предмет каталога есть в продаже');
 assert(ev('SHOP_ITEMS.filter(o=>o.item&&["mid","top"].includes(o.item.tier)).length')===0,'Mid и Top предметы не продаются у торговца');
 const vendorInfo=j('SHOP_ITEMS.map(o=>[o.id,getShopOfferVendor(o),getShopOfferTab(o)])');
 const vendorCounts={};
 for(const [id,v,t] of vendorInfo){if(String(id).startsWith('buy_ng_'))vendorCounts[v]=(vendorCounts[v]||0)+1;}
 assert(vendorCounts.weapon===10&&vendorCounts.armor===25&&vendorCounts.wonder===15,'Low-кинжалы и луки → продавец оружия, Low-броня → продавец доспехов, Low-бижутерия → лавка чудес');
 /* Порядок товаров: типы light → heavy → robe → weapon → jewelry → other, внутри типа — грейды NG→S */
 const synthetic=j(`sortShopOffersByTypeAndGrade([
  {id:'w_a',item:{slot:'weapon1',weaponType:'sword',grade:'A'}},
  {id:'robe_ng',item:{slot:'armor',armorType:'magic',grade:'NG'}},
  {id:'heavy_d',item:{slot:'helmet',armorType:'heavy',grade:'D'}},
  {id:'light_c',item:{slot:'armor',armorType:'light',grade:'C'}},
  {id:'light_ng',item:{slot:'armor',armorType:'light',grade:'NG'}},
  {id:'w_ng',item:{slot:'weapon1',weaponType:'dagger',grade:'NG'}}
 ]).map(o=>o.id)`);
 assert(synthetic.join(',')==='light_ng,light_c,heavy_d,robe_ng,w_ng,w_a','торговля сортирует предметы по типам light/heavy/robe/weapon и по грейдам');
 const syntheticTier=j(`sortShopOffersByTypeAndGrade([
  {id:'t_top',item:{slot:'armor',armorType:'light',grade:'NG',tier:'top'}},
  {id:'t_low',item:{slot:'armor',armorType:'light',grade:'NG',tier:'low'}},
  {id:'t_mid',item:{slot:'armor',armorType:'light',grade:'NG',tier:'mid'}}
 ]).map(o=>o.id)`);
 assert(syntheticTier.join(',')==='t_low,t_mid,t_top','внутри типа и грейда предметы сортируются по тиру low→mid→top');
 const armorGrades=ev(`SHOP_VENDORS.armor.tabs.reduce((ok,t)=>ok&&(()=>{const g=getShopOffers('armor',t.id).map(o=>getOfferGrade(o));const rk=x=>x==='SPECIAL'?ITEM_GRADES.length+1:ITEM_GRADES.indexOf(x);return g.every((x,i)=>i===0||rk(g[i-1])<=rk(x))})(),true)`);
 assert(armorGrades&&ev(`(()=>{const g=getShopOffers('weapon','dagger').map(o=>getOfferGrade(o));return g.join(',')==='NG,D,C,B,A'})()`)&&ev(`(()=>{const g=getShopOffers('weapon','bow').map(o=>getOfferGrade(o));return g.join(',')==='NG,D,C,B,A'})()`),'товары продавца брони, кинжалов и луков идут по грейдам NG→A');
 const chips=sel=>[...w.document.querySelectorAll(sel)];
 w.openShopVendor('armor');
 assert(chips('#shop-tabs .filter-chip').map(x=>x.getAttribute('data-filter-category')).join(',')==='armor','продавец брони: на 1 уровне только непустая категория Броня');
 assert(chips('#shop-grid .compact-item').length===0&&chips('#shop-subtypes .filter-chip').length===0,'продавец брони: на 1 уровне только категории, без списка');
 w.document.querySelector('#shop-tabs [data-filter-category="armor"]').click();
 assert(chips('#shop-subtypes .filter-chip').map(x=>x.getAttribute('data-filter-armor-type')).join(',')==='light','продавец брони: уровень 2 — типы брони (Лёгкая)');
 assert(chips('#shop-grades .filter-chip').length===0,'продавец брони: грейды появляются после выбора типа брони');
 w.document.querySelector('#shop-subtypes [data-filter-armor-type="light"]').click();
 assert(chips('#shop-grades .filter-chip').map(x=>x.getAttribute('data-filter-grade')).join(',')==='NG,D,C,B,A,SPECIAL'&&chips('#shop-grades .grade-chip').length===6,'продавец брони: уровень 3 — грейды-бейджи NG/D/C/B/A/SPECIAL');
 assert(chips('#shop-grid .compact-item').length===0,'продавец брони: до выбора грейда список пуст');
 w.document.querySelector('#shop-grades [data-filter-grade="NG"]').click();
 const armorCards=[...w.document.querySelectorAll('#shop-grid .compact-item')];
 assert(armorCards.length===5&&armorCards.map(x=>x.querySelector('.grade-badge').textContent).join(',')==='NG,NG,NG,NG,NG'&&armorCards.every(x=>x.querySelector('.ci-icon')&&x.querySelector('.ci-bottom.ci-price .coin-icon')&&/\d/.test(x.querySelector('.ci-price').textContent)&&!x.querySelector('.ci-name'))&&w.document.querySelector('#shop-grid .drill-group-title').textContent.includes('Кожаный'),'продавец брони: грейд NG — 5 предметов в блоке сета, цена с монетой, названий нет');
 w.document.querySelector('#shop-crumbs [data-drill-back]').click();
 w.document.querySelector('#shop-grades [data-filter-grade="D"]').click();
 const dCards=[...w.document.querySelectorAll('#shop-grid .compact-item')];
 assert(dCards.length===5&&dCards.every(x=>x.getAttribute('data-grade')==='D')&&dCards.some(x=>x.getAttribute('aria-label').includes('Шлем')),'продавец брони: грейд D — 5 предметов с D-грейдом');
 w.openShopVendor('weapon');
 assert(chips('#shop-tabs .filter-chip').map(x=>x.getAttribute('data-filter-category')).join(',')==='weapon','продавец оружия: только категория Оружие');
 w.switchShopTab('dagger');
 const daggerCards=[...w.document.querySelectorAll('#shop-grid .compact-item')];
 assert(daggerCards.length===5&&daggerCards.map(x=>x.querySelector('.grade-badge').textContent).join(',')==='NG,D,C,B,A'&&daggerCards.every(x=>x.getAttribute('data-item-type')==='weapon'&&x.getAttribute('data-subtype')==='dagger'&&!x.querySelector('.ci-name')&&!!x.querySelector('.ci-bottom.ci-price')),'продавец оружия: кинжалы по грейдам NG→A с бейджами на иконках и ценой внизу');
 assert(chips('#shop-tabs .filter-chip').map(x=>x.getAttribute('data-filter-category')).join(',')==='weapon'&&chips('#shop-subtypes .filter-chip').map(x=>x.getAttribute('data-filter-subtype')).join(',')==='dagger,bow','продавец оружия: категория Оружие и динамические подтипы Кинжал/Лук');
 w.switchShopTab('bow');
 const bowCards=[...w.document.querySelectorAll('#shop-grid .compact-item')];
 assert(bowCards.length===5&&bowCards.map(x=>x.querySelector('.grade-badge').textContent).join(',')==='NG,D,C,B,A'&&bowCards.every(x=>x.getAttribute('data-item-type')==='weapon'&&x.getAttribute('data-subtype')==='bow'&&x.querySelector('.ci-icon').textContent.includes('🏹')&&!x.querySelector('.ci-name')&&!!x.querySelector('.ci-bottom.ci-price')),'продавец оружия: вкладка луков показывает 5 луков NG→A с иконками, бейджами и ценой');
 w.openShopVendor('wonder');
 assert(chips('#shop-tabs .filter-chip').map(x=>x.getAttribute('data-filter-category')).join(',')==='jewelry,consumables','лавка чудес: только непустые категории Аксессуары и Расходники');
 w.document.getElementById('shop-tabs').querySelector('[data-filter-category="consumables"]').click();
 const consumableCards=[...w.document.querySelectorAll('#shop-grid .compact-item')];
 assert(consumableCards.length===6&&consumableCards[0].getAttribute('data-offer-id')==='buy_potion'&&consumableCards.every(x=>x.getAttribute('data-category')==='consumables'&&!x.querySelector('.ci-name')&&!!x.querySelector('.ci-bottom.ci-price')),'лавка чудес: категория Расходники сразу показывает настойку, 4 свитка и свиток особого снаряжения с ценой внизу и без названий');
 assert(chips('#shop-subtypes .filter-chip').length===0&&w.document.getElementById('shop-crumbs').textContent.includes('Назад'),'расходники показываются сразу сеткой, есть кнопка Назад');
 assert(ev(`(()=>{const o=getShopOffers('wonder','consumables');return o.length===6&&o[0].id==='buy_potion'&&o.slice(1).map(x=>getOfferGrade(x)).join(',')==='NG,NG,D,D,SPECIAL'})()`),'в лавке чудес настойка остаётся первой, свитки отсортированы по грейдам (SPECIAL после A)');
 assert(ev('SHOP_ITEMS.every(o=>{const v=getShopOfferVendor(o),t=getShopOfferTab(o);return !!(SHOP_VENDORS[v]&&SHOP_VENDORS[v].tabs.some(x=>x.id===t))})'),'все товары лавки раскладываются по существующим вкладкам');
 assert(ev('SHOP_VENDORS.weapon.tabs.some(t=>t.id==="dagger")&&SHOP_VENDORS.weapon.tabs.some(t=>t.id==="bow")'),'у продавца оружия есть вкладки кинжалов и луков');
 assert(ev('Object.keys(MATERIALS).length===5&&CRAFTER_RECIPES.length===35&&JEWELER_RECIPES.length===15&&ALCHEMIST_RECIPES.length===0'),'5 материалов, 35 рецептов крафтера, 15 ювелира, 0 алхимика');
 const mats=j('MATERIALS');
 assert(Object.keys(mats).join(',')==='mat_ng,mat_d,mat_c,mat_b,mat_a'&&Object.values(mats).every(m=>m.id&&m.name&&m.nameEn&&m.desc&&m.descEn&&m.icon&&m.sellPrice>0),'материалы mat_ng…mat_a с RU/EN-названиями, описаниями, иконками и ценой продажи');
 assert(ev('JSON.stringify(SHOP_MULT)')===JSON.stringify({NG:1,D:8,C:40,B:160,A:500})&&ev('GRADE_MAT_ID.NG==="mat_ng"&&GRADE_MAT_ID.D==="mat_d"&&GRADE_MAT_ID.C==="mat_c"&&GRADE_MAT_ID.B==="mat_b"&&GRADE_MAT_ID.A==="mat_a"'),'множители цен SHOP_MULT и привязка материалов к грейдам');
 const lowSum={},midGold={},midSum={},midMat={};
 for(const g of GRADES){
  lowSum[g]=catalogOffers.filter(o=>o.item.grade===g).reduce((a,o)=>a+o.price,0);
  midSum[g]=0;midMat[g]=0;
  midGold[g]=0;
 }
 assert(lowSum.NG===894&&lowSum.D===19232&&lowSum.C===175920&&lowSum.B===1108160&&lowSum.A===4850000,'цены Low-наборов по грейдам (с луками): 894 / 19 232 / 175 920 / 1 108 160 / 4 850 000');
 assert(catalogOffers.every(o=>o.price===ev('ngShopPrice(NG_CATALOG['+JSON.stringify(o.item.id)+'])*SHOP_MULT['+JSON.stringify(o.item.grade)+']')),'цена каждого Low = базовая ngShopPrice × множитель грейда');
 const recipes=j('CRAFTER_RECIPES.concat(JEWELER_RECIPES)');
 const lowToRecipe={};recipes.forEach(r=>{lowToRecipe[r.sourceItemId]=r});
 const lowById={};lowItems.forEach(it=>lowById[it.id]=it);
 const catalogById=j('NG_CATALOG');
 assert(new Set(recipes.map(r=>r.id)).size===50&&new Set(recipes.map(r=>r.sourceItemId)).size===50&&new Set(recipes.map(r=>r.result)).size===50,'50 уникальных Mid-рецептов: уникальные id, исходники и результаты');
 let recipeShape=true,costQtyOk=true,goldOk=true,midPairOk=true,bowRecipesOk=true;
 for(const r of recipes){
  const src=lowById[r.sourceItemId];
  const res=catalogById[r.result];
  if(!r.id||!r.name||!r.nameEn||!r.desc||!r.descEn||!r.icon||!src||!res)recipeShape=false;
  if(res&&(res.tier!=='mid'||res.grade!==src.grade||res.slot!==src.slot||res.weaponType!==src.weaponType))midPairOk=false;
  if(src&&src.weaponType==='bow'&&(!res||res.weaponType!=='bow'))bowRecipesOk=false;
  const qty=ev('GRADE_MAT_COST['+JSON.stringify(src.grade)+']');
  if(JSON.stringify(Object.keys(r.cost))!==JSON.stringify([ev('GRADE_MAT_ID['+JSON.stringify(src.grade)+']')])||Object.values(r.cost)[0]!==qty)costQtyOk=false;
  if(r.gold!==Math.round(ev('ngShopPrice(NG_CATALOG['+JSON.stringify(r.sourceItemId)+'])*SHOP_MULT['+JSON.stringify(src.grade)+']*1.5')))goldOk=false;
  midGold[src.grade]+=r.gold;midMat[src.grade]+=Object.values(r.cost)[0];
  midSum[src.grade]+=res.pAtk||0;
 }
 assert(recipeShape&&midPairOk&&bowRecipesOk,'каждый Mid-рецепт: RU/EN-тексты и иконка, Low→Mid того же слота, грейда и типа оружия (луки → луки)');
 assert(costQtyOk&&ev('GRADE_MAT_COST.NG===2&&GRADE_MAT_COST.D===3&&GRADE_MAT_COST.C===4&&GRADE_MAT_COST.B===5&&GRADE_MAT_COST.A===5'),'стоимость материалов на Mid: NG 2, D 3, C 4, B 5, A 5');
 assert(goldOk,'золото за крафт Mid = round(цена Low × 1.5) для каждого рецепта');
 assert(midGold.NG===1341&&midGold.D===28848&&midGold.C===263880&&midGold.B===1662240&&midGold.A===7275000,'золото за полный Mid-набор (с луками): 1 341 / 28 848 / 263 880 / 1 662 240 / 7 275 000');
 assert(midMat.NG===20&&midMat.D===30&&midMat.C===40&&midMat.B===50&&midMat.A===50,'материалов на полный Mid-набор (с луками): 20 / 30 / 40 / 50 / 50');
 assert(ev('Object.keys(CRAFT_NPCS.crafter.recipes).length===35&&Object.keys(CRAFT_NPCS.jeweler.recipes).length===15&&Object.keys(CRAFT_NPCS.alchemist.recipes).length===0&&CRAFT_NPCS.crafter.recipes.every(r=>["weapon1","helmet","armor","pants","gloves","boots"].includes(NG_CATALOG[r.result].slot))&&CRAFT_NPCS.crafter.recipes.filter(r=>NG_CATALOG[r.result].weaponType==="bow").length===5&&CRAFT_NPCS.jeweler.recipes.every(r=>["ring","earring","amulet"].includes(NG_CATALOG[r.result].slot))'),'крафтер: 35 базовых рецептов (кинжалы+луки+броня), ювелир: 15 (бижутерия), алхимик: 0');
 assert(ev('MYSTIC_RECIPES.length===27&&MYSTIC_RECIPES.every(r=>r.result&&MYSTIC_CATALOG[r.result.id]&&getCraftNpcRecipes(r.npc).includes(r))&&MYSTIC_RECIPES.filter(r=>r.npc==="jeweler").length===23&&MYSTIC_RECIPES.filter(r=>r.npc==="crafter").length===4'),'27 мистических рецептов: 23 у ювелира и 4 у крафтера');
 /* Дроп материалов и Top-предметов в существующих зонах */
 const zoneGrades=j('ZONE_GRADES');
 const dropsOk=ev('Object.keys(HUNT_ZONES).every(zid=>{const g=ZONE_GRADES[zid];return HUNT_ZONES[zid].enemies.every(e=>{const dg=e.bossGrade||g,mat=GRADE_MAT_ID[dg],md=e.drops.find(d=>d.matId===mat);if(!md)return false;if(e.isBoss)return md.guaranteed===true&&md.chance===1&&md.min===2&&md.max===4&&e.drops.every(d=>d.matId!==undefined||(d.itemId&&(MYSTIC_CATALOG[d.itemId]!==undefined||(NG_CATALOG[d.itemId].tier==="top"&&d.chance===BOSS_TOP_CHANCE[NG_CATALOG[d.itemId].grade]))));return md.chance===GRADE_MAT_CHANCE[dg]&&md.min===1&&md.max===1&&e.drops.every(d=>d.matId!==undefined||(d.itemId&&(MYSTIC_CATALOG[d.itemId]!==undefined||(NG_CATALOG[d.itemId].tier==="top"&&d.chance===GRADE_DROP_CHANCE[NG_CATALOG[d.itemId].grade]))))})})');
 assert(dropsOk,'обычные мобы: материал грейда (шанс 35/20/12/10/8%) и Top-предметы; боссы: гарантированные 2–4 материала и Top-оружие (учитывается bossGrade)');
 assert(ev('HUNT_ZONES.flooded_mines.enemies.find(e=>e.id==="miner_spirit").drops.some(d=>d.itemId==="ng_107"&&d.chance===0.002)&&HUNT_ZONES.flooded_mines.enemies.find(e=>e.id==="stone_golem").drops.some(d=>d.itemId==="ng_43"&&d.chance===0.002)&&HUNT_ZONES.flooded_mines.enemies.every(e=>!e.drops.some(d=>d.itemId&&NG_CATALOG[d.itemId]&&NG_CATALOG[d.itemId].grade==="C"))'),'дух шахтёра и каменный голем в Копях дают D-Top (ng_107/ng_43) с шансом 0.2% при материале C-грейда');

 assert(ev('HUNT_ZONES.forest.enemies.find(e=>e.id==="alpha_wolf").drops.some(d=>d.itemId==="ng_3"&&d.chance===0.25)&&HUNT_ZONES.swamps.enemies.find(e=>e.id==="swamp_mother").drops.some(d=>d.itemId==="ng_6"&&d.chance===0.10)'),'Top-кинжалы боссов: alpha_wolf → ng_3 25%, swamp_mother → ng_6 10%');
 assert(ev('HUNT_ZONES.forest.enemies.find(e=>e.id==="alpha_wolf").drops.some(d=>d.itemId==="ng_138"&&d.chance===0.25)&&HUNT_ZONES.swamps.enemies.find(e=>e.id==="swamp_mother").drops.some(d=>d.itemId==="ng_141"&&d.chance===0.10)&&HUNT_ZONES.dragon_cliffs.enemies.find(e=>e.id==="flame_dragon").drops.some(d=>d.itemId==="ng_144"&&d.chance===0.04)&&HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==="abyss_lord").drops.some(d=>d.itemId==="ng_147"&&d.chance===0.02)&&HUNT_ZONES.halls_of_ancients.enemies.find(e=>e.id==="ancient_guardian").drops.some(d=>d.itemId==="ng_150"&&d.chance===0.01)'),'Top-луки боссов: ng_138/ng_141/ng_144/ng_147/ng_150 с шансами 25/10/4/2/1%');
 assert(ev('HUNT_ZONES.forest.enemies.find(e=>e.id==="rat").drops.some(d=>d.itemId==="ng_97"&&d.chance===0.03)&&HUNT_ZONES.forest.enemies.find(e=>e.id==="rat").drops.some(d=>d.itemId==="ng_29"&&d.chance===0.03)&&HUNT_ZONES.forest.enemies.find(e=>e.id==="bear").drops.some(d=>d.itemId==="ng_30"&&d.chance===0.03)'),'NG-мобы леса: Top-кольцо/наручи крысы и сапоги медведя с шансом 3%');
 assert(ev('HUNT_ZONES.ruins.enemies.find(e=>e.id==="bone_hound").drops.some(d=>d.itemId==="ng_44"&&d.chance===0.002)&&HUNT_ZONES.swamps.enemies.find(e=>e.id==="swamp_witch").drops.some(d=>d.itemId==="ng_108"&&d.chance===0.002)&&HUNT_ZONES.flooded_mines.enemies.find(e=>e.id==="stone_golem").drops.some(d=>d.itemId==="ng_43"&&d.chance===0.002)'),'D-мобы: Top-предметы с шансом 0.2% (костяной пёс, болотная ведьма, каменный голем)');
 assert(ev('HUNT_ZONES.ash_graveyard.enemies.find(e=>e.id==="ash_zombie").drops.some(d=>d.itemId==="ng_59"&&d.chance===0.0002)&&HUNT_ZONES.ash_graveyard.enemies.find(e=>e.id==="ash_ghoul").drops.some(d=>d.itemId==="ng_116"&&d.chance===0.0002)'),'C-мобы кладбища: Top-предметы с шансом 0.02%');
 assert(ev('HUNT_ZONES.gnoll_camp.enemies.every(e=>!e.drops.some(d=>d.itemId))'),'гноллы 12–14 не участвуют в Top-дропе');
 /* Будущие зоны и полное покрытие Top-предметов */
 const fut=j('PLANNED_ZONES');
 assert(fut.length===4&&fut.every(z=>z.id&&z.icon&&z.nameRu&&z.nameEn&&z.minLevel<=z.maxLevel&&["C","B","A"].includes(z.grade)&&ev('JSON.stringify(FUTURE_ZONES['+JSON.stringify(z.id)+'])')===JSON.stringify(z)),'PLANNED_ZONES: 4 будущих A-зон 50–60 с RU/EN-названиями, диапазонами и доступом через FUTURE_ZONES');
 assert(fut.filter(z=>z.grade==='A').length===4&&fut.map(z=>z.id).join(',')==='ashen_frontier,glass_wastes,sky_rift,fallen_throne'&&fut.every(z=>z.topDrops.length===2),'в PLANNED_ZONES остались 4 A-зоны (50–52, 53–55, 56–58, 59–60) по 2 Top-предмета');
 assert(fut.every(z=>z.topDrops.every(d=>ev('NG_CATALOG['+JSON.stringify(d.itemId)+'].grade')===z.grade&&ev('NG_CATALOG['+JSON.stringify(d.itemId)+'].tier')==='top'&&d.chance===ev('GRADE_DROP_CHANCE['+JSON.stringify(z.grade)+']'))),'Top-дропы будущих зон: Top-предметы своего грейда с шансом 0.002%');
 assert(ev('(()=>{const ad=getFutureZoneDrops("ashen_frontier");return ad&&ad.regular.some(d=>d.matId==="mat_a")&&ad.regular.some(d=>d.itemId==="ng_86")&&ad.boss===null})()'),'будущая A-зона: getFutureZoneDrops отдаёт дропы обычных мобов (материал mat_a и Top ng_86), босса пока нет');
 assert(ev('(()=>{const fd=HUNT_ZONES.dragon_cliffs,cc=HUNT_ZONES.dark_cathedral,ha=HUNT_ZONES.halls_of_ancients;const ag=ha.enemies.find(e=>e.id==="ancient_guardian");return fd.enemies.find(e=>e.id==="drake_guardian").drops.some(d=>d.itemId==="ng_56"&&d.chance===GRADE_DROP_CHANCE.C)&&fd.enemies.find(e=>e.id==="flame_dragon").drops.some(d=>d.itemId==="ng_9"&&d.chance===BOSS_TOP_CHANCE.C)&&cc.enemies.find(e=>e.id==="abyss_lord").drops.some(d=>d.itemId==="ng_12"&&d.chance===BOSS_TOP_CHANCE.B)&&ag.drops.some(d=>d.matId==="mat_a"&&d.guaranteed===true&&d.chance===1)&&ag.drops.some(d=>d.itemId==="ng_15"&&d.chance===BOSS_TOP_CHANCE.A)})()'),'перенесённые зоны 31–50: Top-дропы mobs/боссов (ng_9 4%, ng_12 2%, ng_15 1%), A-босс даёт mat_a');
 const allTopDrops=ev('(()=>{const a=[];Object.keys(HUNT_ZONES).forEach(z=>HUNT_ZONES[z].enemies.forEach(e=>(e.drops||[]).forEach(d=>{if(d.itemId&&MYSTIC_CATALOG[d.itemId]===undefined)a.push(d.itemId)})));PLANNED_ZONES.forEach(z=>{z.topDrops.forEach(d=>a.push(d.itemId));if(z.boss&&z.boss.topDrop)a.push(z.boss.topDrop.itemId)});return a})()');
 const topIds=j('NG_ITEMS.filter(it=>it.tier==="top").map(it=>it.id)');
 assert(allTopDrops.length===50&&new Set(allTopDrops).size===50&&topIds.every(id=>allTopDrops.includes(id))&&allTopDrops.every(id=>topIds.includes(id)),'все 50 Top-предметов покрыты ровно одним источником дропа (без дублей и пропусков)');
 assert(ev('Object.keys(HUNT_ZONES).every(z=>HUNT_ZONES[z].enemies.every(e=>e.drops.every(d=>!d.itemId||MYSTIC_CATALOG[d.itemId]!==undefined||NG_CATALOG[d.itemId].tier==="top")))&&Object.keys(HUNT_ZONES).every(z=>HUNT_ZONES[z].eliteTrophies.length===0)'),'в дропах только Top-предметы (Mid/Low не падают) и старый пул трофеев элиток пуст');
 /* rollDrops с itemId и крафт Mid */
 w.Math.random=()=>0.01;
 assert(ev('rollDrops([{itemId:"ng_97",chance:1,min:1,max:1}],1).length')===1&&ev('state.inventory.filter(i=>i.id==="ng_97").length')===1&&ev('state.inventory[state.inventory.length-1]!==NG_CATALOG.ng_97'),'rollDrops по itemId клонирует предмет из NG_CATALOG в инвентарь');
 assert(ev('rollDrops([{itemId:"missing_item",chance:1}],1).length')===0,'rollDrops игнорирует неизвестный itemId');
 ev('state.credits=100000;state.materials.mat_ng=5;state.inventory.push(JSON.parse(JSON.stringify(NG_CATALOG.ng_1)));saveState();renderAll();');
 assert(ev('canCraftRecipe(findCraftRecipe("craft_ng_2"))')===true,'рецепт craft_ng_2 доступен при Low-предмете, материалах и золоте');
 ev('craftRecipe("craft_ng_2");');
 assert(ev('state.inventory.filter(i=>i.id==="ng_1").length')===0&&ev('state.inventory.filter(i=>i.id==="ng_2").length')===1&&ev('state.materials.mat_ng')===3&&ev('state.credits')===100000-72,'крафт Mid списывает 1× Low, 2 материала и 72 золота, выдаёт Mid-предмет');
 assert(ev('!canCraftRecipe(findCraftRecipe("craft_ng_2"))'),'без Low-предмета рецепт недоступен');
 assert(errs.length===0,'нет JS-ошибок при проверке лавки: '+errs.join(' | '));
 close();
}

/* 3. Бонусы сетов только за полный сет, первичные статы и процентные множители */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);const j=c=>JSON.parse(ev('JSON.stringify('+c+')'));
 newChar(w);
 const items=j('NG_ITEMS');const byId={};items.forEach(it=>{byId[it.id]=it});
 const sets=j('SETS');
 const base={str:10,agi:10,end:10,int:10,wis:10,spr:10,luk:10};
 const calc=eq=>JSON.parse(ev('JSON.stringify(calcDerivedStats('+JSON.stringify(base)+','+JSON.stringify(eq)+',"warrior",{}))'));
 let gateOk=true,primaryOk=true,hpOk=true,pdefOk=true,spdOk=true;
 for(const s of Object.values(sets)){
  const eq4={},eq5={};
  s.items.forEach((id,i)=>{const it=byId[id];const copy={id:it.id,slot:it.slot,pDef:it.pDef};if(i<4)eq4[it.slot]=copy;eq5[it.slot]=copy;});
  const active4=j('getActiveSets('+JSON.stringify(eq4)+').map(s=>s.id)');
  const active5=j('getActiveSets('+JSON.stringify(eq5)+').map(s=>s.id)');
  const prog4=j('getSetProgress('+JSON.stringify(s.id)+','+JSON.stringify(eq4)+')');
  const prog5=j('getSetProgress('+JSON.stringify(s.id)+','+JSON.stringify(eq5)+')');
  if(active4.length!==0||active5.length!==1||active5[0]!==s.id||prog4.have!==4||prog4.active||prog5.have!==5||!prog5.active){gateOk=false;console.error('gate mismatch',s.id,active4,active5);}
  const d4=calc(eq4),d5=calc(eq5);
  for(const k of ['str','agi','end','int','wis','spr','luk'])if(d5.stats[k]!==base[k]+(s.bonuses[k]||0)||d4.stats[k]!==base[k])primaryOk=false;
  const expectedHp=Math.floor((100+(s.bonuses.hp||0)+10)*(1+10/100));
  if(d5.maxHp!==expectedHp||d4.maxHp!==Math.floor((100+10)*1.1))hpOk=false;
  const sumPDef=s.items.reduce((a,id)=>a+byId[id].pDef,0);
  const expectedPDef=(10+sumPDef+10)*1.1*(1+(s.bonuses.pDefPct||0));
  if(!near(d5.pDef,expectedPDef,0.001)){pdefOk=false;console.error('pdef mismatch',s.id,d5.pDef,expectedPDef);}
  if((s.bonuses.atkSpdPct||0)>0&&!(d5.atkSpd>d4.atkSpd))spdOk=false;
 }
 assert(gateOk,'бонусы сетов не работают с 4 частями и включаются только на полном сете 5/5 (getActiveSets/getSetProgress)');
 assert(primaryOk,'первичные статы (СИЛ/ЛВК/ВЫН/ИНТ/МДР/ДУХ/УДЧ) из сетов прибавляются к характеристикам');
 assert(hpOk&&pdefOk&&spdOk,'бонусы HP, Ф. Защ. % и Скор. Атк. % из сетов применяются к производным статам');
 const makeEq=ids=>{const eq={};for(const id of ids){const it=byId[id];eq[it.slot]={id:it.id,slot:it.slot,pDef:it.pDef};}return eq;};
 const eqA=makeEq(sets.set_a_top.items);
 const dA=calc(eqA);
 assert(near(dA.pAtk,(5+15)*(1+15/100)*(1+0.14),0.001)&&dA.stats.str===15,'сет A Top: +5 СИЛ и Ф. Атк. +14% (pAtkPct) учтены в pAtk');
 assert(near(dA.critPower,150*1.12,0.001)&&near(dA.lifesteal,0.03,1e-9),'сет A Top: critPowerPct +12% умножает силу крита; вампиризм 3% работает');
 const eqC=makeEq(sets.set_c_top.items),eqC4=makeEq(sets.set_c_top.items.slice(0,4));
 const dC5=calc(eqC),dC4=calc(eqC4);
 assert(near(dC5.critRate-dC4.critRate,15,0.001),'сет C Top: «Шанс крита +15» работает как рейтинг крита (+15 critRate = +1.5%)');
 const low={str:3,agi:3,end:3,int:3,wis:3,spr:3,luk:3};
 const dNo=JSON.parse(ev('JSON.stringify(calcDerivedStats('+JSON.stringify(low)+',{},"warrior",{}))'));
 const dItem=JSON.parse(ev('JSON.stringify(calcDerivedStats('+JSON.stringify(low)+',{helmet:{id:"test_str_item",slot:"helmet",str:27,pAtkPct:0.1,critPowerPct:0.2}},"warrior",{}))'));
 assert(dItem.stats.str===30&&near(dItem.pAtk,(5+30)*(1+30/100)*1.10*1.10,0.001)&&dNo.stats.str===3,'предметы: +27 СИЛ доводят характеристику до порога 30 и дают ×1.10 к pAtk');
 assert(near(dItem.pAtkPct,0.1,1e-9)&&near(dItem.critPower,150*1.2,0.001),'предметы: pAtkPct и critPowerPct работают как множители');
 const dSetStr=JSON.parse(ev('(()=>{SETS.test_str={id:"test_str",name:"Тест",nameEn:"Test",items:["ts1","ts2"],bonuses:{str:27}};const eq={helmet:{id:"ts1",slot:"helmet"},armor:{id:"ts2",slot:"armor"}};const d=calcDerivedStats('+JSON.stringify(low)+',eq,"warrior",{});delete SETS.test_str;return JSON.stringify(d)})()'));
 assert(dSetStr.stats.str===30&&near(dSetStr.pAtk,(5+30)*(1+30/100)*1.10,0.001),'бонус сета +27 СИЛ доводит характеристику до порога 30 и даёт ×1.10 к pAtk');
 assert(errs.length===0,'нет JS-ошибок при проверке статов: '+errs.join(' | '));
 close();
}

/* 4. RU/EN-названия, описания, золото и отсутствие кириллицы на EN */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);const j=c=>JSON.parse(ev('JSON.stringify('+c+')'));
 newChar(w);
 w.setLang('en');
 assert(ev('uiLang')==='en','английский язык включён');
 const items=j('NG_ITEMS');const sets=j('SETS');
 const enNames=j('NG_ITEMS.map(it=>itemDisplayName(it))');
 const enDescs=j('NG_ITEMS.map(it=>describeItemLines(it,"en").join(" | "))');
 const enSetNames=j('Object.values(SETS).map(s=>tr(s.name))');
 const enSetBonuses=j('Object.values(SETS).map(s=>describeSetBonuses(s,"en"))');
 assert(enNames.every((s,i)=>s.includes(items[i].nameEn)&&!cyr.test(s)),'EN: названия всех 150 предметов без кириллицы и с nameEn');
 assert(enDescs.every(s=>s&&!cyr.test(s)),'EN: авто-описания всех предметов без кириллицы');
 assert(enSetNames.every((s,i)=>s===Object.values(sets)[i].nameEn)&&enSetBonuses.every(s=>s&&!cyr.test(s)),'EN: названия и бонусы всех 15 сетов без кириллицы');
 assert(items.every((it,i)=>ev('tr('+JSON.stringify(it.name)+')')===it.nameEn),'EN: словарь переводит все названия предметов на nameEn');
 assert(ev('L("золота","gold")')==='gold','EN: валюта называется gold');
 const setBonusEn=ev('describeSetBonuses(SETS.set_a_top,"en")');
 assert(setBonusEn.includes('STR')&&setBonusEn.includes('P. Attack')&&setBonusEn.includes('Crit Power')&&setBonusEn.includes('Lifesteal')&&!cyr.test(setBonusEn),'EN: бонусы A Top описывают STR, P. Attack, Crit Power, Lifesteal');
 const i18nVals=j('RU_EN');
 assert(!Object.values(i18nVals).some(v=>typeof v==='string'&&/credit|credits|кр\.|\bcr\./i.test(v)),'EN-словарь не содержит credits/cr. — только gold/золото');
 assert(ev('RU_EN["золота"]')==='gold'&&ev('RU_EN["Недостаточно золота"]')==='Not enough gold'&&ev('RU_EN["💀 Воскреснуть в городе"]')==='💀 Revive in town','строки валюты и бесплатного воскрешения: золота → gold, «Воскреснуть в городе» → «Revive in town»');
 assert(ev('RU_EN["Воскрешение за 100 золота"]')===undefined&&ev('RU_EN["Воскрешение в городе. Потеряно "]')===undefined&&ev('RU_EN["Выберите способ воскрешения."]')===undefined,'старые строки платного воскрешения удалены из словаря');
 assert(ev('!!RU_EN["Таланты"]')&&ev('!!RU_EN["🐺 Испытание вожака стаи"]')&&ev('!!RU_EN["Охотник за головами"]')&&ev('!!RU_EN["Первая кровь"]')&&ev('!!RU_EN["Гильотинный удар"]'),'новые строки талантов, 2-й профессии и квеста профессии переведены');
 assert(ev('RU_EN["Недостаточно кредитов"]')===undefined&&ev('RU_EN["кр."]')===undefined,'старые строки «кредиты»/«кр.» удалены из словаря');
 w.setLang('ru');
 const ruNames=j('NG_ITEMS.map(it=>itemDisplayName(it))');
 assert(ev('L("золота","gold")')==='золота'&&ruNames.every((s,i)=>s.includes(items[i].name)),'RU: валюта называется «золота», названия предметов на русском');
 assert(ev('itemDescHtml(NG_CATALOG.ng_13,"ru")').includes('Ф. атака: +206')&&ev('itemDescHtml(NG_CATALOG.ng_120,"ru")').includes('HP: +57'),'RU: описания показывают бонусы предметов (Ф. атака кинжала A, HP бижутерии B)');
 assert(ev('itemDescHtml(NG_CATALOG.ng_148,"ru")').includes('Ф. атака: +525')&&ev('itemDescHtml(NG_CATALOG.ng_148,"ru")').includes('Двуручное')&&ev('describeItemLines(NG_CATALOG.ng_148,"en").join(" | ")').includes('Two-handed'),'RU/EN: описание лука A показывает Ф. атаку +525 и двуручность');
 assert(ev('!Object.keys(RU_EN).some(k=>/кредит/i.test(k))'),'RU_EN: нет ключей со старым словом «кредит»');
 assert(errs.length===0,'нет JS-ошибок при проверке локализации: '+errs.join(' | '));
 close();
}
