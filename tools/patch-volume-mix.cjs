// volume-mix-v1 (13 Dec 2026): two volumes under the game's Master volume. Every sound the game's audio class (qp in
//   OkAdunfX.js) plays goes through ensure(), which now hands out one of two buses, both under the master gain:
//   "kills" (kill and ace sounds, skin kill sounds and finishers, hit confirms) or "game" (everything else). Levels come
//   from localStorage aim-volume-mix-v1 ({game, kills}, 0..1, missing = 1), read once into globalThis.__aimVolumeMix;
//   the Settings sliders (app/volume-mix.js) update that object. In worker mode the audio class runs in the page too.
//   node tools/patch-volume-mix.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const MARK = '/* volume-mix-v1 */';
const MIX = 'function __aimMixLevel(k){const m=globalThis.__aimVolumeMix??=(()=>{try{return JSON.parse(globalThis.localStorage?.getItem("aim-volume-mix-v1")??"{}")||{}}catch{return{}}})(),v=m[k];return typeof v=="number"&&v>=0&&v<=1?v:1}';
const EDITS = [
  ['ensure(){const t=this.settings.current??bn;', 'ensure(mix){const t=this.settings.current??bn;'],
  ['const n=this.master;return n.gain.setValueAtTime(t.volume,this.context.currentTime),{context:this.context,master:n}}',
   `const n=this.master;n.gain.setValueAtTime(t.volume,this.context.currentTime);${MARK}const k=mix==="kills"?"kills":"game",b=(this.mixBus??={})[k]??=(()=>{const g=this.context.createGain();g.connect(n);return g})();b.gain.setValueAtTime(__aimMixLevel(k),this.context.currentTime);return{context:this.context,master:b}}`],
  ['this.context=null,this.master=null}', 'this.context=null,this.master=null,this.mixBus=null}'],
  // kills: hit confirms (gun, character parts, knife on a bot) and kill sounds (skin kills go through playSkinKill)
  ['const a=this.ensure();a&&(/* aim-hit-sound */', 'const a=this.ensure("kills");a&&(/* aim-hit-sound */'],
  ['a??=this.ensure();if(a)played=__aimPlayHitFeedback', 'a??=this.ensure("kills");if(a)played=__aimPlayHitFeedback'],
  ['const a=this.ensure();return a?__aimPlayHitFeedback(a.context,a.master,"body")', 'const a=this.ensure("kills");return a?__aimPlayHitFeedback(a.context,a.master,"body")'],
  ['const local=this.ensure();', 'const local=this.ensure("kills");'],
  ['const a=this.ensure();if(!a)return!1;const o=a.context.currentTime,r=O0(', 'const a=this.ensure("kills");if(!a)return!1;const o=a.context.currentTime,r=O0('],
];
function transform(s) {
  if (s.includes(MARK)) return s;
  for (const [from, to] of EDITS) {
    const n = s.split(from).length - 1;
    if (n !== 1) throw new Error(`${FILE} ${MARK}: expected 1 match, got ${n}: ${from}`);
    s = s.replace(from, () => to);
  }
  // the level helper sits before the audio class, at module level
  const at = s.indexOf('class qp{');
  if (at < 0 || s.indexOf('class qp{', at + 1) >= 0) throw new Error(`${FILE} ${MARK}: audio class qp not found once`);
  return s.slice(0, at) + MIX + ';' + s.slice(at);
}
module.exports = { transform, FILE, MARK, EDITS, MIX };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) {
  const p = path.join(__dirname, '..', 'app/site', dir, FILE);
  fs.writeFileSync(p, transform(fs.readFileSync(p, 'utf8'))); console.log('patched', p);
}
