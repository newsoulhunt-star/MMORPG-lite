/* Грейды предметов: NG без ограничений по уровню, D/C/B/A/S — с 10/25/40/50/60 ур. */
const ITEM_GRADES=['NG','D','C','B','A','S'];
const GRADE_LEVELS={NG:0,D:10,C:25,B:40,A:50,S:60,SPECIAL:0};
/* Каталог NG–A: 15 кинжалов, 15 кожаных сетов по 5 частей, 15 наборов бижутерии по 3 предмета и 15 луков.
   ID присваиваются последовательно ng_1…ng_150 (луки добавлены в конец ng_136…ng_150), иконки — по типу слота/оружия. */
const ITEM_ICONS={dagger:'🗡',bow:'🏹',helmet:'🪖',armor:'👕',pants:'👖',gloves:'🧤',boots:'🥾',ring:'💍',earring:'💎',amulet:'📿'};
const CATALOG_GRADES=['NG','D','C','B','A'];
const CATALOG_TIERS=['low','mid','top'];
const WEAPON_CATALOG=[
['NG','low','Кинжал','Dagger',6],['NG','mid','Кинжал Скелета','Skeleton Dagger',16],['NG','top','Мечелом','Sword Breaker',27],
['D','low','Кованый Кинжал','Crafted Dagger',35],['D','mid','Кукри','Kukuri',56],['D','top','Мифриловый Кинжал','Mithril Dagger',80],
['C','low','Кинжал Тёмных Эльфов','Dark Elven Dagger',96],['C','mid','Стилет','Stiletto',115],['C','top','Кристальный Кинжал','Crystal Dagger',136],
['B','low','Кинжал Мертвеца',"Deadman's Dagger",154],['B','mid','Крис','Kris',170],['B','top','Кинжал Демона',"Demon's Dagger",188],
['A','low','Кровавая Орхидея','Bloody Orchid',206],['A','mid','Секач Наги','Naga Storm',225],['A','top','Кинжал Монарха Льда',"Frost Lord's Dagger",245]
];
const BOW_CATALOG=[
 ['NG','low','Короткий Лук','Short Bow',15],['NG','mid','Лесной Лук','Forest Bow',30],['NG','top','Составной Лук','Composite Bow',50],
 ['D','low','Усиленный Лук','Reinforced Bow',75],['D','mid','Гастрафет','Gastraphetes',105],['D','top','Лёгкий Лук','Light Bow',140],
 ['C','low','Кристаллизованный Ледяной Лук','Crystallized Ice Bow',180],['C','mid','Стихийный Лук','Elemental Bow',225],['C','top','Лук Превосходства','Eminence Bow',275],
 ['B','low','Снайпер Сел Махум','Sel Mahum Sniper',330],['B','mid','Длинный Лук Тёмных Эльфов','Dark Elven Long Bow',390],['B','top','Лук Опасности','Bow of Peril',455],
 ['A','low','Лук Резни','Carnage Bow',525],['A','mid','Лук Души','Soul Bow',600],['A','top','Лук Шиид',"Shyeed's Bow",680]
];
const ARMOR_SET_CATALOG=[
{grade:'NG',tier:'low',name:'Кожаный Комплект',nameEn:'Leather Set',bonuses:{pDefPct:0.02,hp:30},pieces:[
 ['helmet','Кожаная Шляпа','Leather Cap',13],['armor','Рубаха Ученика',"Apprentice's Shirt",35],['pants','Бриджи Ученика',"Apprentice's Breeches",22],['gloves','Короткие Перчатки','Short Gloves',9],['boots','Ботинки Ученика',"Apprentice's Shoes",9]]},
{grade:'NG',tier:'mid',name:'Деревянный Комплект',nameEn:'Wooden Set',bonuses:{pDefPct:0.03,hp:50,atkSpdPct:0.01},pieces:[
 ['helmet','Деревянный Шлем','Wooden Helmet',18],['armor','Деревянный Доспех','Wooden Armor',49],['pants','Деревянные Набедренники','Wooden Gaiters',30],['gloves','Простые Перчатки','Simple Gloves',12],['boots','Кожаные Ботинки','Leather Shoes',12]]},
{grade:'NG',tier:'top',name:'Комплект Оруженосца',nameEn:"Squire's Set",bonuses:{agi:1,pDefPct:0.04,hp:80,atkSpdPct:0.02},pieces:[
 ['helmet','Шлем из Толстой Кожи','Hard Leather Helmet',26],['armor','Рубаха Оруженосца',"Squire's Shirt",68],['pants','Бриджи Оруженосца',"Squire's Pants",43],['gloves','Наручи Оруженосца',"Squire's Bracers",17],['boots','Сапоги Оруженосца',"Squire's Boots",17]]},
{grade:'D',tier:'low',name:'Комплект Звериной Шкуры',nameEn:'Puma Skin Set',bonuses:{str:1,atkSpdPct:0.02,pDefPct:0.045,hp:110},pieces:[
 ['helmet','Шлем из Звериной Шкуры','Puma Skin Helmet',27],['armor','Куртка из Звериной Шкуры','Puma Skin Jacket',73],['pants','Набедренники из Звериной Шкуры','Puma Skin Gaiters',46],['gloves','Перчатки из Звериной Шкуры','Puma Skin Gloves',18],['boots','Сапоги из Звериной Шкуры','Puma Skin Boots',18]]},
{grade:'D',tier:'mid',name:'Укреплённый Кожаный Комплект',nameEn:'Reinforced Leather Set',bonuses:{str:1,agi:1,atkSpdPct:0.03,pDefPct:0.05,hp:140},pieces:[
 ['helmet','Укреплённый Кожаный Шлем','Reinforced Leather Helmet',30],['armor','Укреплённая Кожаная Рубаха','Reinforced Leather Shirt',80],['pants','Укреплённые Кожаные Набедренники','Reinforced Leather Gaiters',50],['gloves','Укреплённые Кожаные Перчатки','Reinforced Leather Gloves',20],['boots','Укреплённые Кожаные Сапоги','Reinforced Leather Boots',20]]},
{grade:'D',tier:'top',name:'Мифриловый Комплект',nameEn:'Mithril Set',bonuses:{str:2,agi:1,atkSpdPct:0.05,pDefPct:0.055,hp:180},pieces:[
 ['helmet','Мифриловый Шлем','Mithril Helmet',33],['armor','Мифриловая Рубаха','Mithril Shirt',88],['pants','Мифриловые Набедренники','Mithril Gaiters',55],['gloves','Мифриловые Перчатки','Mithril Gloves',22],['boots','Мифриловые Сапоги','Mithril Boots',22]]},
{grade:'C',tier:'low',name:'Комплект Пластинчатой Кожи',nameEn:'Studded Leather Set',bonuses:{str:2,agi:1,atkSpdPct:0.05,pAtkPct:0.02,pDefPct:0.06,hp:220},pieces:[
 ['helmet','Шлем из Пластинчатой Кожи','Studded Leather Helmet',37],['armor','Доспех из Пластинчатой Кожи','Studded Leather Armor',98],['pants','Набедренники из Пластинчатой Кожи','Studded Leather Gaiters',62],['gloves','Перчатки из Пластинчатой Кожи','Studded Leather Gloves',25],['boots','Сапоги из Пластинчатой Кожи','Studded Leather Boots',25]]},
{grade:'C',tier:'mid',name:'Комплект Тека',nameEn:'Theca Leather Set',bonuses:{str:2,agi:2,atkSpdPct:0.06,pAtkPct:0.03,pDefPct:0.065,hp:260},pieces:[
 ['helmet','Шлем Тека','Theca Leather Helmet',40],['armor','Доспех Тека','Theca Leather Armor',105],['pants','Набедренники Тека','Theca Leather Gaiters',67],['gloves','Перчатки Тека','Theca Leather Gloves',27],['boots','Сапоги Тека','Theca Leather Boots',27]]},
{grade:'C',tier:'top',name:'Комплект Дрейка',nameEn:'Drake Leather Set',bonuses:{str:3,agi:2,atkSpdPct:0.07,pAtkPct:0.04,critRating:15,pDefPct:0.07,hp:310},pieces:[
 ['helmet','Шлем Дрейка','Drake Leather Helmet',43],['armor','Доспех Дрейка','Drake Leather Armor',113],['pants','Набедренники Дрейка','Drake Leather Gaiters',72],['gloves','Перчатки Дрейка','Drake Leather Gloves',29],['boots','Сапоги Дрейка','Drake Leather Boots',29]]},
{grade:'B',tier:'low',name:'Комплект Зубея',nameEn:"Zubei's Leather Set",bonuses:{str:3,agi:2,atkSpdPct:0.08,pAtkPct:0.05,pDefPct:0.075,hp:370},pieces:[
 ['helmet','Шлем Зубея',"Zubei's Helmet",46],['armor','Кожаный Доспех Зубея',"Zubei's Leather Armor",121],['pants','Набедренники Зубея',"Zubei's Leather Gaiters",76],['gloves','Перчатки Зубея',"Zubei's Gloves",31],['boots','Сапоги Зубея',"Zubei's Boots",31]]},
{grade:'B',tier:'mid',name:'Комплект Синего Волка',nameEn:'Blue Wolf Leather Set',bonuses:{str:3,agi:3,atkSpdPct:0.09,pAtkPct:0.06,critRating:20,pDefPct:0.08,hp:440},pieces:[
 ['helmet','Шлем Синего Волка','Blue Wolf Helmet',49],['armor','Кожаный Доспех Синего Волка','Blue Wolf Leather Armor',129],['pants','Набедренники Синего Волка','Blue Wolf Leather Gaiters',82],['gloves','Перчатки Синего Волка','Blue Wolf Gloves',33],['boots','Сапоги Синего Волка','Blue Wolf Boots',33]]},
{grade:'B',tier:'top',name:'Комплект Рока',nameEn:'Doom Leather Set',bonuses:{str:4,agi:3,atkSpdPct:0.10,pAtkPct:0.08,critPowerPct:0.05,pDefPct:0.09,hp:520},pieces:[
 ['helmet','Шлем Рока','Doom Helmet',52],['armor','Кожаный Доспех Рока','Leather Armor of Doom',139],['pants','Набедренники Рока','Leather Gaiters of Doom',87],['gloves','Перчатки Рока','Doom Gloves',35],['boots','Сапоги Рока','Doom Boots',35]]},
{grade:'A',tier:'low',name:'Комплект Кристалла Тьмы',nameEn:'Dark Crystal Leather Set',bonuses:{str:4,agi:3,atkSpdPct:0.11,pAtkPct:0.09,critPowerPct:0.07,pDefPct:0.10,hp:620},pieces:[
 ['helmet','Шлем Кристалла Тьмы','Dark Crystal Helmet',56],['armor','Кожаный Доспех Кристалла Тьмы','Dark Crystal Leather Armor',149],['pants','Поножи Кристалла Тьмы','Dark Crystal Leggings',93],['gloves','Перчатки Кристалла Тьмы','Dark Crystal Gloves',37],['boots','Сапоги Кристалла Тьмы','Dark Crystal Boots',37]]},
{grade:'A',tier:'mid',name:'Комплект Молнии',nameEn:'Lightning Leather Set',bonuses:{str:4,agi:4,atkSpdPct:0.13,pAtkPct:0.11,critRating:30,pDefPct:0.12,hp:750},pieces:[
 ['helmet','Диадема Величия','Majestic Circlet',64],['armor','Кожаный Доспех Молнии','Leather Armor of Lightning',170],['pants','Поножи Молнии','Leather Leggings of Lightning',106],['gloves','Рукавицы Величия','Majestic Gauntlets',42],['boots','Сапоги Величия','Majestic Boots',42]]},
{grade:'A',tier:'top',name:'Комплект Защиты',nameEn:'Protection Leather Set',bonuses:{str:5,agi:4,atkSpdPct:0.15,pAtkPct:0.14,critPowerPct:0.12,lifesteal:0.03,pDefPct:0.15,hp:900},pieces:[
 ['helmet','Шлем Кошмара','Helmet of Nightmare',72],['armor','Кожаный Доспех Защиты','Leather Armor of Protection',190],['pants','Поножи Защиты','Leather Leggings of Protection',119],['gloves','Рукавицы Кошмара','Gauntlets of Nightmare',48],['boots','Сапоги Кошмара','Boots of Nightmare',48]]}
];
const JEWELRY_CATALOG=[
{grade:'NG',tier:'low',name:'Набор Ученика',nameEn:'Apprentice Set',items:[['ring','Магическое Кольцо','Magic Ring',7,0],['earring','Серьга Ученика',"Apprentice's Earring",11,0],['amulet','Ожерелье Магии','Necklace of Magic',15,0]]},
{grade:'NG',tier:'mid',name:'Набор Светлячка',nameEn:'Firefly Set',items:[['ring','Кольцо Светлячка','Ring of Firefly',11,0],['earring','Серьга Мудрости','Earring of Wisdom',16,0],['amulet','Ожерелье Доблести','Necklace of Valor',21,0]]},
{grade:'NG',tier:'top',name:'Коралловый Набор',nameEn:'Coral Set',items:[['ring','Синее Коралловое Кольцо','Blue Coral Ring',14,0],['earring','Коралловая Серьга','Coral Earring',21,0],['amulet','Ожерелье с Синим Алмазом','Blue Diamond Necklace',28,0]]},
{grade:'D',tier:'low',name:'Набор Преданности',nameEn:'Devotion Set',items:[['ring','Кольцо Преданности','Ring of Devotion',16,0],['earring','Серьга Красного Полумесяца','Red Crescent Earring',24,0],['amulet','Ожерелье Преданности','Necklace of Devotion',32,0]]},
{grade:'D',tier:'mid',name:'Набор Черного Жемчуга',nameEn:'Black Pearl Set',items:[['ring','Кольцо Черного Жемчуга','Black Pearl Ring',20,0],['earring','Серьга Тигровый Глаз',"Tiger's Eye Earring",30,0],['amulet','Ожерелье Ближнего Леса','Near Forest Necklace',40,0]]},
{grade:'D',tier:'top',name:'Эльфийский Набор',nameEn:'Elven Set',items:[['ring','Мифриловое Кольцо','Mithril Ring',24,0],['earring','Серьга Зверя Знамения',"Omen Beast's Eye Earring",36,0],['amulet','Ожерелье Тьмы','Necklace of Darkness',48,0]]},
{grade:'C',tier:'low',name:'Бирюзовый Набор',nameEn:'Aquastone Set',items:[['ring','Бирюзовое Кольцо','Aquastone Ring',26,0],['earring','Серьга Лунного Камня','Moonstone Earring',39,0],['amulet','Бирюзовое Ожерелье','Aquastone Necklace',53,0]]},
{grade:'C',tier:'mid',name:'Набор Защиты',nameEn:'Protection Jewelry Set',items:[['ring','Кольцо Защиты','Ring of Protection',29,0],['earring','Серьга Защиты','Earring of Protection',44,0],['amulet','Ожерелье Защиты','Necklace of Protection',59,0]]},
{grade:'C',tier:'top',name:'Благословенный Набор',nameEn:'Blessed Set',items:[['ring','Благословенное Кольцо','Blessed Ring',33,0],['earring','Благословенная Серьга','Blessed Earring',49,0],['amulet','Благословенное Ожерелье','Blessed Necklace',66,0]]},
{grade:'B',tier:'low',name:'Адамантитовый Набор',nameEn:'Adamantite Set',items:[['ring','Адамантитовое Кольцо','Adamantite Ring',36,27],['earring','Адамантитовая Серьга','Adamantite Earring',54,42],['amulet','Адамантитовое Ожерелье','Adamantite Necklace',72,57]]},
{grade:'B',tier:'mid',name:'Набор Благословения',nameEn:'Blessing Set',items:[['ring','Кольцо Благословения','Ring of Blessing',39,27],['earring','Серьга Благословения','Earring of Blessing',59,42],['amulet','Ожерелье Грации','Necklace of Grace',79,57]]},
{grade:'B',tier:'top',name:'Черный Набор',nameEn:'Black Ore Set',items:[['ring','Черное Кольцо','Ring of Black Ore',43,39],['earring','Черная Серьга','Earring of Black Ore',64,60],['amulet','Черное Ожерелье','Necklace of Black Ore',86,78]]},
{grade:'A',tier:'low',name:'Набор Феникса',nameEn:'Phoenix Set',items:[['ring','Кольцо Феникса','Phoenix Ring',47,39],['earring','Серьга Феникса','Phoenix Earring',70,60],['amulet','Ожерелье Феникса','Phoenix Necklace',94,78]]},
{grade:'A',tier:'mid',name:'Набор Величия',nameEn:'Majestic Set',items:[['ring','Кольцо Величия','Majestic Ring',52,51],['earring','Серьга Величия','Majestic Earring',77,75],['amulet','Ожерелье Величия','Majestic Necklace',103,99]]},
{grade:'A',tier:'top',name:'Усиленный Набор Величия',nameEn:'Enhanced Majestic Set',items:[['ring','Усиленное Кольцо Величия','Enhanced Majestic Ring',57,66],['earring','Усиленная Серьга Величия','Enhanced Majestic Earring',85,96],['amulet','Усиленное Ожерелье Величия','Enhanced Majestic Necklace',113,126]]}
];
const SETS={};
const NG_ITEMS=[];
const NG_CATALOG={};
let catalogSeq=0;
function addCatalogItem(def){
 const id='ng_'+(++catalogSeq);
 const item={id:id,name:def.name,nameEn:def.nameEn,icon:def.icon,slot:def.slot,grade:def.grade,tier:def.tier};
 if(def.weaponType)item.weaponType=def.weaponType;
 if(def.armorType)item.armorType=def.armorType;
 if(def.setId)item.setId=def.setId;
 Object.assign(item,def.stats||{});
 NG_ITEMS.push(item);NG_CATALOG[id]=item;
 return item;
}
WEAPON_CATALOG.forEach(w=>addCatalogItem({name:w[2],nameEn:w[3],icon:ITEM_ICONS.dagger,slot:'weapon1',weaponType:'dagger',grade:w[0],tier:w[1],stats:{pAtk:w[4]}}));
ARMOR_SET_CATALOG.forEach(s=>{
 const setId='set_'+s.grade.toLowerCase()+'_'+s.tier;
 const set={id:setId,name:s.name,nameEn:s.nameEn,grade:s.grade,tier:s.tier,items:[],bonuses:s.bonuses};
 SETS[setId]=set;
 s.pieces.forEach(p=>{
  const it=addCatalogItem({name:p[1],nameEn:p[2],icon:ITEM_ICONS[p[0]],slot:p[0],armorType:'light',grade:s.grade,tier:s.tier,setId:setId,stats:{pDef:p[3]}});
  set.items.push(it.id);
 });
});
JEWELRY_CATALOG.forEach(g=>{
 g.items.forEach(p=>{
  const stats={mDef:p[3]};
  if(p[4])stats.hp=p[4];
  addCatalogItem({name:p[1],nameEn:p[2],icon:ITEM_ICONS[p[0]],slot:p[0],grade:g.grade,tier:g.tier,stats:stats});
 });
});
BOW_CATALOG.forEach(w=>addCatalogItem({name:w[2],nameEn:w[3],icon:ITEM_ICONS.bow,slot:'weapon1',weaponType:'bow',grade:w[0],tier:w[1],stats:{pAtk:w[4],twoHanded:true}}));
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
/* Материалы улучшения Mid-крафта: один материал на грейд (mat_ng…mat_a). */
const MATERIALS={
 mat_ng:{id:'mat_ng',name:'Грубая нить',nameEn:'Rough Thread',icon:'🧵',desc:'Базовый материал улучшения для крафта Mid-предметов NG-грейда.',descEn:'Basic upgrade material for crafting NG-grade Mid items.',sellPrice:10},
 mat_d:{id:'mat_d',name:'Осколок руны',nameEn:'Rune Shard',icon:'🪨',desc:'Материал улучшения для крафта Mid-предметов D-грейда.',descEn:'Upgrade material for crafting D-grade Mid items.',sellPrice:80},
 mat_c:{id:'mat_c',name:'Осколок кристалла',nameEn:'Crystal Shard',icon:'💠',desc:'Материал улучшения для крафта Mid-предметов C-грейда.',descEn:'Upgrade material for crafting C-grade Mid items.',sellPrice:400},
 mat_b:{id:'mat_b',name:'Тёмная эссенция',nameEn:'Dark Essence',icon:'🌑',desc:'Материал улучшения для крафта Mid-предметов B-грейда.',descEn:'Upgrade material for crafting B-grade Mid items.',sellPrice:1600},
 mat_a:{id:'mat_a',name:'Звёздная пыль',nameEn:'Starlight Dust',icon:'🌟',desc:'Материал улучшения для крафта Mid-предметов A-грейда.',descEn:'Upgrade material for crafting A-grade Mid items.',sellPrice:5000}
};
const SHOP_MULT={NG:1,D:8,C:40,B:160,A:500}; /* множитель цен Low по грейдам */
const GRADE_MAT_ID={NG:'mat_ng',D:'mat_d',C:'mat_c',B:'mat_b',A:'mat_a'};
const GRADE_MAT_CHANCE={NG:0.35,D:0.2,C:0.12,B:0.1,A:0.08}; /* шанс материала с обычного моба */
const GRADE_MAT_COST={NG:2,D:3,C:4,B:5,A:5}; /* материалов на 1 Mid-предмет */
const GRADE_DROP_CHANCE={NG:0.03,D:0.002,C:0.0002,B:0.00005,A:0.00002}; /* шанс Top-брони/бижи с обычного моба */
const BOSS_TOP_CHANCE={NG:0.25,D:0.10,C:0.04,B:0.02,A:0.01}; /* шанс Top-оружия (кинжала/лука) с босса */
function buildRegularDrops(grade,topDrops){
 const drops=[{matId:GRADE_MAT_ID[grade],chance:GRADE_MAT_CHANCE[grade],min:1,max:1}];
 (topDrops||[]).forEach(t=>{if(t&&t.itemId)drops.push({itemId:t.itemId,chance:t.chance,min:1,max:1})});
 return drops;
}
function buildBossDrops(grade,topDrops){
 const drops=[{matId:GRADE_MAT_ID[grade],chance:1,min:2,max:4,guaranteed:true}];
 (Array.isArray(topDrops)?topDrops:(topDrops?[topDrops]:[])).forEach(t=>{if(t&&t.itemId)drops.push({itemId:t.itemId,chance:t.chance,min:1,max:1})});
 return drops;
}
/* Руды шахты пока не введены (безопасное пустое состояние). */
const ORES=[];
/* Ремесленный квартал: крафтер (35 Mid-рецептов: 5 кинжалов + 5 луков + 25 брони) и ювелир (15 Mid-украшений).
   Рецепт Mid: 1× Low того же слота/типа оружия + материалы грейда + золото = round(цена Low × 1.5).
   Алхимик пока без рецептов (зелья — позже). */
