/* The Logbook's chart of this week: seven days, each held against the same workout the last time a normal week had it.
   A deload week or a week off is never what you're held against: the week before it is. Pure, so it's tested by itself. */
import { dayKey, shiftWeek } from './util.js';

/* the newest week before k with sessions and no deload, at most four back; null when there's none */
export function refWeek(sessions, k) {
  for (let i = 1; i <= 4; i++) {
    const a = shiftWeek(k, -i), b = shiftWeek(k, 1 - i), w = sessions.filter(s => s.endedAt && s.startedAt >= a && s.startedAt < b);
    if (w.length && !w.some(s => s.deload)) return a;
  }
  return null;
}
/* sessions: all of them. k: when the week starts. vol(s): what a session lifted. same(a, b): whether two sessions are the
   same workout. Each day gets its sessions, what they lifted (v) and what the same workouts lifted then (rv, 0 if there
   were none). A day still to come, or today before you train, gets what that day held then (plan). The week's own rv
   counts only up to the same moment, so early in the week it's a fair comparison. */
export function weekChart(sessions, { k, now, vol, same }) {
  const end = shiftWeek(k, 1), mine = sessions.filter(s => s.endedAt && s.startedAt >= k && s.startedAt < end).sort((a, b) => a.startedAt - b.startedAt);
  const deload = mine.some(s => s.deload), ref = refWeek(sessions, k), wd = t => new Date(t).getDay();
  const then = ref == null ? [] : sessions.filter(s => s.endedAt && s.startedAt >= ref && s.startedAt < shiftWeek(ref, 1)).sort((a, b) => a.startedAt - b.startedAt);
  const pool = [...then], take = f => { const i = pool.findIndex(f); return i < 0 ? null : pool.splice(i, 1)[0]; };
  /* the same workout, on the same weekday if it can be; then whatever that weekday held */
  const met = new Map(), pair = f => { for (const s of mine) if (!met.has(s)) { const x = take(p => f(p, s)); if (x) met.set(s, x); } };
  pair((p, s) => same(p, s) && wd(p.startedAt) === wd(s.startedAt)); pair((p, s) => same(p, s)); pair((p, s) => wd(p.startedAt) === wd(s.startedAt));
  const sum = l => l.reduce((n, s) => n + vol(s), 0), today = dayKey(now), days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(k); d.setDate(d.getDate() + i);
    const key = dayKey(d), list = mine.filter(s => dayKey(s.startedAt) === key), isToday = key === today;
    const plan = !list.length && (isToday || d.getTime() > now) ? pool.filter(p => wd(p.startedAt) === d.getDay()) : [];
    days.push({ t: d.getTime(), list, plan, v: sum(list), rv: sum(list.length ? list.map(s => met.get(s)).filter(Boolean) : plan), today: isToday });
  }
  const upTo = then.filter(s => s.startedAt - ref < now - k);
  return { days, n: mine.length, v: sum(mine), ref, rn: upTo.length, rv: sum(upTo), deload };
}
