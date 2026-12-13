// ads-swap-shot-lock-v1: a gun change clears the previous gun's post-shot zoom lock (Tour de Force -> Headhunter).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform, FILE, MARK, TO } = require('../tools/patch-ads-swap-shot-lock.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: ads-swap-shot-lock-v1 is applied once, and re-running changes nothing`, () => {
  const s = read();
  assert.equal(s.split(MARK).length - 1, 1);
  assert.ok(s.includes(TO));
  assert.equal(transform(s), s);
});

// The patched gun-change statement, cut from the bundle and run with stand-ins for the game's state (128 ticks/s).
function gunChange(state) {
  const s = read(), i = s.indexOf('$e!==M&&(M=$e,se.releaseZoom(!0),');
  const code = s.slice(i, s.indexOf(';', s.indexOf('Mt=Math.max(Mt,O+hl(Ye())-Ae.tick))', i)) + 1);
  const run = new Function('st', `let {$e,M,Mt,O,Ae,Dt}=st;const se={releaseZoom(){},setZoomLevelCount(){},setZoomBlocked(){}};
    const Ye=()=>M,Aa=()=>1,Ur=()=>{},In=()=>{},hl=w=>({headhunter:39,tourdeforce:77})[w],U=t=>O!==null&&t-O<hl(Ye());
    ${code}return Mt;`);
  return run(state);
}

test('Tour de Force shot lock does not carry over to the Headhunter: only its 0.3 s draw', () => {
  // ~1 s of the Tour de Force's 1.11 s lock left, gun changed this tick
  assert.equal(gunChange({ $e: 'headhunter', M: 'tourdeforce', Mt: 128, O: 1000, Ae: { tick: 1000 }, Dt: 1 }), 39);
});

test('no gun change: the shot lock stays', () => {
  assert.equal(gunChange({ $e: 'tourdeforce', M: 'tourdeforce', Mt: 128, O: null, Ae: { tick: 1000 }, Dt: 1 }), 128);
});