function ngShopPrice(it){
 let sum=(it.pAtk||0)*8+(it.mAtk||0)*8+(it.pDef||0)*6+(it.mDef||0)*6+(it.hp||0)*2+(it.critRating||0)*3+(it.sockets||0)*25;
 return Math.max(20,Math.round(sum));
}
const CRAFTER_RECIPES=[]; /* крафтер: оружие и доспехи */
const ALCHEMIST_RECIPES=[]; /* алхимик: зелья усиления и улучшенные зелья лечения */
const JEWELER_RECIPES=[]; /* ювелир: бижутерия и аксессуары */
const MID_RECIPE_DESC='Создание Mid-предмета: Low-предмет того же слота, материалы грейда и золото.';
const MID_RECIPE_DESC_EN='Craft a Mid item: a Low item of the same slot, grade materials and gold.';
CATALOG_GRADES.forEach(grade=>{
 const matId=GRADE_MAT_ID[grade],qty=GRADE_MAT_COST[grade],mult=SHOP_MULT[grade];
 NG_ITEMS.filter(it=>it.tier==='low'&&it.grade===grade).forEach(low=>{
  const midSet=low.setId?low.setId.replace(/_low$/,'_mid'):undefined;
  const mid=NG_ITEMS.find(it=>it.tier==='mid'&&it.grade===grade&&it.slot===low.slot&&it.setId===midSet&&it.weaponType===low.weaponType);
  if(!mid)return;
  const recipe={id:'craft_'+mid.id,name:mid.name,nameEn:mid.nameEn,icon:mid.icon,desc:MID_RECIPE_DESC,descEn:MID_RECIPE_DESC_EN,sourceItemId:low.id,result:mid.id,cost:{[matId]:qty},gold:Math.round(ngShopPrice(low)*mult*1.5)};
  if(['weapon1','helmet','armor','pants','gloves','boots'].indexOf(low.slot)>=0)CRAFTER_RECIPES.push(recipe);
  else JEWELER_RECIPES.push(recipe);
 });
});
const SHOP_ITEMS=[
{id:'buy_potion',name:'Настойка лекаря',icon:'🧪',price:20,type:'item',
item:{id:'heal_potion',name:'Настойка лекаря',slot:'consumable',icon:'🧪',heal:25}},
...NG_ITEMS.filter(it=>it.tier==='low').map(it=>({id:'buy_'+it.id,name:it.name,icon:it.icon,price:ngShopPrice(it)*SHOP_MULT[it.grade],type:'item',item:it}))
];
/* ============ ЗАТОЧКА: СВИТКИ И КРИСТАЛЛЫ ============ */
const ENCHANT_SCROLLS={};
const ENCHANT_CRYSTALS={};
const ENCHANT_SCROLL_NAMES={NG:['Свиток заточки брони (NG)','Scroll: Enchant Armor (NG)','Свиток заточки оружия (NG)','Scroll: Enchant Weapon (NG)'],D:['Свиток заточки брони (D)','Scroll: Enchant Armor (D)','Свиток заточки оружия (D)','Scroll: Enchant Weapon (D)'],C:['Свиток заточки брони (C)','Scroll: Enchant Armor (C)','Свиток заточки оружия (C)','Scroll: Enchant Weapon (C)'],B:['Свиток заточки брони (B)','Scroll: Enchant Armor (B)','Свиток заточки оружия (B)','Scroll: Enchant Weapon (B)'],A:['Свиток заточки брони (A)','Scroll: Enchant Armor (A)','Свиток заточки оружия (A)','Scroll: Enchant Weapon (A)']};
const ENCHANT_SCROLL_SELL={NG:{armor:60,weapon:120},D:{armor:400,weapon:800},C:{armor:2000,weapon:4000},B:{armor:8000,weapon:16000},A:{armor:30000,weapon:60000}};
CATALOG_GRADES.forEach(grade=>{
 ['armor','weapon'].forEach(type=>{
  const id='scroll_'+grade.toLowerCase()+'_'+type;
  const armor=type==='armor';
  const names=ENCHANT_SCROLL_NAMES[grade];
  const name=armor?names[0]:names[2],nameEn=armor?names[1]:names[3];
  const desc=armor
   ?'Затачивает броню и бижутерию грейда '+grade+' до +10. При неудаче на NG/D/C свиток сгорает, предмет сохраняется.'
   :'Затачивает оружие грейда '+grade+' до +10. При неудаче на NG/D/C свиток сгорает, предмет сохраняется.';
  const descEn=armor
   ?'Enchants armor and jewelry of grade '+grade+' up to +10. On failure for NG/D/C the scroll burns and the item is kept.'
   :'Enchants weapons of grade '+grade+' up to +10. On failure for NG/D/C the scroll burns and the item is kept.';
  ENCHANT_SCROLLS[id]={id,grade,scrollType:type,icon:armor?'🧿':'📜',name,nameEn,desc,descEn,sellPrice:ENCHANT_SCROLL_SELL[grade][type],slot:'scroll',stackable:true};
 });
});
ENCHANT_CRYSTALS.crystal_b={id:'crystal_b',grade:'B',icon:'💎',name:'Кристалл: грейд B',nameEn:'Crystal: B-Grade',desc:'Осколок разрушенного B-предмета. Его можно продать торговцу.',descEn:'A shard of a destroyed B-grade item. Can be sold to a merchant.',sellPrice:12000,slot:'crystal',stackable:true};
ENCHANT_CRYSTALS.crystal_a={id:'crystal_a',grade:'A',icon:'💎',name:'Кристалл: грейд A',nameEn:'Crystal: A-Grade',desc:'Осколок разрушенного A-предмета. Его можно продать торговцу.',descEn:'A shard of a destroyed A-grade item. Can be sold to a merchant.',sellPrice:50000,slot:'crystal',stackable:true};
function getStackDef(id){return ENCHANT_SCROLLS[id]||ENCHANT_CRYSTALS[id]||null}
function isStackDefId(id){return !!(id&&getStackDef(id))}
function makeStackItem(id,count){
 const def=getStackDef(id);
 if(!def)return null;
 return {id:def.id,name:def.name,nameEn:def.nameEn,icon:def.icon,slot:def.slot,stackable:true,grade:def.grade,count:Math.max(1,Math.floor(Number(count)||1)),desc:def.desc,descEn:def.descEn,sellPrice:def.sellPrice};
}
/* Свитки NG/D продаются в лавке чудес; B/A в обычной лавке не продаются */
const ENCHANT_SCROLL_SHOP_PRICES={NG:{armor:120,weapon:240},D:{armor:800,weapon:1600}};
const ENCHANT_SHOP_OFFERS=[];
['NG','D'].forEach(grade=>{
 ['armor','weapon'].forEach(type=>{
  const scroll=ENCHANT_SCROLLS['scroll_'+grade.toLowerCase()+'_'+type];
  ENCHANT_SHOP_OFFERS.push({
   id:'shop_'+scroll.id,name:scroll.name,nameEn:scroll.nameEn,icon:scroll.icon,grade:grade,
   price:ENCHANT_SCROLL_SHOP_PRICES[grade][type],type:'scroll',scrollId:scroll.id,
   vendor:'wonder',tab:'consumables',desc:scroll.desc,descEn:scroll.descEn
  });
 });
});

