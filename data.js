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
const ZONES={head:'Голова',chest:'Грудь',belly:'Живот',legs:'Ноги'};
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
const SCREEN_LOCATION_NAMES={
city:'🏰 Город',tavern:'🍺 Таверна',shop:'🛒 Лавка',forest:'🌲 Лес',
arena:'⚔ Арена',craftsman:'🔨 Мастерская',mine:'⛏ Шахта',blacksmith:'🔥 Кузница'
};
const CITY_LOCATIONS=[
{id:'forest',short:'Лес',name:'🌲 Тёмный Лес',icon:'🌲',x:50,y:12,target:'forest'},
{id:'tavern',short:'Таверна',name:'🍺 Таверна',icon:'🍺',x:22,y:30,target:'tavern'},
{id:'shop',short:'Лавка',name:'🛒 Лавка',icon:'🛒',x:78,y:30,target:'shop'},
{id:'craftsman',short:'Мастерская',name:'🔨 Мастерская',icon:'🔨',x:20,y:64,target:'craftsman'},
{id:'arena',short:'Арена',name:'⚔ Арена',icon:'⚔',x:80,y:60,target:'arena'},
{id:'mine',short:'Шахта',name:'⛏ Шахта',icon:'⛏',x:34,y:86,target:'mine'},
{id:'blacksmith',short:'Кузница',name:'🔥 Кузница',icon:'🔥',x:66,y:86,target:'blacksmith'}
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
function getGenderAvatar(gender){const g=GENDERS[gender];return g?g.avatar:'👨'}
/* D3-стиль: большой пул пассивок, но в бою работают только выбранные слоты */
const PASSIVE_SLOT_COUNT=3;
const AUTO_POTION_FIGHT_LIMIT=5;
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
 {id:'wp_armor',name:'Базовое владение бронёй',icon:'🛡',desc:'Ф. защита и HP растут с уровнем.',pDefFlatPerLvl:2,hpPerLvl:2}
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
/* ============ NG-ЭКИПИРОВКА (Lineage 2 Essence, только механики проекта) ============ */
/* Слоты Essence → слоты проекта: head→helmet, chest→armor, legs→pants, feet→boots, gloves→gloves,
   lhand→weapon2 (Щит / левая рука), neck→amulet, rear→earring (earring1/2), rfinger→ring (ring1/2), weapon→weapon1.
   Переносим только статы с реальной механикой: P.Atk, M.Atk, P.Def (вкл. Shield Def.), M.Def, Crit. Rate (10 = 1%),
   Atk. Spd. (жёсткий множитель: 1H мечи/дубины/жезлы 1.0, кинжалы 1.2, 2H мечи/дубины/копья 0.85, луки 0.8).
   Отброшены MP Bonus/MP Regen, Accuracy, Evasion, Atk. Range, Random Damage, Shield Block Rate, Healing Power (плоский), Speed и пр. */
const SETS={
 wooden:{id:'wooden',name:'Деревянный сет',nameEn:'Wooden Set',items:['ng_43','ng_23','ng_2386'],bonuses:{hp:41,pDefPct:0.022}},
 devotion:{id:'devotion',name:'Сет преданности',nameEn:'Devotion Set',items:['ng_44','ng_1101','ng_1104'],bonuses:{castSpdPct:0.15}},
 piece_bone:{id:'piece_bone',name:'Сборный костяной сет',nameEn:'Piece Bone Set',items:['ng_25','ng_32'],bonuses:{hp:46,pDefPct:0.024}},
 bronze:{id:'bronze',name:'Бронзовый сет',nameEn:'Bronze Set',items:['ng_26','ng_34','ng_625'],bonuses:{hp:52,pDefPct:0.024}},
 hard_leather:{id:'hard_leather',name:'Сет прочной кожи',nameEn:'Hard Leather Set',items:['ng_1148','ng_27','ng_33'],bonuses:{atkSpdPct:0.04}},
 magic:{id:'magic',name:'Сет магии',nameEn:'Magic Set',items:['ng_1102','ng_1105'],bonuses:{mAtkPct:0.10}},
 bone:{id:'bone',name:'Костяной сет',nameEn:'Bone Set',items:['ng_24','ng_31'],bonuses:{critRating:7}},
 cotton:{id:'cotton',name:'Хлопковый сет',nameEn:'Cotton Set',items:['ng_1100','ng_1103'],bonuses:{}}
};
function ngDef(loeId,ru,en,icon,slot,stats,setId){
 const it=Object.assign({id:'ng_'+loeId,name:ru,nameEn:en,icon:icon,slot:slot,grade:'NG',loeId:loeId},stats);
 if(setId)it.setId=setId;
 return it;
}
const NG_ITEMS=[
/* оружие: одноручные мечи/дубины/жезлы ×1.0, кинжалы ×1.2, двуручные посохи/копья ×0.85, луки ×0.8 */
ngDef(1,'Короткий меч','Short Sword','🗡','weapon1',{pAtk:8,mAtk:6,critRating:8,speedMult:1.0}),
ngDef(2,'Длинный меч','Long Sword','⚔','weapon1',{pAtk:24,mAtk:17,critRating:8,speedMult:1.0}),
ngDef(3,'Широкий меч','Broadsword','⚔','weapon1',{pAtk:11,mAtk:9,critRating:8,speedMult:1.0}),
ngDef(4,'Дубинка','Club','🏏','weapon1',{pAtk:8,mAtk:6,critRating:6,speedMult:1.0}),
ngDef(5,'Булава','Mace','🔨','weapon1',{pAtk:11,mAtk:9,critRating:6,speedMult:1.0}),
ngDef(6,'Жезл ученика',"Apprentice's Wand",'🪄','weapon1',{pAtk:5,mAtk:7,critRating:6,speedMult:1.0}),
ngDef(7,'Стержень ученика',"Apprentice's Rod",'🪄','weapon1',{pAtk:6,mAtk:8,critRating:6,speedMult:1.0}),
ngDef(8,'Ивовый посох','Willow Staff','🪄','weapon1',{pAtk:11,mAtk:13,critRating:6,speedMult:0.85,twoHanded:true}),
ngDef(9,'Кедровый посох','Cedar Staff','🪄','weapon1',{pAtk:16,mAtk:18,critRating:6,speedMult:0.85,twoHanded:true}),
ngDef(10,'Кинжал','Dagger','🗡','weapon1',{pAtk:5,mAtk:5,critRating:12,speedMult:1.2}),
ngDef(11,'Костяной кинжал','Bone Dagger','🗡','weapon1',{pAtk:7,mAtk:6,critRating:12,speedMult:1.2}),
ngDef(12,'Нож','Knife','🔪','weapon1',{pAtk:10,mAtk:9,critRating:12,speedMult:1.2}),
ngDef(13,'Короткий лук','Short Bow','🏹','weapon1',{pAtk:16,mAtk:6,critRating:12,speedMult:0.8,twoHanded:true}),
ngDef(14,'Лук','Bow','🏹','weapon1',{pAtk:23,mAtk:9,critRating:12,speedMult:0.8,twoHanded:true}),
ngDef(15,'Короткое копьё','Short Spear','🔱','weapon1',{pAtk:24,mAtk:17,critRating:8,speedMult:0.85,twoHanded:true}),
ngDef(16,'Копьё','Spear','🔱','weapon1',{pAtk:31,mAtk:21,critRating:8,speedMult:0.85,twoHanded:true}),
ngDef(66,'Гладиус','Gladius','⚔','weapon1',{pAtk:17,mAtk:12,critRating:8,speedMult:1.0}),
ngDef(67,'Оркский меч','Orcish Sword','⚔','weapon1',{pAtk:17,mAtk:12,critRating:8,speedMult:1.0}),
ngDef(68,'Фальшион','Falchion','⚔','weapon1',{pAtk:31,mAtk:21,critRating:8,speedMult:1.0}),
ngDef(87,'Железный молот','Iron Hammer','🔨','weapon1',{pAtk:31,mAtk:21,critRating:6,speedMult:1.0}),
ngDef(99,'Книга заклинаний ученика',"Apprentice's Spellbook",'📕','weapon1',{pAtk:9,mAtk:12,critRating:8,speedMult:1.0}),
ngDef(100,'Кукла вуду','Voodoo Doll','🪆','weapon1',{pAtk:25,mAtk:28,critRating:8,speedMult:1.0}),
ngDef(120,'Меч отражения','Sword of Reflection','⚔','weapon1',{pAtk:24,mAtk:17,critRating:8,speedMult:1.0}),
ngDef(121,'Меч водной тени','Sword of Watershadow','⚔','weapon1',{pAtk:24,mAtk:17,critRating:8,speedMult:1.0}),
ngDef(122,'Самодельный меч','Handmade Sword','⚔','weapon1',{pAtk:17,mAtk:12,critRating:8,speedMult:1.0}),
/* щиты → weapon2 */
ngDef(18,'Кожаный щит','Leather Shield','🛡','weapon2',{pDef:47}),
ngDef(19,'Малый щит','Small Shield','🛡','weapon2',{pDef:56}),
ngDef(20,'Баклер','Buckler','🛡','weapon2',{pDef:67}),
ngDef(102,'Круглый щит','Round Shield','🛡','weapon2',{pDef:79}),
ngDef(625,'Костяной щит','Bone Shield','🛡','weapon2',{pDef:90},'bronze'),
ngDef(945,'Скелетный баклер','Skeleton Buckler','🛡','weapon2',{pDef:69}),
ngDef(49042,'Щит ученика',"Apprentice's Shield",'🛡','weapon2',{pDef:68}),
/* нагрудники */
ngDef(21,'Рубаха','Shirt','👕','armor',{pDef:36}),
ngDef(22,'Кожаная рубаха','Leather Shirt','👕','armor',{pDef:43}),
ngDef(23,'Деревянный нагрудник','Wooden Breastplate','🥋','armor',{pDef:47},'wooden'),
ngDef(24,'Костяной нагрудник','Bone Breastplate','🥋','armor',{pDef:50},'bone'),
ngDef(25,'Сборный костяной нагрудник','Piece Bone Breastplate','🥋','armor',{pDef:62},'piece_bone'),
ngDef(26,'Бронзовый нагрудник','Bronze Breastplate','🥋','armor',{pDef:68},'bronze'),
ngDef(27,'Прочная кожаная рубаха','Durable Leather Shirt','👕','armor',{pDef:53},'hard_leather'),
ngDef(1100,'Хлопковая туника','Cotton Tunic','👘','armor',{pDef:21},'cotton'),
ngDef(1101,'Туника преданности','Tunic of Devotion','👘','armor',{pDef:30},'devotion'),
ngDef(1102,'Туника магии','Tunic of Magic','👘','armor',{pDef:34},'magic'),
/* поножи */
ngDef(28,'Штаны','Pants','👖','pants',{pDef:22}),
ngDef(29,'Кожаные штаны','Leather Pants','👖','pants',{pDef:27}),
ngDef(30,'Прочные кожаные штаны','Durable Leather Pants','👖','pants',{pDef:29}),
ngDef(31,'Костяные поножи','Bone Gaiters','👖','pants',{pDef:32},'bone'),
ngDef(32,'Сборные костяные поножи','Piece Bone Gaiters','👖','pants',{pDef:39},'piece_bone'),
ngDef(33,'Прочные кожаные поножи','Durable Leather Gaiters','👖','pants',{pDef:33},'hard_leather'),
ngDef(34,'Бронзовые поножи','Bronze Gaiters','👖','pants',{pDef:43},'bronze'),
ngDef(2386,'Деревянные поножи','Wooden Gaiters','👖','pants',{pDef:29},'wooden'),
ngDef(1103,'Хлопковые чулки','Cotton Stockings','🧦','pants',{pDef:13},'cotton'),
ngDef(1104,'Чулки преданности','Stockings of Devotion','🧦','pants',{pDef:19},'devotion'),
ngDef(1105,'Чулки магии','Stockings of Magic','🧦','pants',{pDef:21},'magic'),
/* обувь */
ngDef(35,'Тканевые туфли','Cloth Shoes','👟','boots',{pDef:9}),
ngDef(36,'Кожаные сандалии','Leather Sandals','🩴','boots',{pDef:9}),
ngDef(37,'Кожаные туфли','Leather Shoes','👞','boots',{pDef:13}),
ngDef(38,'Низкие сапоги','Low Boots','👢','boots',{pDef:15}),
ngDef(39,'Сапоги','Boots','🥾','boots',{pDef:17}),
/* шлемы */
ngDef(41,'Тканевый колпак','Cloth Cap','🧢','helmet',{pDef:13}),
ngDef(42,'Кожаная шапка','Leather Cap','🎩','helmet',{pDef:16}),
ngDef(43,'Деревянный шлем','Wooden Helmet','🪖','helmet',{pDef:19},'wooden'),
ngDef(44,'Кожаный шлем','Leather Helmet','🪖','helmet',{pDef:23},'devotion'),
ngDef(1148,'Прочный кожаный шлем','Durable Leather Helmet','🪖','helmet',{pDef:26},'hard_leather'),
/* перчатки */
ngDef(48,'Короткие перчатки','Short Gloves','🧤','gloves',{pDef:9}),
ngDef(49,'Перчатки','Gloves','🧤','gloves',{pDef:13}),
ngDef(50,'Кожаные перчатки','Leather Gloves','🧤','gloves',{pDef:15}),
ngDef(51,'Наруч','Bracer','🧤','gloves',{pDef:17}),
/* бижутерия */
ngDef(112,'Серьга ученика',"Apprentice's Earring",'💎','earring',{mDef:11}),
ngDef(113,'Серьга мага','Mage Earring','💎','earring',{mDef:13}),
ngDef(114,'Серьга силы','Earring of Strength','💎','earring',{mDef:16}),
ngDef(115,'Серьга мудрости','Earring of Wisdom','💎','earring',{mDef:16}),
ngDef(116,'Магическое кольцо','Magic Ring','💍','ring',{mDef:7}),
ngDef(118,'Магическое ожерелье','Magic Necklace','📿','amulet',{mDef:15})
];
const NG_CATALOG={};
NG_ITEMS.forEach(it=>{NG_CATALOG[it.id]=it});
/* Стартовая экипировка — предметы NG-каталога (старые стартовые вещи удалены) */
const STARTER_ITEMS=[NG_CATALOG.ng_1,NG_CATALOG.ng_41,NG_CATALOG.ng_21,NG_CATALOG.ng_35];
const STARTER_ITEMS_MYSTIC=[NG_CATALOG.ng_6,NG_CATALOG.ng_41,NG_CATALOG.ng_21,NG_CATALOG.ng_35];
function getStarterItems(classId){return classId==='mystic'?STARTER_ITEMS_MYSTIC:STARTER_ITEMS}
const ARENA_BOTS=[
{id:'scarecrow',name:'Тренировочное Чучело',classLabel:'Чучело',level:1,avatar:'🌾',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:70,pAtk:3,pDef:10,critChance:2,critResist:0,
rewardCredits:10,xp:20},
{id:'novice_guard',name:'Новобранец Стражи',classLabel:'Стражник',level:1,avatar:'💂',attackIntervalMs:2000,weaponSound:'blunt_hit',hp:105,pAtk:8,pDef:18,critChance:5,critResist:0,
rewardCredits:25,xp:50},
{id:'shadow_cutthroat',name:'Ловкий Головорез',classLabel:'Головорез',level:2,avatar:'🥷',attackIntervalMs:1500,weaponSound:'dagger_swish',hp:120,pAtk:9,pDef:18,critChance:10,critResist:0,
rewardCredits:45,xp:100}
];
/* Тёмный лес 1–10: hp/pAtk — базовые до множителей архетипа (ARCHETYPES), XP = round(baseXp(ур.) × archetype.xpMult) */
const FOREST_ENEMIES=[
{id:'rat',name:'Серая Крыса',classLabel:'Зверь',level:1,archetype:'normal',trophy:'rat_alpha_fang',avatar:'🐀',attackIntervalMs:2800,weaponSound:'beast_bite',hp:60,pAtk:4,pDef:10,critChance:5,critResist:0,
drops:[{matId:'leather',chance:0.3,min:1,max:1}],
xp:25,rewardCredits:2},
{id:'boar',name:'Дикий Кабан',classLabel:'Зверь',level:2,archetype:'tank',trophy:'boar_trophy_tusk',avatar:'🐗',attackIntervalMs:2200,weaponSound:'beast_bite',hp:76,pAtk:8,pDef:16,critChance:5,critResist:0,
drops:[{matId:'boar_tusk',chance:0.75,min:1,max:2},{matId:'leather',chance:0.6,min:1,max:2}],
xp:42,rewardCredits:5},
{id:'wolf',name:'Серый Волк',classLabel:'Зверь',level:4,archetype:'fast',trophy:'silver_wolf_pelt',avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',hp:100,pAtk:9,pDef:14,critChance:8,critResist:0,
drops:[{matId:'wolf_pelt',chance:0.7,min:1,max:2},{matId:'leather',chance:0.5,min:1,max:2}],
xp:44,rewardCredits:10},
{id:'bear',name:'Бурый Медведь',classLabel:'Зверь',level:6,archetype:'tank',trophy:'bear_trophy_claw',avatar:'🐻',attackIntervalMs:3000,weaponSound:'beast_growl',hp:129,pAtk:18,pDef:20,critChance:8,critResist:0,
drops:[{matId:'bear_claw',chance:0.7,min:1,max:2},{matId:'leather',chance:0.6,min:2,max:3}],
xp:73,rewardCredits:20},
{id:'alpha_wolf',name:'Альфа-волк',classLabel:'Вожак стаи',level:10,archetype:'boss',avatar:'🐺',attackIntervalMs:2500,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:560,pAtk:22,pDef:26,critChance:12,critResist:0,
drops:[
{matId:'alpha_pelt',chance:0.8,min:2,max:4},
{item:NG_CATALOG.ng_68,chance:0.15}
],
xp:1305,rewardCredits:250,
mechanic:{id:'alpha_howl',name:'Яростный вой',icon:'🐺',firstDelayMs:3500,intervalMs:9000,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.4,bonusPct:0.10}}
];
/* Коллекционные трофеи редких элитных мобов леса (приоритет — ещё не собранные) */
const ELITE_TROPHIES=['rat_alpha_fang','boar_trophy_tusk','silver_wolf_pelt','bear_trophy_claw'];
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
const BLACKSMITH_RECIPES=[
{id:'copper_helmet',name:'Медный шлем',icon:'🪖',desc:'Простой шлем.',reqLevel:1,cost:{copper_ore:3},
result:{id:'copper_helmet',name:'Медный шлем',slot:'helmet',icon:'🪖',pDef:4,hp:4}},
{id:'iron_cuirass',name:'Железная кираса',icon:'🥋',desc:'Надёжная кираса.',reqLevel:2,cost:{iron_ore:5},
result:{id:'iron_cuirass',name:'Железная кираса',slot:'armor',icon:'🥋',pDef:10,hp:10}},
{id:'iron_shoulders',name:'Железные наплечники',icon:'🛡',desc:'Наплечники из железа.',reqLevel:2,cost:{iron_ore:3},
result:{id:'iron_shoulders',name:'Железные наплечники',slot:'shoulders',icon:'🛡',pDef:5}},
{id:'mithril_armor',name:'Мифриловый доспех',icon:'🛡',desc:'Прочный доспех.',reqLevel:4,cost:{mithril_ore:5},
result:{id:'mithril_armor',name:'Мифриловый доспех',slot:'armor',icon:'🛡',pDef:16,hp:16}},
{id:'mithril_shoulders',name:'Мифриловые наплечники',icon:'✨',desc:'Лёгкие и прочные.',reqLevel:4,cost:{mithril_ore:3},
result:{id:'mithril_shoulders',name:'Мифриловые наплечники',slot:'shoulders',icon:'✨',pDef:8,hp:4}}
];
const RECIPES=[
{id:'hunter_helmet',name:'Шлем Охотника',icon:'🪖',desc:'Лёгкий шлем.',cost:{wolf_pelt:2,leather:2},
result:{id:'hunter_helmet',name:'Шлем Охотника',slot:'helmet',icon:'🪖',pDef:4,hp:4}},
{id:'leather_shoulders',name:'Кожаные наплечники',icon:'🛡',desc:'Простые наплечники.',cost:{leather:3},
result:{id:'leather_shoulders',name:'Кожаные наплечники',slot:'shoulders',icon:'🛡',pDef:2}},
{id:'wolf_jacket',name:'Волчья куртка',icon:'🥋',desc:'Тёплая куртка.',cost:{wolf_pelt:3,leather:2},
result:{id:'wolf_jacket',name:'Волчья куртка',slot:'armor',icon:'🥋',pDef:7,hp:5}},
{id:'bear_paws',name:'Медвежьи поножи',icon:'👢',desc:'Крепкие поножи.',cost:{bear_claw:2,wolf_pelt:2,leather:2},
result:{id:'bear_paws',name:'Медвежьи поножи',slot:'boots',icon:'👢',pDef:5,hp:6}},
{id:'bracelet_bone',name:'Костяной браслет',icon:'🦴',desc:'1 гнездо.',cost:{leather:3},
result:{id:'bracelet_bone',name:'Костяной браслет',slot:'bracelet',icon:'🦴',sockets:1}},
{id:'talisman_wolf',name:'Талисман Волка',icon:'🐺',desc:'Талисман для браслета.',cost:{wolf_pelt:2,leather:1},
result:{id:'talisman_wolf',name:'Талисман Волка',slot:'talisman',icon:'🐺',pAtk:1.5,critRating:20}},
{id:'talisman_bear',name:'Талисман Медведя',icon:'🐻',desc:'Талисман для браслета.',cost:{bear_claw:2,leather:1},
result:{id:'talisman_bear',name:'Талисман Медведя',slot:'talisman',icon:'🐻',pDef:2,hp:4}}
];
function ngShopPrice(it){
 let sum=(it.pAtk||0)*8+(it.mAtk||0)*8+(it.pDef||0)*6+(it.mDef||0)*6+(it.hp||0)*2+(it.critRating||0)*3+(it.sockets||0)*25;
 return Math.max(20,Math.round(sum));
}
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