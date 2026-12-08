/* The consistency badge: the Synergym wolf in a medallion that grows with each tier. Tiers come from src/lib/tier.js.
   I    asleep, in outline, inside a dotted ring
   II   awake, in grey, inside a grey ring
   III  in ink with red eyes, inside a solid ring
   IV   its eyes glow, inside a bezel of ticks
   V    white on a black medal ringed with red points
   VI   black on a red medal ringed with gold points, gold eyes
   Ink is currentColor (the theme's ink) up to IV and the wolf's eyes and nose are cut from the paper it sits on
   (--surface); the two medals keep their own colours in every theme. No SVG filters, so it stays sharp at any size and
   costs nothing to draw; nothing here touches the page. */
import { WOLF_BODY_D, WOLF_EYES_D, WOLF_NOSE_D } from './wolfmark.js';

const C = 200, RED = 'var(--seal,#D9261C)', PAPER = 'var(--surface,#fff)', GOLD = '#B8892E';
const f1 = n => Math.round(n * 10) / 10;
const pt = (r, a) => `${f1(C + r * Math.cos(a))} ${f1(C + r * Math.sin(a))}`;

/* the points round a medal: n teeth from radius r1 out to r2, one pointing straight up */
export function teeth(n, r1, r2) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i - 0.5) / n * 2 * Math.PI - Math.PI / 2, b = i / n * 2 * Math.PI - Math.PI / 2, c = (i + 0.5) / n * 2 * Math.PI - Math.PI / 2;
    d += `M${pt(r1, a)}L${pt(r2, b)}L${pt(r1, c)}Z`;
  }
  return d;
}
/* a bezel's ticks, n of them from radius r inward by len */
const ticks = (n, r, len) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return `M${pt(r, a)}L${pt(r - len, a)}`; }).join('');

const SHUT = 'M214 214 L270 200 M186 214 L130 200';
const STAR = 'M0 -34L6 -6L34 0L6 6L0 34L-6 6L-34 0L-6 -6Z';
/* the wolf, waking tier by tier; s is its size in the medal */
function wolf(t) {
  const at = s => `translate(200 212) scale(${s}) translate(-200 -207)`;
  const body = (fill, op = 1) => `<path d="${WOLF_BODY_D}" fill="${fill}" stroke="${fill}" stroke-width="16" stroke-linejoin="miter"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const nose = c => `<path d="${WOLF_NOSE_D}" fill="${c}"/>`;
  const glow = c => `<g class="bd-glow"><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="26" stroke-linejoin="round" opacity=".16"/><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="12" stroke-linejoin="round" opacity=".32"/></g>`;
  /* the eyes, with their glow, in a group of their own so they can blink; .bd-hot is the white heat they open with
     when the tier changes, and .bd-glint the sparks at their outer corners (style.css, the tier's sheet) */
  const eyes = (c, gl = '', op = 1) => `<g class="bd-eyes">${gl}<path d="${WOLF_EYES_D}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/><path class="bd-hot" d="${WOLF_EYES_D}" fill="#FFF8E6" opacity="0"/></g>`
    + `<g class="bd-glint">${[120, 280].map(x => `<g transform="translate(${x} 188)"><path d="${STAR}" fill="#FFF8E6"/></g>`).join('')}</g>`;
  const [s, g] = [
    [0.62, `<path d="${WOLF_BODY_D}" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="miter" opacity=".45"/><path d="${SHUT}" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity=".45"/>`],
    [0.62, body('currentColor', 0.62) + eyes(PAPER, '', 0.9) + nose(PAPER)],
    [0.64, body('currentColor') + eyes(RED) + nose(PAPER)],
    [0.6, body('currentColor') + eyes(RED, glow(RED)) + nose(PAPER)],
    [0.58, body('#F4F1EA') + eyes(RED, glow(RED)) + nose('#111')],
    [0.58, body('#0B0B0B') + eyes('#FFF3C4', glow('#FFF3C4')) + nose(RED)]
  ][t];
  /* .bd-wolf wakes it on a new tier, .bd-breath moves it while it's alive (style.css) */
  return `<g class="bd-wolf"><g class="bd-breath"><g transform="${at(s)}">${g}</g></g></g>`;
}

