/* ============ СТАТЫ (новая система: 7 характеристик, пороги 30/40/50) ============ */
const MAX_LEVEL=50;
/* Опыт для перехода L → L+1 (индекс L-1).
   Ранний старт: 1→10 = 9 315 XP (1→2 = 150 XP = 6 крыс по 25).
   После 10 ур. цена плавно растёт рекурсивно: round(предыдущая × 1.28 / 100) × 100 — без «стены» 10→11.
   Темп фарма: XP_PACE_PER_HOUR на 1 ур., ×2 каждые 5 уровней (множитель растёт вместе с XP мобов).
   Итог: 10→30 ≈ 1 583 815 XP (≈?), 30→40 = 17 133 900 XP, 40→50 = 202 276 200 XP, весь путь 1→50 = 220 993 915 XP (~20,1 ч). */
const XP_PACE_PER_HOUR=30000;
const XP_PACE_GROWTH_LEVELS=5;
const XP_PACE_GROWTH_MULT=2;
const XP_TABLE=[
150,270,420,600,825,1125,1500,1950,2475,3200,4100,5200,6700,8600,11000,14100,18000,23000,29400,37600,
48100,61600,78800,100900,129200,165400,211700,271000,346900,444000,568300,727400,931100,1191800,1525500,
1952600,2499300,3199100,4094800,5241300,6708900,8587400,10991900,14069600,18009100,23051600,29506000,37767700,48342700
];
const STAT_KEYS=['str','agi','end','int','wis','spr','luk'];
const CREATION_MIN_STAT=3;
const BASE_PARAMS={
 pAtk:5,mAtk:5,pDef:10,mDef:10,atkSpd:30,castSpd:30,
 maxHp:100,hpRegen:0.5, /* 0.5 HP/сек = 1 HP каждые 2 секунды */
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
const SAVE_VERSION=11;
/* ============ ЗАТОЧКА (ENCHANT) ============ */
const ENCHANT_MAX=10;
const ENCHANT_SAFE_GRADES=['NG','D','C'];
const ENCHANT_RISKY_GRADES=['B','A'];
const ENCHANT_DESTROY_FROM=4; /* попытка на +4 и выше у B/A разрушает предмет при провале */
/* Шансы успеха по целевому уровню заточки (+1…+10); +1…+3 всегда 100% */
const ENCHANT_CHANCES={
 weapon:{1:100,2:100,3:100,4:70,5:70,6:65,7:60,8:50,9:40,10:30},
 armor:{1:100,2:100,3:100,4:65,5:55,6:45,7:35,8:25,9:18,10:12},
 jewelry:{1:100,2:100,3:100,4:65,5:55,6:45,7:35,8:25,9:18,10:12}
};
const ENCHANT_WEAPON_STEP={NG:1,D:2,C:3,B:4,A:5};
const ENCHANT_TWO_HANDED_MULT=1.2;
const ENCHANT_ARMOR_BASE_STEP=1;
const ENCHANT_ARMOR_HIGH_STEP=3;
const ENCHANT_CRYSTAL_GRADES=['B','A']; /* кристаллы получают только B/A при разрушении */
/* Пороговые пассивные бонусы +4…+10: C/D — низкий ряд, B/A — высокий; NG только базовый прирост */
const ENCHANT_BONUSES={
 weapon:{
  CD:{4:{critPowerPct:0.02},5:{pAtkPct:0.02,mAtkPct:0.02},6:{critRating:20},7:{atkSpdPct:0.03,castSpdPct:0.03},8:{pveDmgPct:0.03},9:{critPowerPct:0.04},10:{pveDmgPct:0.05}},
  BA:{4:{critPowerPct:0.04},5:{pAtkPct:0.03,mAtkPct:0.03},6:{critRating:30},7:{atkSpdPct:0.05,castSpdPct:0.05},8:{pveDmgPct:0.05},9:{critPowerPct:0.06},10:{str:1,agi:1,end:1,int:1,wis:1,spr:1,luk:1}}
 },
 armor:{
  CD:{4:{hp:30},5:{hp:50,maxMp:20},6:{hp:80},7:{critDmgTakenReduction:0.02},8:{hp:120,evasion:0.01},9:{critDmgTakenReduction:0.03},10:{hp:200,pveDmgTakenReduction:0.02}},
  BA:{4:{hp:60},5:{hp:100,maxMp:40},6:{hp:150,pDefPct:0.01},7:{critDmgTakenReduction:0.03},8:{hp:250,evasion:0.02},9:{critDmgTakenReduction:0.04},10:{hp:400,pveDmgTakenReduction:0.03}}
 },
 jewelry:{
  CD:{4:{maxMp:20},5:{mDefPct:0.02},6:{healingEff:0.05},7:{debuffResist:0.03},8:{critRating:15},9:{critPowerPct:0.03},10:{pveDmgPct:0.02,hp:100}},
  BA:{4:{maxMp:40},5:{mDefPct:0.03},6:{healingEff:0.08},7:{debuffResist:0.05},8:{critRating:25},9:{critPowerPct:0.05},10:{pveDmgPct:0.04,hp:200}}
 }
};
const BASE_MAX_MP=20;
const BASE_MP_REGEN=0.25;
/* Единая блестящая монетка (CSS-иконка) для золота во всех интерфейсах */
const COIN_ICON='<span class="coin-icon" aria-hidden="true"></span>';
const SLOT_NAMES={
helmet:'Шлем',mask:'Маска',crown:'Венец',
armor:'Нагрудник',pants:'Нижние доспехи',gloves:'Перчатки',
boots:'Ботинки',belt:'Пояс',cloak:'Плащ',shoulders:'Наплечники',
weapon1:'Оружие I',weapon2:'Щит / левая рука',earring:'Серьга',ring:'Кольцо',
amulet:'Амулет',earring1:'Серьга I',earring2:'Серьга II',
ring1:'Кольцо I',ring2:'Кольцо II',
bracelet:'Браслет',bracelet1:'Браслет 1',bracelet2:'Браслет 2',pendant:'Подвеска',brooch:'Брошка',
consumable:'Расходник',talisman:'Талисман'
};
const ALL_SLOTS=[
'helmet','mask','crown','armor','pants','gloves','boots','belt','cloak','shoulders',
'weapon1','weapon2','amulet','earring1','earring2','ring1','ring2','bracelet',
'pendant','brooch','bracelet2'
];
/* Постепенное открытие слотов: с 1 ур. открыты 12 слотов, остальные — по уровню (наплечники ещё и после профессии) */
const SLOT_UNLOCK_LEVELS={shoulders:10,bracelet:15,bracelet1:15,belt:20,mask:25,cloak:30,crown:40,pendant:20,brooch:30,bracelet2:35};
function getSlotUnlockLevel(slot){return SLOT_UNLOCK_LEVELS[slot]||1}
function isSlotUnlocked(slot,level,profession){
const lv=typeof level==='number'?level:(typeof state!=='undefined'&&state?state.level:1);
const prof=profession!==undefined?profession:(typeof state!=='undefined'&&state?state.profession:null);
if(lv<getSlotUnlockLevel(slot))return false;
if(slot==='shoulders'&&!prof)return false;
return true;
}
const CITIES={
 ashengard:{id:'ashengard',name:'Ашенгард',nameEn:'Ashengard',title:'Столица королевства Валендор',titleEn:'Capital of the Kingdom of Valendor',capital:true}
};
const CAPITAL_CITY='ashengard';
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
/* Базовые классы до 1-й профессии: только базовая атака, один атакующий скилл и 2 пассивки (оружие/броня).
   Все изученные пассивки работают автоматически; остальные умения открываются ветками профессий на 10 уровне. */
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
 {id:'w_crush',name:'Выпад',icon:'💥',type:'heavy',baseMult:1.7,perLvl:0.10,cd:2,timeMult:0.9,desc:'Быстрый выпад, превосходящий базовую атаку.'}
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
 {id:'m_rift',name:'Разлом',icon:'💫',type:'heavy',school:'magic',baseMult:1.85,perLvl:0.10,critBonusPerLvl:1.5,cd:6,timeMult:1.7,desc:'Мощный магический удар.'}
 ],
 passive:[
 {id:'mp_weapon',name:'Базовое владение оружием',icon:'🪄',desc:'М. атака и мощность маг. умений растут с уровнем.',mAtkFlatPerLvl:2,magSkillPowerPerLvl:0.02},
 {id:'mp_armor',name:'Базовое владение бронёй',icon:'🛡',desc:'М. и Ф. защита и HP растут с уровнем.',mDefFlatPerLvl:2,pDefFlatPerLvl:1,hpPerLvl:2}
 ]
 }
};
/* Ветки 1-й профессии на 10 ур. (как в L2): 3 ветки на базовый класс, дают роль, бонусы, умение и пассивку */
const PROFESSIONS={
 knight:{id:'knight',baseClass:'warrior',name:'Рыцарь',icon:'🛡',role:'Защитник',desc:'Тяжёлая броня и щит: снижает урон и ослабляет врагов.',
  active:[{id:'pr_shieldbash',name:'Щитовой удар',icon:'🛡',type:'attack',baseMult:1.45,perLvl:0.08,cd:6,timeMult:1.2,debuff:{stat:'pDef',basePct:0.18,perLvl:0.015,durationMs:6000},desc:'Удар щитом, снижающий Ф. защиту цели на 6 с.'}],
  passive:[{id:'prp_fortress',name:'Твердыня',icon:'🏰',desc:'Ф. атака, Ф. защита, HP и снижение урона растут с уровнем.',pAtkFlat:2,pDefFlat:4,hp:8,pDefFlatPerLvl:2,hpPerLvl:2,dmgTakenReductionPerLvl:0.01}]},
 rogue:{id:'rogue',baseClass:'warrior',name:'Разбойник',icon:'🗡',role:'Убийца',desc:'Быстрые удары, кровотечения и высокий шанс крита.',
  active:[
   {id:'pr_rupture',name:'Кровавый порез',icon:'🩸',type:'attack',baseMult:1.25,perLvl:0.07,cd:5,timeMult:1.0,dot:{kind:'bleed',basePct:0.2,perLvl:0.02,intervalMs:1000,durationMs:6000},desc:'Порез, вызывающий кровотечение на 6 с.'},
   {id:'pr_backstab',name:'Удар в спину',icon:'🗡',type:'heavy',baseMult:1.55,perLvl:0.09,critBonusPerLvl:1.5,cd:7,timeMult:1.0,bleedBonusPct:0.25,bleedRefundSkillId:'pr_rupture',bleedRefundSec:2,desc:'Точный удар с повышенным шансом крита. По кровоточащей цели наносит +25% урона и сокращает КД «Кровавого пореза» на 2 с.'}
  ],
  passive:[{id:'prp_shadow',name:'Тень',icon:'🌑',desc:'Ф. атака, крит, сила кровотечений, вампиризм и шанс дропа растут с уровнем; первый удар в бою усилен.',pAtkFlat:2,critRating:20,hp:2,critRatingPerLvl:40,lifestealPerLvl:0.015,dropChancePerLvl:0.02,dotPowerPerLvl:0.02,firstStrikeDmgPct:0.10}]},
 brawler:{id:'brawler',baseClass:'warrior',name:'Браулер',icon:'👊',role:'Боец',desc:'Свирепые тяжёлые удары и огромный запас сил.',
  active:[{id:'pr_uppercut',name:'Сокрушающий апперкот',icon:'👊',type:'heavy',baseMult:1.8,perLvl:0.10,critBonusPerLvl:1.5,cd:7,timeMult:1.6,desc:'Тяжёлый удар с повышенным шансом крита.'}],
  passive:[{id:'prp_rage',name:'Боевая ярость',icon:'🔥',desc:'Ф. атака и HP растут с уровнем.',pAtkFlat:4,hp:4,pAtkFlatPerLvl:2,hpPerLvl:2}]},
 cleric:{id:'cleric',baseClass:'mystic',name:'Клирик',icon:'✨',role:'Поддержка',desc:'Светлая магия: лечит раны и укрепляет дух.',
  active:[{id:'pr_smite',name:'Кара света',icon:'🌟',type:'attack',school:'magic',baseMult:1.3,perLvl:0.07,cd:5,timeMult:1.1,debuff:{stat:'mDef',basePct:0.15,perLvl:0.015,durationMs:6000},desc:'Светлый удар, снижающий М. защиту цели на 6 с.'}],
  passive:[{id:'prp_grace',name:'Благодать',icon:'🕊',desc:'Эффект лечения, М. атака, М. защита и HP растут с уровнем.',mAtkFlat:2,mDefFlat:4,hp:6,healingEffPerLvl:0.04,mAtkFlatPerLvl:1.5,hpPerLvl:2}]},
 mage:{id:'mage',baseClass:'mystic',name:'Маг',icon:'🔥',role:'Магический урон',desc:'Разрушительная стихийная магия и пробивание защиты.',
  active:[{id:'pr_fireball',name:'Огненный шар',icon:'🔥',type:'heavy',school:'magic',baseMult:1.85,perLvl:0.10,critBonusPerLvl:1.5,cd:7,timeMult:1.6,desc:'Мощный огненный удар.'}],
  passive:[{id:'prp_elemental',name:'Стихийное могущество',icon:'☄️',desc:'Мощность маг. умений, М. атака и М. защита растут с уровнем.',mAtkFlat:4,mDefFlat:2,magSkillPowerPerLvl:0.03,mPenPerLvl:1.5}]},
 warlock:{id:'warlock',baseClass:'mystic',name:'Колдун',icon:'☠️',role:'Проклятия и яд',desc:'Тёмные проклятия, яд и похищение жизни.',
  active:[{id:'pr_curse',name:'Проклятие немощи',icon:'🕸',type:'attack',school:'magic',baseMult:1.25,perLvl:0.07,cd:6,timeMult:1.1,dot:{kind:'poison',basePct:0.16,perLvl:0.02,intervalMs:1000,durationMs:6000},debuff:{stat:'mDef',basePct:0.2,perLvl:0.015,durationMs:6000},desc:'Проклятие, отравляющее цель и снижающее её М. защиту на 6 с.'}],
  passive:[{id:'prp_venom',name:'Тёмная токсичность',icon:'☠️',desc:'Урон периодических эффектов, М. атака, HP и вампиризм растут с уровнем.',mAtkFlat:3,hp:4,dotPowerPerLvl:0.06,mAtkFlatPerLvl:1.5,lifestealPerLvl:0.01}]}
};
/* Стоимость изучения умений и пассивок за золото: ветка (базовый класс / профессия) и уровень.
   Формула: round(base × 1.35^(ур-1) / 5) × 5 — цена растёт с каждым уровнем умения. */
