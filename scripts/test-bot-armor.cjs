// bot-armor-v1: bots with rules.botArmor take hits through the player's armor function. The last test runs the
// patched helper with the game's own armor function and gameplay/armor.json, so it checks the real numbers.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { transform, FILE, MARK } = require('../tools/patch-bot-armor.cjs');
const SERVED = path.join(__dirname, '..', 'app/site/_assets/r20261021-1/next/js');
const sim = () => fs.readFileSync(path.join(SERVED, FILE), 'utf8');

test(`${FILE}: bot-armor-v1 is applied on all three damage paths, and re-running changes nothing`, () => {
  const s = sim();
  assert.ok(s.includes(MARK));
  assert.equal(s.split('=__aimBotArmorHit(z,y,').length - 1, 3); // bullets, knife, Raze
  assert.equal(transform(s), s);
});

test(`${FILE}: the patched bundle still parses as a module`, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-bot-armor-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'b.mjs'); fs.writeFileSync(file, sim());
  const run = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

// The source of `function name(...){...}` in s.
function fnSource(s, name) {
  const start = s.indexOf(`function ${name}(`); assert.ok(start >= 0, name);
  let depth = 0;
  for (let i = s.indexOf('{', start); i < s.length; i++) {
    if (s[i] === '{') depth++; else if (s[i] === '}' && --depth === 0) return s.slice(start, i + 1);
  }
}
// __aimBotArmorHit from the patched sim, wired to the game's armor function (found by content, not minified name).
function botHit() {
  const game = fs.readFileSync(path.join(SERVED, 'BiMsX6Xn.js'), 'utf8');
  const armorFn = /function ([\w$]+)\(n,e,t,i\)\{const r=n\.health\?\?([\w$]+);/.exec(game);
  const kindFn = new RegExp(String.raw`function ${armorFn[1].replace('$', '\\$')}[^]*?const s=([\w$]+)\(n,e\)`).exec(game)[1];
  const startFn = new RegExp(String.raw`function ${kindFn}\(n,e\)\{const t=n\.armorKind\?\?([\w$]+)\(e\)`).exec(game)[1];
  const startSrc = new RegExp(String.raw`(?<![\w$.])${startFn}=([^;]+);`).exec(game)[1];
  const armorValues = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'gameplay/armor.json'), 'utf8'));
  const helper = fnSource(sim(), '__aimBotArmorHit');
  return Function(`const ${armorFn[2]}=100,li=${JSON.stringify(armorValues)},${startFn}=${startSrc};
    ${fnSource(game, kindFn).replace(/\bli\b/g, 'li')}
    ${fnSource(game, armorFn[1])}
    const n8=${armorFn[1]};${helper};return __aimBotArmorHit;`)();
}

test('bot armor numbers: Vandal body shots (40) and a head shot (160) against a 100 HP bot', () => {
  const hit = botHit();
  const shotsToKill = (botArmor, dmg) => {
    const bot = { health: 100 }; let n = 0;
    while (bot.health > 0 && n < 20) { bot.health = hit(bot, bot.health, dmg, { botArmor }, n); n++; }
    return n;
  };
  const bot = { health: 100 };
  assert.equal(hit(bot, 100, 40, { botArmor: 'heavy' }, 0), 100 - 40 * 0.34); // 26.4 absorbed by heavy armor
  assert.equal(Math.round(bot.armor * 10) / 10, 23.6);
  assert.equal(shotsToKill('none', 40), 3);
  assert.equal(shotsToKill('light', 40), 4);
  assert.equal(shotsToKill('heavy', 40), 4);
  assert.equal(shotsToKill(undefined, 40), 3, 'no rule: plain subtraction');
  assert.equal(shotsToKill('heavy', 160), 1);
});

// The lobby's Bot armor pick, applied to a drill by app/drill-tweaks.js when the game asks for the scene.
const tweaks = require('../app/drill-tweaks.js');
const drill = () => ({
  sceneHash: '0123456789abcdef',
  doc: JSON.stringify({
    rules: { duration: 60 },
    actors: [
      { id: 'a', body: { shape: 'humanoid' } },                 // default 150 HP
      { id: 'b', body: { shape: 'humanoid' }, health: 150 },
      { id: 'c', body: { shape: 'humanoid' }, health: 300 },    // its own health: left alone
      { id: 'd', body: { shape: 'sphere' } },
    ],
  }),
});
test('Bot armor pick: default-HP bots get 100 HP, the rule is set, records stay separate', () => {
  const out = tweaks.apply(drill(), { armor: 'light' }), doc = JSON.parse(out.doc);
  assert.equal(doc.rules.botArmor, 'light');
  assert.deepEqual(doc.actors.map((a) => a.health), [100, 100, 300, undefined]);
  assert.equal(out.sceneHash, '0123456789abcdef-alight');
});
test('Bot armor pick: no pick or a bad value leaves the drill as made', () => {
  for (const pick of [{}, { armor: 'regen' }, { armor: 'mega' }]) {
    const out = tweaks.apply(drill(), pick), doc = JSON.parse(out.doc);
    assert.equal(doc.rules.botArmor, undefined);
    assert.equal(doc.actors[0].health, undefined);
    assert.equal(out.sceneHash, '0123456789abcdef');
  }
  assert.deepEqual(tweaks.clean({ armor: 'heavy', junk: 1 }), { armor: 'heavy' });
});
test('Bot armor is offered only for drills with default-HP bots', () => {
  assert.equal(tweaks.hasArmorBots(drill()), true);
  assert.equal(tweaks.hasArmorBots({ doc: { rules: {}, actors: [{ body: { shape: 'humanoid' }, health: 300 }] } }), false);
  assert.equal(tweaks.hasArmorBots(null), false);
});
