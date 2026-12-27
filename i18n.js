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
"Старый Город":"Old City","Браузерная РПГ":"Browser RPG",
"Браузерная РПГ • Вход в игру":"Browser RPG • Sign in","Вход в игру":"Sign in to play","Логин":"Login","Пароль":"Password","Войти в игру":"Sign in","Тестовый режим: подойдёт любой логин и пароль":"Test mode: any login and password will work","Установить приложение":"Install app","Странник":"Wanderer",
"Создание персонажа":"Character Creation",
"Класс":"Class","Класс:":"Class:","Характеристики — свободных очков:":"Stats — free points:","Начать приключение":"Start Adventure","Площадь":"Town Square",
"🍺 Таверна «Пьяный Вепрь»":"🍺 The Drunken Boar Tavern","Знахарка Мирта":"Healer Mirta","Лечит раны бесплатно":"Heals wounds for free","💊 Лечиться бесплатно":"💊 Heal for free","Магистр Алдрик":"Magister Aldric","Хранитель библиотеки":"Library Keeper","Готово!":"Ready!","Сдать":"Turn in","Завершено.":"Completed.","В процессе":"In progress",
"🛒 Торговая лавка":"🛒 Trading Shop","Купец Ганс":"Merchant Hans","🧑‍💼 Купец Ганс":"🧑‍💼 Merchant Hans","«Покупаю и продаю! Снаряжение, материалы, настойки.»":"“I buy and sell! Equipment, materials, tonics.”","Нажмите на товар.":"Tap a product.",
"🏹 Охотиться":"🏹 Hunt",
"⚔ Бойцовская Арена":"⚔ Combat Arena","⚔ Тестовый бой 2 на 2":"⚔ Test 2v2 Battle","Вы и наёмник против двух стражников":"You and a mercenary against two guards","⚔ 2 на 2":"⚔ 2v2","⚔ Напасть":"⚔ Attack",
"Крафтер":"Crafter","Алхимик":"Alchemist","Ювелир":"Jeweler","Мастер Гаррет":"Master Garrett","Алхимик Веста":"Alchemist Vesta","Ювелир Лира":"Jeweler Lyra","Крафт оружия и доспехов":"Weapons & armor crafting","Зелья усиления и улучшенные зелья лечения":"Buff elixirs & improved healing potions","Бижутерия и аксессуары":"Jewelry & accessories","«Кую оружие и доспехи на заказ.»":"“I forge weapons and armor to order.”","«Варю зелья усиления и улучшенные зелья лечения.»":"“I brew buff elixirs and improved healing potions.”","«Делаю бижутерию и аксессуары.»":"“I craft jewelry and accessories.”","Нажмите на рецепт.":"Tap a recipe.","Рецептов пока нет.":"No recipes yet.","Ассортимент будет пополняться.":"The assortment will be expanded.","Войти":"Enter","⛏ Добыть":"⛏ Dig",
"Инвентарь":"Inventory","Характеристики":"Stats","Умения":"Skills","Заточка":"Enchant","Оружие":"Weapon","Нижние":"Lower","Серьга":"Earring","Кольцо":"Ring","Щит":"Shield","Короткий меч":"Short Sword","Рубаха":"Shirt","Штаны":"Pants","Капюшон":"Hood","Ожерелье":"Necklace","Снаряж.":"Gear","Материалы":"Materials","Квесты":"Quests","Рюкзак пуст.":"Backpack is empty.","Нажмите на предмет.":"Tap an item.","Ур.":"Lv.","Опыт:":"XP:","Свободных очков:":"Free points:","Нажмите на характеристику, чтобы посмотреть подробности.":"Tap a stat to view details.","Сохранить":"Save","Итоговые параметры":"Final Stats","Олье":"Олье","Очки умений:":"Skill points:","• Очки умений:":"• Skill points:","⚔ Очередь умений (автобой) — нажмите слот":"⚔ Skill Queue (auto-battle) — tap a slot","пусто":"empty","Активные":"Active Skills","Пассивные":"Passive Skills","МАКС":"MAX","ВЫ":"YOU","ПРОТИВНИК":"ENEMY","📜 Лог боя":"📜 Battle Log","🏳 Покинуть бой":"🏳 Leave Battle",
"Навык «Добыча руды»:":"Skill “Mining”:","Любой логин":"Any login","Любой пароль":"Any password","Персонаж":"Character","Сбросить прогресс (тест)":"Reset progress (test)","Вернуться в город":"Return to city","Звук":"Sound","Полный экран":"Fullscreen","Показать или скрыть лог боя":"Show or hide battle log",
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
"Мы знаем, что ты пришёл в Старый Город.":"We know you have arrived in the Old City.",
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
"Закрыть":"Close"
};
Object.assign(RU_EN,{
"Кровотечение":"Bleed",
"Яд":"Poison",
"Горение":"Burn",
"Готово":"Ready",
"Активно":"Active",
"Автозелья":"Auto Potions",
"выкл.":"off",
"Пассивные (изученные работают)":"Passive (learned active)",
"Сначала откройте умение":"Unlock the skill first",
"Пассивка: ":"Passive: ",
"Таланты":"Talents",
"Недостаточно золота: нужно ":"Not enough gold: need ",
"Ф. атака":"P. Attack",
"М. атака":"M. Attack",
"Ф. пробивание":"P. Penetration",
"М. пробивание":"M. Penetration",
"сопрот. криту":"crit resist",
"снижение урона":"damage reduction",
"мощность физ. умений":"phys. skill power",
"мощность маг. умений":"magic skill power",
"сниж. КД физ. умений":"phys. skill CD",
"сниж. КД маг. умений":"magic skill CD",
"эффект лечения":"healing effect",
"длит. баффов":"buff duration",
"эффект баффов":"buff effect",
"сопрот. дебаффам":"debuff resist",
"шанс дропа":"drop chance",
"шанс заточки":"enchant chance",
"дабл-атака":"double attack",
"двойной каст":"double cast",
"урон периодических эффектов":"DoT damage",
"заряд шкалы":"gauge charge",
"атаки/с":"attack/s",
"скорость атаки":"attack speed",

"Выберите расу, пол, ник и базовый класс, затем распределите 10 очков характеристик.":"Choose a race, gender, nickname and base class, then distribute 10 stat points.",

"Мастер оружия: сокрушение брони и мощные удары.":"Weapon master: armor crushing and heavy strikes.",
"Повелитель тайных сил: магические удары и сила потока.":"Master of arcane power: magic strikes and the flow of focus.",
"Базовое владение оружием":"Basic Weapon Mastery",
"сила крита":"crit power",
"Нужно владение парным оружием подходящего типа":"Matching dual-wield mastery required",
"Ф. атака и мощность физ. умений растут с уровнем.":"P. Attack and phys. skill power grow with level.",
"Базовое владение бронёй":"Basic Armor Mastery",
"Ф. защита и HP растут с уровнем.":"P. Defense and HP grow with level.",
"М. атака и мощность маг. умений растут с уровнем.":"M. Attack and magic skill power grow with level.",
"М. и Ф. защита и HP растут с уровнем.":"M. and P. Defense and HP grow with level.",
"Рыцарь":"Knight",
"Защитник":"Defender",
"Тяжёлая броня и щит: снижает урон и ослабляет врагов.":"Heavy armor and shield: reduces damage and weakens enemies.",
"Щитовой удар":"Shield Bash",
"Удар щитом, снижающий Ф. защиту цели на 6 с.":"Shield strike that reduces the target's P. Defense for 6 s.",
"Твердыня":"Fortress",
"Ф. защита, HP и снижение урона растут с уровнем.":"P. Defense, HP and damage reduction grow with level.",
"Разбойник":"Rogue",
"Убийца":"Assassin",
"Быстрые удары, кровотечения и высокий шанс крита.":"Fast strikes, bleeds and high crit chance.",
"Кровавый порез":"Blood Cut",
"Порез, вызывающий кровотечение на 6 с.":"Cut that causes bleeding for 6 s.",
"Тень":"Shadow",
"Крит, вампиризм и шанс дропа растут с уровнем.":"Crit, lifesteal and drop chance grow with level.",
"Браулер":"Brawler",
"Боец":"Fighter",
"Свирепые тяжёлые удары и огромный запас сил.":"Fierce heavy strikes and a huge stamina pool.",
"Сокрушающий апперкот":"Crushing Uppercut",
"Боевая ярость":"Battle Fury",
"Ф. атака и HP растут с уровнем.":"P. Attack and HP grow with level.",
"Клирик":"Cleric",
"Поддержка":"Support",
"Светлая магия: лечит раны и укрепляет дух.":"Light magic: heals wounds and strengthens the spirit.",
"Кара света":"Light Smite",
"Светлый удар, снижающий М. защиту цели на 6 с.":"Light strike that reduces the target's M. Defense for 6 s.",
"Благодать":"Grace",
"Эффект лечения, М. атака и HP растут с уровнем.":"Healing effect, M. Attack and HP grow with level.",
"Маг":"Mage",
"Магический урон":"Magic Damage",
"Разрушительная стихийная магия и пробивание защиты.":"Destructive elemental magic and defense penetration.",
"Огненный шар":"Fireball",
"Мощный огненный удар.":"Powerful fire strike.",
"Стихийное могущество":"Elemental Might",
"Мощность маг. умений и М. пробивание растут с уровнем.":"Magic skill power and M. Penetration grow with level.",
"Колдун":"Warlock",
"Проклятия и яд":"Curses and Poison",
"Тёмные проклятия, яд и похищение жизни.":"Dark curses, poison and life drain.",
"Проклятие немощи":"Curse of Weakness",
"Проклятие, отравляющее цель и снижающее её М. защиту на 6 с.":"Curse that poisons the target and reduces its M. Defense for 6 s.",
"Тёмная токсичность":"Dark Toxicity",
"Урон периодических эффектов, М. атака и вампиризм растут с уровнем.":"DoT damage, M. Attack and lifesteal grow with level.",
"Альфа-волк":"Alpha Wolf",
"Вожак стаи":"Pack Leader",
"Яростный вой":"Fierce Howl",
"🏹 Первый шаг охотника":"🏹 Hunter’s First Step",
"На рассвете войди в Тёмный лес и одолей любого зверя, что осмелится преградить тебе путь.":"At dawn, enter the Dark Forest and defeat any beast that dares to bar your way.",
"🐾 Тени на лесной тропе":"🐾 Shadows on the Forest Trail",
"Серый Волк оставил кровавый след у опушки — выследи его в Тёмном лесу и оборви цепь вечного голода.":"The Gray Wolf has left a bloody trail at the forest’s edge — track him into the Dark Forest and end his endless hunger.",
"🐻 Гнев Бурого Медведя":"🐻 Wrath of the Brown Bear",
"Бурый Медведь поднялся из берлоги и рвёт охотничьи силки — сразись с ним в Тёмном лесу.":"The Brown Bear has risen from his den and is tearing through the hunters’ snares — face him in the Dark Forest.",
"🐺 Поединок с Альфа-волком":"🐺 Duel with the Alpha Wolf",
"Вожак стаи вышел на лунный свет — одолей Альфа-волка в Тёмном лесу и докажи своё право силой клинка.":"The pack leader has stepped into the moonlight — defeat the Alpha Wolf in the Dark Forest and prove your right with the strength of your blade.",
"🐺 Испытание вожака стаи":"🐺 Trial of the Pack Leader",
"На 10 уровне одолей Альфа-волка в Тёмном лесу и докажи, что достоин первой профессии.":"At level 10, defeat the Alpha Wolf in the Dark Forest and prove yourself worthy of a first profession.",
"Одолей Альфа-волка в Тёмном лесу и достигни 10 уровня, чтобы доказать, что достоин первой профессии.":"Defeat the Alpha Wolf in the Dark Forest and reach level 10 to prove yourself worthy of a first profession.",
"Ф. атака, Ф. защита, HP и снижение урона растут с уровнем.":"P. Attack, P. Defense, HP and damage reduction grow with level.",
"Ф. атака, крит, вампиризм и шанс дропа растут с уровнем.":"P. Attack, crit, lifesteal and drop chance grow with level.",
"Эффект лечения, М. атака, М. защита и HP растут с уровнем.":"Healing effect, M. Attack, M. Defense and HP grow with level.",
"Мощность маг. умений, М. атака и М. защита растут с уровнем.":"Magic skill power, M. Attack and M. Defense grow with level.",
"Урон периодических эффектов, М. атака, HP и вампиризм растут с уровнем.":"DoT damage, M. Attack, HP and lifesteal grow with level.",
"Победите Альфа-волка в Тёмном лесу.":"Defeat the Alpha Wolf in the Dark Forest.",
"Сначала завершите квест: ":"Complete the quest first: ",
"победите Альфа-волка":"defeat the Alpha Wolf",
"Сначала завершите квест «Испытание вожака стаи»":"Complete the Trial of the Pack Leader quest first",
"✉️ Весть от мастера":"✉️ Word from the Master",
"Достигни 10 уровня и прочти письмо мастера — старые стены уже ждут твоего решения.":"Reach level 10 and read the master’s letter — the old walls already await your decision.",
"Элитный ":"Elite ",
"Редкий элитный противник!":"Rare elite enemy!",
"Фарм ниже уровня: опыт и лут не начисляются":"Farming below level: no XP or loot",
"Фарм ниже уровня: опыт и лут ×0.5":"Farming below level: XP and loot ×0.5",
"Штраф фарма: опыт и лут не начислены":"Farm penalty: no XP or loot awarded",
"Штраф фарма: опыт и лут ×0.5":"Farm penalty: XP and loot ×0.5",
"штраф: без опыта/лута":"penalty: no XP/loot",
"штраф ×0.5":"penalty ×0.5",
"Цель: любой зверь в Тёмном лесу":"Target: any beast in the Dark Forest","Цель: любой зверь: ":"Target: any beast: ",
"Цель: ":"Target: ",
"Цель: уровень ":"Target: level ",
"Сначала завершите: ":"Complete first: ",
"Сначала завершите предыдущий квест":"Complete the previous quest first",
"Профессия откроется на 10 уровне":"Profession unlocks at level 10",
"Эта ветка недоступна для вашего класса":"This branch is unavailable for your class",
"Не удалось выбрать профессию":"Could not choose profession",
"Профессия выбрана: ":"Profession chosen: ",
"Профессия уже выбрана":"Profession already chosen",
"1-я профессия откроется на 10 уровне":"1st profession unlocks at level 10",
"1-я профессия: выберите ветку (выбор необратим)":"1st profession: choose a branch (irreversible)",
"Бонусы":"Bonuses",
"Умения ветки":"Branch skills",

"Профессия":"Profession",
"Материалов пока нет.":"No materials yet.",
"Руды пока нет.":"No ores yet.",
"Нажмите, чтобы отразить вой":"Tap to reflect the howl",
"🐺 БОСС":"🐺 BOSS",
/* Зоны 11–30: мобы, боссы, механики и квесты */
"Гнолл-охотник":"Gnoll Hunter","Гнолл":"Gnoll","Гнолл-громила":"Gnoll Brute","Гнолл-берсерк":"Gnoll Berserker","Гнолл-шаман":"Gnoll Shaman","Вождь Клык Крови":"Chief Bloodfang","Вождь гноллов":"Gnoll Chief","Тотемы крови":"Blood Totems",
"Скелет-воин":"Skeleton Warrior","Скелет":"Skeleton","Костяной пёс":"Bone Hound","Нежить":"Undead","Проклятый послушник":"Cursed Acolyte","Культист":"Cultist","Рунический голем":"Rune Golem","Голем":"Golem","Хранитель склепа":"Crypt Keeper","Рунный круг":"Rune Circle",
"Болотная тварь":"Bog Lurker","Тварь":"Creature","Ядовитая жаба":"Venom Toad","Болотная гидра":"Mire Hydra","Гидра":"Hydra","Болотная ведьма":"Swamp Witch","Ведьма":"Witch","Мать Топей":"Swamp Mother","Владычица топей":"Mistress of the Mires","Ядовитые топи":"Toxic Mires","Болотный выползок":"Bog Spawn",
"Рудный ползун":"Ore Crawler","Туннельный паук":"Tunnel Spider","Дух шахтёра":"Miner Spirit","Каменный голем":"Stone Golem","Горный дух":"Mountain Spirit","Дух гор":"Spirit of the Mountains","Каменный обвал":"Rockfall",
"Контрабандист":"Smuggler","Портовый громила":"Dock Bruiser","Громила":"Bruiser","Корсар":"Corsair","Ручная акула":"Trained Shark","Акула":"Shark","Капитан Мёртвый Глаз":"Captain Deadeye","Капитан":"Captain","Пушечные залпы":"Cannon Salvos",
"Пепельный зомби":"Ash Zombie","Пепельный упырь":"Ash Ghoul","Некромант кладбища":"Graveyard Necromancer","Некромант":"Necromancer","Могильный рыцарь":"Grave Knight","Рыцарь смерти":"Death Knight","Первый некромант":"The First Necromancer","Круги призыва":"Summoning Circles","Восставший скелет":"Risen Skeleton",
"🐺 Украденный караван":"🐺 The Stolen Caravan","Гноллы-охотники разграбили торговый обоз — одолей их и верни утраченный груз.":"Gnoll hunters have plundered a trade convoy — defeat them and recover the lost cargo.",
"🏕 Разведка волчьего лагеря":"🏕 Scouting the Gnoll Camp","Проберись сквозь заставы гноллов-берсерков и разведай подступы к лагерю.":"Cut through the gnoll berserkers’ outposts and scout the approaches to the camp.",
"🩸 Кровавый обряд шамана":"🩸 The Shaman’s Blood Rite","Гнолл-шаман черпает силу из алых рун — одолей его и сорви ритуал.":"The gnoll shaman draws power from crimson runes — defeat him and break the ritual.",
"👹 Вождь Клык Крови":"👹 Chief Bloodfang","В самом сердце лагеря ждёт вождь гнолов — сразись с Клыком Крови и сокруши его власть.":"At the heart of the camp waits the gnoll chief — face Bloodfang and shatter his rule.",
"⚔ Зачистка лагеря гноллов":"⚔ Sweeping the Gnoll Camp","Гноллы снова точат клыки — одолей любого противника в Лагере гноллов.":"The gnolls sharpen their fangs once more — defeat any enemy in the Gnoll Camp.",
"🏚 Печать забытого склепа":"🏚 Seal of the Forgotten Crypt","Скелеты-воины стерегут вход в склеп — одолей их и подойди к древней печати.":"Skeleton warriors guard the crypt entrance — defeat them and approach the ancient seal.",
"🐕 Лай костяных псов":"🐕 Hounds of Bone","В коридорах руин слышен сухой стук когтей — одолей костяного пса во тьме.":"The dry clatter of claws echoes through the ruin corridors — defeat a bone hound in the dark.",
"📜 Утерянные хроники":"📜 The Lost Chronicles","Проклятые послушники унесли страницы летописей — одолей их и верни утраченные хроники.":"Cursed acolytes have carried off the pages of the annals — defeat them and recover the lost chronicles.",
"🔮 Хранитель склепа":"🔮 The Crypt Keeper","Хранитель склепа пробудился от векового сна — одолей его и сними древнюю печать.":"The Crypt Keeper has woken from an age-long slumber — defeat him and lift the ancient seal.",
"🦴 Шёпот мёртвых коридоров":"🦴 Whispers of the Dead Halls","Нежить вновь шевелится в Заброшенных руинах — одолей любого противника.":"The undead stir once more in the Abandoned Ruins — defeat any enemy.",
"🐸 Железы ядовитых жаб":"🐸 Glands of the Venom Toads","Алхимик просит железы ядовитых жаб — одолей их в топях, чтобы смешать противоядие.":"The alchemist asks for venom toad glands — defeat them in the swamps to brew an antidote.",
"🔍 Следы утонувшего патруля":"🔍 Traces of the Lost Patrol","Патруль ушёл в туман и не вернулся — одолей болотных тварей и отыщи его следы.":"The patrol marched into the mist and never returned — defeat bog lurkers and find its trail.",
"🧙‍♀️ Ведьмин круг":"🧙‍♀️ The Witches’ Circle","Болотные ведьмы сплели заклятие у костра — одолей их и разорви их круг.":"Swamp witches weave a spell around their fire — defeat them and break their circle.",
"☠️ Мать Топей":"☠️ Mother of the Mires","В сердце болота пробудилась Мать Топей — одолей её и останови гниль, ползущую к городу.":"In the heart of the marsh, the Swamp Mother has awoken — defeat her and halt the rot creeping toward the city.",
"🌿 Шёпот болотных трав":"🌿 Whisper of the Marsh Herbs","Топи не отпускают чужаков — одолей любого противника в Шепчущих топях.":"The mires do not let strangers pass — defeat any enemy in the Whispering Swamps.",
"⛏ Заказ кузнеца":"⛏ The Blacksmith’s Order","Рудные ползуны облепили жилы — одолей их и расчисти подступы к руде.":"Ore crawlers have swarmed the veins — defeat them and clear the approach to the ore.",
"🪨 Каменные стражи штреков":"🪨 Stone Wardens of the Drifts","Каменные големы преградили затопленные штреки — одолей их и открой путь вглубь.":"Stone golems block the flooded drifts — defeat them and open the way deeper.",
"👻 Дух шахтёра":"👻 The Miner’s Spirit","Духи погибших шахтёров не находят покоя — одолей их и успокой подземелье.":"The spirits of fallen miners find no rest — defeat them and lay the dungeon to peace.",
"⛰ Горный дух":"⛰ The Mountain Spirit","В глубине копей пробудился Горный дух — одолей его и укроти гнев горы.":"Deep in the mines the Mountain Spirit has awoken — defeat it and calm the mountain’s wrath.",
"🪲 Тени затопленных копей":"🪲 Shadows of the Flooded Mines","Копи полны нежданных гостей — одолей любого противника в Затопленных копях.":"The mines teem with uninvited guests — defeat any enemy in the Flooded Mines.",
"📦 Пропавший груз":"📦 The Missing Cargo","Контрабандисты увели торговый груз — одолей их и верни добро купцу.":"Smugglers have seized a merchant’s cargo — defeat them and return the goods to the merchant.",
"🦈 Акульи зубы у причалов":"🦈 Shark Teeth at the Docks","Ручные акулы стерегут пиратские причалы — одолей их и очисти воду.":"Trained sharks guard the pirate docks — defeat them and clear the waters.",
"🏴‍☠️ Измена под чёрными парусами":"🏴‍☠️ Treason Under Black Sails","Корсары плетут заговор в порту — одолей их и раскрой имя предателя.":"Corsairs weave a plot in the port — defeat them and uncover the traitor’s name.",
"☠️ Последний залп Мёртвого Глаза":"☠️ Deadeye’s Final Salvo","На борту своего корабля ждёт капитан Мёртвый Глаз — поднимись на палубу и заверши его легенду.":"Captain Deadeye waits aboard his ship — board the deck and end his legend.",
"⚓ Бухта не дремлет":"⚓ The Bay Never Sleeps","В Бухте контрабандистов вновь звенит сталь — одолей любого противника.":"Steel rings out in Smugglers’ Bay once more — defeat any enemy.",
"🪦 Осквернённые алтари":"🪦 Desecrated Altars","Некроманты возносят хулу на древних камнях — одолей их и разрушь их алтари.":"Necromancers heap blasphemy upon the ancient stones — defeat them and shatter their altars.",
"🧟 Восставшие из пепла":"🧟 Risen from the Ashes","Пепельные зомби бродят по пустошам — одолей их и не дай пеплу подняться вновь.":"Ash zombies wander the wastes — defeat them and let the ashes rest.",
"💀 Клятва могильных рыцарей":"💀 Oath of the Grave Knights","Могильные рыцари охраняют древние склепы — одолей их и войди в глубь некрополя.":"Grave knights guard the ancient crypts — defeat them and press into the necropolis.",
"🧛 Тот, кто первым призвал тьму":"🧛 He Who First Called the Dark","Первый некромант завершает тёмный обряд — одолей его и прерви ритуал.":"The First Necromancer is completing a dark rite — defeat him and break the ritual.",
"🎓 За порогом второй профессии":"🎓 Beyond the Second Profession","Достигни 25 уровня и выбери вторую профессию — путь мастера ждёт.":"Reach level 25 and choose your second profession — the path of mastery awaits.",
"🕯 Пламя очищения":"🕯 Flame of Cleansing","Пепельное кладбище жаждет тишины — одолей любого противника и заверши обряд.":"The Ash Graveyard yearns for silence — defeat any enemy and complete the rite.",
"Цель: любой противник: ":"Target: any enemy: ","Повторяемое":"Repeatable",
/* НПС зон охоты и история выполненных квестов */
"Лесничий Бран":"Warden Bran","Хранитель Тёмного леса":"Warden of the Dark Forest","«Сюжетные испытания ждут тебя в таверне у Магистра Алдрика, а лес хранит лишь зверей и их следы.»":"“Story trials await you in the tavern with Magister Aldric; the forest keeps only beasts and their tracks.”",
"Разведчица Мира":"Scout Mira","Следопыт лагеря гнолов":"Trail scout of the Gnoll Camp","«Гноллы не отдают добычу без боя — помоги очистить их лагерь и вернуть украденное.»":"“Gnolls never yield their spoils without a fight — help clear their camp and recover what was stolen.”",
"Писарь Орвен":"Scribe Orven","Хранитель хроник руин":"Keeper of ruin chronicles","«Руины помнят имена мёртвых — верни им последние почести и сними древнюю печать.»":"“The ruins remember the names of the dead — restore their last honours and lift the ancient seal.”",
"Травница Тия":"Herbalist Tia","Проводница топей":"Guide of the Swamps","«Топи шепчут гнилью — не дай им поглотить город и разорви ведьмин круг.»":"“The swamps whisper rot — do not let them swallow the city, and break the witches’ circle.”",
"Рудокоп Гарм":"Miner Garm","Старшина затопленных копей":"Foreman of the Flooded Mines","«Копи затоплены, но руда и духи всё ещё ждут смельчаков, готовых спуститься вглубь.»":"“The mines are flooded, yet ore and spirits still await the bold who dare descend.”",
"Лоцман Кейн":"Pilot Kane","Смотритель бухты":"Warden of the Bay","«Контрабандисты бороздят бухту — очисти причалы от их следов и верни груз.»":"“Smugglers prowl the bay — clear the docks of their trace and recover the cargo.”",
"Жрица Морвейн":"Priestess Morwen","Хранительница пепельного кладбища":"Keeper of the Ash Graveyard","«Пепел не знает покоя, пока некроманты живы — успокой усопших и прерви тёмный обряд.»":"“Ash knows no rest while necromancers live — lay the dead to peace and break the dark rite.”",
"История выполненных квестов":"Completed quests history","Выполнено":"Completed","Выполненных квестов пока нет.":"No completed quests yet.",
"Задания зоны":"Zone quests","Нет доступных заданий.":"No available quests.","В этой зоне нет доступных заданий.":"No available quests in this zone.",
/* Зоны 31–50: мобы, боссы, механики, квесты и НПС */
"Драконьи утёсы":"Dragon Cliffs","Раскалённые утёсы, где гнездятся виверны, дрейки и культисты пламени.":"Scorched cliffs where wyverns, drakes and flame cultists make their nests.",
"Скальный виверн":"Rock Wyvern","Виверна":"Wyvern","Дрейк-страж":"Drake Guardian","Дрейк":"Drake","Культист пламени":"Flame Cultist","Огненный фанатик":"Ember Zealot","Фанатик":"Zealot","Огнедышащий дракон":"Fire-Breathing Dragon","Дракон":"Dragon","Дыхание пламени":"Flame Breath",
"Затерянный храм":"Lost Temple","Затерянный в джунглях храм: каменные стражи, жрецы-отступники и древние идолы.":"A temple lost in the jungle: stone guardians, renegade priests and ancient idols.",
"Страж храма":"Temple Guardian","Джунглевый хищник":"Jungle Stalker","Хищник":"Predator","Жрец-отступник":"Renegade Priest","Жрец":"Priest","Убийца храма":"Temple Assassin","Верховный жрец":"High Priest","Знаки храма":"Temple Sigils",
"Мёрзлый бастион":"Frozen Bastion","Промёрзшая крепость на краю мира: ледяные големы, призраки и морозные волки.":"A frozen fortress at the edge of the world: ice golems, revenants and frost wolves.",
"Морозный волк":"Frost Wolf","Ледяной голем":"Ice Golem","Морозный призрак":"Frost Revenant","Призрак":"Revenant","Снежный охотник":"Snow Hunter","Охотник":"Hunter","Король Стужи":"Frost King","Ледяная броня":"Ice Armor",
"Тёмный собор":"Dark Cathedral","Осквернённый собор Бездны: падшие жрецы, гаргульи и кровавые рыцари.":"A desecrated cathedral of the Abyss: fallen priests, gargoyles and blood knights.",
"Гаргулья собора":"Cathedral Gargoyle","Гаргулья":"Gargoyle","Падший жрец":"Fallen Priest","Теневой пёс":"Shadow Hound","Кровавый рыцарь":"Blood Knight","Владыка Бездны":"Abyss Lord","Разлом Бездны":"Abyss Rift",
"Заоблачная крепость":"Sky Fortress","Парящая в облаках цитадель: небесные стражи, грозовые грифоны и великаны.":"A citadel floating among the clouds: sky sentinels, storm griffins and giants.",
"Небесный стражник":"Sky Sentinel","Грозовой грифон":"Storm Griffin","Грифон":"Griffin","Облачный великан":"Cloud Giant","Великан":"Giant","Ветряной послушник":"Wind Acolyte","Послушник":"Acolyte","Хранитель Неба":"Sky Keeper","Небесная буря":"Sky Storm","Грозовой дух":"Storm Spirit",
"Чертоги Древних":"Halls of the Ancients","Чертоги угасшей цивилизации: древние стражи, рунные призраки и колоссы.":"Halls of a fallen civilisation: ancient sentinels, rune wraiths and colossi.",
"Древний часовой":"Ancient Sentinel","Страж":"Sentinel","Рунный призрак":"Rune Wraith","Обсидиановый убийца":"Obsidian Assassin","Мраморный колосс":"Marble Colossus","Колосс":"Colossus","Древний Страж":"Ancient Guardian","Гнев Древних":"Wrath of the Ancients",
"Смотритель утёсов Карен":"Cliff Warden Kaelen","Хранитель Драконьих утёсов":"Keeper of the Dragon Cliffs","«Дрейки и виверны вьют гнёзда на раскалённом камне — усмири их, пока пламя не перекинулось на город.»":"“Drakes and wyverns nest upon the scorched rock — tame them before the flames spread to the city.”",
"Летописец Орион":"Chronicler Orion","Хранитель Затерянного храма":"Keeper of the Lost Temple","«Знаки храма хранят печать древнего жреца — разгадай их и не дай тьме пробудиться вновь.»":"“The temple sigils hold the seal of the ancient priest — decipher them and let the darkness never wake again.”",
"Комендант Бьорн":"Commander Bjorn","Комендант Мёрзлого бастиона":"Commander of the Frozen Bastion","«Стужа сковала крепость, но Король Стужи всё ещё дышит — согрей клинок и пробей его ледяную броню.»":"“The frost has bound the fortress, yet the Frost King still breathes — warm your blade and break his ice armor.”",
"Инквизитор Северин":"Inquisitor Severin","Страж Тёмного собора":"Warden of the Dark Cathedral","«Под сводами собора зреет разлом Бездны — запечатай его, иначе Владыка вернёт себе силы.»":"“An Abyss rift ripens beneath the cathedral vaults — seal it, or the Lord will regain his strength.”",
"Кормчий Аэлин":"Navigator Aelin","Пилот Заоблачной крепости":"Pilot of the Sky Fortress","«Грозовые грифоны и небесные стражи стерегут облачную цитадель — расчисти небо от бури.»":"“Storm griffins and sky sentinels guard the cloud citadel — clear the heavens of the storm.”",
"Хранительница Лираэль":"Keeper Lirael","Хранительница Чертогов Древних":"Keeper of the Halls of the Ancients","«Последний Древний Страж всё ещё держит чертоги — одолей его и заверши путь охотника до 50 уровня.»":"“The last Ancient Guardian still holds the halls — defeat him and complete the hunter’s path to level 50.”",
"🐉 Чешуя над утёсами":"🐉 Scales Above the Cliffs","Виверны свили гнёзда на раскалённых утёсах — одолей скального виверна и расчисти тропу.":"Wyverns have nested on the scorched cliffs — defeat a Rock Wyvern and clear the trail.",
"🛡 Каменный дрейк":"🛡 The Stone Drake","Дрейк-страж перекрыл перевал к пещере дракона — одолей его и пробейся вглубь.":"A Drake Guardian blocks the pass to the dragon’s cave — defeat it and push deeper.",
"🔥 Пламя культа":"🔥 Cult of Flame","Культист пламени раздувает жертвенный огонь — прерви обряд и одолей его.":"A Flame Cultist is fanning the sacrificial fire — disrupt the rite and defeat him.",
"🐲 Огнедышащий дракон":"🐲 The Fire-Breathing Dragon","Огнедышащий дракон пробудился в сердце утёсов — одолей его и погаси пламя.":"The Fire-Breathing Dragon has awoken in the heart of the cliffs — defeat it and quench the flames.",
"⚔ Пепел драконьих утёсов":"⚔ Ashes of the Dragon Cliffs","Ящеры вновь кружат над утёсами — одолей любого противника в Драконьих утёсах.":"Drakes circle above the cliffs once more — defeat any enemy in the Dragon Cliffs.",
"🏛 Стражи затерянного храма":"🏛 Guardians of the Lost Temple","Страж храма не пускает дальше порога — одолей его и войди под древние своды.":"A Temple Guardian bars the threshold — defeat it and enter the ancient vaults.",
"🐆 Тень в лианах":"🐆 Shadow in the Vines","Джунглевый хищник крадётся за колоннами — одолей его, пока он не напал первым.":"A Jungle Stalker creeps between the columns — defeat it before it strikes first.",
"🕯 Молитва отступника":"🕯 The Renegade’s Prayer","Жрец-отступник возносит молитвы древним идолам — одолей его и сорви обряд.":"A Renegade Priest prays to ancient idols — defeat him and break the rite.",
"🔯 Знаки верховного жреца":"🔯 Sigils of the High Priest","Верховный жрец пробудил силу знаков храма — разгадай их и одолей его.":"The High Priest has awakened the power of the temple sigils — decipher them and defeat him.",
"🗿 Эхо древних сводов":"🗿 Echo of the Ancient Vaults","Храм не терпит чужаков — одолей любого противника в Затерянном храме.":"The temple brooks no intruders — defeat any enemy in the Lost Temple.",
"🐺 Морозные волки":"🐺 Frost Wolves","Морозные волки окружили подступы к крепости — одолей их и расчисти дорогу.":"Frost Wolves surround the approaches to the fortress — defeat them and clear the road.",
"🧊 Ледяные големы":"🧊 Ice Golems","Ледяные големы стерегут ворота бастиона — одолей их и войди внутрь.":"Ice Golems guard the gates of the bastion — defeat them and enter.",
"👻 Шёпот стужи":"👻 Whisper of the Frost","Морозный призрак бродит по замёрзшим залам — одолей его и успокой крепость.":"A Frost Revenant wanders the frozen halls — defeat it and lay the fortress to rest.",
"👑 Король Стужи":"👑 The Frost King","Король Стужи сковал бастион льдом — одолей его и согрей древние стены.":"The Frost King has bound the bastion in ice — defeat him and warm the ancient walls.",
"❄️ Стужа не отступает":"❄️ The Frost Does Not Yield","Мороз вновь ползёт из бастиона — одолей любого противника в Мёрзлом бастионе.":"Cold creeps from the bastion once more — defeat any enemy in the Frozen Bastion.",
"⛪ Гаргульи под сводами":"⛪ Gargoyles Beneath the Vaults","Гаргульи собора ожили при звуке колокола — одолей их и войди в собор.":"The cathedral gargoyles stirred at the sound of the bell — defeat them and enter the cathedral.",
"✝️ Падший жрец":"✝️ The Fallen Priest","Падший жрец продал душу Бездне — одолей его и оборви тёмную мессу.":"A Fallen Priest has sold his soul to the Abyss — defeat him and end the dark mass.",
"⚔️ Клятва крови":"⚔️ Oath of Blood","Кровавый рыцарь преграждает путь к алтарю — одолей его и очисти зал.":"A Blood Knight bars the way to the altar — defeat him and cleanse the hall.",
"😈 Владыка Бездны":"😈 The Abyss Lord","Владыка Бездны раскрыл разлом у алтаря — запечатай его и одолей владыку.":"The Abyss Lord has opened a rift at the altar — seal it and defeat the Lord.",
"🌀 Разлом не дремлет":"🌀 The Rift Never Sleeps","Разломы Бездны вновь зияют в соборе — одолей любого противника в Тёмном соборе.":"Abyss rifts gape in the cathedral once more — defeat any enemy in the Dark Cathedral.",
"☁️ Стража небес":"☁️ Sentinels of the Sky","Небесные стражники охраняют подступы к цитадели — одолей их и поднимись выше облаков.":"Sky Sentinels guard the approaches to the citadel — defeat them and rise above the clouds.",
"🦅 Грозовые грифоны":"🦅 Storm Griffins","Грозовые грифоны терзают облачные мосты — одолей их и расчисти путь.":"Storm Griffins tear at the cloud bridges — defeat them and clear the way.",
"🌩 Голос бури":"🌩 Voice of the Storm","Ветряной послушник призывает бурю — одолей его и заглуши заклинание.":"A Wind Acolyte is summoning the storm — defeat him and silence the spell.",
"🦅 Хранитель Неба":"🦅 The Sky Keeper","Хранитель Неба обрушил на крепость грозу — одолей его и успокой небеса.":"The Sky Keeper has loosed a storm upon the fortress — defeat him and calm the heavens.",
"🌪 Буря над крепостью":"🌪 Storm Over the Fortress","Небеса вновь полны грозовых духов — одолей любого противника в Заоблачной крепости.":"The heavens teem with storm spirits once more — defeat any enemy in the Sky Fortress.",
"🏛 Часовые Древних":"🏛 Sentinels of the Ancients","Древние часовые несут вахту у входа в Чертоги — одолей их и войди внутрь.":"Ancient Sentinels keep watch at the entrance to the Halls — defeat them and enter.",
"👻 Рунные призраки":"👻 Rune Wraiths","Рунный призрак хранит тайны исчезнувшей цивилизации — одолей его и пройди дальше.":"A Rune Wraith guards the secrets of a vanished civilisation — defeat it and press on.",
"🗡 Тень обсидиана":"🗡 Obsidian Shadow","Обсидиановый убийца скрывается в галереях — одолей его и обезопась путь.":"An Obsidian Assassin lurks in the galleries — defeat him and secure the path.",
"🗿 Мраморный колосс":"🗿 The Marble Colossus","Мраморный колосс преградил дорогу к трону Древних — одолей его.":"A Marble Colossus bars the road to the throne of the Ancients — defeat it.",
"👑 Древний Страж":"👑 The Ancient Guardian","Последний Древний Страж хранит сердце Чертогов — одолей его на 50 уровне и заверши путь охотника.":"The last Ancient Guardian holds the heart of the Halls — defeat him at level 50 and complete the hunter’s path.",
"✨ Клятва Чертогов":"✨ Oath of the Halls","Древние не любят непрошеных гостей — одолей любого противника в Чертогах Древних.":"The Ancients do not suffer uninvited guests — defeat any enemy in the Halls of the Ancients."
});
/* 2-я профессия: Разбойник → Охотник за головами, таланты и обновлённые описания */
Object.assign(RU_EN,{
"Ф. атака, крит, сила кровотечений, вампиризм и шанс дропа растут с уровнем; первый удар в бою усилен.":"P. Attack, crit, bleed power, lifesteal and drop chance grow with level; the first strike in combat is empowered.",
"Ф. атака, Ф. защита, HP и снижение урона растут с уровнем.":"P. Attack, P. Defense, HP and damage reduction grow with level.",
"Удар в спину":"Backstab",
"Точный удар с повышенным шансом крита. По кровоточащей цели наносит +25% урона и сокращает КД «Кровавого пореза» на 2 с.":"Precise strike with increased crit chance. Deals +25% damage to bleeding targets and reduces Blood Cut's cooldown by 2 s.",
"Охотник за головами":"Headhunter",
"Мастер клинка и охоты":"Blade and Hunt Master",
"Два кинжала, кровотечения, метки добычи и добивание: охотник превращает раны цели в смертельную ловушку.":"Twin daggers, bleeds, prey marks and executions: the hunter turns the target's wounds into a deadly trap.",
"Разбойник → Охотник за головами":"Rogue → Headhunter",
"Гильотинный удар":"Guillotine Strike",
"Сокрушительный удар; всегда критует по кровоточащим целям и добивает цели ниже 35% HP (+60% урона).":"Crushing strike; always crits against bleeding targets and executes targets below 35% HP (+60% damage).",
"Теневой шаг":"Shadow Step",
"Снижает получаемый урон на 60% на 4 с.":"Reduces damage taken by 60% for 4 s.",
"Удавка":"Garrote",
"Сжимает раны: наносит урон, мгновенно вызывает тик всех кровотечений цели и продлевает их на 2 с. Если цель не кровоточит — накладывает кровотечение на 5 с.":"Squeezes the wounds: deals damage, instantly triggers a tick of all bleeds on the target and extends them by 2 s. If the target is not bleeding, applies a bleed for 5 s.",
"Метка добычи":"Prey Mark",
"Ставит метку добычи на 10 с: цель получает +15% урона от ваших атак. «Приговор» по меченой цели особенно опасен.":"Marks the prey for 10 s: it takes +15% damage from your attacks. Sentence is especially deadly against a marked target.",
"Метка охотника":"Hunter's Mark",
"Засада":"Ambush",
"Внезапный удар, который всегда критует по меченым или кровоточащим целям.":"A sudden strike that always crits against marked or bleeding targets.",
"Приговор":"Sentence",
"Тяжёлый удар. По меченой цели наносит +60% урона, снимает метку и сокращает КД остальных умений на 3 с.":"Heavy strike. Deals +60% damage to a marked target, consumes the mark and reduces other skill cooldowns by 3 s.",
"Охотничий азарт":"Hunter's Zeal",
"Ф. атака, крит, крит. урон, сила и длительность кровотечений, урон DoT и первый удар растут с уровнем.":"P. Attack, crit, crit damage, bleed power and duration, DoT damage and first-strike bonus grow with level.",
"Хищный инстинкт":"Predator's Instinct",
"Ф. атака, макс. HP, весь урон, крит. урон, вампиризм и урон по раненым целям растут с уровнем.":"P. Attack, max HP, all damage, crit damage, lifesteal and damage to wounded targets grow with level.",
"Первая кровь":"First Blood",
"Первый удар в бою гарантированно критует и накладывает кровотечение на 4 с (20% Ф. атаки/с).":"The first strike in combat always crits and applies a bleed for 4 s (20% P. Attack/s).",
"Кровопускание":"Bloodletting",
"Повторное наложение кровотечения усиливает его: +20% урона за стак, до 4 стаков.":"Reapplying a bleed strengthens it: +20% damage per stack, up to 4 stacks.",
"Острый край":"Keen Edge",
"Критические удары накладывают кровотечение на 4 с (25% Ф. атаки в секунду); по кровоточащей цели крит обновляет кровотечение.":"Critical strikes apply a bleed for 4 s (25% P. Attack per second); against a bleeding target a crit refreshes the bleed.",
"Палач":"Executioner",
"«Гильотинный удар» добивает цели ниже 50% HP (вместо 35%); убийство ультой возвращает 25 шкалы и сокращает КД умений на 3 с.":"Guillotine Strike executes targets below 50% HP (instead of 35%); a kill with the ultimate restores 25 gauge and reduces skill cooldowns by 3 s.",
"Метка добычи длится на 40% дольше, снижает Ф. защиту цели на 20% и даёт +15% шанса крита по меченой цели.":"Prey Mark lasts 40% longer, reduces the target's P. Defense by 20% and grants +15% crit chance against the marked target.",
"Мастер засады":"Ambush Master",
"«Засада» наносит +25% урона, её КД −2 с, а после её применения следующая атака гарантированно критует.":"Ambush deals +25% damage, its CD is reduced by 2 s, and after using it the next attack always crits.",
"Кровавый гончий":"Bloodhound",
"Тики ваших кровотечений восстанавливают 1% макс. HP и дают +4 шкалы.":"Your bleed ticks restore 1% max HP and grant +4 gauge.",
"Перерезанное горло":"Slit Throat",
"Кровотечения могут критовать (с вашим шансом и силой крита).":"Bleeds can crit (using your crit chance and crit power).",
"Жажда финала":"Finisher's Hunger",
"Когда впервые за бой цель опускается ниже 35% HP, она получает метку добычи на 6 с и кровотечение на 4 с (25% Ф. атаки/с).":"When a target first drops below 35% HP in combat, it receives Prey Mark for 6 s and a bleed for 4 s (25% P. Attack/s).",
"Исчезновение":"Vanishing",
"«Теневой шаг» даёт +50% уклонения, следующая атака гарантированно критует, КД защиты −3 с.":"Shadow Step grants +50% evasion, the next attack always crits, defense CD −3 s.",
"Кровавая жажда":"Bloodthirst",
"Критические удары лечат на 2% макс. HP; всё избыточное лечение превращается в щит до 15% макс. HP.":"Critical strikes heal for 2% max HP; all overheal turns into a shield up to 15% max HP.",
"Убийство врага лечит на 10% макс. HP, даёт +20 шкалы, сокращает КД умений на 3 с и гарантирует крит следующей атаки.":"Killing an enemy heals for 10% max HP, grants +20 gauge, reduces skill cooldowns by 3 s and guarantees the next attack crits.",
"Безупречная серия":"Flawless Streak",
"Критические удары сокращают КД умений на 1.5 с; крит по меченой или кровоточащей цели дополнительно сокращает КД на 1.5 с и даёт +3 шкалы.":"Critical strikes reduce skill cooldowns by 1.5 s; a crit against a marked or bleeding target reduces cooldowns by another 1.5 s and grants +3 gauge.",
"Печать смерти":"Death Mark",
"Убийство меченой цели вызывает взрыв крови: 150% Ф. атаки по остальным врагам и метка добычи на 6 с на выживших.":"Killing a marked target triggers a blood burst: 150% P. Attack to other enemies and Prey Mark for 6 s on survivors.",
"Легенда гильдии":"Guild Legend",
"«Приговор» не снимает метку, а продлевает её на 4 с; «Гильотинный удар» мгновенно вызывает тик всех кровотечений цели.":"Sentence does not consume the mark, extending it by 4 s instead; Guillotine Strike instantly triggers a tick of all bleeds on the target.",
/* Парное владение и 2-я профессия Браулер → Гладиатор */
"Владение парными кинжалами":"Twin Dagger Mastery",
"Позволяет держать два кинжала. С двумя кинжалами скорость атаки и сила крита умножаются; все статы оружий усредняются.":"Allows wielding two daggers. With two daggers, attack speed and crit power are multiplied; all weapon stats are averaged.",
"Владение парными мечами":"Twin Sword Mastery",
"Позволяет держать два меча. С двумя мечами Ф. атака умножается, а шанс дабл-атаки растёт; все статы оружий усредняются.":"Allows wielding two swords. With two swords, P. Attack is multiplied and double-attack chance increases; all weapon stats are averaged.",
"Гладиатор":"Gladiator",
"Мастер фехтования":"Fencing Master",
"Два меча, серии ударов и двойные атаки: гладиатор живёт ради боя и не знает пощады.":"Twin swords, flurries of strikes and double attacks: the gladiator lives for battle and shows no mercy.",
"Браулер → Гладиатор":"Brawler → Gladiator",
"Клинковый вихрь":"Blade Whirlwind",
"Сокрушительный удар; по цели ниже 30% HP наносит +50% урона.":"Crushing strike; deals +50% damage to targets below 30% HP.",
"Железная стойка":"Iron Stance",
"Снижает получаемый урон на 65% на 4 с.":"Reduces damage taken by 65% for 4 s.",
"Двойной разрез":"Double Slash",
"Быстрый парный удар двумя клинками.":"A swift twin-blade strike.",
"Пробивающий выпад":"Piercing Lunge",
"Тяжёлый выпад, снижающий Ф. защиту цели на 6 с.":"Heavy lunge that reduces the target's P. Defense for 6 s.",
"Открывающий удар":"Opening Strike",
"Первый удар в бою гарантированно критует.":"The first strike in combat always crits.",
"Жажда крови":"Bloodlust",
"Убийство врага лечит на 8% макс. HP и даёт +10 шкалы.":"Killing an enemy heals for 8% max HP and grants +10 gauge.",
"Точный глаз":"Precise Eye",
"+40 к рейтингу крита и +5% к силе крита.":"+40 crit rating and +5% crit power.",
"Неумолимый натиск":"Relentless Onslaught",
"Критические удары сокращают КД умений на 1 с.":"Critical strikes reduce skill cooldowns by 1 s.",
"Казнь гладиатора":"Gladiator's Execution",
"«Клинковый вихрь» добивает цели ниже 40% HP, а убийство ультой даёт +15 шкалы и −2 с КД умений.":"Blade Whirlwind executes targets below 40% HP, and a kill with the ultimate grants +15 gauge and reduces skill cooldowns by 2 s.",
"Кровавая стойка":"Blood Stance",
"Критические удары лечат на 1.5% макс. HP; избыточное лечение превращается в щит до 10% макс. HP.":"Critical strikes heal for 1.5% max HP; overheal turns into a shield up to 10% max HP.",
"Стойка парирования":"Parry Stance",
"«Железная стойка» даёт +25% уклонения и перезаряжается на 2 с быстрее.":"Iron Stance grants +25% evasion and recharges 2 s faster.",
"Боевой запал":"Battle Fervor",
"Первый удар в бою наносит +25% урона.":"The first strike in combat deals +25% damage.",
"Инерция боя":"Combat Momentum",
"После убийства врага следующая атака гарантированно критует.":"After killing an enemy, the next attack always crits.",
"Давление":"Pressure",
"Когда впервые за бой цель опускается ниже 30% HP, она получает кровотечение на 4 с (15% Ф. атаки/с).":"When a target first drops below 30% HP in combat, it receives a bleed for 4 s (15% P. Attack/s).",
"Тактик":"Tactician",
"+8 Ф. атаки, +3% Ф. атаки и +5% шанса дабл-атаки.":"+8 P. Attack, +3% P. Attack and +5% double-attack chance.",
"Второе дыхание":"Second Wind",
"+100 HP, +5% макс. HP и +6 Ф. защиты.":"+100 HP, +5% max HP and +6 P. Defense.",
"Обеими руками":"Ambidextrous",
"+8% шанса дабл-атаки и +25 к рейтингу крита.":"+8% double-attack chance and +25 crit rating.",
"Любимец арены":"Arena Favorite",
"+4% Ф. атаки и +8% всего урона.":"+4% P. Attack and +8% all damage.",
"Чемпион арены":"Arena Champion",
"+8% Ф. атаки, +8% силы крита и +5% шанса дабл-атаки.":"+8% P. Attack, +8% crit power and +5% double-attack chance.",
"Таланты открываются на 25 уровне (после 2-й профессии)":"Talents unlock at level 25 (after 2nd profession)",
"Таланты откроются на 25 уровне (после 2-й профессии)":"Talents unlock at level 25 (after 2nd profession)",
"Таланты откроются на 25 уровне (после 2-й профессии)":"Talents unlock at level 25 (after 2nd profession)",
"Таланты нельзя менять в бою":"Talents cannot be changed in combat",
"Таланты: слот ":"Talents: slot ",
"Талант выбран: ":"Talent selected: ",
"Талант недоступен":"Talent unavailable",
"Слот таланта очищен":"Talent slot cleared",
"Слот таланта ещё закрыт":"Talent slot is still locked",
"Открыто: ":"Unlocked: ",
"Смена бесплатна":"Free to change",
"Пусто":"Empty",
"Выбрать талант":"Choose a talent",
"Слот откроется на ":"Slot unlocks at level ",
"открыт на ":"unlocks at ",
" ур. Смена талантов бесплатна.":" lv. Changing talents is free.",
"закрыто":"locked",
"в другом слоте":"in another slot",
"🎯 Выбрать 2-ю профессию":"🎯 Choose 2nd profession",
"2-я профессия: выберите ветку (выбор необратим)":"2nd profession: choose a branch (irreversible)",
"Выбор 2-й профессии":"Choose your second profession",
"2-я профессия уже выбрана":"Second profession already chosen",
"Ваша вторая профессия: ":"Your second profession: ",
"Вторая профессия этой ветки ещё в разработке — концепты описаны в GDD.":"The second profession for this branch is still in development — concepts are described in the GDD.",
"Вторая профессия уже выбрана":"Second profession already chosen",
"Вторая профессия откроется на 25 уровне":"Second profession unlocks at level 25",
"Сначала завершите квест «За порогом второй профессии»":"Complete the \"Beyond the Second Profession\" quest first",
"Эта ветка недоступна для вашей профессии":"This branch is unavailable for your profession",
"Не удалось выбрать вторую профессию":"Could not choose second profession",
"Вторая профессия выбрана: ":"Second profession chosen: ",
"Метка":"Mark",
"Добивание":"Execute",
"ниже":"below",
"крит по кровоточащим":"crit vs bleeding",
"крит по меченым":"crit vs marked",
"всегда крит":"always crit",
"крит. урон":"crit damage",
"первый удар":"first strike",
"следующая атака — крит":"next attack is a crit",
"уклонение +":"evasion +",
"Раны сжаты: −":"Wounds squeezed: −",
"Метка продлена на ":"Mark extended by ",
"КД умений −":"Skill CDs −",
"КД умения −":"Skill CD −",
"Печать смерти: взрыв крови −":"Death Mark: blood burst −",
"Кровотечения: −":"Bleeds: −",
"шкалы":"gauge",
"🎯 Метка добычи":"🎯 Prey Mark",
"💥 КРИТ! ":"💥 CRIT! ",
"/с":"/s",
" с":" s",
"по кровоточащим +":"vs bleeding +",
"по кровоточащим КД −":"vs bleeding CD −",
"тик кровотечений +":"bleed tick +",
"по метке +":"vs marked +",
"снимает метку":"consumes mark",
"КД −":"CD −",
"весь урон":"all damage",
"сила кровотечений":"bleed power",
"длит. кровотечений":"bleed duration",
"урон по целям <50% HP":"damage vs targets <50% HP",
"урон по целям <25% HP":"damage vs targets <25% HP",
"Таланты: ":"Talents: ",
"25–50 ур.":"lv. 25–50"
});
if(typeof NG_ITEMS!=='undefined')NG_ITEMS.forEach(it=>{if(it.name&&it.nameEn)RU_EN[it.name]=it.nameEn});
if(typeof ENCHANT_SCROLLS!=='undefined')Object.keys(ENCHANT_SCROLLS).forEach(k=>{const d=ENCHANT_SCROLLS[k];if(d&&d.name&&d.nameEn)RU_EN[d.name]=d.nameEn;if(d&&d.desc&&d.descEn)RU_EN[d.desc]=d.descEn});
if(typeof ENCHANT_CRYSTALS!=='undefined')Object.keys(ENCHANT_CRYSTALS).forEach(k=>{const d=ENCHANT_CRYSTALS[k];if(d&&d.name&&d.nameEn)RU_EN[d.name]=d.nameEn;if(d&&d.desc&&d.descEn)RU_EN[d.desc]=d.descEn});
if(typeof SETS!=='undefined')Object.keys(SETS).forEach(id=>{const set=SETS[id];if(set&&set.name&&set.nameEn)RU_EN[set.name]=set.nameEn});
if(typeof MATERIALS!=='undefined')Object.keys(MATERIALS).forEach(k=>{const m=MATERIALS[k];if(m&&m.name&&m.nameEn)RU_EN[m.name]=m.nameEn;if(m&&m.desc&&m.descEn)RU_EN[m.desc]=m.descEn});
if(typeof CRAFTER_RECIPES!=='undefined')CRAFTER_RECIPES.concat(JEWELER_RECIPES,ALCHEMIST_RECIPES).forEach(r=>{if(r&&r.name&&r.nameEn)RU_EN[r.name]=r.nameEn;if(r&&r.desc&&r.descEn)RU_EN[r.desc]=r.descEn});
if(typeof PLANNED_ZONES!=='undefined')PLANNED_ZONES.forEach(z=>{if(z.nameRu&&z.nameEn)RU_EN[z.nameRu]=z.nameEn;if(z.boss&&z.boss.nameRu&&z.boss.nameEn)RU_EN[z.boss.nameRu]=z.boss.nameEn});
const EN_RU={};
Object.keys(RU_EN).forEach(k=>{const v=RU_EN[k];if(!(v in EN_RU))EN_RU[v]=k});
function L(ru,en){return uiLang==='en'?en:ru}
function tr(s){
 if(typeof s!=='string'||!s)return s;
 if(uiLang==='en'){
  if(RU_EN[s])return RU_EN[s];
  if(/^✦ .* \(искл\.\)$/.test(s))return '✦ '+tr(s.slice(2,-8))+' (exc.)';
  if(/ \[Искл\.: \+20%\]$/.test(s))return tr(s.replace(/ \[Искл\.: \+20%\]$/,''))+' [Exc.: +20%]';
  return s;
 }
 if(EN_RU[s])return EN_RU[s];
 if(/^✦ .* \(exc\.\)$/.test(s))return '✦ '+tr(s.slice(2,-7))+' (искл.)';
 if(/ \[Exc\.: \+20%\]$/.test(s))return tr(s.replace(/ \[Exc\.: \+20%\]$/,''))+' [Искл.: +20%]';
 return s;
}
const I18N_ATTRS=['title','placeholder','aria-label'];
function applyI18n(root){
 root=root||document.body;if(!root||typeof document==='undefined')return;
 if(root.nodeType===3){
  const p=root.parentElement;if(!p||p.tagName==='SCRIPT'||p.tagName==='STYLE')return;
  const v=root.nodeValue;if(!v)return;
  const m=v.match(/^(\s*)([\s\S]*?)(\s*)$/);if(!m||!m[2])return;
  const out=tr(m[2]);if(out!==m[2])root.nodeValue=m[1]+out+m[3];
  return;
 }
 if(!root.querySelectorAll)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false);
 const nodes=[];let n;while(n=walk.nextNode())nodes.push(n);
 nodes.forEach(nd=>{
  const p=nd.parentElement;if(!p||p.tagName==='SCRIPT'||p.tagName==='STYLE')return;
  const v=nd.nodeValue;if(!v)return;
  const m=v.match(/^(\s*)([\s\S]*?)(\s*)$/);if(!m||!m[2])return;
  const out=tr(m[2]);if(out!==m[2])nd.nodeValue=m[1]+out+m[3];
 });
 const els=root.nodeType===1?root.querySelectorAll('*'):[];
 els.forEach(el=>{
  I18N_ATTRS.forEach(a=>{
   if(!el.hasAttribute(a))return;
   const v=el.getAttribute(a);const out=tr(v);if(out!==v)el.setAttribute(a,out);
  });
 });
}
function refreshLangUI(){
 if(typeof document==='undefined')return;
 document.documentElement.lang=uiLang;
 document.title=uiLang==='en'?'Browser RPG — Old City':'Браузерная РПГ — Старый Город';
 const label=uiLang==='en'?'EN':'RU';
 document.querySelectorAll('.lang-btn').forEach(b=>{
  b.textContent=label;
  b.title=uiLang==='en'?'Language: English (click for Русский)':'Язык: Русский (нажмите для English)';
  b.setAttribute('aria-label',b.title);
 });
}
function rerenderForLang(){
 if(typeof currentScreen==='undefined')return;
 if(typeof closeModal==='function'){
  const bd=document.getElementById('modal-backdrop');
  if(bd&&bd.style.display&&bd.style.display!=='none')closeModal();
 }
 if(typeof state==='undefined'||!state)return;
 if(currentScreen==='creation'&&typeof renderCreation==='function')renderCreation();
 if(typeof refreshLoginHint==='function')refreshLoginHint();
 if(typeof renderHeader==='function')renderHeader();
 if(typeof updateHud==='function')updateHud();
 if(typeof renderAll==='function')renderAll();
 if(currentScreen==='combat'&&typeof combat!=='undefined'&&combat){
  if(typeof renderCombatUI==='function')renderCombatUI();
  if(typeof renderCombatSkillbar==='function')renderCombatSkillbar();
  if(typeof renderFarmStrip==='function')renderFarmStrip();
  if(typeof updateCombatCast==='function')updateCombatCast();
 }
 const scr=document.getElementById('screen-'+currentScreen);
 if(scr)applyI18n(scr);
 const logBox=document.getElementById('combat-log');if(logBox)applyI18n(logBox);
}
function setLang(lang){
 if(lang!=='en'&&lang!=='ru')lang='ru';
 uiLang=lang;
 if(typeof state!=='undefined'&&state)state.lang=uiLang;
 try{localStorage.setItem(LANG_KEY,uiLang)}catch(e){}
 if(typeof state!=='undefined'&&state&&state.created&&typeof saveState==='function')saveState();
 refreshLangUI();
 if(typeof document!=='undefined')applyI18n(document.body);
 rerenderForLang();
}
function toggleLang(){setLang(uiLang==='en'?'ru':'en')}
function initLang(){
 refreshLangUI();
 if(typeof document!=='undefined')applyI18n(document.body);
 rerenderForLang();
}
if(typeof document!=='undefined'&&document.documentElement)refreshLangUI();
