const {mountGame}=require('./lib/harness');
function mount(){return mountGame();}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
const cyr=/[А-Яа-яЁё]/;
function sameObj(a,b,eps){
 if(!a||!b)return false;
 const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();
 if(ka.join(',')!==kb.join(','))return false;
 return ka.every(k=>Math.abs((a[k]||0)-(b[k]||0))<=(eps||1e-9));
}
function newChar(w){
 w.goToLogin();
 w.document.getElementById('login-user').value='Ench_'+Math.random();
 w.document.getElementById('login-pass').value='x';
 w.submitLogin({preventDefault(){}});
 w.setCreationNick('EnchTester');
 w.selectCreationClass('warrior');
 w.confirmCreation();
 w.closeModal();
}
(async()=>{
 const {w,errs}=mount();
 const ev=c=>w.eval(c);
 const $=id=>w.document.getElementById(id);
 newChar(w);
 const origRandom=w.Math.random;
 const cyrItem=ev("normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_4'])))");

 /* 1. Константы, таблицы шансов, база MP */
 assert(ev('ENCHANT_MAX')===10&&ev("ENCHANT_SAFE_GRADES.join(',')")==='NG,D,C'&&ev("ENCHANT_RISKY_GRADES.join(',')")==='B,A'&&ev('ENCHANT_DESTROY_FROM')===4,'лимит +10, безопасные NG/D/C, рискованные B/A, разрушение с +4');
 assert(sameObj(ev('ENCHANT_WEAPON_STEP'),{NG:1,D:2,C:3,B:4,A:5}),'шаг прироста оружия NG 1 / D 2 / C 3 / B 4 / A 5');
 assert(sameObj(ev('ENCHANT_CHANCES.weapon'),{1:100,2:100,3:100,4:70,5:70,6:65,7:60,8:50,9:40,10:30}),'шансы оружия +1…+10: 100/100/100/70/70/65/60/50/40/30');
 assert(sameObj(ev('ENCHANT_CHANCES.armor'),{1:100,2:100,3:100,4:65,5:55,6:45,7:35,8:25,9:18,10:12})&&sameObj(ev('ENCHANT_CHANCES.jewelry'),ev('ENCHANT_CHANCES.armor')),'шансы брони/бижутерии +1…+10: 100/100/100/65/55/45/35/25/18/12');
 assert(ev('BASE_MAX_MP')===20&&ev('BASE_MP_REGEN')===0.25,'база MP: 20 и реген 0.25/с');
 const baseD=ev('calcDerivedStats(getDefaultBaseStats(),{})');
 assert(baseD.maxMp===20&&Math.abs(baseD.mpRegen-0.25)<1e-9,'calcDerivedStats отдаёт maxMp=20 и mpRegen=0.25');
 assert(ev("calcDerivedStats(getDefaultBaseStats(),{weapon1:{slot:'weapon1',weaponType:'dagger',grade:'NG',maxMp:20}}).maxMp")===40,'предмет с maxMp увеличивает производный maxMp');

 /* 2. Прирост статов, ×1.2 для двуручного/лука, пороговые бонусы */
 const flat=ev(`(function(){const out={};['NG','D','C','B','A'].forEach(g=>{const it={id:'t',slot:'weapon1',weaponType:'dagger',grade:g,enchant:10,pAtk:10,mAtk:5};out[g]=getEnchantFlatStats(it)});return out})()`);
 ['NG','D','C','B','A'].forEach((g,i)=>{
  const step=i+1;
  assert(flat[g].pAtk===17*step&&flat[g].mAtk===17*step,g+' оружие +10: +'+(17*step)+' к pAtk/mAtk (3×шаг + 7×2×шаг)');
 });
 const physFlat=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'dagger',grade:'D',enchant:10,pAtk:35})");
 assert(physFlat.pAtk===34&&!('mAtk' in physFlat),'физическое оружие при заточке получает только Ф. атаку, без М. атаки');
 const magicFlat=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'magic',grade:'D',enchant:10,mAtk:30})");
 assert(magicFlat.pAtk===34&&magicFlat.mAtk===34,'магическое оружие при заточке получает и Ф., и М. атаку');
 const hybridFlat=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'sword',grade:'D',enchant:10,mAtk:2})");
 assert(hybridFlat.pAtk===34&&hybridFlat.mAtk===34,'оружие с базовой М. атакой > 0 тоже получает М. атаку при заточке');
 const flatAt3=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'dagger',grade:'C',enchant:3,pAtk:1})");
 assert(flatAt3.pAtk===9,'+1…+3 оружие C: +3 за уровень (итого +9 на +3)');
 const flatAt4=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'dagger',grade:'C',enchant:4,pAtk:1})");
 assert(flatAt4.pAtk===15,'+4 оружие C: +6 за уровень (итого +15 на +4)');
 assert(ev("getEnchantStep({slot:'weapon1',weaponType:'bow',grade:'NG',twoHanded:true})")===2&&ev("getEnchantStep({slot:'weapon1',weaponType:'sword',grade:'D',twoHanded:true})")===3&&ev("getEnchantStep({slot:'weapon1',weaponType:'bow',grade:'C'})")===4,'двуручное/лук: шаг ×1.2 с округлением вверх (NG 2, D 3, C 4)');
 const bowFlat=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'bow',grade:'D',twoHanded:true,enchant:10,pAtk:1})");
 assert(bowFlat.pAtk===51,'двуручное D +10: 17×3 = +51 к pAtk');
 const armorFlat=ev(`(function(){const o={};[3,4,10].forEach(l=>{o[l]=getEnchantFlatStats({slot:'armor',armorType:'light',grade:'B',enchant:l,pDef:50})});return o})()`);
 assert(armorFlat[3].pDef===3&&armorFlat[4].pDef===6&&armorFlat[10].pDef===24,'броня: +1/ур. на +1…+3, +3/ур. на +4…+10, итого +24 на +10');
 assert(ev("getEnchantFlatStats({slot:'ring',grade:'A',enchant:10,mDef:30}).mDef")===24&&ev("getEnchantFlatStats({slot:'ring',grade:'A',enchant:4,mDef:30}).mDef")===6,'бижутерия: тот же прирост mDef (+6 на +4, +24 на +10)');
 assert(ev("Object.keys(getEnchantThresholdBonuses({slot:'weapon1',weaponType:'dagger',grade:'NG',enchant:10})).length")===0,'NG не получает пороговых бонусов +4…+10');
 assert(sameObj(ev("getEnchantThresholdBonuses({slot:'weapon1',weaponType:'dagger',grade:'D',enchant:10})"),{critPowerPct:0.06,pAtkPct:0.02,mAtkPct:0.02,critRating:20,atkSpdPct:0.03,castSpdPct:0.03,pveDmgPct:0.08}),'пороговые бонусы оружия D/C кумулятивно +4…+10 (низкий ряд)');
 const baWeapon=ev("getEnchantThresholdBonuses({slot:'weapon1',weaponType:'dagger',grade:'B',enchant:10})");
 assert(sameObj(baWeapon,{critPowerPct:0.10,pAtkPct:0.03,mAtkPct:0.03,critRating:30,atkSpdPct:0.05,castSpdPct:0.05,pveDmgPct:0.05,str:1,agi:1,end:1,int:1,wis:1,spr:1,luk:1})&&ev("Object.keys(getEnchantThresholdBonuses({slot:'weapon1',weaponType:'dagger',grade:'A',enchant:10})).length")===14,'пороговые бонусы оружия B/A кумулятивно +4…+10 (высокий ряд, +1 ко всем статам на +10)');
 assert(sameObj(ev("getEnchantThresholdBonuses({slot:'armor',armorType:'light',grade:'D',enchant:5})"),{hp:80,maxMp:20})&&sameObj(ev("getEnchantThresholdBonuses({slot:'armor',armorType:'light',grade:'B',enchant:5})"),{hp:160,maxMp:40}),'пороговые бонусы брони на +5: 80 HP / 20 MP (D/C) против 160 HP / 40 MP (B/A)');
 assert(sameObj(ev("getEnchantThresholdBonuses({slot:'ring',grade:'C',enchant:4})"),{maxMp:20})&&sameObj(ev("getEnchantThresholdBonuses({slot:'ring',grade:'A',enchant:4})"),{maxMp:40}),'пороговые бонусы бижутерии +4: 20 MP (C/D) против 40 MP (B/A)');
 const eff=ev(`(function(){const it={id:'eff',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,mAtk:5,enchant:5};return getEffectiveItemStats(it)})()`);
 assert(eff.pAtk===49&&eff.mAtk===19&&eff.critPowerPct===0.02&&eff.pAtkPct===0.02&&eff.mAtkPct===0.02&&!('critRating' in eff),'getEffectiveItemStats складывает базу, прирост заточки и пороговые бонусы (+5: без critRating до порога +6)');
 const gainNext=ev("getEnchantStatGainAt({slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:3},4).pAtk");
 const curGain3=ev("getEnchantFlatStats({slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:3}).pAtk");
 assert(gainNext===10&&curGain3===6,'getEnchantStatGainAt(C,D,+4) даёт суммарный прирост +10 против +6 на +3 (шаг +4)');
 const derived0=ev("calcDerivedStats(getDefaultBaseStats(),{weapon1:normalizeItem(Object.assign({},NG_CATALOG['ng_4'],{enchant:0}))},'warrior',getDefaultSkills())");
 const derived5=ev("calcDerivedStats(getDefaultBaseStats(),{weapon1:normalizeItem(Object.assign({},NG_CATALOG['ng_4'],{enchant:5}))},'warrior',getDefaultSkills())");
 assert(derived5.pAtk>derived0.pAtk+14&&derived5.critPower>derived0.critPower&&derived5.pAtkPct===0.02,'calcDerivedStats учитывает прирост оружия и пороговые бонусы (+5: pAtk, крит-урон, +2% pAtk)');
 const armored5=ev("calcDerivedStats(getDefaultBaseStats(),{armor:normalizeItem(Object.assign({},NG_CATALOG[Object.keys(NG_CATALOG).find(k=>NG_CATALOG[k].grade==='D'&&NG_CATALOG[k].slot==='armor')],{enchant:5}))},'warrior',getDefaultSkills())");
 assert(armored5.maxMp===40&&armored5.maxHp>baseD.maxHp,'calcDerivedStats учитывает пороговые HP/MP брони (+5: maxMp 40)');
 const dwCheck=ev(`(function(){
  const sk=Object.assign(getDefaultSkills(),{hhp_twin_daggers:1,glp_twin_swords:1});
  const setP=(prof,prof2)=>{state.classId='warrior';state.profession=prof;state.profession2=prof2;state.level=25;};
  const dagger={id:'dg',slot:'weapon1',weaponType:'dagger',grade:'NG',pAtk:10};
  const sword={id:'sw',slot:'weapon1',weaponType:'sword',grade:'NG',pAtk:10};
  const mk=(pAtk,critRating,weaponType)=>({id:'test',slot:'weapon1',weaponType:weaponType,grade:'NG',pAtk:pAtk,critRating:critRating});
  const daggerA=mk(200,200,'dagger'),daggerB=mk(400,100,'dagger'),daggerAvg=mk(300,150,'dagger');
  const swordA=mk(200,200,'sword'),swordB=mk(400,100,'sword'),swordAvg=mk(300,150,'sword');
  setP(null,null);
  const warriorDual=isDualWieldActive({weapon1:dagger,weapon2:dagger},'warrior',sk);
  setP('rogue','headhunter');
  const hhDaggers=isDualWieldActive({weapon1:dagger,weapon2:dagger},'warrior',sk);
  const hhSwords=isDualWieldActive({weapon1:sword,weapon2:sword},'warrior',sk);
  const hhMixed=isDualWieldActive({weapon1:dagger,weapon2:sword},'warrior',sk);
  const hhNoPassive=isDualWieldActive({weapon1:dagger,weapon2:dagger},'warrior',Object.assign(getDefaultSkills(),{hhp_twin_daggers:0}));
  const hhDual=calcDerivedStats(getDefaultBaseStats(),{weapon1:daggerA,weapon2:daggerB},'warrior',sk);
  const hhAvg=calcDerivedStats(getDefaultBaseStats(),{weapon1:daggerAvg},'warrior',sk);
  setP('brawler','gladiator');
  const glSwords=isDualWieldActive({weapon1:sword,weapon2:sword},'warrior',sk);
  const glDaggers=isDualWieldActive({weapon1:dagger,weapon2:dagger},'warrior',sk);
  const glMixed=isDualWieldActive({weapon1:sword,weapon2:dagger},'warrior',sk);
  const glDual=calcDerivedStats(getDefaultBaseStats(),{weapon1:swordA,weapon2:swordB},'warrior',sk);
  const glAvg=calcDerivedStats(getDefaultBaseStats(),{weapon1:swordAvg},'warrior',sk);
  setP('rogue','headhunter');
  const a=()=>normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_1'])));
  const w10=()=>normalizeItem(Object.assign(JSON.parse(JSON.stringify(NG_CATALOG['ng_1'])),{enchant:10}));
  const s0=calcDerivedStats(getDefaultBaseStats(),{weapon1:a(),weapon2:a()},'warrior',sk);
  const s1=calcDerivedStats(getDefaultBaseStats(),{weapon1:w10(),weapon2:a()},'warrior',sk);
  const s2=calcDerivedStats(getDefaultBaseStats(),{weapon1:w10(),weapon2:w10()},'warrior',sk);
  return {warriorDual,hhDaggers,hhSwords,hhMixed,hhNoPassive,glSwords,glDaggers,glMixed,
   pAtkDiff:hhDual.pAtk-hhAvg.pAtk,critDiff:hhDual.critRate-hhAvg.critRate,
   hhAtkRatio:hhDual.atkSpd/hhAvg.atkSpd,hhCritRatio:hhDual.critPower/hhAvg.critPower,
   glPAtkRatio:glDual.pAtk/glAvg.pAtk,glDoubleDiff:glDual.doubleAttackChance-glAvg.doubleAttackChance,glCritDiff:glDual.critRate-glAvg.critRate,
   d1:s1.pAtk-s0.pAtk,d2:s2.pAtk-s1.pAtk,wpDual:CLASSES.warrior.passive.some(p=>p.dualWield===true)};
 })()`);
 assert(dwCheck.wpDual===false && dwCheck.warriorDual===false,'у Воина убрана базовая пассивка двойного владения');
 assert(dwCheck.hhDaggers===true && dwCheck.hhSwords===false && dwCheck.hhMixed===false && dwCheck.hhNoPassive===false,'Охотник за головами может держать только два кинжала и только с изученной пассивкой');
 assert(dwCheck.glSwords===true && dwCheck.glDaggers===false && dwCheck.glMixed===false,'Гладиатор может держать только два меча');
 assert(Math.abs(dwCheck.pAtkDiff)<1e-9&&Math.abs(dwCheck.critDiff)<1e-9,'статы двух оружий усредняются: 200/200 + 400/100 → 300 Ф. атаки и 150 крита');
 assert(Math.abs(dwCheck.hhAtkRatio-1.11)<1e-9&&Math.abs(dwCheck.hhCritRatio-1.165)<1e-9,'пассивка парных кинжалов множит скорость атаки (+11%) и силу крита (+16.5%) на 1 ур.');
 assert(Math.abs(dwCheck.glPAtkRatio-1.11)<1e-9&&Math.abs(dwCheck.glDoubleDiff-0.04)<1e-9&&Math.abs(dwCheck.glCritDiff)<1e-9,'пассивка парных мечей множит Ф. атаку (+11%) и даёт +4% дабл-атаки на 1 ур.');
 assert(dwCheck.d1>0&&Math.abs(dwCheck.d1-dwCheck.d2)<0.01,'при двойном владении прирост заточки оружий усредняется (одинаковый шаг +10 одного и обоих)');

 /* 3. Шансы, риск разрушения, полный доспех */
 const chances=ev(`(function(){
  const mk=(slot,grade,extra)=>Object.assign({slot,grade},extra||{});
  const list=(it)=>Array.from({length:11},(_,n)=>getEnchantChance(Object.assign({},it,{enchant:n})));
  return {
   wD:list(mk('weapon1','D',{weaponType:'dagger'})),
   aC:list(mk('helmet','C',{armorType:'light'})),
   jD:list(mk('ring','D')),
   bW:list(mk('weapon1','B',{weaponType:'dagger'})),
   bHelm:list(mk('helmet','B',{armorType:'light'})),
   bChest:list(mk('armor','B',{armorType:'light'}))
  };
 })()`);
 assert(chances.wD.slice(0,10).join(',')==='100,100,100,70,70,65,60,50,40,30'&&chances.wD[10]===0,'шансы оружия по уровням +0…+10 и 0 на максимуме');
 assert(chances.aC.slice(0,10).join(',')==='100,100,100,65,55,45,35,25,18,12'&&chances.aC[10]===0,'шансы брони по уровням +0…+10 и 0 на максимуме');
 assert(chances.jD.slice(0,10).join(',')==='100,100,100,65,55,45,35,25,18,12','шансы бижутерии совпадают с бронёй');
 assert(chances.bW.slice(0,10).join(',')==='100,100,100,70,70,65,60,50,40,30'&&chances.bHelm.slice(0,9).join(',')==='100,100,100,65,55,45,35,25,18'&&chances.bChest[3]===100&&chances.bChest[4]===55,'B/A: +1…+3 всегда 100%; полный доспех (слот armor) получает 100% на +4, на +5 — обычный шанс 55%');
 const destroy=ev(`(function(){
  const mk=(slot,grade,extra)=>Object.assign({slot,grade},extra||{});
  const map=(it)=>Array.from({length:11},(_,n)=>willEnchantDestroy(Object.assign({},it,{enchant:n})));
  return {safe:map(mk('weapon1','D',{weaponType:'dagger'})),bW:map(mk('weapon1','B',{weaponType:'dagger'})),bHelm:map(mk('helmet','B',{armorType:'light'})),bChest:map(mk('armor','B',{armorType:'light'})),aRing:map(mk('ring','A'))};
 })()`);
 assert(destroy.safe.every(v=>v===false),'NG/D/C безопасны на всех уровнях (предмет не разрушается)');
 assert(destroy.bW.slice(0,3).every(v=>v===false)&&destroy.bW.slice(3,10).every(v=>v===true)&&destroy.bW[10]===false,'B/A оружие: +1…+3 безопасны, попытки +4…+10 при провале разрушают');
 assert(destroy.bHelm.slice(0,3).every(v=>v===false)&&destroy.bHelm.slice(3,10).every(v=>v===true),'B/A обычная броня: разрушение с попытки +4');
 assert(destroy.bChest[3]===false&&destroy.bChest[4]===true,'полный доспех B/A: попытка +4 гарантирована, разрушение начинается с +5');
 assert(destroy.aRing.slice(0,3).every(v=>v===false)&&destroy.aRing.slice(3,10).every(v=>v===true),'A-бижутерия: разрушение с попытки +4');
 assert(ev("isEnchantRiskyGrade('B')")&&ev("isEnchantRiskyGrade('A')")&&!ev("isEnchantRiskyGrade('C')")&&ev("isEnchantSafeGrade('NG')")&&ev("isEnchantSafeGrade('C')")&&!ev("isEnchantSafeGrade('B')"),'классификация грейдов безопасный/рискованный');
 assert(ev("getEnchantScrollId({slot:'weapon1',weaponType:'dagger',grade:'D'})")==='scroll_d_weapon'&&ev("getEnchantScrollId({slot:'armor',armorType:'light',grade:'B'})")==='scroll_b_armor'&&ev("getEnchantScrollId({slot:'ring',grade:'A'})")==='scroll_a_armor'&&ev("getEnchantScrollId({slot:'weapon1',grade:'S'})")===null,'свиток подбирается по грейду и типу (оружие/броня-бижутерия); S не затачивается');
 assert(ev('getEnchantDestroyCrystalQty({slot:"weapon1",grade:"B",enchant:6})')===8&&ev("getEnchantCrystalId('B')")==='crystal_b'&&ev("getEnchantCrystalId('A')")==='crystal_a'&&ev("getEnchantCrystalId('C')")===null,'кристаллы разрушения: количество 2+уровень, только B/A');

 /* 4. Модель предметов: uid, стопки, миграция validateState */
 ev(`window.__newState=function(){
  state=Object.assign(getDefaultState(),{created:true,nick:'EnchTester',level:50,xp:0,classId:'warrior',baseStats:getDefaultBaseStats(),skills:getDefaultSkills(),talents:{},equipped:getDefaultEquipped(),inventory:[],quests:getDefaultQuests()});
  validateState();
  tempStats={...state.baseStats};tempFree=state.freePoints;
  state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;
 };
 window.__mkItem=function(catalogId,enchant){const it=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG[catalogId])));it.enchant=enchant||0;return it};
 window.__findItem=function(grade,slot){return Object.keys(NG_CATALOG).find(k=>NG_CATALOG[k].grade===grade&&NG_CATALOG[k].slot===slot)};
 __newState();
 const eq0=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_10'])));
 if(eq0.enchant!==0||!eq0.uid)throw new Error('normalize equipment');
 const stack0={id:'scroll_d_armor'};
 normalizeItem(stack0);
 if(stack0.slot!=='scroll'||stack0.stackable!==true||stack0.nameEn!=='Scroll: Enchant Armor (D)')throw new Error('normalize stack');
 const nonEq={id:'x_non',name:'x',slot:'consumable',enchant:5,test:1};
 normalizeItem(nonEq);
 if('enchant' in nonEq)throw new Error('normalize non-equipment enchant');
 state.inventory=[
  {id:'scroll_d_armor',count:2},
  {id:'scroll_d_armor',count:3},
  {id:'crystal_b',count:2},
  eq0,
  normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_13'])))
 ];
 state.inventory[3].uid='same';state.inventory[3].enchant=99;
 state.inventory[4].uid='same';state.inventory[4].enchant=-5;
 state.equipped.weapon1=normalizeItem(JSON.parse(JSON.stringify(NG_CATALOG['ng_10'])));
 delete state.equipped.weapon1.uid;
 validateState();
 window.__mig={inv:state.inventory,eq:state.equipped.weapon1};
 `);
 const mig=ev('({stack:window.__mig.inv.find(it=>it.id==="scroll_d_armor"),crystal:window.__mig.inv.find(it=>it.id==="crystal_b"),weapons:window.__mig.inv.filter(it=>isEquipmentItem(it))})');
 assert(mig.stack&&mig.stack.count===5&&mig.stack.slot==='scroll'&&mig.crystal.count===2,'validateState объединяет одинаковые свитки/кристаллы в стопки (2+3=5)');
 assert(mig.weapons.length===2&&mig.weapons[0].uid&&mig.weapons[1].uid&&mig.weapons[0].uid!==mig.weapons[1].uid,'дублирующиеся uid экипировки перевыдаются уникально');
 assert(mig.weapons.find(it=>it.id==='ng_10').enchant===10&&mig.weapons.find(it=>it.id==='ng_13').enchant===0,'уровень заточки ограничивается 0…10 при миграции');
 assert(ev('window.__mig.eq.uid')&&ev('window.__mig.eq.id')==='ng_10','надетой экипировке без uid выдаётся uid');
 assert(ev("normalizeItem({id:'scroll_c_weapon',count:0}).count")===1&&ev("normalizeItem({id:'scroll_c_weapon',count:7.9}).count")===7,'нормализация стопок: минимум 1, дробное округляется');
 assert(ev("getItemSellPrice({id:'scroll_ng_armor'})")===60&&ev("getItemSellPrice({id:'crystal_b'})")===12000,'цены продажи свитков и кристаллов');
 ev("state.inventory=[];addStackToInventory('scroll_ng_weapon',2);addStackToInventory('scroll_ng_weapon',3);window.__sCount=state.inventory[0].count;window.__rem=removeStackFromInventory('scroll_ng_weapon',2);window.__sCount2=state.inventory[0].count;window.__remAll=removeStackFromInventory('scroll_ng_weapon',10);");
 assert(ev('window.__sCount')===5&&ev('window.__rem')===2&&ev('window.__sCount2')===3&&ev('window.__remAll')===3&&ev('state.inventory.length')===0,'addStackToInventory/removeStackFromInventory складывают и снимают нужное количество');

 /* 5. Действие заточки: безопасная и рискованная, расход свитка, разрушение и кристаллы */
 const setRandom=v=>ev('Math.random=function(){return '+v+'}');
 ev(`window.__setupEnchant=function(catalogId,scrollId,scrollCount,enchant,equipSlot){
  __newState();
  const it=__mkItem(catalogId,enchant||0);
  if(equipSlot)state.equipped[equipSlot]=it;else state.inventory.push(it);
  if(scrollId&&scrollCount>0)addStackToInventory(scrollId,scrollCount);
  window.__it=it;
  return it.uid;
 };`);
 let uid=ev("__setupEnchant('ng_4','scroll_d_weapon',2,3,null)");
 setRandom(0.0);
 let res=ev("enchantItem(window.__it)");
 assert(res.ok===true&&res.success===true&&res.destroyed===false&&res.lvlBefore===3&&res.lvlAfter===4&&res.chance===70,'безопасная заточка D-оружия +3→+4: успех, шанс 70%');
 assert(ev('window.__it.enchant')===4&&ev('getEnchantScrollCount(window.__it)')===1&&ev('state.inventory.indexOf(window.__it)>=0'),'успех: уровень +4, списан 1 свиток, предмет на месте');
 const savedAfter=JSON.parse(ev("localStorage.getItem(SAVE_KEY)"));
 assert(savedAfter&&Array.isArray(savedAfter.inventory)&&savedAfter.inventory.some(it=>it.uid===uid&&it.enchant===4),'успешная заточка сохраняется в сейв');
 setRandom(0.99);
 res=ev("enchantItem(window.__it)");
 assert(res.ok===true&&res.success===false&&res.destroyed===false&&res.lvlBefore===4&&res.lvlAfter===4&&res.chance===70,'безопасная неудача D-оружия +4→+5: шанс 70%, свиток сгорел');
 assert(ev('window.__it.enchant')===4&&ev('getEnchantScrollCount(window.__it)')===0&&ev('state.inventory.indexOf(window.__it)>=0'),'безопасная неудача: предмет и текущий уровень +4 сохранены, свиток израсходован');
 res=ev("enchantItem(window.__it)");
 assert(res.ok===false&&res.reason==='no_scroll'&&ev('window.__it.enchant')===4,'без свитка заточка не выполняется');
 ev("__setupEnchant('ng_7','scroll_c_weapon',1,9,null)");
 setRandom(0.99);
 res=ev("enchantItem(window.__it)");
 assert(res.ok===true&&res.success===false&&res.destroyed===false&&res.lvlBefore===9&&res.lvlAfter===9&&res.chance===30&&ev('window.__it.enchant')===9&&ev('getEnchantScrollCount(window.__it)')===0,'C-оружие +9→+10: при неудаче предмет сохраняется на +9, свиток сгорает');
 ev("__setupEnchant('ng_10','scroll_b_weapon',1,2,null)");
 setRandom(0.999);
 res=ev("enchantItem(window.__it)");
 assert(res.ok===true&&res.success===true&&res.lvlBefore===2&&res.lvlAfter===3&&res.chance===100&&ev('window.__it.enchant')===3,'B-оружие +2→+3: гарантированный успех 100%, свиток списан');
 ev("__setupEnchant('ng_10','scroll_b_weapon',2,3,null);enchantSelected=window.__it.uid;");
 setRandom(0.99);
 res=ev("enchantItem(window.__it)");
 assert(res.ok===true&&res.success===false&&res.destroyed===true&&res.lvlBefore===3&&res.lvlAfter===null&&res.chance===70&&res.crystalId==='crystal_b'&&res.crystalQty===5,'B-оружие +3→+4: провал разрушает предмет и даёт Кристалл B ×(2+3)=5');
 assert(ev('state.inventory.indexOf(window.__it)<0')&&ev("(state.inventory.find(it=>it.id==='crystal_b')||{}).count")===5&&ev('getEnchantScrollCount(window.__it)')===1,'разрушенный предмет удалён, кристалл B ×5 начислен, из 2 свитков сгорел 1');
 assert(ev('enchantSelected')===null,'выбранный разрушенный предмет сбрасывается в окне заточки');
 // Полный доспех (слот armor) B: +4 гарантирован, разрушение с +5; обычный шлем B ломается уже на +4
 const bArmorId=ev("__findItem('B','armor')"),bHelmId=ev("__findItem('B','helmet')");
 ev(`__setupEnchant('${bArmorId}','scroll_b_armor',2,3,'armor')`);
 setRandom(0.99);
 res=ev('enchantItem(window.__it)');
 assert(res.ok===true&&res.success===true&&res.lvlBefore===3&&res.lvlAfter===4&&res.chance===100&&ev('state.equipped.armor.enchant')===4,'B-полный доспех +3→+4: гарантированный успех 100% даже при «плохом» рандоме');
 setRandom(0.99);
 res=ev('enchantItem(window.__it)');
 assert(res.ok===true&&res.success===false&&res.destroyed===true&&res.lvlBefore===4&&res.lvlAfter===null&&res.chance===55&&res.crystalQty===6,'B-полный доспех +4→+5: провал (55%) разрушает предмет и даёт Кристалл B ×6');
 assert(ev('state.equipped.armor===null')&&ev("(state.inventory.find(it=>it.id==='crystal_b')||{}).count")===6&&ev('getEnchantScrollCount(window.__it)')===0,'разрушение надетого доспеха снимает его и начисляет 6 кристаллов, сгорел 1 свиток');
 ev(`__setupEnchant('${bHelmId}','scroll_b_armor',1,3,'helmet')`);
 setRandom(0.99);
 res=ev('enchantItem(window.__it)');
 assert(res.ok===true&&res.success===false&&res.destroyed===true&&res.lvlBefore===3&&res.lvlAfter===null&&res.chance===65&&res.crystalId==='crystal_b'&&res.crystalQty===5&&ev('state.equipped.helmet===null'),'B-шлем +3→+4: не полный доспех — шанс 65% и разрушение при провале');
 const aRingId=ev("__findItem('A','ring')");
 ev(`__setupEnchant('${aRingId}','scroll_a_armor',1,5,'ring1')`);
 setRandom(0.99);
 res=ev('enchantItem(window.__it)');
 assert(res.ok===true&&res.success===false&&res.destroyed===true&&res.crystalId==='crystal_a'&&res.crystalQty===7&&ev('state.equipped.ring1===null')&&ev("(state.inventory.find(it=>it.id==='crystal_a')||{}).count")===7,'A-бижутерия +5→+6: провал (45%) разрушает предмет и даёт Кристалл A ×7');
 ev("__setupEnchant('ng_4','scroll_d_weapon',1,10,null)");
 res=ev('enchantItem(window.__it)');
 assert(res.ok===false&&res.reason==='maxed'&&ev('getEnchantChance(window.__it)')===0&&ev('getEnchantScrollCount(window.__it)')===1,'на +10 заточка заблокирована, свиток не тратится');
 assert(ev("enchantItem({id:'scroll_d_weapon',slot:'scroll',count:1}).reason")==='invalid','свиток/неэкипировка не затачивается как предмет');

 /* 6. Свитки в квестах, магазине и дропе */
 assert(ev('Object.keys(QUESTS).length')===69,'количество квестов 69 (6 сюжетных + 1 побочный + 62 зонных)');
 const qScrolls=ev(`(function(){const out=[];Object.keys(QUESTS).forEach(qid=>{const sc=QUESTS[qid].reward&&QUESTS[qid].reward.scrolls;if(!Array.isArray(sc))return;sc.forEach(e=>out.push({qid,id:e.id,min:e.min,max:e.max,valid:isStackDefId(e.id)}))});return out})()`);
 assert(qScrolls.length>=40&&qScrolls.every(x=>x.valid&&x.min>=1&&x.max>=x.min),'награды квестов содержат валидные свитки заточки (партии)');
 assert(['gnoll4','gnoll_rep','ruins4','mines4','bay4','bay_rep','ash4','ash_rep','dragon4','dragon_rep','temple4','frost4','cathedral4','sky4','halls4','halls5','halls_rep'].every(q=>qScrolls.some(x=>x.qid===q)),'сложные/повторяемые квесты зон дают свитки');
 assert(qScrolls.some(x=>x.qid==='ash4'&&x.id==='scroll_b_armor'&&x.max>=5)&&qScrolls.some(x=>x.qid==='ash4'&&x.id==='scroll_a_weapon')&&qScrolls.some(x=>x.qid==='bay_rep'&&x.id==='scroll_c_weapon')&&qScrolls.some(x=>x.qid==='halls5'&&x.id==='scroll_a_armor'&&x.min>=4)&&qScrolls.some(x=>x.qid==='halls_rep'&&x.id==='scroll_b_weapon'),'B/A свитки выдаются за сложные квесты, C — за повторяемые');
 ev("window.__rMin=(function(){Math.random=function(){return 0};return rollQuestScrollRewards(QUESTS.gnoll4)})();window.__rMax=(function(){Math.random=function(){return 0.9999};return rollQuestScrollRewards(QUESTS.gnoll4)})();window.__rBad=rollQuestScrollRewards({reward:{scrolls:[{id:'bogus',min:1,max:2},{id:'scroll_d_armor',min:2,max:2}]}});");
 assert(ev("window.__rMin.length")===2&&ev("window.__rMin.find(r=>r.id==='scroll_d_armor').count")===3&&ev("window.__rMax.find(r=>r.id==='scroll_d_weapon').count")===5&&ev("window.__rBad.length")===1&&ev("window.__rBad[0].count")===2,'rollQuestScrollRewards выбирает количество в диапазоне min…max и игнорирует неизвестные id');
 assert(ev("questScrollRewardHtml(window.__rMin)").includes('Свиток заточки брони (D)')&&ev("(function(){const old=uiLang;uiLang='en';const r=questScrollRewardHtml(window.__rMin);uiLang=old;return r})()").includes('Scroll: Enchant Weapon (D)'),'questScrollRewardHtml переводится RU/EN');
 ev("__newState();state.level=15;state.quests.gnoll_rep={status:'active',ready:true};state.credits=100;state.xp=0;Math.random=function(){return 0};completeQuest('gnoll_rep');");
 assert(ev('state.credits')===220&&ev('state.xp')===250&&ev("state.quests.gnoll_rep.status")==='none','повторяемый квест gnoll_rep начисляет золото/XP и снова доступен');
 assert(ev("(getStackDef('scroll_d_armor')&&(state.inventory.find(it=>it.id==='scroll_d_armor')||{}).count)")===3&&ev("(state.inventory.find(it=>it.id==='scroll_d_weapon')||{}).count")===3,'сдача квеста выдаёт стопки свитков заточки в инвентарь');
 assert($('modal-backdrop').style.display==='flex'&&$('modal-title').textContent.includes('Квест выполнен')&&$('modal-body').textContent.includes('Свитки заточки'),'модалка награды показывает полученные свитки заточки');
 w.closeModal();
 assert(ev("ENCHANT_SHOP_OFFERS.filter(o=>o.scrollId!=='scroll_mystic').length")===4&&ev("ENCHANT_SHOP_OFFERS.filter(o=>o.scrollId!=='scroll_mystic').map(o=>o.scrollId)").join(',')==='scroll_ng_armor,scroll_ng_weapon,scroll_d_armor,scroll_d_weapon'&&ev("ENCHANT_SHOP_OFFERS.filter(o=>o.scrollId!=='scroll_mystic').map(o=>o.price)").join(',')==='120,240,800,1600','в магазине обычные NG/D свитки по ценам 120/240/800/1600 и мистический свиток отдельно');
 const shopScrolls=ev(`(function(){const out=[];['wonder','weapon','armor'].forEach(vid=>{const def=SHOP_VENDORS[vid];if(!def)return;(def.tabs||[]).forEach(t=>{getShopOffers(vid,t.id).forEach(o=>{if(o.scrollId)out.push(o.scrollId)})})});return out})()`);
 assert(shopScrolls.filter(id=>id==='scroll_mystic').length===1&&shopScrolls.filter(id=>id!=='scroll_mystic').every(id=>/^scroll_(ng|d)_(armor|weapon)$/.test(id)),'B/A свитки не продаются в обычной лавке (только NG/D и один scroll_mystic)');
 assert(ev("SHOP_ITEMS.filter(o=>o.type==='item'&&o.item&&String(o.item.id||'').startsWith('ng_')).length")===50,'список Low-товаров в SHOP_ITEMS: 50 предметов (включая луки) + настойка');
 ev("__newState();state.credits=5000;state.inventory=[];openShopVendor('wonder');switchShopTab('consumables');");
 const shopGrid=$('shop-grid');
 const shopScrollBtn=Array.from(shopGrid.querySelectorAll('button')).find(b=>b.getAttribute('aria-label').includes('Свиток заточки брони (NG)'));
 assert(!!shopScrollBtn,'вкладка «Расходники» лавки чудес показывает свитки заточки');
 if(shopScrollBtn){
  shopScrollBtn.click();
  assert($('modal-body').textContent.includes('120')&&$('modal-body').textContent.includes('Свиток заточки брони (NG)')&&!$('shop-detail'),'карточка свитка в лавке показывает цену и название без нижней панели');
  $('modal-body').querySelector('.item-card-btn[data-card-action="buy"]').click();
 }
 assert(ev('state.credits')===4880&&ev("(state.inventory.find(it=>it.id==='scroll_ng_armor')||{}).count")===1,'покупка свитка списывает золото и кладёт свиток в стопку');
 ev("buyShopItem('shop_scroll_ng_armor');state.credits=10;buyShopItem('shop_scroll_d_weapon');");
 assert(ev("(state.inventory.find(it=>it.id==='scroll_ng_armor')||{}).count")===2&&ev('state.credits')===10&&!ev("state.inventory.some(it=>it.id==='scroll_d_weapon')"),'повторная покупка увеличивает стопку; при нехватке золота покупка блокируется');
 ev('leaveShop()');

 /* 7. Дроп свитков с мобов, элиток, офлайн-фарма */
 assert(ev("JSON.stringify(SCROLL_DROP_CHANCES)")===JSON.stringify({NG:{armor:0.15,weapon:0.08},D:{armor:0.12,weapon:0.06},C:{armor:0.08,weapon:0.04},B:{armor:0.05,weapon:0.025}}),'шансы дропа NG/D/C/B свитков с обычных мобов (броня 15/12/8/5%, оружие 8/6/4/2.5%)');
 assert(sameObj(ev('HIGH_MOB_B_SCROLL_CHANCE'),{armor:0.01,weapon:0.004})&&sameObj(ev('HIGH_MOB_A_SCROLL_CHANCE'),{armor:0.005,weapon:0.002}),'шансы дропа B/A свитков с высокоуровневых мобов (броня 0.5–1.5%, оружие 0.2–0.5%)');
 assert(ev("Object.keys(HUNT_ZONES).every(zid=>HUNT_ZONES[zid].enemies.every(e=>Array.isArray(e.scrollDrops)&&e.scrollDrops.length>0&&e.scrollDrops.every(s=>isStackDefId(s.scrollId))&&!e.drops.some(d=>d.scrollId)))"),'у каждого моба есть отдельный список scrollDrops, e.drops не изменён');
 const ratScrolls=ev("HUNT_ZONES.forest.enemies.find(e=>e.id==='rat').scrollDrops");
 assert(ratScrolls.some(s=>s.scrollId==='scroll_ng_armor'&&s.chance===0.15&&s.min===1&&s.max===1)&&ratScrolls.some(s=>s.scrollId==='scroll_ng_weapon'&&s.chance===0.08)&&!ratScrolls.some(s=>/_b_|_a_/.test(s.scrollId)),'обычная крыса леса роняет NG-свитки брони 15%/оружия 8%');
 const wolfScrolls=ev("HUNT_ZONES.forest.enemies.find(e=>e.id==='alpha_wolf').scrollDrops");
 assert(wolfScrolls.some(s=>s.scrollId==='scroll_ng_armor'&&s.guaranteed===true&&s.min===3&&s.max===10)&&wolfScrolls.some(s=>s.scrollId==='scroll_ng_weapon'&&s.guaranteed===true&&s.min===3&&s.max===10),'босс Альфа-волк гарантированно роняет партии 3–10 свитков NG');
 assert(ev("Object.keys(HUNT_ZONES).every(zid=>{const g=ZONE_GRADES[zid];return HUNT_ZONES[zid].enemies.every(e=>{const dg=e.bossGrade||g,lg=dg.toLowerCase(),list=e.scrollDrops;if(e.isBoss){if(!list.some(s=>s.scrollId==='scroll_'+lg+'_armor'&&s.guaranteed===true&&s.min===3&&s.max===10))return false;if(!list.some(s=>s.scrollId==='scroll_'+lg+'_weapon'&&s.guaranteed===true&&s.min===3&&s.max===10))return false;if(dg==='C'){if(!list.some(s=>s.scrollId==='scroll_b_armor'&&s.guaranteed===true))return false;if((e.level||0)>=27&&!list.some(s=>s.scrollId==='scroll_a_armor'&&s.chance===0.5))return false}if(dg==='B'&&!(list.some(s=>s.scrollId==='scroll_a_armor'&&s.chance===0.5&&s.min===1&&s.max===2)&&list.some(s=>s.scrollId==='scroll_a_weapon'&&s.chance===0.25&&s.min===1&&s.max===1)))return false;return true}const base=SCROLL_DROP_CHANCES[dg];if(!list.some(s=>s.scrollId==='scroll_'+lg+'_armor'&&s.chance===base.armor&&s.min===1&&s.max===1))return false;if(!list.some(s=>s.scrollId==='scroll_'+lg+'_weapon'&&s.chance===base.weapon&&s.min===1&&s.max===1))return false;if(dg==='B'){if(list.filter(s=>s.scrollId==='scroll_b_armor').length!==1||list.filter(s=>s.scrollId==='scroll_b_weapon').length!==1)return false}else if((e.level||0)>=25&&!list.some(s=>s.scrollId==='scroll_b_armor'&&s.chance===HIGH_MOB_B_SCROLL_CHANCE.armor))return false;if((e.level||0)>=29&&!list.some(s=>s.scrollId==='scroll_a_armor'&&s.chance===HIGH_MOB_A_SCROLL_CHANCE.armor))return false;return true})})"),'боссы роняют свитки своего грейда (3–10), C-боссы — B гарантированно и A с 27 ур., B-боссы — шансовые A; мобы B-зон — базовые B без дублей, 25+/29+ — редкие B/A свитки');
 assert(ev("HUNT_ZONES.smugglers_bay.enemies.filter(e=>e.isBoss).every(e=>e.scrollDrops.some(s=>s.scrollId==='scroll_a_armor'))"),'C-босс высокого уровня (27+) может ронять A-свитки');
 assert(ev("HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='cathedral_gargoyle').scrollDrops.filter(s=>s.scrollId==='scroll_b_armor').length===1&&HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='cathedral_gargoyle').scrollDrops.some(s=>s.scrollId==='scroll_b_armor'&&s.chance===0.05)&&HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='cathedral_gargoyle').scrollDrops.some(s=>s.scrollId==='scroll_b_weapon'&&s.chance===0.025)&&HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='cathedral_gargoyle').scrollDrops.some(s=>s.scrollId==='scroll_a_armor'&&s.chance===HIGH_MOB_A_SCROLL_CHANCE.armor)"),'обычные мобы B-зон роняют B-свитки базовым шансом 5%/2.5% без дублей и редкие A-свитки');
 assert(ev("HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='abyss_lord').scrollDrops.filter(s=>/^scroll_a_/.test(s.scrollId)).length===2&&HUNT_ZONES.dark_cathedral.enemies.find(e=>e.id==='abyss_lord').scrollDrops.some(s=>s.scrollId==='scroll_a_armor'&&s.chance===0.5)&&HUNT_ZONES.halls_of_ancients.enemies.find(e=>e.id==='ancient_guardian').scrollDrops.filter(s=>s.guaranteed).every(s=>/^scroll_a_/.test(s.scrollId))&&HUNT_ZONES.halls_of_ancients.enemies.find(e=>e.id==='ancient_guardian').scrollDrops.filter(s=>/^scroll_a_/.test(s.scrollId)).length===2"),'B-босс даёт шансовые A-свитки, A-босс — гарантированные A-свитки (3–10)');
 assert(ev("buildHuntScrollDrops(HUNT_ZONES.forest.enemies.find(e=>e.id==='rat'),false).length")===2&&ev("buildHuntScrollDrops(HUNT_ZONES.forest.enemies.find(e=>e.id==='rat'),true).length")===4,'элитный моб удваивает шансы на свитки (дублирует не-гарантированные записи)');
 assert(ev("buildHuntScrollDrops(HUNT_ZONES.forest.enemies.find(e=>e.id==='alpha_wolf'),true).length")===2,'гарантированные свитки босса не дублируются для элиты');
 ev("__newState();Math.random=function(){return 0.5};window.__rolled=rollDrops([{scrollId:'scroll_ng_armor',chance:1,min:2,max:2,guaranteed:true},{scrollId:'scroll_d_weapon',chance:0,min:1,max:1},{scrollId:'bogus',chance:1,min:1,max:1}],1);");
 assert(ev("window.__rolled.length")===1&&ev("window.__rolled[0].stackId")==='scroll_ng_armor'&&ev("window.__rolled[0].qty")===2&&ev("(state.inventory.find(it=>it.id==='scroll_ng_armor')||{}).count")===2,'rollDrops кладёт свитки стопкой и возвращает stackId/qty, игнорируя неизвестные id');
 assert(ev("dropResultsToText(window.__rolled)").includes('Свиток заточки брони (NG)')&&ev("dropResultsToText(window.__rolled)").includes('×2'),'текст добычи боя показывает свиток и количество');
 assert(ev("(function(){const old=uiLang;uiLang='en';const t=dropResultsToText(window.__rolled);uiLang=old;return t})()").includes('Scroll: Enchant Armor (NG)'),'название свитка в тексте добычи переводится на EN');
 ev("state.level=5;state.equipped=getDefaultEquipped();state.skills=getDefaultSkills();state.inventory=[];state.currentHp=500;startCombat('rat','forest');");
 assert(ev('!!combat&&Array.isArray(combat.scrollDrops)&&combat.scrollDrops.length>=2&&combat.scrollDrops.some(s=>s.scrollId==="scroll_ng_armor"&&s.chance===0.15)'),'старт охоты передаёт scrollDrops в бой отдельно от обычных drops');
 ev('stopCombatTick();clearRespawnTimer();combat=null;farmSession=null;clearOfflineFarmTracking();');
 w.Math.random=origRandom;
 const off=ev(`(function(){
  __newState();
  state.level=2;state.xp=0;
  state.baseStats={str:5000,agi:10,end:10,int:10,wis:10,spr:10,luk:10};
  state.equipped=getDefaultEquipped();state.inventory=[];state.quests=getDefaultQuests();
  state.autoPotion={enabled:false,threshold:35};state.currentHp=999999;state.skills=getDefaultSkills();
  window.__offReport=simulateOfflineFarm('forest','rat',7200000);
  return window.__offReport;
 })()`);
 const offScrollIds=Object.keys(off.drops.scrolls||{});
 assert(off.kills>0&&offScrollIds.length>0&&offScrollIds.every(id=>/^scroll_ng_(armor|weapon)$/.test(id)),'офлайн-фарм накапливает добычу свитков NG с обычных мобов');
 assert(ev("state.inventory.filter(it=>isStackDefId(it.id)&&/^scroll_/.test(it.id)).reduce((s,it)=>s+it.count,0)")===(off.drops.scrolls.scroll_ng_armor||0)+(off.drops.scrolls.scroll_ng_weapon||0),'свитки офлайн-фарма начислены в инвентарь стопками');
 const offHtml=ev("buildOfflineFarmReportHtml(window.__offReport)");
 assert(offHtml.includes('Свиток заточки')&&offHtml.includes('×'),'отчёт офлайн-фарма показывает добытые свитки заточки');
 assert(ev("(function(){const old=uiLang;uiLang='en';const h=buildOfflineFarmReportHtml(window.__offReport);uiLang=old;return h})()").includes('Enchant')&&!cyr.test(ev("(function(){const old=uiLang;uiLang='en';const h=buildOfflineFarmReportHtml(window.__offReport);uiLang=old;return h})()")),'EN-отчёт офлайн-фарма показывает свитки без кириллицы');

 /* 8. Модальное окно заточки: 3 вкладки, открытие из карточки/со свитка, серийная заточка, RU/EN */
 const q=s=>w.document.querySelector(s);
 const qa=s=>[...w.document.querySelectorAll(s)];
 ev(`__newState();
 state.equipped=getDefaultEquipped();state.inventory=[];
 window.__dW=__mkItem('ng_4',4);state.equipped.weapon1=window.__dW;
 window.__dInv=__mkItem('ng_4',4);state.inventory.push(window.__dInv);
 window.__dMax=__mkItem('ng_4',10);state.inventory.push(window.__dMax);
 window.__ngW=__mkItem(__findItem('NG','weapon1'),3);state.inventory.push(window.__ngW);
 window.__bW=__mkItem('ng_10',4);state.inventory.push(window.__bW);
 window.__bDestroy=__mkItem('ng_10',4);state.inventory.push(window.__bDestroy);
 window.__bChest=__mkItem(__findItem('B','armor'),3);state.equipped.armor=window.__bChest;
 window.__bHelm=__mkItem(__findItem('B','helmet'),3);state.inventory.push(window.__bHelm);
 window.__aRing=__mkItem(__findItem('A','ring'),4);state.inventory.push(window.__aRing);
 addStackToInventory('scroll_d_weapon',3);
 addStackToInventory('scroll_b_weapon',1);
 addStackToInventory('scroll_b_armor',1);
 `);
 const dWUid=ev('window.__dW.uid'),dInvUid=ev('window.__dInv.uid'),dMaxUid=ev('window.__dMax.uid'),ngWUid=ev('window.__ngW.uid'),bWUid=ev('window.__bW.uid'),bDestroyUid=ev('window.__bDestroy.uid'),bHelmUid=ev('window.__bHelm.uid'),aRingUid=ev('window.__aRing.uid');
 w.openCharacter();
 assert(!$('char-tab-btn-enchant')&&!$('char-pane-enchant')&&qa('#screen-character .char-tabs .char-tab').length===3,'в окне персонажа осталось 3 вкладки без вкладки «Заточка»');
 assert(['inventory','stats','skills'].every(t=>$('char-tab-btn-'+t)),'вкладки Инвентарь/Характеристики/Умения на месте');
 assert(ev("switchCharTab('enchant');charTab")==='inventory','switchCharTab("enchant") безопасно возвращает на инвентарь');
 w.switchCharTab('inventory');

 // 8.1 Способ А: из карточки надетого предмета, авто-подбор свитка, предпросмотр, серийная заточка
 w.document.querySelector('.equip-slot[data-doll-slot="weapon1"]').click();
 assert($('modal-backdrop').style.display==='flex'&&q('.item-card')&&qa('.item-card-btn').some(b=>b.textContent==='Заточить'),'карточка надетого D-оружия имеет кнопку [Заточить]');
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&q('.modal-window').classList.contains('enchant-modal-window')&&q('#modal-body .enchant-modal-card'),'[Заточить] открывает модальное окно заточки в стиле карточки предмета');
 let body=$('modal-body');
 assert(body.textContent.includes('+4')&&body.textContent.includes('Кованый Кинжал')&&q('.enchant-grade-badge').textContent==='[D]'&&q('.enchant-item-location').textContent==='Надето','шапка окна: +4 название, отдельный бейдж [D], метка «Надето»');
 assert(q('.enchant-level-row').textContent.includes('Заточка: +4 -> +5')&&q('.enchant-level-row').textContent.includes('из +10')&&q('.enchant-chance-row').textContent.includes('Шанс успеха: 70%'),'прогресс «Заточка: +4 -> +5 (из +10)» и шанс 70%');
 assert(q('.enchant-stat-line')&&q('.enchant-stat-line').textContent==='Ф. атака: 45 -> 49 (+4)','точный предпросмотр базового стата: Ф. атака: 45 -> 49 (+4)');
 assert(q('.enchant-new-bonus')&&q('.enchant-new-bonus').textContent==='Новый бонус +5: Ф. атака: +2%, М. атака: +2%','пороговый бонус следующего уровня выделен строкой «Новый бонус +5»');
 assert(q('.enchant-safe')&&!q('.enchant-danger')&&!q('.enchant-chance.risky'),'D-оружие +4: зелёная плашка безопасной заточки без красного предупреждения');
 assert(q('.enchant-scroll-row').textContent.includes('Свиток заточки оружия (D)')&&q('.enchant-have').textContent.includes('в наличии: 3')&&q('.enchant-have').classList.contains('ok'),'строка свитка показывает нужный свиток и остаток «в наличии: 3»');
 let actionBtn=q('.enchant-action-btn');
 assert(actionBtn.textContent==='Заточить (+4 -> +5)'&&!actionBtn.disabled,'крупная кнопка «Заточить (+4 -> +5)» активна при наличии свитка');
 setRandom(0);
 actionBtn.click();
 assert($('modal-backdrop').style.display==='flex'&&q('.enchant-modal-card'),'после успеха окно заточки остаётся открытым');
 assert(q('.enchant-feedback.success').textContent.includes('Успех! Заточка +5')&&ev('window.__dW.enchant')===5&&ev('getEnchantScrollCount(window.__dW)')===2,'успех: зелёный отклик, предмет +5, списан 1 свиток');
 assert(q('.enchant-item-title').textContent.includes('+5')&&q('.enchant-level-row').textContent.includes('Заточка: +5 -> +6')&&q('.enchant-new-bonus').textContent.includes('Новый бонус +6:')&&q('.enchant-stat-line').textContent==='Ф. атака: 49 -> 53 (+4)','после успеха окно сразу показывает +5 -> +6, новый бонус +6 и предпросмотр 49 -> 53');
 assert(q('.enchant-have').textContent.includes('в наличии: 2')&&q('.enchant-action-btn').textContent==='Заточить (+5 -> +6)'&&!q('.enchant-action-btn').disabled,'остаток свитков и кнопка обновились на «Заточить (+5 -> +6)»');
 setRandom(0.99);
 q('.enchant-action-btn').click();
 assert($('modal-backdrop').style.display==='flex'&&q('.enchant-feedback.failure').textContent.includes('Неудача')&&ev('window.__dW.enchant')===5&&ev('getEnchantScrollCount(window.__dW)')===1&&q('.enchant-level-row').textContent.includes('Заточка: +5 -> +6')&&!q('.enchant-action-btn').disabled,'безопасная неудача: окно открыто, отклик, предмет +5 и 1 свиток, кнопка активна');
 setRandom(0);
 q('.enchant-action-btn').click();
 assert(ev('window.__dW.enchant')===6&&ev('getEnchantScrollCount(window.__dW)')===0&&q('.enchant-have').textContent.includes('в наличии: 0')&&q('.enchant-have').classList.contains('lack')&&q('.enchant-action-btn').disabled,'после серийной заточки до +6 свитки кончились: кнопка +6 -> +7 заблокирована');
 q('.enchant-modal-close').click();
 assert($('modal-backdrop').style.display==='none'&&$('modal-backdrop').className==='modal-backdrop'&&q('.modal-window').className==='modal-window','крестик ✕ закрывает окно заточки и сбрасывает классы');

 // 8.2 Способ Б: из свитка в инвентаре, переключатель подходящих предметов, закрытие фоном/Escape
 ev("addStackToInventory('scroll_d_weapon',2)");
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 let scrollCell=q('.inv-cell[data-inv-key="s:scroll_d_weapon"]');
 assert(!!scrollCell,'ячейка стопки свитка D-оружия в инвентаре');
 scrollCell.click();
 assert($('modal-backdrop').classList.contains('item-card-backdrop')&&q('.item-card-btn[data-card-action="use_stack"]').textContent==='Использовать','карточка свитка предлагает [Использовать]');
 q('.item-card-btn[data-card-action="use_stack"]').click();
 assert($('modal-backdrop').style.display==='flex'&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&q('.enchant-switcher'),'[Использовать] у свитка открывает окно заточки с переключателем предметов');
 assert(qa('.enchant-switch-item').length===2,'в переключателе все подходящие D-предметы с enchant < 10: надетый и в инвентаре, без +10');
 assert(q('.enchant-switcher-title').textContent==='Подходящие предметы'&&q('.enchant-switch-item.selected').getAttribute('data-enchant-key')===dWUid&&q('.enchant-item-location').textContent==='Надето'&&q('.enchant-level-row').textContent.includes('Заточка: +6 -> +7')&&q('.enchant-scroll-row').textContent.includes('в наличии: 2'),'окно со свитка выбрало первый подходящий предмет (+6 надетый) и показывает остаток свитка');
 let invSwitch=q('.enchant-switch-item[data-enchant-key="'+dInvUid+'"]');
 assert(!!invSwitch,'в переключателе есть D-оружие из инвентаря');
 invSwitch.click();
 assert(q('.enchant-switch-item[data-enchant-key="'+dInvUid+'"]').classList.contains('selected')&&$('modal-body').textContent.includes('В инвентаре')&&q('.enchant-item-title').textContent.includes('+4')&&q('.enchant-level-row').textContent.includes('Заточка: +4 -> +5'),'клик по предмету в переключателе меняет выбранный предмет и метку на «В инвентаре»');
 setRandom(0);
 q('.enchant-action-btn').click();
 assert($('modal-backdrop').style.display==='flex'&&ev('window.__dInv.enchant')===5&&q('.enchant-feedback.success')&&q('.enchant-switch-item[data-enchant-key="'+dInvUid+'"] .enchant-switch-lvl').textContent==='+5','серийная заточка из окна свитка обновляет предмет в переключателе и остаётся открытой');
 assert(q('.enchant-switch-item[data-enchant-key="'+dInvUid+'"]').classList.contains('selected')&&q('.enchant-item-title').textContent.includes('+5')&&q('.enchant-level-row').textContent.includes('Заточка: +5 -> +6')&&q('.enchant-have').textContent.includes('в наличии: 1'),'выбранный предмет из инвентаря остаётся выбранным после успеха, остаток свитка 1');
 $('modal-backdrop').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 assert($('modal-backdrop').style.display==='none','клик по фону закрывает окно заточки');
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="s:scroll_d_weapon"]').click();
 q('.item-card-btn[data-card-action="use_stack"]').click();
 assert($('modal-backdrop').style.display==='flex','окно заточки открывается повторно');
 w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 assert($('modal-backdrop').style.display==='none','Escape закрывает окно заточки');

 // 8.3 Свиток без подходящих предметов
 ev("addStackToInventory('scroll_c_weapon',1)");
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="s:scroll_c_weapon"]').click();
 q('.item-card-btn[data-card-action="use_stack"]').click();
 assert($('modal-backdrop').style.display==='flex'&&qa('.enchant-switch-item').length===0&&$('modal-body').textContent.includes('Нет подходящей экипировки для этого свитка.')&&q('.enchant-action-btn').disabled&&q('.enchant-scroll-row').textContent.includes('в наличии: 1'),'свиток без подходящих предметов показывает понятное сообщение, остаток и блокирует кнопку');
 q('.enchant-modal-close').click();

 // 8.4 Карточка из инвентаря: [Заточить], максимум +10, предупреждения B/A, полный доспех, NG без порога
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+dInvUid+'"]').click();
 let cardBtns=qa('.item-card-btn');
 assert(cardBtns.length===3&&cardBtns[0].textContent==='Надеть'&&cardBtns[1].textContent==='Заточить'&&cardBtns[2].textContent==='Продать'&&!cardBtns[1].disabled,'карточка D-оружия в инвентаре: [Надеть], [Заточить], [Продать]');
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert($('modal-backdrop').classList.contains('enchant-modal-backdrop')&&!q('.enchant-switcher')&&q('.enchant-item-location').textContent==='В инвентаре'&&q('.enchant-scroll-row').textContent.includes('Свиток заточки оружия (D)'),'[Заточить] из инвентаря открывает окно для конкретного предмета и сам подбирает свиток');
 q('.enchant-modal-close').click();
 // Совместимость: старый обработчик карточки/вкладки вызывает switchCharTab('enchant')/renderEnchantTab()
 ev("enchantSelected='"+dInvUid+"'");
 assert(ev("switchCharTab('enchant');charTab")==='inventory'&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&q('.enchant-item-title').textContent.includes('+5')&&q('.enchant-item-location').textContent==='В инвентаре','устаревший вызов switchCharTab("enchant") открывает окно заточки выбранного предмета, а не пустую вкладку');
 q('.enchant-modal-close').click();
 assert(ev("renderEnchantTab()===true")&&$('modal-backdrop').classList.contains('enchant-modal-backdrop')&&q('.enchant-modal-card'),'устаревший вызов renderEnchantTab() тоже открывает окно заточки');
 q('.enchant-modal-close').click();
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+dInvUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert($('modal-backdrop').style.display==='flex'&&q('.enchant-modal-card'),'окно заточки снова открывается из карточки после закрытия');
 q('.enchant-modal-close').click();
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+dMaxUid+'"]').click();
 const maxEnchBtn=q('.item-card-btn[data-card-action="enchant"]');
 assert(maxEnchBtn&&maxEnchBtn.disabled&&q('.item-card-reason').textContent.includes('Достигнут максимум +10'),'у предмета +10 кнопка [Заточить] заблокирована с причиной');
 q('.item-card-close').click();
 ev("openEnchantModalForItem(window.__dMax)");
 assert($('modal-backdrop').style.display==='flex'&&q('.enchant-action-btn').disabled&&q('.enchant-action-btn').textContent.includes('+10')&&$('modal-body').textContent.includes('Достигнут максимум +10'),'в окне заточки предмет +10: сообщение о максимуме и заблокированная кнопка');
 q('.enchant-modal-close').click();
 // B-полный доспех +3→+4: 100% и зелёная гарантия
 w.document.querySelector('.equip-slot[data-doll-slot="armor"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(q('.enchant-chance').textContent==='100%'&&q('.enchant-safe')&&!q('.enchant-danger')&&$('modal-body').textContent.includes('Гарантированная попытка')&&!q('.enchant-action-btn').disabled,'B-полный доспех +3→+4: 100%, зелёная гарантия и активная кнопка');
 assert(q('.enchant-stat-line').textContent==='Ф. защита: 124 -> 127 (+3)'&&q('.enchant-new-bonus').textContent.includes('Новый бонус +4: HP: +60'),'B-полный доспех: точный предпросмотр Ф. защиты 124 -> 127 (+3) и новый бонус +4');
 q('.enchant-modal-close').click();
 // B-шлем +3→+4: риск 65%, разрушение и Кристалл B ×5
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+bHelmUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(q('.enchant-chance').textContent==='65%'&&q('.enchant-chance').classList.contains('risky')&&q('.enchant-danger')&&!q('.enchant-safe'),'B-шлем +3→+4: шанс 65%, красная рискованная плашка');
 assert(q('.enchant-danger').textContent.includes('предмет разрушится')&&q('.enchant-danger').textContent.includes('Кристалл: грейд B')&&q('.enchant-danger').textContent.includes('×5'),'красная плашка указывает разрушение и Кристалл B ×5');
 assert(q('.enchant-stat-line').textContent==='Ф. защита: 49 -> 52 (+3)'&&q('.enchant-new-bonus').textContent.includes('Новый бонус +4: HP: +60'),'B-шлем: точный предпросмотр Ф. защиты 49 -> 52 (+3) и бонус +4');
 q('.enchant-modal-close').click();
 // A-кольцо без свитка: 55%, нехватка и Кристалл A ×6
 q('.inv-cell[data-inv-key="u:'+aRingUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(q('.enchant-chance').textContent==='55%'&&q('.enchant-have').classList.contains('lack')&&q('.enchant-have').textContent.includes('в наличии: 0')&&q('.enchant-action-btn').disabled,'A-кольцо без свитка: 55%, нехватка свитка и заблокированная кнопка');
 assert(q('.enchant-danger').textContent.includes('Кристалл: грейд A')&&q('.enchant-danger').textContent.includes('×6')&&q('.enchant-stat-line').textContent==='М. защита: 53 -> 56 (+3)'&&q('.enchant-new-bonus').textContent.includes('Новый бонус +5:'),'A-кольцо: риск с Кристаллом A ×6, предпросмотр М. защиты 53 -> 56 (+3) и новый бонус +5');
 q('.enchant-modal-close').click();
 // NG-оружие +3→+4: безопасно и без строки нового бонуса
 q('.inv-cell[data-inv-key="u:'+ngWUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(!q('.enchant-new-bonus')&&!q('.enchant-danger')&&q('.enchant-safe')&&q('.enchant-chance').textContent==='70%','NG-оружие +3→+4: безопасно 70% и без строки нового бонуса (у NG нет порогов)');
 q('.enchant-modal-close').click();
 // B-оружие +4→+5: риск 70%, Кристалл B ×6
 q('.inv-cell[data-inv-key="u:'+bWUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(q('.enchant-chance').textContent==='70%'&&q('.enchant-chance').classList.contains('risky')&&q('.enchant-danger').textContent.includes('Кристалл: грейд B')&&q('.enchant-danger').textContent.includes('×6'),'B-оружие +4→+5: 70%, риск и Кристалл B ×6');
 q('.enchant-modal-close').click();
 // Разрушение при рискованной заточке: окно остаётся открытым, красный отклик, предмет исчезает, кристалл B ×6
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+bDestroyUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 setRandom(0.99);
 q('.enchant-action-btn').click();
 assert($('modal-backdrop').style.display==='flex'&&q('.enchant-modal-card')&&q('.enchant-feedback.destroyed')&&q('.enchant-feedback.destroyed').textContent.includes('Неудача! Предмет разрушен')&&q('.enchant-feedback.destroyed').textContent.includes('Кристалл: грейд B')&&q('.enchant-feedback.destroyed').textContent.includes('×6'),'разрушение в окне: окно открыто, красный отклик с Кристаллом B ×6');
 assert($('modal-body').textContent.includes('Предмет разрушен.')&&q('.enchant-action-btn').disabled&&!ev("state.inventory.some(i=>i.uid==='"+bDestroyUid+"')")&&ev("(function(){const c=state.inventory.find(i=>i.id==='crystal_b');return c?c.count:0})()")===6,'после разрушения предмет удалён из инвентаря, начислен кристалл B ×6, кнопка заблокирована');
 q('.enchant-modal-close').click();

 // 8.5 Подсветка, тултипы и строки заточки (RU/EN)
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 const invCell=q('.inv-cell[data-inv-key="u:'+dInvUid+'"]');
 assert(!!invCell&&invCell.classList.contains('enchanted-blue'),'предмет D +5 в инвентаре подсвечен синим');
 const goldCell=q('.inv-cell[data-inv-key="u:'+bWUid+'"]');
 assert(!!goldCell&&goldCell.classList.contains('enchanted-gold'),'предмет B +4 в инвентаре подсвечен золотым');
 if(invCell)invCell.click();
 assert(q('.item-card')&&w.document.querySelectorAll('.item-card-ench-row.future').length===5&&q('.item-card-ench-row.future').textContent.includes('+6')&&$('modal-body').textContent.includes('+5'),'карточка предмета в инвентаре: активный порог +5 и 5 серых будущих порогов +6…+10');
 w.closeModal();
 const dollSlot=w.document.querySelector('.equip-slot[data-doll-slot="weapon1"]');
 assert(!!dollSlot&&dollSlot.classList.contains('enchanted-blue')&&dollSlot.textContent.includes('+6'),'надетое D-оружие +6 подсвечено синим и показывает +6');
 const descLines=ev("describeEnchantLines({id:'x',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:4},'ru')");
 assert(descLines.some(x=>!x.future&&x.text.includes('Заточка: +4 / +10'))&&descLines.some(x=>!x.future&&x.text.includes('Бонус заточки: Ф. атака: +10'))&&descLines.filter(x=>x.future).length===6&&descLines.some(x=>x.future&&x.text.includes('Будущий +10')),'describeEnchantLines RU: активные строки и будущие +5…+10');
 const enDesc=ev("describeEnchantLines({id:'x',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:4},'en')");
 assert(enDesc.every(x=>!cyr.test(x.text))&&enDesc.some(x=>!x.future&&x.text.includes('Enchant: +4 / +10'))&&enDesc.some(x=>!x.future&&x.text.includes('Threshold +4'))&&enDesc.some(x=>x.future&&x.text.includes('Future +5'))&&enDesc.filter(x=>x.future).length===6,'describeEnchantLines EN без кириллицы, с Threshold/Future строками');
 const htmlDesc=ev("itemDescHtml({id:'x',name:'Тест',nameEn:'Test',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:4},'en')");
 assert(htmlDesc.includes('class="enchant-future"')&&!cyr.test(htmlDesc)&&htmlDesc.includes('Threshold +4')&&htmlDesc.includes('Future +5'),'itemDescHtml EN: активные строки без класса, будущие — .enchant-future, без кириллицы');
 const zeroDesc=ev("describeEnchantLines({id:'x',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:0},'ru')");
 assert(zeroDesc.every(x=>!x.text.includes('+0'))&&zeroDesc.some(x=>x.future&&x.text.includes('Будущий +4')),'describeEnchantLines для enchant 0 не показывает +0, но оставляет предпросмотр будущих порогов');
 const zeroDescEn=ev("describeEnchantLines({id:'x',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:0},'en')");
 assert(zeroDescEn.every(x=>!cyr.test(x.text)&&!x.text.includes('+0')),'describeEnchantLines EN для enchant 0 без кириллицы и +0');
 const zeroHtml=ev("itemDescHtml({id:'x',name:'Тест',nameEn:'Test',slot:'weapon1',weaponType:'dagger',grade:'D',pAtk:35,enchant:0},'ru')");
 assert(!zeroHtml.includes('+0'),'itemDescHtml незаточенного предмета не содержит +0');

 // 8.6 EN-локализация модального окна заточки
 ev("setLang('en')");
 w.openCharacter();w.switchCharTab('inventory');
 w.document.querySelector('.equip-slot[data-doll-slot="weapon1"]').click();
 assert(q('.item-card-btn[data-card-action="enchant"]').textContent==='Enchant','EN-карточка предмета: кнопка Enchant');
 q('.item-card-btn[data-card-action="enchant"]').click();
 let enBody=$('modal-body');
 assert($('modal-backdrop').style.display==='flex'&&!cyr.test(enBody.textContent),'EN: окно заточки без кириллицы');
 const enAttrs=qa('#modal-body [title],#modal-body [aria-label]').map(el=>el.getAttribute('title')+'|'+el.getAttribute('aria-label')).join('|');
 assert(!cyr.test(enAttrs),'EN: title/aria-label окна заточки без кириллицы');
 assert(enBody.textContent.includes('Equipped')&&enBody.textContent.includes('Enchant: +6 -> +7')&&enBody.textContent.includes('Success chance: 60%')&&enBody.textContent.includes('Safe enchant')&&enBody.textContent.includes('in stock: 1')&&enBody.textContent.includes('New bonus +7:')&&enBody.textContent.includes('Enchant (+6 -> +7)'),'EN-подписи окна: Equipped, Enchant +6 -> +7, 60%, Safe enchant, in stock: 1, New bonus +7');
 q('.enchant-modal-close').click();
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="u:'+bHelmUid+'"]').click();
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(!cyr.test($('modal-body').textContent)&&$('modal-body').textContent.includes('Risky enchant')&&$('modal-body').textContent.includes('Crystal: B-Grade')&&$('modal-body').textContent.includes('×5')&&$('modal-body').textContent.includes('Success chance: 65%'),'EN: рискованное предупреждение и Кристалл B ×5 без кириллицы');
 q('.enchant-modal-close').click();
 ev("addStackToInventory('scroll_d_weapon',1)");
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="s:scroll_d_weapon"]').click();
 assert(q('.item-card-btn[data-card-action="use_stack"]').textContent==='Use','EN-карточка свитка: кнопка Use');
 q('.item-card-btn[data-card-action="use_stack"]').click();
 assert(!cyr.test($('modal-body').textContent)&&$('modal-body').textContent.includes('Suitable items')&&$('modal-body').textContent.includes('Equipped')&&$('modal-body').textContent.includes('in stock: 2'),'EN: окно свитка с переключателем «Suitable items» без кириллицы');
 q('.enchant-switch-item[data-enchant-key="'+dInvUid+'"]').click();
 assert(!cyr.test($('modal-body').textContent)&&$('modal-body').textContent.includes('In inventory')&&$('modal-body').textContent.includes('Enchant: +5 -> +6'),'EN: выбранный предмет из инвентаря показывает «In inventory» без кириллицы');
 q('.enchant-modal-close').click();
 w.setLang('ru');

 // 8.7 Незаточенный предмет: нигде нет +0, кроме перехода +0 -> +1
 ev("(function(){const it=normalizeItem(JSON.parse(JSON.stringify(NG_ITEMS.find(i=>i.grade==='D'&&i.tier==='low'&&i.slot==='weapon1'))));it.uid='d_zero';it.enchant=0;state.inventory.push(it);addStackToInventory('scroll_d_weapon',2);return it})();renderAll();");
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 const zeroCell=q('.inv-cell[data-inv-key="u:d_zero"]');
 assert(!!zeroCell&&!zeroCell.querySelector('.cell-ench')&&!zeroCell.textContent.includes('+0'),'незаточенный предмет в инвентаре без плашки +0');
 zeroCell.click();
 assert(q('.item-card-name').textContent==='Кованый Кинжал'&&!q('.item-card-name .item-card-ench')&&!q('.item-card-name').textContent.includes('+0')&&!q('.item-card-enchant .ic-ench-cur')&&!q('.item-card-body').textContent.includes('+0'),'карточка незаточенного предмета без +0 в шапке и секции модификации');
 q('.item-card-btn[data-card-action="enchant"]').click();
 assert(q('.enchant-item-title').textContent==='Кованый Кинжал'&&!q('.enchant-item-title .item-card-ench')&&!q('.enchant-item-title').textContent.includes('+0'),'окно заточки без +0 в шапке незаточенного предмета');
 assert(q('.enchant-level-row').textContent.includes('Заточка: +0 -> +1')&&q('.enchant-action-btn').textContent==='Заточить (+0 -> +1)','в окне заточки переход +0 -> +1 и кнопка сохранены');
 q('.enchant-modal-close').click();
 w.openCharacter();w.switchCharTab('inventory');w.switchInvSubTab('gear');
 q('.inv-cell[data-inv-key="s:scroll_d_weapon"]').click();
 q('.item-card-btn[data-card-action="use_stack"]').click();
 const zeroSwitch=q('.enchant-switch-item[data-enchant-key="d_zero"]');
 assert(!!zeroSwitch&&!zeroSwitch.querySelector('.enchant-switch-lvl')&&!zeroSwitch.textContent.includes('+0'),'переключатель подходящих предметов не показывает +0 у незаточенного предмета');
 q('.enchant-modal-close').click();

 assert(errs.length===0,'нет JS-ошибок ('+errs.join(' | ')+')');
 process.exit(process.exitCode||0);
})().catch(e=>{console.error(e);process.exit(1)});
