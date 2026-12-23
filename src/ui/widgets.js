/* What Home's widgets are drawn with: one figure, one picture and one line, in three sizes. Small stacks them, wide sets
   them side by side, large adds the detail. Ink is for what's done; the ring colour is only for now. Everything here
   returns HTML made from numbers and from text the caller has already escaped (main.js: WIDGETS), and touches nothing. */
const N = v => String(Math.round(v * 10) / 10);
const LEN = s => String(s).replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/gi, '.').length;

/* the figure: a number or a word, with its unit; a long one is set smaller (style.css reads --n) */
export const fig = (v, u = '') => `<span class="wi-v" style="--n:${N(Math.max(3, LEN(v) + LEN(u) * .55))}">${v}${u ? `<small>${u}</small>` : ''}</span>`;
export const cap = s => `<span class="wi-f">${s}</span>`;
export const box = (html, cls = '') => `<span class="wi-z${cls ? ' ' + cls : ''}">${html}</span>`;
/* one line of a list: a name, what goes with it and its number. act: what a tap on it opens */
export const line = (a, b, c = '', act = '') => `<span class="wi-rw"${act}><span>${a}</span>${c && (c[0] === '<' ? c : `<small>${c}</small>`)}<b>${b}</b></span>`;
export const list = rows => box(rows.join(''), 'six');

/* figure, picture and line, laid out for a size. sv, mv, lv: the picture small, wide and large; rows: large's list */
export function std(z, { f, c, sv, mv = sv, lv = mv, rows = [] }) {
  if (z === 's') return f + (sv ? box(sv()) : box(cap(c)));
  if (z === 'm') return two(f + cap(c), box(mv()));
  return top(f, c) + box(lv()) + (rows.length ? `<span class="wi-rows">${rows.map(r => line(...r)).join('')}</span>` : '');
}
export const two = (a, b) => `<span class="wi-two"><span>${a}</span>${b}</span>`;
export const top = (f, c) => `<span class="wi-top">${f}${cap(c)}</span>`;

/* bars, the last one now. shade(v): a paler ink for a lesser one. With nothing to show: a row of quiet stubs */
export function bars(vals, max = Math.max(...vals, 1), shade = () => '') {
  if (!vals.some(v => v > 0)) return `<span class="wi-b off">${'<i style="height:14%"></i>'.repeat(9)}</span>`;
  return `<span class="wi-b">${vals.map((v, i) => `<i class="${i === vals.length - 1 ? 'now' : v > 0 ? shade(v) : 'nil'}" style="--n:${i};height:${N(v > 0 ? Math.max(6, v / max * 100) : 4)}%"></i>`).join('')}</span>`;
}
/* how strong a day was, as ink */
export const effort = v => v >= 85 ? '' : v >= 72 ? 't2' : 't3';

/* a curve through the points, ending in a dot now. pts: [x 0–1, y 0–1]; the first `old` of them are the time it's
   compared with, drawn pale */
const smooth = p => p.slice(1).reduce((d, q, i) => { const a = p[i - 1] || p[i], b = p[i], n = p[i + 2] || q;
  /* the handles stay between the two points, so a curve never runs back on itself or past a peak */
  const y1 = Math.min(Math.max(b[1] + (q[1] - a[1]) / 6, Math.min(b[1], q[1])), Math.max(b[1], q[1])), y2 = Math.min(Math.max(q[1] - (n[1] - b[1]) / 6, Math.min(b[1], q[1])), Math.max(b[1], q[1])), w = (q[0] - b[0]) / 3;
  return d + `C${N(b[0] + w)} ${N(y1)} ${N(q[0] - w)} ${N(y2)} ${N(q[0])} ${N(q[1])}`; }, `M${N(p[0][0])} ${N(p[0][1])}`);