/* each tier's medal: .bd-frame holds its rings, .bd-sun the medal disc and its points; .bd-turn turns; .bd-run,
   .bd-count, .bd-shine and .bd-spark are the light that moves over it while it's alive */
let uid = 0;
function medal(t) {
  const ring = (r, w, c = 'currentColor', op = 1, extra = '') => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"${op < 1 ? ` opacity="${op}"` : ''}${extra}/>`;
  const arc = (dash, off = 0) => ` pathLength="100" stroke-dasharray="${dash}"${off ? ` stroke-dashoffset="${off}"` : ''} stroke-linecap="round" transform="rotate(-90 200 200)"`;
  /* a light that goes round a ring once a cycle, resting at the top: a bright head and a faint tail behind it */
  const run = (r, w, c, op) => `<g class="bd-run">${ring(r, w, c, op * 0.35, arc('18 82', 14))}${ring(r, w, c, op, arc('6 94'))}</g>`;
  /* a band of light that crosses the medal, kept inside its disc */
  const shine = r => { const id = `bd-c${++uid}`; return `<clipPath id="${id}"><circle cx="${C}" cy="${C}" r="${r}"/></clipPath><g clip-path="url(#${id})"><g transform="rotate(24 200 200)"><g class="bd-shine"><rect x="-150" y="-40" width="70" height="480" fill="#fff" opacity=".1"/><rect x="-120" y="-40" width="16" height="480" fill="#fff" opacity=".16"/></g></g></g>`; };
  /* 52 dots exactly, so turning by one dot's spacing looks like no turn at all and the loop has no seam */
  if (t === 0) return { back: '', frame: `<g class="bd-turn">${ring(182, 8, 'currentColor', 0.32, ' class="bd-dots" pathLength="520" stroke-dasharray="1.8 8.2" stroke-linecap="round"')}</g>`, front: '' };
  if (t === 1) return { back: '', frame: ring(182, 8, 'currentColor', 0.42) + run(182, 8, 'currentColor', 0.9), front: '' };
  if (t === 2) return { back: '', frame: ring(182, 12) + run(182, 6, PAPER, 0.7), front: '' };
  /* the bezel counts: its ticks turn red one after another round from the top (a copy in red, uncovered by a sweep) */
  if (t === 3) { const id = `bd-m${++uid}`;
    return { back: '', frame: ring(186, 10) + ring(164, 4) + `<path d="${ticks(24, 186, 18)}" stroke="currentColor" stroke-width="5"/>`
      + `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><circle class="bd-sweep" cx="${C}" cy="${C}" r="177" fill="none" stroke="#fff" stroke-width="34" pathLength="100" stroke-dasharray="100 100" transform="rotate(-93 200 200)"/></mask>`
      + `<g class="bd-count" mask="url(#${id})"><path d="${ticks(24, 186, 18)}" stroke="${RED}" stroke-width="7"/></g>`, front: '' }; }
  if (t === 4) return { back: `<g class="bd-sun"><g class="bd-turn"><path d="${teeth(18, 168, 196)}" fill="${RED}"/></g><circle cx="${C}" cy="${C}" r="170" fill="#111"/></g>`,
    frame: ring(156, 5, RED), front: shine(170) };
  return { back: `<g class="bd-sun"><g class="bd-turn"><path d="${teeth(24, 172, 198)}" fill="${GOLD}"/></g><circle cx="${C}" cy="${C}" r="174" fill="#D9261C"/></g>`,
    frame: ring(160, 5, GOLD) + ring(148, 2, GOLD), front: shine(174) + `<g class="bd-spark"><path d="M0 -22 L4.4 -4.4 L22 0 L4.4 4.4 L0 22 L-4.4 4.4 L-22 0 L-4.4 -4.4Z" fill="#FFF6D8" transform="translate(298 47)"/></g>` };
}

/* the badge for tier t (0-5, I-VI) as an <svg>; cls adds classes, label is what screen readers hear (none hides it).
   draw: the badge morphs in over the one before it, laid on top of it (main.js tierCheck, style.css): its rings and
   medal grow out of the old ones while the wolf changes colour where it stands.
   live: the badge moves, more with each tier, on one 6-second cycle so it loops without a seam (style.css): I breathes
   in its sleep and its dotted ring drifts; from II it blinks, its eyes shut all the way; II's light goes round its
   ring; III's glint goes round; IV's eyes glow and its bezel counts round in red; V's red points turn and light
   crosses the medal; VI adds a gold sparkle */
