// headshots-only-all-v1: the lobby's Headshots only pick turns on rules.headshotOnly in every drill where you shoot,
// map drills included; tracking drills (rules.trackNoFire) are left as they are.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { apply } = require('../app/drill-tweaks.js');

const scene = (rules, name = 'A main attack') => ({ name, sceneHash: 'h', doc: JSON.stringify({ rules, environment: { map: 'ascent' }, actors: [] }) });
const rulesOf = (s) => JSON.parse(s.doc).rules;

test('Headshots only applies to a map drill', () => {
  assert.equal(rulesOf(apply(scene({ duration: 60 }), { heads: true })).headshotOnly, true);
});

test('Headshots only leaves tracking drills alone', () => {
  assert.equal(rulesOf(apply(scene({ duration: 60, trackNoFire: true }), { heads: true })).headshotOnly, undefined);
});

test('no pick, no headshot rule', () => {
  assert.equal(rulesOf(apply(scene({ duration: 60 }), {})).headshotOnly, undefined);
});