/* ============ АШЕНГАРД: МИСТИЧЕСКИЕ ПРЕДМЕТЫ (27 шт., заточка +0…+10) ============ */
/* Особое снаряжение (грейд SPECIAL) вне шкалы NG–A: уровни доступа задаются item.reqLevel, заточка — свитком scroll_mystic. */
const MYSTIC_SOCKET_COUNTS=[2,2,3,3,4,4,5,5,6,6,7];
const MYSTIC_CONTAINER_KIND={brooch:'gem',bracelet:'talisman',bracelet1:'talisman',bracelet2:'agathion'};
const MYSTIC_ITEMS=[];
const MYSTIC_CATALOG={};
const MYSTIC_TABLES={};
function defineMysticItem(def,rows){
 const base=Object.assign({},rows[0]);
 const item={id:def.id,name:def.name,nameEn:def.nameEn,icon:def.icon,slot:def.slot,grade:'SPECIAL',reqLevel:def.reqLevel||45,desc:def.desc||'',descEn:def.descEn||''};
 Object.assign(item,base);
 if(def.armorType)item.armorType=def.armorType;
 MYSTIC_ITEMS.push(item);MYSTIC_CATALOG[item.id]=item;MYSTIC_TABLES[item.id]=rows;
 return item;
}
defineMysticItem({id:'brooch_ashengard',name:'Брошь Ашенгарда',nameEn:'Brooch of Ashengard',icon:'🧿',slot:'brooch',reqLevel:45,desc:'Контейнер для камней Ашенгарда: до 7 ячеек.',descEn:'Ashengard gem container: up to 7 slots.'},[
 {pDef:10,mDef:10},{pDef:15,mDef:15},{pDef:22,mDef:22},{pDef:30,mDef:30},{pDef:40,mDef:40,hp:80},{pDef:52,mDef:52,hp:140},{pDef:66,mDef:66,hp:220},{pDef:82,mDef:82,hp:320,critChancePct:0.01},{pDef:100,mDef:100,hp:450,critChancePct:0.02},{pDef:120,mDef:120,hp:600,critChancePct:0.03,dmgTakenReduction:0.01},{pDef:145,mDef:145,hp:800,critChancePct:0.05,dmgTakenReduction:0.02}]);
