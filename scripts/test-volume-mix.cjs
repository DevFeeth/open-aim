// volume-mix-v1: the Game and Kills volumes under the game's Master volume.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { transform, FILE, MARK, MIX } = require('../tools/patch-volume-mix.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: volume-mix-v1 is applied, and re-running changes nothing`, () => {
  const s = read();
  // volume-buses-v1 (tools/patch-volume-buses.cjs) has since replaced the level helper and split the buses
  assert.ok(s.includes(MARK) && s.includes('/* volume-buses-v1 */'));
  assert.equal(transform(s), s);
});

test(`${FILE}: the patched bundle still parses as a module`, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-volume-mix-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'b.mjs'); fs.writeFileSync(file, read());
  const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('mix levels: saved values are used, anything missing or out of range plays at full level', () => {
  const level = (saved) => {
    const g = { localStorage: { getItem: () => saved } };
    return Function('globalThis', `${MIX};return k=>__aimMixLevel(k)`)(g);
  };
  const l = level(JSON.stringify({ game: 0.3, kills: 0 }));
  assert.equal(l('game'), 0.3);
  assert.equal(l('kills'), 0);
  assert.equal(level(null)('game'), 1);
  assert.equal(level('not json')('kills'), 1);
  assert.equal(level(JSON.stringify({ game: 4, kills: '0.5' }))('game'), 1);
  assert.equal(level(JSON.stringify({ game: 4, kills: '0.5' }))('kills'), 1);
});
