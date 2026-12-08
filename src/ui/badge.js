/* The consistency badge: an ensō, the brush circle, slashed further round with each tier, and the wolf inside it
   waking up and turning fierce. Tiers come from src/lib/tier.js.
   I    the first slash of the brush; the wolf asleep, in outline
   II   a quarter of the circle; the wolf in grey, eyes open
   III  half; the wolf in ink, scowling, red eyes and fangs
   IV   three quarters; the eyes glow, and three red claw marks tear across the circle
   V    the circle closed, the brush running dry and flicking out at its end, and signed with a red seal
   VI   a red sun inside the circle, the wolf black on it with gold eyes
   The brush stroke is a plain filled shape worked out here (no SVG filters), so it stays sharp at any size and costs
   nothing to draw. Ink is currentColor (the theme's ink); red and paper come from --seal and --surface. Nothing here
   touches the page. */
import { WOLF_BODY_D, WOLF_EYES_D, WOLF_NOSE_D } from './wolfmark.js';

const C = 200, R = 156, A0 = 112 * Math.PI / 180, SWEEP = 2 * Math.PI * 0.955;
/* how far round each tier's brush goes */
export const REACH = [0.08, 0.27, 0.52, 0.77, 1, 1];

/* smooth, repeatable wobble: the same stroke every time */
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wob = (s, k, o = 0) => { const x = s * k + o, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + o * 97) * (1 - u) + hash(i + 1 + o * 97) * u; };
const f1 = n => Math.round(n * 10) / 10;

/* the ensō, drawn from its start to `reach` (0-1 of the whole stroke), as one fast, hard stroke: it bites in with a
   slanted cut, swells, and where it stops it whips off to a point, flinging ink ahead of it. The whole circle thins,
   runs dry in long streaks of paper (holes, by the even-odd rule) and flicks outward past its start */
