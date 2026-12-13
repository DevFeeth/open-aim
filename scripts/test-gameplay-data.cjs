// gameplay/*.json must match the tables in both copies of BiMsX6Xn.js: edit the JSON, then run
// `node tools/sync-gameplay-data.cjs`. These tests also catch a JSON file whose shape the game would not expect.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { FILES, COPIES, readTable, writeTables, loadData } = require('../tools/sync-gameplay-data.cjs');
const data = loadData();
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const curve = c => Array.isArray(c) && c.every(p => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));

// What each file must look like, per weapon (or per armor kind).
const SHAPES = {
  'damage.json': (id, bands) => bands === null || (Array.isArray(bands) && bands.length > 0 && bands.every((b, i) =>
    isNum(b.startMeters) && isNum(b.endMeters) && b.startMeters < b.endMeters && (i === 0 ? b.startMeters === 0 : b.startMeters === bands[i - 1].endMeters)
    && isNum(b.head) && isNum(b.body) && isNum(b.legs))),
  'armor.json': (id, a) => isNum(a.points) && a.points >= 0 && isNum(a.absorb) && a.absorb >= 0 && a.absorb <= 1 && isNum(a.pool),
  'recoil.json': (id, w) => isNum(w.rate) && w.rate > 0 && ['error', 'pitch', 'yaw'].every(k => curve(w[k].curve) && w[k].state.length === 7),
  'scoped-recoil.json': (id, w) => isNum(w.rate) && w.rate > 0 && ['error', 'pitch', 'yaw'].every(k => curve(w[k].curve) && w[k].state.length === 7),
  'run-speed.json': (id, v) => isNum(v) && v > 0 && v <= 6.75,
  'movement.json': (key, v) => {
    const mults = m => ['accel', 'friction', 'frictionMin', 'braking', 'maxSpeed'].every(k => isNum(m[k]) && m[k] >= 0);
    if (key === 'base') return mults(v) && v.maxSpeed > 0 && v.accel > 0;
    if (key === 'state') return Array.isArray(v) && v.length === 7 && v.every(mults);
    if (key === 'jump') return isNum(v.launch) && v.launch > 0 && isNum(v.gravity) && v.gravity > 0;
    return true; // aboveMaxDecay, tag: checked by the comparison with the bundle only
  },
  'movement-accuracy.json': (id, w) => Array.isArray(w.move) && w.move.length === 7 && w.move.every(c => curve(c)) && curve(w.land),
};

for (const file of FILES) {
  test(`gameplay/${file} has the shape the game expects`, () => {
    const bad = Object.entries(data[file]).filter(([id, v]) => !SHAPES[file](id, v)).map(([id]) => id);
    assert.deepEqual(bad, []);
  });
  for (const copy of COPIES) test(`gameplay/${file} matches ${path.relative(path.join(__dirname, '..'), copy)}`, () => {
    assert.deepEqual(readTable(file, fs.readFileSync(copy, 'utf8')), data[file], 'run: node tools/sync-gameplay-data.cjs');
  });
}

test('syncing again changes nothing, and the bundle still parses', t => {
  const s = fs.readFileSync(COPIES[0], 'utf8');
  assert.equal(writeTables(s, data), s);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-gameplay-data-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'b.mjs'); fs.writeFileSync(file, s);
  const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('a changed run speed is written into that weapon only', () => {
  const s = fs.readFileSync(COPIES[0], 'utf8');
  const speeds = { ...data['run-speed.json'], judge: 4.2 };
  const out = writeTables(s, { 'run-speed.json': speeds });
  assert.deepEqual(readTable('run-speed.json', out), speeds);
  assert.equal(out.length, s.length - String(data['run-speed.json'].judge).length + 3);
  assert.throws(() => writeTables(s, { 'run-speed.json': { ...speeds, nosuchgun: 5 } }), /not in the game: nosuchgun/);
});
