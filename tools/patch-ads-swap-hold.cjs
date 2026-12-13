// ads-swap-hold-v1 (13 Dec 2026): aiming came back only after releasing and pressing right-click again when the gun was
//   changed while aiming. A gun change drops the zoom and blocks it while the new gun is drawn; when that block ends and
//   the aim button is still held, the first zoom level comes back. Only after a gun change: shots (Operator), reloads
//   and ability locks are unchanged.
// ads-swap-hold-v2 (14 Dec 2026): Toggle scope remembers whether you were aiming when the gun changed and aims again
//   once the new gun is drawn, button held or not (a click took it off, a click is what you'd need to get it back).
//   Hold to scope is unchanged: only while the button is held.
//   node tools/patch-ads-swap-hold.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const MARK = '/* ads-swap-hold-v2 */';
const EDITS = [
  // the flag, and the check run when a zoom block ends (in the input closure, next to re() and the zoom state)
  ['let D=0,H=!1,ee=null,oe=!1;', `let D=0,H=!1,ee=null,oe=!1;${MARK}let __aimSwapHeld=!1;const __aimSwapRescope=()=>{if(C||__aimEquipZoomBlocked)return;__aimSwapHeld&&A===0&&b>0&&(e==="toggle"||re("ads"))&&(A=1,__aimScopeOpenedAt=performance.now());__aimSwapHeld=!1};`],
  ['releaseZoom(){A=0,__aimZ2Latched=false}', 'releaseZoom(swap){__aimSwapHeld=!!swap&&(e!=="toggle"||A>0),A=0,__aimZ2Latched=false}'],
  ['setZoomBlocked($){C=$}', 'setZoomBlocked($){const was=C;C=$;was&&!C&&__aimSwapRescope()}'],
  ['else if(was&&e==="hold"&&(re("ads")||__aimZ2Latched)&&!C&&b>0)A=__aimZ2Latched?Math.min(2,b):1;}',
   'else if(was&&e==="hold"&&(re("ads")||__aimZ2Latched)&&!C&&b>0)A=__aimZ2Latched?Math.min(2,b):1;was&&!__aimEquipZoomBlocked&&__aimSwapRescope();}'],
  // the gun change
  ['$e!==M&&(M=$e,se.releaseZoom(),se.setZoomLevelCount(Aa(Ye()))', '$e!==M&&(M=$e,se.releaseZoom(!0),se.setZoomLevelCount(Aa(Ye()))'],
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
