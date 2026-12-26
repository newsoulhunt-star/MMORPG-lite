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
/* Грейд зон 1–30 и Top-дропы существующих мобов/боссов (раскладка утверждена игроком).
   Top-кинжалы падают только с боссов; Top-броня/бижутерия — с обычных мобов своего грейда. */
const ZONE_GRADES={forest:'NG',gnoll_camp:'D',ruins:'D',swamps:'D',flooded_mines:'C',smugglers_bay:'C',ash_graveyard:'C'};
const MOB_TOP_DROPS={
 rat:['ng_97','ng_29'],boar:['ng_28','ng_98'],wolf:['ng_26','ng_99'],bear:['ng_27','ng_30'],
 bone_hound:['ng_44'],cursed_acolyte:['ng_106'],rune_golem:['ng_41'],bog_lurker:['ng_45'],mire_hydra:['ng_42'],swamp_witch:['ng_108'],miner_spirit:['ng_107'],stone_golem:['ng_43'],
 ash_zombie:['ng_59'],ash_ghoul:['ng_116']
};
const BOSS_TOP_DROPS={alpha_wolf:[['ng_3',BOSS_TOP_CHANCE.NG]],swamp_mother:[['ng_6',BOSS_TOP_CHANCE.D]]};
/* Свитки заточки: NG/D/C падают с обычных мобов (броня 8–15%, оружие 4–8%),
   B/A — редко с высокоуровневых мобов (броня 0.5–1.5%, оружие 0.2–0.5%),
   в основном с боссов/элиток (партии 3–10) и сложных повторяемых квестов. */
const SCROLL_DROP_CHANCES={NG:{armor:0.15,weapon:0.08},D:{armor:0.12,weapon:0.06},C:{armor:0.08,weapon:0.04}};
const HIGH_MOB_B_SCROLL_CHANCE={armor:0.01,weapon:0.004};
const HIGH_MOB_A_SCROLL_CHANCE={armor:0.005,weapon:0.002};
function buildEnemyScrollDrops(zoneGrade,enemy){
 const list=[];
 if(!enemy)return list;
 const g=zoneGrade,lower=g.toLowerCase();
 if(enemy.isBoss){
  list.push({scrollId:'scroll_'+lower+'_armor',chance:1,min:3,max:10,guaranteed:true});
  list.push({scrollId:'scroll_'+lower+'_weapon',chance:1,min:3,max:10,guaranteed:true});
  if(g==='C'){
   list.push({scrollId:'scroll_b_armor',chance:1,min:1,max:3,guaranteed:true});
   list.push({scrollId:'scroll_b_weapon',chance:0.5,min:1,max:2});
   if((enemy.level||0)>=27){
    list.push({scrollId:'scroll_a_armor',chance:0.5,min:1,max:2});
    list.push({scrollId:'scroll_a_weapon',chance:0.25,min:1,max:1});
   }
  }
 }else{
  const ch=SCROLL_DROP_CHANCES[g]||SCROLL_DROP_CHANCES.C;
  list.push({scrollId:'scroll_'+lower+'_armor',chance:ch.armor,min:1,max:1});
  list.push({scrollId:'scroll_'+lower+'_weapon',chance:ch.weapon,min:1,max:1});
  if((enemy.level||0)>=25){
   list.push({scrollId:'scroll_b_armor',chance:HIGH_MOB_B_SCROLL_CHANCE.armor,min:1,max:1});
   list.push({scrollId:'scroll_b_weapon',chance:HIGH_MOB_B_SCROLL_CHANCE.weapon,min:1,max:1});
  }
  if((enemy.level||0)>=29){
   list.push({scrollId:'scroll_a_armor',chance:HIGH_MOB_A_SCROLL_CHANCE.armor,min:1,max:1});
   list.push({scrollId:'scroll_a_weapon',chance:HIGH_MOB_A_SCROLL_CHANCE.weapon,min:1,max:1});
  }
 }
 return list;
}
Object.keys(HUNT_ZONES).forEach(zid=>{
 const zone=HUNT_ZONES[zid],grade=ZONE_GRADES[zid];
 zone.enemies.forEach(e=>{
  if(e.isBoss){
   const top=(BOSS_TOP_DROPS[e.id]||[]).map(x=>({itemId:x[0],chance:x[1]}));
   e.drops=buildBossDrops(grade,top);
  }else{
   const top=(MOB_TOP_DROPS[e.id]||[]).map(id=>({itemId:id,chance:GRADE_DROP_CHANCE[NG_CATALOG[id].grade]}));
   e.drops=buildRegularDrops(grade,top);
  }
  e.scrollDrops=buildEnemyScrollDrops(grade,e);
 });
});
/* Будущие зоны 31–60 (GDD 7.1): заготовки id/названий/диапазонов/Top-дропов без мобов и боёв.
   C: Драконьи утёсы, Затерянный храм, Мёрзлый бастион; B: Тёмный собор, Заоблачная крепость, Чертоги Древних;
   A: четыре зоны 50–60. У боссов — Top-кинжал своего грейда (если задан) и 2–4 материала грейда босса. */
