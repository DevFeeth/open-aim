// Result screen stats (OkAdunfX.js). Each patch is a string replacement that must match exactly once.
// result-details-v1 (13 Dec 2026): the result screen's "detailed" option (quality tiers, Follow-up hits, aim still
//   moving on the first shot) was never turned on by its only caller. Turn it on, and rename "Shooting while moving",
//   which measures the crosshair still moving (a flick not finished), not the player walking.
// still-shots-v1 (13 Dec 2026): "Shots standing still", the share of the run's shots with no movement error (the
//   blue part of the Shooting error graph, same 0.01 degree rule), so counter-strafing shows up after a drill. Only
//   counted in drills where the player can move (elsewhere it would always be 100%).
// still-shots-history-v1 (13 Dec 2026): the run saved to training history (al-workshop-runs-v1, which keeps extra
//   fields) gets stillShotRatio too, for the lobby's Stats chart (match-lobby.js). Not sent to online boards.
//   node tools/patch-result-stats.cjs        patches both copies of OkAdunfX.js
const fs = require('fs'), path = require('path');
const FILE = 'OkAdunfX.js';
const PATCHES = [
  { mark: '/* result-details-v1 */', edits: [
    ['function uM(e,t,n,s=null,a={}){', '/* result-details-v1 */function uM(e,t,n,s=null,a={detailed:!0}){'],
    ['{label:"Shooting while moving"', '{label:"Shooting mid-flick"'],
  ] },
  { mark: '/* still-shots-v1 */', edits: [
    // count, in the run scorer (av): firingDeg is the spray part of spreadDeg, the rest is movement error
    ['/* iso-orb-hitrate-v1 */l.shots++;', '/* iso-orb-hitrate-v1 */l.shots++;/* still-shots-v1 */e.rules.playerMovable&&typeof E.firingDeg=="number"&&(l.moveShots=(l.moveShots??0)+1,E.spreadDeg-E.firingDeg<=.01&&(l.stillShots=(l.stillShots??0)+1));'],
    [',avgKillTime:r.avgKillTime}}const dp=8', ',...e.moveShots>0?{stillShotRatio:(e.stillShots??0)/e.moveShots*100}:{},avgKillTime:r.avgKillTime}}const dp=8'],
    ['tier:c(Bn.followUp,e.followUpHitRate),delta:null,goodSign:1});', 'tier:c(Bn.followUp,e.followUpHitRate),delta:null,goodSign:1});Go(e.stillShotRatio)&&i.push({label:"Shots standing still",value:`${e.stillShotRatio.toFixed(0)}%`,tier:c({dir:1,good:75,great:88,elite:95},e.stillShotRatio),delta:null,goodSign:1});'],
  ] },
  { mark: '/* still-shots-history-v1 */', edits: [
    // Workshop drills and the game's own (pw) drills build their run record in two places
    ['hn={...Ll(pn,wt,ge),', 'hn={...Ll(pn,wt,ge),/* still-shots-history-v1 */...typeof wt.stillShotRatio=="number"?{stillShotRatio:Math.round(wt.stillShotRatio*10)/10}:{},'],
    ['Ot=Ll({shareCode:xt.shareCode,sceneHash:"",type:null,mapId:null,name:Gt.value?.name??""},wt,ge);', 'Ot={...Ll({shareCode:xt.shareCode,sceneHash:"",type:null,mapId:null,name:Gt.value?.name??""},wt,ge),...typeof wt.stillShotRatio=="number"?{stillShotRatio:Math.round(wt.stillShotRatio*10)/10}:{}};'],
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
