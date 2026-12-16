/* Sound (ui/sound.js): the master ceiling. Every sound on its own passes through untouched; a pile-up of them bends
   smoothly under -1 dBFS instead of clipping. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ceiling } from '../../src/ui/sound.js';

/* the WaveShaper's mapping, as Web Audio does it: input halved, then the curve read with linear interpolation */
const c = ceiling(), at = y => { const s = Math.max(-1, Math.min(1, y / 2)), v = (s + 1) / 2 * (c.length - 1), i = Math.min(c.length - 2, Math.floor(v)); return c[i] + (c[i + 1] - c[i]) * (v - i); };

test('a sound on its own (under -4 dBFS) passes through exactly', () => {
  for (let y = -.63; y <= .63; y += .001) assert.ok(Math.abs(at(y) - y) < 1e-6, String(y));
});

test('nothing gets out over -1 dBFS, even at twice full scale, and louder in stays louder out', () => {
  let prev = -Infinity;
  for (let y = 0; y <= 2.5; y += .001) { const o = at(y); assert.ok(o < .891, String(y)); assert.ok(o >= prev - 1e-9); prev = o; assert.ok(Math.abs(at(-y) + o) < 1e-6); }
});
