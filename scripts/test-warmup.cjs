// warmup-v1: the 5-min warm-up in app/playlist.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../app/playlist.js'), 'utf8');
const block = /const WARMUP_ITEMS = \[([\s\S]*?)\];/.exec(source);

test('the warm-up is five 1-minute drills, each still a bundled drill with the expected name', () => {
  assert.ok(block, 'WARMUP_ITEMS not found');
  const items = [...block[1].matchAll(/code: "([0-9a-f]{16})", rounds: 1, secs: 60 \}, \/\/ ([^:\n]+)/g)].map((m) => ({ code: m[1], name: m[2].trim() }));
  assert.strictEqual(items.length, 5);
  const names = new Map();
  for (const f of fs.readdirSync(path.join(__dirname, '../scenarios')).filter((f) => f.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, '../scenarios', f), 'utf8'));
    names.set(j.item.shareCode, j.item.name);
  }
  for (const it of items) assert.strictEqual(names.get(it.code), it.name, `warm-up drill ${it.code}`);
});

test('the warm-up is never saved with your playlists and cannot be changed', () => {
  assert.match(source, /const find = \(id\) => \(id === WARMUP\.id \? WARMUP : mine\(\)\.find/);
  assert.doesNotMatch(source, /saveMine\([^)]*WARMUP/);
  assert.match(source, /if \(p\.ro && val !== "start"\) return;/);
  assert.match(source, /count: \(\) => all\(\)\.length \+ 1/, "the Playlists count includes the warm-up");
});
