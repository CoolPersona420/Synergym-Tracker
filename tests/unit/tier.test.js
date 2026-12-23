/* The consistency badge's tier (src/lib/tier.js) and its art (src/ui/badge.js): read from the consistency score over
   your last 8 full weeks, with weeks of history needed for the higher tiers, VI only after V has held 26 weeks, and a
   drop when you miss weeks. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tierOf, scoreAt, baseTier, TIERS, HOLD } from '../../src/lib/tier.js';
import { badgeSVG, medalHTML, forge, TIER_DEFS } from '../../src/ui/badge.js';
import { weekStart, shiftWeek } from '../../src/lib/util.js';

const NOW = new Date(2026, 11, 9, 12).getTime(), CW = weekStart(NOW);
/* sessions: weeks[i] is how many in the week i weeks before this one (0 = this week) */
const history = weeks => { const out = []; weeks.forEach((n, i) => { for (let k = 0; k < n; k++) out.push(shiftWeek(CW, -i) + (k + 1) * 864e5 / 2 + 3600e3 * 10); }); return out; };
const weeksOf = (n, per) => Array.from({ length: n }, () => per);

test('nothing logged, no tier; the first session is Tier I', () => {
  assert.equal(tierOf([], 3, NOW), null);
  const t = tierOf(history([1]), 3, NOW);
  assert.equal(t.tier, 0);
  assert.equal(TIERS[t.tier], 'I');
});

test('the score matches the Consistency widget: the last 8 full weeks against the target', () => {
  const counts = new Map(); const hist = [0, 3, 3, 2, 3, 0, 3, 4, 3];
  hist.forEach((n, i) => { if (n) counts.set(shiftWeek(CW, -i), n); });
  const { score, n } = scoreAt(counts, 3, CW, shiftWeek(CW, -8));
  assert.equal(n, 8);
  assert.equal(Math.round(score), 83);
});

test('higher tiers need weeks as well as a score: a great first week is not Tier V', () => {
  /* this week on target and nothing before: score 100, but no full week yet */
  assert.equal(tierOf(history([3]), 3, NOW).tier, 1);
  assert.equal(tierOf(history([0, 3, 3]), 3, NOW).tier, 1, 'two full weeks: II');
  assert.equal(tierOf(history([0, 3, 3, 3]), 3, NOW).tier, 2, 'three full weeks: III');
  assert.equal(tierOf(history([0, ...weeksOf(6, 3)]), 3, NOW).tier, 3, 'six: IV');
  assert.equal(tierOf(history([0, ...weeksOf(8, 3)]), 3, NOW).tier, 4, 'eight: V');
  assert.equal(baseTier(84.9, 8), 3);
  assert.equal(baseTier(85, 8), 4);
  assert.equal(baseTier(100, 7), 3);
  assert.equal(baseTier(39, 8), 0);
});

test('Tier VI is Tier V held for 26 weeks in a row', () => {
  /* V is first reached at the start of the 9th week of training; 26 weeks at V reach VI */
  const short = tierOf(history([0, ...weeksOf(8 + HOLD - 2, 3)]), 3, NOW), long = tierOf(history([0, ...weeksOf(8 + HOLD, 3)]), 3, NOW);
  assert.equal(short.tier, 4);
  assert.equal(long.tier, 5);
  assert.equal(short.next.tier, 5);
  assert.ok(short.next.weeks >= 1 && short.next.weeks <= 3, `${short.next.weeks} weeks to VI`);
  assert.equal(long.next, null);
});

test('missed weeks bring it down, one tier at a time, and the best stays on record', () => {
  /* a year at 5 a week, then weeks at 3 of 5: each costs 5 points */
  const target = 5, base = weeksOf(52, 5);
  assert.equal(tierOf(history([0, ...base]), target, NOW).tier, 5);
  const three = tierOf(history([0, 3, 3, 3, ...base]), target, NOW);
  assert.equal(Math.round(three.score), 85);
  assert.equal(three.tier, 5, 'still 85 or more every week: VI holds');
  const four = tierOf(history([0, 3, 3, 3, 3, ...base]), target, NOW);
  assert.equal(Math.round(four.score), 80);
  assert.equal(four.tier, 3, 'below 85: IV, and VI is lost');
  assert.equal(four.best, 5);
  const longer = tierOf(history([0, 3, 3, 3, 3, 3, 3, 3, 3, ...base]), target, NOW);
  assert.equal(Math.round(longer.score), 60);
  assert.equal(longer.tier, 2, 'eight weeks at 3 of 5 settle at 60: III');
  assert.equal(longer.best, 5);
  /* and the way back: weeks on target */
  assert.ok(longer.next && longer.next.tier === 3 && longer.next.weeks >= 1);
});

