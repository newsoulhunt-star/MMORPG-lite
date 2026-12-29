/* Прогон регрессионных проверок: инварианты + синтаксис + jsdom-тесты в пуле воркеров. */
const { fork, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { ROOT: root, getCheckScripts } = require('./lib/app-files');
const { TESTS, mapChangedToTests } = require('./lib/test-map');
const { runDoctor } = require('./doctor');

const WORKER = path.resolve(__dirname, 'lib/test-worker.js');
const CACHE_DIR = path.join(os.tmpdir(), 'old-city-node-compile-cache');
const WORKER_ENV = { ...process.env, NODE_COMPILE_CACHE: CACHE_DIR };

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
  TESTS.forEach(t => console.log(t));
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

function createWorker() {
  return new Promise((resolve, reject) => {
    let stderr = '';
    let settled = false;
    const child = fork(WORKER, [], { cwd: root, env: WORKER_ENV, silent: true });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.stdout.on('data', chunk => { stderr += chunk; });
    const worker = { child, stderr: () => stderr };
    const onMsg = msg => {
      if (msg && msg.type === 'ready' && !settled) {
        settled = true;
        child.removeListener('exit', onExit);
        resolve(worker);
      }
    };
    const onExit = code => {
      if (settled) return;
      settled = true;
      reject(new Error('воркер завершился при старте (код ' + code + ')' + (stderr.trim() ? ': ' + stderr.trim() : '')));
    };
    child.on('message', onMsg);
    child.once('exit', onExit);
    child.once('error', err => { if (!settled) { settled = true; reject(err); } });
  });
}

function runInWorker(worker, rel) {
  return new Promise(resolve => {
    const started = Date.now();
    const stderrStart = worker.stderr().length;
    const expected = path.join('tests', rel);
    let done = false;
    const cleanup = () => {
      clearTimeout(timer);
      worker.child.removeListener('message', onMsg);
      worker.child.removeListener('exit', onExit);
    };
    const finish = res => {
      if (done) return;
      done = true;
      cleanup();
      resolve({ rel: expected, ms: Date.now() - started, ...res });
    };
    const onMsg = msg => {
      if (!msg || msg.type !== 'result' || msg.rel !== expected) return;
      let output = msg.output || '';
      if (msg.code) {
        const extra = worker.stderr().slice(stderrStart).trim();
        if (extra) output += (output ? '\n' : '') + extra;
      }
      finish({ code: msg.code, output });
    };
    const onExit = (code, signal) => {
      const extra = worker.stderr().slice(stderrStart).trim();
      finish({
        code: 1,
        dead: true,
        output: 'воркер аварийно завершился (' + (signal || code) + ')' + (extra ? '\n' + extra : ''),
      });
    };
    const timer = setTimeout(() => {
      const extra = worker.stderr().slice(stderrStart).trim();
      try { worker.child.kill('SIGKILL'); } catch (e) {}
      finish({
        code: null,
        dead: true,
        output: 'таймаут ' + Math.round(TIMEOUT_MS / 1000) + ' с' + (extra ? '\n' + extra : ''),
      });
    }, TIMEOUT_MS);
    worker.child.on('message', onMsg);
    worker.child.once('exit', onExit);
    worker.child.send({ type: 'run', rel });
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
  console.log('— Инварианты репозитория');
  const doc = runDoctor({ quiet: true });
  if (doc.failed) {
    failed += doc.failed;
    doc.failures.forEach(f => console.log('FAIL  ' + f));
  } else {
    console.log('PASS  инварианты (' + doc.checks + ' проверок)');
  }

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

  let selected = TESTS;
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
        selectionNote = ' (--changed: ' + changed.length + ' изм. файлов → ' + selected.length + ' тестов)';
        if (selected.length) console.log('— --changed выбрал: ' + selected.join(', '));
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
    const queue = selected.filter(f => {
      if (fs.existsSync(path.join(root, 'tests', f))) return true;
      failed++;
      console.log('FAIL  tests/' + f + ' (файл не найден)');
      return false;
    });
    try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (e) {}
    let next = 0;
    async function workerLoop() {
      let worker = null;
      while (next < queue.length) {
        const rel = queue[next++];
        if (!worker) {
          try {
            worker = await createWorker();
          } catch (err) {
            failed++;
            console.log('FAIL  воркер: ' + String(err && err.message || err));
            return;
          }
        }
        const result = await runInWorker(worker, rel);
        if (result.dead) {
          try { worker.child.kill('SIGKILL'); } catch (e) {}
          worker = null;
        }
        report(result);
      }
      if (worker) {
        try { worker.child.kill('SIGKILL'); } catch (e) {}
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, workerLoop));
  }

  const totalSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(failed ? 'ИТОГ: провалено проверок — ' + failed + ' (' + totalSec + ' с)' : 'ИТОГ: все проверки пройдены (' + totalSec + ' с)');
  process.exit(failed ? 1 : 0);
})();