defineMysticItem({id:'bracelet_talisman',name:'Браслет Талисманов',nameEn:'Talisman Bracelet',icon:'📿',slot:'bracelet',reqLevel:45,desc:'Контейнер для талисманов: до 7 ячеек.',descEn:'Talisman container: up to 7 slots.'},[
 {mDef:8},{mDef:12,hp:30},{mDef:18,hp:60},{mDef:25,hp:100},{mDef:34,hp:150,debuffResist:0.02},{mDef:45,hp:210,debuffResist:0.04},{mDef:58,hp:280,debuffResist:0.06},{mDef:72,hp:360,debuffResist:0.08,str:1,int:1},{mDef:88,hp:450,debuffResist:0.10,str:1,int:1,end:1},{mDef:106,hp:560,debuffResist:0.12,str:2,int:2,end:1},{mDef:125,hp:700,debuffResist:0.15,str:2,int:2,end:2}]);
defineMysticItem({id:'bracelet_agathion',name:'Браслет Агатионов',nameEn:'Agathion Bracelet',icon:'🪬',slot:'bracelet2',reqLevel:45,desc:'Контейнер для агатионов: до 7 ячеек.',descEn:'Agathion container: up to 7 slots.'},[
 {pDef:8,mDef:8},{pDef:12,mDef:12},{pDef:18,mDef:18},{pDef:25,mDef:25},{pDef:34,mDef:34},{pDef:45,mDef:45},{pDef:58,mDef:58,atkSpdPct:0.01,castSpdPct:0.01},{pDef:72,mDef:72,atkSpdPct:0.02,castSpdPct:0.02,agi:1,wis:1},{pDef:88,mDef:88,atkSpdPct:0.03,castSpdPct:0.03,agi:1,wis:1,spr:1},{pDef:106,mDef:106,atkSpdPct:0.04,castSpdPct:0.04,agi:2,wis:2,spr:1},{pDef:125,mDef:125,atkSpdPct:0.05,castSpdPct:0.05,agi:2,wis:2,spr:2}]);
