/* Общий jsdom-харнесс: HTML и порядок скриптов берутся из index.html. */
const { JSDOM } = require('jsdom');
const { ROOT, getAppScripts, readAppFile } = require('./app-files');

const activeGames = new Set();

function getStrippedHtml(root) {
  return readAppFile('index.html', root).replace(/<script src="[^"]+"><\/script>/g, '');
}

function mountGame(options) {
  options = options || {};
  const root = options.root || ROOT;
  const files = options.files || getAppScripts(root);
  const rawHtml = options.html != null ? options.html : getStrippedHtml(root);
  const dom = new JSDOM(rawHtml, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    beforeParse(w) {
      if (options.savedLang) w.localStorage.setItem('old_city_lang', options.savedLang);
      if (options.beforeParse) options.beforeParse(w);
    },
  });
  const w = dom.window;
  if (options.setup) options.setup(w);
  const errs = [];
  w.addEventListener('error', e => errs.push(String(e.error || e.message)));
  for (const f of files) {
    const s = w.document.createElement('script');
    s.textContent = readAppFile(f, root);
    w.document.body.appendChild(s);
  }
  let closed = false;
  const game = { w, dom, errs };
  const close = () => {
    if (closed) return;
    closed = true;
    activeGames.delete(game);
    try {
      if (typeof w.stopCombatTick === 'function') w.stopCombatTick();
      if (typeof w.clearRespawnTimer === 'function') w.clearRespawnTimer();
      w.close();
    } catch (e) {}
  };
  game.close = close;
  activeGames.add(game);
  return game;
}

function closeAllGames() {
  for (const game of Array.from(activeGames)) game.close();
}

module.exports = { mountGame, closeAllGames };