export function curve(pts, old = 0) {
  if (pts.length < 2) return '<span class="wi-ln off"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30H100"/></svg></span>';
  const p = pts.map(([x, y]) => [x * 100, 36 - 32 * y]), e = p[p.length - 1], n = old ? p.slice(old - 1) : p;
  return `<span class="wi-ln"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${smooth(p)}V40H${N(p[0][0])}Z"/>${old > 1 ? `<path class="o" pathLength="1" d="${smooth(p.slice(0, old))}"/>` : ''}<path pathLength="1" d="${n.length > 1 ? smooth(n) : `M${N(e[0])} ${N(e[1])}h.01`}"/></svg><i style="top:${N(e[1] * 2.5)}%"></i></span>`;
}
/* values as points: evenly spaced, or at their own times (xs), from their lowest to their highest */
export function points(vals, xs = null) {
  const lo = Math.min(...vals), span = Math.max(...vals) - lo, x0 = xs ? xs[0] : 0, w = xs ? xs[xs.length - 1] - x0 || 1 : Math.max(1, vals.length - 1);
  return vals.map((v, i) => [((xs ? xs[i] : i) - x0) / w, span ? (v - lo) / span : .5]);
}
/* a line's small version, for a row of a list */
export function spark(vals) {
  if (vals.length < 2) return '<svg class="wi-sp" viewBox="0 0 46 20" aria-hidden="true"><circle cx="43" cy="10" r="2.8"/></svg>';
  const p = points(vals).map(([x, y]) => [x * 42 + 1, 17.5 - y * 15]), e = p[p.length - 1];
  return `<svg class="wi-sp" viewBox="0 0 46 20" aria-hidden="true"><polyline points="${p.map(q => `${N(q[0])},${N(q[1])}`).join(' ')}"/><circle cx="${N(e[0])}" cy="${N(e[1])}" r="2.8"/></svg>`;
}
/* a session's intensity in nine rising bars */
export const meter = (v, cls = '') => `<span class="wi-mt${cls ? ' ' + cls : ''}">${Array.from({ length: 9 }, (_, i) => `<i class="${i < Math.round(v / 100 * 9) ? '' : 'o'}" style="--n:${i};height:${36 + i * 8}%"></i>`).join('')}</span>`;

/* the week in seven days: [letter, what's in the circle, the word under it, d done, r rest, n today] */
export const days = ds => `<span class="wi-dy">${ds.map(([l, n, w, c]) => `<span>${l}<b class="${c}">${n}</b><em>${w || '&nbsp;'}</em></span>`).join('')}</span>`;
export const dots = cs => `<span class="wi-dd">${cs.map(c => `<i class="${c}"></i>`).join('')}</span>`;
/* the last weeks as columns: each [sessions, target], filled as far as it got; the last is this week */
export const weeks = ws => `<span class="wi-wk">${ws.map(([n, of], i) => { const h = Math.min(4, of), on = Math.min(h, Math.floor(n / of * h + 1e-6)); return `<span>${Array.from({ length: h }, (_, j) => `<i class="${h - j <= on ? 'd' : i === ws.length - 1 && h - j === on + 1 ? 'n' : ''}"></i>`).join('')}</span>`; }).join('')}</span>`;
/* days in columns of a week: '' none, 1–4 how strong, r rest, f to come; n marks today */
export const heat = cells => `<span class="wi-ht">${cells.map(c => `<i class="${c}"></i>`).join('')}</span>`;

/* the bar as it was loaded: one side's plates, heaviest first, their heights and widths by weight */
export function barbell(side, most) {
  let x = 58, o = '';
  side.slice(0, 7).forEach((w, i) => { const k = Math.sqrt(w / most), h = 26 + 50 * k, t = 4 + 8 * k; x -= t + 2;
    for (const X of [x, 200 - x - t]) o += `<rect x="${N(X)}" y="${N(42 - h / 2)}" width="${N(t)}" height="${N(h)}" rx="${N(Math.min(3.5, t / 2.6))}" class="${i ? w < most * .2 ? 'p3' : 'p2' : 'p1'}"/>`; });
  return `<svg class="wi-bb" viewBox="0 0 200 84" aria-hidden="true"><rect class="ax" y="39.5" width="200" height="5" rx="2.5"/><rect x="58" y="36" width="4" height="12" rx="1.5"/><rect x="138" y="36" width="4" height="12" rx="1.5"/>${o}</svg>`;
}
/* names against their numbers, the longest bar the most */
export const hbars = rows => { const max = Math.max(...rows.map(r => r[1]), 1); return `<span class="wi-hs">${rows.map(([a, b]) => `<span class="wi-hb"><span>${a}</span><u style="width:${N(b / max * 100)}%"></u><b>${b}</b></span>`).join('')}</span>`; };
/* one bar shared out by how much each has */
export const share = ns => `<span class="wi-st">${ns.map((n, i) => `<i style="flex:${n};opacity:${N(Math.max(.16, 1 - i * .155))}"></i>`).join('')}</span>`;
/* how far along a goal is, 0–1 */
export const goal = (label, p, act = '') => `<span class="wi-gl"${act}><span class="wi-f"><span>${label}</span><b>${Math.round(p * 100)}%</b></span><u><i style="width:${N(Math.min(1, p) * 100)}%"></i></u></span>`;
