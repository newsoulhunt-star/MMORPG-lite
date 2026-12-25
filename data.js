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
 eliteTrophies:['rat_alpha_fang','boar_trophy_tusk','silver_wolf_pelt','bear_trophy_claw'],
 enemies:[
 {id:'rat',name:'Серая Крыса',classLabel:'Зверь',level:2,archetype:'normal',trophy:'rat_alpha_fang',avatar:'🐀',attackIntervalMs:2800,weaponSound:'beast_bite',hp:60,pAtk:4,pDef:10,critChance:5,critResist:0,
 drops:[{matId:'leather',chance:0.3,min:1,max:1}],
 xp:25,rewardCredits:2},
 {id:'boar',name:'Дикий Кабан',classLabel:'Зверь',level:4,archetype:'tank',trophy:'boar_trophy_tusk',avatar:'🐗',attackIntervalMs:2200,weaponSound:'beast_bite',hp:76,pAtk:8,pDef:16,critChance:5,critResist:0,
 drops:[{matId:'boar_tusk',chance:0.75,min:1,max:2},{matId:'leather',chance:0.6,min:1,max:2}],
 xp:42,rewardCredits:5},
 {id:'wolf',name:'Серый Волк',classLabel:'Зверь',level:6,archetype:'fast',trophy:'silver_wolf_pelt',avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',hp:100,pAtk:9,pDef:14,critChance:8,critResist:0,
 drops:[{matId:'wolf_pelt',chance:0.7,min:1,max:2},{matId:'leather',chance:0.5,min:1,max:2}],
 xp:44,rewardCredits:10},
 {id:'bear',name:'Бурый Медведь',classLabel:'Зверь',level:8,archetype:'tank',trophy:'bear_trophy_claw',avatar:'🐻',attackIntervalMs:3000,weaponSound:'beast_growl',hp:129,pAtk:18,pDef:20,critChance:8,critResist:0,
 drops:[{matId:'bear_claw',chance:0.7,min:1,max:2},{matId:'leather',chance:0.6,min:2,max:3}],
 xp:73,rewardCredits:20},
 {id:'alpha_wolf',name:'Альфа-волк',classLabel:'Вожак стаи',level:10,archetype:'boss',avatar:'🐺',attackIntervalMs:2500,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:560,pAtk:22,pDef:26,critChance:12,critResist:0,
 drops:[
 {matId:'alpha_pelt',chance:0.8,min:2,max:4}
 ],
 xp:1305,rewardCredits:250,
 mechanic:{id:'alpha_howl',name:'Яростный вой',icon:'🐺',firstDelayMs:3500,intervalMs:9000,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.4,bonusPct:0.10}}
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
const MATERIALS={
boar_tusk:{name:'Кабаний клык',icon:'🦷',desc:'Острый клык.',sellPrice:25},
wolf_pelt:{name:'Волчья шкура',icon:'🐺',desc:'Прочная шкура.',sellPrice:35},
bear_claw:{name:'Медвежий коготь',icon:'🐾',desc:'Крепкий коготь.',sellPrice:55},
leather:{name:'Кожа',icon:'🟫',desc:'Выделанная кожа.',sellPrice:15},
alpha_pelt:{name:'Шкура альфа-волка',icon:'🐺',desc:'Шкура вожака стаи.',sellPrice:120},
rat_alpha_fang:{name:'Крысиный альфа-клык',icon:'🦷',desc:'Коллекционный трофей элитной крысы.',sellPrice:40},
boar_trophy_tusk:{name:'Трофейный кабаний клык',icon:'🐗',desc:'Коллекционный трофей элитного кабана.',sellPrice:60},
silver_wolf_pelt:{name:'Серебряная шкура волка',icon:'🌕',desc:'Коллекционный трофей элитного волка.',sellPrice:80},
bear_trophy_claw:{name:'Медвежий коготь-трофей',icon:'🐻',desc:'Коллекционный трофей элитного медведя.',sellPrice:120},
copper_ore:{name:'Медная руда',icon:'🟤',desc:'Простая руда.',sellPrice:10},
iron_ore:{name:'Железная руда',icon:'⚙️',desc:'Прочная руда.',sellPrice:25},
mithril_ore:{name:'Мифриловая руда',icon:'💎',desc:'Редкая руда.',sellPrice:60}
};
const ORES=[
{id:'copper_ore',name:'Медная руда',icon:'🟤',reqLevel:1,xp:15},
{id:'iron_ore',name:'Железная руда',icon:'⚙️',reqLevel:3,xp:25},
{id:'mithril_ore',name:'Мифриловая руда',icon:'💎',reqLevel:5,xp:40}
];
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
...NG_ITEMS.map(it=>({id:'buy_'+it.id,name:it.name,icon:it.icon,price:ngShopPrice(it),type:'item',item:it})),
{id:'buy_boar_tusk',name:'Кабаний клык',icon:'🦷',price:25,type:'material',matId:'boar_tusk',desc:'Материал.'},
{id:'buy_wolf_pelt',name:'Волчья шкура',icon:'🐺',price:35,type:'material',matId:'wolf_pelt',desc:'Материал.'},
{id:'buy_bear_claw',name:'Медвежий коготь',icon:'🐾',price:55,type:'material',matId:'bear_claw',desc:'Материал.'},
{id:'buy_leather',name:'Кожа',icon:'🟫',price:15,type:'material',matId:'leather',desc:'Материал.'}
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
materials:{id:'materials',name:'🦷 Поставка материалов',desc:'Принеси 5 клыков и 3 шкуры.',reward:{credits:150,skillPoints:2},cost:{boar_tusk:5,wolf_pelt:3}}
};