defineMysticItem({id:'pendant_dragon',name:'Подвеска Дракона',nameEn:'Pendant of Dragon',icon:'🐉',slot:'pendant',reqLevel:20,desc:'Драконья подвеска: опыт, защита и сила крита.',descEn:'Dragon pendant: experience, defense and crit power.'},[
 {mDef:15,bonusXp:0.05},{mDef:22,bonusXp:0.10},{mDef:30,bonusXp:0.15},{mDef:40,bonusXp:0.20},{mDef:52,bonusXp:0.25,pAtkPct:0.01,mAtkPct:0.01},{mDef:66,bonusXp:0.30,pAtkPct:0.02,mAtkPct:0.02},{mDef:82,bonusXp:0.35,pAtkPct:0.03,mAtkPct:0.03},{mDef:100,bonusXp:0.40,pAtkPct:0.05,mAtkPct:0.05,critPowerPct:0.05},{mDef:120,bonusXp:0.45,dmgTakenReduction:0.01,pAtkPct:0.07,mAtkPct:0.07,critPowerPct:0.07},{mDef:142,bonusXp:0.50,dmgTakenReduction:0.02,pAtkPct:0.10,mAtkPct:0.10,critPowerPct:0.10},{mDef:165,bonusXp:0.60,dmgTakenReduction:0.03,pAtkPct:0.15,mAtkPct:0.15,critPowerPct:0.15,hp:500}]);
defineMysticItem({id:'belt_guardian',name:'Пояс Стража',nameEn:"Guardian's Belt",icon:'🎗',slot:'belt',reqLevel:10,desc:'Пояс стража: выживаемость, зелья и лечение.',descEn:"Guardian's belt: survivability, potions and healing."},[
 {pDef:12,mDef:8,hp:40},{pDef:16,mDef:11,hp:65,healingEff:0.02},{pDef:21,mDef:15,hp:95,healingEff:0.04},{pDef:27,mDef:20,hp:130,healingEff:0.06},{pDef:35,mDef:26,hp:180,healingEff:0.09,dmgTakenReduction:0.01,str:1,int:1},{pDef:44,mDef:33,hp:240,potionHealFlat:40,healingEff:0.12,dmgTakenReduction:0.02,str:1,int:1,agi:1,wis:1},{pDef:55,mDef:41,hp:310,potionHealFlat:50,healingEff:0.15,dmgTakenReduction:0.03,allStats:1},{pDef:68,mDef:50,hp:400,potionHealFlat:60,healingEff:0.18,dmgTakenReduction:0.04,allStats:2},{pDef:82,mDef:60,hp:500,potionHealFlat:80,healingEff:0.22,dmgTakenReduction:0.05,allStats:3},{pDef:98,mDef:72,hp:620,potionHealFlat:100,healingEff:0.26,dmgTakenReduction:0.06,allStats:4},{pDef:115,mDef:85,hp:760,potionHealFlat:120,healingEff:0.30,dmgTakenReduction:0.08,allStats:5}]);
defineMysticItem({id:'mask_piercing',name:'Маска Пробивания',nameEn:'Piercing Mask',icon:'🎭',slot:'mask',reqLevel:25,desc:'Маска пробивания: атака и пробивание.',descEn:'Piercing mask: attack and penetration.'},[
 {pDef:10,mDef:10,pAtk:5,mAtk:5,pPen:1,mPen:1},{pDef:14,mDef:14,pAtk:10,mAtk:10,pPen:2,mPen:2},{pDef:19,mDef:19,pAtk:15,mAtk:15,pPen:3,mPen:3},{pDef:25,mDef:25,pAtk:20,mAtk:20,pPen:4,mPen:4},{pDef:32,mDef:32,pAtk:28,mAtk:28,pPen:5,mPen:5},{pDef:40,mDef:40,pAtk:38,mAtk:38,pPen:6,mPen:6,critChancePct:0.01},{pDef:49,mDef:49,pAtk:50,mAtk:50,pPen:6,mPen:6,critChancePct:0.02},{pDef:59,mDef:59,pAtk:64,mAtk:64,pPen:7,mPen:7,critChancePct:0.03},{pDef:70,mDef:70,pAtk:80,mAtk:80,pPen:8,mPen:8,critChancePct:0.04},{pDef:82,mDef:82,pAtk:98,mAtk:98,pPen:10,mPen:10,critChancePct:0.05},{pDef:95,mDef:95,pAtk:120,mAtk:120,pPen:15,mPen:15,critChancePct:0.07}]);
defineMysticItem({id:'cloak_ashengard',name:'Плащ Ашенгарда',nameEn:'Cloak of Ashengard',icon:'🧥',slot:'cloak',reqLevel:30,desc:'Плащ Ашенгарда: защита, опыт и крит.',descEn:'Cloak of Ashengard: defense, XP and crit.'},[
 {pDef:18,mDef:18,bonusXp:0.04},{pDef:24,mDef:24,bonusXp:0.06},{pDef:31,mDef:31,bonusXp:0.08},{pDef:39,mDef:39,bonusXp:0.10},{pDef:49,mDef:49,bonusXp:0.13,critPowerPct:0.03,debuffResist:0.02},{pDef:60,mDef:60,bonusXp:0.16,critPowerPct:0.05,debuffResist:0.04},{pDef:73,mDef:73,bonusXp:0.19,critPowerPct:0.07,debuffResist:0.06},{pDef:88,mDef:88,bonusXp:0.22,critPowerPct:0.10,debuffResist:0.08,hp:250},{pDef:105,mDef:105,bonusXp:0.25,critPowerPct:0.13,debuffResist:0.10,hp:400},{pDef:124,mDef:124,bonusXp:0.28,critPowerPct:0.16,debuffResist:0.12,hp:580},{pDef:145,mDef:145,bonusXp:0.32,critPowerPct:0.20,debuffResist:0.15,hp:800}]);
defineMysticItem({id:'crown_hero',name:'Венец Героя',nameEn:"Hero's Circlet",icon:'👑',slot:'crown',reqLevel:45,desc:'Венец героя: крит и мощность умений.',descEn:"Hero's circlet: crit and skill power."},[
 {pDef:16,mDef:16,hp:100,critPowerPct:0.04},{pDef:22,mDef:22,hp:140,critPowerPct:0.06},{pDef:29,mDef:29,hp:190,critPowerPct:0.08},{pDef:37,mDef:37,hp:250,critPowerPct:0.10},{pDef:47,mDef:47,hp:330,critPowerPct:0.13,physSkillPower:0.02,magSkillPower:0.02},{pDef:58,mDef:58,hp:420,critPowerPct:0.16,physSkillPower:0.04,magSkillPower:0.04,pAtkPct:0.02,mAtkPct:0.02},{pDef:71,mDef:71,hp:520,critPowerPct:0.19,physSkillPower:0.06,magSkillPower:0.06,pAtkPct:0.04,mAtkPct:0.04},{pDef:86,mDef:86,hp:640,critPowerPct:0.22,physSkillPower:0.08,magSkillPower:0.08,pAtkPct:0.06,mAtkPct:0.06},{pDef:103,mDef:103,hp:780,critPowerPct:0.26,physSkillPower:0.10,magSkillPower:0.10,pAtkPct:0.08,mAtkPct:0.08},{pDef:122,mDef:122,hp:940,critPowerPct:0.30,physSkillPower:0.12,magSkillPower:0.12,pAtkPct:0.10,mAtkPct:0.10},{pDef:145,mDef:145,hp:1150,critPowerPct:0.35,physSkillPower:0.15,magSkillPower:0.15,pAtkPct:0.15,mAtkPct:0.15}]);
defineMysticItem({id:'gem_ruby',name:'Рубин',nameEn:'Ruby',icon:'♦️',slot:'gem',reqLevel:45,desc:'Камень для Брони Ашенгарда: физ. атака и мощность физ. умений.',descEn:'Ashengard brooch gem: P. attack and physical skill power.'},[
 {pAtk:4,physSkillPower:0.01},{pAtk:8,physSkillPower:0.02},{pAtk:13,physSkillPower:0.03},{pAtk:19,physSkillPower:0.04},{pAtk:26,physSkillPower:0.055},{pAtk:35,physSkillPower:0.07},{pAtk:46,physSkillPower:0.085},{pAtk:59,physSkillPower:0.10},{pAtk:74,physSkillPower:0.12,pAtkPct:0.02},{pAtk:92,physSkillPower:0.14,pAtkPct:0.04},{pAtk:115,physSkillPower:0.16,pAtkPct:0.06}]);
