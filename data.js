/* ============ СТАТЫ (новая система: 7 характеристик, пороги 30/40/50) ============ */
const MAX_LEVEL=50;
/* Опыт для перехода L → L+1 (индекс L-1).
   Ожидаемый темп фарма растёт: XP_PACE_PER_HOUR на 1 ур., ×2 каждые 5 уровней.
   Ранний старт ускорен: 1→2 = 100 XP (4 крысы по 25), 1→10 = 6 210 XP;
   далее 1→30 ≈ 24 ч, 30→40 ≈ 7 дней, 40→50 ≈ ещё 14 дней (итого 1→50 ≈ 22 дня). */
const XP_PACE_PER_HOUR=30000;
const XP_PACE_GROWTH_LEVELS=5;
const XP_PACE_GROWTH_MULT=2;
const XP_TABLE=[
100,180,280,400,550,750,1000,1300,1650,
122700,141000,162000,186100,213700,245500,282000,323900,372100,427400,491000,
564000,647900,744200,854900,982000,1128000,1295700,1488400,1709700,
28080000,32256000,37052000,42562000,48891000,56161000,64512000,74105000,85124000,97782000,
224640000,258050000,296420000,340500000,391130000,449290000,516100000,592840000,680990000,782260000
];
const STAT_KEYS=['str','agi','end','int','wis','spr','luk'];
const CREATION_MIN_STAT=3;
const BASE_PARAMS={
 pAtk:5,mAtk:5,pDef:10,mDef:10,atkSpd:30,castSpd:30,
 maxHp:20,hpRegen:0.5, /* 0.5 HP/сек = 1 HP каждые 2 секунды */
 critRate:50,critPower:150 /* 50 рейтинга = 5.0%, 150 = множитель ×1.5 */
};
/* Плоская прибавка за 1 очко характеристики (складывается с базой до процентных множителей) */
const STAT_FLAT={pAtk:1,mAtk:1,pDef:1,mDef:1,hp:1,atkSpd:1,castSpd:1,buffDurationSec:0.1};
const STAT_DEFS={
 str:{name:'Сила',short:'STR',icon:'💪',perPoint:'+1 Ф. атаки и +1% Ф. атаки',breakpoints:[
  {value:30,text:'+10% Ф. атаки'},
  {value:40,text:'+10% мощности физ. умений'},
  {value:50,text:'+10% прямого физ. пробивания'}
 ]},
 agi:{name:'Ловкость',short:'AGI',icon:'💨',perPoint:'+1 скорости атаки и +1% скорости атаки',breakpoints:[
  {value:30,text:'+10% скорости атаки'},
  {value:40,text:'−10% КД физ. умений'},
  {value:50,text:'+10% шанс дабл-атаки на физ. умения'}
 ]},
 end:{name:'Выносливость',short:'END',icon:'❤️',perPoint:'+1 HP и Ф. защиты, +1% макс. HP и Ф. защиты',breakpoints:[
  {value:30,text:'+10% Ф. защиты'},
  {value:40,text:'+10% эффективности лечения'},
  {value:50,text:'+10% макс. HP'}
 ]},
 int:{name:'Интеллект',short:'INT',icon:'🔮',perPoint:'+1 М. атаки и +1% М. атаки',breakpoints:[
  {value:30,text:'+10% М. атаки'},
  {value:40,text:'+10% мощности маг. умений'},
  {value:50,text:'+10% прямого маг. пробивания'}
 ]},
 wis:{name:'Мудрость',short:'WIS',icon:'✨',perPoint:'+1 скорости каста и +1% скорости каста',breakpoints:[
  {value:30,text:'+10% скорости каста'},
  {value:40,text:'−10% КД маг. умений'},
  {value:50,text:'+10% шанс двойного срабатывания маг. умений'}
 ]},
 spr:{name:'Дух',short:'SPR',icon:'🕊',perPoint:'+1 М. защиты, +0.1 с длит. баффов, +1% М. защиты и длит. баффов',breakpoints:[
  {value:30,text:'+10% М. защиты'},
  {value:40,text:'+10% эффекта получаемых баффов'},
  {value:50,text:'+10% сопротивления дебаффам'}
 ]},
 luk:{name:'Удача',short:'LUK',icon:'🍀',perPoint:'+5 рейтинга крита (+0.5%) и +1% к шансу дропа',breakpoints:[
  {value:30,text:'+50 рейтинга крита (+5.0%)'},
  {value:40,text:'+10% к шансу дропа'},
  {value:50,text:'+10% к шансу заточки'}
 ]}
};
const SAVE_KEY='old_city_rpg_v5';
const SAVE_VERSION=10;
const SLOT_NAMES={
helmet:'Шлем',mask:'Маска',crown:'Венец',
armor:'Нагрудник',pants:'Нижние доспехи',gloves:'Перчатки',
boots:'Ботинки',belt:'Пояс',cloak:'Плащ',shoulders:'Наплечники',
weapon1:'Оружие I',weapon2:'Щит / левая рука',earring:'Серьга',ring:'Кольцо',
amulet:'Амулет',earring1:'Серьга I',earring2:'Серьга II',
ring1:'Кольцо I',ring2:'Кольцо II',
bracelet:'Браслет',consumable:'Расходник',talisman:'Талисман'
};
const ALL_SLOTS=[
'helmet','mask','crown','armor','pants','gloves','boots','belt','cloak','shoulders',
'weapon1','weapon2','amulet','earring1','earring2','ring1','ring2','bracelet'
];
/* Постепенное открытие слотов: с 1 ур. открыты 12 слотов, остальные — по уровню (наплечники ещё и после профессии) */
const SLOT_UNLOCK_LEVELS={shoulders:10,bracelet:15,belt:20,mask:25,cloak:30,crown:40};
function getSlotUnlockLevel(slot){return SLOT_UNLOCK_LEVELS[slot]||1}
function isSlotUnlocked(slot,level,profession){
const lv=typeof level==='number'?level:(typeof state!=='undefined'&&state?state.level:1);
const prof=profession!==undefined?profession:(typeof state!=='undefined'&&state?state.profession:null);
if(lv<getSlotUnlockLevel(slot))return false;
if(slot==='shoulders'&&!prof)return false;
return true;
}
const CITY_LOCATIONS=[
{id:'hunt',short:'Охотничьи угодья',name:'🏹 Охотничьи угодья',icon:'🏹',x:50,y:12,target:'hunt'},
{id:'tavern',short:'Таверна',name:'🍺 Таверна',icon:'🍺',x:22,y:30,target:'tavern'},
{id:'trade',short:'Торговый квартал',name:'🏪 Торговый квартал',icon:'🏪',x:78,y:30,target:'trade'},
{id:'craft',short:'Ремесленный квартал',name:'🛠 Ремесленный квартал',icon:'🛠',x:20,y:64,target:'craft'},
{id:'arena',short:'Арена',name:'⚔ Арена',icon:'⚔',x:80,y:60,target:'arena'},
{id:'mine',short:'Шахта',name:'⛏ Шахта',icon:'⛏',x:34,y:86,target:'mine'}
];
/* Расы и пол: пока играбельны только люди, остальные расы — тизеры на будущее */
const RACES={
 human:{id:'human',name:'Люди',icon:'🧑',playable:true,desc:'Универсальная раса: доступны Воин и Мистик.'},
 orc:{id:'orc',name:'Орки',icon:'👹',playable:false,desc:'Скоро: свирепые воины ближнего боя.'},
 elf:{id:'elf',name:'Эльфы',icon:'🧝',playable:false,desc:'Скоро: ловкие стрелки и маги.'},
 dark_elf:{id:'dark_elf',name:'Тёмные эльфы',icon:'🧛',playable:false,desc:'Скоро: мастера тьмы и клинка.'},
 dwarf:{id:'dwarf',name:'Гномы',icon:'🧔',playable:false,desc:'Скоро: стойкие воины и ремесленники.'}
};
const PLAYER_AVATAR='🧍';
const GENDERS={
 male:{id:'male',name:'Мужчина',icon:'♂',avatar:'👨'},
 female:{id:'female',name:'Женщина',icon:'♀',avatar:'👩'}
};
/* D3-стиль: большой пул пассивок, но в бою работают только выбранные слоты */
const PASSIVE_SLOT_COUNT=3;
/* Базовые классы до 1-й профессии: только базовая атака, один атакующий скилл и 2 пассивки (оружие/броня).
   Остальные умения открываются ветками профессий на 10 уровне. */
