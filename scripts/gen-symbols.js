/* Генератор docs/symbols.md: индекс верхнеуровневых функций/констант по файлам игры. */
const fs = require('fs');
const path = require('path');
const { ROOT, getAppScripts, readAppFile } = require('../tests/lib/app-files');

const SYMBOLS_PATH = 'docs/symbols.md';

function topLevelLines(src) {
  const lines = src.split(/\r?\n/);
  const top = new Array(lines.length).fill(false);
  let line = 0;
  let depth = 0;
  let mode = 'normal'; // normal | single | double | template | lineComment | blockComment | regex
  let regexClass = false;
  let prevSig = '';
  let prevWord = '';
  const tmplExprStack = [];
  let atLineStart = true;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (atLineStart) {
      if (mode === 'normal' && depth === 0) top[line] = true;
      atLineStart = false;
    }
    if (ch === '\n') {
      line++;
      atLineStart = true;
      if (mode === 'lineComment') mode = 'normal';
      prevSig = '';
      prevWord = '';
      continue;
    }
    if (mode === 'lineComment') continue;
    if (mode === 'blockComment') {
      if (ch === '*' && next === '/') { mode = 'normal'; i++; }
      continue;
    }
    if (mode === 'single' || mode === 'double') {
      if (ch === '\\') { i++; continue; }
      if ((mode === 'single' && ch === "'") || (mode === 'double' && ch === '"')) mode = 'normal';
      continue;
    }
    if (mode === 'template') {
      if (ch === '\\') { i++; continue; }
      if (ch === '`') { mode = 'normal'; prevSig = '`'; continue; }
      if (ch === '$' && next === '{') {
        tmplExprStack.push(depth);
        mode = 'normal';
        prevSig = '{';
        i++;
        continue;
      }
      continue;
    }
    if (mode === 'regex') {
      if (ch === '\\') { i++; continue; }
      if (ch === '[') regexClass = true;
      else if (ch === ']') regexClass = false;
      else if (ch === '/' && !regexClass) { mode = 'normal'; prevSig = '/'; }
      continue;
    }
    /* mode === 'normal' */
    if (ch === '/' && next === '/') { mode = 'lineComment'; i++; continue; }
    if (ch === '/' && next === '*') { mode = 'blockComment'; i++; continue; }
    if (ch === "'") { mode = 'single'; continue; }
    if (ch === '"') { mode = 'double'; continue; }
    if (ch === '`') { mode = 'template'; continue; }
    if (ch === '/') {
      const canStart = !prevSig || '([{=,:;!&|?+-*%^~<>'.includes(prevSig) ||
        ['return', 'case', 'throw', 'typeof', 'void', 'delete', 'in', 'of', 'new'].includes(prevWord);
      if (canStart) { mode = 'regex'; regexClass = false; continue; }
      prevSig = ch; prevWord = '';
      continue;
    }
    if (/[A-Za-z0-9_$]/.test(ch)) {
      prevWord += ch;
    } else if (ch !== ' ' && ch !== '\t' && ch !== '\r') {
      prevWord = '';
    }
    if (ch === '{') { depth++; prevSig = ch; prevWord = ''; continue; }
    if (ch === '}') {
      if (tmplExprStack.length && depth === tmplExprStack[tmplExprStack.length - 1]) {
        tmplExprStack.pop();
        mode = 'template';
        prevSig = '}';
        prevWord = '';
        continue;
      }
      if (depth > 0) depth--;
      prevSig = ch; prevWord = '';
      continue;
    }
    if (ch !== ' ' && ch !== '\t' && ch !== '\r') { prevSig = ch; if (ch !== '=' && !/[A-Za-z0-9_$]/.test(ch)) prevWord = ''; }
  }
  return { lines, top };
}

function collectSymbols(root) {
  const symbols = [];
  for (const file of getAppScripts(root)) {
    const { lines, top } = topLevelLines(readAppFile(file, root));
    for (let i = 0; i < lines.length; i++) {
      if (!top[i]) continue;
      const line = lines[i];
      let m = line.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/);
      if (m) { symbols.push({ name: m[1], kind: 'function', file }); continue; }
      m = line.match(/^class\s+([A-Za-z_$][\w$]*)/);
      if (m) { symbols.push({ name: m[1], kind: 'class', file }); continue; }
      m = line.match(/^(const|let|var)\s+([A-Za-z_$][\w$]*)/);
      if (m) { symbols.push({ name: m[2], kind: m[1], file }); continue; }
    }
  }
  return symbols;
}

function generateSymbols(root) {
  root = root || ROOT;
  const symbols = collectSymbols(root);
  const seen = new Map();
  for (const s of symbols) {
    if (!seen.has(s.name)) seen.set(s.name, []);
    seen.get(s.name).push(s);
  }
  const lines = [
    '# Карта символов',
    '',
    'Автогенерируется командой `npm run symbols`; `npm run doctor` проверяет актуальность.',
    'Формат строки: `- \`символ\` — файл (вид)`. Ищите нужную функцию через `grep` по этому файлу.',
    '',
  ];
  for (const s of symbols.slice().sort((a, b) => a.name.localeCompare(b.name, 'en') || a.file.localeCompare(b.file, 'en'))) {
    lines.push(`- \`${s.name}\` — ${s.file} (${s.kind})`);
  }
  const duplicates = Array.from(seen.entries())
    .filter(([, list]) => new Set(list.map(x => x.file)).size > 1)
    .sort((a, b) => a[0].localeCompare(b[0], 'en'));
  if (duplicates.length) {
    lines.push('', '## Дублирующиеся имена', '');
    for (const [name, list] of duplicates) {
      lines.push(`- \`${name}\`: ${Array.from(new Set(list.map(x => x.file))).join(', ')}`);
    }
  }
  lines.push('');
  return { text: lines.join('\n'), symbols, duplicates };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const result = generateSymbols();
  const target = path.join(ROOT, SYMBOLS_PATH);
  if (args.includes('--check')) {
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
    if (current !== result.text) {
      console.error('FAIL  docs/symbols.md устарел — запустите npm run symbols');
      process.exit(1);
    }
    console.log('PASS  docs/symbols.md актуален');
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, result.text);
  console.log(`PASS  docs/symbols.md: ${result.symbols.length} символов` + (result.duplicates.length ? `, дублей имён: ${result.duplicates.length}` : ''));
}

module.exports = { collectSymbols, generateSymbols, SYMBOLS_PATH };
