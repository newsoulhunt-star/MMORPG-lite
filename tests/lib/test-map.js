/* Список тестов и карта «изменённый файл → релевантные проверки» для --changed. */
const TESTS = [
  /* Тяжёлые сценарии первыми, чтобы не удлинять хвост параллельного прогона. */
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
  'test-battle-map.js',
  'test-continuous-hunt.js',
  'test-enchant.js',
  'test-mystic.js',
  'test-item-card.js',
  'test-codex.js',
  'test-redesign.js',
  'test-modal-reset.js',
  'hud-nick.js',
  'pwa.js',
];

const UI_TESTS = TESTS.filter(t => t !== 'sim-fast.js' && t !== 'pwa.js');
const COMBAT_TESTS = [
  'sim-fast.js', 'test-combat-layout.js', 'test-battle-map.js', 'test-continuous-hunt.js', 'test-enchant.js', 'test-modal-reset.js',
  'test-offline-farm.js', 'test-phase1.js', 'test-phase2.js', 'test-progression.js',
  'test-second-profession.js', 'test-zones30.js', 'test-zones50.js',
];
const I18N_TESTS = [
  'test-lang.js', 'test-auth2.js', 'test-catalog.js', 'test-codex.js', 'test-enchant.js', 'test-final.js', 'test-item-card.js', 'test-offline-farm.js',
  'test-phase1.js', 'test-phase2.js', 'test-second-profession.js', 'test-task1.js',
  'test-zones30.js', 'test-zones50.js',
];
const GAME_TESTS = UI_TESTS.filter(t => t !== 'hud-nick.js' && t !== 'test-lang.js');

const FILE_TESTS = {
  'state/describe.js': [
    'hud-nick.js', 'test-catalog.js', 'test-codex.js', 'test-enchant.js', 'test-final.js', 'test-item-card.js',
    'test-lang.js', 'test-mystic.js', 'test-modal-reset.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js',
  ],
  'sound/audio.js': ['test-auth2.js', 'test-item-card.js', 'test-modal-reset.js', 'test-redesign.js'],
  'sound/combat-fx.js': [
    'sim-fast.js', 'test-auth2.js', 'test-combat-layout.js', 'test-continuous-hunt.js', 'test-item-card.js', 'test-modal-reset.js',
    'test-phase1.js', 'test-phase2.js', 'test-second-profession.js', 'test-zones30.js', 'test-zones50.js',
  ],
  'ui/codex.js': ['test-codex.js', 'test-lang.js', 'test-redesign.js'],
  'ui/feedback.js': [
    'test-auth2.js', 'test-codex.js', 'test-enchant.js', 'test-final.js', 'test-item-card.js', 'test-lang.js',
    'test-modal-reset.js', 'test-mystic.js', 'test-offline-farm.js', 'test-task1.js', 'test-redesign.js',
  ],
  'ui/hud.js': [
    'hud-nick.js', 'test-auth2.js', 'test-codex.js', 'test-final.js', 'test-lang.js',
    'test-modal-reset.js', 'test-phase1.js', 'test-progression.js', 'test-redesign.js',
  ],
  'ui/inventory.js': [
    'test-catalog.js', 'test-enchant.js', 'test-item-card.js', 'test-lang.js', 'test-mystic.js',
    'test-phase2.js', 'test-second-profession.js',
  ],
  'ui/doll.js': ['test-enchant.js', 'test-item-card.js', 'test-lang.js', 'test-mystic.js', 'test-phase2.js'],
  'ui/screens.js': ['test-final.js', 'test-lang.js', 'test-phase2.js', 'test-redesign.js', 'test-task1.js', 'test-zones30.js', 'test-zones50.js'],
  'ui/trade.js': ['test-catalog.js', 'test-item-card.js', 'test-lang.js', 'test-phase2.js', 'test-redesign.js', 'test-task1.js', 'test-zones30.js'],
  'ui/character.js': ['test-enchant.js', 'test-lang.js', 'test-phase1.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js'],
  'ui/enchant.js': ['test-enchant.js', 'test-item-card.js', 'test-lang.js', 'test-mystic.js', 'test-phase2.js'],
  'ui/offline.js': ['test-codex.js', 'test-final.js', 'test-lang.js', 'test-modal-reset.js', 'test-offline-farm.js'],
  'game/nav.js': ['test-auth2.js', 'test-codex.js', 'test-final.js', 'test-lang.js', 'test-modal-reset.js', 'test-offline-farm.js', 'test-phase2.js', 'test-progression.js', 'test-redesign.js', 'test-task1.js'],
  'game/skills.js': ['test-lang.js', 'test-phase1.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js'],
  'game/quests.js': ['test-lang.js', 'test-offline-farm.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js', 'test-task1.js', 'test-zones30.js', 'test-zones50.js'],
  'game/economy.js': ['test-catalog.js', 'test-enchant.js', 'test-lang.js', 'test-mystic.js', 'test-phase2.js', 'test-progression.js'],
  'game/actions.js': ['test-catalog.js', 'test-lang.js', 'test-phase1.js', 'test-phase2.js', 'test-second-profession.js', 'test-task1.js', 'test-zones30.js'],
  'game/session.js': ['test-auth2.js', 'test-final.js', 'test-lang.js', 'test-modal-reset.js', 'test-offline-farm.js', 'test-progression.js', 'test-task1.js'],
  'i18n/zones.js': ['test-codex.js', 'test-lang.js', 'test-task1.js', 'test-phase2.js', 'test-zones30.js', 'test-zones50.js'],
  'i18n/late.js': ['test-codex.js', 'test-lang.js', 'test-second-profession.js', 'test-zones50.js'],
  'combat/offline.js': ['test-offline-farm.js'],
  'combat/end.js': ['sim-fast.js', 'test-offline-farm.js', 'test-phase1.js', 'test-phase2.js', 'test-progression.js', 'test-second-profession.js', 'test-zones30.js', 'test-zones50.js', 'test-continuous-hunt.js'],
  'combat/boss.js': ['test-combat-layout.js', 'test-phase1.js', 'test-phase2.js', 'test-second-profession.js', 'test-zones30.js', 'test-zones50.js'],
  'combat/battle-map.js': ['test-battle-map.js', 'test-combat-layout.js', 'test-continuous-hunt.js', 'sim-fast.js'],
};

