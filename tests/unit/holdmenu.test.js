/* The dock's hold menu (src/ui/holdmenu.js): where its glass stands, its outline and its springs. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outline, place, spring } from '../../src/ui/holdmenu.js';

test('the menu stands over its tab and never past the screen, from the first tab to the last', () => {
  for (const W of [320, 390, 430]) for (let c = 36; c <= W - 100; c += 7) {
    const { x, w } = place(c, 290, W);
    assert.ok(x >= 4 && x + w <= W - 4, `${W}: ${c} → ${x}, ${w}`);
    assert.ok(c > x && c < x + w, `${W}: the tab at ${c} is under it`);
  }
  /* a menu wider than the screen is cut to it */
  assert.ok(place(100, 900, 390).w < 390);
});

test('its outline is one closed shape at every step from the capsule to the panel, with no broken numbers', () => {
  assert.equal(outline({ c: 100, l: 0, r: 0, h: 0, k: 0 }, 60), 'M0 0Z');
  for (let k = .1; k <= 1.05; k += .19) for (let h = 0; h <= 300; h += 23) for (const [l, r] of [[0, 0], [4, 180], [90, 90], [180, 0]]) {
    const d = outline({ c: 100, l, r, h, k }, 400);
    assert.match(d, /^M[^M]+Z$/); assert.doesNotMatch(d, /NaN|undefined|Infinity/);
  }
});

test('its springs come to rest where they are sent, at 60 and at 120 frames a second', () => {
  for (const dt of [1 / 60, 1 / 120]) {
    const s = { c: 0, l: 0, r: 0, h: 0, k: 0 }, v = { ...s }, t = { c: 200, l: 80, r: 120, h: 260, k: 1 };
    let n = 0, top = 0; while (spring(s, v, t, dt, [300, 27]) && n < 2000) { n++; top = Math.max(top, s.h); }
    assert.deepEqual(s, t); assert.ok(n * dt < 1.2, `${n * dt} s`); assert.ok(top < 260 * 1.08, `goes ${top} of 260`);
  }
});
