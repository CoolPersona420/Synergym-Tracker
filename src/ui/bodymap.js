/* The figure at the top of Exercises, front and back, each muscle group shaded by its sets */
import { FIGURE } from '../data/figure.js';

/* the group a part of the figure belongs to; the rest of the body stays plain */
const GROUP = { chest: 'Chest', 'upper-back': 'Back', 'lower-back': 'Back', trapezius: 'Back', deltoids: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', quadriceps: 'Quads', hamstring: 'Hamstrings', gluteal: 'Glutes', calves: 'Calves', abs: 'Core', obliques: 'Core' };
/* from the top down: the order they fill in as the page opens */
const ORDER = ['Shoulders', 'Chest', 'Back', 'Biceps', 'Triceps', 'Core', 'Glutes', 'Quads', 'Hamstrings', 'Calves'];
/* sets in a week that shade a muscle fully */
const FULL = 12;

export function bodyMap(sets, all = 0, on = '') {
  const side = (s, vb) => `<svg viewBox="${vb}" aria-hidden="true">${FIGURE[s].map(([p, d]) => { const g = GROUP[p], n = g ? (sets.get(g) || 0) + all : 0;
    return `<path d="${d}"${g ? ` class="g${on === g ? ' on' : ''}" data-act="exm" data-m="${g}"` : ''}${n ? ` style="--k:${Math.round(24 + 76 * Math.min(1, n / FULL))}%;--i:${ORDER.indexOf(g)}"` : ''}/>`; }).join('')}</svg>`;
  return `<div class="bm-f${on ? ' sel' : ''}">${side('front', '90 130 544 1230')}${side('back', '814 130 544 1230')}</div>`;
}
