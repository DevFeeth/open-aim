// history-run-facts-v1 (15 Dec 2026): every run row of the History page also carries its full facts (the 3 table
//   stats plus Time, or Downed for timed tasks), as the "Latest run" card already had. The History board
//   (app/site/aim-ui/history-board.mjs) shows them when you pick any run, not only the latest one.
//   node tools/patch-history-run-facts.cjs        patches both copies of ChJ6FlD4.js
const fs = require('fs'), path = require('path');
const FILE = 'ChJ6FlD4.js';
const MARK = '/* history-run-facts-v1 */';
const EDITS = [
  ['stats:ao(e,r),form:y', `stats:ao(e,r),${MARK}facts:O0(e,r),form:y`],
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
