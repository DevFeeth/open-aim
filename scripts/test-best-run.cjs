// best-run-v1: the best earlier run and the "vs your best" rows (app/best-run.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pickBest, compare } = require('../app/best-run.js');

const run = (o) => ({ shareCode: 'aaaaaaaaaaaaaaaa', sceneHash: 'h1', end: 'time', createdAt: 100, ...o });

test('the best is the highest score of the same drill with the same picks, before this run, not deleted', () => {
  const now = run({ id: 'now', score: 900, createdAt: 500 });
  const runs = [
    now,
    run({ id: 'a', score: 700 }),
    run({ id: 'b', score: 800 }),
    run({ id: 'other-rank', score: 5000, sceneHash: 'h1-rgold' }),
    run({ id: 'other-drill', score: 5000, shareCode: 'bbbbbbbbbbbbbbbb' }),
    run({ id: 'deleted', score: 5000, deletedAt: 1 }),
    run({ id: 'later', score: 5000, createdAt: 900 }),
  ];
  assert.strictEqual(pickBest(runs, now, false).id, 'b');
});

test('a timed drill: the fastest cleared run is the best, unfinished runs do not count', () => {
  const now = run({ id: 'now', end: 'cleared', seconds: 20, createdAt: 500 });
  const runs = [now, run({ id: 'slow', end: 'cleared', seconds: 25 }), run({ id: 'fast', end: 'cleared', seconds: 18 }), run({ id: 'dnf', end: 'time', seconds: 5 })];
  assert.strictEqual(pickBest(runs, now, true).id, 'fast');
  const c = compare(now, pickBest(runs, now, true), true);
  assert.deepStrictEqual(c.head, { kind: 'off', by: 2 });
  assert.strictEqual(c.rows[0].better, false);
});

test('rows compare with the best run, each in its own good direction', () => {
  const now = run({ id: 'now', score: 1000, accuracy: 50, killed: 10, headshots: 5, avgKillTime: 400, firstShotHitRate: 30 });
  const best = run({ id: 'b', score: 900, accuracy: 55, killed: 10, headshots: 5, avgKillTime: 500, firstShotHitRate: 30 });
  const { rows, head } = compare(now, best, false);
  assert.deepStrictEqual(head, { kind: 'record', by: 100 });
  const by = Object.fromEntries(rows.map((r) => [r.label, r.better]));
  assert.deepStrictEqual(by, { Score: true, 'Hit rate': false, Headshots: null, 'Avg. kill time': true, 'First-shot hits': null });
});

test('the first run of a drill has nothing to compare with', () => {
  const now = run({ id: 'now', score: 10 });
  assert.strictEqual(pickBest([now], now, false), null);
  assert.deepStrictEqual(compare(now, null, false).head, { kind: 'first' });
});

test('injected after the counter-strafe coach, which puts its summary in the same column', () => {
  const main = fs.readFileSync(path.join(__dirname, '../app/main.js'), 'utf8');
  assert.ok(main.indexOf('["BEST RUN"') > 0);
  const coach = fs.readFileSync(path.join(__dirname, '../app/counter-strafe.js'), 'utf8');
  assert.ok(coach.includes('window.__aimRunSide'));
});
