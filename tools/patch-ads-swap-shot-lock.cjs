// ads-swap-shot-lock-v1 (14 Dec 2026): a gun that drops the scope after a shot (Tour de Force, Operator) blocks aiming
//   for a while (zoomLockAfterShotSeconds: 1.11 s on Tour de Force) in the page's zoom-lock countdown (Mt). A gun change
//   kept that countdown, so the next gun (Headhunter after Tour de Force) could not aim for up to ~1 s instead of its own
//   0.3 s draw. A gun change now clears it, as in VALORANT; the new gun's draw lock is set right after, and reload /
//   detain locks are set again every frame.
// ads-swap-shot-lock-v2 (14 Dec 2026): v1 also cleared it when going BACK to the gun that fired, which can't fire again
//   until its shot interval is over (the sim keeps the last shot tick across gun changes): the scope opened, the shot
//   didn't go out. The lock is now kept per gun until its end tick and given back when that gun is drawn again.
// ads-swap-shot-lock-v3 (14 Dec 2026): after a shot that drops the scope (Tour de Force, Operator, Outlaw, Marshal),
//   the scope comes back by itself when the lock ends, like after a gun change (ads-swap-hold): Hold, if the button is
//   still held; Toggle, unless the aim button was pressed during the lock.
//   node tools/patch-ads-swap-shot-lock.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const MARK = '/* ads-swap-shot-lock-v3 */';
const EDITS = [
  // per-gun end tick of the post-shot lock, next to the countdown
  ['let Pt=cs(),at=0,Dt=0,us=1,ht=1,Rn=1,$t=1,jn=0,Mt=0;', `let Pt=cs(),at=0,Dt=0,us=1,ht=1,Rn=1,$t=1,jn=0,Mt=0;${MARK}const __aimShotLockUntil=new Map;`],
  ['se.releaseZoom(),Mt=Math.ceil(Ht().zoomLockAfterShotSeconds/ve);break', 'se.releaseZoom(!0),Mt=Math.ceil(Ht().zoomLockAfterShotSeconds/ve),__aimShotLockUntil.set(Ye(),Ae.tick+Mt);break'],
  // a new scene starts its ticks again
  ['jn=0,Mt=0,se.setZoomLevelCount(Aa(F.rules.weapon))', 'jn=0,Mt=0,__aimShotLockUntil.clear(),se.setZoomLevelCount(Aa(F.rules.weapon))'],
  // the gun change: only what is left of the drawn gun's own lock (its draw lock is added right after)
  [',Ur(!0),In()),O!==null&&U(Ae.tick+1)&&', ',Ur(!0),In(),Mt=Math.max(0,(__aimShotLockUntil.get(Ye())??0)-Ae.tick)),O!==null&&U(Ae.tick+1)&&'],
  // Toggle: a click while aiming is locked cancels the pending return
  ['K=()=>{l+=1,!C&&!__aimEquipZoomBlocked&&(', 'K=()=>{l+=1,(C||__aimEquipZoomBlocked)&&e==="toggle"&&(__aimSwapHeld=!1),!C&&!__aimEquipZoomBlocked&&('],
];
function transform(s) {
  if (s.includes(MARK)) return s;
  for (const [from, to] of EDITS) {
    const n = s.split(from).length - 1;
    if (n !== 1) throw new Error(`${FILE} ${MARK}: expected 1 match, got ${n}: ${from}`);
    s = s.replace(from, () => to);
  }
  return s;
}
module.exports = { transform, FILE, MARK, EDITS };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) {
  const p = path.join(__dirname, '..', 'app/site', dir, FILE);
  fs.writeFileSync(p, transform(fs.readFileSync(p, 'utf8'))); console.log('patched', p);
}