const PLANNED_ZONES=[
{id:'dragon_cliffs',icon:'🐉',nameRu:'Драконьи утёсы',nameEn:'Dragon Cliffs',minLevel:31,maxLevel:35,grade:'C',
 topDrops:[{itemId:'ng_56',chance:GRADE_DROP_CHANCE.C},{itemId:'ng_115',chance:GRADE_DROP_CHANCE.C}],
 boss:{id:'flame_dragon',nameRu:'Огнедышащий дракон',nameEn:'Fire-Breathing Dragon',level:35,grade:'C',topDrop:{itemId:'ng_9',chance:BOSS_TOP_CHANCE.C}}},
{id:'lost_temple',icon:'🏛',nameRu:'Затерянный храм',nameEn:'Lost Temple',minLevel:34,maxLevel:38,grade:'C',
 topDrops:[{itemId:'ng_57',chance:GRADE_DROP_CHANCE.C},{itemId:'ng_60',chance:GRADE_DROP_CHANCE.C}],
 boss:{id:'high_priest',nameRu:'Верховный жрец',nameEn:'High Priest',level:38,grade:'C'}},
{id:'frost_bastion',icon:'❄️',nameRu:'Мёрзлый бастион',nameEn:'Frozen Bastion',minLevel:36,maxLevel:40,grade:'C',
 topDrops:[{itemId:'ng_58',chance:GRADE_DROP_CHANCE.C},{itemId:'ng_117',chance:GRADE_DROP_CHANCE.C}],
 boss:{id:'frost_king',nameRu:'Король Стужи',nameEn:'Frost King',level:40,grade:'C'}},
{id:'dark_cathedral',icon:'⛪',nameRu:'Тёмный собор',nameEn:'Dark Cathedral',minLevel:41,maxLevel:45,grade:'B',
 topDrops:[{itemId:'ng_71',chance:GRADE_DROP_CHANCE.B},{itemId:'ng_74',chance:GRADE_DROP_CHANCE.B},{itemId:'ng_125',chance:GRADE_DROP_CHANCE.B}],
 boss:{id:'abyss_lord',nameRu:'Владыка Бездны',nameEn:'Abyss Lord',level:45,grade:'B',topDrop:{itemId:'ng_12',chance:BOSS_TOP_CHANCE.B}}},
{id:'sky_fortress',icon:'☁️',nameRu:'Заоблачная крепость',nameEn:'Sky Fortress',minLevel:44,maxLevel:48,grade:'B',
 topDrops:[{itemId:'ng_72',chance:GRADE_DROP_CHANCE.B},{itemId:'ng_75',chance:GRADE_DROP_CHANCE.B},{itemId:'ng_124',chance:GRADE_DROP_CHANCE.B}],
 boss:{id:'sky_keeper',nameRu:'Хранитель Неба',nameEn:'Sky Keeper',level:48,grade:'B'}},
{id:'halls_of_ancients',icon:'🏛',nameRu:'Чертоги Древних',nameEn:'Halls of the Ancients',minLevel:47,maxLevel:50,grade:'B',
 topDrops:[{itemId:'ng_73',chance:GRADE_DROP_CHANCE.B},{itemId:'ng_126',chance:GRADE_DROP_CHANCE.B}],
 boss:{id:'ancient_guardian',nameRu:'Древний Страж',nameEn:'Ancient Guardian',level:50,grade:'A',topDrop:{itemId:'ng_15',chance:BOSS_TOP_CHANCE.A}}},
{id:'ashen_frontier',icon:'🌋',nameRu:'Пепельный предел',nameEn:'Ashen Frontier',minLevel:50,maxLevel:52,grade:'A',
 topDrops:[{itemId:'ng_86',chance:GRADE_DROP_CHANCE.A},{itemId:'ng_133',chance:GRADE_DROP_CHANCE.A}]},
{id:'glass_wastes',icon:'🏜',nameRu:'Стеклянная пустошь',nameEn:'Glass Wastes',minLevel:53,maxLevel:55,grade:'A',
 topDrops:[{itemId:'ng_87',chance:GRADE_DROP_CHANCE.A},{itemId:'ng_134',chance:GRADE_DROP_CHANCE.A}]},
{id:'sky_rift',icon:'🌌',nameRu:'Небесный разлом',nameEn:'Sky Rift',minLevel:56,maxLevel:58,grade:'A',
 topDrops:[{itemId:'ng_88',chance:GRADE_DROP_CHANCE.A},{itemId:'ng_135',chance:GRADE_DROP_CHANCE.A}]},
{id:'fallen_throne',icon:'👑',nameRu:'Трон Павших',nameEn:'Throne of the Fallen',minLevel:59,maxLevel:60,grade:'A',
 topDrops:[{itemId:'ng_89',chance:GRADE_DROP_CHANCE.A},{itemId:'ng_90',chance:GRADE_DROP_CHANCE.A}]}
];
const FUTURE_ZONES={};
PLANNED_ZONES.forEach(z=>{FUTURE_ZONES[z.id]=z});
function getFutureZone(id){return (id&&FUTURE_ZONES[id])||null}
function getFutureZoneDrops(id){
 const z=getFutureZone(id);
 if(!z)return null;
 return {
  regular:buildRegularDrops(z.grade,z.topDrops),
  boss:z.boss?buildBossDrops(z.boss.grade,z.boss.topDrop):null
 };
}
