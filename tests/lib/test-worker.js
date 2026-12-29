/* Постоянный тестовый воркер: jsdom грузится один раз, затем воркер выполняет тесты по одному. */
const fs = require('fs');
const path = require('path');
const util = require('util');
const { createRequire } = require('module');
const { closeAllGames } = require('./harness');

const TESTS_DIR = path.resolve(__dirname, '..');
let logs = [];
const realConsole = { log: console.log, error: console.error, warn: console.warn, info: console.info };
for (const name of ['log', 'error', 'warn', 'info']) {
  console[name] = (...args) => { logs.push(util.format(...args)); };
}

let active = null;
function failActive(err) {
  if (!active) return;
  if (!active.error) active.error = String((err && err.stack) || err);
  active.code = 1;
}
process.on('unhandledRejection', err => {
  failActive(err);
  if (active && active.onUnhandled) active.onUnhandled();
});
process.on('uncaughtException', err => {
  failActive(err);
  if (active && active.onUnhandled) active.onUnhandled();
  else if (!active) process.send && process.send({ type: 'fatal', error: String((err && err.stack) || err) });
});

function buildFakeProcess() {
  const box = { code: 0 };
  const fake = new Proxy(process, {
    get(target, prop) {
      if (prop === 'exitCode') return box.code;
      if (prop === 'exit') return code => { if (code !== undefined) box.code = Number(code) || 0; };
      const value = target[prop];
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, prop, value) {
      if (prop === 'exitCode') { box.code = Number(value) || 0; return true; }
      try { target[prop] = value; } catch (e) {}
      return true;
    },
  });
  return { fake, box };
}

async function runTest(rel) {
  const started = Date.now();
  logs = [];
  const testPath = path.join(TESTS_DIR, rel);
  const { fake, box } = buildFakeProcess();
  let error = null;
  let onUnhandled = null;
  active = {
    get error() { return error; },
    set error(v) { if (!error) error = v; },
    get code() { return box.code; },
    set code(v) { box.code = Number(v) || 0; },
    get onUnhandled() { return onUnhandled; },
  };
  let code = 0;
  try {
    let src = fs.readFileSync(testPath, 'utf8');
    if (!src.includes('module.exports.__promise=')) {
      src = src.replace(/^\(async\(\)=>\{/m, 'module.exports.__promise=(async()=>{');
    }
    const moduleObj = { exports: {} };
    const req = createRequire(testPath);
    const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', 'process', src);
    fn(req, moduleObj, moduleObj.exports, testPath, path.dirname(testPath), fake);
    if (typeof moduleObj.exports.runSim === 'function' && !moduleObj.exports.__promise) {
      moduleObj.exports.runSim();
    }
    if (moduleObj.exports.__promise) await moduleObj.exports.__promise;
    await new Promise(resolve => setImmediate(resolve));
    code = error ? 1 : (Number(box.code) || 0);
  } catch (err) {
    if (!error) error = String((err && err.stack) || err);
    code = 1;
  } finally {
    active = null;
    closeAllGames();
  }
  if (code && error) logs.push(error);
  const output = code ? logs.join('\n') : '';
  const ms = Date.now() - started;
  logs = [];
  return { rel: path.join('tests', rel), code, output, ms };
}

process.on('message', msg => {
  if (!msg || msg.type !== 'run') return;
  runTest(msg.rel).then(result => {
    if (process.send) process.send({ type: 'result', ...result });
  }).catch(err => {
    if (process.send) process.send({ type: 'result', rel: path.join('tests', msg.rel), code: 1, output: String((err && err.stack) || err), ms: 0 });
  });
});
process.on('disconnect', () => process.exit(0));

process.send({ type: 'ready' });
