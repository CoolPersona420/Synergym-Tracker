/* Next-set suggestions: double progression on the top set.
   A session's history for one exercise is an array of logged sets {w, r} (w in kg, r reps).
   Add weight when last time went at least as well as the time before; otherwise hold the weight and add a rep. */

/* heaviest set with reps; ties go to the one with more reps */
export function topSet(sets) {
  let best = null;
  for (const s of sets || []) {
    const w = +s.w || 0, r = +s.r || 0;
    if (r <= 0) continue;
    if (!best || w > best.w || (w === best.w && r > best.r)) best = { w, r };
  }
  return best;
}

const est = s => s.w * (1 + s.r / 30);

/* history: newest first. opts.bw: bodyweight exercise. opts.step: weight jump in kg. opts.round: snaps a weight in kg
   to what can be loaded. Returns null without history, else { last, next, why } where why is
   'load' (add weight), 'reps' (add a rep), 'repeat' (slipped since the time before) or 'consolidate'
   (later sets fell short at that weight) */
export function suggestNext(history, { bw = false, step = 2.5, round = w => w } = {}) {
  const lastSets = history && history[0], last = topSet(lastSets);
  if (!last) return null;
  const prev = history[1] ? topSet(history[1]) : null;
  if (bw && !last.w) return { last, next: { w: 0, r: last.r + 1 }, why: 'reps' };
  if (prev && est(last) < est(prev) - 1e-9) return { last, next: { w: last.w, r: last.r + 1 }, why: 'repeat' };
  const atTop = lastSets.filter(s => +s.r > 0 && (+s.w || 0) === last.w).map(s => +s.r);
  if (Math.min(...atTop) < last.r - 1) return { last, next: { w: last.w, r: last.r }, why: 'consolidate' };
  if (last.r < 5) return { last, next: { w: last.w, r: last.r + 1 }, why: 'reps' };
  const w = round(last.w + step);
  return { last, next: { w: w > last.w ? w : last.w + step, r: last.r }, why: 'load' };
}

/* After a session: a lift's top set today against its top set last time. Up or down by weight first (kg, to the
   hundredth), then by reps; 'same' when both match; 'new' with nothing to compare. null when nothing was logged. */
export function liftChange(today, last) {
  const a = topSet(today), b = last ? topSet(last) : null;
  if (!a) return null;
  if (!b) return { top: a, kind: 'new' };
  const dw = Math.round((a.w - b.w) * 100) / 100, dr = a.r - b.r;
  if (dw) return { top: a, was: b, kind: dw > 0 ? 'up' : 'down', dw };
  if (dr) return { top: a, was: b, kind: dr > 0 ? 'up' : 'down', dr };
  return { top: a, was: b, kind: 'same' };
}

/* the one line over a session's lifts: how many went up on last time. A deload is lighter on purpose. */
export function upLine(changes, deload = false) {
  const c = changes.filter(x => x && x.kind !== 'new'), u = c.filter(x => x.kind === 'up').length, n = c.length;
  if (!n) return null;
  if (deload && u < n) return { up: false, text: 'Deload · lighter on purpose' };
  if (u) return { up: true, text: u === n ? (n === 1 ? '↑ on 1 lift' : `↑ on all ${n} lifts`) : `↑ on ${u} of ${n} lifts` };
  return { up: false, text: c.every(x => x.kind === 'same') ? 'Matched last time' : 'Not up on last time' };
}

/* How much a lift's best estimate of the last 30 days is above (or below) the 30 days before, to a tenth.
   pts: [{t, v}]; null without a session in both */
export function monthGain(pts, now = Date.now()) {
  const best = (a, b) => (pts || []).reduce((m, p) => p.t > now - a * 864e5 && p.t <= now - b * 864e5 && p.v > m ? p.v : m, 0), n = best(30, 0), o = best(60, 30);
  return n && o ? Math.round((n - o) * 10) / 10 : null;
}
