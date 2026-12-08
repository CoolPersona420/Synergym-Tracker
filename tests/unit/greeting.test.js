/* Home's greeting line (src/lib/greeting.js): made from your own numbers and goal, always one line on a phone, and a
   different one each time Home opens. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linePool, pickLine, FIT } from '../../src/lib/greeting.js';

const STATES = ['first', 'session', 'second', 'easy', 'deload', 'rest', 'done', 'train', 'free'];
const GOALS = [undefined, 'strength', 'muscle', 'fitness', 'fat_loss'], EXPS = [undefined, 'beginner', 'intermediate', 'advanced'];

test('every line fits one line of the greeting, whatever goes in', () => {
  const lifts = [null, { name: 'Bench Press', w: '102.5', r: 12 }, { name: 'Bench', w: '80', r: 8 }, { name: 'Pull-up', w: '', r: 15 }, { name: 'X', w: '1000', r: 100 }];
  for (const state of STATES) for (const goal of GOALS) for (const exp of EXPS) for (const lift of lifts)
    for (const pool of [linePool({ state, goal, exp, lift, day: 'Upper Body Power Day', week: { done: 1, target: 6 }, streak: 52, tier: { next: { tier: 2, weeks: 1 } }, setsLeft: 23 }), linePool({ state, goal, exp })]) {
      assert.ok(pool.length > 0, `${state} has lines`);
      for (const l of pool) assert.ok([...l].length <= FIT, `"${l}" is ${[...l].length} long`);
    }
});

test('your own numbers come in: the lift to beat, the week, the streak, the next tier', () => {
  const pool = linePool({ state: 'train', lift: { name: 'Bench', w: '80', r: 8 }, week: { done: 1, target: 3 }, streak: 5, tier: { next: { tier: 3, weeks: 2 } } });
  for (const l of ['Bench: beat 80×8.', 'Session 2 of 3.', '5 weeks strong.', 'Tier IV is close.']) assert.ok(pool.includes(l), l);
  /* a name too long for the line drops the name, not the numbers */
  assert.ok(linePool({ state: 'train', lift: { name: 'Romanian Deadlift', w: '100', r: 6 } }).includes('Beat 100×6.'));
  assert.ok(linePool({ state: 'train', lift: { name: 'Pull-up', w: '', r: 12 } }).includes('Pull-up: beat 12 reps.') === false);
  assert.ok(linePool({ state: 'train', lift: { name: 'Pull-up', w: '', r: 12 } }).includes('Beat 12 reps.'));
  /* your numbers come up more often than the stock lines */
  assert.equal(pool.filter(l => l === 'Session 2 of 3.').length, 2);
  /* a far-off tier, a met week or a short streak say nothing */
  const quiet = linePool({ state: 'train', week: { done: 3, target: 3 }, streak: 2, tier: { next: { tier: 3, weeks: 6 } } });
  assert.ok(!quiet.some(l => /Session|strong\.|Tier/.test(l)));
});

test('your goal and experience shape the rest', () => {
  assert.ok(linePool({ state: 'train', goal: 'strength' }).includes('Chase the PR.'));
  assert.ok(!linePool({ state: 'train', goal: 'muscle' }).includes('Chase the PR.'));
  assert.ok(linePool({ state: 'train', goal: 'muscle' }).includes('Every rep counts.'));
  assert.ok(linePool({ state: 'train', exp: 'beginner' }).includes('Form first.'));
  assert.ok(linePool({ state: 'free' }).includes('Ready to lift?'));
});

test('the true thing comes first: back after a break, a deload, a rest day, mid-session', () => {
  assert.deepEqual(linePool({ state: 'train', gapDays: 12, lift: { name: 'Bench', w: '80', r: 8 } }), ['Welcome back.', 'Back at it. Go.', 'Start again today.']);
  assert.ok(linePool({ state: 'easy', gapDays: 14 }).includes('Welcome back.'));
  assert.ok(linePool({ state: 'easy', day: 'Upper' }).includes('Upper: go light.'));
  assert.ok(!linePool({ state: 'easy', day: 'Upper Body Power' }).some(l => l.startsWith('Upper Body')), 'a long day name is left out');
  assert.ok(!linePool({ state: 'deload', goal: 'strength' }).some(l => /beat|more|PR/i.test(l)), 'a deload never asks for more');
  assert.ok(!linePool({ state: 'rest', goal: 'strength' }).some(l => /harder|beat|more/i.test(l)), 'a rest day stays calm');
  assert.ok(linePool({ state: 'session', setsLeft: 4 }).includes('4 sets to go.'));
  assert.ok(linePool({ state: 'session', setsLeft: 1 }).includes('Last set. Own it.'));
  assert.ok(linePool({ state: 'done', week: { done: 1, target: 3 } }).includes('2 more this week.'));
  assert.deepEqual(linePool({ state: 'first' }), ['Day one. Go.', 'Start strong.']);
});

test('the line changes as Home opens, never twice running', () => {
  const pool = linePool({ state: 'train', goal: 'strength', exp: 'advanced' }), seen = new Set();
  let last = '';
  for (let n = 1; n <= 60; n++) { const l = pickLine(pool, n, 0.3141, last); assert.notEqual(l, last); seen.add(l); last = l; }
  assert.ok(seen.size >= pool.length * 0.6, `${seen.size} of ${new Set(pool).size} lines came up`);
  /* the same opening gives the same line */
  assert.equal(pickLine(pool, 7, 0.5, ''), pickLine(pool, 7, 0.5, ''));
  assert.equal(pickLine(['Only.'], 3, 0.1, 'Only.'), 'Only.');
  assert.equal(pickLine([], 1, 0.1, ''), '');
});