const pt = (a, r) => [C + r * Math.cos(a), C + r * Math.sin(a)];
const poly = pts => `M${pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
export function ensoPath(reach) {
  reach = Math.min(1, Math.max(0.01, reach));
  const full = reach >= 1, N = Math.max(14, Math.round(170 * reach)), out = [], inn = [];
  const at = s => {
    let r = R + 7 * (wob(s, 3, 1) - 0.5), w = 42 * (0.84 + 0.32 * wob(s, 7, 2));
    /* the bite: a wedge, cut on the slant, heaviest on the outside */
    if (s < 0.035) { const k = s / 0.035; w *= 0.3 + 0.7 * k; r += (1 - k) * 9; }
    if (full) { if (s > 0.62) w *= Math.max(0.08, 1 - ((s - 0.62) / 0.38) ** 1.25 * 0.92); if (s > 0.86) r += ((s - 0.86) / 0.14) ** 2 * 22; }
    else { const k = (reach - s) / Math.min(0.12, reach * 0.6); if (k < 1) w *= Math.max(0.04, k ** 0.8); }
    return { a: A0 + SWEEP * s, r, w };
  };
  for (let k = 0; k <= N; k++) {
    /* the edges ripple a little, as bristles do, smoothly rather than in teeth */
    const s = k / N * reach, { a, r, w } = at(s), jo = 3.2 * (wob(s, 46, 3) - 0.5), ji = 3.2 * (wob(s, 39, 4) - 0.5);
    out.push(pt(a, r + w / 2 + jo)); inn.push(pt(a, r - w / 2 + ji));
  }
  let d = poly([...out, ...inn.reverse()]);
  /* dry brush: long streaks of paper along the tail */
  const streaks = full ? [[0.32, 0.7, 0.96, 1.5], [-0.3, 0.74, 0.99, 1.4], [0.05, 0.8, 0.995, 1.2], [0.16, 0.66, 0.85, 1], [-0.12, 0.88, 0.995, 1]]
    : reach > 0.2 ? [[0.25, reach - Math.min(0.12, reach * 0.5), reach - 0.01, 1.1], [-0.22, reach - Math.min(0.09, reach * 0.4), reach - 0.005, 0.9]] : [];
  for (const [o, s0, s1, hw] of streaks) {
    const a = [], b = [];
    for (let k = 0; k <= 16; k++) { const s = s0 + (s1 - s0) * k / 16, { a: ang, r, w } = at(s), taper = Math.sin(Math.PI * k / 16), rr = r + o * w;
      a.push(pt(ang, rr + hw * taper)); b.push(pt(ang, rr - hw * taper)); }
    d += poly([...a, ...b.reverse()]);
  }
  /* flung ink: drops thrown on along the stroke's path, past where it ends, smaller the further they fly */
  const se = full ? 1 : reach, ae = A0 + SWEEP * se, re = at(se).r;
  for (let i = 0; i < 4; i++) {
    const ang = ae + (0.08 + i * 0.09 + 0.03 * hash(i + 40)) * (full ? 0.7 : 1), rad = re + (full ? 16 + i * 7 : (hash(i + 60) - 0.45) * 26), sz = (7 - i * 1.5) * (0.8 + 0.4 * hash(i + 80));
    const [x, y] = pt(ang, rad), e = [];
    for (let j = 0; j < 9; j++) { const t = j / 9 * 2 * Math.PI, st = 1 + 0.35 * (j % 2 ? hash(i * 9 + j) : 0) + (Math.abs(Math.cos(t - ang - Math.PI / 2)) * 0.5); e.push([x + sz * st * Math.cos(t), y + sz * Math.sin(t) * 0.8]); }
    d += poly(e);
  }
  return d;
}

const wolfAt = 'translate(200 206) scale(.62) translate(-200 -207)';
const SHUT = 'M214 214 L272 198 M186 214 L128 198';
/* awake, the wolf scowls: eyes cut steeper and narrower than the logo's, a snarl and two fangs under the nose */
const EYES_HARD = 'M208 226 L290 180 L264 214 Z M192 226 L110 180 L136 214 Z';
const SNARL = 'M168 314 L232 314 L222 322 L216 340 L208 322 L192 322 L184 340 L178 322 Z';
/* the wolf, waking tier by tier */
function wolf(t) {
  const body = (fill, op = 1) => `<path d="${WOLF_BODY_D}" fill="${fill}" stroke="${fill}" stroke-width="16" stroke-linejoin="miter"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const nose = c => `<path d="${WOLF_NOSE_D}" fill="${c}"/>`;
  const glow = (c, d = EYES_HARD) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="30" stroke-linejoin="round" opacity=".18"/><path d="${d}" fill="none" stroke="${c}" stroke-width="13" stroke-linejoin="round" opacity=".38"/>`;
  const eyes = (c, d = EYES_HARD) => `<path d="${d}" fill="${c}"/>`;
  const snarl = c => `<path d="${SNARL}" fill="${c}"/>`;
  let g;
  if (t === 0) g = `<path d="${WOLF_BODY_D}" fill="none" stroke="currentColor" stroke-width="11" stroke-linejoin="miter" opacity=".5"/><path d="${SHUT}" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity=".5"/>`;
  else if (t === 1) g = body('currentColor', 0.6) + eyes('var(--surface,#fff)', WOLF_EYES_D) + nose('var(--surface,#fff)');
  else if (t === 2) g = body('currentColor') + eyes('var(--seal,#D9261C)') + nose('var(--surface,#fff)') + snarl('var(--surface,#fff)');
  else if (t < 5) g = body('currentColor') + glow('var(--seal,#D9261C)') + eyes('var(--seal,#D9261C)') + nose('var(--surface,#fff)') + snarl('var(--surface,#fff)');
  /* on the red sun the wolf is black in every theme, its eyes and fangs gold */
  else g = body('#0B0B0B') + glow('#FFE7A8') + eyes('#FFE7A8') + nose('var(--seal,#D9261C)') + snarl('#FFE7A8');
  return `<g class="bd-wolf"><g transform="${wolfAt}">${g}</g></g>`;
}
/* three claw marks torn across the circle, top right, from IV on */
const CLAWS = (() => { let d = '';
  for (let i = 0; i < 3; i++) { const x0 = 286 + i * 30, y0 = 22 + i * 12, x1 = x0 + 62, y1 = y0 + 158 - i * 14, nx = 0.93, ny = -0.37, pts = [];
    const w = t => 12 * Math.sin(Math.PI * t ** 0.75) * (1 - 0.12 * i);
    for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push([x0 + (x1 - x0) * t + w(t) * nx, y0 + (y1 - y0) * t + w(t) * ny]); }
    for (let k = 14; k >= 0; k--) { const t = k / 14; pts.push([x0 + (x1 - x0) * t - w(t) * nx, y0 + (y1 - y0) * t - w(t) * ny]); }
    d += poly(pts); }
  return d; })();
/* the red seal that signs a finished circle, the wolf's head cut into it */
const SEAL = `<g class="bd-seal"><g transform="rotate(-5 338 338)"><rect x="306" y="306" width="64" height="64" rx="7" fill="var(--seal,#D9261C)"/><g transform="translate(338 340) scale(.13) translate(-200 -207)"><path d="${WOLF_BODY_D}" fill="var(--surface,#fff)" stroke="var(--surface,#fff)" stroke-width="16" stroke-linejoin="miter"/><path d="${WOLF_EYES_D}" fill="var(--seal,#D9261C)"/></g></g></g>`;

/* the badge for tier t (0-5, I-VI) as an <svg>; cls adds classes, label is what screen readers hear (none hides it).
   draw: the brush draws the circle as it appears (a mask uncovering it round from where the stroke starts; style.css
   times it), for the one badge on screen that celebrates a new tier, so its id can't clash */
export function badgeSVG(t, { cls = '', label = '', draw = false } = {}) {
  t = Math.max(0, Math.min(5, t | 0));
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const mask = draw ? `<defs><mask id="bd-draw" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><circle class="bd-draw" cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#fff" stroke-width="96" pathLength="100" transform="rotate(${Math.round(A0 * 180 / Math.PI) - 14} ${C} ${C})"/></mask></defs>` : '';
  return `<svg class="badge-art t${t + 1}${cls ? ' ' + cls : ''}${draw ? ' draw' : ''}" viewBox="0 0 400 400" ${a11y}>${mask}`
    + (t === 5 ? `<circle class="bd-sun" cx="${C}" cy="${C}" r="128" fill="var(--seal,#D9261C)"/>` : '')
    + `<path class="bd-enso" d="${ensoPath(REACH[t])}" fill="currentColor" fill-rule="evenodd"${draw ? ' mask="url(#bd-draw)"' : ''}/>`
    + (t >= 3 ? `<path class="bd-claws" d="${CLAWS}" fill="var(--seal,#D9261C)"/>` : '')
    + wolf(t) + (t >= 4 ? SEAL : '') + '</svg>';
}