const CLASSES={
 warrior:{
 id:'warrior',name:'Воин',icon:'⚔',
 desc:'Мастер оружия: сокрушение брони и мощные удары.',
 basicAttackId:'w_slash',
 gauge:{id:'rage',name:'Ярость',icon:'🔥',max:100,gainBasic:12,gainSkill:8,gainHit:4},
 ult:{id:'w_execute',name:'Казнь',icon:'💥',desc:'Мощный удар; по цели ниже 30% HP наносит +50% урона.',school:'phys',baseMult:2.8,perLvl:0.05,executeUnderPct:0.3,executeMult:1.5},
 defense:{id:'w_wall',name:'Щитовая стена',icon:'🛡',desc:'Снижает получаемый урон на 70% на 4 с.',cdMs:12000,durationMs:4000,reduction:0.7},
 active:[
 {id:'w_slash',name:'Разрубающий удар',icon:'⚔',type:'attack',baseMult:1.0,perLvl:0.06,cd:0,timeMult:1.0,isBasic:true,desc:'Базовая физическая атака.'},
 {id:'w_crush',name:'Сокрушение',icon:'💥',type:'heavy',baseMult:1.65,perLvl:0.10,critBonusPerLvl:1.5,cd:7,timeMult:1.9,desc:'Тяжёлый удар с повышенным шансом крита.'}
 ],
 passive:[
 {id:'wp_weapon',name:'Базовое владение оружием',icon:'🗡',desc:'Ф. атака и мощность физ. умений растут с уровнем.',pAtkFlatPerLvl:2,physSkillPowerPerLvl:0.02},
 {id:'wp_armor',name:'Базовое владение бронёй',icon:'🛡',desc:'Ф. защита и HP растут с уровнем.',pDefFlatPerLvl:2,hpPerLvl:2},
 {id:'wp_dual',name:'Двойное владение оружием',icon:'⚔️',desc:'Позволяет держать одноручное оружие в обеих руках: урон, крит и скорость атаки — среднее двух оружий.',dualWield:true}
 ]
 },
 mystic:{
 id:'mystic',name:'Мистик',icon:'🔮',
 desc:'Повелитель тайных сил: магические удары и сила потока.',
 basicAttackId:'m_bolt',
 gauge:{id:'focus',name:'Поток',icon:'🔮',max:100,gainBasic:12,gainSkill:8,gainHit:4},
 ult:{id:'m_collapse',name:'Коллапс',icon:'🌌',desc:'Мощный магический удар, отравляющий цель на 6 с.',school:'magic',baseMult:2.6,perLvl:0.06,dot:{kind:'poison',basePct:0.22,perLvl:0,intervalMs:1000,durationMs:6000}},
 defense:{id:'m_barrier',name:'Барьер духа',icon:'🔮',desc:'Снижает получаемый урон на 50% на 5 с и лечит 12% HP.',cdMs:12000,durationMs:5000,reduction:0.5,healPct:0.12},
 active:[
 {id:'m_bolt',name:'Магический снаряд',icon:'✨',type:'attack',school:'magic',baseMult:1.0,perLvl:0.06,cd:0,timeMult:1.0,isBasic:true,desc:'Базовая магическая атака.'},
 {id:'m_rift',name:'Разлом',icon:'💫',type:'heavy',school:'magic',baseMult:1.55,perLvl:0.09,critBonusPerLvl:1.5,cd:6,timeMult:1.7,desc:'Мощный магический удар.'}
 ],
 passive:[
 {id:'mp_weapon',name:'Базовое владение оружием',icon:'🪄',desc:'М. атака и мощность маг. умений растут с уровнем.',mAtkFlatPerLvl:2,magSkillPowerPerLvl:0.02},
 {id:'mp_armor',name:'Базовое владение бронёй',icon:'🛡',desc:'М. и Ф. защита и HP растут с уровнем.',mDefFlatPerLvl:2,pDefFlatPerLvl:1,hpPerLvl:2}
 ]
 }
};
/* Ветки 1-й профессии на 10 ур. (как в L2): 3 ветки на базовый класс, дают роль, бонусы, умение и пассивку */
const PROFESSIONS={
 knight:{id:'knight',baseClass:'warrior',name:'Рыцарь',icon:'🛡',role:'Защитник',desc:'Тяжёлая броня и щит: снижает урон и ослабляет врагов.',bonuses:{pDefFlat:4,hp:8,pAtkFlat:2},
  active:[{id:'pr_shieldbash',name:'Щитовой удар',icon:'🛡',type:'attack',baseMult:1.35,perLvl:0.07,cd:6,timeMult:1.2,debuff:{stat:'pDef',basePct:0.18,perLvl:0.015,durationMs:6000},desc:'Удар щитом, снижающий Ф. защиту цели на 6 с.'}],
  passive:[{id:'prp_fortress',name:'Твердыня',icon:'🏰',desc:'Ф. защита, HP и снижение урона растут с уровнем.',pDefFlatPerLvl:2,hpPerLvl:2,dmgTakenReductionPerLvl:0.01}]},
 rogue:{id:'rogue',baseClass:'warrior',name:'Разбойник',icon:'🗡',role:'Убийца',desc:'Быстрые удары, кровотечения и высокий шанс крита.',bonuses:{pAtkFlat:2,critRating:20,hp:2},
  active:[{id:'pr_rupture',name:'Кровавый порез',icon:'🩸',type:'attack',baseMult:1.25,perLvl:0.07,cd:5,timeMult:1.0,dot:{kind:'bleed',basePct:0.2,perLvl:0.02,intervalMs:1000,durationMs:6000},desc:'Порез, вызывающий кровотечение на 6 с.'}],
  passive:[{id:'prp_shadow',name:'Тень',icon:'🌑',desc:'Крит, вампиризм и шанс дропа растут с уровнем.',critRatingPerLvl:40,lifestealPerLvl:0.015,dropChancePerLvl:0.02}]},
 brawler:{id:'brawler',baseClass:'warrior',name:'Браулер',icon:'👊',role:'Боец',desc:'Свирепые тяжёлые удары и огромный запас сил.',bonuses:{pAtkFlat:4,hp:4},
  active:[{id:'pr_uppercut',name:'Сокрушающий апперкот',icon:'👊',type:'heavy',baseMult:1.6,perLvl:0.09,critBonusPerLvl:1.5,cd:7,timeMult:1.6,desc:'Тяжёлый удар с повышенным шансом крита.'}],
  passive:[{id:'prp_rage',name:'Боевая ярость',icon:'🔥',desc:'Ф. атака и HP растут с уровнем.',pAtkFlatPerLvl:2,hpPerLvl:2}]},
 cleric:{id:'cleric',baseClass:'mystic',name:'Клирик',icon:'✨',role:'Поддержка',desc:'Светлая магия: лечит раны и укрепляет дух.',bonuses:{mAtkFlat:2,mDefFlat:4,hp:6},
  active:[{id:'pr_smite',name:'Кара света',icon:'🌟',type:'attack',school:'magic',baseMult:1.3,perLvl:0.07,cd:5,timeMult:1.1,debuff:{stat:'mDef',basePct:0.15,perLvl:0.015,durationMs:6000},desc:'Светлый удар, снижающий М. защиту цели на 6 с.'}],
  passive:[{id:'prp_grace',name:'Благодать',icon:'🕊',desc:'Эффект лечения, М. атака и HP растут с уровнем.',healingEffPerLvl:0.04,mAtkFlatPerLvl:1.5,hpPerLvl:2}]},
 mage:{id:'mage',baseClass:'mystic',name:'Маг',icon:'🔥',role:'Магический урон',desc:'Разрушительная стихийная магия и пробивание защиты.',bonuses:{mAtkFlat:4,mDefFlat:2},
  active:[{id:'pr_fireball',name:'Огненный шар',icon:'🔥',type:'heavy',school:'magic',baseMult:1.6,perLvl:0.09,critBonusPerLvl:1.5,cd:7,timeMult:1.7,desc:'Мощный огненный удар.'}],
  passive:[{id:'prp_elemental',name:'Стихийное могущество',icon:'☄️',desc:'Мощность маг. умений и М. пробивание растут с уровнем.',magSkillPowerPerLvl:0.03,mPenPerLvl:1.5}]},
 warlock:{id:'warlock',baseClass:'mystic',name:'Колдун',icon:'☠️',role:'Проклятия и яд',desc:'Тёмные проклятия, яд и похищение жизни.',bonuses:{mAtkFlat:3,hp:4},
  active:[{id:'pr_curse',name:'Проклятие немощи',icon:'🕸',type:'attack',school:'magic',baseMult:1.05,perLvl:0.06,cd:6,timeMult:1.1,dot:{kind:'poison',basePct:0.16,perLvl:0.02,intervalMs:1000,durationMs:6000},debuff:{stat:'mDef',basePct:0.2,perLvl:0.015,durationMs:6000},desc:'Проклятие, отравляющее цель и снижающее её М. защиту на 6 с.'}],
  passive:[{id:'prp_venom',name:'Тёмная токсичность',icon:'☠️',desc:'Урон периодических эффектов, М. атака и вампиризм растут с уровнем.',dotPowerPerLvl:0.06,mAtkFlatPerLvl:1.5,lifestealPerLvl:0.01}]}
};
/* Архетипы сложности мобов (раздел GDD 7.2) */
const ARCHETYPES={
 normal:{hpMult:1,atkMult:1,xpMult:1,intervalMult:1},
 tank:{hpMult:1.7,atkMult:0.85,xpMult:1.45,intervalMult:1},
 glass:{hpMult:0.9,atkMult:1.5,xpMult:1.3,intervalMult:1},
 caster:{hpMult:0.85,atkMult:0.9,xpMult:1.25,intervalMult:1},
 fast:{hpMult:0.9,atkMult:0.9,xpMult:1.15,intervalMult:0.75},
 elite:{hpMult:2.0,atkMult:1.3,xpMult:2.5,intervalMult:1},
 boss:{hpMult:1,atkMult:1,xpMult:15,intervalMult:1}
};
function baseXp(level){return Math.round(25*Math.pow(2,((level||1)-1)/5))}
const ELITE_CHANCE=0.03;
const ELITE_STAT_MULT=1.5;
const ELITE_XP_MULT=1.5;
const ELITE_CREDIT_MULT=2;
const FARM_PENALTY_MIN_DIFF=3;
const FARM_ZERO_DIFF=6;
/* Снаряжение удалено: каталог, сеты и стартовые наборы пусты (наполняются вручную). */
/* Глобальные множители оружия по типу (item.weaponType): шанс крита и скорость атаки для кастетов */
const WEAPON_TYPES={
 sword:{name:'Меч',nameEn:'Sword',critMult:1.0,speedMult:1.0,twoHandedSpeedMult:0.85},
 mace:{name:'Дубина',nameEn:'Mace',critMult:0.6,speedMult:1.0,twoHandedSpeedMult:0.85},
 dagger:{name:'Кинжал',nameEn:'Dagger',critMult:1.4,speedMult:1.2},
 bow:{name:'Лук',nameEn:'Bow',critMult:1.4,speedMult:0.8},
 fist:{name:'Кастет',nameEn:'Knuckle',critMult:0.8,speedMult:1.2},
 spear:{name:'Копьё',nameEn:'Spear',critMult:1.2,speedMult:0.85},
 magic:{name:'Магическое оружие',nameEn:'Magic weapon',critMult:1.2,speedMult:1.0,twoHandedSpeedMult:0.85}
};
const WEAPON_TYPE_ALIASES={blunt:'mace',club:'mace',hammer:'mace',knuckle:'fist',knuckles:'fist',dual_sword:'sword',sword1h:'sword',sword2h:'sword',staff:'magic',wand:'magic',rod:'magic',spellbook:'magic',voodoo:'magic',fist_weapon:'fist'};
function getWeaponType(item){
 const raw=typeof item==='string'?item:(item&&item.weaponType);
 if(!raw)return null;
 const k=String(raw).trim().toLowerCase();
 return WEAPON_TYPE_ALIASES[k]||k;
}
function getWeaponTypeDef(item){
 const k=getWeaponType(item);
 if(!k)return null;
 const def=WEAPON_TYPES[k];
 return def?Object.assign({type:k},def):null;
}
function getWeaponCritMult(item){
 const def=getWeaponTypeDef(item);
 return def&&typeof def.critMult==='number'?def.critMult:1.0;
}
function getWeaponTypeSpeedMult(item){
 const def=getWeaponTypeDef(item);
 if(!def)return 1.0;
 if(item&&typeof item==='object'&&item.twoHanded===true&&typeof def.twoHandedSpeedMult==='number')return def.twoHandedSpeedMult;
 return typeof def.speedMult==='number'?def.speedMult:1.0;
}
/* Типы доспехов (item.armorType): тяжёлые/лёгкие/магические — задел для пассивок и механик брони */
const ARMOR_TYPES={
 heavy:{name:'Тяжёлый',nameEn:'Heavy',icon:'🛡'},
 light:{name:'Лёгкий',nameEn:'Light',icon:'🥾'},
 magic:{name:'Магический',nameEn:'Magic',icon:'🔮'}
};
const ARMOR_TYPE_ALIASES={
 heavy:'heavy',plate:'heavy',mail:'heavy',chainmail:'heavy',metal:'heavy',heavy_armor:'heavy','тяжёлый':'heavy','тяжелый':'heavy','лат':'heavy','латная':'heavy',
 light:'light',leather:'light',hide:'light',studded:'light',light_armor:'light','лёгкий':'light','легкий':'light','кожа':'light','кожаный':'light',
 magic:'magic',magical:'magic',cloth:'magic',robe:'magic',robes:'magic',silk:'magic',arcane:'magic',magic_armor:'magic','магический':'magic','ткань':'magic','мантия':'magic'
};
const ARMOR_SLOTS=['helmet','mask','crown','armor','pants','gloves','boots','belt','cloak','shoulders'];
function getArmorType(item){
 const raw=typeof item==='string'?item:(item&&item.armorType);
 if(!raw)return null;
 const k=String(raw).trim().toLowerCase();
 return ARMOR_TYPE_ALIASES[k]||k;
}
function getArmorTypeDef(item){
 const k=getArmorType(item);
 if(!k)return null;
 const def=ARMOR_TYPES[k];
 return def?Object.assign({type:k},def):null;
}
function isArmorItem(item){
 if(!item||typeof item!=='object')return false;
 if(ARMOR_SLOTS.indexOf(item.slot)>=0)return true;
 return !!(item.shield===true||item.slot==='shield'||item.weaponType==='shield');
}
/* Грейды предметов: NG без ограничений по уровню, D/C/B/A/S — с 10/25/40/50/60 ур. */
const ITEM_GRADES=['NG','D','C','B','A','S'];
const GRADE_LEVELS={NG:0,D:10,C:25,B:40,A:50,S:60};
const SETS={};
const NG_ITEMS=[];
const NG_CATALOG={};
NG_ITEMS.forEach(it=>{NG_CATALOG[it.id]=it});
const STARTER_ITEMS=[
{id:'st_short_sword',name:'Короткий меч',nameEn:'Short Sword',icon:'🗡',slot:'weapon1',weaponType:'sword',grade:'NG',pAtk:8},
{id:'st_shirt',name:'Рубаха',nameEn:'Shirt',icon:'👕',slot:'armor',armorType:'light',grade:'NG',pDef:36},
{id:'st_pants',name:'Штаны',nameEn:'Pants',icon:'👖',slot:'pants',armorType:'light',grade:'NG',pDef:22},
{id:'st_boots',name:'Ботинки',nameEn:'Boots',icon:'🥾',slot:'boots',armorType:'light',grade:'NG',pDef:8},
{id:'st_gloves',name:'Перчатки',nameEn:'Gloves',icon:'🧤',slot:'gloves',armorType:'light',grade:'NG',pDef:8},
{id:'st_hood',name:'Капюшон',nameEn:'Hood',icon:'🧢',slot:'helmet',armorType:'light',grade:'NG',pDef:12},
{id:'st_ring_1',name:'Кольцо',nameEn:'Ring',icon:'💍',slot:'ring',grade:'NG',mDef:7},
{id:'st_ring_2',name:'Кольцо',nameEn:'Ring',icon:'💍',slot:'ring',grade:'NG',mDef:7},
{id:'st_earring_1',name:'Серьга',nameEn:'Earring',icon:'💎',slot:'earring',grade:'NG',mDef:11},
{id:'st_earring_2',name:'Серьга',nameEn:'Earring',icon:'💎',slot:'earring',grade:'NG',mDef:11},
{id:'st_necklace',name:'Ожерелье',nameEn:'Necklace',icon:'📿',slot:'amulet',grade:'NG',mDef:15}
];
const STARTER_ITEMS_MYSTIC=[];
function getStarterItems(classId){return classId==='mystic'?STARTER_ITEMS_MYSTIC:STARTER_ITEMS}
const ARENA_BOTS=[
{id:'scarecrow',name:'Тренировочное Чучело',classLabel:'Чучело',level:1,avatar:'🌾',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:70,pAtk:3,pDef:10,critChance:2,critResist:0,
rewardCredits:10,xp:20},
{id:'novice_guard',name:'Новобранец Стражи',classLabel:'Стражник',level:1,avatar:'💂',attackIntervalMs:2000,weaponSound:'blunt_hit',hp:105,pAtk:8,pDef:18,critChance:5,critResist:0,
rewardCredits:25,xp:50},
{id:'shadow_cutthroat',name:'Ловкий Головорез',classLabel:'Головорез',level:2,avatar:'🥷',attackIntervalMs:1500,weaponSound:'dagger_swish',hp:120,pAtk:9,pDef:18,critChance:10,critResist:0,
rewardCredits:45,xp:100}
];
/* Охотничьи угодья: каждая зона — запись HUNT_ZONES; бой, квесты, дроп и элитки читают её по id.
   hp/pAtk — базовые до множителей архетипа (ARCHETYPES), XP = round(baseXp(ур.) × archetype.xpMult). */