defineMysticItem({id:'gem_sapphire',name:'Сапфир',nameEn:'Sapphire',icon:'🔷',slot:'gem',reqLevel:45,desc:'Камень для Брони Ашенгарда: маг. атака и мощность маг. умений.',descEn:'Ashengard brooch gem: M. attack and magic skill power.'},[
 {mAtk:4,magSkillPower:0.01},{mAtk:8,magSkillPower:0.02},{mAtk:13,magSkillPower:0.03},{mAtk:19,magSkillPower:0.04},{mAtk:26,magSkillPower:0.055},{mAtk:35,magSkillPower:0.07},{mAtk:46,magSkillPower:0.085},{mAtk:59,magSkillPower:0.10},{mAtk:74,magSkillPower:0.12,mAtkPct:0.02},{mAtk:92,magSkillPower:0.14,mAtkPct:0.04},{mAtk:115,magSkillPower:0.16,mAtkPct:0.06}]);
defineMysticItem({id:'gem_onyx',name:'Оникс',nameEn:'Onyx',icon:'⚫',slot:'gem',reqLevel:45,desc:'Камень для Брони Ашенгарда: скорость и двойная атака.',descEn:'Ashengard brooch gem: speed and double attack.'},[
 {atkSpdPct:0.01,castSpdPct:0.01},{atkSpdPct:0.02,castSpdPct:0.02},{atkSpdPct:0.03,castSpdPct:0.03},{atkSpdPct:0.04,castSpdPct:0.04},{atkSpdPct:0.05,castSpdPct:0.05,doubleAttackChance:0.01},{atkSpdPct:0.06,castSpdPct:0.06,doubleAttackChance:0.02},{atkSpdPct:0.07,castSpdPct:0.07,doubleAttackChance:0.03},{atkSpdPct:0.08,castSpdPct:0.08,doubleAttackChance:0.04},{atkSpdPct:0.09,castSpdPct:0.09,doubleAttackChance:0.06},{atkSpdPct:0.10,castSpdPct:0.10,doubleAttackChance:0.08},{atkSpdPct:0.12,castSpdPct:0.12,critRating:220,doubleAttackChance:0.10}]);
defineMysticItem({id:'gem_zircon',name:'Циркон',nameEn:'Zircon',icon:'🔶',slot:'gem',reqLevel:45,desc:'Камень для Броши Ашенгарда: сила и рейтинг крита.',descEn:'Ashengard brooch gem: crit power and crit rating.'},[
 {critPowerPct:0.02},{critPowerPct:0.04},{critPowerPct:0.06},{critPowerPct:0.08},{critPowerPct:0.10,critRating:15},{critPowerPct:0.12,critRating:25},{critPowerPct:0.14,critRating:40},{critPowerPct:0.17,critRating:55},{critPowerPct:0.20,critRating:75},{critPowerPct:0.25,critRating:95},{critPowerPct:0.30,critRating:120}]);
defineMysticItem({id:'gem_spinel',name:'Шпинель',nameEn:'Spinel',icon:'🔸',slot:'gem',reqLevel:45,desc:'Камень для Броши Ашенгарда: характеристики и сопр. криту.',descEn:'Ashengard brooch gem: stats and crit resist.'},[
 {critResist:1,hp:30},{critResist:2,hp:60},{critResist:3,hp:100},{critResist:4,hp:150,str:1,int:1},{critResist:5,hp:210,str:1,int:1,agi:1,wis:1},{critResist:6,hp:280,allStats:1},{critResist:7,hp:360,allStats:2},{critResist:8,hp:450,allStats:3},{critResist:10,hp:550,allStats:4},{critResist:12,hp:670,allStats:5},{critResist:15,hp:800,allStats:6}]);
defineMysticItem({id:'gem_opal',name:'Опал',nameEn:'Opal',icon:'💠',slot:'gem',reqLevel:45,desc:'Камень для Броши Ашенгарда: сопр. дебаффам и перезарядка.',descEn:'Ashengard brooch gem: debuff resist and cooldown.'},[
 {debuffResist:0.02,cdReductionPct:0.01},{debuffResist:0.04,cdReductionPct:0.02},{debuffResist:0.06,cdReductionPct:0.03},{debuffResist:0.08,cdReductionPct:0.04},{debuffResist:0.10,cdReductionPct:0.05},{debuffResist:0.12,cdReductionPct:0.06},{debuffResist:0.14,cdReductionPct:0.07},{debuffResist:0.16,cdReductionPct:0.08},{debuffResist:0.18,cdReductionPct:0.10},{debuffResist:0.21,cdReductionPct:0.12},{debuffResist:0.25,cdReductionPct:0.15}]);
defineMysticItem({id:'gem_beryl',name:'Берилл',nameEn:'Beryl',icon:'🟢',slot:'gem',reqLevel:45,desc:'Камень для Броши Ашенгарда: защита и снижение урона.',descEn:'Ashengard brooch gem: defense and damage reduction.'},[
 {pDef:8,mDef:8},{pDef:15,mDef:15},{pDef:24,mDef:24},{pDef:35,mDef:35},{pDef:48,mDef:48,dmgTakenReduction:0.01},{pDef:63,mDef:63,dmgTakenReduction:0.02},{pDef:80,mDef:80,dmgTakenReduction:0.03},{pDef:100,mDef:100,dmgTakenReduction:0.04},{pDef:122,mDef:122,dmgTakenReduction:0.06},{pDef:146,mDef:146,dmgTakenReduction:0.08},{pDef:175,mDef:175,dmgTakenReduction:0.10}]);
defineMysticItem({id:'talisman_valendor',name:'Талисман Валендора',nameEn:'Talisman of Valendor',icon:'🔮',slot:'talisman',reqLevel:45,desc:'Талисман Валендора: опыт и универсальные статы.',descEn:'Talisman of Valendor: XP and universal stats.'},[
 {bonusXp:0.05,hp:30},{bonusXp:0.10,hp:60,pAtk:3,mAtk:3},{bonusXp:0.15,hp:100,pAtk:6,mAtk:6},{bonusXp:0.20,hp:150,pAtk:10,mAtk:10},{bonusXp:0.25,hp:210,pAtk:15,mAtk:15,atkSpdPct:0.01,castSpdPct:0.01},{bonusXp:0.30,hp:280,pAtk:22,mAtk:22,atkSpdPct:0.02,castSpdPct:0.02},{bonusXp:0.35,hp:360,pAtk:30,mAtk:30,atkSpdPct:0.03,castSpdPct:0.03},{bonusXp:0.40,hp:450,pAtk:40,mAtk:40,atkSpdPct:0.04,castSpdPct:0.04,allStats:1},{bonusXp:0.45,hp:560,pAtk:52,mAtk:52,atkSpdPct:0.05,castSpdPct:0.05,allStats:2},{bonusXp:0.50,hp:680,pAtk:66,mAtk:66,atkSpdPct:0.06,castSpdPct:0.06,allStats:3},{bonusXp:0.70,hp:820,pAtk:85,mAtk:85,atkSpdPct:0.08,castSpdPct:0.08,allStats:4}]);
defineMysticItem({id:'talisman_authority',name:'Талисман Властителя',nameEn:'Talisman of Authority',icon:'👑',slot:'talisman',reqLevel:45,desc:'Талисман Властителя: чистый DPS.',descEn:'Talisman of Authority: pure DPS.'},[
 {pAtk:5,mAtk:5},{pAtk:10,mAtk:10,critPowerPct:0.01},{pAtk:16,mAtk:16,critPowerPct:0.02},{pAtk:23,mAtk:23,critPowerPct:0.03},{pAtk:32,mAtk:32,critPowerPct:0.045,physSkillPower:0.01,magSkillPower:0.01},{pAtk:42,mAtk:42,critPowerPct:0.06,physSkillPower:0.02,magSkillPower:0.02},{pAtk:54,mAtk:54,critPowerPct:0.08,physSkillPower:0.03,magSkillPower:0.03},{pAtk:68,mAtk:68,critPowerPct:0.10,physSkillPower:0.045,magSkillPower:0.045},{pAtk:84,mAtk:84,critPowerPct:0.12,physSkillPower:0.06,magSkillPower:0.06},{pAtk:102,mAtk:102,critPowerPct:0.15,physSkillPower:0.08,magSkillPower:0.08},{pAtk:125,mAtk:125,critPowerPct:0.18,physSkillPower:0.10,magSkillPower:0.10}]);
defineMysticItem({id:'talisman_eva',name:'Талисман Евы',nameEn:'Talisman of Eva',icon:'🕊',slot:'talisman',reqLevel:45,desc:'Талисман Евы: защита и регенерация.',descEn:'Talisman of Eva: defense and regeneration.'},[
 {mDef:8,hpRegenFlat:1},{mDef:14,hpRegenFlat:2},{mDef:22,hpRegenFlat:3},{mDef:32,hpRegenFlat:4},{mDef:44,hpRegenFlat:5,critResist:2},{mDef:58,hpRegenFlat:6,critResist:4},{mDef:74,hpRegenFlat:7,critResist:6},{mDef:92,hpRegenFlat:8,critResist:8,healingEff:0.03},{mDef:112,hpRegenFlat:10,critResist:10,healingEff:0.05},{mDef:135,hpRegenFlat:15,critResist:12,healingEff:0.07},{mDef:160,hpRegenFlat:25,critResist:15,healingEff:0.10}]);
