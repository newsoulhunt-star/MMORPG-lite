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
},
dragon_cliffs:{
 id:'dragon_cliffs',icon:'🐉',nameRu:'Драконьи утёсы',nameEn:'Dragon Cliffs',minLevel:31,maxLevel:35,
 descRu:'Раскалённые утёсы, где гнездятся виверны, дрейки и культисты пламени.',
 descEn:'Scorched cliffs where wyverns, drakes and flame cultists make their nests.',
 eliteTrophies:[],
 enemies:[
 {id:'cliff_wyvern',name:'Скальный виверн',classLabel:'Виверна',level:32,archetype:'fast',avatar:'🦎',attackIntervalMs:1700,weaponSound:'beast_bite',hp:1550,pAtk:96,pDef:162,critChance:11,critResist:0,
 xp:2114,rewardCredits:460},
 {id:'drake_guardian',name:'Дрейк-страж',classLabel:'Дрейк',level:33,archetype:'tank',avatar:'🐉',attackIntervalMs:2900,weaponSound:'beast_growl',hp:2900,pAtk:104,pDef:205,critChance:9,critResist:0,
 xp:3061,rewardCredits:510},
 {id:'flame_cultist',name:'Культист пламени',classLabel:'Культист',level:33,archetype:'caster',avatar:'🧙',attackIntervalMs:2400,weaponSound:'spell_cast',hp:1600,pAtk:108,pDef:162,critChance:10,critResist:0,
 xp:2639,rewardCredits:500},
 {id:'ember_zealot',name:'Огненный фанатик',classLabel:'Фанатик',level:34,archetype:'glass',avatar:'🪓',attackIntervalMs:1900,weaponSound:'sword_swish',hp:1450,pAtk:118,pDef:175,critChance:13,critResist:0,
 xp:3153,rewardCredits:530},
 {id:'flame_dragon',name:'Огнедышащий дракон',classLabel:'Дракон',level:35,archetype:'boss',avatar:'🐉',attackIntervalMs:2700,isBoss:true,bossMechanic:true,weaponSound:'beast_growl',hp:42000,pAtk:295,pDef:275,critChance:14,critResist:0,
 xp:41790,rewardCredits:9000,
 mechanic:{id:'dragon_breath',name:'Дыхание пламени',icon:'🔥',hitIcon:'💨',missIcon:'🔥',firstDelayMs:3200,intervalMs:9500,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.6,bonusPct:0.09,missEffect:'poison',poisonPct:0.35,poisonMs:5000,phase2Pct:0.5,phase2IntervalMult:0.75,phase2ExtraCircles:1,
 startRu:'уклонитесь от выдоха дракона, иначе пламя обожжёт! ',startEn:'dodge the dragon’s breath or the flames will scorch you! ',missRu:'пламя опаляет! ',missEn:'flames scorch you! ',hitRu:'пламя отражено! ',hitEn:'flames deflected! ',tapRu:'Нажмите, чтобы отразить пламя',tapEn:'Tap to deflect the flames',descRu:'Фазовый бой: круги пламени — успейте отразить, иначе получите ожог; на 50% HP дракон свирепеет',descEn:'Phased fight: deflect flame circles in time or get burned; at 50% HP the dragon turns ferocious',poisonRu:'пламя обжигает! ',poisonEn:'flames burn! ',phaseRu:'дракон впадает в ярость! ',phaseEn:'the dragon flies into a rage! '}}
 ]
},
lost_temple:{
 id:'lost_temple',icon:'🏛',nameRu:'Затерянный храм',nameEn:'Lost Temple',minLevel:34,maxLevel:38,
 descRu:'Затерянный в джунглях храм: каменные стражи, жрецы-отступники и древние идолы.',
 descEn:'A temple lost in the jungle: stone guardians, renegade priests and ancient idols.',
 eliteTrophies:[],
 enemies:[
 {id:'temple_guardian',name:'Страж храма',classLabel:'Страж храма',level:35,archetype:'tank',avatar:'🗿',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:3300,pAtk:118,pDef:230,critChance:9,critResist:0,
 xp:4040,rewardCredits:560},
 {id:'jungle_stalker',name:'Джунглевый хищник',classLabel:'Хищник',level:36,archetype:'fast',avatar:'🐆',attackIntervalMs:1600,weaponSound:'beast_bite',hp:2000,pAtk:125,pDef:205,critChance:12,critResist:0,
 xp:3680,rewardCredits:600},
 {id:'temple_priest',name:'Жрец-отступник',classLabel:'Жрец',level:36,archetype:'caster',avatar:'🧙‍♂️',attackIntervalMs:2400,weaponSound:'spell_cast',hp:2050,pAtk:128,pDef:215,critChance:10,critResist:0,
 xp:4000,rewardCredits:610},
 {id:'temple_assassin',name:'Убийца храма',classLabel:'Убийца',level:37,archetype:'glass',avatar:'🥷',attackIntervalMs:1800,weaponSound:'dagger_swish',hp:1900,pAtk:150,pDef:225,critChance:14,critResist:0,
 xp:4779,rewardCredits:660},
 {id:'high_priest',name:'Верховный жрец',classLabel:'Верховный жрец',level:38,archetype:'boss',avatar:'🧙',attackIntervalMs:2600,isBoss:true,bossMechanic:true,weaponSound:'spell_cast',hp:52000,pAtk:360,pDef:335,critChance:15,critResist:0,
 xp:63330,rewardCredits:12000,
 mechanic:{id:'temple_sigils',name:'Знаки храма',icon:'🔯',hitIcon:'✅',missIcon:'❌',mode:'rune',runes:['☀️','🌙','⭐','🔱','🕯','💀'],firstDelayMs:3500,intervalMs:9500,circlesMin:3,circlesMax:4,timerMsMin:4000,timerMsMax:5000,damageMult:2.1,bonusPct:0.10,
 startRu:'нажмите верный знак, чтобы разрушить чары жреца! ',startEn:'tap the correct sigil to break the priest’s spell! ',missRu:'неверный знак! ',missEn:'wrong sigil! ',hitRu:'верный знак — чары жреца рассеяны! ',hitEn:'correct sigil — the priest’s spell is broken! ',tapRu:'Нажмите на верный знак',tapEn:'Tap the correct sigil',runeRu:'Нажмите знак: ',runeEn:'Tap the sigil: ',descRu:'Знаки храма: найдите и нажмите правильный знак',descEn:'Temple sigils: find and tap the correct sigil'}}
 ]
},
frost_bastion:{
 id:'frost_bastion',icon:'❄️',nameRu:'Мёрзлый бастион',nameEn:'Frozen Bastion',minLevel:36,maxLevel:40,
 descRu:'Промёрзшая крепость на краю мира: ледяные големы, призраки и морозные волки.',
 descEn:'A frozen fortress at the edge of the world: ice golems, revenants and frost wolves.',
 eliteTrophies:[],
 enemies:[
 {id:'frost_wolf',name:'Морозный волк',classLabel:'Зверь',level:37,archetype:'fast',avatar:'🐺',attackIntervalMs:1500,weaponSound:'beast_bite',hp:2100,pAtk:130,pDef:222,critChance:12,critResist:0,
 xp:4227,rewardCredits:650},
 {id:'ice_golem',name:'Ледяной голем',classLabel:'Голем',level:38,archetype:'tank',avatar:'🧊',attackIntervalMs:3200,weaponSound:'blunt_hit',hp:4000,pAtk:140,pDef:285,critChance:9,critResist:0,
 xp:6122,rewardCredits:740},
 {id:'frost_revenant',name:'Морозный призрак',classLabel:'Призрак',level:39,archetype:'caster',avatar:'👻',attackIntervalMs:2400,weaponSound:'spell_cast',hp:2550,pAtk:150,pDef:265,critChance:11,critResist:0,
 xp:6063,rewardCredits:790},
 {id:'snow_hunter',name:'Снежный охотник',classLabel:'Охотник',level:39,archetype:'normal',avatar:'🏹',attackIntervalMs:2300,weaponSound:'sword_swish',hp:2530,pAtk:150,pDef:258,critChance:10,critResist:0,
 xp:4850,rewardCredits:770},
 {id:'frost_king',name:'Король Стужи',classLabel:'Король Стужи',level:40,archetype:'boss',avatar:'👑',attackIntervalMs:2800,isBoss:true,bossMechanic:true,weaponSound:'sword_swish',hp:66000,pAtk:420,pDef:380,critChance:15,critResist:0,
 xp:83580,rewardCredits:15000,
 mechanic:{id:'frost_armor',name:'Ледяная броня',icon:'❄️',hitIcon:'💥',missIcon:'🧊',firstDelayMs:3400,intervalMs:10000,circlesMin:2,circlesMax:4,timerMsMin:2800,timerMsMax:3800,damageMult:2.7,bonusPct:0.08,armorReduction:0.4,armorBreakMs:6000,phase2Pct:0.4,phase2IntervalMult:0.8,phase2ExtraCircles:1,
 startRu:'разбейте ледяные круги и пробейте броню короля! ',startEn:'shatter the ice circles and break the king’s armor! ',missRu:'ледяной удар! ',missEn:'icy strike! ',hitRu:'лёд расколот! ',hitEn:'the ice is shattered! ',tapRu:'Нажмите, чтобы разбить лёд',tapEn:'Tap to shatter the ice',descRu:'Ледяные круги: успейте разбить их, чтобы снять броню короля; на 40% HP стужа усиливается',descEn:'Ice circles: shatter them in time to strip the king’s armor; at 40% HP the frost intensifies',armorRu:'Ледяная броня короля: получаемый урон снижен на 40%',armorEn:'The Frost King’s ice armor: damage taken reduced by 40%',phaseRu:'король сковывает всё вокруг льдом! ',phaseEn:'the king freezes everything around him! '}}
 ]
},
dark_cathedral:{
 id:'dark_cathedral',icon:'⛪',nameRu:'Тёмный собор',nameEn:'Dark Cathedral',minLevel:41,maxLevel:45,
 descRu:'Осквернённый собор Бездны: падшие жрецы, гаргульи и кровавые рыцари.',
 descEn:'A desecrated cathedral of the Abyss: fallen priests, gargoyles and blood knights.',
 eliteTrophies:[],
 enemies:[
 {id:'cathedral_gargoyle',name:'Гаргулья собора',classLabel:'Гаргулья',level:42,archetype:'tank',avatar:'🗿',attackIntervalMs:3000,weaponSound:'blunt_hit',hp:5320,pAtk:188,pDef:345,critChance:10,critResist:0,
 xp:10660,rewardCredits:1000},
 {id:'fallen_priest',name:'Падший жрец',classLabel:'Жрец',level:43,archetype:'caster',avatar:'🧙',attackIntervalMs:2400,weaponSound:'spell_cast',hp:3350,pAtk:200,pDef:330,critChance:11,critResist:0,
 xp:10556,rewardCredits:1050},
 {id:'shadow_hound',name:'Теневой пёс',classLabel:'Тварь',level:43,archetype:'fast',avatar:'🐕',attackIntervalMs:1500,weaponSound:'beast_bite',hp:3000,pAtk:200,pDef:330,critChance:12,critResist:0,
 xp:9712,rewardCredits:1030},
 {id:'blood_knight',name:'Кровавый рыцарь',classLabel:'Рыцарь',level:44,archetype:'glass',avatar:'⚔️',attackIntervalMs:1900,weaponSound:'sword_swish',hp:3200,pAtk:245,pDef:360,critChance:15,critResist:0,
 xp:12611,rewardCredits:1110},
 {id:'abyss_lord',name:'Владыка Бездны',classLabel:'Владыка Бездны',level:45,archetype:'boss',avatar:'😈',attackIntervalMs:2600,isBoss:true,bossMechanic:true,weaponSound:'spell_cast',hp:92000,pAtk:585,pDef:535,critChance:16,critResist:0,
 xp:167145,rewardCredits:22000,
 mechanic:{id:'abyss_rift',name:'Разлом Бездны',icon:'🌀',hitIcon:'✨',missIcon:'🌑',firstDelayMs:3200,intervalMs:9500,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.8,bonusPct:0.09,missEffect:'heal',healPct:0.06,ragePct:0.10,phase2Pct:0.5,phase2IntervalMult:0.75,phase2ExtraCircles:1,healRu:'разлом исцеляет Владыку: ',healEn:'the rift heals the Lord: ',
 startRu:'закройте разломы, иначе Владыка восстановит силы! ',startEn:'seal the rifts or the Lord will restore his strength! ',missRu:'разлом открыт! ',missEn:'the rift opens! ',hitRu:'разлом закрыт! ',hitEn:'the rift is sealed! ',tapRu:'Нажмите, чтобы закрыть разлом',tapEn:'Tap to seal the rift',descRu:'Разломы Бездны: успейте закрыть, иначе босс лечится и усиливает атаку; на 50% HP вторая фаза',descEn:'Abyss rifts: seal them in time or the boss heals and grows stronger; at 50% HP phase two begins',phaseRu:'Владыка призывает всю мощь Бездны! ',phaseEn:'the Lord calls upon the full might of the Abyss! '}}
 ]
},
sky_fortress:{
 id:'sky_fortress',icon:'☁️',nameRu:'Заоблачная крепость',nameEn:'Sky Fortress',minLevel:44,maxLevel:48,
 descRu:'Парящая в облаках цитадель: небесные стражи, грозовые грифоны и великаны.',
 descEn:'A citadel floating among the clouds: sky sentinels, storm griffins and giants.',
 eliteTrophies:[],
 enemies:[
 {id:'sky_sentinel',name:'Небесный стражник',classLabel:'Стражник',level:45,archetype:'normal',avatar:'🛡',attackIntervalMs:2300,weaponSound:'sword_swish',hp:3860,pAtk:226,pDef:389,critChance:11,critResist:0,
 xp:11143,rewardCredits:1200},
 {id:'storm_griffin',name:'Грозовой грифон',classLabel:'Грифон',level:46,archetype:'fast',avatar:'🦅',attackIntervalMs:1600,weaponSound:'beast_bite',hp:3550,pAtk:255,pDef:380,critChance:13,critResist:0,
 xp:14720,rewardCredits:1270},
 {id:'cloud_giant',name:'Облачный великан',classLabel:'Великан',level:46,archetype:'tank',avatar:'🌩',attackIntervalMs:3100,weaponSound:'blunt_hit',hp:7100,pAtk:245,pDef:500,critChance:10,critResist:0,
 xp:18560,rewardCredits:1320},
 {id:'wind_acolyte',name:'Ветряной послушник',classLabel:'Послушник',level:47,archetype:'caster',avatar:'🧙‍♀️',attackIntervalMs:2400,weaponSound:'spell_cast',hp:4200,pAtk:270,pDef:425,critChance:12,critResist:0,
 xp:18379,rewardCredits:1400},
 {id:'sky_keeper',name:'Хранитель Неба',classLabel:'Хранитель Неба',level:48,archetype:'boss',avatar:'🦅',attackIntervalMs:2700,isBoss:true,bossMechanic:true,weaponSound:'spell_cast',hp:118000,pAtk:720,pDef:660,critChance:16,critResist:0,
 xp:253350,rewardCredits:29000,
 mechanic:{id:'sky_storm',name:'Небесная буря',icon:'🌩',hitIcon:'💨',missIcon:'⚡',firstDelayMs:3200,intervalMs:9500,circlesMin:2,circlesMax:3,timerMsMin:3000,timerMsMax:4000,damageMult:2.5,bonusPct:0.09,missEffect:'summon',maxAdds:2,phase2Pct:0.45,phase2IntervalMult:0.75,phase2ExtraCircles:1,
 minion:{id:'storm_sprite',name:'Грозовой дух',classLabel:'Дух',level:46,archetype:'fast',avatar:'⚡',attackIntervalMs:1800,weaponSound:'spell_cast',hp:1300,pAtk:220,pDef:300,critChance:8,critResist:0,xp:0,rewardCredits:0},
 startRu:'разгоните круги бури, иначе призовёт грозовых духов! ',startEn:'dispel the storm circles or storm spirits will be summoned! ',missRu:'удар молнии! ',missEn:'lightning strike! ',hitRu:'буря отведена! ',hitEn:'the storm is deflected! ',tapRu:'Нажмите, чтобы развеять бурю',tapEn:'Tap to dispel the storm',descRu:'Фазовый бой: круги бури — успейте развеять, иначе появятся грозовые духи; на 45% HP буря усиливается',descEn:'Phased fight: dispel storm circles in time or storm spirits appear; at 45% HP the storm intensifies',summonRu:'вырывается из бури! ',summonEn:'bursts out of the storm! ',phaseRu:'небеса содрогаются от бури! ',phaseEn:'the heavens shake with the storm! '}}
 ]
},
halls_of_ancients:{
 id:'halls_of_ancients',icon:'🏛',nameRu:'Чертоги Древних',nameEn:'Halls of the Ancients',minLevel:47,maxLevel:50,
 descRu:'Чертоги угасшей цивилизации: древние стражи, рунные призраки и колоссы.',
 descEn:'Halls of a fallen civilisation: ancient sentinels, rune wraiths and colossi.',
 eliteTrophies:[],
 enemies:[
 {id:'ancient_sentinel',name:'Древний часовой',classLabel:'Страж',level:48,archetype:'tank',avatar:'🗿',attackIntervalMs:3200,weaponSound:'blunt_hit',hp:8100,pAtk:276,pDef:520,critChance:11,critResist:0,
 xp:24491,rewardCredits:1500},
 {id:'rune_wraith',name:'Рунный призрак',classLabel:'Призрак',level:49,archetype:'caster',avatar:'👻',attackIntervalMs:2400,weaponSound:'spell_cast',hp:4900,pAtk:296,pDef:500,critChance:12,critResist:0,
 xp:24251,rewardCredits:1600},
 {id:'obsidian_assassin',name:'Обсидиановый убийца',classLabel:'Убийца',level:49,archetype:'glass',avatar:'🥷',attackIntervalMs:1800,weaponSound:'dagger_swish',hp:4500,pAtk:360,pDef:490,critChance:16,critResist:0,
 xp:25221,rewardCredits:1620},
 {id:'marble_colossus',name:'Мраморный колосс',classLabel:'Колосс',level:50,archetype:'normal',avatar:'🏛',attackIntervalMs:2900,weaponSound:'blunt_hit',hp:5500,pAtk:318,pDef:548,critChance:11,critResist:0,
 xp:22286,rewardCredits:1700},
 {id:'ancient_guardian',name:'Древний Страж',classLabel:'Древний Страж',level:50,archetype:'boss',bossGrade:'A',avatar:'🗿',attackIntervalMs:2700,isBoss:true,bossMechanic:true,weaponSound:'blunt_hit',hp:145000,pAtk:840,pDef:760,critChance:18,critResist:0,
 xp:334290,rewardCredits:36000,
 mechanic:{id:'ancient_wrath',name:'Гнев Древних',icon:'🏛',hitIcon:'✨',missIcon:'💥',firstDelayMs:3200,intervalMs:9500,circlesMin:3,circlesMax:4,timerMsMin:3000,timerMsMax:4000,damageMult:2.8,bonusPct:0.08,armorReduction:0.35,armorBreakMs:6000,missEffect:'poison',poisonPct:0.35,poisonMs:6000,phase2Pct:0.5,phase2IntervalMult:0.65,phase2ExtraCircles:1,
 startRu:'отразите гнев Древних и пробейте каменную броню стража! ',startEn:'deflect the wrath of the Ancients and break the guardian’s stone armor! ',missRu:'древнее пламя опаляет! ',missEn:'ancient flame scorches you! ',hitRu:'удар Древних отражён! ',hitEn:'the ancient blow is deflected! ',tapRu:'Нажмите, чтобы отразить удар',tapEn:'Tap to deflect the blow',descRu:'Финальный босс: круги гнева, каменная броня и вторая фаза на 50% HP',descEn:'Final boss: circles of wrath, stone armor and a second phase at 50% HP',armorRu:'Каменная броня стража: получаемый урон снижен на 35%',armorEn:'The guardian’s stone armor: damage taken reduced by 35%',poisonRu:'древнее пламя обжигает! ',poisonEn:'ancient flames burn! ',phaseRu:'страж пробуждает всю мощь Чертогов! ',phaseEn:'the guardian awakens the full might of the Halls! '}}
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
   Top-оружие (кинжалы и луки) падает только с боссов; Top-броня/бижутерия — с обычных мобов своего грейда. */
const ZONE_GRADES={forest:'NG',gnoll_camp:'D',ruins:'D',swamps:'D',flooded_mines:'C',smugglers_bay:'C',ash_graveyard:'C',
 dragon_cliffs:'C',lost_temple:'C',frost_bastion:'C',dark_cathedral:'B',sky_fortress:'B',halls_of_ancients:'B'};
const MOB_TOP_DROPS={
 rat:['ng_97','ng_29'],boar:['ng_28','ng_98'],wolf:['ng_26','ng_99'],bear:['ng_27','ng_30'],
 bone_hound:['ng_44'],cursed_acolyte:['ng_106'],rune_golem:['ng_41'],bog_lurker:['ng_45'],mire_hydra:['ng_42'],swamp_witch:['ng_108'],miner_spirit:['ng_107'],stone_golem:['ng_43'],
 ash_zombie:['ng_59'],ash_ghoul:['ng_116'],
 drake_guardian:['ng_56'],flame_cultist:['ng_115'],temple_guardian:['ng_57'],temple_assassin:['ng_60'],
 ice_golem:['ng_58'],frost_revenant:['ng_117'],cathedral_gargoyle:['ng_71'],fallen_priest:['ng_125'],blood_knight:['ng_74'],
 sky_sentinel:['ng_72'],storm_griffin:['ng_75'],wind_acolyte:['ng_124'],ancient_sentinel:['ng_73'],rune_wraith:['ng_126']
};
const BOSS_TOP_DROPS={alpha_wolf:[['ng_3',BOSS_TOP_CHANCE.NG],['ng_138',BOSS_TOP_CHANCE.NG]],swamp_mother:[['ng_6',BOSS_TOP_CHANCE.D],['ng_141',BOSS_TOP_CHANCE.D]],flame_dragon:[['ng_9',BOSS_TOP_CHANCE.C],['ng_144',BOSS_TOP_CHANCE.C]],abyss_lord:[['ng_12',BOSS_TOP_CHANCE.B],['ng_147',BOSS_TOP_CHANCE.B]],ancient_guardian:[['ng_15',BOSS_TOP_CHANCE.A],['ng_150',BOSS_TOP_CHANCE.A]]};
/* Свитки заточки: NG/D/C/B падают с обычных мобов (броня 15/12/8/5%, оружие 8/6/4/2.5%),
   A и B вне B-зон — редко с высокоуровневых мобов (25+/29+), в основном с боссов/элиток
   (партии 3–10) и сложных/повторяемых квестов. */
const SCROLL_DROP_CHANCES={NG:{armor:0.15,weapon:0.08},D:{armor:0.12,weapon:0.06},C:{armor:0.08,weapon:0.04},B:{armor:0.05,weapon:0.025}};
const HIGH_MOB_B_SCROLL_CHANCE={armor:0.01,weapon:0.004};
const HIGH_MOB_A_SCROLL_CHANCE={armor:0.005,weapon:0.002};
function buildEnemyScrollDrops(zoneGrade,enemy){
 const list=[];
 if(!enemy)return list;
 const g=(enemy.bossGrade||zoneGrade),lower=g.toLowerCase();
 if(enemy.isBoss){
  if((enemy.level||0)>=20)list.push({scrollId:'scroll_mystic',chance:0.35,min:1,max:2});
  list.push({scrollId:'scroll_'+lower+'_armor',chance:1,min:3,max:10,guaranteed:true});
  list.push({scrollId:'scroll_'+lower+'_weapon',chance:1,min:3,max:10,guaranteed:true});
  if(g==='C'){
   list.push({scrollId:'scroll_b_armor',chance:1,min:1,max:3,guaranteed:true});
   list.push({scrollId:'scroll_b_weapon',chance:0.5,min:1,max:2});
   if((enemy.level||0)>=27){
    list.push({scrollId:'scroll_a_armor',chance:0.5,min:1,max:2});
    list.push({scrollId:'scroll_a_weapon',chance:0.25,min:1,max:1});
   }
  }else if(g==='B'){
   list.push({scrollId:'scroll_a_armor',chance:0.5,min:1,max:2});
   list.push({scrollId:'scroll_a_weapon',chance:0.25,min:1,max:1});
  }
 }else{
  const ch=SCROLL_DROP_CHANCES[g]||SCROLL_DROP_CHANCES.C;
  list.push({scrollId:'scroll_'+lower+'_armor',chance:ch.armor,min:1,max:1});
  list.push({scrollId:'scroll_'+lower+'_weapon',chance:ch.weapon,min:1,max:1});
  if(g!=='B'&&(enemy.level||0)>=25){
   list.push({scrollId:'scroll_b_armor',chance:HIGH_MOB_B_SCROLL_CHANCE.armor,min:1,max:1});
   list.push({scrollId:'scroll_b_weapon',chance:HIGH_MOB_B_SCROLL_CHANCE.weapon,min:1,max:1});
  }
  if(g!=='A'&&(enemy.level||0)>=29){
   list.push({scrollId:'scroll_a_armor',chance:HIGH_MOB_A_SCROLL_CHANCE.armor,min:1,max:1});
   list.push({scrollId:'scroll_a_weapon',chance:HIGH_MOB_A_SCROLL_CHANCE.weapon,min:1,max:1});
  }
 }
 return list;
}
Object.keys(HUNT_ZONES).forEach(zid=>{
 const zone=HUNT_ZONES[zid],grade=ZONE_GRADES[zid];
 zone.enemies.forEach(e=>{
  const dg=e.bossGrade||grade;
  if(e.isBoss){
   const top=(BOSS_TOP_DROPS[e.id]||[]).map(x=>({itemId:x[0],chance:x[1]}));
   e.drops=buildBossDrops(dg,top);
   const mysticMap={
    swamp_mother:[['pendant_dragon',0.06]],
    mountain_spirit:[['pendant_dragon',0.08],['mask_piercing',0.04]],
    captain_deadeye:[['mask_piercing',0.06],['gem_ruby',0.05],['gem_sapphire',0.05]],
    first_necromancer:[['cloak_ashengard',0.04],['gem_zircon',0.05],['gem_spinel',0.05]],
    flame_dragon:[['talisman_valendor',0.04],['talisman_authority',0.04],['gem_onyx',0.05]],
    high_priest:[['talisman_eva',0.04],['talisman_speed',0.04],['gem_opal',0.05]],
    frost_king:[['crown_hero',0.04],['agathion_ignis',0.04],['gem_beryl',0.05]],
    abyss_lord:[['talisman_abyss',0.05],['agathion_nebula',0.05],['agathion_procella',0.05],['agathion_petram',0.05]],
    sky_keeper:[['talisman_terminus',0.05],['agathion_joy',0.05],['agathion_dragon_egg',0.04]],
    ancient_guardian:[['talisman_terminus',0.08],['talisman_abyss',0.08],['agathion_dragon_egg',0.08],['crown_hero',0.08],['cloak_ashengard',0.08]]
   };
   (mysticMap[e.id]||[]).forEach(x=>e.drops.push({itemId:x[0],chance:x[1],min:1,max:1}));
  }else{
   const top=(MOB_TOP_DROPS[e.id]||[]).map(id=>({itemId:id,chance:GRADE_DROP_CHANCE[NG_CATALOG[id].grade]}));
   e.drops=buildRegularDrops(dg,top);
  }
  e.scrollDrops=buildEnemyScrollDrops(dg,e);
 });
});
/* Будущие зоны 51–60 (GDD 7.1): заготовки id/названий/диапазонов/Top-дропов без мобов и боёв.
   A: четыре зоны 50–60. У боссов — Top-оружие своего грейда (если задано) и 2–4 материала грейда босса. */
const PLANNED_ZONES=[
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
