const CRAFT_NPCS={
crafter:{id:'crafter',icon:'⚒️',nameRu:'Крафтер',nameEn:'Crafter',roleRu:'Крафт оружия и доспехов',roleEn:'Weapons & armor crafting',npcIcon:'🧑‍🏭',npcRu:'Мастер Гаррет',npcEn:'Master Garrett',descRu:'«Кую оружие и доспехи на заказ.»',descEn:'“I forge weapons and armor to order.”',recipes:CRAFTER_RECIPES},
alchemist:{id:'alchemist',icon:'⚗️',nameRu:'Алхимик',nameEn:'Alchemist',roleRu:'Зелья усиления и улучшенные зелья лечения',roleEn:'Buff elixirs & improved healing potions',npcIcon:'🧙‍♀️',npcRu:'Алхимик Веста',npcEn:'Alchemist Vesta',descRu:'«Варю зелья усиления и улучшенные зелья лечения.»',descEn:'“I brew buff elixirs and improved healing potions.”',recipes:ALCHEMIST_RECIPES},
jeweler:{id:'jeweler',icon:'💎',nameRu:'Ювелир',nameEn:'Jeweler',roleRu:'Бижутерия и аксессуары',roleEn:'Jewelry & accessories',npcIcon:'🧝‍♀️',npcRu:'Ювелир Лира',npcEn:'Jeweler Lyra',descRu:'«Делаю бижутерию и аксессуары.»',descEn:'“I craft jewelry and accessories.”',recipes:JEWELER_RECIPES}
};
const SHOP_VENDORS={
wonder:{id:'wonder',icon:'🛒',nameRu:'Лавка чудес',nameEn:'Wonder Shop',npcIcon:'🧑‍💼',npcRu:'Купец Ганс',npcEn:'Merchant Hans',descRu:'«Чудеса на любой вкус: настойки и украшения.»',descEn:'“Wonders for every taste: tonics and jewelry.”',
 tabs:[{id:'consumables',ru:'Расходники',en:'Consumables'},{id:'jewelry',ru:'Украшения',en:'Jewelry'}]},
weapon:{id:'weapon',icon:'⚔',nameRu:'Продавец оружия',nameEn:'Weapon Seller',npcIcon:'🧔‍♂️',npcRu:'Оружейник Торвальд',npcEn:'Weaponsmith Torvald',descRu:'«Клинки, луки и посохи — всё для победы.»',descEn:'“Blades, bows and staves — everything for victory.”',
 tabs:[{id:'sword',ru:'Мечи',en:'Swords'},{id:'mace',ru:'Дубины',en:'Maces'},{id:'dagger',ru:'Кинжалы',en:'Daggers'},{id:'bow',ru:'Луки',en:'Bows'},{id:'fist',ru:'Кастеты',en:'Knuckles'},{id:'spear',ru:'Копья',en:'Spears'},{id:'magic',ru:'Магическое оружие',en:'Magic Weapons'}]},
armor:{id:'armor',icon:'🛡',nameRu:'Продавец доспехов',nameEn:'Armor Seller',npcIcon:'👩‍🔧',npcRu:'Бронник Хельга',npcEn:'Armorer Helga',descRu:'«Крепкая броня и надёжные щиты.»',descEn:'“Sturdy armor and reliable shields.”',
 tabs:[{id:'helmet',ru:'Шлемы',en:'Helmets'},{id:'armor',ru:'Нагрудники',en:'Chest Armor'},{id:'pants',ru:'Штаны',en:'Leg Armor'},{id:'boots',ru:'Ботинки',en:'Boots'},{id:'gloves',ru:'Перчатки',en:'Gloves'},{id:'belt',ru:'Пояса',en:'Belts'},{id:'cloak',ru:'Плащи',en:'Cloaks'},{id:'shoulders',ru:'Наплечники',en:'Shoulders'},{id:'shield',ru:'Щиты',en:'Shields'}]}
};
const ALLY_TEMPLATE={
id:'ally_merc',name:'Наёмник',classLabel:'Наёмник',level:1,avatar:'🧑‍🌾',attackIntervalMs:2000,weaponSound:'sword_swish',
hp:65,pAtk:14,pDef:18,critChance:5,critResist:0
};
