/* ============ СТАТЫ (новая система: 7 характеристик, пороги 30/40/50) ============ */
const MAX_LEVEL=50;
/* Опыт для перехода L → L+1 (индекс L-1).
   Ожидаемый темп фарма растёт: XP_PACE_PER_HOUR на 1 ур., ×2 каждые 5 уровней.
   Целевое время: 1→10 ≈ 30 мин, 1→30 ≈ 24 ч, 30→40 ≈ 7 дней, 40→50 ≈ ещё 14 дней
   (итого 1→50 ≈ 22 дня); таблица рассчитана под этот рост XP/ч. */
const XP_PACE_PER_HOUR=30000;
const XP_PACE_GROWTH_LEVELS=5;
const XP_PACE_GROWTH_MULT=2;
const XP_TABLE=[
1670,1910,2200,2530,2900,3330,3830,4400,5050,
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
const SAVE_VERSION=9;
const ZONES={head:'Голова',chest:'Грудь',belly:'Живот',legs:'Ноги'};
const SLOT_NAMES={
helmet:'Шлем',mask:'Маска',crown:'Венец',
armor:'Нагрудник',pants:'Нижние доспехи',gloves:'Перчатки',
boots:'Ботинки',belt:'Пояс',cloak:'Плащ',shoulders:'Наплечники',
weapon1:'Оружие I',weapon2:'Оружие II',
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
const GENDERS={
 male:{id:'male',name:'Мужчина',icon:'♂',avatar:'👨'},
 female:{id:'female',name:'Женщина',icon:'♀',avatar:'👩'}
};
function getGenderAvatar(gender){const g=GENDERS[gender];return g?g.avatar:'👨'}
/* D3-стиль: большой пул пассивок, но в бою работают только выбранные слоты */
const PASSIVE_SLOT_COUNT=3;
const AUTO_POTION_FIGHT_LIMIT=5;
const CLASSES={
 warrior:{
 id:'warrior',name:'Воин',icon:'⚔',
 desc:'Мастер оружия: кровотечения, сокрушение брони и мощные удары.',
 basicAttackId:'w_slash',
 gauge:{id:'rage',name:'Ярость',icon:'🔥',max:100,gainBasic:12,gainSkill:8,gainHit:4},
 ult:{id:'w_execute',name:'Казнь',icon:'💥',desc:'Мощный удар; по цели ниже 30% HP наносит +50% урона.',school:'phys',baseMult:2.8,perLvl:0.05,executeUnderPct:0.3,executeMult:1.5},
 defense:{id:'w_wall',name:'Щитовая стена',icon:'🛡',desc:'Снижает получаемый урон на 70% на 4 с.',cdMs:12000,durationMs:4000,reduction:0.7},
 active:[
 {id:'w_slash',name:'Разрубающий удар',icon:'⚔',type:'attack',baseMult:1.0,perLvl:0.06,cd:0,timeMult:1.0,isBasic:true,desc:'Базовая физическая атака.'},
 {id:'w_bleed',name:'Кровопускание',icon:'🩸',type:'attack',baseMult:1.05,perLvl:0.07,cd:5,timeMult:1.1,dot:{kind:'bleed',basePct:0.18,perLvl:0.02,intervalMs:1000,durationMs:6000},desc:'Атака, вызывающая кровотечение на 6 с.'},
 {id:'w_crush',name:'Сокрушение',icon:'💥',type:'heavy',baseMult:1.65,perLvl:0.10,critBonusPerLvl:1.5,cd:7,timeMult:1.9,desc:'Тяжёлый удар с повышенным шансом крита.'},
 {id:'w_warcry',name:'Боевой клич',icon:'🔥',type:'buff',buffBase:1.6,buffPerLvl:0.06,buffDurationMs:10000,cd:8,timeMult:0.6,desc:'Усиливает следующую атаку.'},
 {id:'w_bloodstrike',name:'Кровавый удар',icon:'🗡',type:'lifesteal_attack',baseMult:1.25,perLvl:0.08,lifestealBase:0.2,lifestealPerLvl:0.02,cd:4,timeMult:1.2,desc:'Атака с вампиризмом.'},
 {id:'w_whirlwind',name:'Вихрь',icon:'🌀',type:'heavy',baseMult:1.3,perLvl:0.08,cd:6,timeMult:1.5,hitsAll:true,desc:'Атакует всех врагов.'},
 {id:'w_guard',name:'Стойка защиты',icon:'🛡',type:'guard',blockBase:0.35,blockPerLvl:0.02,healBase:0.06,healPerLvl:0.015,cd:10,timeMult:1.0,desc:'Блокирует часть урона и лечит.'},
 {id:'w_sunder',name:'Раскол брони',icon:'🔨',type:'attack',baseMult:1.15,perLvl:0.07,cd:8,timeMult:1.3,debuff:{stat:'pDef',basePct:0.2,perLvl:0.015,durationMs:6000},desc:'Снижает физическую защиту цели на 6 с.'}
 ],
 passive:[
 {id:'wp_might',name:'Мощь',icon:'💪',desc:'Ф. атака растёт с уровнем.',pAtkFlatPerLvl:1.5},
 {id:'wp_frenzy',name:'Бешенство',icon:'🔥',desc:'Крит и сопротивление криту растут с уровнем.',critRatingPerLvl:50,critResistPerLvl:2},
 {id:'wp_skin',name:'Толстая кожа',icon:'🛡',desc:'HP и Ф. защита растут с уровнем.',hpPerLvl:3,pDefFlatPerLvl:1.5},
 {id:'wp_blood',name:'Чутьё на кровь',icon:'🩸',desc:'Вампиризм растёт с уровнем.',lifestealPerLvl:0.03},
 {id:'wp_brutal',name:'Жестокость',icon:'🗡',desc:'Мощность физ. умений растёт с уровнем.',physSkillPowerPerLvl:0.03},
 {id:'wp_heavy',name:'Тяжёлая броня',icon:'🪖',desc:'Ф. и М. защита растут с уровнем.',pDefFlatPerLvl:2,mDefFlatPerLvl:1},
 {id:'wp_wall',name:'Стена щитов',icon:'🧱',desc:'Снижение получаемого урона растёт с уровнем.',dmgTakenReductionPerLvl:0.02},
 {id:'wp_pierce',name:'Пробой',icon:'🎯',desc:'Ф. пробивание и крит растут с уровнем.',pPenPerLvl:1.5,critRatingPerLvl:20},
 {id:'wp_endure',name:'Стойкость',icon:'❤️',desc:'Эффект лечения и HP растут с уровнем.',healingEffPerLvl:0.05,hpPerLvl:1},
 {id:'wp_warcry',name:'Голос войны',icon:'📣',desc:'Эффект и длительность баффов растут с уровнем.',buffEffectPerLvl:0.05,buffDurationFlatPerLvl:0.5},
 {id:'wp_fury',name:'Неукротимость',icon:'⚡',desc:'Классовая шкала заряжается быстрее.',gaugeGainPerLvl:0.06},
 {id:'wp_luck',name:'Удачливый',icon:'🍀',desc:'Шанс дропа и заточки растут с уровнем.',dropChancePerLvl:0.05,enchantChancePerLvl:0.03}
 ]
 },
 mystic:{
 id:'mystic',name:'Мистик',icon:'🔮',
 desc:'Повелитель тайных сил: яд, ослабления и магические удары.',
 basicAttackId:'m_bolt',
 gauge:{id:'focus',name:'Поток',icon:'🔮',max:100,gainBasic:12,gainSkill:8,gainHit:4},
 ult:{id:'m_collapse',name:'Коллапс',icon:'🌌',desc:'Мощный магический удар, отравляющий цель на 6 с.',school:'magic',baseMult:2.6,perLvl:0.06,dot:{kind:'poison',basePct:0.22,perLvl:0,intervalMs:1000,durationMs:6000}},
 defense:{id:'m_barrier',name:'Барьер духа',icon:'🔮',desc:'Снижает получаемый урон на 50% на 5 с и лечит 12% HP.',cdMs:12000,durationMs:5000,reduction:0.5,healPct:0.12},
 active:[
 {id:'m_bolt',name:'Магический снаряд',icon:'✨',type:'attack',school:'magic',baseMult:1.0,perLvl:0.06,cd:0,timeMult:1.0,isBasic:true,desc:'Базовая магическая атака.'},
 {id:'m_rift',name:'Разлом',icon:'💫',type:'heavy',school:'magic',baseMult:1.55,perLvl:0.09,critBonusPerLvl:1.5,cd:6,timeMult:1.7,desc:'Мощный магический удар.'},
 {id:'m_toxin',name:'Токсин',icon:'☠️',type:'attack',school:'magic',baseMult:1.0,perLvl:0.06,cd:5,timeMult:1.1,dot:{kind:'poison',basePct:0.2,perLvl:0.025,intervalMs:1000,durationMs:6000},desc:'Атака, отравляющая цель на 6 с.'},
 {id:'m_weaken',name:'Проклятие слабости',icon:'🕸',type:'attack',school:'magic',baseMult:0.9,perLvl:0.05,cd:7,timeMult:1.2,debuff:{stat:'mDef',basePct:0.2,perLvl:0.015,durationMs:6000},desc:'Снижает магическую защиту цели на 6 с.'},
 {id:'m_drain',name:'Похищение жизни',icon:'🧿',type:'lifesteal_attack',school:'magic',baseMult:1.15,perLvl:0.07,lifestealBase:0.25,lifestealPerLvl:0.025,cd:5,timeMult:1.3,desc:'Магическая атака с вампиризмом.'},
 {id:'m_ward',name:'Щит духа',icon:'🛡',type:'guard',school:'magic',blockBase:0.35,blockPerLvl:0.02,healBase:0.08,healPerLvl:0.015,cd:10,timeMult:1.0,desc:'Блокирует часть урона и лечит.'},
 {id:'m_surge',name:'Всплеск силы',icon:'⚡',type:'buff',school:'magic',buffBase:1.7,buffPerLvl:0.06,buffDurationMs:10000,cd:8,timeMult:0.6,desc:'Усиливает следующую атаку.'},
 {id:'m_chain',name:'Цепная вспышка',icon:'🌟',type:'attack',school:'magic',baseMult:1.25,perLvl:0.08,cd:6,timeMult:1.4,hitsAll:true,desc:'Магическая атака по всем врагам.'}
 ],
 passive:[
 {id:'mp_arcana',name:'Тайные знания',icon:'🔮',desc:'М. атака растёт с уровнем.',mAtkFlatPerLvl:1.5},
 {id:'mp_focus',name:'Сосредоточение',icon:'🎯',desc:'Мощность маг. умений растёт с уровнем.',magSkillPowerPerLvl:0.03},
 {id:'mp_flow',name:'Поток силы',icon:'🌀',desc:'Снижение КД маг. умений растёт с уровнем.',magCdRedPerLvl:0.03},
 {id:'mp_venom',name:'Токсичность',icon:'☠️',desc:'Урон периодических эффектов растёт с уровнем.',dotPowerPerLvl:0.06},
 {id:'mp_ward',name:'Щит духа',icon:'🛡',desc:'М. и Ф. защита растут с уровнем.',mDefFlatPerLvl:2,pDefFlatPerLvl:1},
 {id:'mp_vital',name:'Жизненная сила',icon:'❤️',desc:'HP и эффект лечения растут с уровнем.',hpPerLvl:3,healingEffPerLvl:0.03},
 {id:'mp_pen',name:'Пронзание магии',icon:'✨',desc:'М. пробивание растёт с уровнем.',mPenPerLvl:1.5},
 {id:'mp_insight',name:'Озарение',icon:'🌟',desc:'Крит растёт с уровнем.',critRatingPerLvl:50},
 {id:'mp_siphon',name:'Сифон',icon:'🧿',desc:'Вампиризм растёт с уровнем.',lifestealPerLvl:0.025},
 {id:'mp_aegis',name:'Эгида',icon:'🧱',desc:'Снижение получаемого урона растёт с уровнем.',dmgTakenReductionPerLvl:0.02},
 {id:'mp_attune',name:'Настройка',icon:'🔔',desc:'Эффект и длительность баффов растут с уровнем.',buffEffectPerLvl:0.05,buffDurationFlatPerLvl:0.5},
 {id:'mp_fortune',name:'Предвидение',icon:'🍀',desc:'Шанс дропа и заточки растут с уровнем.',dropChancePerLvl:0.05,enchantChancePerLvl:0.03}
 ]
 }
};
/* NG-оружие: только голая Ф. атака, без дополнительных статов. Двуручные мечи: скорость атаки ×0.8 */
const NG_SWORDS={
 low:{id:'ng_sword_low',name:'Двуручный меч новичка',slot:'weapon1',icon:'⚔',pAtk:12,twoHanded:true,speedMult:0.8,grade:'NG',tier:'low',desc:'No-Grade (Low). Ф. атака: +12. Двуручное: скорость атаки ×0.8.'},
 mid:{id:'ng_sword_mid',name:'Двуручный меч стражи',slot:'weapon1',icon:'⚔',pAtk:16,twoHanded:true,speedMult:0.8,grade:'NG',tier:'mid',desc:'No-Grade (Mid). Ф. атака: +16. Двуручное: скорость атаки ×0.8.'},
 top:{id:'ng_sword_top',name:'Двуручный меч мастера',slot:'weapon1',icon:'🗡',pAtk:22,twoHanded:true,speedMult:0.8,grade:'NG',tier:'top',desc:'No-Grade (Top). Ф. атака: +22. Двуручное: скорость атаки ×0.8.'}
};
/* NG-посохи Мистика: голая М. атака, двуручные (скорость ×0.8) */
const NG_STAVES={
 low:{id:'ng_staff_low',name:'Посох новичка',slot:'weapon1',icon:'🪄',mAtk:12,twoHanded:true,speedMult:0.8,grade:'NG',tier:'low',desc:'No-Grade (Low). М. атака: +12. Двуручное: скорость атаки ×0.8.'},
 mid:{id:'ng_staff_mid',name:'Посох ученика',slot:'weapon1',icon:'🪄',mAtk:16,twoHanded:true,speedMult:0.8,grade:'NG',tier:'mid',desc:'No-Grade (Mid). М. атака: +16. Двуручное: скорость атаки ×0.8.'},
 top:{id:'ng_staff_top',name:'Посох мастера',slot:'weapon1',icon:'🪄',mAtk:22,twoHanded:true,speedMult:0.8,grade:'NG',tier:'top',desc:'No-Grade (Top). М. атака: +22. Двуручное: скорость атаки ×0.8.'}
};
const STARTER_ITEMS=[
NG_SWORDS.low,
{id:'helmet_leather',name:'Кожаный капюшон',slot:'helmet',icon:'🪖',armHead:2,dodge:3,desc:'Броня головы: +2, Уворот: +3%'},
{id:'armor_tunic',name:'Стёганый дублет',slot:'armor',icon:'🥋',armChest:3,armBelly:2,hp:6,desc:'Броня: +3/+2, HP: +6'},
{id:'boots_simple',name:'Поношенные сапоги',slot:'boots',icon:'👢',armLegs:2,dodge:4,desc:'Броня ног: +2, Уворот: +4%'}
];
const STARTER_ITEMS_MYSTIC=[
NG_STAVES.low,
{id:'helmet_leather',name:'Кожаный капюшон',slot:'helmet',icon:'🪖',armHead:2,dodge:3,desc:'Броня головы: +2, Уворот: +3%'},
{id:'armor_tunic',name:'Стёганый дублет',slot:'armor',icon:'🥋',armChest:3,armBelly:2,hp:6,desc:'Броня: +3/+2, HP: +6'},
{id:'boots_simple',name:'Поношенные сапоги',slot:'boots',icon:'👢',armLegs:2,dodge:4,desc:'Броня ног: +2, Уворот: +4%'}
];
function getStarterItems(classId){return classId==='mystic'?STARTER_ITEMS_MYSTIC:STARTER_ITEMS}
const ARENA_BOTS=[
{id:'scarecrow',name:'Тренировочное Чучело',classLabel:'Чучело',level:1,avatar:'🌾',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:70,pAtk:3,pDef:10,critChance:2,critResist:0,
rewardCredits:10,xp:20},
{id:'novice_guard',name:'Новобранец Стражи',classLabel:'Стражник',level:1,avatar:'💂',attackIntervalMs:2000,weaponSound:'blunt_hit',hp:105,pAtk:8,pDef:18,critChance:5,critResist:0,
rewardCredits:25,xp:50},
{id:'shadow_cutthroat',name:'Ловкий Головорез',classLabel:'Головорез',level:2,avatar:'🥷',attackIntervalMs:1500,weaponSound:'dagger_swish',hp:120,pAtk:9,pDef:18,critChance:10,critResist:0,
rewardCredits:45,xp:100}
];
const FOREST_ENEMIES=[
{id:'rat',name:'Серая Крыса',classLabel:'Зверь',level:1,avatar:'🐀',attackIntervalMs:2800,weaponSound:'beast_bite',hp:60,pAtk:4,pDef:10,critChance:5,critResist:0,
drops:[{matId:'leather',chance:0.3,min:1,max:1}],
xp:25,rewardCredits:2},
{id:'boar',name:'Дикий Кабан',classLabel:'Зверь',level:1,avatar:'🐗',attackIntervalMs:2000,weaponSound:'beast_bite',hp:90,pAtk:7,pDef:16,critChance:5,critResist:0,
drops:[{matId:'boar_tusk',chance:0.75,min:1,max:2},{matId:'leather',chance:0.6,min:1,max:2}],
xp:80,rewardCredits:5},
{id:'wolf',name:'Серый Волк',classLabel:'Зверь',level:2,avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',hp:95,pAtk:8,pDef:15,critChance:8,critResist:0,
drops:[{matId:'wolf_pelt',chance:0.7,min:1,max:2},{matId:'leather',chance:0.5,min:1,max:2}],
xp:150,rewardCredits:10},
{id:'bear',name:'Бурый Медведь',classLabel:'Зверь',level:3,avatar:'🐻',attackIntervalMs:3000,weaponSound:'beast_growl',hp:220,pAtk:17,pDef:22,critChance:8,critResist:0,
drops:[{matId:'bear_claw',chance:0.7,min:1,max:2},{matId:'leather',chance:0.6,min:2,max:3}],
xp:300,rewardCredits:20},
{id:'young_dragon',name:'Молодой Дракон',classLabel:'Дракон',level:5,avatar:'🐉',attackIntervalMs:2500,isBoss:true,weaponSound:'beast_growl',hp:320,pAtk:16,pDef:24,critChance:12,critResist:0,
drops:[
{matId:'dragon_scale',chance:0.8,min:2,max:4},
{item:NG_SWORDS.top,chance:0.15}
],
xp:800,rewardCredits:200}
];
const MATERIALS={
boar_tusk:{name:'Кабаний клык',icon:'🦷',desc:'Острый клык.',sellPrice:25},
wolf_pelt:{name:'Волчья шкура',icon:'🐺',desc:'Прочная шкура.',sellPrice:35},
bear_claw:{name:'Медвежий коготь',icon:'🐾',desc:'Крепкий коготь.',sellPrice:55},
leather:{name:'Кожа',icon:'🟫',desc:'Выделанная кожа.',sellPrice:15},
dragon_scale:{name:'Драконья чешуя',icon:'🐲',desc:'Чешуя дракона.',sellPrice:100},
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
{id:'ng_sword_top_recipe',name:'Двуручный меч мастера',icon:'🗡',desc:'Top NG двуручный меч.',reqLevel:2,cost:{iron_ore:5,copper_ore:3},
result:NG_SWORDS.top},
{id:'ng_staff_top_recipe',name:'Посох мастера',icon:'🪄',desc:'Top NG посох.',reqLevel:2,cost:{iron_ore:5,copper_ore:3},
result:NG_STAVES.top},
{id:'copper_helmet',name:'Медный шлем',icon:'🪖',desc:'Простой шлем.',reqLevel:1,cost:{copper_ore:3},
result:{id:'copper_helmet',name:'Медный шлем',slot:'helmet',icon:'🪖',armHead:4,hp:4,desc:'Броня головы: +4'}},
{id:'iron_cuirass',name:'Железная кираса',icon:'🥋',desc:'Надёжная кираса.',reqLevel:2,cost:{iron_ore:5},
result:{id:'iron_cuirass',name:'Железная кираса',slot:'armor',icon:'🥋',armChest:6,armBelly:4,hp:10,desc:'Броня: +6/+4'}},
{id:'iron_shoulders',name:'Железные наплечники',icon:'🛡',desc:'Наплечники из железа.',reqLevel:2,cost:{iron_ore:3},
result:{id:'iron_shoulders',name:'Железные наплечники',slot:'shoulders',icon:'🛡',armChest:3,armBelly:2,desc:'Броня: +3/+2'}},
{id:'mithril_armor',name:'Мифриловый доспех',icon:'🛡',desc:'Прочный доспех.',reqLevel:4,cost:{mithril_ore:5},
result:{id:'mithril_armor',name:'Мифриловый доспех',slot:'armor',icon:'🛡',armChest:9,armBelly:7,hp:16,dodge:4,desc:'Броня: +9/+7, Уворот: +4%'}},
{id:'mithril_shoulders',name:'Мифриловые наплечники',icon:'✨',desc:'Лёгкие и прочные.',reqLevel:4,cost:{mithril_ore:3},
result:{id:'mithril_shoulders',name:'Мифриловые наплечники',slot:'shoulders',icon:'✨',armChest:5,armBelly:3,hp:4,desc:'Броня: +5/+3, HP: +4'}}
];
const RECIPES=[
{id:'hunter_helmet',name:'Шлем Охотника',icon:'🪖',desc:'Лёгкий шлем.',cost:{wolf_pelt:2,leather:2},
result:{id:'hunter_helmet',name:'Шлем Охотника',slot:'helmet',icon:'🪖',armHead:4,dodge:5,hp:4,desc:'Броня: +4, Уворот: +5%'}},
{id:'leather_shoulders',name:'Кожаные наплечники',icon:'🛡',desc:'Простые наплечники.',cost:{leather:3},
result:{id:'leather_shoulders',name:'Кожаные наплечники',slot:'shoulders',icon:'🛡',armChest:1,armBelly:1,desc:'Броня: +1/+1'}},
{id:'wolf_jacket',name:'Волчья куртка',icon:'🥋',desc:'Тёплая куртка.',cost:{wolf_pelt:3,leather:2},
result:{id:'wolf_jacket',name:'Волчья куртка',slot:'armor',icon:'🥋',armChest:4,armBelly:3,dodge:4,hp:5,desc:'Броня: +4/+3'}},
{id:'bear_paws',name:'Медвежьи поножи',icon:'👢',desc:'Крепкие поножи.',cost:{bear_claw:2,wolf_pelt:2,leather:2},
result:{id:'bear_paws',name:'Медвежьи поножи',slot:'boots',icon:'👢',armLegs:5,hp:6,desc:'Броня ног: +5'}},
{id:'bracelet_bone',name:'Костяной браслет',icon:'🦴',desc:'1 гнездо.',cost:{leather:3},
result:{id:'bracelet_bone',name:'Костяной браслет',slot:'bracelet',icon:'🦴',sockets:1,desc:'Браслет под 1 талисман.'}},
{id:'talisman_wolf',name:'Талисман Волка',icon:'🐺',desc:'Талисман для браслета.',cost:{wolf_pelt:2,leather:1},
result:{id:'talisman_wolf',name:'Талисман Волка',slot:'talisman',icon:'🐺',dmgMin:1,dmgMax:2,crit:2,desc:'Урон: +1..+2, Крит: +2%'}},
{id:'talisman_bear',name:'Талисман Медведя',icon:'🐻',desc:'Талисман для браслета.',cost:{bear_claw:2,leather:1},
result:{id:'talisman_bear',name:'Талисман Медведя',slot:'talisman',icon:'🐻',hp:4,armChest:1,armBelly:1,desc:'HP: +4, Броня: +1/+1'}}
];
const SHOP_ITEMS=[
{id:'buy_potion',name:'Настойка лекаря',icon:'🧪',price:20,type:'item',desc:'Восстанавливает 25 HP.',
item:{id:'heal_potion',name:'Настойка лекаря',slot:'consumable',icon:'🧪',heal:25,desc:'Восстанавливает 25 HP.'}},
{id:'buy_ng_sword_mid',name:'Двуручный меч стражи',icon:'⚔',price:120,type:'item',desc:'No-Grade (Mid). Ф. атака: +16. Двуручное: скорость атаки ×0.8.',
item:NG_SWORDS.mid},
{id:'buy_ng_staff_mid',name:'Посох ученика',icon:'🪄',price:120,type:'item',desc:'No-Grade (Mid). М. атака: +16. Двуручное: скорость атаки ×0.8.',
item:NG_STAVES.mid},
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
scroll:{id:'scroll',name:'📜 Поиски Древнего свитка',desc:'Победи любого противника.',reward:{credits:100,statPoints:3}},
materials:{id:'materials',name:'🦷 Поставка материалов',desc:'Принеси 5 клыков и 3 шкуры.',reward:{credits:150,skillPoints:2},cost:{boar_tusk:5,wolf_pelt:3}},
dragon:{id:'dragon',name:'🐉 Покоритель дракона',desc:'Победи Молодого Дракона.',reward:{credits:300,statPoints:5}}
};