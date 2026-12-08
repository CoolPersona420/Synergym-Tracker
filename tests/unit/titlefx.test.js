/* Home's name animation (src/lib/titlefx.js): a shuffled deck, so every animation plays once before any comes back,
   and never the same one twice in a row, even across a reshuffle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TITLE_FX, nextFx } from '../../src/lib/titlefx.js';

const run = (n, rnd, state = null) => {
  const out = [];
  for (let i = 0; i < n; i++) { const r = nextFx(state, rnd); out.push(r.fx); state = r.state; }
  return out;
};
/* a seeded random, so a failure can be replayed */
const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

test('each round of the deck plays every animation exactly once', () => {
  for (let s = 1; s <= 50; s++) {
    const seq = run(TITLE_FX.length * 6, seeded(s));
    for (let i = 0; i < seq.length; i += TITLE_FX.length)
      assert.deepEqual([...seq.slice(i, i + TITLE_FX.length)].sort(), [...TITLE_FX].sort(), `seed ${s}, round ${i / TITLE_FX.length}`);
  }
});

test('never the same animation twice in a row, across reshuffles too', () => {
  for (let s = 1; s <= 200; s++) {
    const seq = run(TITLE_FX.length * 10, seeded(s));
    seq.forEach((f, i) => i && assert.notEqual(f, seq[i - 1], `seed ${s} at ${i}`));
  }
  /* the worst case: a shuffle that would put the last card first */
  const last = TITLE_FX[0];
  const r = nextFx({ deck: [], last }, () => 0.999999);
  assert.notEqual(r.fx, last);
});

test('a saved state that is missing, broken or out of date starts a fresh deck', () => {
  for (const bad of [null, undefined, 'x', 42, {}, { deck: 'brush' }, { deck: ['gone', 'brush', 'brush'], last: 'old' }]) {
    const { fx, state } = nextFx(bad);
    assert.ok(TITLE_FX.includes(fx), `fx from ${JSON.stringify(bad)}`);
    assert.equal(state.last, fx);
    assert.ok(state.deck.every(f => TITLE_FX.includes(f)));
    assert.equal(new Set(state.deck).size, state.deck.length, 'no card twice in a deck');
  }
  /* an unknown name or a repeat in the saved deck is dropped, the rest kept */
  assert.deepEqual(nextFx({ deck: ['gone', 'neon', 'neon', 'decode'], last: 'brush' }), { fx: 'neon', state: { deck: ['decode'], last: 'neon' } });
});

test('the state survives JSON, as localStorage keeps it', () => {
  let state = null;
  const seq = [];
  for (let i = 0; i < 12; i++) { const r = nextFx(state); seq.push(r.fx); state = JSON.parse(JSON.stringify(r.state)); }
  seq.forEach((f, i) => i && assert.notEqual(f, seq[i - 1]));
});
