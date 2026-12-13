// sound-levels-v1: a skin sound added without rerunning tools/measure-sound-levels.cjs would play at its own level.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { skinFiles } = require('../tools/measure-sound-levels.cjs');
const APP = path.join(__dirname, '..', 'app');

test('every skin sound has its measured level (cd app && npx electron ../tools/measure-sound-levels.cjs)', () => {
  const { gain } = JSON.parse(fs.readFileSync(path.join(APP, 'site/aim-audio/levels.json'), 'utf8'));
  const files = skinFiles().map(f => f.url);
  assert.ok(files.length > 300, `found the skin sounds (${files.length})`);
  assert.deepEqual(files.filter(f => !(f in gain)), [], 'sounds not measured');
  assert.deepEqual(Object.keys(gain).filter(f => !files.includes(f)), [], 'measured sounds that are gone');
  const bad = Object.entries(gain).filter(([, g]) => !(g >= 0.09 && g <= 4));
  assert.deepEqual(bad, [], 'gains between -21 dB and +12 dB');
});

test('the levels are applied from the first moments of the page', () => {
  const main = fs.readFileSync(path.join(APP, 'main.js'), 'utf8');
  assert.match(main, /STARTUP_SCREEN_RUN = uiScriptRun\("SOUND LEVELS", SOUND_LEVELS_JS\)/);
  const hook = fs.readFileSync(path.join(APP, 'sound-levels.js'), 'utf8');
  assert.match(hook, /\/aim-audio\/levels\.json/);
});
