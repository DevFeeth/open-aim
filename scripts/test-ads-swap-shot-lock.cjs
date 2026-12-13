// ads-swap-shot-lock-v2: a gun change gives the drawn gun only its own post-shot zoom lock (Tour de Force -> Headhunter
// -> Tour de Force).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform, FILE, MARK, EDITS } = require('../tools/patch-ads-swap-shot-lock.cjs');
const read = () => fs.readFileSync(path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js', FILE), 'utf8');

test(`${FILE}: ads-swap-shot-lock-v2 is applied once, and re-running changes nothing`, () => {
  const s = read();
  assert.equal(s.split(MARK).length - 1, 1);
  for (const [, to] of EDITS) assert.equal(s.split(to).length - 1, 1, to);
  assert.equal(transform(s), s);
});

// The patched gun-change statement, cut from the bundle and run with stand-ins for the game's state (128 ticks/s:
// Headhunter draw 39 ticks, Tour de Force draw 77, Tour de Force post-shot lock 143).
function gunChange(locks, state) {
  const s = read(), i = s.indexOf('$e!==M&&(M=$e,se.releaseZoom(!0),');
  const code = s.slice(i, s.indexOf(';', s.indexOf('Mt=Math.max(Mt,O+hl(Ye())-Ae.tick))', i)) + 1);
  const run = new Function('__aimShotLockUntil', 'st', `let {$e,M,Mt,O,Ae,Dt}=st;const se={releaseZoom(){},setZoomLevelCount(){},setZoomBlocked(){}};
    const Ye=()=>M,Aa=()=>1,Ur=()=>{},In=()=>{},hl=w=>({headhunter:39,tourdeforce:77})[w],U=t=>O!==null&&t-O<hl(Ye());
    ${code}return Mt;`);
  return run(new Map(Object.entries(locks)), state);
}

test('Tour de Force shot lock does not carry over to the Headhunter: only its 0.3 s draw', () => {
  assert.equal(gunChange({ tourdeforce: 1143 }, { $e: 'headhunter', M: 'tourdeforce', Mt: 128, O: 1015, Ae: { tick: 1015 } }), 39);
});

test('back to the Tour de Force before it can fire again: the scope waits for the rest of its lock', () => {
  assert.equal(gunChange({ tourdeforce: 1143 }, { $e: 'tourdeforce', M: 'headhunter', Mt: 0, O: 1050, Ae: { tick: 1050 } }), 93);
  // lock over sooner than the draw: the draw decides
  assert.equal(gunChange({ tourdeforce: 1143 }, { $e: 'tourdeforce', M: 'headhunter', Mt: 0, O: 1100, Ae: { tick: 1100 } }), 77);
});

test('no gun change: the shot lock stays', () => {
  assert.equal(gunChange({ tourdeforce: 1143 }, { $e: 'tourdeforce', M: 'tourdeforce', Mt: 128, O: null, Ae: { tick: 1015 } }), 128);
});

// v3: the scope comes back after a shot's lock. The patched input pieces, cut from the bundle (as in test-ads-swap-hold).
function input() {
  const s = read();
  const cut = (from, end) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf(end, i) + end.length); };
  const helper = cut('let __aimSwapHeld=!1;', '__aimSwapHeld=!1};');
  const press = cut('K=()=>{l+=1,', '}');
  return Function(`let A=0,b=1,C=!1,e="hold",l=0,__aimEquipZoomBlocked=!1,__aimZ2Latched=false,__aimScopeOpenedAt=0,held=!1;
    const re=k=>k==="ads"&&held,__aimZ2KeyOnly=()=>!1;${helper}const ${press};
    return {${cut('releaseZoom(swap){', '}')},${cut('setZoomBlocked($){', '}')},click:K,get zoom(){return A},hold(v){held=v},mode(m){e=m}};`)();
}
const shot = g => { g.releaseZoom(true); g.setZoomBlocked(true); };   // what the shot path does, then the lock frames

test('after a scoped shot the scope comes back when the lock ends: Toggle, and Hold while held', () => {
  let g = input(); g.mode('toggle'); g.click(); assert.equal(g.zoom, 1);
  shot(g); assert.equal(g.zoom, 0, 'dropped by the shot'); g.setZoomBlocked(false);
  assert.equal(g.zoom, 1, 'toggle');
  g = input(); g.hold(true); g.click(); shot(g); g.setZoomBlocked(false);
  assert.equal(g.zoom, 1, 'hold, held');
  g = input(); g.hold(true); g.click(); shot(g); g.hold(false); g.setZoomBlocked(false);
  assert.equal(g.zoom, 0, 'hold, released during the lock');
});

test('Toggle: a click during the lock cancels the return', () => {
  const g = input(); g.mode('toggle'); g.click(); shot(g);
  g.click(); assert.equal(g.zoom, 0, 'the click itself does not scope');
  g.setZoomBlocked(false); assert.equal(g.zoom, 0);
});
