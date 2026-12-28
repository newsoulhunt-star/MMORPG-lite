/* Грейды предметов: NG без ограничений по уровню, D/C/B/A/S — с 10/25/40/50/60 ур. */
const ITEM_GRADES=['NG','D','C','B','A','S'];
const GRADE_LEVELS={NG:0,D:10,C:25,B:40,A:50,S:60};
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