defineMysticItem({id:'talisman_speed',name:'Талисман Скорости',nameEn:'Talisman of Speed',icon:'💨',slot:'talisman',reqLevel:45,desc:'Талисман Скорости: темп и крит.',descEn:'Talisman of Speed: tempo and crit.'},[
 {atkSpdPct:0.01,castSpdPct:0.01},{atkSpdPct:0.015,castSpdPct:0.015},{atkSpdPct:0.02,castSpdPct:0.02},{atkSpdPct:0.03,castSpdPct:0.03},{atkSpdPct:0.04,castSpdPct:0.04,critRating:15},{atkSpdPct:0.05,castSpdPct:0.05,critRating:25},{atkSpdPct:0.06,castSpdPct:0.06,critRating:40},{atkSpdPct:0.07,castSpdPct:0.07,critRating:55,cdReductionPct:0.02},{atkSpdPct:0.08,castSpdPct:0.08,critRating:75,cdReductionPct:0.03},{atkSpdPct:0.10,castSpdPct:0.10,critRating:95,cdReductionPct:0.04},{atkSpdPct:0.12,castSpdPct:0.12,critRating:120,cdReductionPct:0.06}]);
defineMysticItem({id:'talisman_abyss',name:'Талисман Владыки Бездны',nameEn:'Talisman of the Abyss Lord',icon:'🕳',slot:'talisman',reqLevel:45,desc:'Эндгейм-талисман Владыки Бездны.',descEn:'Endgame talisman of the Abyss Lord.'},[
 {pAtk:8,mAtk:8,critPowerPct:0.02},{pAtk:15,mAtk:15,critPowerPct:0.04},{pAtk:24,mAtk:24,critPowerPct:0.06},{pAtk:35,mAtk:35,critPowerPct:0.08},{pAtk:48,mAtk:48,critPowerPct:0.10,dmgTakenReduction:0.01,physSkillPower:0.01,magSkillPower:0.01,cdReductionPct:0.01},{pAtk:63,mAtk:63,critPowerPct:0.12,dmgTakenReduction:0.02,physSkillPower:0.02,magSkillPower:0.02,cdReductionPct:0.02},{pAtk:80,mAtk:80,critPowerPct:0.14,dmgTakenReduction:0.03,physSkillPower:0.03,magSkillPower:0.03,cdReductionPct:0.03},{pAtk:100,mAtk:100,critPowerPct:0.17,dmgTakenReduction:0.04,physSkillPower:0.04,magSkillPower:0.04,cdReductionPct:0.04},{pAtk:122,mAtk:122,critPowerPct:0.20,dmgTakenReduction:0.05,physSkillPower:0.05,magSkillPower:0.05,cdReductionPct:0.05},{pAtk:146,mAtk:146,critPowerPct:0.25,dmgTakenReduction:0.07,physSkillPower:0.07,magSkillPower:0.07,cdReductionPct:0.07},{pAtk:175,mAtk:175,critPowerPct:0.30,dmgTakenReduction:0.10,physSkillPower:0.10,magSkillPower:0.10,cdReductionPct:0.10}]);
defineMysticItem({id:'talisman_terminus',name:'Талисман Терминуса',nameEn:'Talisman of Terminus',icon:'⚜️',slot:'talisman',reqLevel:45,desc:'Эндгейм-талисман Терминуса.',descEn:'Endgame talisman of Terminus.'},[
 {pDef:10,mDef:10,hp:60},{pDef:18,mDef:18,hp:110},{pDef:28,mDef:28,hp:170},{pDef:40,mDef:40,hp:240},{pDef:54,mDef:54,hp:320,pAtkPct:0.02,mAtkPct:0.02},{pDef:70,mDef:70,hp:420,pAtkPct:0.03,mAtkPct:0.03},{pDef:88,mDef:88,hp:540,pAtkPct:0.04,mAtkPct:0.04,dmgTakenReduction:0.01},{pDef:108,mDef:108,hp:680,pAtkPct:0.05,mAtkPct:0.05,dmgTakenReduction:0.02},{pDef:130,mDef:130,hp:840,pAtkPct:0.065,mAtkPct:0.065,dmgTakenReduction:0.03},{pDef:154,mDef:154,hp:1020,pAtkPct:0.08,mAtkPct:0.08,dmgTakenReduction:0.04},{pDef:180,mDef:180,hp:1250,pAtkPct:0.10,mAtkPct:0.10,dmgTakenReduction:0.05}]);
defineMysticItem({id:'agathion_ignis',name:'Агатион Игнис',nameEn:'Agathion Ignis',icon:'🔥',slot:'agathion',reqLevel:45,desc:'Агатион Игнис: физ. атака и сила крита.',descEn:'Agathion Ignis: P. attack and crit power.'},[
 {pAtk:4},{pAtk:9,critPowerPct:0.01},{pAtk:15,critPowerPct:0.02},{pAtk:22,critPowerPct:0.03},{pAtk:30,critPowerPct:0.045},{pAtk:40,critPowerPct:0.06},{pAtk:52,critPowerPct:0.075},{pAtk:66,critPowerPct:0.09,pAtkPct:0.02},{pAtk:82,critPowerPct:0.11,pAtkPct:0.03},{pAtk:100,critPowerPct:0.13,pAtkPct:0.04},{pAtk:120,critPowerPct:0.16,pAtkPct:0.06}]);
defineMysticItem({id:'agathion_nebula',name:'Агатион Небула',nameEn:'Agathion Nebula',icon:'🌌',slot:'agathion',reqLevel:45,desc:'Агатион Небула: маг. атака и перезарядка умений.',descEn:'Agathion Nebula: M. attack and cooldown.'},[
 {mAtk:4},{mAtk:9,cdReductionPct:0.005},{mAtk:15,cdReductionPct:0.01},{mAtk:22,cdReductionPct:0.015},{mAtk:30,cdReductionPct:0.02,magSkillPower:0.015},{mAtk:40,cdReductionPct:0.025,magSkillPower:0.03},{mAtk:52,cdReductionPct:0.03,magSkillPower:0.045},{mAtk:66,cdReductionPct:0.04,magSkillPower:0.06,mAtkPct:0.02},{mAtk:82,cdReductionPct:0.05,magSkillPower:0.08,mAtkPct:0.03},{mAtk:100,cdReductionPct:0.06,magSkillPower:0.10,mAtkPct:0.04},{mAtk:120,cdReductionPct:0.08,magSkillPower:0.12,mAtkPct:0.06}]);
defineMysticItem({id:'agathion_procella',name:'Агатион Прочелла',nameEn:'Agathion Procella',icon:'🌪',slot:'agathion',reqLevel:45,desc:'Агатион Прочелла: скорость и рейтинг крита.',descEn:'Agathion Procella: speed and crit rating.'},[
 {atkSpdPct:0.01,castSpdPct:0.01},{atkSpdPct:0.015,castSpdPct:0.015},{atkSpdPct:0.02,castSpdPct:0.02},{atkSpdPct:0.025,castSpdPct:0.025,critRating:10},{atkSpdPct:0.03,castSpdPct:0.03,critRating:20},{atkSpdPct:0.04,castSpdPct:0.04,critRating:30},{atkSpdPct:0.05,castSpdPct:0.05,critRating:45},{atkSpdPct:0.06,castSpdPct:0.06,critRating:60},{atkSpdPct:0.07,castSpdPct:0.07,critRating:80},{atkSpdPct:0.085,castSpdPct:0.085,critRating:100},{atkSpdPct:0.10,castSpdPct:0.10,critRating:125}]);
defineMysticItem({id:'agathion_petram',name:'Агатион Петрам',nameEn:'Agathion Petram',icon:'🪨',slot:'agathion',reqLevel:45,desc:'Агатион Петрам: защита и снижение урона.',descEn:'Agathion Petram: defense and damage reduction.'},[
 {pDef:6,mDef:6},{pDef:12,mDef:12},{pDef:19,mDef:19},{pDef:28,mDef:28},{pDef:38,mDef:38,dmgTakenReduction:0.005},{pDef:50,mDef:50,dmgTakenReduction:0.01},{pDef:64,mDef:64,dmgTakenReduction:0.015},{pDef:80,mDef:80,dmgTakenReduction:0.02},{pDef:98,mDef:98,dmgTakenReduction:0.03},{pDef:118,mDef:118,dmgTakenReduction:0.04},{pDef:140,mDef:140,dmgTakenReduction:0.05}]);