const SKILL_GOLD_BASE={baseActive:20,basePassive:15,profActive:50,profPassive:35,secondActive:120,secondPassive:80};
const SKILL_GOLD_GROWTH=1.35;
function getSkillGoldBase(skillId){
for(const cid of Object.keys(CLASSES)){
 const c=CLASSES[cid];
 if((c.active||[]).some(s=>s.id===skillId))return SKILL_GOLD_BASE.baseActive;
 if((c.passive||[]).some(s=>s.id===skillId))return SKILL_GOLD_BASE.basePassive;
}
for(const pid of Object.keys(PROFESSIONS)){
 const p=PROFESSIONS[pid];
 if((p.active||[]).some(s=>s.id===skillId))return SKILL_GOLD_BASE.profActive;
 if((p.passive||[]).some(s=>s.id===skillId))return SKILL_GOLD_BASE.profPassive;
}
for(const sid of Object.keys(SECOND_PROFESSIONS)){
 const s=SECOND_PROFESSIONS[sid];
 if((s.active||[]).some(sk=>sk.id===skillId))return SKILL_GOLD_BASE.secondActive;
 if((s.passive||[]).some(sk=>sk.id===skillId))return SKILL_GOLD_BASE.secondPassive;
}
return SKILL_GOLD_BASE.baseActive;
}
function getSkillGoldCost(skillId,nextLv){
const base=getSkillGoldBase(skillId);
const lv=Math.max(1,Math.min(10,Math.round(nextLv||1)));
return Math.max(5,Math.round(base*Math.pow(SKILL_GOLD_GROWTH,lv-1)/5)*5);
}
/* 2-е профессии на 25 ур. (после квеста ash5). Выбор необратим.
   Реализованы ветки Разбойник → Охотник за головами / Браконьер и Браулер → Гладиатор.
   У каждой 2-й профессии: активки, пассивки, свои ульта/защита, пул из 15 талантов. */
