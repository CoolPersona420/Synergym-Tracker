/* Feel (ui/haptics.js): every tap is felt as the same one tick on every phone, the one an iPhone can play; only the
   rest's end, which an iPhone can't play at all, is more, and firm enough to feel in a pocket. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK, REST } from '../../src/ui/haptics.js';

const ms = p => p.reduce((a, x) => a + x.duration * (x.intensity ?? 1), 0);

test('a tap is one crisp tick, at full strength', () => {
  assert.deepEqual(TICK, [{ duration: 10 }]);
});

test("the rest's end is firm enough for a pocket, the last second firmer, and go the firmest", () => {
  assert.ok(ms(REST.count) > ms(TICK) * 2);
  assert.ok(ms(REST.last) > ms(REST.count));
  assert.ok(ms(REST.go) >= 150);
});
