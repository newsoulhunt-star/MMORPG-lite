/* Прогон регрессионных проверок: синтаксис исходников + jsdom-тесты + симулятор. */
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT: root, getCheckScripts } = require('./lib/app-files');

/* Тяжёлые сценарии запускаются первыми, чтобы не удлинять хвост параллельного прогона. */
const tests = [
  'sim-fast.js',
  'test-phase2.js',
  'test-zones30.js',
  'test-second-profession.js',
  'test-phase1.js',
  'test-lang.js',
  'test-catalog.js',
  'test-offline-farm.js',
  'test-task1.js',
  'test-final.js',
  'test-auth2.js',
  'test-progression.js',
  'test-zones50.js',
  'test-combat-layout.js',
  'test-enchant.js',
  'test-mystic.js',
  'test-item-card.js',
  'test-codex.js',
  'test-modal-reset.js',
  'hud-nick.js',
  'pwa.js'
];

/* Карта «изменённый исходник → релевантные проверки» для быстрого прогона `--changed`. */
const UI_TESTS = tests.filter(t => t !== 'sim-fast.js' && t !== 'pwa.js');
const COMBAT_TESTS = [
  'sim-fast.js', 'test-combat-layout.js', 'test-enchant.js', 'test-modal-reset.js',
  'test-offline-farm.js', 'test-phase1.js', 'test-phase2.js', 'test-progression.js',
  'test-second-profession.js', 'test-zones30.js', 'test-zones50.js'
];
const I18N_TESTS = [
  'test-lang.js', 'test-auth2.js', 'test-catalog.js', 'test-codex.js', 'test-enchant.js', 'test-final.js', 'test-item-card.js', 'test-offline-farm.js',
  'test-phase1.js', 'test-phase2.js', 'test-second-profession.js', 'test-task1.js',
  'test-zones30.js', 'test-zones50.js'
];
const GAME_TESTS = UI_TESTS.filter(t => t !== 'hud-nick.js' && t !== 'test-lang.js');

function mapChangedToTests(files) {
  const picked = new Set();
  const add = list => list.forEach(t => { if (tests.includes(t)) picked.add(t); });
  for (const file of files) {
    if (file.endsWith('.md')) continue;
    if (file === 'tests/run-all.js' || file.startsWith('tests/lib/')) return { all: true, reason: file };
    if (file === 'tests/check-syntax.js' || file === 'package.json') continue;
    if (file.startsWith('tests/')) {
      const name = file.slice('tests/'.length);
      if (tests.includes(name)) picked.add(name);
      else return { all: true, reason: file };
      continue;
    }
    if (file === 'data.js' || file.startsWith('data/') || file === 'index.html' ||
        file === 'state/core.js' || file === 'state/validate.js' || file === 'state/init.js' ||
        file === 'state/items.js' || file === 'state/derived.js') {
      return { all: true, reason: file };
    }
    if (file === 'state/describe.js') {
      add(['hud-nick.js', 'test-catalog.js', 'test-enchant.js', 'test-final.js', 'test-item-card.js', 'test-lang.js', 'test-modal-reset.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js']);
      continue;
    }
    if (file.startsWith('combat/')) { add(COMBAT_TESTS); continue; }
    if (file.startsWith('ui/')) { add(UI_TESTS); continue; }
    if (file === 'game/pwa.js' || file === 'sw.js' || file === 'manifest.json' || file.startsWith('icons/')) {
      add(['pwa.js']);
      continue;
    }
    if (file.startsWith('game/')) { add(GAME_TESTS); continue; }
    if (file.startsWith('i18n/')) { add(I18N_TESTS); continue; }
    if (file === 'sound.js') { add(['test-auth2.js', 'test-item-card.js', 'test-modal-reset.js']); continue; }
    if (file === 'style.css') { add(['hud-nick.js', 'test-auth2.js', 'test-combat-layout.js', 'test-final.js', 'test-item-card.js', 'test-lang.js', 'test-phase2.js', 'test-task1.js']); continue; }
    return { all: true, reason: file };
  }
  return { list: tests.filter(t => picked.has(t)) };
}