const SECOND_PROFESSIONS={
 headhunter:{
  id:'headhunter',baseClass:'warrior',requiresProfession:'rogue',unlockLevel:25,
  name:'Охотник за головами',icon:'🎯',role:'Мастер клинка и охоты',
  desc:'Два кинжала, кровотечения, метки добычи и добивание: охотник превращает раны цели в смертельную ловушку.',
  ult:{id:'hh_guillotine',name:'Гильотинный удар',icon:'⚔️',desc:'Сокрушительный удар; всегда критует по кровоточащим целям и добивает цели ниже 35% HP (+60% урона).',school:'phys',baseMult:3.0,perLvl:0.06,executeUnderPct:0.35,executeMult:1.6,alwaysCritVsBleeding:true},
  defense:{id:'hh_smoke',name:'Теневой шаг',icon:'💨',desc:'Снижает получаемый урон на 60% на 4 с.',cdMs:12000,durationMs:4000,reduction:0.6},
  active:[
   {id:'hh_garrote',name:'Удавка',icon:'🪢',type:'attack',baseMult:1.35,perLvl:0.08,cd:6,timeMult:1.0,triggerBleedTick:true,extendBleedMs:2000,bleedMaxDurationMs:16000,dot:{kind:'bleed',basePct:0.18,perLvl:0.015,intervalMs:1000,durationMs:5000},desc:'Сжимает раны: наносит урон, мгновенно вызывает тик всех кровотечений цели и продлевает их на 2 с. Если цель не кровоточит — накладывает кровотечение на 5 с.'},
   {id:'hh_mark',name:'Метка добычи',icon:'🎯',type:'attack',baseMult:1.15,perLvl:0.06,cd:9,timeMult:1.0,mark:{pct:0.15,durationMs:10000},desc:'Ставит метку добычи на 10 с: цель получает +15% урона от ваших атак. «Приговор» по меченой цели особенно опасен.'},
   {id:'hh_ambush',name:'Засада',icon:'🗡',type:'heavy',baseMult:2.0,perLvl:0.10,cd:10,timeMult:1.0,alwaysCritVsMarked:true,alwaysCritVsBleeding:true,desc:'Внезапный удар, который всегда критует по меченым или кровоточащим целям.'},
   {id:'hh_sentence',name:'Приговор',icon:'💀',type:'heavy',baseMult:1.75,perLvl:0.09,cd:11,timeMult:1.2,consumeMark:true,consumeMarkDmgPct:0.6,consumeMarkCdRedSec:3,desc:'Тяжёлый удар. По меченой цели наносит +60% урона, снимает метку и сокращает КД остальных умений на 3 с.'}
  ],
  passive:[
   {id:'hhp_bounty',name:'Охотничий азарт',icon:'🩸',desc:'Ф. атака, крит, крит. урон, сила и длительность кровотечений, урон DoT и первый удар растут с уровнем.',pAtkFlat:4,pAtkFlatPerLvl:2.5,critRating:130,critRatingPerLvl:35,critPowerPct:0.10,critPowerPctPerLvl:0.01,dotPowerPerLvl:0.03,bleedPowerPerLvl:0.05,bleedDurationPerLvl:0.05,firstStrikeDmgPct:0.65,hpPerLvl:2},
   {id:'hhp_predator',name:'Хищный инстинкт',icon:'🐆',desc:'Ф. атака, макс. HP, весь урон, крит. урон, вампиризм и урон по раненым целям растут с уровнем.',pAtkPctPerLvl:0.01,hpPctPerLvl:0.01,pveDmgPctPerLvl:0.015,critPowerPctPerLvl:0.025,lifestealPerLvl:0.004,lowHpDmgUnder50PerLvl:0.02,lowHpDmgUnder25PerLvl:0.02},
   {id:'hhp_twin_daggers',name:'Владение парными кинжалами',icon:'🗡️',desc:'Позволяет держать два кинжала. С двумя кинжалами скорость атаки и сила крита умножаются; все статы оружий усредняются.',dualWield:true,dualWieldTypes:['dagger'],dualWieldAtkSpdPct:0.10,dualWieldAtkSpdPctPerLvl:0.01,dualWieldCritPowerPct:0.15,dualWieldCritPowerPctPerLvl:0.015}
  ],
  talents:[
   {id:'hh_t_firstblood',name:'Первая кровь',icon:'🩸',unlockLevel:25,desc:'Первый удар в бою гарантированно критует и накладывает кровотечение на 4 с (20% Ф. атаки/с).',firstStrikeCrit:true,firstStrikeBleedPct:0.2,firstStrikeBleedMs:4000},
   {id:'hh_t_hemorrhage',name:'Кровопускание',icon:'💉',unlockLevel:27,desc:'Повторное наложение кровотечения усиливает его: +20% урона за стак, до 4 стаков.',bleedStackPct:0.2,bleedMaxStacks:4},
   {id:'hh_t_keen_edge',name:'Острый край',icon:'🔪',unlockLevel:29,desc:'Критические удары накладывают кровотечение на 4 с (25% Ф. атаки в секунду); по кровоточащей цели крит обновляет кровотечение.',critAppliesBleedPct:0.25,critAppliesBleedMs:4000},
   {id:'hh_t_executioner',name:'Палач',icon:'🪓',unlockLevel:31,desc:'«Гильотинный удар» добивает цели ниже 50% HP (вместо 35%); убийство ультой возвращает 25 шкалы и сокращает КД умений на 3 с.',ultExecuteThresholdBonus:0.15,ultKillGauge:25,ultKillCdRedSec:3},
   {id:'hh_t_mark',name:'Метка охотника',icon:'🎯',unlockLevel:33,desc:'Метка добычи длится на 40% дольше, снижает Ф. защиту цели на 20% и даёт +15% шанса крита по меченой цели.',markDurationMult:1.4,markDefPen:0.2,critVsMarked:15},
   {id:'hh_t_ambush',name:'Мастер засады',icon:'🌒',unlockLevel:35,desc:'«Засада» наносит +25% урона, её КД −2 с, а после её применения следующая атака гарантированно критует.',ambushDmgPct:0.25,ambushCdRedSec:2,ambushGrantsNextCrit:true},
   {id:'hh_t_bloodhound',name:'Кровавый гончий',icon:'🐕',unlockLevel:37,desc:'Тики ваших кровотечений восстанавливают 1% макс. HP и дают +4 шкалы.',bleedTickHealPct:0.01,bleedTickGauge:4},
   {id:'hh_t_throat',name:'Перерезанное горло',icon:'🩸',unlockLevel:39,desc:'Кровотечения могут критовать (с вашим шансом и силой крита).',dotCanCrit:true},
   {id:'hh_t_lowhp',name:'Жажда финала',icon:'💀',unlockLevel:41,desc:'Когда впервые за бой цель опускается ниже 35% HP, она получает метку добычи на 6 с и кровотечение на 4 с (25% Ф. атаки/с).',finisherTriggerPct:0.35,finisherMarkMs:6000,finisherBleedPct:0.25,finisherBleedMs:4000},
   {id:'hh_t_shadowstep',name:'Исчезновение',icon:'💨',unlockLevel:43,desc:'«Теневой шаг» даёт +50% уклонения, следующая атака гарантированно критует, КД защиты −3 с.',defEvasionBonus:0.5,defEmpowerCrit:true,defCdRedSec:3},
   {id:'hh_t_vampiric',name:'Кровавая жажда',icon:'🧛',unlockLevel:45,desc:'Критические удары лечат на 2% макс. HP; всё избыточное лечение превращается в щит до 15% макс. HP.',critHealPct:0.02,overhealShieldPct:0.15},
   {id:'hh_t_headtaker',name:'Охотник за головами',icon:'🏆',unlockLevel:47,desc:'Убийство врага лечит на 10% макс. HP, даёт +20 шкалы, сокращает КД умений на 3 с и гарантирует крит следующей атаки.',killHealPct:0.1,killGauge:20,killCdRedSec:3,killGrantsNextCrit:true},
   {id:'hh_t_perfect',name:'Безупречная серия',icon:'✨',unlockLevel:49,desc:'Критические удары сокращают КД умений на 1.5 с; крит по меченой или кровоточащей цели дополнительно сокращает КД на 1.5 с и даёт +3 шкалы.',critCdRedSec:1.5,critBonusVsMarkedBleedCdRedSec:1.5,critBonusVsMarkedBleedGauge:3},
   {id:'hh_t_deathmark',name:'Печать смерти',icon:'☠️',unlockLevel:50,desc:'Убийство меченой цели вызывает взрыв крови: 150% Ф. атаки по остальным врагам и метка добычи на 6 с на выживших.',deathMarkExplodePct:1.5,deathMarkSpreadMs:6000},
   {id:'hh_t_legend',name:'Легенда гильдии',icon:'👑',unlockLevel:50,desc:'«Приговор» не снимает метку, а продлевает её на 4 с; «Гильотинный удар» мгновенно вызывает тик всех кровотечений цели.',sentenceKeepsMark:true,sentenceKeepMarkMs:4000,ultTriggersBleedTick:true}
  ]
 },
 gladiator:{
  id:'gladiator',baseClass:'warrior',requiresProfession:'brawler',unlockLevel:25,
  name:'Гладиатор',icon:'⚔️',role:'Мастер фехтования',
  desc:'Два меча, серии ударов и двойные атаки: гладиатор живёт ради боя и не знает пощады.',
  ult:{id:'gl_whirlwind',name:'Клинковый вихрь',icon:'🌪',desc:'Сокрушительный удар; по цели ниже 30% HP наносит +50% урона.',school:'phys',baseMult:2.9,perLvl:0.06,executeUnderPct:0.3,executeMult:1.5},
  defense:{id:'gl_iron_stance',name:'Железная стойка',icon:'🛡',desc:'Снижает получаемый урон на 65% на 4 с.',cdMs:12000,durationMs:4000,reduction:0.65},
  active:[
   {id:'gl_double_slash',name:'Двойной разрез',icon:'⚔️',type:'attack',baseMult:1.35,perLvl:0.08,cd:4,timeMult:0.9,desc:'Быстрый парный удар двумя клинками.'},
   {id:'gl_pierce',name:'Пробивающий выпад',icon:'🗡',type:'heavy',baseMult:1.85,perLvl:0.10,critBonusPerLvl:1.5,cd:6,timeMult:1.2,debuff:{stat:'pDef',basePct:0.14,perLvl:0.01,durationMs:6000},desc:'Тяжёлый выпад, снижающий Ф. защиту цели на 6 с.'}
  ],
  passive:[
   {id:'glp_twin_swords',name:'Владение парными мечами',icon:'⚔️',desc:'Позволяет держать два меча. С двумя мечами Ф. атака умножается, а шанс дабл-атаки растёт; все статы оружий усредняются.',dualWield:true,dualWieldTypes:['sword'],dualWieldPAtkPct:0.10,dualWieldPAtkPctPerLvl:0.01,dualWieldDoubleAttack:0.03,dualWieldDoubleAttackPerLvl:0.01}
  ],
  talents:[
   {id:'gl_t_opening',name:'Открывающий удар',icon:'💥',unlockLevel:25,desc:'Первый удар в бою гарантированно критует.',firstStrikeCrit:true},
   {id:'gl_t_bloodlust',name:'Жажда крови',icon:'🩸',unlockLevel:27,desc:'Убийство врага лечит на 8% макс. HP и даёт +10 шкалы.',killHealPct:0.08,killGauge:10},
   {id:'gl_t_precise',name:'Точный глаз',icon:'🎯',unlockLevel:29,desc:'+40 к рейтингу крита и +5% к силе крита.',bonuses:{critRating:40,critPowerPct:0.05}},
   {id:'gl_t_relentless',name:'Неумолимый натиск',icon:'⚡',unlockLevel:31,desc:'Критические удары сокращают КД умений на 1 с.',critCdRedSec:1},
   {id:'gl_t_finisher',name:'Казнь гладиатора',icon:'🪓',unlockLevel:33,desc:'«Клинковый вихрь» добивает цели ниже 40% HP, а убийство ультой даёт +15 шкалы и −2 с КД умений.',ultExecuteThresholdBonus:0.1,ultKillGauge:15,ultKillCdRedSec:2},
   {id:'gl_t_vampiric',name:'Кровавая стойка',icon:'🧛',unlockLevel:35,desc:'Критические удары лечат на 1.5% макс. HP; избыточное лечение превращается в щит до 10% макс. HP.',critHealPct:0.015,overhealShieldPct:0.10},
   {id:'gl_t_guard',name:'Стойка парирования',icon:'🛡',unlockLevel:37,desc:'«Железная стойка» даёт +25% уклонения и перезаряжается на 2 с быстрее.',defEvasionBonus:0.25,defCdRedSec:2},
   {id:'gl_t_fervor',name:'Боевой запал',icon:'🔥',unlockLevel:39,desc:'Первый удар в бою наносит +25% урона.',firstStrikeDmgPct:0.25},
   {id:'gl_t_momentum',name:'Инерция боя',icon:'🌊',unlockLevel:41,desc:'После убийства врага следующая атака гарантированно критует.',killGrantsNextCrit:true},
   {id:'gl_t_pressure',name:'Давление',icon:'💢',unlockLevel:43,desc:'Когда впервые за бой цель опускается ниже 30% HP, она получает кровотечение на 4 с (15% Ф. атаки/с).',finisherTriggerPct:0.3,finisherBleedPct:0.15,finisherBleedMs:4000},
   {id:'gl_t_tactician',name:'Тактик',icon:'📜',unlockLevel:45,desc:'+8 Ф. атаки, +3% Ф. атаки и +5% шанса дабл-атаки.',bonuses:{pAtk:8,pAtkPct:0.03,doubleAttackChance:0.05}},
   {id:'gl_t_secondwind',name:'Второе дыхание',icon:'💚',unlockLevel:47,desc:'+100 HP, +5% макс. HP и +6 Ф. защиты.',bonuses:{hp:100,hpPct:0.05,pDef:6}},
   {id:'gl_t_ambidex',name:'Обеими руками',icon:'🤲',unlockLevel:49,desc:'+8% шанса дабл-атаки и +25 к рейтингу крита.',bonuses:{doubleAttackChance:0.08,critRating:25}},
   {id:'gl_t_arena',name:'Любимец арены',icon:'🏟',unlockLevel:50,desc:'+4% Ф. атаки и +8% всего урона.',bonuses:{pAtkPct:0.04,pveDmgPct:0.08}},
   {id:'gl_t_champion',name:'Чемпион арены',icon:'👑',unlockLevel:50,desc:'+8% Ф. атаки, +8% силы крита и +5% шанса дабл-атаки.',bonuses:{pAtkPct:0.08,critPowerPct:0.08,doubleAttackChance:0.05}}
  ]
 },
 poacher:{
  id:'poacher',baseClass:'warrior',requiresProfession:'rogue',unlockLevel:25,
  name:'Браконьер',icon:'🏹',role:'Мастер лука и яда',
  desc:'Лук, яд и капканы: браконьер убивает добычу издалека прицельными залпами и взрывными ловушками.',
  ult:{id:'po_lethal_arrow',name:'Стрела Смерти',icon:'💀',desc:'Пробивающий выстрел: всегда критует по отравленным или попавшим в капкан целям, наносит +50% урона целям выше 70% HP и добивает раненых ниже 35% HP (+50% урона).',school:'phys',baseMult:3.0,perLvl:0.06,alwaysCritVsPoisoned:true,alwaysCritVsTrapped:true,highHpThreshold:0.7,highHpMult:1.5,executeUnderPct:0.35,executeMult:1.5},
  defense:{id:'po_vault_smoke',name:'Отрыв и Дымовая завеса',icon:'💨',desc:'Отрыв и дымовая завеса: снижает получаемый урон на 55% на 4 с, повышает уклонение на 25% и делает следующий выстрел гарантированно критическим.',cdMs:12000,durationMs:4000,reduction:0.55,evasionBonus:0.25,empowerNextCrit:true},
  active:[
   {id:'po_aimed_shot',name:'Прицельный выстрел',icon:'🎯',type:'heavy',baseMult:1.9,perLvl:0.10,critBonusPerLvl:1.5,cd:6,timeMult:1.2,trappedBonusPct:0.35,fullHpBonusPct:0.30,desc:'Тяжёлый прицельный выстрел с повышенным шансом крита. По цели в капкане наносит +35% урона, а по цели с полным HP — +30%.'},
   {id:'po_viper_sting',name:'Укус гадюки',icon:'🐍',type:'attack',baseMult:1.25,perLvl:0.07,cd:5,timeMult:1.0,triggerPoisonTick:true,extendPoisonMs:2000,poisonMaxDurationMs:16000,dot:{kind:'poison',basePct:0.22,perLvl:0.022,intervalMs:1000,durationMs:6000},desc:'Отравленный выстрел: накладывает яд на 6 с. По уже отравленной цели мгновенно вызывает тик яда, продлевает его на 2 с и усиливает повторным наложением.'},
   {id:'po_snare_trap',name:'Капкан',icon:'🪤',type:'attack',baseMult:1.1,perLvl:0.06,cd:8,timeMult:1.0,trapDefShred:0.20,trapSlowPct:0.25,trapDurationMs:8000,trapExplodePct:1.0,desc:'Ставит капкан на 8 с: цель получает −20% Ф. защиты и −25% скорости атаки. Повторное попадание по цели в капкане или повторная установка взрывает его, нанося 100% Ф. атаки.'},
   {id:'po_multishot',name:'Шквальный залп',icon:'🏹',type:'attack',baseMult:1.35,perLvl:0.07,cd:6,timeMult:0.9,multiHits:2,multiSecondMult:0.80,multishotCritCdRedSec:1,multishotPoisonCdRedSec:1,desc:'Залп из двух стрел (вторая — 80% урона). Крит или попадание по отравленной цели сокращает КД остальных умений на 1 с.'}
  ],
  passive:[
   {id:'pop_bow_mastery',name:'Мастерство лука',icon:'🏹',desc:'С луком: Ф. атака, рейтинг и сила крита, а также урон первого выстрела растут с уровнем.',bowMastery:true,pAtkFlat:4,pAtkFlatPerLvl:2.5,pAtkPctPerLvl:0.015,critRating:120,critRatingPerLvl:35,critPowerPct:0.10,critPowerPctPerLvl:0.015,firstStrikeDmgPct:0.10,firstStrikeDmgPctPerLvl:0.02},
   {id:'pop_venoms_trophies',name:'Яды и трофеи',icon:'☠️',desc:'Урон и длительность ядов, шкала за тик яда, вампиризм, HP и шанс дропа трофеев растут с уровнем.',poisonPowerPerLvl:0.05,poisonDurationPerLvl:0.04,poisonGauge:1,poisonGaugePerLvl:0.4,lifestealPerLvl:0.004,hpPerLvl:2,dropChancePerLvl:0.02},
   {id:'pop_tracker_instinct',name:'Инстинкт следопыта',icon:'🐾',desc:'С луком: крит. урон, скорость атаки и урон по отравленным или ослабленным целям растут с уровнем.',bowMastery:true,critPowerPctPerLvl:0.02,bowAtkSpdPerLvl:0.01,poisonedDmgPctPerLvl:0.015,debuffedDmgPctPerLvl:0.01}
  ],
  talents:[
   {id:'po_t_firstdraw',name:'Первый выстрел',icon:'🎯',unlockLevel:25,desc:'Первый удар в бою гарантированно критует и отравляет цель на 4 с (20% Ф. атаки/с).',firstStrikeCrit:true,firstStrikePoisonPct:0.2,firstStrikePoisonMs:4000},
   {id:'po_t_virulent',name:'Едкий яд',icon:'🧪',unlockLevel:27,desc:'Повторное наложение яда усиливает его: +18% урона за стак, до 3 стаков.',poisonStackPct:0.18,poisonMaxStacks:3},
   {id:'po_t_venomfang',name:'Ядовитый клык',icon:'🐍',unlockLevel:29,desc:'Тики яда могут критовать; каждый тик яда лечит на 1% макс. HP и даёт +3 шкалы.',poisonCanCrit:true,poisonTickHealPct:0.01,poisonTickGauge:3},
   {id:'po_t_deadeye',name:'Хладнокровие',icon:'❄️',unlockLevel:31,desc:'Критические удары сокращают КД умений на 1.5 с; крит по отравленной или попавшей в капкан цели даёт +3 шкалы.',critCdRedSec:1.5,critVsPoisonedTrappedGauge:3},
   {id:'po_t_trapper',name:'Мастер ловушек',icon:'🪤',unlockLevel:33,desc:'Взрыв капкана наносит +30% урона, замедление атаки +10% и снижение Ф. защиты +10%.',trapExplodeBonusPct:0.3,trapSlowBonusPct:0.1,trapDefShredBonusPct:0.1},
   {id:'po_t_crittrap',name:'Взрывной капкан',icon:'💥',unlockLevel:35,desc:'Критический удар по цели в капкане вызывает дополнительный взрыв на 60% Ф. атаки.',trapCritExplodePct:0.6},
   {id:'po_t_smoke',name:'Плотная завеса',icon:'💨',unlockLevel:37,desc:'«Отрыв и Дымовая завеса» даёт +20% уклонения и перезаряжается на 2 с быстрее.',defEvasionBonus:0.2,defCdRedSec:2},
   {id:'po_t_arrowstorm',name:'Град стрел',icon:'🌪',unlockLevel:39,desc:'«Шквальный залп» выпускает дополнительную стрелу, а его КД сокращается на 1.5 с.',multishotExtraHit:true,multishotCdRedSec:1.5},
   {id:'po_t_toxicburst',name:'Токсичный взрыв',icon:'☣️',unlockLevel:41,desc:'Убийство отравленного врага взрывает яд: 120% Ф. атаки по остальным врагам и яд на 4 с (20% Ф. атаки/с).',poisonBurstOnKillPct:1.2,poisonSpreadMs:4000,poisonSpreadPct:0.2},
   {id:'po_t_survivalist',name:'Живучесть',icon:'💚',unlockLevel:43,desc:'Критические удары лечат на 2% макс. HP; всё избыточное лечение превращается в щит до 15% макс. HP.',critHealPct:0.02,overhealShieldPct:0.15},
   {id:'po_t_executioner',name:'Добивающий выстрел',icon:'💀',unlockLevel:45,desc:'«Стрела Смерти» добивает цели ниже 50% HP (вместо 35%); убийство ультой возвращает 20 шкалы и сокращает КД умений на 2 с.',ultExecuteThresholdBonus:0.15,ultKillGauge:20,ultKillCdRedSec:2},
   {id:'po_t_deathtrap',name:'Роковой капкан',icon:'⚙️',unlockLevel:47,desc:'Когда впервые за бой цель опускается ниже 35% HP, она попадает в капкан на 6 с.',finisherTriggerPct:0.35,finisherTrapMs:6000},
   {id:'po_t_killchain',name:'Цепь убийств',icon:'⛓️',unlockLevel:49,desc:'Убийство врага даёт +15 шкалы, сокращает КД умений на 3 с и гарантирует крит следующей атаки.',killGauge:15,killCdRedSec:3,killGrantsNextCrit:true},
   {id:'po_t_lethal',name:'Смертельный выстрел',icon:'🏹',unlockLevel:50,desc:'«Стрела Смерти» наносит +30% урона отравленным или попавшим в капкан целям; её крит сокращает КД умений на 2 с.',ultBonusVsPoisonedTrappedPct:0.3,ultCritCdRedSec:2},
   {id:'po_t_legend',name:'Легенда лесов',icon:'👑',unlockLevel:50,desc:'Яд и капкан длятся на 50% дольше, взрыв капкана наносит +50% урона, а тики яда дают +2 шкалы.',poisonDurationMult:1.5,trapDurationMult:1.5,trapExplodeBonusPct:0.5,poisonTickGauge:2}
  ]
 }
};
/* Таланты: открываются вместе со 2-й профессией на 25 ур.; новый талант каждые 2 уровня (25, 27, … 49) + 2 на 50.
   6 слотов открываются на 25, 30, 35, 40, 45 и 50 ур. Смена бесплатна, выбор профессии необратим. */
