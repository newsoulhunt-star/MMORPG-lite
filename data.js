/* ============ СТАТЫ (новая система: 7 характеристик, пороги 30/40/50) ============ */
const MAX_LEVEL=50;
const STAT_KEYS=['str','agi','end','int','wis','spr','luk'];
const CREATION_MIN_STAT=3;
const BASE_PARAMS={
 pAtk:5,mAtk:5,pDef:10,mDef:10,atkSpd:30,castSpd:30,
 maxHp:20,hpRegen:0.5, /* 0.5 HP/сек = 1 HP каждые 2 секунды */
 critRate:50,critPower:150 /* 50 рейтинга = 5.0%, 150 = множитель ×1.5 */
};
const STAT_DEFS={
 str:{name:'Сила',short:'STR',icon:'💪',perPoint:'+1% Ф. атаки',breakpoints:[
  {value:30,text:'+10% Ф. атаки'},
  {value:40,text:'+10% мощности физ. умений'},
  {value:50,text:'+10% прямого физ. пробивания'}
 ]},
 agi:{name:'Ловкость',short:'AGI',icon:'💨',perPoint:'+1% скорости атаки',breakpoints:[
  {value:30,text:'+10% скорости атаки'},
  {value:40,text:'−10% КД физ. умений'},
  {value:50,text:'+10% шанс дабл-атаки на физ. умения'}
 ]},
 end:{name:'Выносливость',short:'END',icon:'❤️',perPoint:'+1% макс. HP и +1% Ф. защиты',breakpoints:[
  {value:30,text:'+10% Ф. защиты'},
  {value:40,text:'+10% эффективности лечения'},
  {value:50,text:'+10% макс. HP'}
 ]},
 int:{name:'Интеллект',short:'INT',icon:'🔮',perPoint:'+1% М. атаки',breakpoints:[
  {value:30,text:'+10% М. атаки'},
  {value:40,text:'+10% мощности маг. умений'},
  {value:50,text:'+10% прямого маг. пробивания'}
 ]},
 wis:{name:'Мудрость',short:'WIS',icon:'✨',perPoint:'+1% скорости каста',breakpoints:[
  {value:30,text:'+10% скорости каста'},
  {value:40,text:'−10% КД маг. умений'},
  {value:50,text:'+10% шанс двойного срабатывания маг. умений'}
 ]},
 spr:{name:'Дух',short:'SPR',icon:'🕊',perPoint:'+1% М. защиты и длительности баффов',breakpoints:[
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
const SAVE_VERSION=6;
const ZONES={head:'Голова',chest:'Грудь',belly:'Живот',legs:'Ноги'};
const SLOT_NAMES={
helmet:'Шлем',mask:'Маска',crown:'Венец',
armor:'Нагрудник',pants:'Нижние доспехи',gloves:'Перчатки',
boots:'Ботинки',belt:'Пояс',cloak:'Плащ',shoulders:'Наплечники',
weapon1:'Оружие I',weapon2:'Щит / Оружие II',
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
const CLASSES={
knight:{
id:'knight',name:'Рыцарь',icon:'🛡',
desc:'Танк с мечом и щитом.',
basicAttackId:'k_attack',
active:[
{id:'k_attack',name:'Удар мечом',icon:'⚔',type:'attack',baseMult:1.0,perLvl:0.06,cd:0,timeMult:1.0,isBasic:true,desc:'Обычный удар.'},
{id:'k_block',name:'Блок щитом',icon:'🛡',type:'block',blockBase:0.5,blockPerLvl:0.02,cd:0,timeMult:0.8,desc:'Защитная стойка.'},
{id:'k_bash',name:'Сокрушающий удар',icon:'💥',type:'heavy',baseMult:1.5,perLvl:0.09,cd:6,timeMult:2.0,desc:'Тяжёлый удар.'},
{id:'k_guard',name:'Защитная стойка',icon:'🛡',type:'guard',blockBase:0.4,blockPerLvl:0.02,healBase:0.08,healPerLvl:0.015,cd:4,timeMult:1.2,desc:'Блок + лечение.'}
],
passive:[
{id:'kp_armor',name:'Тяжёлая броня',icon:'🛡',desc:'Броня: +0.5 за ур.'},
{id:'kp_vit',name:'Крепкое здоровье',icon:'❤️',desc:'Макс. HP: +4 за ур.'},
{id:'kp_wall',name:'Стена щитов',icon:'🧱',desc:'Сниж. урона: +2% за ур.'},
{id:'kp_ret',name:'Возмездие',icon:'⚔',desc:'Крит/антикрит: +1% за ур.'}
]
},
archer:{
id:'archer',name:'Лучник',icon:'🏹',
desc:'Дальний боец.',
basicAttackId:'a_shot',
active:[
{id:'a_shot',name:'Выстрел',icon:'🏹',type:'attack',baseMult:1.0,perLvl:0.07,cd:0,timeMult:1.0,isBasic:true,desc:'Обычный выстрел.'},
{id:'a_aimed',name:'Прицельный',icon:'🎯',type:'heavy',baseMult:1.4,perLvl:0.09,critBonusPerLvl:1.5,cd:6,timeMult:2.0,desc:'Мощный выстрел.'},
{id:'a_dodge',name:'Уклонение',icon:'💨',type:'evade',blockBase:0.5,blockPerLvl:0.02,cd:0,timeMult:0.8,desc:'Уклонение.'},
{id:'a_volley',name:'Залп',icon:'🏹',type:'attack',baseMult:1.3,perLvl:0.08,critBonusPerLvl:1,cd:4,timeMult:1.4,desc:'Серия выстрелов.'}
],
passive:[
{id:'ap_precision',name:'Точность',icon:'🎯',desc:'Крит: +2% за ур.'},
{id:'ap_evasion',name:'Ловкость',icon:'💨',desc:'Уворот: +2% за ур.'},
{id:'ap_hawk',name:'Глаз ястреба',icon:'👁',desc:'Антиуворот: +1.5% за ур.'},
{id:'ap_nimble',name:'Проворство',icon:'⚡',desc:'Уворот и урон за ур.'}
]
},
berserker:{
id:'berserker',name:'Берсерк',icon:'🪓',
desc:'Воин с двуручником.',
basicAttackId:'b_cleave',
active:[
{id:'b_cleave',name:'Рассекающий',icon:'🪓',type:'attack',baseMult:1.1,perLvl:0.07,cd:0,timeMult:1.0,isBasic:true,desc:'Широкий удар.'},
{id:'b_rage',name:'Ярость',icon:'🔥',type:'buff',buffBase:1.5,buffPerLvl:0.05,cd:8,timeMult:0.8,desc:'Усиливает след. атаку.'},
{id:'b_heavy',name:'Тяжёлый удар',icon:'💥',type:'heavy',baseMult:1.7,perLvl:0.1,cd:6,timeMult:2.2,desc:'Сокрушительный удар.'},
{id:'b_blood',name:'Кровожадность',icon:'🩸',type:'lifesteal_attack',baseMult:1.15,perLvl:0.07,lifestealBase:0.2,lifestealPerLvl:0.03,cd:4,timeMult:1.4,desc:'Атака с вампиризмом.'}
],
passive:[
{id:'bp_might',name:'Мощь',icon:'💪',desc:'Урон за ур.'},
{id:'bp_frenzy',name:'Бешенство',icon:'🔥',desc:'Крит/антикрит за ур.'},
{id:'bp_skin',name:'Толстая кожа',icon:'🛡',desc:'HP и броня за ур.'},
{id:'bp_blood',name:'Чутьё на кровь',icon:'🩸',desc:'Вампиризм: +3% за ур.'}
]
}
};
const STARTER_ITEMS=[
{id:'sword_rusty',name:'Ржавый клинок',slot:'weapon1',icon:'🗡',dmgMin:2,dmgMax:4,crit:3,speedMult:1.0,desc:'Урон: +2..+4, Крит: +3%.'},
{id:'shield_wood',name:'Деревянный щит',slot:'weapon2',icon:'🛡',armChest:2,armBelly:2,acrit:4,desc:'Броня: +2/+2, Антикрит: +4%'},
{id:'helmet_leather',name:'Кожаный капюшон',slot:'helmet',icon:'🪖',armHead:2,dodge:3,desc:'Броня головы: +2, Уворот: +3%'},
{id:'armor_tunic',name:'Стёганый дублет',slot:'armor',icon:'🥋',armChest:3,armBelly:2,hp:6,desc:'Броня: +3/+2, HP: +6'},
{id:'boots_simple',name:'Поношенные сапоги',slot:'boots',icon:'👢',armLegs:2,dodge:4,desc:'Броня ног: +2, Уворот: +4%'}
];
const ARENA_BOTS=[
{id:'scarecrow',name:'Тренировочное Чучело',classLabel:'Чучело',level:1,avatar:'🌾',attackIntervalMs:3000,weaponSound:'blunt_hit',
stats:{str:2,agi:1,int:1,end:3},bonus:{hp:0,dmgMin:0,dmgMax:1,crit:2,acrit:0,dodge:2,adodge:0,armor:{head:0,chest:1,belly:1,legs:0}},
rewardCredits:10,xp:20},
{id:'novice_guard',name:'Новобранец Стражи',classLabel:'Стражник',level:1,avatar:'💂',attackIntervalMs:2000,weaponSound:'blunt_hit',
stats:{str:5,agi:4,int:4,end:5},bonus:{hp:4,dmgMin:1,dmgMax:3,crit:4,acrit:3,dodge:4,adodge:3,armor:{head:1,chest:2,belly:2,legs:1}},
rewardCredits:25,xp:50},
{id:'shadow_cutthroat',name:'Ловкий Головорез',classLabel:'Головорез',level:2,avatar:'🥷',attackIntervalMs:1800,weaponSound:'dagger_swish',
stats:{str:5,agi:8,int:7,end:5},bonus:{hp:6,dmgMin:2,dmgMax:4,crit:8,acrit:4,dodge:10,adodge:6,armor:{head:1,chest:2,belly:1,legs:2}},
rewardCredits:45,xp:100}
];
const FOREST_ENEMIES=[
{id:'rat',name:'Серая Крыса',classLabel:'Зверь',level:1,avatar:'🐀',attackIntervalMs:2800,weaponSound:'beast_bite',
stats:{str:1,agi:2,int:1,end:1},bonus:{hp:0,dmgMin:0,dmgMax:1,crit:0,acrit:0,dodge:0,adodge:0,armor:{head:0,chest:0,belly:0,legs:0}},
drops:[{matId:'leather',chance:0.3,min:1,max:1}],
xp:25,rewardCredits:2},
{id:'boar',name:'Дикий Кабан',classLabel:'Зверь',level:1,avatar:'🐗',attackIntervalMs:2000,weaponSound:'beast_bite',
stats:{str:5,agi:3,int:1,end:4},bonus:{hp:5,dmgMin:1,dmgMax:3,crit:3,acrit:2,dodge:2,adodge:2,armor:{head:1,chest:2,belly:2,legs:1}},
drops:[{matId:'boar_tusk',chance:0.75,min:1,max:2},{matId:'leather',chance:0.6,min:1,max:2}],
xp:80,rewardCredits:5},
{id:'wolf',name:'Серый Волк',classLabel:'Зверь',level:2,avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',
stats:{str:4,agi:7,int:4,end:4},bonus:{hp:4,dmgMin:1,dmgMax:3,crit:6,acrit:3,dodge:9,adodge:5,armor:{head:1,chest:1,belly:1,legs:2}},
drops:[{matId:'wolf_pelt',chance:0.7,min:1,max:2},{matId:'leather',chance:0.5,min:1,max:2}],
xp:150,rewardCredits:10},
{id:'bear',name:'Бурый Медведь',classLabel:'Зверь',level:3,avatar:'🐻',attackIntervalMs:3000,weaponSound:'beast_growl',
stats:{str:8,agi:3,int:2,end:7},bonus:{hp:14,dmgMin:2,dmgMax:4,crit:5,acrit:5,dodge:3,adodge:4,armor:{head:2,chest:3,belly:3,legs:2}},
drops:[{matId:'bear_claw',chance:0.7,min:1,max:2},{matId:'leather',chance:0.6,min:2,max:3}],
xp:300,rewardCredits:20},
{id:'young_dragon',name:'Молодой Дракон',classLabel:'Дракон',level:5,avatar:'🐉',attackIntervalMs:2500,isBoss:true,weaponSound:'beast_growl',
stats:{str:12,agi:6,int:8,end:10},
bonus:{hp:30,dmgMin:4,dmgMax:8,crit:10,acrit:6,dodge:6,adodge:4,armor:{head:3,chest:4,belly:4,legs:3}},
drops:[
{matId:'dragon_scale',chance:0.8,min:2,max:4},
{item:{id:'dragon_flame_blade',name:'Клинок драконьего пламени',slot:'weapon1',icon:'🔥',dmgMin:12,dmgMax:20,crit:15,speedMult:1.0,desc:'Урон: +12..+20, Крит: +15%.'},chance:0.25}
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
{id:'copper_sword',name:'Медный меч',icon:'🗡',desc:'Простой меч.',reqLevel:1,cost:{copper_ore:3},
result:{id:'copper_sword',name:'Медный меч',slot:'weapon1',icon:'🗡',dmgMin:4,dmgMax:7,crit:4,speedMult:1.0,desc:'Урон: +4..+7'}},
{id:'copper_helmet',name:'Медный шлем',icon:'🪖',desc:'Простой шлем.',reqLevel:1,cost:{copper_ore:3},
result:{id:'copper_helmet',name:'Медный шлем',slot:'helmet',icon:'🪖',armHead:4,hp:4,desc:'Броня головы: +4'}},
{id:'iron_sword',name:'Железный меч',icon:'⚔',desc:'Крепкий меч.',reqLevel:2,cost:{iron_ore:4},
result:{id:'iron_sword',name:'Железный меч',slot:'weapon1',icon:'⚔',dmgMin:7,dmgMax:12,crit:6,speedMult:1.0,desc:'Урон: +7..+12'}},
{id:'iron_cuirass',name:'Железная кираса',icon:'🥋',desc:'Надёжная кираса.',reqLevel:2,cost:{iron_ore:5},
result:{id:'iron_cuirass',name:'Железная кираса',slot:'armor',icon:'🥋',armChest:6,armBelly:4,hp:10,desc:'Броня: +6/+4'}},
{id:'iron_shoulders',name:'Железные наплечники',icon:'🛡',desc:'Наплечники из железа.',reqLevel:2,cost:{iron_ore:3},
result:{id:'iron_shoulders',name:'Железные наплечники',slot:'shoulders',icon:'🛡',armChest:3,armBelly:2,desc:'Броня: +3/+2'}},
{id:'mithril_blade',name:'Мифриловый клинок',icon:'✨',desc:'Смертоносный клинок.',reqLevel:4,cost:{mithril_ore:4},
result:{id:'mithril_blade',name:'Мифриловый клинок',slot:'weapon1',icon:'✨',dmgMin:12,dmgMax:20,crit:10,speedMult:1.1,desc:'Урон: +12..+20'}},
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
{id:'boar_fang_blade',name:'Клинок из клыков',icon:'🗡',desc:'Острый клинок.',cost:{boar_tusk:4,leather:2},
result:{id:'boar_fang_blade',name:'Клинок из клыков',slot:'weapon1',icon:'🗡',dmgMin:3,dmgMax:6,crit:5,speedMult:1.1,desc:'Урон: +3..+6'}},
{id:'wolf_jacket',name:'Волчья куртка',icon:'🥋',desc:'Тёплая куртка.',cost:{wolf_pelt:3,leather:2},
result:{id:'wolf_jacket',name:'Волчья куртка',slot:'armor',icon:'🥋',armChest:4,armBelly:3,dodge:4,hp:5,desc:'Броня: +4/+3'}},
{id:'bear_paws',name:'Медвежьи поножи',icon:'👢',desc:'Крепкие поножи.',cost:{bear_claw:2,wolf_pelt:2,leather:2},
result:{id:'bear_paws',name:'Медвежьи поножи',slot:'boots',icon:'👢',armLegs:5,hp:6,desc:'Броня ног: +5'}},
{id:'bear_shield',name:'Медвежий щит',icon:'🛡',desc:'Щит из шкуры.',cost:{bear_claw:3,leather:3},
result:{id:'bear_shield',name:'Медвежий щит',slot:'weapon2',icon:'🛡',armChest:4,armBelly:4,acrit:6,hp:5,desc:'Броня: +4/+4'}},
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
{id:'buy_iron_sword',name:'Железный меч',icon:'⚔',price:65,type:'item',desc:'Урон: +4..+7.',
item:{id:'iron_sword',name:'Железный меч',slot:'weapon1',icon:'⚔',dmgMin:4,dmgMax:7,crit:5,speedMult:1.0,desc:'Урон: +4..+7'}},
{id:'buy_dagger',name:'Кинжал',icon:'🔪',price:45,type:'item',desc:'Быстрый, но слабый.',
item:{id:'dagger_common',name:'Кинжал',slot:'weapon1',icon:'🔪',dmgMin:1,dmgMax:3,crit:6,speedMult:1.4,desc:'Урон: +1..+3, Скорость 1.4'}},
{id:'buy_greataxe',name:'Секира',icon:'🪓',price:80,type:'item',desc:'Двуручное, сильное.',
item:{id:'greataxe_common',name:'Секира',slot:'weapon1',icon:'🪓',dmgMin:8,dmgMax:14,crit:5,speedMult:0.7,twoHanded:true,desc:'Урон: +8..+14. Двуручное'}},
{id:'buy_steel_shield',name:'Крепкий щит',icon:'🛡',price:55,type:'item',desc:'Броня: +3/+3.',
item:{id:'steel_shield',name:'Крепкий щит',slot:'weapon2',icon:'🛡',armChest:3,armBelly:3,acrit:5,desc:'Броня: +3/+3'}},
{id:'buy_boar_tusk',name:'Кабаний клык',icon:'🦷',price:25,type:'material',matId:'boar_tusk',desc:'Материал.'},
{id:'buy_wolf_pelt',name:'Волчья шкура',icon:'🐺',price:35,type:'material',matId:'wolf_pelt',desc:'Материал.'},
{id:'buy_bear_claw',name:'Медвежий коготь',icon:'🐾',price:55,type:'material',matId:'bear_claw',desc:'Материал.'},
{id:'buy_leather',name:'Кожа',icon:'🟫',price:15,type:'material',matId:'leather',desc:'Материал.'}
];
const ALLY_TEMPLATE={
id:'ally_merc',name:'Наёмник',classLabel:'Рыцарь',level:1,avatar:'🧑‍🌾',attackIntervalMs:2000,weaponSound:'sword_swish',
stats:{str:4,agi:3,int:2,end:4},
bonus:{hp:6,dmgMin:1,dmgMax:2,crit:2,acrit:2,dodge:2,adodge:1,armor:{head:1,chest:2,belly:2,legs:1}}
};
const QUESTS={
scroll:{id:'scroll',name:'📜 Поиски Древнего свитка',desc:'Победи любого противника.',reward:{credits:100,statPoints:3}},
materials:{id:'materials',name:'🦷 Поставка материалов',desc:'Принеси 5 клыков и 3 шкуры.',reward:{credits:150,skillPoints:2},cost:{boar_tusk:5,wolf_pelt:3}},
dragon:{id:'dragon',name:'🐉 Покоритель дракона',desc:'Победи Молодого Дракона.',reward:{credits:300,statPoints:5}}
};