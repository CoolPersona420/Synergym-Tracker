/* The numbers from every session (lib/stats.js): adding the live session to a copy of the worked-out history must
   give exactly what working everything out again gives, and must leave the history as it was. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statsRun, statsStep, statsFork } from '../../src/lib/stats.js';
import { howOf, effortInt } from '../../src/lib/cardio.js';

const e1rm = (l, r) => (!(l > 0) || !(r > 0)) ? 0 : r === 1 ? l : l * (1 + r / 30);
function account(seed) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const lib = [...Array(12)].map((_, i) => ({ id: 'e' + i, name: i === 10 ? 'Running' : i === 11 ? 'Rowing' : 'Lift ' + i, kind: i >= 10 ? 'c' : i === 9 ? 'bw' : 'w', oneRm: i === 2 ? 120 : null, oneRmAt: i === 2 ? 5e11 : null }));
  const sess = [...Array(60)].map((_, k) => ({ id: 's' + k, startedAt: 1e12 + k * 864e5, endedAt: 1e12 + k * 864e5 + 36e5, splitId: k % 4 ? 'p' + (k % 3) : null,
    items: [...Array(1 + Math.floor(rnd() * 5))].map((_, j) => { const ex = pick(lib); return { id: `i${k}-${j}`, exId: ex.id, sets: [...Array(1 + Math.floor(rnd() * 4))].map((_, n) => ex.kind === 'c'
      ? { id: `t${k}-${j}-${n}`, t: Math.round(600 + rnd() * 1800), d: rnd() < .7 ? Math.round(1000 + rnd() * 6000) : 0, e: rnd() < .5 ? 1 + Math.floor(rnd() * 10) : undefined, done: true }
      : { id: `t${k}-${j}-${n}`, w: ex.kind === 'bw' ? (rnd() < .5 ? 0 : 10) : Math.round(40 + rnd() * 80 + k / 2), r: Math.round(3 + rnd() * 10), done: true }) }; }) }));
  /* the live one: newest, not ended, some sets only hinted (pw, pr) */
  const L = sess.at(-1); L.endedAt = null;
  for (const it of L.items) for (const st of it.sets) if (rnd() < .4 && st.w != null) { st.pw = st.w; st.w = null; }
  const exMap = new Map(lib.map(e => [e.id, e]));
  const ctx = { exMap, e1rm, effortInt, savedOrm: id => { const e = exMap.get(id); return e && e.oneRm > 0 ? { kg: e.oneRm, at: e.oneRmAt } : null; },
    loadOf: (st, ex) => { const w = +st.w || 0; return ex?.kind === 'bw' ? 80 + w : w; },
    weightOf: (st, s, it) => { const w = +(s.endedAt ? st.w : st.w ?? st.pw) || 0; return exMap.get(it.exId)?.kind === 'bw' || w > 0 ? w : null; },
    how: id => { const e = exMap.get(id); return e && e.kind === 'c' ? howOf(e.name) : null; } };
  return { sess, L, ctx };
}
/* everything a screen reads, as plain data, so two results can be compared whole */
const plain = T => JSON.parse(JSON.stringify(T, (k, v) => v instanceof Map ? [...v] : v instanceof Set ? [...v] : v === Infinity || v === -Infinity ? String(v) : v));

test('adding the live session to the history gives the same numbers as working it all out', () => {
  for (const seed of [3, 7, 11, 19, 23]) {
    const { sess, L, ctx } = account(seed);
    const full = statsRun(sess, ctx);
    const hist = statsRun(sess.filter(s => s !== L), ctx), before = plain(hist);
    const T = statsFork(hist, L); statsStep(T, L, ctx);
    for (const k of ['sess', 'set', 'ex', 'splitUse', 'rec', 'cr', 'best', 'seen', 'maxStart', 'n']) assert.deepEqual(plain(T[k]), plain(full[k]), `seed ${seed}: ${k}`);
    assert.deepEqual(plain(hist), before, `seed ${seed}: the history was changed`);
    /* a second tick, from the same history: still the same as working it all out */
    for (const it of L.items) for (const st of it.sets) if (st.r != null) st.r += 1;
    const T2 = statsFork(hist, L); statsStep(T2, L, ctx);
    assert.deepEqual(plain(T2), plain(statsRun(sess, ctx)), `seed ${seed}: second tick`);
    assert.deepEqual(plain(hist), before, `seed ${seed}: the history was changed by the second tick`);
  }
});

test('records, cardio records and each session add up the same a session at a time', () => {
  const { sess, ctx } = account(5);
  const T = statsRun(sess, ctx);
  assert.equal(T.n, sess.length);
  assert.ok(T.rec.events.length > 0 && T.cr.events.length > 0, 'the account has both kinds of record');
  for (const s of sess) assert.ok(T.sess.has(s.id));
  assert.deepEqual(T.sess.get(sess.at(-1).id).prs, [...new Set([...T.rec.events, ...T.cr.events].filter(e => e.sid === sess.at(-1).id).map(e => e.exId))]);
});