export function badgeSVG(t, { cls = '', label = '', draw = false, live = false } = {}) {
  t = Math.max(0, Math.min(5, t | 0));
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', m = medal(t);
  return `<svg class="badge-art t${t + 1}${cls ? ' ' + cls : ''}${draw ? ' draw' : ''}${live ? ' live' : ''}" viewBox="0 0 400 400" ${a11y}>`
    + m.back + `<g class="bd-frame">${m.frame}</g>` + wolf(t) + m.front + '</svg>';
}

/* the moment the tier changes, for the sheet that marks it (main.js tierCheck): the old badge, the new one laid over it
   and the light around them, as a .tu-art; style.css plays it. Going up it gets bigger with every tier: II stirs; III
   slams its ring down and throws sparks; IV spins its bezel in; V charges, flashes and bursts out in red rays; VI
   charges longer, pulls the light in, and bursts in gold. Going down it is quiet: the eyes close, the medal draws in
   and the lower badge settles, with a dim ring closing in */
export function tierShift(from, to, label = '') {
  from = Math.max(0, Math.min(5, from | 0)); to = Math.max(0, Math.min(5, to | 0));
  const up = to > from, col = !up || to < 2 ? 'currentColor' : to === 5 ? GOLD : RED;
  const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 400 400" aria-hidden="true">${body}</svg>`;
  let back = '', fx = '';
  /* rays behind the new medal, V and VI */
  if (up && to >= 4) {
    const n = to === 5 ? 16 : 12, w = 0.045;
    let d = '';
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI - Math.PI / 2, r = i % 2 ? 250 : 300; d += `M${C} ${C}L${pt(r, a - w)}L${pt(r, a + w)}Z`; }
    back = svg('tu-back', `<g class="tu-rays"><path d="${d}" fill="${col}" opacity="${to === 5 ? 0.55 : 0.4}"/></g>`);
    /* the flash: hot white at the centre, the tier's colour at the edge */
    fx += `<defs><radialGradient id="tu-glow"><stop offset="0" stop-color="#FFF8E6"/><stop offset=".5" stop-color="${to === 5 ? '#F2C96B' : '#FF8A6E'}" stop-opacity=".7"/><stop offset="1" stop-color="${to === 5 ? '#F2C96B' : '#FF8A6E'}" stop-opacity="0"/></radialGradient></defs>`
      + `<circle class="tu-flash" cx="${C}" cy="${C}" r="230" fill="url(#tu-glow)"/>`;
  }
  /* VI pulls the light in before it bursts */
  if (up && to === 5) fx += `<circle class="tu-in" cx="${C}" cy="${C}" r="190" fill="none" stroke="${GOLD}" stroke-width="6"/>`;
  /* rings of light out from the edge (one closing in, going down) */
  const rings = up ? [1, 1, 2, 2, 3, 4][to] : 1;
  for (let k = 0; k < rings; k++) fx += `<circle class="tu-ring" style="--k:${k}" cx="${C}" cy="${C}" r="190" fill="none" stroke="${col}" stroke-width="${up ? 5 - k : 4}"${col === 'currentColor' ? ' opacity=".45"' : ''}/>`;
  /* sparks thrown out from the medal's edge, III and up */
  const sparks = up ? [0, 0, 8, 12, 18, 28][to] : 0;
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks * 360 + (i % 3) * 7).toFixed(1), d = 240 + (i * 37 % 5) * (to >= 4 ? 22 : 12), s = to >= 4 ? 7 + (i % 3) * 2 : 6;
    const c = to === 5 && i % 3 === 2 ? '#FFF3C4' : col;
    fx += `<g class="tu-p" style="--a:${a}deg;--d:${d}px;--k:${i % 4}"><path d="M${C} ${C - s}L${C + s * 0.5} ${C}L${C} ${C + s}L${C - s * 0.5} ${C}Z" fill="${c}"/></g>`;
  }
  return `<span class="tu-art ${up ? 'up' : 'down'} to${to + 1}">${back}${badgeSVG(from, { cls: 'tu-old' })}`
    + `${badgeSVG(to, { draw: true, live: true, label })}${svg('tu-fx', fx)}</span>`;
}
