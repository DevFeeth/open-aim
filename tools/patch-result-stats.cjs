// Result screen stats (OkAdunfX.js). Each patch is a string replacement that must match exactly once.
// result-details-v1 (13 Dec 2026): the result screen's "detailed" option (quality tiers, Follow-up hits, aim still
//   moving on the first shot) was never turned on by its only caller. Turn it on, and rename "Shooting while moving",
//   which measures the crosshair still moving (a flick not finished), not the player walking.
//   node tools/patch-result-stats.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const PATCHES = [
  { mark: '/* result-details-v1 */', edits: [
    ['function uM(e,t,n,s=null,a={}){', '/* result-details-v1 */function uM(e,t,n,s=null,a={detailed:!0}){'],
    ['{label:"Shooting while moving"', '{label:"Shooting mid-flick"'],
  ] },
];
function transform(s) {
  for (const { mark, edits } of PATCHES) {
    if (s.includes(mark)) continue;
    for (const [from, to] of edits) {
      const n = s.split(from).length - 1;
      if (n !== 1) throw new Error(`${FILE} ${mark}: expected 1 match, got ${n}: ${from}`);
      s = s.replace(from, () => to);
    }
  }
  return s;
}
module.exports = { transform, PATCHES, FILE };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) {
  const p = path.join(__dirname, '..', 'app/site', dir, FILE);
  fs.writeFileSync(p, transform(fs.readFileSync(p, 'utf8'))); console.log('patched', p);
}
