/* Прогон регрессионных проверок: синтаксис исходников + jsdom-тесты + симулятор. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sources = ['data.js', 'i18n.js', 'state.js', 'sound.js', 'combat.js', 'game.js', 'sw.js'];
const tests = [
  'check.js',
  'hud-nick.js',
  'legacy.js',
  'test-modal-reset.js',
  'test-auth2.js',
  'test-ui-auth.js',
  'test-final.js',
  'test-berserk-fresh.js',
  'test-combat-layout.js',
  'sim-fast.js',
  'test-lang.js',
  'pwa.js'
];
let failed = 0;

function runNode(args) {
  return spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: 90000 });
}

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
for (const file of tests) {
  const rel = path.join('tests', file);
  if (!fs.existsSync(path.join(root, rel))) {
    failed++;
    console.log('FAIL  ' + rel + ' (файл не найден)');
    continue;
  }
  const r = runNode([rel]);
  if (r.status === 0) {
    console.log('PASS  ' + rel);
  } else {
    failed++;
    console.log('FAIL  ' + rel + ' (код ' + (r.status == null ? 'таймаут' : r.status) + ')');
    const out = ((r.stdout || '') + (r.stderr || '')).trim();
    if (out) console.log(out.split('\n').slice(-25).join('\n'));
  }
}

console.log(failed ? 'ИТОГ: провалено проверок — ' + failed : 'ИТОГ: все проверки пройдены');
process.exit(failed ? 1 : 0);
