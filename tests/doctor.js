/* Быстрые проверки инвариантов репозитория: оболочка/SW, тесты, карта --changed, символы, ссылки docs. */
const fs = require('fs');
const path = require('path');
const { ROOT, getAppScripts, readAppFile } = require('./lib/app-files');
const { TESTS, mapChangedToTests } = require('./lib/test-map');
const { generateSymbols } = require('../scripts/gen-symbols');

const REQUIRED_DOCS = [
  'AGENTS.md', 'TASKS.md', 'tests/README.md', 'docs/README.md', 'docs/gdd.md',
  'docs/changelog.md', 'docs/symbols.md', 'docs/tasks-archive.md', 'docs/changelog-archive.md',
];

function fileExists(root, rel) {
  return fs.existsSync(path.join(root, rel));
}

function stripQuery(p) {
  return p.split('?')[0];
}

function runDoctor(options) {
  options = options || {};
  const root = options.root || ROOT;
  const failures = [];
  let checks = 0;
  const check = (cond, msg) => { checks++; if (!cond) failures.push(msg); };
  const read = rel => readAppFile(rel, root);

  /* 1. index.html: скрипты, порядок, версии. */
  const html = read('index.html');
  const scripts = getAppScripts(root);
  check(scripts.length > 0, 'index.html: не найдено локальных <script src="./...">');
  check(new Set(scripts).size === scripts.length, 'index.html: есть дублирующиеся <script src>');
  for (const f of scripts) {
    check(fileExists(root, f), 'index.html: файл скрипта не найден: ' + f);
    check(/^[^?]+$/.test(f), 'index.html: скрипт с query в getAppScripts: ' + f);
  }
  const rawScripts = [...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m => m[1]);
  for (const raw of rawScripts) {
    const q = raw.includes('?') ? raw.slice(raw.indexOf('?')) : '';
    check(!q || /^\?v=\d+$/.test(q), 'index.html: некорректная версия у скрипта: ' + raw);
  }
  const groupRank = f => {
    if (f === 'data.js') return 0;
    if (f.startsWith('data/')) return 1;
    if (f.startsWith('i18n/')) return 2;
    if (f.startsWith('state/')) return 3;
    if (f.startsWith('sound/')) return 4;
    if (f.startsWith('combat/')) return 5;
    if (f.startsWith('ui/')) return 6;
    if (f.startsWith('game/')) return 7;
    return 99;
  };
  for (let i = 1; i < scripts.length; i++) {
    check(groupRank(scripts[i - 1]) <= groupRank(scripts[i]),
      'index.html: нарушен порядок групп скриптов: ' + scripts[i - 1] + ' → ' + scripts[i]);
  }
  const stateFiles = scripts.filter(f => f.startsWith('state/'));
  check(stateFiles[stateFiles.length - 1] === 'state/init.js', 'index.html: state/init.js должен быть последним в state/*');
  check(scripts[scripts.length - 1] === 'game/pwa.js', 'index.html: game/pwa.js должен быть последним скриптом');
  const styleHref = (html.match(/<link rel="stylesheet" href="\.\/([^"]+)"/) || [])[1] || '';
  check(styleHref.startsWith('style.css'), 'index.html: не найдена таблица ./style.css');
  check(!styleHref.includes('?') || /^\?v=\d+$/.test(styleHref.slice(styleHref.indexOf('?'))), 'index.html: некорректная версия style.css');

  /* 2. sw.js: SW_SHELL синхронен с index.html, SW_CACHE — с tests/pwa.js. */
  const sw = read('sw.js');
  const cacheMatch = sw.match(/const SW_CACHE='([^']+)'/);
  check(!!cacheMatch, 'sw.js: не найден SW_CACHE');
  const shellBlock = sw.match(/const SW_SHELL=\[([\s\S]*?)\];/);
  check(!!shellBlock, 'sw.js: не найден SW_SHELL');
  const shell = shellBlock ? [...shellBlock[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
  check(shell.length > 0 && shell.every(p => p === './' || p.startsWith('./')), 'sw.js: все пути SW_SHELL должны начинаться с ./');
  check(shell.every(p => p.startsWith('./') || p === './'), 'sw.js: путь SW_SHELL без ./');
  for (const p of shell) {
    if (p === './') continue;
    const rel = stripQuery(p).replace(/^\.\//, '');
    check(fileExists(root, rel), 'sw.js: файл SW_SHELL не найден: ' + p);
  }
  const shellScripts = shell.filter(p => stripQuery(p).endsWith('.js'));
  const indexScripts = rawScripts.map(s => './' + s);
  check(shellScripts.length === indexScripts.length &&
    shellScripts.every((s, i) => s === indexScripts[i]),
    'sw.js: список/порядок/версии скриптов SW_SHELL не совпадают с index.html');
  check(shell.includes('./' + styleHref), 'sw.js: style.css с версией из index.html отсутствует в SW_SHELL');
  const pwa = read('tests/pwa.js');
  const pwaCache = (pwa.match(/assert\(name==='([^']+)'/) || [])[1];
  check(!!cacheMatch && pwaCache === cacheMatch[1], 'sw.js: SW_CACHE не синхронен с tests/pwa.js');
  check(!!cacheMatch && /^old-city-shell-v\d+$/.test(cacheMatch[1]), 'sw.js: неожиданный формат SW_CACHE');

  /* 3. Тесты и карта --changed. */
  check(Array.isArray(TESTS) && TESTS.length > 0, 'test-map.js: пустой список TESTS');
  check(new Set(TESTS).size === TESTS.length, 'test-map.js: дубли в TESTS');
  for (const t of TESTS) check(fileExists(root, 'tests/' + t), 'test-map.js: файл теста не найден: tests/' + t);
  const testFiles = fs.readdirSync(path.join(root, 'tests'))
    .filter(f => f.endsWith('.js') && !['run-all.js', 'check-syntax.js', 'doctor.js'].includes(f))
    .sort();
  check(testFiles.every(f => TESTS.includes(f)), 'test-map.js: не все тесты добавлены в TESTS: ' +
    testFiles.filter(f => !TESTS.includes(f)).join(', '));
  const readmeTests = read('tests/README.md');
  for (const t of TESTS) check(readmeTests.includes(t), 'tests/README.md: нет теста в карте: ' + t);
  const sourceFiles = scripts.concat(['style.css', 'sw.js', 'manifest.json']);
  for (const f of sourceFiles) {
    const mapped = mapChangedToTests([f]);
    const list = mapped.all ? ['*'] : mapped.list;
    check(list.length > 0, 'test-map.js: нет релевантных тестов для ' + f);
  }
  const docMapped = mapChangedToTests(['docs/gdd.md', 'AGENTS.md', 'README.txt']);
  check(!docMapped.all && docMapped.list.length === 0, 'test-map.js: документация не должна запускать тесты');

  /* 4. Автогенерируемая карта символов. */
  const symbols = generateSymbols(root);
  const symbolsPath = path.join(root, 'docs/symbols.md');
  check(fs.existsSync(symbolsPath) && fs.readFileSync(symbolsPath, 'utf8') === symbols.text,
    'docs/symbols.md устарел — запустите npm run symbols');
  check(symbols.duplicates.length === 0, 'дубли верхнеуровневых имён: ' +
    symbols.duplicates.map(([n, list]) => n + ' (' + list.map(x => x.file).join(', ') + ')').join('; '));

  /* 5. Документация: наличие и относительные ссылки. */
  for (const d of REQUIRED_DOCS) check(fileExists(root, d), 'docs: файл не найден: ' + d);
  const linkedDocs = REQUIRED_DOCS.filter(d => fileExists(root, d));
  for (const d of linkedDocs) {
    const text = fs.readFileSync(path.join(root, d), 'utf8');
    const linkRe = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m;
    while ((m = linkRe.exec(text))) {
      let target = m[1].replace(/^<|>$/g, '');
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      target = target.split('#')[0];
      if (!target) continue;
      const resolved = path.resolve(path.dirname(path.join(root, d)), decodeURI(target));
      check(fs.existsSync(resolved), d + ': битая ссылка: ' + m[1]);
    }
  }

  if (!options.quiet) {
    if (!failures.length) console.log('PASS  инварианты (' + checks + ' проверок)');
    else failures.forEach(f => console.log('FAIL  ' + f));
  }
  return { failed: failures.length, checks, failures };
}

if (require.main === module) {
  const res = runDoctor();
  process.exit(res.failed ? 1 : 0);
}

module.exports = { runDoctor };
