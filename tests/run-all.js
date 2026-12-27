/* Прогон регрессионных проверок: синтаксис исходников + jsdom-тесты + симулятор. */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sources = ['data.js', 'data/items.js', 'data/mobs.js', 'data/quests.js', 'data/dialogues.js', 'i18n.js', 'state.js', 'sound.js', 'combat.js', 'ui.js', 'game.js', 'sw.js'];
const tests = [
  'hud-nick.js',
  'test-modal-reset.js',
  'test-auth2.js',
  'test-final.js',
  'test-progression.js',
  'test-combat-layout.js',
  'sim-fast.js',
  'test-lang.js',
  'test-phase1.js',
  'test-phase2.js',
  'test-zones30.js',
  'test-zones50.js',
  'test-second-profession.js',
  'test-catalog.js',
  'test-task1.js',
  'test-offline-farm.js',
  'test-enchant.js',
  'pwa.js'
];
const CONCURRENCY = 3;
const TIMEOUT_MS = 180000;
let failed = 0;

function runNode(args) {
  return spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: TIMEOUT_MS });
}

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
  console.log('— Синтаксис исходников');
  for (const file of sources) {
    const r = runNode(['--check', file]);
    if (r.status === 0) console.log('PASS  node --check ' + file);
    else {
      failed++;
      console.log('FAIL  node --check ' + file);
      console.log((r.stderr || r.stdout || '').trim());
    }
  }

  console.log('— jsdom-тесты и симулятор');
  const queue = tests.map(f => path.join('tests', f)).filter(rel => {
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

  console.log(failed ? 'ИТОГ: провалено проверок — ' + failed : 'ИТОГ: все проверки пройдены');
  process.exit(failed ? 1 : 0);
})();
