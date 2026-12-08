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
/* the wolf, waking tier by tier; s is its size in the medal */
function wolf(t) {
  const at = s => `translate(200 212) scale(${s}) translate(-200 -207)`;
  const body = (fill, op = 1) => `<path d="${WOLF_BODY_D}" fill="${fill}" stroke="${fill}" stroke-width="16" stroke-linejoin="miter"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const nose = c => `<path d="${WOLF_NOSE_D}" fill="${c}"/>`;
  const glow = c => `<g class="bd-glow"><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="26" stroke-linejoin="round" opacity=".16"/><path d="${WOLF_EYES_D}" fill="none" stroke="${c}" stroke-width="12" stroke-linejoin="round" opacity=".32"/></g>`;
  /* the eyes, with their glow, in a group of their own so they can blink */
  const eyes = (c, gl = '', op = 1) => `<g class="bd-eyes">${gl}<path d="${WOLF_EYES_D}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/></g>`;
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

/* each tier's medal: .bd-frame is the ring the sheet draws round; .bd-sun the medal that grows in behind it;
   .bd-turn turns; .bd-run, .bd-tick and .bd-shine are the light that moves over it while it's alive */
let uid = 0;
function medal(t) {
  const ring = (r, w, c = 'currentColor', op = 1, extra = '') => `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"${op < 1 ? ` opacity="${op}"` : ''}${extra}/>`;
  /* a short arc of light that runs once round a ring, then rests */
  const run = (r, w, c, op) => `<g class="bd-run">${ring(r, w, c, op, ' pathLength="100" stroke-dasharray="6 94" stroke-linecap="round" transform="rotate(-90 200 200)"')}</g>`;
  /* a band of light that crosses the medal, kept inside its disc */
  const shine = r => { const id = `bd-c${++uid}`; return `<clipPath id="${id}"><circle cx="${C}" cy="${C}" r="${r}"/></clipPath><g clip-path="url(#${id})"><g transform="rotate(24 200 200)"><g class="bd-shine"><rect x="-150" y="-40" width="70" height="480" fill="#fff" opacity=".1"/><rect x="-120" y="-40" width="16" height="480" fill="#fff" opacity=".16"/></g></g></g>`; };
  if (t === 0) return { back: '', frame: `<g class="bd-turn">${ring(182, 8, 'currentColor', 0.32, ' stroke-dasharray="4 18" stroke-linecap="round"')}</g>`, front: '' };
  if (t === 1) return { back: '', frame: ring(182, 8, 'currentColor', 0.42) + run(182, 8, 'currentColor', 0.9), front: '' };
  if (t === 2) return { back: '', frame: ring(182, 12) + run(182, 6, PAPER, 0.7), front: '' };
  if (t === 3) return { back: '', frame: ring(186, 10) + ring(164, 4) + `<path d="${ticks(24, 186, 18)}" stroke="currentColor" stroke-width="5"/>`
    + `<g class="bd-tick"><path d="${ticks(1, 186, 18)}" stroke="${RED}" stroke-width="7" stroke-linecap="round"/></g>`, front: '' };
  if (t === 4) return { back: `<g class="bd-sun"><g class="bd-turn"><path d="${teeth(18, 168, 196)}" fill="${RED}"/></g><circle cx="${C}" cy="${C}" r="170" fill="#111"/></g>`,
    frame: ring(156, 5, RED), front: shine(170) };
  return { back: `<g class="bd-sun"><g class="bd-turn"><path d="${teeth(24, 172, 198)}" fill="${GOLD}"/></g><circle cx="${C}" cy="${C}" r="174" fill="#D9261C"/></g>`,
    frame: ring(160, 5, GOLD) + ring(148, 2, GOLD), front: shine(174) + `<g class="bd-spark"><path d="M0 -22 L4.4 -4.4 L22 0 L4.4 4.4 L0 22 L-4.4 4.4 L-22 0 L-4.4 -4.4Z" fill="#FFF6D8" transform="translate(298 47)"/></g>` };
}

/* the badge for tier t (0-5, I-VI) as an <svg>; cls adds classes, label is what screen readers hear (none hides it).
   draw: the medal grows in, its ring is drawn round from the top and the wolf wakes (style.css times it), for the one
   badge on screen that celebrates a new tier, so its mask id can't clash.
   live: the badge moves, more with each tier (style.css): I breathes in its sleep and its dotted ring drifts; II
   blinks, and a light runs round its ring; III's red eyes narrow, and a glint runs round; IV's eyes glow and a red
   tick walks its bezel like a second hand; V's red points turn and light crosses the medal; VI adds a gold sparkle */
export function badgeSVG(t, { cls = '', label = '', draw = false, live = false } = {}) {
  t = Math.max(0, Math.min(5, t | 0));
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', m = medal(t);
  const mask = draw ? `<defs><mask id="bd-draw" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><circle class="bd-draw" cx="${C}" cy="${C}" r="172" fill="none" stroke="#fff" stroke-width="72" pathLength="100" transform="rotate(-92 ${C} ${C})"/></mask></defs>` : '';
  return `<svg class="badge-art t${t + 1}${cls ? ' ' + cls : ''}${draw ? ' draw' : ''}${live ? ' live' : ''}" viewBox="0 0 400 400" ${a11y}>${mask}`
    + m.back + `<g class="bd-frame"${draw ? ' mask="url(#bd-draw)"' : ''}>${m.frame}</g>` + wolf(t) + m.front + '</svg>';
}
