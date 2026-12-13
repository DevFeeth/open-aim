// volume-buses-v1 (13 Dec 2026): seven volumes under the game's Master volume instead of two (volume-mix-v1, Game and
//   Kills). Every this.ensure() of the game's audio class (qp in OkAdunfX.js) names its bus:
//     weapons   your shots, knife on a wall, jams; and every sound played with the plain audio.ensure() (skin equip,
//               reload and inspect in local-customization.js, the skin modules)
//     enemies   bot shots, bot sounds, you getting hurt
//     steps     your footsteps and landings, bot footsteps
//     kills     kill and ace sounds, skin kills and finishers, grid target breaks
//     hits      hit confirms (head, body, knife on a bot)
//     abilities the agent kits (Jett, Neon, Reyna, Iso, Raze: aimCreateJettAudio) and flashes
//     ui        tracking blips
//   Levels in localStorage aim-volume-mix-v1 ({bus: 0..1}). A bus never set takes the old Game level (kills and hits:
//   the old Kills level), so settings from volume-mix-v1 keep sounding the same. Applied on top of volume-mix-v1.
//   node tools/patch-volume-buses.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const MARK = '/* volume-buses-v1 */';
const BUSES = ['weapons', 'enemies', 'steps', 'kills', 'hits', 'abilities', 'ui'];
const OLD_MIX = 'function __aimMixLevel(k){const m=globalThis.__aimVolumeMix??=(()=>{try{return JSON.parse(globalThis.localStorage?.getItem("aim-volume-mix-v1")??"{}")||{}}catch{return{}}})(),v=m[k];return typeof v=="number"&&v>=0&&v<=1?v:1}';
const NEW_MIX = `${MARK}const __aimMixBuses=${JSON.stringify(BUSES)};function __aimMixLevel(k){const m=globalThis.__aimVolumeMix??=(()=>{try{return JSON.parse(globalThis.localStorage?.getItem("aim-volume-mix-v1")??"{}")||{}}catch{return{}}})(),ok=v=>typeof v=="number"&&v>=0&&v<=1,v=m[k],old=m[k==="kills"||k==="hits"?"kills":"game"];return ok(v)?v:ok(old)?old:1}`;
const EDITS = [
  [OLD_MIX, NEW_MIX],
  ['const k=mix==="kills"?"kills":"game"', 'const k=__aimMixBuses.includes(mix)?mix:"weapons"'],
  ['aimCreateJettAudio({ensure:()=>this.ensure(),', 'aimCreateJettAudio({ensure:()=>this.ensure("abilities"),'],
  ['flash=Kp(()=>this.ensure());', 'flash=Kp(()=>this.ensure("abilities"));'],
  ['playTrackBlip(){const a=this.ensure()', 'playTrackBlip(){const a=this.ensure("ui")'],
  ['warmTrackBlip(){const a=this.ensure()', 'warmTrackBlip(){const a=this.ensure("ui")'],
  ['playFire(t=null){if(t==="bladestorm")return;const n=this.ensure()', 'playFire(t=null){if(t==="bladestorm")return;const n=this.ensure("weapons")'],
  ['playEnemyFire(t,n=null){const s=this.ensure()', 'playEnemyFire(t,n=null){const s=this.ensure("enemies")'],
  ['const a=this.ensure();return a?__aimWarmGridTarget(', 'const a=this.ensure("kills");return a?__aimWarmGridTarget('],
  ['const a=this.ensure();return a?__aimPlayGridTarget(', 'const a=this.ensure("kills");return a?__aimPlayGridTarget('],
  ['const a=this.ensure();return a?__aimWarmHitFeedback(', 'const a=this.ensure("hits");return a?__aimWarmHitFeedback('],
  ['a??=this.ensure("kills");if(a)played=__aimPlayHitFeedback', 'a??=this.ensure("hits");if(a)played=__aimPlayHitFeedback'],
  ['const a=this.ensure("kills");return a?__aimPlayHitFeedback(a.context,a.master,"body")', 'const a=this.ensure("hits");return a?__aimPlayHitFeedback(a.context,a.master,"body")'],
  ['const a=this.ensure();return a?__aimPlayHitFeedback(a.context,a.master,"knife")', 'const a=this.ensure("weapons");return a?__aimPlayHitFeedback(a.context,a.master,"knife")'],
  ['warmHurtSound(){const t=this.ensure()', 'warmHurtSound(){const t=this.ensure("enemies")'],
  ['playHurt(){const t=this.ensure()', 'playHurt(){const t=this.ensure("enemies")'],
  ['const a=this.ensure("kills");a&&(/* aim-hit-sound */', 'const a=this.ensure("hits");a&&(/* aim-hit-sound */'],
  ['playBotSounds(list,cam){/* copycat-jett-arms-v1 */const a=this.ensure()', 'playBotSounds(list,cam){/* copycat-jett-arms-v1 */const a=this.ensure("enemies")'],
  ['playBotSteps(list,cam){/* bot-steps-v2 */const a=this.ensure()', 'playBotSteps(list,cam){/* bot-steps-v2 */const a=this.ensure("steps")'],
  ['playFootstep(){const t=this.ensure()', 'playFootstep(){const t=this.ensure("steps")'],
  ['playLanding(){const t=this.ensure()', 'playLanding(){const t=this.ensure("steps")'],
  ['playJam(){const t=this.ensure()', 'playJam(){const t=this.ensure("weapons")'],
];
function transform(s) {
  if (s.includes(MARK)) return s;
  for (const [from, to] of EDITS) {
    const n = s.split(from).length - 1;
    if (n !== 1) throw new Error(`${FILE} ${MARK}: expected 1 match, got ${n}: ${from.slice(0, 90)}`);
    s = s.replace(from, () => to);
  }
  return s;
}
module.exports = { transform, FILE, MARK, BUSES, EDITS };
if (require.main === module) for (const dir of ['next/js', '_assets/r20261021-1/next/js']) {
  const p = path.join(__dirname, '..', 'app/site', dir, FILE);
  fs.writeFileSync(p, transform(fs.readFileSync(p, 'utf8'))); console.log('patched', p);
}
