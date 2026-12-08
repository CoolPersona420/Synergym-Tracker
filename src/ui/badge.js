/* The consistency badge: an ensō, the brush circle, drawn further round with each tier, and the wolf inside it waking
   up. Tiers come from src/lib/tier.js.
   I    the first press of the brush; the wolf asleep, in outline
   II   a quarter of the circle; the wolf in grey, eyes open
   III  half; the wolf in ink, red eyes
   IV   three quarters; the eyes glow
   V    the circle closed, the brush running dry at its end, and signed with a red seal
   VI   a red sun inside the circle, the wolf black on it with gold eyes
   The brush stroke is a plain filled shape worked out here (no SVG filters), so it stays sharp at any size and costs
   nothing to draw. Ink is currentColor (the theme's ink); red and paper come from --seal and --surface. Nothing here
   touches the page. */
import { WOLF_BODY_D, WOLF_EYES_D, WOLF_NOSE_D } from './wolfmark.js';

const C = 200, R = 156, A0 = 112 * Math.PI / 180, SWEEP = 2 * Math.PI * 0.955;
/* how far round each tier's brush goes */
export const REACH = [0.035, 0.27, 0.52, 0.77, 1, 1];

/* smooth, repeatable wobble: the same stroke every time */
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wob = (s, k, o = 0) => { const x = s * k + o, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + o * 97) * (1 - u) + hash(i + 1 + o * 97) * u; };
const f1 = n => Math.round(n * 10) / 10;

/* the ensō, drawn from its start to `reach` (0-1 of the whole stroke). A partial stroke ends where the brush lifts,
   rounded; the whole one thins out and runs dry, with streaks of paper showing through */
export function ensoPath(reach) {
  reach = Math.min(1, Math.max(0.01, reach));
  const N = Math.max(10, Math.round(150 * reach)), out = [], inn = [];
  const at = s => {
    const a = A0 + SWEEP * s, r = R + 7 * (wob(s, 3, 1) - 0.5);
    /* the press at the start, a living width along the way, the dry tail at the very end */
    let w = 37 * (0.86 + 0.28 * wob(s, 7, 2));
    if (s < 0.05) w *= 1.18 - s * 2;
    if (reach >= 1 && s > 0.7) w *= 1 - ((s - 0.7) / 0.3) ** 1.4 * 0.8;
    else if (reach < 1 && s > reach - 0.05) w *= 1 - ((s - reach + 0.05) / 0.05) * 0.25;
    return { a, r, w };
  };
  for (let k = 0; k <= N; k++) {
    /* the edges ripple a little, as bristles do, smoothly rather than in teeth */
    const s = k / N * reach, { a, r, w } = at(s), jo = 3 * (wob(s, 46, 3) - 0.5), ji = 3 * (wob(s, 39, 4) - 0.5);
    out.push([C + (r + w / 2 + jo) * Math.cos(a), C + (r + w / 2 + jo) * Math.sin(a)]);
    inn.push([C + (r - w / 2 + ji) * Math.cos(a), C + (r - w / 2 + ji) * Math.sin(a)]);
  }
  /* round caps: the brush's first touch and, on a partial stroke, where it lifts */
  const cap = (p, q, dir) => { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, rr = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, b = Math.atan2(p[1] - my, p[0] - mx), pts = [];
    for (let i = 1; i < 8; i++) { const t = b + dir * Math.PI * i / 8; pts.push([mx + rr * Math.cos(t), my + rr * Math.sin(t)]); } return pts; };
  const end = reach < 1 ? cap(out[N], inn[N], 1) : [], start = cap(inn[0], out[0], 1);
  const pts = [...out, ...end, ...inn.reverse(), ...start];
  let d = `M${pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
  /* dry brush: thin streaks of paper along the tail (holes, by the even-odd rule) */
  if (reach >= 1) for (const [o, s0, s1, hw] of [[0.3, 0.8, 0.97, 1.4], [-0.28, 0.86, 0.995, 1.2], [0.02, 0.92, 0.995, 1]]) {
    const a = [], b = [];
    for (let k = 0; k <= 14; k++) { const s = s0 + (s1 - s0) * k / 14, { a: ang, r, w } = at(s), taper = Math.sin(Math.PI * k / 14), rr = r + o * w;
      a.push([C + (rr + hw * taper) * Math.cos(ang), C + (rr + hw * taper) * Math.sin(ang)]); b.push([C + (rr - hw * taper) * Math.cos(ang), C + (rr - hw * taper) * Math.sin(ang)]); }
    d += `M${[...a, ...b.reverse()].map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
  }
  return d;
}

