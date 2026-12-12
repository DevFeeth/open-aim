// The installed game starts from app/worker-test-main.cjs, which patches several game files as the server reads
// them (fs.readFileSync hook) and asserts that every anchor is found. Those asserts only run in the installed
// game, so a change that breaks an anchor still passes `npm start`. This runs the hooks in plain Node, with a
// stand-in for Electron (isPackaged: true, like the installed game) and without starting main.js.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const LAUNCHER = path.join(ROOT, 'app', 'worker-test-main.cjs');
const SITE = path.join(ROOT, 'app', 'site');
const BUNDLES = ['BiMsX6Xn.js', 'Dc2Dm9E6.js', 'OkAdunfX.js'];
const FILES = [
  ...BUNDLES.flatMap(n => [path.join(SITE, '_assets/r20261021-1/next/js', n), path.join(SITE, 'next/js', n)]),
  ...['local/threaded-game-bridge.mjs', 'local/recording-clock.mjs', 'aim-audio/arcane-sheriff.mjs', 'aim-ui/scenario-loading.mjs'].map(f => path.join(SITE, f)),
];

// Child: load the launcher with the stand-in, read each file through its hook, report {file, changed, error, out}.
if (process.env.AIM_WORKER_PATCH_CHILD) {
  const Module = require('node:module');
  const fake = { app: { isPackaged: true, commandLine: { appendSwitch() {} }, on() {}, whenReady: () => new Promise(() => {}), exit() {} } };
  const load = Module._load;
  Module._load = function (request, ...rest) { return request === 'electron' ? fake : load.call(this, request, ...rest); };
  const compile = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) { return path.basename(filename) === 'main.js' ? undefined : compile.call(this, content, filename); };
  const raw = p => Buffer.from(fs.readFileSync(p, { encoding: null }));
  const originals = Object.fromEntries(JSON.parse(process.env.AIM_WORKER_PATCH_CHILD).map(p => [p, raw(p).toString('utf8')]));
  require(LAUNCHER);
  const outDir = process.env.AIM_WORKER_PATCH_OUT;
  const report = Object.keys(originals).map((file, i) => {
    try {
      const s = String(fs.readFileSync(file, 'utf8'));
      const out = path.join(outDir, i + path.extname(file).replace('.js', '.mjs')); fs.writeFileSync(out, s);
      return { file, changed: s !== originals[file], out };
    } catch (e) { return { file, error: String(e && e.message || e) }; }
  });
  process.stdout.write(JSON.stringify(report));
  process.exit(0);
}

function runHooks(files, t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-worker-patches-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', maxBuffer: 1 << 24,
    env: { ...process.env, AIM_WORKER_PATCH_CHILD: JSON.stringify(files), AIM_WORKER_PATCH_OUT: dir } });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}

test('every installed-game patch finds its anchor, and the patched files still parse', t => {
  for (const r of runHooks(FILES, t)) {
    const name = path.relative(ROOT, r.file);
    assert.equal(r.error, undefined, `${name}: ${r.error}`);
    assert.ok(r.changed, `${name}: the launcher no longer patches this file`);
    const check = spawnSync(process.execPath, ['--check', r.out], { encoding: 'utf8' });
    assert.equal(check.status, 0, `${name} no longer parses after patching:\n${check.stderr}`);
  }
});

test('a missing anchor is reported', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-worker-broken-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const broken = path.join(dir, 'site', 'next', 'js', 'BiMsX6Xn.js');
  fs.mkdirSync(path.dirname(broken), { recursive: true });
  fs.writeFileSync(broken, fs.readFileSync(FILES[0], 'utf8').replace('function lU(n){', 'function lU_(n){'));
  const [r] = runHooks([broken], t);
  assert.ok(r.error, 'the launcher accepted a bundle without its anchor');
});
