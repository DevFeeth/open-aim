// collection-files-v1: a skin added to the Collection without its picture or its sounds fails here, not in game.
//   Pictures: app/collection.js (IMG + swatchImage). Sounds: every '/media/<folder>/<file or prefix>' the skin audio
//   code fetches (local-customization.js and the other UI scripts): a file must exist; a prefix ('kill', 'fire-'),
//   completed at run time, must match at least one file of its folder.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const APP = path.join(__dirname, '..', 'app');
// main.js serves app/site/ first, then base/
const ROOTS = [path.join(APP, 'site'), path.join(APP, '..', 'base')];
const find = url => ROOTS.map(r => path.join(r, url)).find(p => fs.existsSync(p));

test('every Collection skin has its picture (and Holo Meridian its swatches)', () => {
  const src = fs.readFileSync(path.join(APP, 'collection.js'), 'utf8');
  const { IMG, WEAPONS } = new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return { IMG, WEAPONS }')();
  const missing = [];
  for (const w of WEAPONS) for (const s of w.skins) {
    if (!find(IMG(w.id, s.id))) missing.push(IMG(w.id, s.id));
    if (s.swatchImage && !find('/aim-ui/collection/' + s.swatchImage)) missing.push(s.swatchImage);
  }
  assert.deepEqual(missing, []);
});

test('every official picture named in info.json is there (tools/import-skin-info.cjs)', () => {
  const info = JSON.parse(fs.readFileSync(path.join(APP, 'site/aim-ui/collection/info.json'), 'utf8'));
  const missing = Object.entries(info.skins).filter(([, s]) => s.image && !find(s.image)).map(([id, s]) => `${id}: ${s.image}`);
  assert.deepEqual(missing, []);
});

test('every Collection skin has its framed picture (cd app && npx electron ../tools/build-collection-pictures.cjs)', () => {
  const src = fs.readFileSync(path.join(APP, 'collection.js'), 'utf8');
  const WEAPONS = new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return WEAPONS')();
  const framed = JSON.parse(fs.readFileSync(path.join(APP, 'site/aim-ui/collection/framed.json'), 'utf8'));
  const missing = [];
  for (const w of WEAPONS) for (const s of w.skins) {
    const f = framed[`${w.id}/${s.id}`];
    if (!f || !find(f.src) || !(f.width > 0)) missing.push(`${w.id}/${s.id}`);
  }
  assert.deepEqual(missing, []);
});

test('every skin sound the UI scripts fetch is there', () => {
  const files = fs.readdirSync(APP).filter(f => f.endsWith('.js')).map(f => path.join(APP, f));
  const refs = new Set();
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/['"`](\/media\/[a-z0-9-]+\/[A-Za-z0-9_.-]*)['"`]/g)) refs.add(m[1]);
  assert.ok(refs.size > 20, 'found the skin sound paths');
  const missing = [];
  for (const ref of refs) {
    const folder = ref.slice(0, ref.lastIndexOf('/') + 1), name = ref.slice(folder.length);
    if (/\.[a-z0-9]{2,4}$/.test(name)) { if (!find(ref)) missing.push(ref); continue; }
    const dir = find(folder);
    if (!dir || !fs.readdirSync(dir).some(f => f.startsWith(name))) missing.push(ref + '*');
  }
  assert.deepEqual(missing, []);
});

test('every skin with a sound folder in the Collection has something to play (collection-sounds-v1)', () => {
  const src = fs.readFileSync(path.join(APP, 'collection.js'), 'utf8');
  const WEAPONS = new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return WEAPONS')();
  const { SOUND_FOLDERS, SOUNDS } = new Function(src.slice(src.indexOf('const SOUND_FOLDERS ='), src.indexOf('const soundFolder =')) + ';return { SOUND_FOLDERS, SOUNDS }')();
  const empty = [];
  let mapped = 0;
  for (const w of WEAPONS) for (const s of w.skins) {
    const folder = SOUND_FOLDERS[w.id]?.find(([prefix]) => s.id === prefix || s.id.startsWith(prefix + '-'))?.[1];
    if (!folder) continue;
    mapped++;
    if (!SOUNDS.some(([, , names]) => names.some(n => find(folder + n)))) empty.push(`${w.id}/${s.id}: ${folder}`);
  }
  assert.ok(mapped > 80, `most skins have sounds (${mapped})`);
  assert.deepEqual(empty, []);
});