const PWA_FILES = ['game/pwa.js', 'sw.js', 'manifest.json'];
const STYLE_TESTS = [
  'hud-nick.js', 'test-auth2.js', 'test-codex.js', 'test-combat-layout.js', 'test-final.js',
  'test-battle-map.js', 'test-item-card.js', 'test-lang.js', 'test-mystic.js', 'test-phase2.js', 'test-redesign.js', 'test-task1.js',
];

function isDocOnly(file) {
  return file.endsWith('.md') || file.endsWith('.txt') || file.startsWith('docs/');
}

function mapChangedToTests(files) {
  const picked = new Set();
  const add = list => list.forEach(t => { if (TESTS.includes(t)) picked.add(t); });
  for (const raw of files) {
    const file = String(raw).replace(/\\/g, '/');
    if (isDocOnly(file)) continue;
    if (file === 'tests/run-all.js' || file.startsWith('tests/lib/')) return { all: true, reason: file };
    if (file === 'tests/check-syntax.js' || file === 'tests/doctor.js' || file === 'package.json' ||
        file.startsWith('scripts/')) continue;
    if (file.startsWith('tests/')) {
      const name = file.slice('tests/'.length);
      if (TESTS.includes(name)) picked.add(name);
      else return { all: true, reason: file };
      continue;
    }
    if (file === 'data.js' || file.startsWith('data/') || file === 'index.html' ||
        file === 'state/core.js' || file === 'state/validate.js' || file === 'state/init.js' ||
        file === 'state/items.js' || file === 'state/derived.js') {
      return { all: true, reason: file };
    }
    if (FILE_TESTS[file]) { add(FILE_TESTS[file]); continue; }
    if (file.startsWith('combat/')) { add(COMBAT_TESTS); continue; }
    if (file.startsWith('ui/')) { add(UI_TESTS); continue; }
    if (PWA_FILES.includes(file) || file.startsWith('icons/') ||
        file === 'icon-192.png' || file === 'icon-512.png') {
      add(['pwa.js']);
      continue;
    }
    if (file.startsWith('game/')) { add(GAME_TESTS); continue; }
    if (file.startsWith('i18n/')) { add(I18N_TESTS); continue; }
    if (file === 'style.css') { add(STYLE_TESTS); continue; }
    if (file === 'loginmusic.ogg' || file === 'maintownmusic.ogg') { add(['test-auth2.js']); continue; }
    if (file === 'splash-bg.webp' || file === 'login-bg.webp') { add(['pwa.js', 'test-auth2.js']); continue; }
    return { all: true, reason: file };
  }
  return { list: TESTS.filter(t => picked.has(t)) };
}

module.exports = { TESTS, UI_TESTS, COMBAT_TESTS, I18N_TESTS, GAME_TESTS, FILE_TESTS, isDocOnly, mapChangedToTests };
