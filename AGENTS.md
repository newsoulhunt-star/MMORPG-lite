# AGENTS

## Быстрый старт

- Полная проверка — один `npm test` в конце задачи (~45–65 с: инварианты + 44 синтаксические проверки + 24 теста в пуле из 4 воркеров). Во время отладки: `npm run test:changed` (по `git status` подбирает релевантные тесты; `.md`/`.txt`/`docs/` игнорирует), `node tests/run-all.js --filter=lang,enchant`, `node tests/run-all.js --changed`, точечный `node tests/<файл>.js`; список — `node tests/run-all.js --list`.
- Быстрые проверки: `npm run doctor` (инварианты оболочки/PWA/карты тестов/ссылок/символов), `npm run check` (синтаксис + doctor), `npm run symbols` (перегенерировать `docs/symbols.md` после добавления/переименования верхнеуровневых функций).
- Файлы читать точечно (`grep`, `read` с `offset`/`limit`): искать нужную функцию через `docs/symbols.md` (`grep '\`имя\`' docs/symbols.md`), затем `grep -n 'function имя' <файл>`. Крупнейшие модули: `ui/codex.js` (~675), `state/items.js` (~528), `state/describe.js` (~501), `combat/core.js` (~460), `data.js` (~400), `state/derived.js` (~400), `sound/combat-fx.js` (~383), `data/mobs.js` (~370), `combat/offline.js` (~350), остальные ≤320 строк.
- Большую задачу разбивать на логические шаги; после каждого шага проверять синтаксис/точечный тест. Карта тестов и правила jsdom — `tests/README.md`; новый тест добавлять в `tests/lib/test-map.js` (`TESTS` + при необходимости карта файла).

## Карта файлов

- `data.js` — общие константы: `XP_TABLE`, статы/пороги, классы, профессии, архетипы, слоты, город, типы оружия/броней, заточка/офлайн-фарм.
- `data/items.js` — каталог NG–A (150 предметов, 15 сетов), мистические предметы, стартовые наборы, материалы, цены/шансы, рецепты, лавка/свитки.
- `data/mobs.js` — арена, 13 зон `HUNT_ZONES` + 4 `PLANNED_ZONES`, Top-дропы, свитки/награды.
- `data/quests.js` — 69 квестов (`story*`, `scroll`, зонные/повторяемые), награды/цели, `goal.count` и цели `spent_stats`/`arena_wins`/`enchant`/`skill_level`.
- `data/dialogues.js` — НПС крафта/лавок, `ZONE_NPCS`, наёмник.
- `i18n/` — `base.js` (язык при старте, базовый `RU_EN`, статы/классы/слоты), `zones.js` (зоны 11–30), `late.js` (31–50, вторые профессии), `core.js` (динамические переводы, `L()`, `tr()`, `applyI18n()`, переключение языка).
- `state/` — `core.js` (классы/профессии, дефолты, `loadState`/`saveState`), `items.js` (статы/грейды/иконки/сортировка, заточка, `normalizeItem`), `validate.js` (`validateState` и миграции), `derived.js` (сеты, `calcDerivedStats`, парное владение, тайминги, опыт), `describe.js` (описания/тултипы/цена/исключительные предметы), `init.js` (`let state=loadState(); validateState();` и runtime-переменные; грузится после `derived.js`/`describe.js`).
- `sound/` — `audio.js` (WebAudio-эффекты, музыка входа `loginmusic.ogg` и города `maintownmusic.ogg`, mute и громкости `old_city_volumes`, выбор боевого звука), `combat-fx.js` (боевые анимации, импакты, цифры урона, кэш геометрии).
- `combat/` — `core.js` (бойцы, урон/лечение, щиты, метки, DoT/дебаффы), `abilities.js` (автозелья, ульта/защита, дроп-билдеры), `start.js` (старт боя/2v2, rAF-тики), `cast.js` (скиллбар, каст-бар, очередь, КД), `strike.js` (базовая атака, `resolveStrike`, дроп), `offline.js` (`simulateOfflineFarm`), `end.js` (победа/поражение/воскрешение/лог), `boss.js` (босс-механики, HUD боя, геометрия), `battle-map.js` (интерактивная canvas-арена: токены, движение, дальности, снаряды, АВТО/РУЧН).
- `ui/` — `feedback.js` (toast, модальные окна, настройки/громкости, `formatShortGold`/`formatFullGold`, Escape/backdrop, fullscreen), `hud.js` (HUD, создание, модалки статов/умений), `inventory.js` (надетое/инвентарь/продажа/талисманы), `doll.js` (кукла, вкладка инвентаря, расходники), `screens.js` (шапка, город, маркеры/трекер, таверна, NPC-чипы/модалка, зонные квесты), `trade.js` (торговля/лавка, материалы, крафт/шахта/арена/охота), `character.js` (статы/умения/очередь/таланты/автозелья), `enchant.js` (модалка заточки и `renderCharacter`), `offline.js` (отчёт офлайн-фарма и `renderAll`), `codex.js` (справочник: 207 предметов, монстры, классы/таланты).
- `game/` — `nav.js` (навигация/экраны, HUD-действия, `confirmCreation`), `skills.js` (умения), `quests.js` (квесты/награды), `economy.js` (лечение/лавка/заточка/шахта/крафт), `actions.js` (офферы, зоны/НПС, очередь, таланты, автозелья), `session.js` (сплэш, музыка, переход, вход/сброс, офлайн-расчёт, реген КД, init в конце файла), `pwa.js` (установка PWA/standalone).
- `index.html`, `style.css`, `sw.js`, `manifest.json`, `icon-*.png`, `icons/`, `splash-bg.webp`, `login-bg.webp`, `loginmusic.ogg`, `maintownmusic.ogg` — оболочка/PWA и ассеты. Порядок `<script src>` в `index.html` — единственный источник истины; `SW_SHELL` в `sw.js` синхронен с ним (включая `?v=N`), `SW_CACHE` — с `tests/pwa.js`.
- `tests/` — `run-all.js` (раннер), `lib/test-worker.js` (постоянный воркер), `lib/test-map.js` (`TESTS` + карта `--changed`), `lib/harness.js` (`mountGame`, `closeAllGames`), `lib/app-files.js` (`getAppScripts`, `readAppFile`, `readGroup`), `doctor.js`, 23 jsdom-сценария + `pwa.js`; карта — `tests/README.md`.
- `scripts/gen-symbols.js` — генератор `docs/symbols.md` (индекс верхнеуровневых символов; проверяется doctor).
- `docs/gdd.md` — живой GDD (Summary + разделы 1–4, §5 — ссылка на историю); `docs/README.md` — маршрутизатор чтения; `docs/symbols.md` — карта символов; `docs/changelog.md` + `docs/changelog-archive.md` — свежий лог и архив; `TASKS.md` + `docs/tasks-archive.md` — очередь/последние 5 задач и архив 1–39.

