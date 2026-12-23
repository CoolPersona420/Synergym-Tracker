/* The figure on Exercises: which parts a muscle group covers, how dark each is, and the group a tap picks; and the
   month-on-month gain beside each lift. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyMap, partsOf, shade } from '../../src/ui/bodymap.js';
import { FIGURE } from '../../src/data/figure.js';
import { monthGain } from '../../src/lib/progress.js';

const GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Full body'];
const drawn = new Set([...FIGURE.front, ...FIGURE.back].map(p => p[0]));

test('every group of the app is on the figure, and every part it names is drawn', () => {
  for (const g of GROUPS) { const l = partsOf(g); assert.ok(l.length, g); for (const p of l) assert.ok(drawn.has(p), `${g}: ${p}`); }
  assert.deepEqual(partsOf(' upper back '), ['upper-back']);
  assert.deepEqual(partsOf('Mobility'), []);
});
test('full-body sets count for every muscle, and a tap picks the group that covers the least', () => {
  const at = shade([...GROUPS, 'Arms'], new Map([['Chest', 5], ['Full body', 2], ['Arms', 3], ['Biceps', 4]]));
  assert.deepEqual([at.get('chest').n, at.get('chest').g], [7, 'Chest']);
  assert.deepEqual([at.get('biceps').n, at.get('biceps').g], [9, 'Biceps']);
  assert.deepEqual([at.get('forearm').n, at.get('forearm').g], [5, 'Arms']);
  assert.equal(at.get('calves').n, 2);
});
test('a muscle without sets stays plain; twelve sets or more are fully dark', () => {
  const h = bodyMap(['Chest', 'Quads', 'Back'], new Map([['Chest', 30], ['Quads', 6]]));
  assert.match(h, /data-m="Chest" data-p="chest" style="--k:100%/);
  assert.match(h, /data-m="Quads" data-p="quadriceps" style="--k:62%/);
  assert.doesNotMatch(h, /data-m="Back" data-p="[a-z-]+" style/);
  assert.match(bodyMap(['Chest'], new Map(), 'Chest'), /bm-f sel/);
  assert.match(bodyMap(['Chest'], new Map()), /bm-f in/);
});
test('a group’s own name is never markup', () => {
  assert.doesNotMatch(bodyMap(['Chest"><img src=x>'], new Map()), /<img/);
});
test('the gain is the best of 30 days against the 30 before; nothing without both', () => {
  const now = 100 * 864e5, at = (d, v) => ({ t: now - d * 864e5, v });
  assert.equal(monthGain([at(50, 100), at(40, 96), at(10, 103.04), at(2, 101)], now), 3);
  assert.equal(monthGain([at(50, 100), at(2, 97.5)], now), -2.5);
  assert.equal(monthGain([at(50, 100), at(2, 100)], now), 0);
  assert.equal(monthGain([at(2, 100)], now), null); assert.equal(monthGain([at(70, 90), at(2, 100)], now), null); assert.equal(monthGain(null, now), null);
});
