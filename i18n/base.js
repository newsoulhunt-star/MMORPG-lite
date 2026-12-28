/* i18n/base.js — язык, базовый RU_EN и статы/классы/слоты. */
/* ============ I18N (RU / EN) ============ */
const LANG_KEY='old_city_lang';
let uiLang='ru';
try{const saved=localStorage.getItem(LANG_KEY);if(saved==='en'||saved==='ru')uiLang=saved}catch(e){}
/* RU → EN словарь: данные игры, статические подписи и фразы интерфейса */
const RU_EN={
"Ярость":"Rage","Поток":"Focus",
/* статы */
"Сила":"Strength","+1 Ф. атаки и +1% Ф. атаки":"+1 P. Attack and +1% P. Attack","+10% Ф. атаки":"+10% P. Attack","+10% мощности физ. умений":"+10% physical skill power","+10% прямого физ. пробивания":"+10% direct physical penetration",
"Ловкость":"Dexterity","+1 скорости атаки и +1% скорости атаки":"+1 Attack Speed and +1% Attack Speed","+10% скорости атаки":"+10% Attack Speed","−10% КД физ. умений":"−10% physical skill cooldown","+10% шанс дабл-атаки на физ. умения":"+10% double attack chance for physical skills",
"Выносливость":"Endurance","+1 HP и Ф. защиты, +1% макс. HP и Ф. защиты":"+1 HP and P. Defense, +1% Max HP and P. Defense","+10% Ф. защиты":"+10% P. Defense","+10% эффективности лечения":"+10% healing efficiency","+10% макс. HP":"+10% Max HP",
"Интеллект":"Intelligence","+1 М. атаки и +1% М. атаки":"+1 M. Attack and +1% M. Attack","+10% М. атаки":"+10% M. Attack","+10% мощности маг. умений":"+10% magic skill power","+10% прямого маг. пробивания":"+10% direct magic penetration",
"Мудрость":"Wisdom","+1 скорости каста и +1% скорости каста":"+1 Cast Speed and +1% Cast Speed","+10% скорости каста":"+10% Cast Speed","−10% КД маг. умений":"−10% magic skill cooldown","+10% шанс двойного срабатывания маг. умений":"+10% double cast chance for magic skills",
"Дух":"Spirit","+1 М. защиты, +0.1 с длит. баффов, +1% М. защиты и длит. баффов":"+1 M. Defense, +0.1s buff duration, +1% M. Defense and buff duration","+10% М. защиты":"+10% M. Defense","+10% эффекта получаемых баффов":"+10% received buff effect","+10% сопротивления дебаффам":"+10% debuff resistance",
"Удача":"Luck","+5 рейтинга крита (+0.5%) и +1% к шансу дропа":"+5 crit rate (+0.5%) and +1% drop chance","+50 рейтинга крита (+5.0%)":"+50 crit rate (+5.0%)","+10% к шансу дропа":"+10% drop chance","+10% к шансу заточки":"+10% enchant chance",
/* зоны и слоты */
"Голова":"Head","Грудь":"Chest","Живот":"Belly","Ноги":"Legs",
"Шлем":"Helmet","Маска":"Mask","Венец":"Crown","Нагрудник":"Chestplate","Нижние доспехи":"Leg Armor","Перчатки":"Gloves","Ботинки":"Boots","Пояс":"Belt","Плащ":"Cloak","Наплечники":"Shoulders","Оружие I":"Weapon I","Оружие II":"Weapon II","Амулет":"Amulet","Серьга I":"Earring I","Серьга II":"Earring II","Кольцо I":"Ring I","Кольцо II":"Ring II","Браслет":"Bracelet","Расходник":"Consumable","Талисман":"Talisman",
/* локации */
"🏰 Город":"🏰 City","🍺 Таверна":"🍺 Tavern","🏪 Торговый квартал":"🏪 Trade Quarter","🛒 Лавка чудес":"🛒 Wonder Shop","🛒 Лавка":"🛒 Shop","🏹 Охотничьи угодья":"🏹 Hunting Grounds","⚔ Арена":"⚔ Arena","🛠 Ремесленный квартал":"🛠 Craft Quarter","⛏ Шахта":"⛏ Mine",
"Охотничьи угодья":"Hunting Grounds","Тёмный лес":"Dark Forest","Таверна":"Tavern","Торговый квартал":"Trade Quarter","Лавка":"Shop","Лавка чудес":"Wonder Shop","Ремесленный квартал":"Craft Quarter","Арена":"Arena","Шахта":"Mine",
/* классы, расы, умения и создание персонажа */
"Люди":"Humans",
"Универсальная раса: доступны Воин и Мистик.":"Versatile race: Warrior and Mystic available.",
"Орки":"Orcs",
"Скоро: свирепые воины ближнего боя.":"Coming soon: fierce melee warriors.",
"Эльфы":"Elves",
"Скоро: ловкие стрелки и маги.":"Coming soon: agile archers and mages.",
"Тёмные эльфы":"Dark Elves",
"Скоро: мастера тьмы и клинка.":"Coming soon: masters of shadow and blade.",
"Гномы":"Dwarves",
"Скоро: стойкие воины и ремесленники.":"Coming soon: sturdy warriors and craftsmen.",
"Мужчина":"Male",
"Женщина":"Female",
"Воин":"Warrior",

"Казнь":"Execute",
"Мощный удар; по цели ниже 30% HP наносит +50% урона.":"Powerful strike; deals +50% damage to targets below 30% HP.",
"Щитовая стена":"Shield Wall",
"Снижает получаемый урон на 70% на 4 с.":"Reduces damage taken by 70% for 4 s.",
"Мистик":"Mystic",

"Коллапс":"Collapse",
"Мощный магический удар, отравляющий цель на 6 с.":"Powerful magic strike that poisons the target for 6 s.",
"Барьер духа":"Spirit Barrier",
"Снижает получаемый урон на 50% на 5 с и лечит 12% HP.":"Reduces damage taken by 50% for 5 s and heals 12% HP.",
"Разрубающий удар":"Cleaving Slash",
"Базовая физическая атака.":"Basic physical attack.",
"Выпад":"Lunge",
"Быстрый выпад, превосходящий базовую атаку.":"A quick lunge that surpasses the basic attack.","Тяжёлый удар с повышенным шансом крита.":"Heavy strike with increased crit chance.",
"Магический снаряд":"Arcane Bolt",
"Базовая магическая атака.":"Basic magic attack.",
"Разлом":"Rift",
"Мощный магический удар.":"Powerful magic strike.",
"Тяжёлая броня":"Heavy Armor",
"Выберите расу, пол, ник и базовый класс, затем распределите 10 очков характеристик.":"Choose a race, gender, nickname and base class, then distribute 10 stat points.",
"Раса":"Race",
"Пол":"Gender",
"Ник":"Nickname",
"Введите ник":"Enter a nickname",
"Базовый класс":"Base Class",
"Раса откроется позже":"Race coming soon",
"Выберите расу":"Choose a race",
"Выберите пол":"Choose gender",
"Щит / левая рука":"Shield / Off-hand","Активные сеты":"Active Sets",
/* оружие и стартовая экипировка */
/* противники */
"Тренировочное Чучело":"Training Scarecrow","Чучело":"Scarecrow","Новобранец Стражи":"Guard Recruit","Стражник":"Guard","Ловкий Головорез":"Agile Cutthroat","Головорез":"Cutthroat","Серая Крыса":"Gray Rat","Стражник-1":"Guard-1","Стражник-2":"Guard-2","Зверь":"Beast","Дикий Кабан":"Wild Boar","Серый Волк":"Gray Wolf","Бурый Медведь":"Brown Bear",
/* материалы и руда: новые материалы добавляются по мере ввода */
/* кузница */
/* рецепты */
/* лавка, квесты, наёмник */
"Настойка лекаря":"Healer's Tonic","Восстанавливает 25 HP.":"Restores 25 HP.","Наёмник":"Mercenary","📜 Шёпот Древнего свитка":"📜 Whisper of the Ancient Scroll","Древний пергамент хранит загадку — одолей любого противника, чтобы приблизиться к её разгадке.":"The ancient parchment keeps a riddle — defeat any enemy to draw closer to its answer.",
/* статический интерфейс */
"Ашенгард":"Ashengard","Столица Валендора":"Capital of Valendor","Браузерная РПГ":"Browser RPG",
"Браузерная РПГ • Вход в игру":"Browser RPG • Sign in","Вход в игру":"Sign in to play","ВОЙТИ В МИР":"ENTER WORLD","НАЖМИТЕ, ЧТОБЫ НАЧАТЬ":"TAP TO START","TAP TO START":"TAP TO START","Загрузка мира":"Loading world","Загрузка мира...":"Loading world...","Нажмите, чтобы начать":"Tap to start","Начать":"Start","Логин":"Login","Пароль":"Password","Войти в игру":"Sign in","Установить приложение":"Install app","Странник":"Wanderer",
"Создание персонажа":"Character Creation",
"Класс":"Class","Класс:":"Class:","Характеристики — свободных очков:":"Stats — free points:","Начать приключение":"Start Adventure","Площадь":"Town Square",
"🍺 Таверна «Пьяный Вепрь»":"🍺 The Drunken Boar Tavern","Знахарка Мирта":"Healer Mirta","Лечит раны бесплатно":"Heals wounds for free","💊 Лечиться бесплатно":"💊 Heal for free","Магистр Алдрик":"Magister Aldric","Хранитель библиотеки":"Library Keeper","Готово!":"Ready!","Сдать":"Turn in","Завершено.":"Completed.","В процессе":"In progress",
"🛒 Торговая лавка":"🛒 Trading Shop","Купец Ганс":"Merchant Hans","🧑‍💼 Купец Ганс":"🧑‍💼 Merchant Hans","«Покупаю и продаю! Снаряжение, материалы, настойки.»":"“I buy and sell! Equipment, materials, tonics.”","Нажмите на товар.":"Tap a product.",
"🏹 Охотиться":"🏹 Hunt",
"⚔ Бойцовская Арена":"⚔ Combat Arena","⚔ Тестовый бой 2 на 2":"⚔ Test 2v2 Battle","Вы и наёмник против двух стражников":"You and a mercenary against two guards","⚔ 2 на 2":"⚔ 2v2","⚔ Напасть":"⚔ Attack",
"Крафтер":"Crafter","Алхимик":"Alchemist","Ювелир":"Jeweler","Мастер Гаррет":"Master Garrett","Алхимик Веста":"Alchemist Vesta","Ювелир Лира":"Jeweler Lyra","Крафт оружия и доспехов":"Weapons & armor crafting","Зелья усиления и улучшенные зелья лечения":"Buff elixirs & improved healing potions","Бижутерия и аксессуары":"Jewelry & accessories","«Кую оружие и доспехи на заказ.»":"“I forge weapons and armor to order.”","«Варю зелья усиления и улучшенные зелья лечения.»":"“I brew buff elixirs and improved healing potions.”","«Делаю бижутерию и аксессуары.»":"“I craft jewelry and accessories.”","Нажмите на рецепт.":"Tap a recipe.","Рецептов пока нет.":"No recipes yet.","Ассортимент будет пополняться.":"The assortment will be expanded.","Войти":"Enter","⛏ Добыть":"⛏ Dig",
"Инвентарь":"Inventory","Характеристики":"Stats","Умения":"Skills","Заточка":"Enchant","Оружие":"Weapon","Нижние":"Lower","Серьга":"Earring","Кольцо":"Ring","Щит":"Shield","Короткий меч":"Short Sword","Рубаха":"Shirt","Штаны":"Pants","Капюшон":"Hood","Ожерелье":"Necklace","Снаряж.":"Gear","Материалы":"Materials","Квесты":"Quests","Рюкзак пуст.":"Backpack is empty.","Нажмите на предмет.":"Tap an item.","Ур.":"Lv.","Опыт:":"XP:","Свободных очков:":"Free points:","Нажмите на характеристику, чтобы посмотреть подробности.":"Tap a stat to view details.","Сохранить":"Save","Итоговые параметры":"Final Stats","Олье":"Олье","Очки умений:":"Skill points:","• Очки умений:":"• Skill points:","⚔ Очередь умений (автобой) — нажмите слот":"⚔ Skill Queue (auto-battle) — tap a slot","пусто":"empty","Активные":"Active Skills","Пассивные":"Passive Skills","МАКС":"MAX","ВЫ":"YOU","ПРОТИВНИК":"ENEMY","📜 Лог боя":"📜 Battle Log","🏳 Покинуть бой":"🏳 Leave Battle",
"Навык «Добыча руды»:":"Skill “Mining”:","Персонаж":"Character","Сбросить прогресс (тест)":"Reset progress (test)","Вернуться в город":"Return to city","Звук":"Sound","Полный экран":"Fullscreen","Показать или скрыть лог боя":"Show or hide battle log",
/* динамические фразы без параметров */
"осталось":"left","закрыто":"locked","✓ активно":"✓ active","Пассив":"Passive","Актив":"Active","Закрыто":"Locked","Закрыть":"Close","Отмена":"Cancel","Назад":"Back","Да, выбросить":"Yes, discard","Исключительный":"Exceptional","🔮 Открыть гнёзда":"🔮 Open sockets","Снять":"Unequip","Использовать":"Use","В браслете":"In bracelet","Вставить в браслет":"Insert into bracelet","Надеть и открыть":"Equip and open","Надеть":"Equip","Выбросить":"Discard","Выбросить всё":"Discard all","Вставлен в браслет":"Inserted into bracelet","Нет квестовых предметов.":"No quest items.","Квестовый предмет (нельзя продать)":"Quest item (cannot be sold)","Древний свиток рун":"Ancient Rune Scroll","Отнесите Магистру Алдрику.":"Take it to Magister Aldric.","Талисман в браслете — сначала извлеките":"Talisman is in the bracelet — remove it first","Талисман извлечён":"Talisman removed","Выберите талисман:":"Choose a talisman:","Выбор талисмана":"Choose talisman","Талисман вставлен":"Talisman inserted","Уже вставлен":"Already inserted","Нет свободных талисманов":"No free talismans","Нет браслета":"No bracelet","Браслет полон":"Bracelet is full",
"Недостаточно золота":"Not enough gold","Недостаточно материалов":"Not enough materials","Условия не выполнены":"Conditions not met","Вы полностью здоровы":"You are fully healed","Нельзя надеть":"Cannot equip","Талисман вставляется в браслет":"Talismans are inserted into a bracelet","Выберите класс":"Choose a class","Максимальный уровень":"Maximum level","Сначала завершите бой":"Finish the battle first","Сначала вернитесь назад или в город":"Go back or return to the city first","Сначала вернитесь в город":"Return to the city first","Сначала снимите двуручное оружие":"Unequip the two-handed weapon first","Двуручное оружие — второй слот заблокирован":"Two-handed weapon — off-hand slot blocked","Бой уже идёт":"Battle already in progress","У вас 0 HP. Обратитесь к знахарке":"You have 0 HP. Visit the healer","У вас 0 HP":"You have 0 HP","Вы покинули бой":"You left the battle","Квест выполнен!":"Quest completed!","Сбросить прогресс?":"Reset progress?","Выбросить предмет?":"Discard item?","Выбросить материал?":"Discard material?","Выбросить квестовый предмет?":"Discard quest item?","Вы погибли":"You died","Штраф за смерть временно отключён: воскрешение бесплатно, опыт и золото сохраняются.":"Death penalty is temporarily disabled: revive for free, XP and gold are kept.","💀 Воскреснуть в городе":"💀 Revive in town","✨ Исключительный предмет!":"✨ Exceptional Item!","Текущее значение":"Current value","За 1 очко":"Per point","Пороги (считаются по итоговому значению, бонусы суммируются):":"Breakpoints (based on the final value, bonuses stack):","Продано":"Sold","Куплено":"Purchased","Создано":"Created","Добыто":"Mined","Выброшено":"Discarded","Использовано":"Used","Награда":"Reward","Цена":"Price","Опыт":"XP","Крит":"Crit","Вампиризм":"Lifesteal","Блок":"Block","Урон":"Damage","Навык «Добыча руды»":"Skill “Mining”","Нужен навык добычи ур.":"Mining skill required: Lv.","Нужен ур.":"Requires Lv.","Добыча...":"Mining...","Серия":"Streak","непрерывная охота":"continuous hunt","Вход выполнен":"Signed in","Добро пожаловать":"Welcome","Прогресс сброшен. Можно войти заново.":"Progress reset. You can sign in again.","Звук включён":"Sound on","Звук выключен":"Sound off","Босс восстанавливается":"Boss is recovering","Новый противник появляется...":"A new enemy appears...","Босс восстанет через 10 секунд.":"Boss returns in 10 seconds.","Мало здоровья! Покиньте бой или рискните...":"Low health! Leave the battle or risk it...","Новый противник":"New enemy","Серия охоты":"Hunt streak","Бой начался!":"Battle started!","Противник":"Enemy","Победа!":"Victory!","Вы пали!":"You have fallen!","КРИТ!":"CRIT!","блокировал":"blocked","Нет живых противников.":"No living enemies.","Квестовый предмет выброшен":"Quest item discarded","Талисман в браслете":"Talisman in bracelet","Продать":"Sell","Продать 1":"Sell 1","Продать всё":"Sell all","В наличии":"In stock","Скорость":"Speed","Скорость атаки":"Attack speed","Гнёзд под талисманы":"Talisman sockets","Двуручное — блокирует второй слот":"Two-handed — blocks the off-hand slot","Слот":"Slot","нажмите, чтобы настроить":"tap to configure","Очистить слот":"Clear slot","Выберите умение для слота":"Choose a skill for slot","В автобою сначала применяются готовые умения из очереди, базовая атака — когда остальные недоступны.":"Auto-battle uses ready skills from the queue first; the basic attack is used when the others are unavailable.",
/* подписи итоговых параметров */
"Атака":"Attack","Ф. атака (pAtk)":"P. Attack (pAtk)","М. атака (mAtk)":"M. Attack (mAtk)","Шанс крита":"Crit Chance","Сила крита":"Crit Power","Ф. пробивание":"P. Penetration","М. пробивание":"M. Penetration","Мощн. физ. умений":"Phys. Skill Power","Мощн. маг. умений":"Magic Skill Power","Дабл-атака (физ.)":"Double Attack (phys.)","Двойной каст (маг.)":"Double Cast (magic)","Защита и здоровье":"Defense and Health","Здоровье":"Health","Регенерация":"Regeneration","Ф. защита":"P. Defense","М. защита":"M. Defense","Снижение урона":"Damage Reduction","Сопрот. криту":"Crit Resist","Эффект лечения":"Healing Effect","Длит. баффов":"Buff Duration","Эффект баффов":"Buff Effect","Сопрот. дебаффам":"Debuff Resist","Скорость и прочее":"Speed and Misc","Скор. атаки":"Attack Speed","Скор. каста":"Cast Speed","Сниж. КД физ. умений":"Phys. Skill Cooldown","Сниж. КД маг. умений":"Magic Skill Cooldown","Шанс дропа":"Drop Chance","Шанс заточки":"Enchant Chance",
/* единицы */
"рейт.":"rating","резист":"resist","HP/с":"HP/s","с":"s","0.0с":"0.0s","золота":"gold","стат":"stats","умений":"skills","эффект":"effect",
/* задачи 1: письмо мэра, таверна, трекер квестов */
"Письмо мэра":"Mayor letter",
"Уважаемый странник!":"Dear wanderer!",
"Мы знаем, что ты пришёл в Ашенгард.":"We know you have arrived in Ashengard.",
"Страннику, ступившему под сень Ашенгарда!":"To the wanderer who has stepped beneath the shade of Ashengard!","Мэр Ашенгарда":"Mayor of Ashengard",
"Королевство Валендор":"Kingdom of Valendor","Король Элрик VII":"King Elric VII","Терминус":"Terminus","Временный Совет Ашенгарда":"Provisional Council of Ashengard","Корона Пепла":"Crown of Ashes","Война Пепла":"Ash War",
"Совет: загляни в таверну — за первое задание дают награду и опыт.":"Tip: visit the tavern — the first quest gives a reward and XP.",
"Перейти к таверне":"Go to the tavern",
"Сюжетный диалог":"Story dialog",
"Хочешь принять первое задание?":"Do you want to accept the first quest?",
"Принять задание":"Accept quest",
"Позже":"Later",
"Принято":"Accepted",
"Квест-трекер":"Quest tracker",
"Скрыть трекер":"Hide tracker",
"Показать трекер":"Show tracker",
"Активные квесты":"Active quests",
"Нет активных квестов.":"No active quests.",
"Выбор 1-й профессии":"Choose your first profession",
"Выбрать профессию":"Choose profession",
"✨ Выбрать профессию":"✨ Choose profession",
"уровень ":"level ",
"К таверне":"Go to the tavern","Разговор у очага":"Fireside Talk","Принять испытание":"Take up the trial",
"«Боль отступит, и платы я не возьму.»":"“The pain will fade, and I shall take no payment.”",
"«Хранитель хроник. Все великие пути начинаются здесь.»":"“Keeper of chronicles. All great paths begin here.”",
"Закрыть":"Close",
/* карточка предмета */
"Эффект модификации":"Enchant Effects","Бонус комплекта":"Set Bonus","Полный сет:":"Full set:","Нет переносимых бонусов":"No transferable bonuses",
"Цена продажи":"Sale price","Цена покупки":"Purchase price","Одноручное":"One-handed","Двуручное":"Two-handed",
"Лёгкая броня":"Light Armor","Магическая броня":"Magic Armor","Бижутерия":"Jewelry","Материал":"Material",
"Квестовый предмет":"Quest item","Свиток заточки":"Enchant scroll","Кристалл":"Crystal","Макс. HP":"Max HP",
"Ф. атака":"P. Attack","М. атака":"M. Attack","Создать":"Craft","Купить":"Buy","Заточить":"Enchant",
"Этот предмет нельзя заточить":"This item cannot be enchanted","Талисманы":"Talismans",
"Свитки и кристаллы используются в окне заточки":"Scrolls and crystals are used in the enchant window",
"В инвентаре":"In inventory","надето":"equipped","в наличии":"in stock","Подходящие предметы":"Suitable items",
"Нужен свиток:":"Required scroll:","Заточка:":"Enchant:","Достигнут максимум +10":"Maximum +10 reached","Достигнут максимум +10.":"Maximum +10 reached.",
"Предмет разрушен.":"The item was destroyed.","Предмет недоступен.":"The item is unavailable.","Нет подходящей экипировки для этого свитка.":"No suitable equipment for this scroll.",
"Безопасная заточка: при неудаче сгорит только свиток, предмет и текущий уровень сохранятся.":"Safe enchant: on failure only the scroll burns; the item and its current level are kept.",
"Гарантированная попытка: успех 100%, предмет не может сломаться.":"Guaranteed attempt: 100% success, the item cannot break.",
"Опасная заточка: при неудаче предмет разрушится":"Risky enchant: on failure the item will be destroyed",
"Первые +3 гарантированы. С +4 неудачная попытка разрушает предмет.":"First +3 are guaranteed. From +4 a failed attempt destroys the item.",
"Заточка невозможна":"Enchantment unavailable","Нужен свиток заточки":"Enchant scroll required","Выберите предмет для заточки":"Select an item to enchant",
"Успех! Заточка +":"Success! Enchant +","Неудача! Предмет разрушен":"Failure! Item destroyed","Неудача: свиток сгорел, предмет сохранён (+":"Failure: scroll burned, item kept (+",
"Талисман уже в браслете":"Talisman is already in the bracelet","Нельзя надеть: грейд":"Cannot equip: grade","Нельзя вставить: грейд":"Cannot insert: grade"
};
