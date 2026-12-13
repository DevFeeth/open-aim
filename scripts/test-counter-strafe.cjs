// counter-strafe-v1: stop detection, shot grades and the run summary (app/counter-strafe.js), and the drill.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createStopTracker, gradeShot, summarize, GOOD_MS } = require('../app/counter-strafe.js');

const binds = { moveLeft: ['KeyA'], moveRight: ['KeyD'], moveForward: ['KeyW'], moveBack: ['KeyS'] };
const still = { spreadDeg: 0.4, firingDeg: 0.4 };
const moving = { spreadDeg: 3.4, firingDeg: 0.4 };

test('letting go of the key is a "release" stop, timed from the key up', () => {
  const t = createStopTracker(binds);
  t.key('KeyA', true, 0); t.key('KeyA', false, 500);
  assert.deepStrictEqual(gradeShot(still, t.stop, 620), { grade: 'good', ms: 120, kind: 'release' });
});

test('pressing the opposite key while holding is a counter-strafe, timed from that press', () => {
  const t = createStopTracker(binds);
  t.key('KeyA', true, 0); t.key('KeyD', true, 500); t.key('KeyA', false, 520); t.key('KeyD', false, 580);
  assert.strictEqual(t.stop.kind, 'counter');
  assert.strictEqual(t.stop.t, 500);
  assert.deepStrictEqual(gradeShot(still, t.stop, 590), { grade: 'good', ms: 90, kind: 'counter' });
});

test('let go, then tap the opposite key: a counter-strafe timed from the let-go', () => {
  const t = createStopTracker(binds);
  t.key('KeyD', true, 0); t.key('KeyD', false, 400); t.key('KeyA', true, 420); t.key('KeyA', false, 470);
  assert.strictEqual(t.stop.kind, 'counter');
  assert.strictEqual(t.stop.t, 400);
});

test('holding the opposite key for long is a new movement, its let-go a new stop', () => {
  const t = createStopTracker(binds);
  t.key('KeyD', true, 0); t.key('KeyD', false, 400); t.key('KeyA', true, 420); t.key('KeyA', false, 1400);
  assert.deepStrictEqual({ t: t.stop.t, kind: t.stop.kind, from: t.stop.from }, { t: 1400, kind: 'release', from: -1 });
});

test('a shot while moving is Early; only the first still shot after a stop is timed', () => {
  const t = createStopTracker(binds);
  t.key('KeyA', true, 0);
  assert.deepStrictEqual(gradeShot(moving, t.stop, 100), { grade: 'early', ms: null, kind: null });
  t.key('KeyA', false, 500);
  assert.strictEqual(gradeShot(moving, t.stop, 540).grade, 'early');
  assert.deepStrictEqual(gradeShot(still, t.stop, 500 + GOOD_MS + 50), { grade: 'slow', ms: GOOD_MS + 50, kind: 'release' });
  assert.strictEqual(gradeShot(still, t.stop, 900).grade, null); // rest of the spray
});

test('a still shot long after the stop, or with no stop, gets no grade', () => {
  const t = createStopTracker(binds);
  assert.strictEqual(gradeShot(still, t.stop, 100).grade, null);
  t.key('KeyW', true, 0); t.key('KeyW', false, 100);
  assert.strictEqual(gradeShot(still, t.stop, 1500).grade, null);
});

test('the summary counts grades, the median time and counter-strafes', () => {
  const s = summarize([
    { grade: 'good', ms: 80, kind: 'counter' }, { grade: 'good', ms: 120, kind: 'release' },
    { grade: 'slow', ms: 300, kind: 'counter' }, { grade: 'early', ms: null, kind: null }, { grade: null },
  ]);
  assert.deepStrictEqual(s, { shots: 4, good: 2, slow: 1, early: 1, medianMs: 120, counter: 2, release: 1 });
});

test('the COUNTER-STRAFE drill: one bot at a time in front of the player, Vandal, can move, grouped in the lobby', () => {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, '../scenarios/counter-strafe.json'), 'utf8'));
  const doc = typeof j.scene.doc === 'string' ? JSON.parse(j.scene.doc) : j.scene.doc;
  assert.match(j.item.name, /^counter-strafe$/i); // counter-strafe.js turns on in the drill by this name
  assert.deepStrictEqual(doc.spawners.map((s) => s.maxAlive), [1]);
  // "never" ends the drill at the first kill: the bot has to come back, somewhere else in the spawner area
  assert.deepStrictEqual(doc.actors.map((a) => a.behaviors.find((b) => b.kind === "respawn").mode), ["reSpawner"]);
  assert.strictEqual(doc.rules.playerMovable, true);
  assert.strictEqual(doc.rules.weapon, 'vandal');
  const lobby = fs.readFileSync(path.join(__dirname, '../app/match-lobby.js'), 'utf8');
  assert.ok(lobby.includes(`"${j.item.shareCode}" /* counter-strafe-v1`));
  const main = fs.readFileSync(path.join(__dirname, '../app/main.js'), 'utf8');
  assert.ok(main.indexOf('["COUNTER-STRAFE"') > main.indexOf('["SHOT GRAPH"'), 'injected after the shot graph it wraps');
});