test('the next tier counts the weeks on target it would take', () => {
  const t = tierOf(history([0, 3, 3, 3]), 3, NOW);
  assert.equal(t.tier, 2);
  assert.deepEqual(t.next, { tier: 3, weeks: 3 }, 'three more weeks make six');
  /* this week already on target counts toward it */
  assert.equal(tierOf(history([3, 3, 3, 3]), 3, NOW).next.weeks, 3);
});

test('the target is respected, and a bad target falls back to 3', () => {
  assert.equal(tierOf(history([0, ...weeksOf(8, 2)]), 2, NOW).tier, 4);
  assert.equal(tierOf(history([0, ...weeksOf(8, 2)]), 4, NOW).tier, 1, 'half the target scores 50: II');
  assert.equal(tierOf(history([0, ...weeksOf(8, 2)]), 0, NOW).tier, 2, 'no target: 3 a week, so 2 of 3 scores 67: III');
});

test('the emblem draws each tier around the same wolf, and nothing from outside', () => {
  const wolf = badgeSVG(1).match(/d="(M200 142[^"]+)"/)[1];
  for (let t = 0; t < 6; t++) {
    const svg = badgeSVG(t, { label: `Tier ${TIERS[t]}` });
    assert.match(svg, /^<svg class="badge-art t\d/);
    assert.match(svg, /role="img" aria-label="Tier [IV]+"/);
    assert.doesNotMatch(svg, /https?:|<script|filter=|NaN|undefined/);
    assert.ok(svg.includes(wolf), 'the logo, untouched');
    /* the lower the tier, the simpler: metal, light and fangs only from IV */
    assert.equal(svg.includes('url(#tg-'), t >= 3);
    assert.equal(svg.includes('bd-shine'), t >= 3);
    /* every gradient and clip it uses is one the page has */
    for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(TIER_DEFS.includes(`id="${id}"`), id);
  }
  const size = [0, 1, 2, 3, 4, 5].map(t => badgeSVG(t).length);
  assert.deepEqual(size, [...size].sort((a, b) => a - b), 'each tier adds to the one below');
  assert.match(badgeSVG(2), /aria-hidden="true"/);
  assert.match(badgeSVG(3, { cls: 'x', live: true }), /class="badge-art t4 x live"/);
  assert.match(badgeSVG(-3), /t1"/); assert.match(badgeSVG(9), /t6"/);
});

test('the emblem in layers: a pair of fangs at IV, two at V, four at VI; sparks grow, and a slow phone gets none', () => {
  const count = (t, cls, o) => (medalHTML(t, o).match(new RegExp(`class="[^"]*\\b${cls}\\b`, 'g')) || []).length;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(t => count(t, 'md-r')), [0, 0, 0, 1, 2, 4]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(t => count(t, 'md-spark')), [0, 0, 0, 6, 10, 26]);
  assert.equal(count(5, 'md-spark', { lite: true }), 0);
  assert.equal(count(5, 'md-crown'), 1);
});

test('coming together takes longer the higher the tier, and moves only transforms and opacity', () => {
  const ends = [0, 1, 2, 3, 4, 5].map(t => {
    const part = { clientWidth: 200 }, m = { clientWidth: 200, querySelector: () => part, querySelectorAll: () => [part, part] };
    return forge(m, t, (el, frames) => { for (const f of frames) for (const k of Object.keys(f)) assert.ok(['transform', 'opacity', 'offset', 'easing', 'transformOrigin'].includes(k), k); }, { flood: t > 3 ? 5 : 0 });
  });
  assert.deepEqual(ends, [...ends].sort((a, b) => a - b));
  assert.ok(ends[5] < 1700, 'even VI is over in under two seconds');
});