## Документация: как читать и обновлять

- В начале сессии прочитать Summary `docs/gdd.md` (первые ~25 строк) и открыть только нужные разделы через `grep -n '^###' docs/gdd.md`; для поиска функции — `docs/symbols.md`. GDD — единственная истина по текущим числам/механике.
- После задачи: обновить затронутые разделы GDD (если менялись механика/баланс/контент/структура), дописать краткий итог в конец `docs/changelog.md`, обновить `TASKS.md` (активная задача в «Очереди» → после выполнения краткий итог в «Выполненные»). `npm run doctor` проверит актуальность `docs/symbols.md` и ссылок; после правок JS при необходимости `npm run symbols`.
- `AGENTS.md` хранит только процесс, карту файлов и инварианты; не дублировать сюда механику и волатильные списки версий.

## Инварианты

- Скрипты классические (без сборщика/модулей), общий глобальный скоуп; порядок загрузки задаёт только `index.html`: `data.js` → `data/*` → `i18n/*` → `state/*` (`state/init.js` последним) → `sound/*` → `combat/*` → `ui/*` → `game/*` (`game/pwa.js` последним). Код при загрузке (`state/init.js`, init в конце `game/session.js`) — после используемых деклараций.
- При добавлении/разбиении модуля: обновить `<script src>` в `index.html` и `SW_SHELL` в `sw.js`, поднять `SW_CACHE` в `sw.js` синхронно с `tests/pwa.js`; изменённым скриптам/`style.css` поднять/задать `?v=N` в `index.html` и `SW_SHELL` (doctor сверяет точное совпадение). Список скриптов в тестах не дублировать — он читается из `index.html` через `tests/lib/app-files.js`.
- Новый тест добавлять в `tests/lib/test-map.js` (`TESTS`, при необходимости `FILE_TESTS`/карта) и в таблицу `tests/README.md`; doctor проверяет совпадение списка, файлов и покрытия карты.
- Новые тексты/подсказки — сразу RU и EN (без кириллицы на EN-экранах), данные — парами `*Ru`/`*En` или через `RU_EN`.
- Бой и HUD без прокрутки; вертикальный скролл — только инвентарь/лог; не ломать компактную вёрстку.
- Сейв: менять формат только с миграцией в `validateState`; при несовместимости поднимать `SAVE_VERSION` (сейчас 11) и описывать миграцию. Новые поля нормализовать для старых сейвов.
- Правки точечные, в стиле окружающего кода; не трогать чужие незакоммиченные изменения, если они не часть задачи.

## Порядок работы над задачей

1. Найти затронутые файлы/тесты (`AGENTS.md`, `tests/README.md`, `docs/symbols.md`); читать только нужные фрагменты; быстрая проверка — `npm run test:changed`, `--filter` или точечный тест.
2. Послойно: `data/` и `state/` → `combat/` и `game/` → `ui/`/`index.html`/`style.css`/`i18n/` → тесты.
3. Обновить `docs/gdd.md` (затронутые разделы), `docs/changelog.md`, `TASKS.md`.
4. Один `npm test`; при падении исправить и повторить.
5. После зелёного теста: `git status --short` → `git add` только файлы задачи → `git commit` (`feat:/fix:/docs: краткое описание`) → `git push` → убедиться, что `git status --short` пуст, а `origin/main` содержит коммит.
