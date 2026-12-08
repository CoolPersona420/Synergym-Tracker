/* The consistency badge's tier (src/ui/badge.js draws it): six tiers, I to VI, read from the consistency score, the
   share of your weekly target met over your last 8 full weeks (main.js: consistency). Nothing is stored: the tier,
   your best one and the weeks to the next all come from your sessions and your target, so they follow an import, a
   restore or another device as they are.
   I    any session logged
   II   score 40 or more
   III  score 60 or more, over at least 3 full weeks
   IV   score 75 or more, over at least 6 full weeks
   V    score 85 or more, over a full 8 weeks (one week missed in eight is allowed)
   VI   tier V held for 26 weeks in a row
   It follows the score both ways: a missed week costs about 12 points, so the badge can step back down, and earns its
   way up again as the week leaves the window. */
import { shiftWeek, weekStart } from './util.js';

export const TIERS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
/* [lowest score, fewest full weeks] for tiers II to V */
export const RULES = [null, [40, 0], [60, 3], [75, 6], [85, 8]];
export const HOLD = 26;
const WINDOW = 8;

/* the score as it stands at the start of week cw: the WINDOW full weeks before it, from the first week you trained;
   in your first week, that week alone (as consistency() does) */
export function scoreAt(counts, target, cw, firstW) {
  let sum = 0, n = 0;
  for (let i = 1; i <= WINDOW; i++) { const w = shiftWeek(cw, -i); if (w < firstW) break; sum += Math.min(1, (counts.get(w) || 0) / target); n++; }
  return { score: n ? sum / n * 100 : Math.min(1, (counts.get(cw) || 0) / target) * 100, n };
}
/* the tier a score earns, before the hold that VI asks for: 0 (I) to 4 (V) */
export function baseTier(score, n) {
  for (let t = RULES.length - 1; t > 0; t--) if (score >= RULES[t][0] - 1e-9 && n >= RULES[t][1]) return t;
  return 0;
}

/* one week further on: the tier at the start of week w, with VI once V has held HOLD weeks in a row */
function step(st, counts, target, w, firstW) {
  const { score, n } = scoreAt(counts, target, w, firstW), b = baseTier(score, n), run = b === 4 ? st.run + 1 : 0;
  const tier = b === 4 && run >= HOLD ? 5 : b;
  return { tier, best: Math.max(st.best, tier), score, n, run };
}
/* every week from the first you trained to cw */
function walk(counts, target, firstW, cw) {
  let st = { tier: 0, best: 0, score: 0, n: 0, run: 0 };
  for (let w = firstW, guard = 0; w <= cw && guard < 1200; w = shiftWeek(w, 1), guard++) st = step(st, counts, target, w, firstW);
  return st;
}

/* starts: when each session began (only sessions with exercises count, as for the score); now: the time it is.
   Returns null before anything is logged */
export function tierOf(starts, target, now = Date.now()) {
  target = Math.max(1, +target || 3);
  if (!starts.length) return null;
  const counts = new Map();
  let first = Infinity;
  for (const t of starts) { const k = weekStart(t); counts.set(k, (counts.get(k) || 0) + 1); first = Math.min(first, t); }
  const firstW = weekStart(first), cw = weekStart(now), here = walk(counts, target, firstW, cw);
  /* the next tier: how many more weeks on target it takes, if every week from this one meets the target */
  let next = null;
  if (here.tier < 5) {
    const sim = new Map(counts);
    for (let k = 1, st = here; k <= 60; k++) {
      const w = shiftWeek(cw, k - 1); sim.set(w, Math.max(sim.get(w) || 0, target));
      st = step(st, sim, target, shiftWeek(cw, k), firstW);
      if (st.tier > here.tier) { next = { tier: st.tier, weeks: k }; break; }
    }
  }
  return { tier: here.tier, best: here.best, score: here.score, weeks: here.n, held: here.tier >= 4 ? here.run : 0, next };
}
