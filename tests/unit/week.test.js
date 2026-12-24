import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refWeek, weekChart } from '../../src/lib/week.js';
import { weekStart, shiftWeek } from '../../src/lib/util.js';

/* Thursday 24 December 2026, 20:00; that week starts on Monday the 21st */
const now = new Date(2026, 11, 24, 20).getTime(), k = weekStart(now);
const at = (w, d, h = 18) => { const x = new Date(shiftWeek(k, w)); x.setDate(x.getDate() + d); x.setHours(h); return x.getTime(); };
let id = 0;
const s = (w, d, name, v, o = {}) => ({ id: 's' + id++, startedAt: at(w, d), endedAt: at(w, d) + 36e5, name, v, ...o });
const opt = { k, now, vol: x => x.v, same: (a, b) => a.name === b.name };

test('each day is held against the same day last week, and the week only up to now', () => {
  const w = weekChart([s(0, 0, 'Push', 5500), s(0, 1, 'Pull', 3300), s(-1, 0, 'Push', 5300), s(-1, 1, 'Pull', 3500), s(-1, 3, 'Legs', 14000), s(-1, 5, 'Upper', 5800)], opt);
  assert.equal(w.n, 2); assert.equal(w.v, 8800);
  /* last Thursday's legs were at 18:00, before 20:00 now, so they count; Saturday's don't */
  assert.equal(w.rv, 5300 + 3500 + 14000); assert.equal(w.rn, 3);
  assert.deepEqual(w.days.map(d => [d.v, d.rv]), [[5500, 5300], [3300, 3500], [0, 0], [0, 14000], [0, 0], [0, 5800], [0, 0]]);
  assert.deepEqual(w.days.map(d => d.today), [false, false, false, true, false, false, false]);
  assert.equal(w.days[3].plan[0].name, 'Legs');
});

test('a workout done on another day is still held against itself, and a day gone by shows nothing', () => {
  const w = weekChart([s(0, 1, 'Push', 5000), s(-1, 0, 'Push', 4000), s(-1, 2, 'Legs', 9000), s(-1, 4, 'Pull', 3000)], opt);
  assert.equal(w.days[1].rv, 4000);
  assert.deepEqual([w.days[0].v, w.days[0].rv, w.days[0].plan.length], [0, 0, 0]);
  assert.deepEqual([w.days[2].rv, w.days[2].plan.length], [0, 0]);
  assert.equal(w.days[4].rv, 3000);
});

test('a deload week or a week off is skipped, for the normal week before it', () => {
  const l = [s(0, 0, 'Push', 5000), s(-1, 0, 'Push', 1500, { deload: true }), s(-3, 0, 'Push', 4800)];
  assert.equal(refWeek(l, k), shiftWeek(k, -3));
  assert.equal(weekChart(l, opt).days[0].rv, 4800);
  assert.equal(refWeek([s(-5, 0, 'Push', 4800)], k), null);
});

test('nothing to hold it against, two sessions in a day, and one still going', () => {
  const live = { ...s(0, 3, 'Legs', 900), endedAt: null }, w = weekChart([s(0, 0, 'Push', 100), s(0, 0, 'Arms', 50), live], opt);
  assert.equal(w.ref, null); assert.equal(w.rv, 0); assert.equal(w.n, 2);
  assert.equal(w.days[0].list.length, 2); assert.equal(w.days[0].v, 150); assert.equal(w.days[3].list.length, 0);
  assert.equal(weekChart([s(0, 0, 'Push', 1, { deload: true })], opt).deload, true);
  const none = weekChart([], opt); assert.equal(none.n, 0); assert.equal(none.days.length, 7);
});
