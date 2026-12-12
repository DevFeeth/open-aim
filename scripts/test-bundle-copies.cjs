// The game bundles live twice: app/site/_assets/r20261021-1/next/js/ (the copy the page runs) and
// app/site/next/js/ (only fetched by Vite's preload lists). A patch applied to one copy only is easy to miss,
// so every file must be byte-identical in both, apart from the known exceptions below.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const SERVED = 'app/site/_assets/r20261021-1/next/js', PLAIN = 'app/site/next/js';
// Files that may differ: name -> why.
const EXCEPTIONS = {
  'map-collision-fixes.mjs': 'the plain copy only re-exports the served one',
  'hud-frame-scheduler.mjs': 'exists only next to the served copy',
};
const list = dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => /\.m?js$/.test(f));
test('both copies of the game bundles are identical', () => {
  const plain = new Set(list(PLAIN)), served = new Set(list(SERVED));
  const problems = [];
  for (const name of new Set([...plain, ...served])) {
    if (EXCEPTIONS[name]) continue;
    if (!plain.has(name) || !served.has(name)) { problems.push(`${name}: only in ${plain.has(name) ? PLAIN : SERVED}`); continue; }
    if (!fs.readFileSync(path.join(ROOT, PLAIN, name)).equals(fs.readFileSync(path.join(ROOT, SERVED, name)))) problems.push(`${name}: copies differ`);
  }
  assert.deepEqual(problems, [], 'Apply the change to both folders (tools/patch-*.cjs do this).');
});