const wolfAt = 'translate(200 206) scale(.6) translate(-200 -207)';
const SHUT = 'M214 214 L272 198 M186 214 L128 198';
/* the wolf, waking tier by tier */
function wolf(t) {
  const body = (fill, op = 1) => `<path d="${WOLF_BODY_D}" fill="${fill}" stroke="${fill}" stroke-width="16" stroke-linejoin="miter"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const nose = c => `<path d="${WOLF_NOSE_D}" fill="${c}"/>`;
  const glow = c => `<g class="bd-glow"><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="26" stroke-linejoin="round" opacity=".16"/><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="12" stroke-linejoin="round" opacity=".32"/></g>`;
  /* the eyes, with their glow, in a group of their own so they can blink */
  const eyes = (c, gl = '') => `<g class="bd-eyes">${gl}<path d="${WOLF_EYES_D}" fill="${c}"/></g>`;
  let g;
  if (t === 0) g = `<path d="${WOLF_BODY_D}" fill="none" stroke="currentColor" stroke-width="11" stroke-linejoin="miter" opacity=".5"/><path d="${SHUT}" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity=".5"/>`;
  else if (t === 1) g = body('currentColor', 0.55) + eyes('var(--surface,#fff)') + nose('var(--surface,#fff)');
  else if (t === 2) g = body('currentColor') + eyes('var(--seal,#D9261C)') + nose('var(--surface,#fff)');
  else if (t < 5) g = body('currentColor') + eyes('var(--seal,#D9261C)', glow('var(--seal,#D9261C)')) + nose('var(--surface,#fff)');
  /* on the red sun the wolf is black in every theme, so its gold eyes show on a dark theme too */
  else g = body('#0B0B0B') + eyes('#FFE7A8', glow('#FFE7A8')) + nose('var(--seal,#D9261C)');
  /* .bd-wolf wakes it on a new tier, .bd-breath moves it while it's alive (style.css) */
  return `<g class="bd-wolf"><g class="bd-breath"><g transform="${wolfAt}">${g}</g></g></g>`;
}
/* the red seal that signs a finished circle, the wolf's head cut into it */
const SEAL = `<g class="bd-seal"><g class="bd-beat"><g transform="rotate(-5 338 338)"><rect x="306" y="306" width="64" height="64" rx="7" fill="var(--seal,#D9261C)"/><g transform="translate(338 340) scale(.13) translate(-200 -207)"><path d="${WOLF_BODY_D}" fill="var(--surface,#fff)" stroke="var(--surface,#fff)" stroke-width="16" stroke-linejoin="miter"/><path d="${WOLF_EYES_D}" fill="var(--seal,#D9261C)"/></g></g></g></g>`;

/* the badge for tier t (0-5, I-VI) as an <svg>; cls adds classes, label is what screen readers hear (none hides it).
   draw: the brush draws the circle as it appears (a mask uncovering it round from where the stroke starts; style.css
   times it), for the one badge on screen that celebrates a new tier, so its id can't clash.
   live: the badge moves, more with each tier (style.css): I breathes in its sleep; II blinks; III's red eyes flare;
   IV's glow pulses; V's closed circle turns slowly and its seal beats; VI's sun throbs and sends out rings */
export function badgeSVG(t, { cls = '', label = '', draw = false, live = false } = {}) {
  t = Math.max(0, Math.min(5, t | 0));
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const mask = draw ? `<defs><mask id="bd-draw" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><circle class="bd-draw" cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#fff" stroke-width="96" pathLength="100" transform="rotate(${Math.round(A0 * 180 / Math.PI) - 14} ${C} ${C})"/></mask></defs>` : '';
  return `<svg class="badge-art t${t + 1}${cls ? ' ' + cls : ''}${draw ? ' draw' : ''}${live ? ' live' : ''}" viewBox="0 0 400 400" ${a11y}>${mask}`
    + (t === 5 ? `<circle class="bd-halo" cx="${C}" cy="${C}" r="132" fill="none" stroke="var(--seal,#D9261C)" stroke-width="7"/><circle class="bd-halo b" cx="${C}" cy="${C}" r="132" fill="none" stroke="var(--seal,#D9261C)" stroke-width="7"/>`
      + `<g class="bd-sun"><circle class="bd-pulse" cx="${C}" cy="${C}" r="128" fill="var(--seal,#D9261C)"/></g>` : '')
    + `<g class="bd-turn"><path class="bd-enso" d="${ensoPath(REACH[t])}" fill="currentColor" fill-rule="evenodd"${draw ? ' mask="url(#bd-draw)"' : ''}/></g>`
    + wolf(t) + (t >= 4 ? SEAL : '') + '</svg>';
}
