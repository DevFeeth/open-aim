// ads-swap-shot-lock-v1 (14 Dec 2026): a gun that drops the scope after a shot (Tour de Force, Operator) blocks aiming
//   for a while (zoomLockAfterShotSeconds: 1.11 s on Tour de Force) in the page's zoom-lock countdown (Mt). A gun change
//   kept that countdown, so the next gun (Headhunter after Tour de Force) could not aim for up to ~1 s instead of its own
//   0.3 s draw. A gun change now clears it, as in VALORANT; the new gun's draw lock is set right after, and reload /
//   detain locks are set again every frame.
//   node tools/patch-ads-swap-shot-lock.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const MARK = '/* ads-swap-shot-lock-v1 */';
const FROM = ',Ur(!0),In()),O!==null&&U(Ae.tick+1)&&';
const TO = `,Ur(!0),In(),${MARK}Mt=0),O!==null&&U(Ae.tick+1)&&`;
function transform(s) {
  if (s.includes(MARK)) return s;
  const n = s.split(FROM).length - 1;
  if (n !== 1) throw new Error(`${FILE} ${MARK}: expected 1 match, got ${n}`);
  return s.replace(FROM, () => TO);
}
module.exports = { transform, FILE, MARK, FROM, TO };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) {
  const p = path.join(__dirname, '..', 'app/site', dir, FILE);
  fs.writeFileSync(p, transform(fs.readFileSync(p, 'utf8'))); console.log('patched', p);
}