const HUNT_ZONES={
forest:{
 id:'forest',icon:'🌲',nameRu:'Тёмный лес',nameEn:'Dark Forest',minLevel:1,maxLevel:10,
 descRu:'Логово лесных зверей: от серых крыс до вожака стаи.',
 descEn:'Lair of forest beasts: from gray rats to the pack leader.',
 eliteTrophies:[],
 enemies:[
 {id:'rat',name:'Серая Крыса',classLabel:'Зверь',level:2,archetype:'normal',avatar:'🐀',attackIntervalMs:2800,weaponSound:'beast_bite',hp:60,pAtk:4,pDef:10,critChance:5,critResist:0,
 xp:25,rewardCredits:2},
 {id:'boar',name:'Дикий Кабан',classLabel:'Зверь',level:4,archetype:'tank',avatar:'🐗',attackIntervalMs:2200,weaponSound:'beast_bite',hp:76,pAtk:8,pDef:16,critChance:5,critResist:0,
 xp:42,rewardCredits:5},
 {id:'wolf',name:'Серый Волк',classLabel:'Зверь',level:6,archetype:'fast',avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',hp:100,pAtk:9,pDef:14,critChance:8,critResist:0,
 xp:44,rewardCredits:10},
 {id:'bear',name:'Бурый Медведь',classLabel:'Зверь',level:8,archetype:'tank',avatar:'🐻',attackIntervalMs:3000,weaponSound:'beast_growl',hp:129,pAtk:18,pDef:20,critChance:8,critResist:0,
 xp:73,rewardCredits:20},
 {id:'alpha_wolf',name:'Альфа-волк',classLabel:'Вожак стаи',level:10,archetype:'boss',avatar:'🐺',attackIntervalMs:2500,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:560,pAtk:22,pDef:26,critChance:12,critResist:0,
 xp:1305,rewardCredits:250,
 mechanic:{id:'alpha_howl',name:'Яростный вой',icon:'🐺',firstDelayMs:3500,intervalMs:9000,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.4,bonusPct:0.10}}
 ]
},
gnoll_camp:{
 id:'gnoll_camp',icon:'🏕',nameRu:'Лагерь гнолов',nameEn:'Gnoll Camp',minLevel:11,maxLevel:15,
 descRu:'Военный лагерь гноллов: охотники, громилы, берсерки и шаманы.',
 descEn:'A gnoll war camp: hunters, brutes, berserkers and shamans.',
 eliteTrophies:[],
 enemies:[
 {id:'gnoll_hunter',name:'Гнолл-охотник',classLabel:'Гнолл',level:12,archetype:'normal',avatar:'🐺',attackIntervalMs:2200,weaponSound:'beast_bite',hp:260,pAtk:22,pDef:26,critChance:5,critResist:0,
 xp:115,rewardCredits:40},
 {id:'gnoll_brute',name:'Гнолл-громила',classLabel:'Гнолл',level:14,archetype:'tank',avatar:'👹',attackIntervalMs:2600,weaponSound:'beast_growl',hp:330,pAtk:28,pDef:36,critChance:6,critResist:0,
 xp:220,rewardCredits:65},
 {id:'gnoll_berserker',name:'Гнолл-берсерк',classLabel:'Гнолл',level:13,archetype:'glass',avatar:'🪓',attackIntervalMs:2000,weaponSound:'beast_bite',hp:210,pAtk:26,pDef:24,critChance:12,critResist:0,
 xp:172,rewardCredits:60},
 {id:'gnoll_shaman',name:'Гнолл-шаман',classLabel:'Гнолл',level:14,archetype:'caster',avatar:'🧙',attackIntervalMs:2400,weaponSound:'spell_cast',hp:240,pAtk:25,pDef:28,critChance:6,critResist:0,
 xp:190,rewardCredits:60},
 {id:'gnoll_chief',name:'Вождь Клык Крови',classLabel:'Вождь гноллов',level:15,archetype:'boss',avatar:'👹',attackIntervalMs:2600,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:4200,pAtk:50,pDef:55,critChance:10,critResist:0,
 xp:2610,rewardCredits:800,
 mechanic:{id:'gnoll_totems',name:'Тотемы крови',icon:'🗿',hitIcon:'💥',missIcon:'🩸',firstDelayMs:3500,intervalMs:10000,circlesMin:3,circlesMax:3,timerMsMin:3500,timerMsMax:4500,damageMult:1.6,bonusPct:0.07,missEffect:'heal',healPct:0.05,ragePct:0.12,
 startRu:'разбейте тотемы, иначе вождь исцелится и разъярится! ',startEn:'smash the totems, or the chief will heal and enrage! ',missRu:'тотем упущен — вождь лечится и ярится! ',missEn:'totem lost — the chief heals and enrages! ',hitRu:'тотем разбит! ',hitEn:'totem smashed! ',tapRu:'Нажмите, чтобы разбить тотем',tapEn:'Tap to smash the totem',descRu:'3 тотема: успейте разбить, иначе вождь лечится и усиливает атаку',descEn:'3 totems: smash them in time or the chief heals and grows stronger'}}
 ]
},
ruins:{
 id:'ruins',icon:'🏚',nameRu:'Заброшенные руины',nameEn:'Abandoned Ruins',minLevel:13,maxLevel:17,
 descRu:'Древний склеп: скелеты, костяные псы, проклятые послушники и рунический голем.',
 descEn:'An ancient crypt: skeletons, bone hounds, cursed acolytes and a rune golem.',
 eliteTrophies:[],
 enemies:[
 {id:'skeleton_warrior',name:'Скелет-воин',classLabel:'Скелет',level:14,archetype:'normal',avatar:'💀',attackIntervalMs:2300,weaponSound:'sword_swish',hp:330,pAtk:26,pDef:34,critChance:6,critResist:0,
 xp:152,rewardCredits:50},
 {id:'bone_hound',name:'Костяной пёс',classLabel:'Нежить',level:15,archetype:'fast',avatar:'🐕',attackIntervalMs:1600,weaponSound:'beast_bite',hp:300,pAtk:28,pDef:36,critChance:8,critResist:0,
 xp:200,rewardCredits:60},
 {id:'cursed_acolyte',name:'Проклятый послушник',classLabel:'Культист',level:16,archetype:'caster',avatar:'🧟',attackIntervalMs:2500,weaponSound:'spell_cast',hp:310,pAtk:30,pDef:40,critChance:7,critResist:0,
 xp:250,rewardCredits:65},
 {id:'rune_golem',name:'Рунический голем',classLabel:'Голем',level:16,archetype:'tank',avatar:'🗿',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:430,pAtk:34,pDef:50,critChance:6,critResist:0,
 xp:290,rewardCredits:80},
 {id:'crypt_keeper',name:'Хранитель склепа',classLabel:'Хранитель склепа',level:17,archetype:'boss',avatar:'🧙',attackIntervalMs:2500,isBoss:true,bossMechanic:true,weaponSound:'spell_cast',hp:6000,pAtk:68,pDef:70,critChance:10,critResist:0,
 xp:3450,rewardCredits:1100,
 mechanic:{id:'crypt_runes',name:'Рунный круг',icon:'🔮',hitIcon:'✅',missIcon:'❌',mode:'rune',runes:['🔥','💧','🌪','🌿','⚡','❄'],firstDelayMs:3500,intervalMs:9500,circlesMin:3,circlesMax:4,timerMsMin:4000,timerMsMax:5000,damageMult:2.0,bonusPct:0.10,
 startRu:'нажмите верную руну, чтобы пробить щит хранителя! ',startEn:'tap the correct rune to break the keeper’s shield! ',missRu:'неверная руна! ',missEn:'wrong rune! ',hitRu:'верная руна — щит хранителя пробит! ',hitEn:'correct rune — the keeper’s shield is broken! ',tapRu:'Нажмите на верную руну',tapEn:'Tap the correct rune',runeRu:'Нажмите руну: ',runeEn:'Tap the rune: ',descRu:'Рунные круги: найдите и нажмите правильную руну',descEn:'Rune circles: find and tap the correct rune'}}
 ]
},
swamps:{
 id:'swamps',icon:'🌫',nameRu:'Шепчущие топи',nameEn:'Whispering Swamps',minLevel:17,maxLevel:20,
 descRu:'Гиблые болота: твари, ядовитые жабы, гидры и болотные ведьмы.',
 descEn:'A deadly marsh: lurkers, venom toads, hydras and swamp witches.',
 eliteTrophies:[],
 enemies:[
 {id:'bog_lurker',name:'Болотная тварь',classLabel:'Тварь',level:18,archetype:'normal',avatar:'🦎',attackIntervalMs:2400,weaponSound:'beast_bite',hp:540,pAtk:36,pDef:50,critChance:7,critResist:0,
 xp:264,rewardCredits:85},
 {id:'venom_toad',name:'Ядовитая жаба',classLabel:'Тварь',level:19,archetype:'caster',avatar:'🐸',attackIntervalMs:2300,weaponSound:'beast_bite',hp:460,pAtk:38,pDef:54,critChance:8,critResist:0,
 xp:379,rewardCredits:105},
 {id:'mire_hydra',name:'Болотная гидра',classLabel:'Гидра',level:19,archetype:'tank',avatar:'🐍',attackIntervalMs:2800,weaponSound:'beast_growl',hp:560,pAtk:40,pDef:64,critChance:7,critResist:0,
 xp:439,rewardCredits:120},
 {id:'swamp_witch',name:'Болотная ведьма',classLabel:'Ведьма',level:20,archetype:'caster',avatar:'🧙‍♀️',attackIntervalMs:2200,weaponSound:'spell_cast',hp:500,pAtk:46,pDef:62,critChance:9,critResist:0,
 xp:435,rewardCredits:125},
 {id:'swamp_mother',name:'Мать Топей',classLabel:'Владычица топей',level:20,archetype:'boss',avatar:'🐊',attackIntervalMs:2600,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:8500,pAtk:90,pDef:88,critChance:10,critResist:0,
 xp:5220,rewardCredits:1700,
 mechanic:{id:'swamp_mires',name:'Ядовитые топи',icon:'☠️',hitIcon:'💧',missIcon:'☠️',firstDelayMs:3200,intervalMs:9000,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:1.6,bonusPct:0.09,missEffect:'poison',poisonPct:0.45,poisonMs:6000,summonOnMiss:true,maxAdds:2,
 minion:{id:'bog_spawn',name:'Болотный выползок',classLabel:'Тварь',level:18,archetype:'fast',avatar:'🦎',attackIntervalMs:1800,weaponSound:'beast_bite',hp:200,pAtk:28,pDef:40,critChance:5,critResist:0,xp:0,rewardCredits:0},
 summonRu:'выползает из трясины! ',summonEn:'crawls out of the mire! ',poisonRu:'яд отравляет! ',poisonEn:'poison courses through you! ',
 startRu:'кликайте по лужам, чтобы не отравиться! ',startEn:'tap the mires to avoid being poisoned! ',missRu:'ядовитая лужа! ',missEn:'toxic mire! ',hitRu:'лужа рассеяна! ',hitEn:'mire dispersed! ',tapRu:'Нажмите, чтобы рассеять отраву',tapEn:'Tap to disperse the poison',descRu:'Ядовитые лужи: успейте прокликать, иначе получите яд и призыв тварей',descEn:'Toxic mires: tap them in time or get poisoned and face summoned creatures'}}
 ]
},
flooded_mines:{
 id:'flooded_mines',icon:'⛏',nameRu:'Затопленные копи',nameEn:'Flooded Mines',minLevel:20,maxLevel:25,
 descRu:'Затопленные шахты: рудные ползуны, пауки, каменные големы и духи шахтёров.',
 descEn:'Flooded mines: ore crawlers, spiders, stone golems and miner spirits.',
 eliteTrophies:[],
 enemies:[
 {id:'ore_crawler',name:'Рудный ползун',classLabel:'Тварь',level:21,archetype:'normal',avatar:'🪲',attackIntervalMs:2400,weaponSound:'beast_bite',hp:730,pAtk:44,pDef:66,critChance:7,critResist:0,
 xp:400,rewardCredits:130},
 {id:'tunnel_spider',name:'Туннельный паук',classLabel:'Тварь',level:22,archetype:'fast',avatar:'🕷',attackIntervalMs:1800,weaponSound:'beast_bite',hp:700,pAtk:46,pDef:68,critChance:9,critResist:0,
 xp:528,rewardCredits:145},
 {id:'miner_spirit',name:'Дух шахтёра',classLabel:'Дух',level:23,archetype:'caster',avatar:'👻',attackIntervalMs:2300,weaponSound:'spell_cast',hp:760,pAtk:52,pDef:80,critChance:9,critResist:0,
 xp:660,rewardCredits:175},
 {id:'stone_golem',name:'Каменный голем',classLabel:'Голем',level:24,archetype:'tank',avatar:'🗿',attackIntervalMs:3200,weaponSound:'blunt_hit',hp:900,pAtk:54,pDef:88,critChance:8,critResist:0,
 xp:879,rewardCredits:200},
 {id:'mountain_spirit',name:'Горный дух',classLabel:'Дух гор',level:25,archetype:'boss',avatar:'⛰',attackIntervalMs:2800,isBoss:true,bossMechanic:true,weaponSound:'blunt_hit',hp:13500,pAtk:130,pDef:120,critChance:11,critResist:0,
 xp:10440,rewardCredits:3000,
 mechanic:{id:'mountain_rockfall',name:'Каменный обвал',icon:'🪨',hitIcon:'🪨',missIcon:'☄️',firstDelayMs:3400,intervalMs:10000,circlesMin:2,circlesMax:4,timerMsMin:2800,timerMsMax:3800,damageMult:2.6,bonusPct:0.08,armorReduction:0.5,armorBreakMs:5000,
 startRu:'укройтесь от камнепада и пробейте каменную броню! ',startEn:'dodge the rockfall and break the stone armor! ',missRu:'камнепад! ',missEn:'rockfall! ',hitRu:'камень отбит! ',hitEn:'boulder deflected! ',tapRu:'Нажмите, чтобы отбить камнепад',tapEn:'Tap to deflect the rockfall',descRu:'Камнепады-круги: успейте отбить, пока дух в каменной броне',descEn:'Rockfall circles: deflect them while the spirit is in stone armor',armorRu:'Каменная броня духа: получаемый урон снижен на 50%',armorEn:'Spirit’s stone armor: damage taken reduced by 50%'}}
 ]
},
smugglers_bay:{
 id:'smugglers_bay',icon:'⚓',nameRu:'Бухта контрабандистов',nameEn:'Smugglers’ Bay',minLevel:23,maxLevel:27,
 descRu:'Пиратская бухта: контрабандисты, громилы, корсары и ручные акулы.',
 descEn:'A pirate bay: smugglers, bruisers, corsairs and trained sharks.',
 eliteTrophies:[],
 enemies:[
 {id:'smuggler',name:'Контрабандист',classLabel:'Разбойник',level:24,archetype:'normal',avatar:'🧔',attackIntervalMs:2200,weaponSound:'sword_swish',hp:940,pAtk:56,pDef:86,critChance:8,critResist:0,
 xp:606,rewardCredits:180},
 {id:'dock_bruiser',name:'Портовый громила',classLabel:'Громила',level:25,archetype:'tank',avatar:'💪',attackIntervalMs:2800,weaponSound:'blunt_hit',hp:1080,pAtk:60,pDef:96,critChance:8,critResist:0,
 xp:1009,rewardCredits:210},
 {id:'corsair',name:'Корсар',classLabel:'Корсар',level:25,archetype:'glass',avatar:'🏴‍☠️',attackIntervalMs:1900,weaponSound:'dagger_swish',hp:820,pAtk:58,pDef:84,critChance:12,critResist:0,
 xp:905,rewardCredits:210},
 {id:'trained_shark',name:'Ручная акула',classLabel:'Акула',level:26,archetype:'fast',avatar:'🦈',attackIntervalMs:1700,weaponSound:'beast_bite',hp:850,pAtk:62,pDef:92,critChance:10,critResist:0,
 xp:920,rewardCredits:220},
 {id:'captain_deadeye',name:'Капитан Мёртвый Глаз',classLabel:'Капитан',level:27,archetype:'boss',avatar:'☠️',attackIntervalMs:2500,isBoss:true,bossMechanic:true,weaponSound:'sword_swish',hp:17500,pAtk:160,pDef:145,critChance:12,critResist:0,
 xp:13785,rewardCredits:4200,
 mechanic:{id:'bay_cannon',name:'Пушечные залпы',icon:'💥',hitIcon:'💨',missIcon:'💥',firstDelayMs:3000,intervalMs:8500,circlesMin:2,circlesMax:3,timerMsMin:2500,timerMsMax:3500,damageMult:2.8,bonusPct:0.09,
 startRu:'кликайте по залпам, чтобы увернуться! ',startEn:'tap the salvos to dodge! ',missRu:'залп накрыл! ',missEn:'salvo hit! ',hitRu:'залп отражён! ',hitEn:'salvo deflected! ',tapRu:'Нажмите, чтобы уклониться от залпа',tapEn:'Tap to dodge the salvo',descRu:'Пушечные залпы по кругам: успейте уклониться, иначе тяжёлый урон',descEn:'Cannon salvos on circles: dodge in time or take heavy damage'}}
 ]
},
ash_graveyard:{
 id:'ash_graveyard',icon:'🪦',nameRu:'Пепельное кладбище',nameEn:'Ash Graveyard',minLevel:26,maxLevel:30,
 descRu:'Пепельные пустоши: зомби, упыри, могильные рыцари и некроманты.',
 descEn:'Ashen wastes: zombies, ghouls, grave knights and necromancers.',
 eliteTrophies:[],
 enemies:[
 {id:'ash_zombie',name:'Пепельный зомби',classLabel:'Нежить',level:27,archetype:'normal',avatar:'🧟',attackIntervalMs:2500,weaponSound:'beast_growl',hp:1150,pAtk:66,pDef:110,critChance:8,critResist:0,
 xp:919,rewardCredits:250},
 {id:'ash_ghoul',name:'Пепельный упырь',classLabel:'Нежить',level:28,archetype:'fast',avatar:'👹',attackIntervalMs:1800,weaponSound:'beast_bite',hp:1120,pAtk:68,pDef:114,critChance:10,critResist:0,
 xp:1214,rewardCredits:280},
 {id:'cemetery_necromancer',name:'Некромант кладбища',classLabel:'Некромант',level:29,archetype:'caster',avatar:'🧙',attackIntervalMs:2400,weaponSound:'spell_cast',hp:1180,pAtk:78,pDef:126,critChance:10,critResist:0,
 xp:1516,rewardCredits:320},
 {id:'grave_knight',name:'Могильный рыцарь',classLabel:'Рыцарь смерти',level:29,archetype:'tank',avatar:'💀',attackIntervalMs:3000,weaponSound:'sword_swish',hp:1280,pAtk:76,pDef:136,critChance:9,critResist:0,
 xp:1759,rewardCredits:340},
 {id:'first_necromancer',name:'Первый некромант',classLabel:'Первый некромант',level:30,archetype:'boss',avatar:'🧛',attackIntervalMs:2600,isBoss:true,bossMechanic:true,weaponSound:'spell_cast',hp:24000,pAtk:200,pDef:175,critChance:14,critResist:0,
 xp:20895,rewardCredits:6000,
 mechanic:{id:'necromancer_summon',name:'Круги призыва',icon:'🕯',hitIcon:'✨',missIcon:'💀',firstDelayMs:3200,intervalMs:9500,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:3800,damageMult:1.8,bonusPct:0.10,missEffect:'summon',maxAdds:2,phase2Pct:0.5,phase2IntervalMult:0.7,phase2ExtraCircles:1,phaseRu:'половина здоровья — некромант входит в тёмную фазу! ',phaseEn:'half health — the necromancer enters the dark phase! ',
 minion:{id:'risen_skeleton',name:'Восставший скелет',classLabel:'Скелет',level:29,archetype:'normal',avatar:'💀',attackIntervalMs:2200,weaponSound:'blunt_hit',hp:360,pAtk:62,pDef:100,critChance:5,critResist:0,xp:0,rewardCredits:0},
 startRu:'прервите круги призыва, иначе призовёт скелетов! ',startEn:'disrupt the summoning circles or skeletons will rise! ',missRu:'круг призыва сработал! ',missEn:'summoning circle triggered! ',hitRu:'круг призыва разрушен! ',hitEn:'summoning circle disrupted! ',tapRu:'Нажмите, чтобы прервать призыв',tapEn:'Tap to disrupt the summon',descRu:'Фазовый бой: круги призыва — успейте прервать, иначе появятся скелеты',descEn:'Phased fight: disrupt summoning circles or skeletons will rise',summonRu:'восстаёт из круга! ',summonEn:'rises from the circle! '}}
 ]
}
};
const FOREST_ENEMIES=HUNT_ZONES.forest.enemies;
const ELITE_TROPHIES=HUNT_ZONES.forest.eliteTrophies;
function getHuntZone(id){return (id&&HUNT_ZONES[id])||null}
function isHuntZone(id){return !!id&&Object.prototype.hasOwnProperty.call(HUNT_ZONES,id)}
function findHuntEnemy(enemyId,zoneId){
 if(zoneId&&isHuntZone(zoneId)){const e=HUNT_ZONES[zoneId].enemies.find(x=>x.id===enemyId);if(e)return e}
 for(const zid of Object.keys(HUNT_ZONES)){const e=HUNT_ZONES[zid].enemies.find(x=>x.id===enemyId);if(e)return e}
 return null;
}
/* Старые материалы и руда удалены; новые материалы/ресурсы вводятся постепенно.
   Инфраструктура (дроп, шахта, крафт) остаётся и безопасно работает с пустыми таблицами. */
