// import-skin-info-v1: every Collection skin has its rarity / collection entry (tools/import-skin-info.cjs).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { collectionWeapons, NOT_IN_VALORANT } = require('../tools/import-skin-info.cjs');
const DIR = path.join(__dirname, '..', 'app/site/aim-ui/collection');
const info = JSON.parse(fs.readFileSync(path.join(DIR, 'info.json'), 'utf8'));

test('every Collection skin has an entry (run tools/import-skin-info.cjs after adding skins)', () => {
  const missing = [];
  for (const w of collectionWeapons()) for (const s of w.skins)
    if (!NOT_IN_VALORANT.has(s.name) && !info.skins[`${w.id}/${s.id}`]) missing.push(`${w.id}/${s.id}`);
  assert.deepEqual(missing, []);
});

test('rarities are known and their icons are there', () => {
  for (const [key, t] of Object.entries(info.tiers)) {
    assert.match(t.color, /^#[0-9a-f]{6}$/i, key);
    assert.ok(fs.existsSync(path.join(DIR, '..', '..', t.icon)), t.icon);
  }
  for (const [id, s] of Object.entries(info.skins)) assert.ok(s.tier === null || info.tiers[s.tier], id);
});
