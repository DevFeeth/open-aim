// app/site/local/presented-hitboxes.mjs decides which target positions a shot is judged against: the frame that was
// on screen when the button went down (at most 250 ms old), otherwise the live simulation. These tests pin that choice.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const MODULE = pathToFileURL(path.join(__dirname, '..', 'app/site/local/presented-hitboxes.mjs')).href;

let clock = 0; // ms since performance.timeOrigin, as seen by the module
performance.now = () => clock;
const at = ms => performance.timeOrigin + ms;
const clone = a => ({ ...a, position: { ...a.position } });
const live = { id: 1, bornTick: 5, templateId: 't', position: { x: 100, y: 0, z: 0 } };

let ph, owner;
beforeEach(async () => {
  ph ??= await import(MODULE);
  owner = {}; // a new owner drops the frames of the previous test
  ph.consumePresentedPress();
});
// Publishes a frame at `ms` where the bot is drawn at x = `x`.
function frame(ms, x, actor = live) {
  clock = ms;
  const f = ph.beginPresentedFrame(owner, ms);
  ph.addPresentedTarget(f, actor, { x, y: 0, z: 0 }, 0.5, null);
  f.camera = { x: 0, y: 1.6, z: x };
  ph.finishPresentedFrame(f);
}
const shotX = () => ph.presentedTargetsForShot([live], clone)[0].pose.position.x;

test('the first shot uses the last frame drawn before the click', () => {
  frame(0, 1); frame(10, 2); frame(20, 3);
  ph.markPresentedPress(at(15));
  clock = 18;
  const targets = ph.presentedTargetsForShot([live], clone);
  assert.equal(targets[0].pose.position.x, 2);
  assert.equal(targets[0].pose.facingYaw, 0.5);
  assert.equal(targets[0].actor, live, 'damage still goes to the simulation actor');
  assert.deepEqual(targets.__aimPresentedOrigin, { x: 0, y: 1.6, z: 2 }, 'the shot starts from the camera of that frame');
});

test('later spray bullets use the newest frame once the click is consumed', () => {
  frame(0, 1); frame(10, 2); frame(20, 3);
  ph.markPresentedPress(at(5));
  clock = 25;
  assert.equal(shotX(), 1);
  ph.consumePresentedPress();
  assert.equal(shotX(), 3);
});

test('frames older than 250 ms fall back to the live simulation', () => {
  frame(0, 1);
  clock = 251;
  assert.equal(shotX(), 100);
});

test('a click older than 250 ms is ignored', () => {
  frame(0, 1); frame(300, 2);
  ph.markPresentedPress(at(0));
  clock = 301;
  assert.equal(shotX(), 2);
});

test('a bot that respawned since the frame is judged at its live position', () => {
  frame(0, 1, { ...live, bornTick: 4 });
  clock = 5;
  assert.equal(shotX(), 100);
});

test('no frame yet means the live simulation', () => {
  ph.clearPresentedFrames(owner);
  clock = 1000;
  assert.equal(shotX(), 100);
});
