const CRAFT_NPCS={
crafter:{id:'crafter',icon:'⚒️',nameRu:'Крафтер',nameEn:'Crafter',roleRu:'Кузнец клинков и доспехов',roleEn:'Forger of blades and armor',npcIcon:'🧑‍🏭',npcRu:'Мастер Гаррет',npcEn:'Master Garrett',descRu:'«Принесите руду и жар — выкую сталь, достойную древних легенд.»',descEn:'“Bring ore and fire — I shall forge steel worthy of ancient legends.”',recipes:CRAFTER_RECIPES},
alchemist:{id:'alchemist',icon:'⚗️',nameRu:'Алхимик',nameEn:'Alchemist',roleRu:'Алхимик силы и исцеления',roleEn:'Alchemist of might and healing',npcIcon:'🧙‍♀️',npcRu:'Алхимик Веста',npcEn:'Alchemist Vesta',descRu:'«Травы шепчут, а котёл помнит: я обращу их шёпот в силу.»',descEn:'“Herbs whisper and the cauldron remembers: I turn their whispers into power.”',recipes:ALCHEMIST_RECIPES},
jeweler:{id:'jeweler',icon:'💎',nameRu:'Ювелир',nameEn:'Jeweler',roleRu:'Мастер талисманов и самоцветов',roleEn:'Master of charms and gems',npcIcon:'🧝‍♀️',npcRu:'Ювелир Лира',npcEn:'Jeweler Lyra',descRu:'«Каждый камень хранит искру света — позвольте вправить её в вашу судьбу.»',descEn:'“Every gem keeps a spark of light — let me set it into your fate.”',recipes:JEWELER_RECIPES}
};
const SHOP_VENDORS={
wonder:{id:'wonder',icon:'🛒',nameRu:'Лавка чудес',nameEn:'Wonder Shop',npcIcon:'🧑‍💼',npcRu:'Купец Ганс',npcEn:'Merchant Hans',descRu:'«Редкие настойки, диковинки и украшения — за звонкое золото и добрую историю.»',descEn:'“Rare tonics, curios and trinkets — for ringing gold and a good tale.”',
 tabs:[{id:'consumables',ru:'Расходники',en:'Consumables'},{id:'jewelry',ru:'Украшения',en:'Jewelry'}]},
weapon:{id:'weapon',icon:'⚔',nameRu:'Продавец оружия',nameEn:'Weapon Seller',npcIcon:'🧔‍♂️',npcRu:'Оружейник Торвальд',npcEn:'Weaponsmith Torvald',descRu:'«Сталь не задаёт вопросов. Выбирайте клинок, пока он не выбрал вас.»',descEn:'“Steel asks no questions. Choose your blade before it chooses you.”',
 tabs:[{id:'sword',ru:'Мечи',en:'Swords'},{id:'mace',ru:'Дубины',en:'Maces'},{id:'dagger',ru:'Кинжалы',en:'Daggers'},{id:'bow',ru:'Луки',en:'Bows'},{id:'fist',ru:'Кастеты',en:'Knuckles'},{id:'spear',ru:'Копья',en:'Spears'},{id:'magic',ru:'Магическое оружие',en:'Magic Weapons'}]},
armor:{id:'armor',icon:'🛡',nameRu:'Продавец доспехов',nameEn:'Armor Seller',npcIcon:'👩‍🔧',npcRu:'Бронник Хельга',npcEn:'Armorer Helga',descRu:'«Крепкая броня — лучший друг того, кто не умеет уклоняться.»',descEn:'“Sturdy armor is the best friend of those who cannot dodge.”',
 tabs:[{id:'helmet',ru:'Шлемы',en:'Helmets'},{id:'armor',ru:'Нагрудники',en:'Chest Armor'},{id:'pants',ru:'Штаны',en:'Leg Armor'},{id:'boots',ru:'Ботинки',en:'Boots'},{id:'gloves',ru:'Перчатки',en:'Gloves'},{id:'belt',ru:'Пояса',en:'Belts'},{id:'cloak',ru:'Плащи',en:'Cloaks'},{id:'shoulders',ru:'Наплечники',en:'Shoulders'},{id:'shield',ru:'Щиты',en:'Shields'}]}
};
const ALLY_TEMPLATE={
id:'ally_merc',name:'Наёмник',classLabel:'Наёмник',level:1,avatar:'🧑‍🌾',attackIntervalMs:2000,weaponSound:'sword_swish',
hp:65,pAtk:14,pDef:18,critChance:5,critResist:0
};
