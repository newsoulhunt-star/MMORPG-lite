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
"🏰 Город":"🏰 City","🍺 Таверна":"🍺 Tavern","🏪 Торговый квартал":"🏪 Trade Quarter","🛒 Лавка чудес":"🛒 Wonder Shop","🛒 Лавка":"🛒 Shop","🌲 Лес":"🌲 Forest","⚔ Арена":"⚔ Arena","🔨 Мастерская":"🔨 Workshop","⛏ Шахта":"⛏ Mine","🔥 Кузница":"🔥 Forge",
"Лес":"Forest","🌲 Тёмный Лес":"🌲 Dark Forest","Таверна":"Tavern","Торговый квартал":"Trade Quarter","Лавка":"Shop","Лавка чудес":"Wonder Shop","Мастерская":"Workshop","Арена":"Arena","Шахта":"Mine","Кузница":"Forge",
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
"Сокрушение":"Crush",
"Тяжёлый удар с повышенным шансом крита.":"Heavy strike with increased crit chance.",
"Магический снаряд":"Arcane Bolt",
"Базовая магическая атака.":"Basic magic attack.",
"Разлом":"Rift",
"Мощный магический удар.":"Powerful magic strike.",
"Тяжёлая броня":"Heavy Armor",
"Посох новичка":"Novice Staff",
"No-Grade (Low). М. атака: +12. Двуручное: скорость атаки ×0.8.":"No-Grade (Low). M. Attack: +12. Two-handed: attack speed ×0.8.",
"Посох ученика":"Apprentice Staff",
"No-Grade (Mid). М. атака: +16. Двуручное: скорость атаки ×0.8.":"No-Grade (Mid). M. Attack: +16. Two-handed: attack speed ×0.8.",
"Посох мастера":"Master Staff",
"No-Grade (Top). М. атака: +22. Двуручное: скорость атаки ×0.8.":"No-Grade (Top). M. Attack: +22. Two-handed: attack speed ×0.8.",
"Top NG посох.":"Top NG staff.",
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
"Двуручный меч новичка":"Novice Two-Handed Sword","No-Grade (Low). Ф. атака: +12. Двуручное: скорость атаки ×0.8.":"No-Grade (Low). P. Attack: +12. Two-handed: attack speed ×0.8.","Двуручный меч стражи":"Guard's Two-Handed Sword","No-Grade (Mid). Ф. атака: +16. Двуручное: скорость атаки ×0.8.":"No-Grade (Mid). P. Attack: +16. Two-handed: attack speed ×0.8.","Двуручный меч мастера":"Master's Two-Handed Sword","No-Grade (Top). Ф. атака: +22. Двуручное: скорость атаки ×0.8.":"No-Grade (Top). P. Attack: +22. Two-handed: attack speed ×0.8.",
"Кожаный капюшон":"Leather Hood","Броня головы: +2, Уворот: +3%":"Head armor: +2, Evasion: +3%","Стёганый дублет":"Padded Doublet","Броня: +3/+2, HP: +6":"Armor: +3/+2, HP: +6","Поношенные сапоги":"Worn Boots","Броня ног: +2, Уворот: +4%":"Leg armor: +2, Evasion: +4%",
/* противники */
"Тренировочное Чучело":"Training Scarecrow","Чучело":"Scarecrow","Новобранец Стражи":"Guard Recruit","Стражник":"Guard","Ловкий Головорез":"Agile Cutthroat","Головорез":"Cutthroat","Серая Крыса":"Gray Rat","Стражник-1":"Guard-1","Стражник-2":"Guard-2","Зверь":"Beast","Дикий Кабан":"Wild Boar","Серый Волк":"Gray Wolf","Бурый Медведь":"Brown Bear",
/* материалы и руда */
"Кабаний клык":"Boar Tusk","Острый клык.":"Sharp tusk.","Волчья шкура":"Wolf Pelt","Прочная шкура.":"Sturdy pelt.","Медвежий коготь":"Bear Claw","Крепкий коготь.":"Strong claw.","Кожа":"Leather","Выделанная кожа.":"Tanned leather.","Медная руда":"Copper Ore","Простая руда.":"Simple ore.","Железная руда":"Iron Ore","Прочная руда.":"Sturdy ore.","Мифриловая руда":"Mithril Ore","Редкая руда.":"Rare ore.",
/* кузница */
"Top NG двуручный меч.":"Top NG two-handed sword.","Медный шлем":"Copper Helmet","Простой шлем.":"Simple helmet.","Броня головы: +4":"Head armor: +4","Железная кираса":"Iron Cuirass","Надёжная кираса.":"Reliable cuirass.","Броня: +6/+4":"Armor: +6/+4","Железные наплечники":"Iron Shoulders","Наплечники из железа.":"Iron shoulder guards.","Броня: +3/+2":"Armor: +3/+2","Мифриловый доспех":"Mithril Armor","Прочный доспех.":"Durable armor.","Броня: +9/+7, Уворот: +4%":"Armor: +9/+7, Evasion: +4%","Мифриловые наплечники":"Mithril Shoulders","Лёгкие и прочные.":"Light and durable.","Броня: +5/+3, HP: +4":"Armor: +5/+3, HP: +4",
/* рецепты */
"Шлем Охотника":"Hunter's Helmet","Лёгкий шлем.":"Light helmet.","Броня: +4, Уворот: +5%":"Armor: +4, Evasion: +5%","Кожаные наплечники":"Leather Shoulders","Простые наплечники.":"Simple shoulder guards.","Броня: +1/+1":"Armor: +1/+1","Волчья куртка":"Wolf Jacket","Тёплая куртка.":"Warm jacket.","Броня: +4/+3":"Armor: +4/+3","Медвежьи поножи":"Bear Leggings","Крепкие поножи.":"Sturdy leg guards.","Броня ног: +5":"Leg armor: +5","Костяной браслет":"Bone Bracelet","1 гнездо.":"1 socket.","Браслет под 1 талисман.":"Bracelet for 1 talisman.","Талисман Волка":"Wolf Talisman","Талисман для браслета.":"Bracelet talisman.","Урон: +1..+2, Крит: +2%":"Damage: +1..+2, Crit: +2%","Талисман Медведя":"Bear Talisman","HP: +4, Броня: +1/+1":"HP: +4, Armor: +1/+1",
/* лавка, квесты, наёмник */
"Настойка лекаря":"Healer's Tonic","Восстанавливает 25 HP.":"Restores 25 HP.","Материал.":"Material.","Наёмник":"Mercenary","📜 Поиски Древнего свитка":"📜 Search for the Ancient Scroll","Победи любого противника.":"Defeat any enemy.","🦷 Поставка материалов":"🦷 Material Delivery","Принеси 5 клыков и 3 шкуры.":"Bring 5 tusks and 3 pelts.",
/* статический интерфейс */
"Старый Город":"Old City","Браузерная РПГ":"Browser RPG",
"Браузерная РПГ • Вход в игру":"Browser RPG • Sign in","Вход в игру":"Sign in to play","Логин":"Login","Пароль":"Password","Войти в игру":"Sign in","Тестовый режим: подойдёт любой логин и пароль":"Test mode: any login and password will work","Установить приложение":"Install app","Странник":"Wanderer",
"Создание персонажа":"Character Creation",
"Класс":"Class","Класс:":"Class:","Характеристики — свободных очков:":"Stats — free points:","Начать приключение":"Start Adventure","Площадь":"Town Square",
"🍺 Таверна «Пьяный Вепрь»":"🍺 The Drunken Boar Tavern","Знахарка Мирта":"Healer Mirta","Лечит раны бесплатно":"Heals wounds for free","💊 Лечиться бесплатно":"💊 Heal for free","Магистр Алдрик":"Magister Aldric","Хранитель библиотеки":"Library Keeper","Готово!":"Ready!","Сдать":"Turn in","Завершено.":"Completed.","В процессе":"In progress",
"🛒 Торговая лавка":"🛒 Trading Shop","Купец Ганс":"Merchant Hans","🧑‍💼 Купец Ганс":"🧑‍💼 Merchant Hans","«Покупаю и продаю! Снаряжение, материалы, настойки.»":"“I buy and sell! Equipment, materials, tonics.”","Железный меч":"Iron Sword","Кинжал":"Dagger","Секира":"Greataxe","Крепкий щит":"Sturdy Shield","Нажмите на товар.":"Tap a product.",
"🏹 Охотиться":"🏹 Hunt",
"⚔ Бойцовская Арена":"⚔ Combat Arena","⚔ Тестовый бой 2 на 2":"⚔ Test 2v2 Battle","Вы и наёмник против двух стражников":"You and a mercenary against two guards","⚔ 2 на 2":"⚔ 2v2","⚔ Напасть":"⚔ Attack",
"🔨 Мастерская Ремесленника":"🔨 Craftsman's Workshop","Мастер Борг":"Master Borg","🧔 Мастер Борг":"🧔 Master Borg","«Принёс шкуры и клыки? Сделаю крепкое снаряжение.»":"“Brought pelts and tusks? I'll make sturdy gear.”","Нажмите на рецепт.":"Tap a recipe.","⛏ Шахта":"⛏ Mine","⛏ Добыть":"⛏ Dig","🔥 Кузница":"🔥 Forge","Кузнец Дорин":"Blacksmith Dorin","🧔‍♂️ Кузнец Дорин":"🧔‍♂️ Blacksmith Dorin","«Руда — основа. Иногда выходит нечто исключительное!»":"“Ore is the foundation. Sometimes something exceptional comes out!”",
"Инвентарь":"Inventory","Характеристики":"Stats","Умения":"Skills","Оружие":"Weapon","Нижние":"Lower","Серьга":"Earring","Кольцо":"Ring","Щит":"Shield","Короткий меч":"Short Sword","Рубаха":"Shirt","Штаны":"Pants","Капюшон":"Hood","Ожерелье":"Necklace","Снаряж.":"Gear","Материалы":"Materials","Квесты":"Quests","Рюкзак пуст.":"Backpack is empty.","Нажмите на предмет.":"Tap an item.","Ур.":"Lv.","Опыт:":"XP:","Свободных очков:":"Free points:","Нажмите на характеристику, чтобы посмотреть подробности.":"Tap a stat to view details.","Сохранить":"Save","Итоговые параметры":"Final Stats","• Очки умений:":"• Skill points:","⚔ Очередь умений (автобой) — нажмите слот":"⚔ Skill Queue (auto-battle) — tap a slot","пусто":"empty","Активные":"Active Skills","Пассивные":"Passive Skills","МАКС":"MAX","ВЫ":"YOU","ПРОТИВНИК":"ENEMY","📜 Лог боя":"📜 Battle Log","🏳 Покинуть бой":"🏳 Leave Battle",
"Навык «Добыча руды»:":"Skill “Mining”:","Навык «Кузнец»:":"Skill “Blacksmith”:","• Шанс искл.:":"• Exceptional chance:","Любой логин":"Any login","Любой пароль":"Any password","Персонаж":"Character","Сбросить прогресс (тест)":"Reset progress (test)","Вернуться в город":"Return to city","Звук":"Sound","Полный экран":"Fullscreen","Показать или скрыть лог боя":"Show or hide battle log",
/* динамические фразы без параметров */
"осталось":"left","закрыто":"locked","✓ активно":"✓ active","Пассив":"Passive","Актив":"Active","Закрыто":"Locked","Закрыть":"Close","Отмена":"Cancel","Назад":"Back","Да, выбросить":"Yes, discard","Исключительный":"Exceptional","🔮 Открыть гнёзда":"🔮 Open sockets","Снять":"Unequip","Использовать":"Use","В браслете":"In bracelet","Вставить в браслет":"Insert into bracelet","Надеть и открыть":"Equip and open","Надеть":"Equip","Выбросить":"Discard","Выбросить всё":"Discard all","Вставлен в браслет":"Inserted into bracelet","Нет квестовых предметов.":"No quest items.","Квестовый предмет (нельзя продать)":"Quest item (cannot be sold)","Древний свиток рун":"Ancient Rune Scroll","Отнесите Магистру Алдрику.":"Take it to Magister Aldric.","Талисман в браслете — сначала извлеките":"Talisman is in the bracelet — remove it first","Талисман извлечён":"Talisman removed","Выберите талисман:":"Choose a talisman:","Выбор талисмана":"Choose talisman","Талисман вставлен":"Talisman inserted","Уже вставлен":"Already inserted","Нет свободных талисманов":"No free talismans","Нет браслета":"No bracelet","Браслет полон":"Bracelet is full","Уже вставлен":"Already inserted","Нажмите на товар.":"Tap a product.","Нажмите на товар.":"Tap a product.","Нажмите на рецепт.":"Tap a recipe.",
"Нажмите на предмет.":"Tap an item.","Нажмите на товар.":"Tap a product.","Рюкзак пуст.":"Backpack is empty.","Нажмите на рецепт.":"Tap a recipe.",
"Недостаточно кредитов":"Not enough credits","Недостаточно руды":"Not enough ore","Недостаточно материалов":"Not enough materials","Условия не выполнены":"Conditions not met","Вы полностью здоровы":"You are fully healed","Нельзя надеть":"Cannot equip","Талисман вставляется в браслет":"Talismans are inserted into a bracelet","Выберите класс":"Choose a class","Максимальный уровень":"Maximum level","Нет очков умений":"No skill points","Сначала завершите бой":"Finish the battle first","Сначала вернитесь назад или в город":"Go back or return to the city first","Сначала вернитесь в город":"Return to the city first","Сначала снимите двуручное оружие":"Unequip the two-handed weapon first","Двуручное оружие — второй слот заблокирован":"Two-handed weapon — off-hand slot blocked","Бой уже идёт":"Battle already in progress","У вас 0 HP. Обратитесь к знахарке":"You have 0 HP. Visit the healer","У вас 0 HP":"You have 0 HP","Вы покинули бой":"You left the battle","Квест выполнен!":"Quest completed!","Сбросить прогресс?":"Reset progress?","Выбросить предмет?":"Discard item?","Выбросить материал?":"Discard material?","Выбросить квестовый предмет?":"Discard quest item?","Вы погибли":"You died","Выберите способ воскрешения.":"Choose how to revive.","Воскрешение в городе. Потеряно":"Revived in town. Lost","Воскрешение за 100 кр.":"Revived for 100 cr.","✨ Исключительный предмет!":"✨ Exceptional Item!","Текущее значение":"Current value","За 1 очко":"Per point","Пороги (считаются по итоговому значению, бонусы суммируются):":"Breakpoints (based on the final value, bonuses stack):","Продано":"Sold","Куплено":"Purchased","Создано":"Created","Добыто":"Mined","Выброшено":"Discarded","Использовано":"Used","Награда":"Reward","Цена":"Price","Опыт":"XP","Крит":"Crit","Вампиризм":"Lifesteal","Блок":"Block","Урон":"Damage","Требуемый навык":"Required skill","Шанс искл.":"Exceptional chance","Навык «Добыча руды»":"Skill “Mining”","Навык «Кузнец»":"Skill “Blacksmith”","Нужен навык добычи ур.":"Mining skill required: Lv.","Нужен навык кузнеца ур.":"Blacksmith skill required: Lv.","Нужен ур.":"Requires Lv.","Добыча...":"Mining...","Серия":"Streak","непрерывная охота":"continuous hunt","Вход выполнен":"Signed in","Добро пожаловать":"Welcome","Прогресс сброшен. Можно войти заново.":"Progress reset. You can sign in again.","Звук включён":"Sound on","Звук выключен":"Sound off","Босс восстанавливается":"Boss is recovering","Новый противник появляется...":"A new enemy appears...","Босс восстанет через 10 секунд.":"Boss returns in 10 seconds.","Мало здоровья! Покиньте бой или рискните...":"Low health! Leave the battle or risk it...","Новый противник":"New enemy","Серия охоты":"Hunt streak","Бой начался!":"Battle started!","Противник":"Enemy","Победа!":"Victory!","Вы пали!":"You have fallen!","КРИТ!":"CRIT!","блокировал":"blocked","Нет живых противников.":"No living enemies.","Квестовый предмет выброшен":"Quest item discarded","Талисман в браслете":"Talisman in bracelet","Продать":"Sell","Продать 1":"Sell 1","Продать всё":"Sell all","В наличии":"In stock","Скорость":"Speed","Скорость атаки":"Attack speed","Гнёзд под талисманы":"Talisman sockets","Двуручное — блокирует второй слот":"Two-handed — blocks the off-hand slot","Слот":"Slot","нажмите, чтобы настроить":"tap to configure","Очистить слот":"Clear slot","Выберите умение для слота":"Choose a skill for slot","В автобою сначала применяются готовые умения из очереди, базовая атака — когда остальные недоступны.":"Auto-battle uses ready skills from the queue first; the basic attack is used when the others are unavailable.",
/* подписи итоговых параметров */
"Атака":"Attack","Ф. атака (pAtk)":"P. Attack (pAtk)","М. атака (mAtk)":"M. Attack (mAtk)","Шанс крита":"Crit Chance","Сила крита":"Crit Power","Ф. пробивание":"P. Penetration","М. пробивание":"M. Penetration","Мощн. физ. умений":"Phys. Skill Power","Мощн. маг. умений":"Magic Skill Power","Дабл-атака (физ.)":"Double Attack (phys.)","Двойной каст (маг.)":"Double Cast (magic)","Защита и здоровье":"Defense and Health","Здоровье":"Health","Регенерация":"Regeneration","Ф. защита":"P. Defense","М. защита":"M. Defense","Снижение урона":"Damage Reduction","Сопрот. криту":"Crit Resist","Эффект лечения":"Healing Effect","Длит. баффов":"Buff Duration","Эффект баффов":"Buff Effect","Сопрот. дебаффам":"Debuff Resist","Скорость и прочее":"Speed and Misc","Скор. атаки":"Attack Speed","Скор. каста":"Cast Speed","Сниж. КД физ. умений":"Phys. Skill Cooldown","Сниж. КД маг. умений":"Magic Skill Cooldown","Шанс дропа":"Drop Chance","Шанс заточки":"Enchant Chance",
/* единицы */
"рейт.":"rating","резист":"resist","HP/с":"HP/s","с":"s","0.0с":"0.0s","кр.":"cr.","стат":"stats","умений":"skills","эффект":"effect","закрыто":"locked"
};
Object.assign(RU_EN,{
"Кровотечение":"Bleed",
"Яд":"Poison",
"Горение":"Burn",
"Готово":"Ready",
"Активно":"Active",
"Автозелья":"Auto Potions",
"выкл.":"off",
"Пассивные (выберите 3)":"Passive (choose 3)",
"Слот пассивки ":"Passive slot ",
"Выберите пассивное умение для слота ":"Choose a passive skill for slot ",
"Работают только выбранные пассивки (слотов: ":"Only selected passives take effect (slots: ",
"уже в другом слоте":"already in another slot",
"Сначала откройте умение":"Unlock the skill first",
"Пассивка: ":"Passive: ",
"Слот пассивки очищен":"Passive slot cleared",
"Нет открытых пассивных умений":"No unlocked passive skills",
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
"Двойное владение оружием":"Dual Wield",
"Позволяет держать одноручное оружие в обеих руках: урон, крит и скорость атаки — среднее двух оружий.":"Allows holding one-handed weapons in both hands: damage, crit and attack speed are averaged between both weapons.",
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
"Шкура альфа-волка":"Alpha Wolf Pelt",
"Шкура вожака стаи.":"Pelt of the pack leader.",
"Крысиный альфа-клык":"Alpha Rat Fang",
"Коллекционный трофей элитной крысы.":"Collectible trophy of an elite rat.",
"Трофейный кабаний клык":"Trophy Boar Tusk",
"Коллекционный трофей элитного кабана.":"Collectible trophy of an elite boar.",
"Серебряная шкура волка":"Silver Wolf Pelt",
"Коллекционный трофей элитного волка.":"Collectible trophy of an elite wolf.",
"Медвежий коготь-трофей":"Bear Trophy Claw",
"Коллекционный трофей элитного медведя.":"Collectible trophy of an elite bear.",
"🏹 Первая охота":"🏹 First Hunt",
"Победи любого зверя в Тёмном лесу.":"Defeat any beast in the Dark Forest.",
"🐾 Следы в лесу":"🐾 Forest Tracks",
"Победи Серого Волка в Тёмном лесу.":"Defeat the Gray Wolf in the Dark Forest.",
"🐻 Медвежья тропа":"🐻 Bear Trail",
"Победи Бурого Медведя в Тёмном лесу.":"Defeat the Brown Bear in the Dark Forest.",
"🐺 Покоритель Альфа-волка":"🐺 Alpha Wolf Tamer",
"Победи Альфа-волка в Тёмном лесу.":"Defeat the Alpha Wolf in the Dark Forest.",
"✉️ Письмо мастера":"✉️ Master's Letter",
"Достигните 10 уровня и прочтите письмо мастера.":"Reach level 10 and read the master's letter.",
"Элитный ":"Elite ",
"Редкий элитный противник!":"Rare elite enemy!",
"Фарм ниже уровня: опыт и лут не начисляются":"Farming below level: no XP or loot",
"Фарм ниже уровня: опыт и лут ×0.5":"Farming below level: XP and loot ×0.5",
"Штраф фарма: опыт и лут не начислены":"Farm penalty: no XP or loot awarded",
"Штраф фарма: опыт и лут ×0.5":"Farm penalty: XP and loot ×0.5",
"штраф: без опыта/лута":"penalty: no XP/loot",
"штраф ×0.5":"penalty ×0.5",
"Цель: любой зверь в Тёмном лесу":"Target: any beast in the Dark Forest",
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
"Нажмите, чтобы отразить вой":"Tap to reflect the howl",
"🐺 БОСС":"🐺 BOSS",
});
/* NG-каталог и сеты: RU-имя → EN-имя (до построения EN_RU) */
if(typeof NG_ITEMS!=='undefined')NG_ITEMS.forEach(it=>{if(it.name&&it.nameEn)RU_EN[it.name]=it.nameEn});
if(typeof SETS!=='undefined')Object.keys(SETS).forEach(id=>{const set=SETS[id];if(set&&set.name&&set.nameEn)RU_EN[set.name]=set.nameEn});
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