const MATERIALS={};
const ORES=[];
/* Ремесленный квартал: три НПС, ассортимент рецептов наполняется вручную */
const CRAFTER_RECIPES=[]; /* крафтер: оружие и доспехи */
const ALCHEMIST_RECIPES=[]; /* алхимик: зелья усиления и улучшенные зелья лечения */
const JEWELER_RECIPES=[]; /* ювелир: бижутерия и аксессуары */
const CRAFT_NPCS={
crafter:{id:'crafter',icon:'⚒️',nameRu:'Крафтер',nameEn:'Crafter',roleRu:'Крафт оружия и доспехов',roleEn:'Weapons & armor crafting',npcIcon:'🧑‍🏭',npcRu:'Мастер Гаррет',npcEn:'Master Garrett',descRu:'«Кую оружие и доспехи на заказ.»',descEn:'“I forge weapons and armor to order.”',recipes:CRAFTER_RECIPES},
alchemist:{id:'alchemist',icon:'⚗️',nameRu:'Алхимик',nameEn:'Alchemist',roleRu:'Зелья усиления и улучшенные зелья лечения',roleEn:'Buff elixirs & improved healing potions',npcIcon:'🧙‍♀️',npcRu:'Алхимик Веста',npcEn:'Alchemist Vesta',descRu:'«Варю зелья усиления и улучшенные зелья лечения.»',descEn:'“I brew buff elixirs and improved healing potions.”',recipes:ALCHEMIST_RECIPES},
jeweler:{id:'jeweler',icon:'💎',nameRu:'Ювелир',nameEn:'Jeweler',roleRu:'Бижутерия и аксессуары',roleEn:'Jewelry & accessories',npcIcon:'🧝‍♀️',npcRu:'Ювелир Лира',npcEn:'Jeweler Lyra',descRu:'«Делаю бижутерию и аксессуары.»',descEn:'“I craft jewelry and accessories.”',recipes:JEWELER_RECIPES}
};
function ngShopPrice(it){
 let sum=(it.pAtk||0)*8+(it.mAtk||0)*8+(it.pDef||0)*6+(it.mDef||0)*6+(it.hp||0)*2+(it.critRating||0)*3+(it.sockets||0)*25;
 return Math.max(20,Math.round(sum));
}
const SHOP_VENDORS={
wonder:{id:'wonder',icon:'🛒',nameRu:'Лавка чудес',nameEn:'Wonder Shop',npcIcon:'🧑‍💼',npcRu:'Купец Ганс',npcEn:'Merchant Hans',descRu:'«Чудеса на любой вкус: настойки и украшения.»',descEn:'“Wonders for every taste: tonics and jewelry.”',
 tabs:[{id:'consumables',ru:'Расходники',en:'Consumables'},{id:'jewelry',ru:'Украшения',en:'Jewelry'}]},
weapon:{id:'weapon',icon:'⚔',nameRu:'Продавец оружия',nameEn:'Weapon Seller',npcIcon:'🧔‍♂️',npcRu:'Оружейник Торвальд',npcEn:'Weaponsmith Torvald',descRu:'«Клинки, луки и посохи — всё для победы.»',descEn:'“Blades, bows and staves — everything for victory.”',
 tabs:[{id:'sword',ru:'Мечи',en:'Swords'},{id:'mace',ru:'Дубины',en:'Maces'},{id:'dagger',ru:'Кинжалы',en:'Daggers'},{id:'bow',ru:'Луки',en:'Bows'},{id:'fist',ru:'Кастеты',en:'Knuckles'},{id:'spear',ru:'Копья',en:'Spears'},{id:'magic',ru:'Магическое оружие',en:'Magic Weapons'}]},
armor:{id:'armor',icon:'🛡',nameRu:'Продавец доспехов',nameEn:'Armor Seller',npcIcon:'👩‍🔧',npcRu:'Бронник Хельга',npcEn:'Armorer Helga',descRu:'«Крепкая броня и надёжные щиты.»',descEn:'“Sturdy armor and reliable shields.”',
 tabs:[{id:'helmet',ru:'Шлемы',en:'Helmets'},{id:'armor',ru:'Нагрудники',en:'Chest Armor'},{id:'pants',ru:'Штаны',en:'Leg Armor'},{id:'boots',ru:'Ботинки',en:'Boots'},{id:'gloves',ru:'Перчатки',en:'Gloves'},{id:'belt',ru:'Пояса',en:'Belts'},{id:'cloak',ru:'Плащи',en:'Cloaks'},{id:'shoulders',ru:'Наплечники',en:'Shoulders'},{id:'shield',ru:'Щиты',en:'Shields'}]}
};
const SHOP_ITEMS=[
{id:'buy_potion',name:'Настойка лекаря',icon:'🧪',price:20,type:'item',
item:{id:'heal_potion',name:'Настойка лекаря',slot:'consumable',icon:'🧪',heal:25}},
...NG_ITEMS.map(it=>({id:'buy_'+it.id,name:it.name,icon:it.icon,price:ngShopPrice(it),type:'item',item:it}))
];
const ALLY_TEMPLATE={
id:'ally_merc',name:'Наёмник',classLabel:'Наёмник',level:1,avatar:'🧑‍🌾',attackIntervalMs:2000,weaponSound:'sword_swish',
hp:65,pAtk:14,pDef:18,critChance:5,critResist:0
};
const QUESTS={
story1:{id:'story1',name:'🏹 Первая охота',desc:'Победи любого зверя в Тёмном лесу.',goal:{type:'kill_any',zone:'forest'},reward:{credits:40,skillPoints:1}},
story2:{id:'story2',name:'🐾 Следы в лесу',desc:'Победи Серого Волка в Тёмном лесу.',after:'story1',goal:{type:'kill',enemyId:'wolf'},reward:{credits:60,statPoints:1}},
story3:{id:'story3',name:'🐻 Медвежья тропа',desc:'Победи Бурого Медведя в Тёмном лесу.',after:'story2',goal:{type:'kill',enemyId:'bear'},reward:{credits:90,skillPoints:1}},
story4:{id:'story4',name:'🐺 Покоритель Альфа-волка',desc:'Победи Альфа-волка в Тёмном лесу.',after:'story3',goal:{type:'kill',enemyId:'alpha_wolf'},reward:{credits:300,statPoints:5}},
story5:{id:'story5',name:'✉️ Письмо мастера',desc:'Достигните 10 уровня и прочтите письмо мастера.',after:'story4',goal:{type:'level',level:10},reward:{credits:100,skillPoints:2}},
scroll:{id:'scroll',name:'📜 Поиски Древнего свитка',desc:'Победи любого противника.',reward:{credits:100,statPoints:3}},
gnoll1:{id:'gnoll1',name:'🐺 Караван в заложниках',desc:'Победите гноллов-охотников и верните украденный караван.',minLevel:11,goal:{type:'kill',enemyId:'gnoll_hunter'},reward:{credits:80,xp:120,skillPoints:1}},
gnoll2:{id:'gnoll2',name:'🏕 Разведка лагеря',desc:'Победите гноллов-берсерков на подступах к лагерю.',after:'gnoll1',goal:{type:'kill',enemyId:'gnoll_berserker'},reward:{credits:100,xp:180,statPoints:1}},
gnoll3:{id:'gnoll3',name:'🩸 Ритуал шамана',desc:'Победите гнолла-шамана и сорвите кровавый ритуал.',after:'gnoll2',goal:{type:'kill',enemyId:'gnoll_shaman'},reward:{credits:120,xp:220,skillPoints:1}},
gnoll4:{id:'gnoll4',name:'👹 Вождь Клык Крови',desc:'Победите вождя гнолов в его лагере.',after:'gnoll3',goal:{type:'kill',enemyId:'gnoll_chief'},reward:{credits:350,xp:500,statPoints:2,skillPoints:1}},
gnoll_rep:{id:'gnoll_rep',name:'⚔ Зачистка лагеря',desc:'Победите любого противника в Лагере гнолов.',after:'gnoll1',repeatable:true,goal:{type:'kill_any',zone:'gnoll_camp'},reward:{credits:120,xp:250}},
ruins1:{id:'ruins1',name:'🏚 Печать склепа',desc:'Победите скелетов-воинов у входа в склеп.',minLevel:13,goal:{type:'kill',enemyId:'skeleton_warrior'},reward:{credits:110,xp:180,skillPoints:1}},
ruins2:{id:'ruins2',name:'🐕 Костяные псы',desc:'Победите костяного пса в коридорах руин.',after:'ruins1',goal:{type:'kill',enemyId:'bone_hound'},reward:{credits:130,xp:230,statPoints:1}},
ruins3:{id:'ruins3',name:'📜 Утерянные хроники',desc:'Победите проклятых послушников и верните страницы хроник.',after:'ruins2',goal:{type:'kill',enemyId:'cursed_acolyte'},reward:{credits:160,xp:300,skillPoints:1}},
ruins4:{id:'ruins4',name:'🔮 Хранитель склепа',desc:'Победите Хранителя склепа и снимите древнюю печать.',after:'ruins3',goal:{type:'kill',enemyId:'crypt_keeper'},reward:{credits:500,xp:700,statPoints:2,skillPoints:1}},
ruins_rep:{id:'ruins_rep',name:'🦴 Очистка руин',desc:'Победите любого противника в Заброшенных руинах.',after:'ruins1',repeatable:true,goal:{type:'kill_any',zone:'ruins'},reward:{credits:140,xp:300}},
swamps1:{id:'swamps1',name:'🐸 Противоядие для алхимика',desc:'Победите ядовитых жаб и добудьте железы для противоядия.',minLevel:17,goal:{type:'kill',enemyId:'venom_toad'},reward:{credits:150,xp:300,skillPoints:1}},
swamps2:{id:'swamps2',name:'🔍 Пропавший патруль',desc:'Победите болотных тварей и найдите следы пропавшего патруля.',after:'swamps1',goal:{type:'kill',enemyId:'bog_lurker'},reward:{credits:180,xp:360,statPoints:1}},
swamps3:{id:'swamps3',name:'🧙‍♀️ Ведьмин круг',desc:'Победите болотных ведьм и разорвите их круг.',after:'swamps2',goal:{type:'kill',enemyId:'swamp_witch'},reward:{credits:220,xp:430,skillPoints:1}},
swamps4:{id:'swamps4',name:'☠️ Мать Топей',desc:'Победите Мать Топей в сердце болота.',after:'swamps3',goal:{type:'kill',enemyId:'swamp_mother'},reward:{credits:700,xp:1000,statPoints:2,skillPoints:1}},
swamps_rep:{id:'swamps_rep',name:'🌿 Травы топей',desc:'Победите любого противника в Шепчущих топях.',after:'swamps1',repeatable:true,goal:{type:'kill_any',zone:'swamps'},reward:{credits:180,xp:420}},
mines1:{id:'mines1',name:'⛏ Заказы кузнеца',desc:'Победите рудных ползунов и расчистите подходы к жилам.',minLevel:20,goal:{type:'kill',enemyId:'ore_crawler'},reward:{credits:220,xp:450,skillPoints:1}},
mines2:{id:'mines2',name:'🪨 Очистка штреков',desc:'Победите каменных големов в затопленных штреках.',after:'mines1',goal:{type:'kill',enemyId:'stone_golem'},reward:{credits:260,xp:520,statPoints:1}},
mines3:{id:'mines3',name:'👻 Дух шахтёра',desc:'Победите духов шахтёров и успокойте подземелье.',after:'mines2',goal:{type:'kill',enemyId:'miner_spirit'},reward:{credits:300,xp:600,skillPoints:1}},
mines4:{id:'mines4',name:'⛰ Горный дух',desc:'Победите Горного духа в глубине копей.',after:'mines3',goal:{type:'kill',enemyId:'mountain_spirit'},reward:{credits:1000,xp:1400,statPoints:2,skillPoints:1}},
mines_rep:{id:'mines_rep',name:'🪲 Обход копей',desc:'Победите любого противника в Затопленных копях.',after:'mines1',repeatable:true,goal:{type:'kill_any',zone:'flooded_mines'},reward:{credits:240,xp:550}},
bay1:{id:'bay1',name:'📦 Вернуть груз торговца',desc:'Победите контрабандистов и верните груз торговца.',minLevel:23,goal:{type:'kill',enemyId:'smuggler'},reward:{credits:300,xp:650,skillPoints:1}},
bay2:{id:'bay2',name:'🦈 Акулы в бухте',desc:'Победите ручных акул у пиратских причалов.',after:'bay1',goal:{type:'kill',enemyId:'trained_shark'},reward:{credits:340,xp:720,statPoints:1}},
bay3:{id:'bay3',name:'🏴‍☠️ Предатель в порту',desc:'Победите корсаров и раскройте предателя в порту.',after:'bay2',goal:{type:'kill',enemyId:'corsair'},reward:{credits:380,xp:800,skillPoints:1}},
bay4:{id:'bay4',name:'☠️ Капитан Мёртвый Глаз',desc:'Победите капитана Мёртвый Глаз на его корабле.',after:'bay3',goal:{type:'kill',enemyId:'captain_deadeye'},reward:{credits:1500,xp:2000,statPoints:2,skillPoints:1}},
bay_rep:{id:'bay_rep',name:'⚓ Налёт на бухту',desc:'Победите любого противника в Бухте контрабандистов.',after:'bay1',repeatable:true,goal:{type:'kill_any',zone:'smugglers_bay'},reward:{credits:320,xp:750}},
ash1:{id:'ash1',name:'🪦 Уничтожение алтарей',desc:'Победите некромантов кладбища и оскверните их алтари.',minLevel:26,goal:{type:'kill',enemyId:'cemetery_necromancer'},reward:{credits:420,xp:900,skillPoints:1}},
ash2:{id:'ash2',name:'🧟 Пепельные мертвецы',desc:'Победите пепельных зомби на пустошах.',after:'ash1',goal:{type:'kill',enemyId:'ash_zombie'},reward:{credits:460,xp:980,statPoints:1}},
ash3:{id:'ash3',name:'💀 Могильные рыцари',desc:'Победите могильных рыцарей у древних склепов.',after:'ash2',goal:{type:'kill',enemyId:'grave_knight'},reward:{credits:520,xp:1100,skillPoints:1}},
ash4:{id:'ash4',name:'🧛 Первый некромант',desc:'Победите Первого некроманта и прервите обряд.',after:'ash3',goal:{type:'kill',enemyId:'first_necromancer'},reward:{credits:2500,xp:3000,statPoints:3,skillPoints:2}},
ash5:{id:'ash5',name:'🎓 Путь ко второй профессии',desc:'Достигните 30 уровня и подготовьтесь ко второй профессии.',after:'ash4',goal:{type:'level',level:30},reward:{credits:500,xp:500,statPoints:2,skillPoints:2}},
ash_rep:{id:'ash_rep',name:'🕯 Обряд очищения',desc:'Победите любого противника в Пепельном кладбище.',after:'ash1',repeatable:true,goal:{type:'kill_any',zone:'ash_graveyard'},reward:{credits:450,xp:1000}}
};