function getChangedFiles() {
  try {
    const out = execFileSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' });
    return out.split('\n').filter(Boolean).map(line => {
      let file = line.slice(3).trim();
      if (file.includes(' -> ')) file = file.split(' -> ').pop();
      if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
      return file;
    });
  } catch (err) {
    return null;
  }
}

const args = process.argv.slice(2);
if (args.includes('--list')) {
  tests.forEach(t => console.log(t));
  process.exit(0);
}
const filterArg = args.find(a => a.startsWith('--filter='));
const filters = filterArg
  ? filterArg.slice('--filter='.length).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
  : [];
const concArg = args.find(a => a.startsWith('--concurrency='));
const CONCURRENCY = Math.max(1, Math.min(
  Number(concArg ? concArg.slice('--concurrency='.length) : process.env.TEST_CONCURRENCY) || 4,
  8
));
const TIMEOUT_MS = 180000;
let failed = 0;

function runTest(rel) {
  return new Promise(resolve => {
    const started = Date.now();
    const child = spawn(process.execPath, [rel], { cwd: root });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, TIMEOUT_MS);
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    child.on('error', err => {
      clearTimeout(timer);
      resolve({ rel, code: 1, output: String(err), ms: Date.now() - started });
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ rel, code: timedOut ? null : code, output, ms: Date.now() - started });
    });
  });
}

function report(r) {
  const sec = (r.ms / 1000).toFixed(1) + ' с';
  if (r.code === 0) {
    console.log('PASS  ' + r.rel + ' (' + sec + ')');
    return;
  }
  failed++;
  console.log('FAIL  ' + r.rel + ' (код ' + (r.code == null ? 'таймаут' : r.code) + ', ' + sec + ')');
  const text = (r.output || '').trim();
  if (text) console.log(text.split('\n').slice(-25).join('\n'));
}

(async () => {
  const startedAt = Date.now();
  console.log('— Синтаксис исходников');
  let syntaxOk = 0;
  for (const file of getCheckScripts()) {
    try {
      new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
      syntaxOk++;
    } catch (err) {
      failed++;
      console.log('FAIL  синтаксис ' + file);
      console.log(String(err && err.message || err));
    }
  }
  if (syntaxOk) console.log('PASS  синтаксис (' + syntaxOk + ' файлов)');

  let selected = tests;
  let selectionNote = '';
  if (args.includes('--changed')) {
    const changed = getChangedFiles();
    if (changed === null) {
      failed++;
      console.log('FAIL  --changed: не удалось получить список изменений git');
      selected = [];
    } else {
      const mapped = mapChangedToTests(changed);
      if (mapped.all) {
        console.log('— --changed: затронут общий файл ' + mapped.reason + ', запускаются все проверки');
      } else {
        selected = mapped.list;
        selectionNote = ' (--changed: ' + changed.length + ' изм. файлов)';
      }
    }
  }
  if (filters.length) {
    selected = selected.filter(t => filters.some(f => t.toLowerCase().includes(f)));
    selectionNote += ' (фильтр: ' + filters.join(', ') + ')';
    if (!selected.length) {
      failed++;
      console.log('FAIL  нет тестов по фильтру: ' + filters.join(', '));
    }
  }
  if (args.includes('--changed') && !selected.length && !failed) {
    console.log('— Изменения не затрагивают тесты (только документация/скрипты прогона).');
  }

  if (selected.length) {
    console.log('— jsdom-тесты и симулятор' + selectionNote);
    const queue = selected.map(f => path.join('tests', f)).filter(rel => {
      if (fs.existsSync(path.join(root, rel))) return true;
      failed++;
      console.log('FAIL  ' + rel + ' (файл не найден)');
      return false;
    });
    let next = 0;
    async function worker() {
      while (next < queue.length) {
        const rel = queue[next++];
        const result = await runTest(rel);
        report(result);
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
  }

  const totalSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(failed ? 'ИТОГ: провалено проверок — ' + failed + ' (' + totalSec + ' с)' : 'ИТОГ: все проверки пройдены (' + totalSec + ' с)');
  process.exit(failed ? 1 : 0);
})();
