import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cling, magnify, settle, swell } from '../../src/ui/dockdrag.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`);

test('the swell is biggest under the finger, smaller each side and gone two tabs away', () => {
  assert.equal(swell(0), 1);
  assert.ok(swell(1) > .3 && swell(1) < .5);
  assert.equal(swell(2), 0);
  assert.ok(swell(.5) > swell(1));
});

test('the tabs part around the finger, which holds still; the ends part no more than 14px', () => {
  let m = magnify(5, 2, 1);
  near(m.s[2], 1.3); near(m.s[1], m.s[3]); assert.equal(m.s[0], 1);
  near(m.x[2], 0); assert.ok(m.x[1] < 0 && m.x[3] > 0); near(m.x[1], -m.x[3]);
  for (const f of [0, .4, 1.5, 3, 3.7, 4]) {
    m = magnify(5, f, 1);
    for (let i = 1; i < 5; i++) assert.ok(m.x[i] >= m.x[i - 1], `in order at f=${f}`);
    assert.ok(Math.max(-m.x[0], m.x[4]) <= 14.0001, `ends at f=${f}`);
  }
});

test('with no swell nothing grows or moves, and half a swell is half the size', () => {
  let m = magnify(5, 1.3, 0);
  assert.ok(m.s.every(v => v === 1)); assert.ok(m.x.every(v => Math.abs(v) < 1e-9));
  m = magnify(5, 2, .5); near(m.s[2], 1.15);
});

test('the capsule holds on to a tab and runs across between two, never jumping', () => {
  for (const k of [0, 1, 4]) assert.equal(cling(k), k);
  assert.ok(Math.abs(cling(1.2) - 1) < .1); near(cling(1.5 - 1e-9), 1.5, 1e-6); near(cling(1.5), 1.5, 1e-6);
  let a = cling(0); for (let f = 0; f <= 4; f += .01) { const b = cling(f); assert.ok(b >= a - 1e-9 && b - a < .05, `at ${f}`); a = b; }
});

test('the swell eases in and out without overshooting, even on a frame stamped before the last', () => {
  /* eases toward its goal and lands on it */
  let a = 0; for (let i = 0; i < 60; i++) { const b = settle(a, 1, 16); assert.ok(b >= a && b <= 1); a = b; }
  assert.equal(a, 1);
  for (let i = 0; i < 80; i++) { const b = settle(a, 0, 16); assert.ok(b <= a && b >= 0); a = b; }
  assert.equal(a, 0);
  /* a frame earlier than the last, or none at all, holds it where it is; a long stall moves it at most 64 ms' worth */
  assert.equal(settle(.5, 1, -40), .5); assert.equal(settle(.5, 0, -5000), .5); assert.equal(settle(.5, 1, NaN), .5);
  near(settle(0, 1, 5000), settle(0, 1, 64));
  /* the bad frames that once blew the icons up: a run of them never leaves 0–1 */
  a = .8; for (const dt of [-120, -300, 16, -90, 500, -16]) { a = settle(a, 0, dt); assert.ok(a >= 0 && a <= 1, `${a}`); }
});
