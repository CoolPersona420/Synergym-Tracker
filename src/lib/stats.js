/* The numbers worked out from every session: each set's intensity, each session's volume, intensity and records,
   each exercise's best estimated 1RM over time, cardio records, and how often each split is used.
   Sessions are added one at a time, oldest first, so the history can be worked out once and the live session
   added on top of a copy of it (statsFork): ticking a set then costs one session, not two years of them.
   ctx: { exMap (id → exercise), weightOf (set, session, item → weight a record counts, or null), how (exId →
   cardio measure, or null), savedOrm (exId → { kg, at } or null), loadOf (set, exercise → load), e1rm (load,
   reps → estimate), effortInt (effort → intensity) }. Sessions come with their suspected typos already left out. */
import { recordScan, recordStep, recordFork } from './records.js';
import { cardioScan, cardioStep, cardioFork } from './cardio.js';

export const statsScan = () => ({ best: new Map(), seen: new Map(), sess: new Map(), set: new Map(), ex: new Map(), splitUse: new Map(), rec: recordScan(), cr: cardioScan(), maxStart: -Infinity, n: 0 });

export function statsRun(list, ctx) {
  const T = statsScan();
  for (const s of list) statsStep(T, s, ctx);
  return T;
}

export function statsStep(T, s, ctx) {
  const { exMap, savedOrm, loadOf, e1rm, effortInt } = ctx, { best, seen } = T;
  /* weight and rep PRs, then cardio ones; this session's are the events the two scans add for it */
  const r0 = T.rec.events.length, c0 = T.cr.events.length;
  recordStep(T.rec, s, ctx.weightOf); cardioStep(T.cr, s, ctx.how);
  const prSet = new Set();
  for (let i = r0; i < T.rec.events.length; i++) prSet.add(T.rec.events[i].exId);
  for (let i = c0; i < T.cr.events.length; i++) prSet.add(T.cr.events[i].exId);
  if (s.splitId) T.splitUse.set(s.splitId, (T.splitUse.get(s.splitId) || 0) + 1);
  const sb_ = new Map(), sbSet = new Map(), exVol = new Map();
  for (const it of s.items) { const ex = exMap.get(it.exId); for (const st of it.sets) { const sc = e1rm(loadOf(st, ex), +st.r || 0); if (sc > (sb_.get(it.exId) || 0)) { sb_.set(it.exId, sc); sbSet.set(it.exId, st); } } }
  const prs = [...prSet]; let calib = false;
  for (const [ex, sc] of sb_) { const prev = best.get(ex) || 0; if (sc > prev) best.set(ex, sc); if ((seen.get(ex) || 0) < 2) calib = true; }
  let vol = 0, wsum = 0, isum = 0, sets = 0;
  for (const it of s.items) {
    /* a 1RM set by hand counts from when it was set */
    const ex = exMap.get(it.exId), so = savedOrm(it.exId), orm = so && so.at && so.at <= (s.endedAt || Date.now()) ? so.kg : 0, ref = Math.max(best.get(it.exId) || 0, orm);
    for (const st of it.sets) {
      const r = +st.r || 0; if (r <= 0) continue; sets++;
      const v = (+st.w || 0) * r; vol += v; exVol.set(it.exId, (exVol.get(it.exId) || 0) + v);
      const l = loadOf(st, ex), sc = e1rm(l, r); if (!(sc > 0) || !(ref > 0)) continue;
      const pct = sc / ref * 100; T.set.set(st.id, pct); const wt = l * r; wsum += wt; isum += pct * wt;
    }
  }
  for (const [ex, top] of sb_) {
    if (!(top > 0)) continue; seen.set(ex, (seen.get(ex) || 0) + 1);
    let e = T.ex.get(ex); if (!e) { e = { pts: [], best: 0, bestSet: null, bestT: 0, last: 0, n: 0, vol: 0, top1: 0, top1Sid: null, top2: 0 }; T.ex.set(ex, e); }
    e.pts.push({ t: s.startedAt, sid: s.id, v: top, pr: prs.includes(ex) });
    /* the two best sessions, for "best estimate apart from this session" without going through them all */
    if (top > e.top1) { e.top2 = e.top1; e.top1 = top; e.top1Sid = s.id; } else if (top > e.top2) e.top2 = top;
    if (top > e.best) { e.best = top; e.bestSet = sbSet.get(ex); e.bestT = s.startedAt; }
    e.last = s.startedAt; e.n++; e.vol += exVol.get(ex) || 0;
  }
  /* a session of cardio alone takes its intensity from the effort logged */
  const c = T.cr.bySess.get(s.id);
  T.sess.set(s.id, { vol, sets, int: wsum ? isum / wsum : c && c.e ? effortInt(c.e) : 0, prs, calib: calib && sets > 0, ex: s.items.length, ct: c ? c.t : 0, cd: c ? c.d : 0, ce: c ? c.e : 0 });
  if (s.startedAt > T.maxStart) T.maxStart = s.startedAt;
  T.n++;
}

/* a copy that session s can be added to without changing T: only what s's exercises touch is copied deeply */
export function statsFork(T, s) {
  const ids = new Set(s.items.map(it => it.exId)), ex = new Map(T.ex);
  for (const id of ids) { const e = ex.get(id); if (e) ex.set(id, { ...e, pts: e.pts.slice() }); }
  return { best: new Map(T.best), seen: new Map(T.seen), sess: new Map(T.sess), set: new Map(T.set), ex, splitUse: new Map(T.splitUse),
    rec: recordFork(T.rec, ids), cr: cardioFork(T.cr, ids), maxStart: T.maxStart, n: T.n };
}
