/* a phone that saves power draws every second frame: eight gaps between frames tell it from one that's merely busy */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { documentElement: { classList: { add() {}, toggle() {} } } };
const { halfSpeed } = await import('../../src/lib/pace.js');

test('half speed: every frame takes twice as long', () => {
  assert.equal(halfSpeed([33.3, 33.4, 33.3, 33.3, 33.4, 33.3, 33.3, 33.4]), true);
  /* one odd frame, early or late, changes nothing */
  assert.equal(halfSpeed([33, 17, 33, 34, 33, 33, 34, 33]), true);
  assert.equal(halfSpeed([33, 67, 33, 34, 33, 100, 34, 33]), true);
});
test('full speed, 60 or 120 a second, also with late frames in between', () => {
  assert.equal(halfSpeed([16.7, 16.6, 16.7, 16.7, 16.6, 16.7, 16.7, 16.6]), false);
  assert.equal(halfSpeed([8.3, 8.4, 8.3, 8.3, 8.4, 8.3, 8.3, 8.4]), false);
  assert.equal(halfSpeed([50, 33, 17, 66, 33, 16, 33, 50]), false);
});
test('a phone that is only busy, or too few frames, says nothing', () => {
  assert.equal(halfSpeed([50, 66, 83, 50, 66, 50, 83, 66]), null);
  assert.equal(halfSpeed([25, 26, 27, 25, 26, 27, 25, 26]), null);
  assert.equal(halfSpeed([33, 33]), null);
});
