/* The figure, front and back, each muscle as dark as the sets it got (the top of Exercises) */
import { FIGURE } from '../data/figure.js';

/* the parts a muscle group covers, by its name: the app's own groups, and names people often give theirs. A group
   named anything else has no place on the figure; it's still in the filter row */
const ALL = ['chest', 'upper-back', 'lower-back', 'trapezius', 'deltoids', 'biceps', 'triceps', 'forearm', 'abs', 'obliques', 'gluteal', 'quadriceps', 'hamstring', 'calves', 'adductors', 'neck'];
const PARTS = {
  'chest|pecs': 'chest', 'back': 'upper-back lower-back trapezius', 'upper back|lats': 'upper-back', 'lower back': 'lower-back', 'traps': 'trapezius',
  'shoulders|delts|front delts|side delts|rear delts': 'deltoids', 'biceps': 'biceps', 'triceps': 'triceps', 'arms': 'biceps triceps forearm', 'forearms': 'forearm',
  'core|abs': 'abs obliques', 'obliques': 'obliques', 'glutes': 'gluteal', 'quads|quadriceps': 'quadriceps', 'hamstrings': 'hamstring', 'calves': 'calves',
  'legs': 'quadriceps hamstring gluteal calves adductors', 'adductors': 'adductors', 'neck': 'neck', 'full body': ALL.join(' '),
};
const BY = new Map(Object.entries(PARTS).flatMap(([k, v]) => k.split('|').map(n => [n, v.split(' ')])));
export const partsOf = group => BY.get(String(group).trim().toLowerCase()) || [];
/* sets in a week that make a muscle fully dark */
export const FULL = 12;
/* each part's sets and the group a tap on it picks: of the groups that cover it, the one that covers the least */
export function shade(groups, sets) {
  const at = new Map();
  for (const g of groups) { const l = partsOf(g); for (const p of l) { const a = at.get(p) || { n: 0, g: null, of: ALL.length }; a.n += sets.get(g) || 0; if (l.length < a.of) { a.g = g; a.of = l.length; } at.set(p, a); } }
  return at;
}
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/* from the top down: the order they fill in as the page opens */
const ORDER = ['neck', 'trapezius', 'deltoids', 'chest', 'upper-back', 'biceps', 'triceps', 'lower-back', 'abs', 'obliques', 'forearm', 'gluteal', 'adductors', 'quadriceps', 'hamstring', 'calves'];
export function bodyMap(groups, sets, on = '') {
  const at = shade(groups, sets), lit = partsOf(on);
  const side = (s, box) => `<svg viewBox="${box}">${FIGURE[s].map(([p, d]) => { const a = at.get(p);
    return `<path d="${d}"${a?.g ? ` data-m="${esc(a.g)}" data-p="${p}"` : ''}${lit.includes(p) ? ' class="on"' : ''}${a?.n ? ` style="--k:${Math.round(24 + 76 * Math.min(1, a.n / FULL))}%;--i:${ORDER.indexOf(p)}"` : ''}/>`; }).join('')}</svg>`;
  /* the filter row does the same by name, so the figure is left out for screen readers */
  return `<div class="bm-f ${lit.length ? 'sel' : 'in'}" data-act="map" aria-hidden="true">${side('front', '90 130 544 1230')}${side('back', '814 130 544 1230')}</div>`;
}
export function bodyPick(fig, on) {
  const lit = partsOf(on); fig.classList.remove('in'); fig.classList.toggle('sel', !!lit.length);
  fig.querySelectorAll('path[data-p]').forEach(p => p.classList.toggle('on', lit.includes(p.dataset.p)));
}
/* the group under a tap, or the nearest within a fingertip: an arm is only a few pixels wide */
export function bodyAt(fig, x, y) {
  for (let r = 0; r <= 18; r += 6) for (let i = 0, n = r ? 12 : 1; i < n; i++) {
    const p = document.elementFromPoint(x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI))?.closest('path[data-m]');
    if (p && fig.contains(p)) return p.dataset.m;
  }
  return null;
}
