// preload-paths-v1 (13 Dec 2026): the page runs the game bundles from /_assets/r20261021-1/next/js/, but Vite's
// preload lists (__vite__mapDeps) name them as /next/js/. Every load then fetched and compiled a second copy of
// ~33 bundles (3.3 MB) that never runs (a module's identity is its URL), and the real modules got no preload.
// This points the JS entries of those lists at the served folder. CSS entries are left as they are.
// BwV2BbTH.js only exists in base/; its patched copy goes to app/site/ (which the server prefers over base/).
//   node tools/patch-preload-paths.cjs        patches both copies of the four bundles that carry a list
const fs = require('fs'), path = require('path');
const FILES = ['index.uPZ7wDgX.js', 'ChJ6FlD4.js', 'Dc2Dm9E6.js', 'BwV2BbTH.js'];
const MARK = '/* preload-paths-v1 */';
const HEAD = 'const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=[';
function transform(name, s) {
  if (s.includes(MARK)) return s;
  const n = s.split(HEAD).length - 1;
  if (n !== 1) throw new Error(`${name}: expected 1 preload list, got ${n}`);
  const start = s.indexOf(HEAD) + HEAD.length, end = s.indexOf(']', start);
  const list = s.slice(start, end).split('"/next/js/').join('"/_assets/r20261021-1/next/js/');
  return s.slice(0, start - HEAD.length) + MARK + HEAD + list + s.slice(end);
}
module.exports = { transform, FILES, MARK };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) for (const name of FILES) {
  const p = path.join(__dirname, '..', 'app/site', dir, name), from = fs.existsSync(p) ? p : path.join(__dirname, '..', 'base', dir, name);
  fs.writeFileSync(p, transform(name, fs.readFileSync(from, 'utf8'))); console.log('patched', p);
}
