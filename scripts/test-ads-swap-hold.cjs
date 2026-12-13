// ads-swap-hold-v1: aiming comes back after a gun change when right-click is still held.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { transform, FILE, MARK, EDITS } = require('../tools/patch-ads-swap-hold.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: ads-swap-hold-v1 is applied, and re-running changes nothing`, () => {
  const s = read();
  assert.ok(s.includes(MARK));
  for (const [, to] of EDITS) assert.ok(s.includes(to), to);
  assert.equal(transform(s), s);
});

test(`${FILE}: the patched bundle still parses as a module`, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-ads-swap-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'b.mjs'); fs.writeFileSync(file, read());
  const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

// The patched input pieces, cut from the bundle and run with the zoom state they share in the game.
function input() {
  const s = read();
  const cut = (from, end) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf(end, i) + end.length); };
  const helper = cut('let __aimSwapHeld=!1;', '__aimSwapHeld=!1};');
  const release = cut('releaseZoom(swap){', '}');
  const block = cut('setZoomBlocked($){', '}');
  return Function(`let A=0,b=1,C=!1,e="hold",__aimEquipZoomBlocked=!1,__aimZ2Latched=false,__aimScopeOpenedAt=0,held=!1;
    const re=k=>k==="ads"&&held;${helper}
    return {${release},${block},get zoom(){return A},aim(){A=1},hold(v){held=v},mode(m){e=m}};`)();
}

test('gun change with right-click held: aiming comes back once the new gun is drawn', () => {
  for (const mode of ['hold', 'toggle']) {
    const g = input(); g.mode(mode); g.hold(true); g.aim();
    g.releaseZoom(true); g.setZoomBlocked(true);   // the gun change, then the draw time
    assert.equal(g.zoom, 0, 'no zoom while drawing');
    g.setZoomBlocked(false);
    assert.equal(g.zoom, 1, mode);
  }
});

test('Toggle scope: aiming when the gun changes comes back without holding the button (v2)', () => {
  let g = input(); g.mode('toggle'); g.aim();          // clicked once, button up
  g.releaseZoom(true); g.setZoomBlocked(true); g.setZoomBlocked(false);
  assert.equal(g.zoom, 1, 'was aiming');
  g = input(); g.mode('toggle');                         // not aiming
  g.releaseZoom(true); g.setZoomBlocked(true); g.setZoomBlocked(false);
  assert.equal(g.zoom, 0, 'was not aiming');
  g = input(); g.mode('hold'); g.aim();                  // Hold: only while held
  g.releaseZoom(true); g.setZoomBlocked(true); g.setZoomBlocked(false);
  assert.equal(g.zoom, 0, 'hold, button up');
});

test('released during the draw, or another reason for the lock: no zoom comes back', () => {
  let g = input(); g.hold(true); g.aim();
  g.releaseZoom(true); g.setZoomBlocked(true); g.hold(false); g.setZoomBlocked(false);
  assert.equal(g.zoom, 0, 'button released');
  g = input(); g.hold(true); g.aim();
  g.releaseZoom(); g.setZoomBlocked(true); g.setZoomBlocked(false);  // reload or shot: unchanged
  assert.equal(g.zoom, 0, 'not a gun change');
  g = input(); g.hold(true);
  g.releaseZoom(true); g.setZoomBlocked(true); g.setZoomBlocked(false); g.hold(false);
  g.releaseZoom(); g.hold(true); g.setZoomBlocked(true); g.setZoomBlocked(false);
  assert.equal(g.zoom, 0, 'the gun change is only used once');
});