defineMysticItem({id:'agathion_joy',name:'Агатион Радости',nameEn:'Agathion of Joy',icon:'😊',slot:'agathion',reqLevel:45,desc:'Агатион Радости: HP, лечение, вампиризм и опыт.',descEn:'Agathion of Joy: HP, healing, lifesteal and XP.'},[
 {hp:40,bonusXp:0.02},{hp:80,bonusXp:0.03},{hp:130,bonusXp:0.04},{hp:190,bonusXp:0.06,healingEff:0.02},{hp:260,bonusXp:0.08,healingEff:0.04},{hp:340,bonusXp:0.10,healingEff:0.06},{hp:430,bonusXp:0.12,healingEff:0.08,lifesteal:0.005},{hp:530,bonusXp:0.15,healingEff:0.10,lifesteal:0.01},{hp:650,bonusXp:0.18,healingEff:0.12,lifesteal:0.015},{hp:780,bonusXp:0.21,healingEff:0.15,lifesteal:0.02},{hp:950,bonusXp:0.25,healingEff:0.18,lifesteal:0.03}]);
defineMysticItem({id:'agathion_dragon_egg',name:'Агатион Яйцо Дракона',nameEn:'Dragon Egg Agathion',icon:'🥚',slot:'agathion',reqLevel:45,desc:'Эндгейм-агатион: универсальные атака, защита и HP.',descEn:'Endgame agathion: universal attack, defense and HP.'},[
 {pAtk:6,mAtk:6,pDef:6,mDef:6,hp:50},{pAtk:12,mAtk:12,pDef:12,mDef:12,hp:100},{pAtk:19,mAtk:19,pDef:19,mDef:19,hp:160},{pAtk:28,mAtk:28,pDef:28,mDef:28,hp:230},{pAtk:38,mAtk:38,pDef:38,mDef:38,hp:310,critResist:2},{pAtk:50,mAtk:50,pDef:50,mDef:50,hp:400,critResist:4},{pAtk:64,mAtk:64,pDef:64,mDef:64,hp:510,critResist:6,critPowerPct:0.02},{pAtk:80,mAtk:80,pDef:80,mDef:80,hp:640,critResist:8,critPowerPct:0.04},{pAtk:98,mAtk:98,pDef:98,mDef:98,hp:790,critResist:10,critPowerPct:0.06},{pAtk:118,mAtk:118,pDef:118,mDef:118,hp:960,critResist:12,critPowerPct:0.08},{pAtk:145,mAtk:145,pDef:145,mDef:145,hp:1150,critResist:15,critPowerPct:0.10}]);
function isMysticItem(item){return !!(item&&typeof item==='object'&&item.slot!=='scroll'&&(item.grade==='SPECIAL'||item.grade==='MYSTIC'||MYSTIC_CATALOG[String(item.baseId||item.id||'').replace(/_exc$/,'')]))}
function isMysticContainerSlot(slot){return slot==='brooch'||slot==='bracelet'||slot==='bracelet1'||slot==='bracelet2'}
function getMysticTableRows(item){
 if(!item||typeof item!=='object')return null;
 const id=String(item.baseId||item.id||'').replace(/_exc$/,'');
 return MYSTIC_TABLES[id]||null;
}
function getContainerSocketCapacity(item){
 if(!item||typeof item!=='object')return 0;
 if(!isMysticContainerSlot(item.slot))return 0;
 const rows=getMysticTableRows(item);
 if(rows)return MYSTIC_SOCKET_COUNTS[Math.max(0,Math.min(10,Math.floor(Number(item.enchant)||0)))]||2;
 return Math.max(0,Math.floor(Number(item.sockets)||0));
}
function getSocketArrayKey(slot){
 if(slot==='brooch')return 'broochSockets';
 if(slot==='bracelet2')return 'bracelet2Sockets';
 if(slot==='bracelet'||slot==='bracelet1')return 'braceletSockets';
 return null;
}
defineMysticItem({id:'scroll_mystic',name:'Свиток модификации особого снаряжения',nameEn:'Special Equipment Modification Scroll',icon:'🌟',slot:'scroll',reqLevel:1,desc:'',descEn:''},[{}]);
/* scroll_mystic — отдельный свиток заточки (не предмет-экипировка) */
MYSTIC_ITEMS.pop();delete MYSTIC_CATALOG.scroll_mystic;delete MYSTIC_TABLES.scroll_mystic;
ENCHANT_SCROLLS.scroll_mystic={id:'scroll_mystic',grade:'SPECIAL',scrollType:'mystic',icon:'🌟',name:'Свиток модификации особого снаряжения',nameEn:'Special Equipment Modification Scroll',desc:'Затачивает предметы особого снаряжения Ашенгарда до +10. При неудаче свиток сгорает, предмет сохраняется.',descEn:'Enchants Ashengard Special Equipment items up to +10. On failure the scroll burns and the item is kept.',sellPrice:8000,slot:'scroll',stackable:true};
ENCHANT_SHOP_OFFERS.push({id:'shop_scroll_mystic',name:ENCHANT_SCROLLS.scroll_mystic.name,nameEn:ENCHANT_SCROLLS.scroll_mystic.nameEn,icon:ENCHANT_SCROLLS.scroll_mystic.icon,grade:'SPECIAL',price:25000,type:'scroll',scrollId:'scroll_mystic',vendor:'wonder',tab:'consumables',desc:ENCHANT_SCROLLS.scroll_mystic.desc,descEn:ENCHANT_SCROLLS.scroll_mystic.descEn});
const MYSTIC_SHOP_ITEMS=[];
function addMysticShopOffer(itemId,price,vendor,tab){
 const it=MYSTIC_CATALOG[itemId];if(!it)return;
 MYSTIC_SHOP_ITEMS.push({id:'mystic_buy_'+itemId,name:it.name,nameEn:it.nameEn,icon:it.icon,grade:it.grade,price:price,type:'item',item:it,vendor:vendor,tab:tab});
}
addMysticShopOffer('brooch_ashengard',60000,'wonder','jewelry');
addMysticShopOffer('bracelet_talisman',60000,'wonder','jewelry');
addMysticShopOffer('bracelet_agathion',60000,'wonder','jewelry');
['gem_ruby','gem_sapphire','gem_onyx','gem_zircon','gem_spinel','gem_opal','gem_beryl'].forEach(id=>addMysticShopOffer(id,12000,'wonder','jewelry'));
['talisman_valendor','talisman_authority','talisman_eva','talisman_speed','talisman_abyss','talisman_terminus'].forEach(id=>addMysticShopOffer(id,35000,'wonder','jewelry'));
['agathion_ignis','agathion_nebula','agathion_procella','agathion_petram','agathion_joy','agathion_dragon_egg'].forEach(id=>addMysticShopOffer(id,35000,'wonder','jewelry'));
addMysticShopOffer('belt_guardian',4000,'armor','belt');
addMysticShopOffer('mask_piercing',12000,'armor','helmet');
addMysticShopOffer('cloak_ashengard',25000,'armor','cloak');
addMysticShopOffer('crown_hero',60000,'armor','helmet');
const MYSTIC_RECIPES=[];
(function(){
 const add=(id,npc,mat,qty,gold)=>{
  const it=MYSTIC_CATALOG[id];if(!it)return;
  const cost={};cost[mat]=qty;
  MYSTIC_RECIPES.push({id:'mystic_craft_'+id,name:it.name,nameEn:it.nameEn,icon:it.icon,desc:'Создание предмета особого снаряжения Ашенгарда: редкие материалы и золото.',descEn:'Craft an Ashengard Special Equipment item: rare materials and gold.',npc:npc,result:it,cost:cost,gold:gold});
 };
 add('brooch_ashengard','jeweler','mat_a',5,60000);
 add('bracelet_talisman','jeweler','mat_a',5,60000);
 add('bracelet_agathion','jeweler','mat_a',5,60000);
 add('pendant_dragon','jeweler','mat_b',4,25000);
 ['gem_ruby','gem_sapphire','gem_onyx','gem_zircon','gem_spinel','gem_opal','gem_beryl'].forEach(id=>add(id,'jeweler','mat_a',2,15000));
 ['talisman_valendor','talisman_authority','talisman_eva','talisman_speed','talisman_abyss','talisman_terminus'].forEach(id=>add(id,'jeweler','mat_a',3,35000));
 ['agathion_ignis','agathion_nebula','agathion_procella','agathion_petram','agathion_joy','agathion_dragon_egg'].forEach(id=>add(id,'jeweler','mat_a',3,35000));
 add('belt_guardian','crafter','mat_d',3,6000);
 add('mask_piercing','crafter','mat_c',3,15000);
 add('cloak_ashengard','crafter','mat_b',3,30000);
 add('crown_hero','crafter','mat_a',4,60000);
})();
