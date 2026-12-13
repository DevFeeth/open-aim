// volume-buses-v1: every sound of the game's audio class goes to one of the seven volumes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform, FILE, MARK, BUSES, EDITS } = require('../tools/patch-volume-buses.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: volume-buses-v1 is applied, and re-running changes nothing`, () => {
  const s = read();
  assert.ok(s.includes(MARK));
  for (const [, to] of EDITS) assert.ok(s.includes(to), to.slice(0, 80));
  assert.equal(transform(s), s);
});

test(`${FILE}: every this.ensure() names one of the seven volumes`, () => {
  const s = read();
  assert.equal(s.split('this.ensure()').length - 1, 0, 'a sound with no volume of its own');
  const used = new Set([...s.matchAll(/this\.ensure\("([a-z]+)"\)/g)].map(m => m[1]));
  assert.deepEqual([...used].filter(b => !BUSES.includes(b)), []);
  assert.deepEqual(BUSES.filter(b => !used.has(b)), []);
});

test('levels: own value first, else the old Game / Kills level, else full', () => {
  const helper = EDITS[0][1];
  const level = saved => Function('globalThis', `${helper};return k=>__aimMixLevel(k)`)({ localStorage: { getItem: () => saved } });
  const l = level(JSON.stringify({ game: 0.3, kills: 0.6, steps: 0.1 }));
  assert.equal(l('steps'), 0.1);
  assert.equal(l('weapons'), 0.3);
  assert.equal(l('abilities'), 0.3);
  assert.equal(l('hits'), 0.6);
  assert.equal(l('kills'), 0.6);
  assert.equal(level(null)('enemies'), 1);
  assert.equal(level(JSON.stringify({ weapons: 4, game: 'x' }))('weapons'), 1);
});