const TALENT_UNLOCK_LEVEL=25;
const TALENT_SLOT_LEVELS=[25,30,35,40,45,50];
const TALENTS=SECOND_PROFESSIONS.headhunter.talents;
function getSecondProfessionDef(id){return (id&&SECOND_PROFESSIONS[id])||null}
function getTalentPool(prof2Id){
const sp=getSecondProfessionDef(prof2Id!==undefined?prof2Id:(typeof state!=='undefined'&&state?state.profession2:null));
return sp&&Array.isArray(sp.talents)?sp.talents:[];
}
function getTalentDef(id){
for(const pid of Object.keys(SECOND_PROFESSIONS)){
 const t=(SECOND_PROFESSIONS[pid].talents||[]).find(x=>x.id===id);
 if(t)return t;
}
return null;
}
function getTalentSlotUnlockLevel(slotIndex){
return TALENT_SLOT_LEVELS[slotIndex]||Infinity;
}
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
/* Офлайн-фарм непрерывной охоты: награды начисляются не дольше 24 ч, короткие паузы (<1 мин) не считаются */
const OFFLINE_FARM_CAP_MS=24*60*60*1000;
const OFFLINE_FARM_MIN_MS=60*1000;
const OFFLINE_FARM_HEARTBEAT_MS=15000;
/* Каталог NG–A: кинжалы, сеты лёгкой кожаной брони, бижутерия и луки (150 предметов, 15 сетов). */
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
