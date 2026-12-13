// gameplay-data-v1 (13 Dec 2026): the gameplay tables of BiMsX6Xn.js live in readable JSON files in gameplay/.
// This tool writes them into both copies of the bundle, in place of the table each one replaces. The game itself
// is unchanged: it still reads the tables from its own code, so nothing new loads at startup.
// Tables are found by their first keys, not by their minified names, which change with every upstream rebuild.
//   node tools/sync-gameplay-data.cjs             gameplay/*.json -> both bundle copies
//   node tools/sync-gameplay-data.cjs --extract   bundle -> gameplay/*.json (first time, or after an upstream update)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const BUNDLE = 'BiMsX6Xn.js';
const COPIES = ['app/site/_assets/r20261021-1/next/js', 'app/site/next/js'].map(dir => path.join(ROOT, dir, BUNDLE));
// file in gameplay/ -> start of the table literal (keys may or may not be quoted)
const TABLES = {
  'damage.json': /"?vandal"?:\[\{"?startMeters"?:/,
  'armor.json': /"?light"?:\{"?points"?:/,
  'recoil.json': /"?classic"?:\{"?rate"?:/,
  'scoped-recoil.json': /"?tourdeforce"?:\{"?rate"?:/,
  'movement-accuracy.json': /"?classic"?:\{"?move"?:/,
  // the player movement model (not the legacy `ac` table, whose base has brakingFriction instead of braking)
  'movement.json': /"?base"?:\{"?accel"?:[\d.]+,"?friction"?:[\d.]+,"?frictionMin"?:[\d.]+,"?braking"?:/,
};
// file in gameplay/ -> one field of every entry of a table that also holds code (only that field is rewritten)
const FIELDS = {
  'run-speed.json': { table: /"?vandal"?:\{"?label"?:/, field: 'baseRunSpeedMetersPerSecond' },
};
const FILES = [...Object.keys(TABLES), ...Object.keys(FIELDS)];
const dataPath = file => path.join(ROOT, 'gameplay', file);

// End of the object or array literal that starts at `start`.
function literalEnd(s, start) {
  let depth = 0, quote = null;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '{' || c === '[') depth++;
    else if ((c === '}' || c === ']') && --depth === 0) return i + 1;
  }
  throw new Error(`${BUNDLE}: unterminated literal at ${start}`);
}
// [start, end) of the one `name={...}` literal whose content starts like the file's pattern
function locate(file, s) {
  const re = new RegExp(String.raw`(?<![\w$.])[A-Za-z_$][\w$]*=\{(?=${(TABLES[file] ?? FIELDS[file].table).source})`, 'g');
  const hits = [...s.matchAll(re)];
  if (hits.length !== 1) throw new Error(`${BUNDLE}: expected 1 table for ${file}, got ${hits.length}`);
  const start = hits[0].index + hits[0][0].length - 1;
  return [start, literalEnd(s, start)];
}
// A data literal of our own bundle as a value. Before the first sync a table may name other constants of the bundle
// (movement: a neutral multiplier object, the jump height and time): each one is looked up and evaluated in turn.
function evaluate(text, s, names = {}) {
  for (;;) {
    try { return Function(...Object.keys(names), `return ${text}`)(...Object.values(names)); } catch (e) {
      const name = e instanceof ReferenceError && /^(\S+) is not defined/.exec(e.message)?.[1];
      if (!name || name in names) throw e;
      const decl = new RegExp(String.raw`(?<![\w$.])${name.replace(/\$/g, '\\$')}=`).exec(s);
      if (!decl) throw e;
      const at = decl.index + decl[0].length;
      names[name] = evaluate(/[{[]/.test(s[at]) ? s.slice(at, literalEnd(s, at)) : /^[^,;]+/.exec(s.slice(at))[0], s);
    }
  }
}
// `id:{...field:value` for each entry of the table, the field sitting before any nested object of the entry
const fieldRe = file => new RegExp(String.raw`(?<=[{,])"?([A-Za-z_$][\w$]*)"?:\{([^{}]*?"?${FIELDS[file].field}"?:)(-?[\d.]+(?:e[-+]?\d+)?)`, 'g');
function readTable(file, s) {
  const [a, b] = locate(file, s);
  if (!FIELDS[file]) return evaluate(s.slice(a, b), s);
  const out = {};
  for (const m of s.slice(a, b).matchAll(fieldRe(file))) { if (m[1] in out) throw new Error(`${file}: ${m[1]} twice`); out[m[1]] = Number(m[3]); }
  if (!Object.keys(out).length) throw new Error(`${BUNDLE}: no ${FIELDS[file].field} found for ${file}`);
  return out;
}
function writeTables(s, tables) {
  for (const [file, value] of Object.entries(tables)) {
    const [a, b] = locate(file, s);
    let text = JSON.stringify(value);
    if (FIELDS[file]) {
      const seen = new Set();
      text = s.slice(a, b).replace(fieldRe(file), (m, id, before) => {
        if (typeof value[id] !== 'number') throw new Error(`gameplay/${file}: no value for ${id}`);
        seen.add(id); return `${id}:{${before}${value[id]}`;
      });
      const extra = Object.keys(value).filter(id => !seen.has(id));
      if (extra.length) throw new Error(`gameplay/${file}: not in the game: ${extra.join(', ')}`);
    }
    s = s.slice(0, a) + text + s.slice(b);
  }
  return s;
}
// JSON with 2-space indent, but every array or object of plain values (a curve point, a damage band) on one line.
const oneLine = (m, at) => at === 0 ? m : m.replace(/\s+/g, ' ').replace(/([[{]) /, '$1').replace(/ ([\]}])$/, '$1'); // file's own braces stay open
const pretty = value => JSON.stringify(value, null, 2).replace(/\[[^[\]{}]*\]/g, oneLine).replace(/\{[^[\]{}]*\}/g, oneLine) + '\n';
const loadData = () => Object.fromEntries(FILES.map(f => [f, JSON.parse(fs.readFileSync(dataPath(f), 'utf8'))]));

module.exports = { TABLES, FIELDS, FILES, COPIES, locate, readTable, writeTables, pretty, loadData, dataPath };
if (require.main === module) {
  if (process.argv.includes('--extract')) {
    const s = fs.readFileSync(COPIES[0], 'utf8');
    fs.mkdirSync(path.join(ROOT, 'gameplay'), { recursive: true });
    for (const file of FILES) { fs.writeFileSync(dataPath(file), pretty(readTable(file, s))); console.log('extracted', dataPath(file)); }
  } else {
    const data = loadData();
    for (const p of COPIES) { fs.writeFileSync(p, writeTables(fs.readFileSync(p, 'utf8'), data)); console.log('synced', p); }
  }
}
