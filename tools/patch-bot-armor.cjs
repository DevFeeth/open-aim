// bot-armor-v1 (13 Dec 2026): rules.botArmor = "light" | "heavy" gives the bots the player's armor. Every place a
//   bot loses health (bullets and pellets, knife, Raze blasts) goes through __aimBotArmorHit, which applies the
//   player's own armor function (M5 in BiMsX6Xn.js, imported here as n8) with the values of gameplay/armor.json.
//   Without the rule, or with "none", a hit is a plain subtraction as before. A respawned bot is a new actor, so its
//   armor starts full. The rule is set per drill by app/bot-armor.js through main.js.
//   node tools/patch-bot-armor.cjs        patches both copies of CnrSARj_.js
const fs = require('fs'), path = require('path');
const FILE = 'CnrSARj_.js';
const MARK = '/* bot-armor-v1 */';
const EDITS = [
  ["from '/local/presented-hitboxes.mjs';", `from '/local/presented-hitboxes.mjs';
${MARK}function __aimBotArmorHit(z,y,dmg,rules,tick){const k=rules.botArmor;if(k!=="light"&&k!=="heavy")return y-dmg;z.health=y;return n8(z,{startArmor:k},dmg,tick).healthAfter}`],
  // bullets and pellets
  ['IA=y-(V.__dmg!==void 0&&bA.get(z.templateId)?.dotBody===!0?V.__dmg/(V.part==="head"?2:1):V.__dmg??_g(jA(),$,V.distance))*(V.wallbang??1);',
   'IA=__aimBotArmorHit(z,y,(V.__dmg!==void 0&&bA.get(z.templateId)?.dotBody===!0?V.__dmg/(V.part==="head"?2:1):V.__dmg??_g(jA(),$,V.distance))*(V.wallbang??1),A.rules,U);'],
  // knife
  ['const hp=y-dmg;if(z.health=hp,hp>0)', 'const hp=__aimBotArmorHit(z,y,dmg,A.rules,U);if(z.health=hp,hp>0)'],
  // Raze blasts
  ['const hp=y-w;z.health=hp;', 'const hp=__aimBotArmorHit(z,y,w,A.rules,U);z.health=hp;'],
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
