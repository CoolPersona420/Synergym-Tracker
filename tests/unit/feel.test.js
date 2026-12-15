/* Feel (ui/haptics.js FEEL): each moment's haptic is shaped like its sound (ui/sound.js), so its pulses land where the
   sound's strikes are heard, and the small things are felt lightest. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEEL } from '../../src/ui/haptics.js';

/* when each pulse starts (ms), as the vibration library plays it */
const starts = p => { let t = 0; return p.map(x => { t += x.delay || 0; const s = t; t += x.duration; return s; }); };
const KINDS = ['tap', 'tick', 'firm', 'bump', 'on', 'off', 'done', 'lift', 'count', 'go', 'start', 'finish', 'discard', 'theme'];

test('every sound has a feel of its own', () => {
  for (const k of KINDS) assert.ok(Array.isArray(FEEL[k]) && FEEL[k].length, k);
  assert.deepEqual(Object.keys(FEEL).sort(), [...KINDS].sort());
});

test("each haptic lands on its sound's strikes", () => {
  assert.deepEqual(starts(FEEL.bump), [0, 52]); // the rubber stop, met twice
  assert.deepEqual(starts(FEEL.on), [0, 18]); // the latch passes the cam, then seats
  assert.deepEqual(starts(FEEL.off), [0, 22]);
  assert.deepEqual(starts(FEEL.done).slice(0, 2), [0, 48]); // the plate's thunk, then its ring
  assert.deepEqual(starts(FEEL.start).slice(0, 2), [0, 90]); // ka-DON
  assert.deepEqual(starts(FEEL.go).slice(0, 2), [0, 170]); // a clack with the first bowl, then the second bowl
  assert.deepEqual(starts(FEEL.finish).slice(0, 3), [0, 140, 270]); // three bowls
  assert.deepEqual(starts(FEEL.theme), [0, 85]); // two drops of water
});

test('the small things are felt lightest, and the rest timer firmly enough for a pocket', () => {
  const ms = k => FEEL[k].reduce((a, x) => a + x.duration * (x.intensity ?? 1), 0);
  assert.ok(ms('tick') < ms('tap') && ms('tap') < ms('firm'));
  assert.ok(ms('lift') < ms('done'));
  assert.ok(ms('count') >= 24 && ms('go') >= 150);
});
