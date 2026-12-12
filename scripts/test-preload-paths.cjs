const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { transform, FILES, MARK } = require('../tools/patch-preload-paths.cjs');
const SERVED = path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js');
const read = name => fs.readFileSync(path.join(SERVED, name), 'utf8');
const list = s => s.slice(s.indexOf(MARK)).match(/m\.f=\[([^\]]*)\]/)[1];
for (const name of FILES) {
  test(`${name}: preload list names the served folder, and re-running the patch changes nothing`, () => {
    const s = read(name);
    assert.ok(s.includes(MARK));
    assert.equal(transform(name, s), s);
    assert.ok(!list(s).includes('"/next/js/'));
    assert.ok(list(s).includes('"/_assets/r20261021-1/next/js/'));
  });
  test(`${name}: the patched bundle still parses as a module`, t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-preload-paths-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, name.replace(/\.js$/, '.mjs')); fs.writeFileSync(file, read(name));
    const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
  });
}
test('the patch only rewrites the JS entries of the preload list', () => {
  const before = 'x;const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["/next/js/A.js",null,"/next/css/a.css"])));"/next/js/B.js"';
  assert.equal(transform('t.js', before), 'x;' + MARK + 'const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["/_assets/r20261021-1/next/js/A.js",null,"/next/css/a.css"])));"/next/js/B.js"');
});
