const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const rawHtml=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const FILES=['data.js','i18n.js','state.js','sound.js','combat.js','game.js'];
function mount(){
 const dom=new JSDOM(rawHtml,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of FILES){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 return {w,errs,close:()=>{try{w.stopCombatTick&&w.stopCombatTick();w.clearRespawnTimer&&w.clearRespawnTimer();w.close()}catch(e){}}};
}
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

/* 1. Каталог NG–A: 135 предметов, 15 сетов, кривые, названия, иконки, типы */
{
 const {w,errs,close}=mount();const ev=c=>w.eval(c);const j=c=>JSON.parse(ev('JSON.stringify('+c+')'));
 newChar(w);
 const items=j('NG_ITEMS');
 const sets=j('SETS');
 const byId={};items.forEach(it=>{byId[it.id]=it});
 const weapons=items.filter(it=>it.slot==='weapon1');
 const armor=items.filter(it=>['helmet','armor','pants','gloves','boots'].includes(it.slot));
 const jewelry=items.filter(it=>['ring','earring','amulet'].includes(it.slot));
 assert(items.length===135&&Object.keys(j('NG_CATALOG')).length===135,'каталог: 135 предметов и 135 записей NG_CATALOG');
 assert(weapons.length===15&&armor.length===75&&jewelry.length===45,'состав каталога: 15 кинжалов, 75 частей брони, 45 украшений');
 assert(items.every((it,i)=>it.id==='ng_'+(i+1))&&ev('NG_ITEMS.every(it=>NG_CATALOG[it.id]===it)'),'ID сквозные ng_1…ng_135 и NG_CATALOG ссылается на те же объекты');
 assert(new Set(items.map(it=>it.name)).size===items.length&&new Set(items.map(it=>it.nameEn)).size===items.length,'имена RU/EN в каталоге уникальны (без дублей)');
 assert(items.every(it=>it.name&&it.nameEn&&it.grade&&it.tier&&it.icon),'у всех предметов есть RU/EN-имя, грейд, тир и иконка');
 const bad=/латн|кольчуг|бронз|plate|composite|chain|mail/i;
 assert(armor.every(it=>!bad.test(it.name)&&!bad.test(it.nameEn)),'в названиях лёгкой брони нет лат/кольчуг/бронзы/plate/composite');
 assert(armor.every(it=>it.armorType==='light'&&it.icon===ICONS[it.slot]),'броня: armorType light и иконки по слотам');
 assert(weapons.every(it=>it.weaponType==='dagger'&&it.icon==='🗡'&&Object.keys(it).filter(k=>!['id','name','nameEn','icon','slot','grade','tier','weaponType'].includes(k)).join(',')==='pAtk'),'кинжалы: weaponType dagger, иконка 🗡, единственный стат pAtk');
 assert(jewelry.every(it=>it.icon===ICONS[it.slot]&&typeof it.mDef==='number'&&!it.setId),'бижутерия: иконки по слотам, mDef и без setId (без сетов)');
 let curveOk=true;
 for(const g of GRADES)TIERS.forEach((t,i)=>{
  const w=weapons.find(it=>it.grade===g&&it.tier===t);
  if(!w||w.pAtk!==WEAPON_CURVE[g][i])curveOk=false;
 });
 assert(curveOk,'кривая pAtk кинжалов Low/Mid/Top: NG 6/16/27, D 35/56/80, C 96/115/136, B 154/170/188, A 206/225/245');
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
 assert(catalogOffers.length===lowItems.length&&catalogOffers.length===45,'в лавке 45 Low-предметов каталога (5 кинжалов + 25 брони + 15 бижутерии)');
 assert(catalogOffers.every(o=>o.item.tier==='low'&&o.id==='buy_'+o.item.id&&o.price>0&&Number.isInteger(o.price)),'в лавке только Low-предметы, у каждого цена в золоте');
 assert(lowItems.every(it=>catalogOffers.some(o=>o.item.id===it.id)),'каждый Low-предмет каталога есть в продаже');
 assert(ev('SHOP_ITEMS.filter(o=>o.item&&["mid","top"].includes(o.item.tier)).length')===0,'Mid и Top предметы не продаются у торговца');
 const vendorInfo=j('SHOP_ITEMS.map(o=>[o.id,getShopOfferVendor(o),getShopOfferTab(o)])');
 const vendorCounts={};
 for(const [id,v,t] of vendorInfo){if(String(id).startsWith('buy_ng_'))vendorCounts[v]=(vendorCounts[v]||0)+1;}
 assert(vendorCounts.weapon===5&&vendorCounts.armor===25&&vendorCounts.wonder===15,'Low-кинжалы → продавец оружия, Low-броня → продавец доспехов, Low-бижутерия → лавка чудес');
 assert(ev('SHOP_ITEMS.every(o=>{const v=getShopOfferVendor(o),t=getShopOfferTab(o);return !!(SHOP_VENDORS[v]&&SHOP_VENDORS[v].tabs.some(x=>x.id===t))})'),'все товары лавки раскладываются по существующим вкладкам');
 assert(ev('SHOP_VENDORS.weapon.tabs.some(t=>t.id==="dagger")'),'у продавца оружия есть вкладка кинжалов');
 assert(ev('Object.keys(MATERIALS).length===0&&CRAFTER_RECIPES.length===0&&JEWELER_RECIPES.length===0&&ALCHEMIST_RECIPES.length===0'),'таблицы материалов и рецептов Mid пока пусты (ждут данных игрока)');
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
  const expectedHp=Math.floor((20+(s.bonuses.hp||0)+10)*(1+10/100));
  if(d5.maxHp!==expectedHp||d4.maxHp!==Math.floor((20+10)*1.1))hpOk=false;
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
 assert(enNames.every((s,i)=>s.includes(items[i].nameEn)&&!cyr.test(s)),'EN: названия всех 135 предметов без кириллицы и с nameEn');
 assert(enDescs.every(s=>s&&!cyr.test(s)),'EN: авто-описания всех предметов без кириллицы');
 assert(enSetNames.every((s,i)=>s===Object.values(sets)[i].nameEn)&&enSetBonuses.every(s=>s&&!cyr.test(s)),'EN: названия и бонусы всех 15 сетов без кириллицы');
 assert(items.every((it,i)=>ev('tr('+JSON.stringify(it.name)+')')===it.nameEn),'EN: словарь переводит все названия предметов на nameEn');
 assert(ev('L("золота","gold")')==='gold','EN: валюта называется gold');
 const setBonusEn=ev('describeSetBonuses(SETS.set_a_top,"en")');
 assert(setBonusEn.includes('STR')&&setBonusEn.includes('P. Attack')&&setBonusEn.includes('Crit Power')&&setBonusEn.includes('Lifesteal')&&!cyr.test(setBonusEn),'EN: бонусы A Top описывают STR, P. Attack, Crit Power, Lifesteal');
 const i18nVals=j('RU_EN');
 assert(!Object.values(i18nVals).some(v=>typeof v==='string'&&/credit|credits|кр\.|\bcr\./i.test(v)),'EN-словарь не содержит credits/cr. — только gold/золото');
 assert(ev('RU_EN["золота"]')==='gold'&&ev('RU_EN["Недостаточно золота"]')==='Not enough gold'&&ev('RU_EN["Воскрешение за 100 золота"]')==='Revived for 100 gold','строки валюты: золота → gold, «Недостаточно золота» → «Not enough gold»');
 assert(ev('RU_EN["Недостаточно кредитов"]')===undefined&&ev('RU_EN["кр."]')===undefined,'старые строки «кредиты»/«кр.» удалены из словаря');
 w.setLang('ru');
 const ruNames=j('NG_ITEMS.map(it=>itemDisplayName(it))');
 assert(ev('L("золота","gold")')==='золота'&&ruNames.every((s,i)=>s.includes(items[i].name)),'RU: валюта называется «золота», названия предметов на русском');
 assert(ev('itemDescHtml(NG_CATALOG.ng_13,"ru")').includes('Ф. атака: +206')&&ev('itemDescHtml(NG_CATALOG.ng_120,"ru")').includes('HP: +57'),'RU: описания показывают бонусы предметов (Ф. атака кинжала A, HP бижутерии B)');
 assert(ev('!Object.keys(RU_EN).some(k=>/кредит/i.test(k))'),'RU_EN: нет ключей со старым словом «кредит»');
 assert(errs.length===0,'нет JS-ошибок при проверке локализации: '+errs.join(' | '));
 close();
}
