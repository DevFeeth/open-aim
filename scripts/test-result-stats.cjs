const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { transform, PATCHES, FILE } = require('../tools/patch-result-stats.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: every result-stats patch is applied, and re-running changes nothing`, () => {
  const s = read();
  for (const { mark, edits } of PATCHES) {
    assert.ok(s.includes(mark), mark);
    for (const [, to] of edits) assert.ok(s.includes(to), to);
  }
  assert.equal(transform(s), s);
});

test(`${FILE}: the patched bundle still parses as a module`, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-result-stats-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'b.mjs'); fs.writeFileSync(file, read());
  const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('a patch whose anchor is gone fails loudly', () => {
  assert.throws(() => transform('nothing to patch here'), /expected 1 match, got 0/);
});
