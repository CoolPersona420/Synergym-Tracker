/* Feel (ui/haptics.js): every tap is felt as the same one tick on every phone, the one an iPhone can play. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK } from '../../src/ui/haptics.js';

test('a tap is one crisp tick, at full strength', () => {
  assert.deepEqual(TICK, [{ duration: 10 }]);
});
