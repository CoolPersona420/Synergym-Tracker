/* The consistency badge: six emblems, Tier I to VI (src/lib/tier.js says which one is yours). The wolf is always the
   logo, untouched: one flat shape, straight cuts, red eyes. Two shapes lock round it: a shield, which is the logo's
   outline made simple (ears, cheeks, chin), in front of a circle its points pierce. Fangs cut like the wolf's ears open
   from the circle, and gems are set where the two meet. The lower the tier, the simpler:
   I one thin line, asleep / II the logo itself, awake / III red eyes and one frame / IV steel, a ruby, a pair of fangs /
   V red, three rubies, two pairs / VI a crest of its own, in gold.
   Ink is currentColor, so I to III are drawn in the theme's ink, and what is cut out of them shows the ground they
   stand on (--gap); IV to VI keep their own colours in every theme. No SVG filters: sharp at any size, cheap to draw.
   badgeSVG is the emblem as one picture; medalHTML is the same emblem in layers, so forge() can put it together a part
   at a time (the opening, the tier page, a new tier). Tiers here count from 0, as in tier.js */
import { WOLF_BODY_D, WOLF_EYES_D, WOLF_NOSE_D } from './wolfmark.js';

const RED = '#E8261A', PAPER = '#F7F5F0', INK = 'currentColor';
const n1 = n => Math.round(n * 10) / 10, poly = p => 'M' + p.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L') + 'Z', flip = p => p.map(([x, y]) => [400 - x, y]);
const cap = t => Math.max(0, Math.min(5, t | 0));

/* the shield, VI's own larger one, and the ring behind them */
const RG = 156, SHIELD = [[200, 96], [308, 22], [334, 192], [200, 394], [66, 192], [92, 22]], CREST = [[200, 102], [320, 2], [340, 190], [200, 408], [60, 190], [80, 2]];
const inset = (p, d) => p.map((b, i) => {
  const a = p[(i + 5) % 6], c = p[(i + 1) % 6], e = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y); return [-y / l, x / l]; };
  const m = e(a, b), o = e(b, c), k = d / (1 + m[0] * o[0] + m[1] * o[1]); return [b[0] + (m[0] + o[0]) * k, b[1] + (m[1] + o[1]) * k];
});
const inside = (p, [x, y]) => { let c = false; p.forEach((a, i) => { const b = p[(i + 5) % 6]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
const on = (r, h) => [200 + r * Math.sin(h * Math.PI / 180), 200 - r * Math.cos(h * Math.PI / 180)];
/* the ring, w wide, cut wherever the shield or a gem (at an angle, so many degrees either side) stands in front of it */
function ring(w, c, gems = [], p = SHIELD) {
  const K = inset(p, -8), cut = (h, q) => inside(K, on(RG - w / 2 + q * w / 2, h)) || gems.some(([a, e]) => Math.abs((h - a + 540) % 360 - 180) < e);
  const arc = (a, b) => { const big = b - a > 180 ? 1 : 0, P = (r, h) => on(r, h).map(n1).join(' '); return `M${P(RG, a)}A${RG} ${RG} 0 ${big} 1 ${P(RG, b)}L${P(RG - w, b)}A${RG - w} ${RG - w} 0 ${big} 0 ${P(RG - w, a)}Z`; };
  let d = '', start = 0, from = null; while (!cut(start, 0)) start++;
  for (let h = start; h <= start + 360; h += 0.5) if (!cut(h, 0)) from ??= h; else if (from != null) { d += arc(from, h - 0.5); from = null; }
  return `<path d="${d}" fill="${c}"/>`;
}
const rule = (d, w, c, o = 1, p = SHIELD) => `<path d="${poly(inset(p, d + w / 2))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter" stroke-miterlimit="12"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const slab = (d, c, p = SHIELD) => `<path d="${poly(inset(p, d))}" fill="${c}"/>`;
/* the far half of a shield, a shade darker: one straight fold down the middle */
const fold = (d, o, p = SHIELD, c = '#000') => `<path d="${poly(inset(p, d).slice(0, 4))}" fill="${c}" opacity="${o}"/>`;
/* a gem: a kite with a flat table, plain facets lit from the upper left, in a thin setting */
const CUT = { ruby: ['#FF9C8F', '#D61F14', '#7C0C06', '#B3170D', '#FF4B3B'], ice: ['#FFFFFF', '#B9D3E0', '#6F8D9E', '#DCEBF2', '#F3FAFD'] };
function gem(x, y, w, h, kind, set) {
  const o = [[0, -h], [w, -h * .22], [0, h], [-w, -h * .22]].map(([a, b]) => [x + a, y + b]), i = o.map(([a, b]) => [x + (a - x) * .46, y - h * .1 + (b - y + h * .1) * .46]), c = CUT[kind];
  return `<path d="${poly(o)}" fill="${set}" stroke="${set}" stroke-width="7" stroke-linejoin="miter"/>` + [3, 0, 1, 2].map((a, j) => `<path d="${poly([o[a], o[(a + 1) % 4], i[(a + 1) % 4], i[a]])}" fill="${c[j]}"/>`).join('') + `<path d="${poly(i)}" fill="${c[4]}"/>`;
}
/* a fang: from angle a on the ring to a tip at angle t, l beyond it; w is how wide it is at the shoulder and g how far off
   the ring it starts. .lo is its lower half, for the shade */
function fang(a, t, l, w, g = 9) {
  const r = RG + g, lo = on(r, a), tip = on(r + l, t), sh = on(r + w + l * .12, a - (a - t) * .22), hi = on(r, a - (a - t) * .7);
  return Object.assign([lo, sh, tip, hi], { lo: [lo, [(sh[0] + hi[0]) / 2, (sh[1] + hi[1]) / 2], tip, hi] });
}
const FANGS = [[], [], [], [fang(121, 62, 76, 17, 4)], [fang(127, 96, 58, 16, 6), fang(99, 56, 88, 19, 6)], [fang(142, 120, 46, 15), fang(121, 95, 64, 18), fang(98, 69, 74, 21, 17), fang(74, 44, 98, 24)]];

const at = (s, k = .69, y = 204) => `<g transform="translate(200 ${y}) scale(${k}) translate(-200 -207)">${s}</g>`;
const body = (c, w = 16) => `<path d="${WOLF_BODY_D}" fill="${c}" stroke="${c}" stroke-width="${w}"/><path d="${WOLF_NOSE_D}" fill="var(--nz,var(--gap))"/>`;
const eyes = c => `<path d="${WOLF_EYES_D}" fill="${c}"/>`, GY = 350, STEEL = 'url(#tg-steel)', RUBY = 'url(#tg-red)', GOLD = 'url(#tg-gold)';
/* each tier: k, y how big the wolf is and where; w the wolf, e its eyes, rg the ring, pl the shield, gm its gems, cr the
   crown stone, b what its fangs are made of */
const ART = [
  { k: .98, y: 200, w: `<path d="${WOLF_BODY_D}" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="miter"/>`, e: '<path d="M214 214 L270 200 M186 214 L130 200" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>' },
  { k: .98, y: 200, ink: 7, w: body(INK, 7), e: eyes('var(--gap)') },
  { k: .67, y: 206, pl: rule(0, 8, INK), w: body(INK), e: eyes(RED) },
  { rg: ring(7, STEEL, [[0, 40]]), pl: slab(0, STEEL) + slab(6, '#0B0B0C') + fold(0, .22), w: body(PAPER), e: eyes(RED), gm: gem(200, GY - 1, 14, 21, 'ruby', '#D5D9DE'), b: RUBY },
  { rg: ring(7, RUBY, [[0, 40], [90, 11], [270, 11]]), pl: slab(0, RUBY) + slab(6, '#0B0B0C') + rule(13, 1.8, RED, .7) + fold(0, .22), w: body(PAPER), e: eyes(RED),
    gm: gem(200, GY - 3, 14, 21, 'ruby', '#F7D9D4') + gem(353, 200, 10, 17, 'ruby', '#F7D9D4') + gem(47, 200, 10, 17, 'ruby', '#F7D9D4'), b: RUBY },
  { rg: ring(9, GOLD, [[0, 40], [74, 30], [286, 30]], CREST), pl: slab(0, GOLD, CREST) + slab(8, '#120302', CREST) + slab(13, 'url(#tg-field)', CREST) + rule(19, 1.8, '#FFE3A0', .8, CREST) + fold(0, .26, CREST, '#3B0A00'), w: body(PAPER), e: eyes(RED),
    gm: gem(200, GY, 16, 25, 'ice', '#F0C765') + gem(352, 192, 11, 19, 'ice', '#F0C765') + gem(48, 192, 11, 19, 'ice', '#F0C765'), cr: gem(200, 40, 20, 34, 'ice', '#F0C765'), b: GOLD }];
for (const a of ART) { a.in = s => at(s, a.k, a.y); a.w = a.in(a.w); a.e = a.in(a.e); }
/* each pair of fangs, right and left */
const PAIRS = FANGS.map((w, t) => w.map(f => [[f, f.lo], [flip(f), flip(f.lo)]].map(([p, l]) => `<path d="${poly(p)}" fill="${ART[t].b}"/><path d="${poly(l)}" ${t === 5 ? 'fill="url(#tg-core)"' : 'fill="#000" opacity=".26"'}/>`)));

/* the metals, once per page (mountTierDefs): every emblem uses the same ones */
const METAL = [['tg-steel', '#E9ECF0', '#7C838E', '#C3C9D1'], ['tg-red', '#FF4A3C', '#E8261A', '#B3150C'], ['tg-gold', '#FBE7AE', '#D9A743', '#A9761F'], ['tg-core', '#E8261A', '#B3150C', '#6E0A05'], ['tg-field', '#EE3427', '#D9241A', '#A8160E']];
export const TIER_DEFS = `<svg id="tier-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${METAL.map(([i, ...c]) => `<linearGradient id="${i}" x1=".2" y1="0" x2=".6" y2="1">${c.map((x, j) => `<stop offset="${j / 2}" stop-color="${x}"/>`).join('')}</linearGradient>`).join('')}`
  + '<linearGradient id="tg-beam" gradientUnits="userSpaceOnUse" x1="212" y1="0" x2="430" y2="0"><stop offset="0" stop-color="#FF3B2C"/><stop offset=".35" stop-color="#FF3B2C" stop-opacity=".55"/><stop offset="1" stop-color="#FF3B2C" stop-opacity="0"/></linearGradient>'
  + [3, 4, 5].map(t => `<clipPath id="tg-clip${t}"><path d="${poly(t === 5 ? CREST : SHIELD) + FANGS[t].map(f => poly(f) + poly(flip(f))).join('')}"/></clipPath>`).join('') + '</defs></svg>';
export function mountTierDefs() { if (!document.getElementById('tier-defs')) document.body.insertAdjacentHTML('beforeend', TIER_DEFS); }

/* light that crosses the metal, and a glint on its highest point, from IV */
const shine = t => t < 3 ? '' : `<g clip-path="url(#tg-clip${t})"><g transform="rotate(24 200 200)"><g class="bd-shine"><rect x="60" y="-90" width="60" height="580" fill="#fff" opacity=".22"/></g></g></g>`
  + `<g transform="translate(${t === 5 ? '200 26' : '97 30'}) scale(${.56 + t * .06})"><path class="bd-glint" d="M0-30Q2-2 30 0Q2 2 0 30Q-2 2-30 0Q-2-2 0-30Z" fill="#fff"/></g>`;
const nose = t => t < 3 ? '' : ` style="--nz:${t === 5 ? '#C81D13' : '#0B0B0C'}"`;

/* the emblem for tier t as one <svg>. cls adds classes; label is what screen readers hear (none hides it); live: its
   eyes blink and light crosses its metal, on one six-second cycle, and VI floats (style.css) */
export function badgeSVG(t, { cls = '', label = '', live = false } = {}) {
  t = cap(t); const a = ART[t];
  return `<svg class="badge-art t${t + 1}${cls ? ' ' + cls : ''}${live ? ' live' : ''}" viewBox="0 0 400 400" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}${nose(t)}>`
    + PAIRS[t].map(w => w[0] + w[1]).join('') + (a.rg || '') + (a.pl || '') + a.w + `<g class="bd-eyes">${a.e}</g>` + (a.gm || '') + (a.cr || '') + shine(t) + '</svg>';
}

/* ---- the emblem in layers ---- */
/* what flies off as it comes together: its colour and how much */
const SPARKS = [null, null, null, ['#E8261A', 6], ['#FFB3A6', 10], ['#FFD98A', 26]], rnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
export function medalHTML(t, { lite = false } = {}) {
  t = cap(t); const a = ART[t], L = (c, s, v = '0 0 400 400') => s ? `<svg class="${c}" viewBox="${v}">${s}</svg>` : '';
  const ink = t ? a.in(body(INK, a.ink)) : '', sparks = lite ? 0 : SPARKS[t]?.[1] || 0;
  const beam = t === 5 ? L('md-beam', at(['', 'scale(-1 1) translate(-400 0)'].map(x => `<g transform="${x}"><path d="M206 222 L282 184 L430 128 L272 214 Z" fill="url(#tg-beam)"/></g>`).join(''))) : '';
  return `<div class="medal t${t + 1}" aria-hidden="true" style="--pc:${SPARKS[t]?.[0] || 'var(--ink)'};--fc:${t === 5 ? 'radial-gradient(#C81D13,#8A0F08 66%)' : 'radial-gradient(#5E0C07,#1C0403 66%)'}">`
    + (t > 3 ? '<b class="md-flood"></b>' : '') + (t === 5 && !lite ? '<div class="md-rays"><b></b></div>' : '')
    + L('md-wave', rule(0, t === 5 ? 4 : 2.5, 'var(--pc)', 1, t === 5 ? CREST : SHIELD)).repeat([0, 0, 1, 1, 1, 3][t])
    + PAIRS[t].map((w, i) => L(`md-part md-r p${i}`, w[0], '200 0 200 400') + L(`md-part md-l p${i}`, w[1], '0 0 200 400')).join('') + L('md-part md-ring', a.rg) + L('md-part md-shield', a.pl)
    + `<div class="md-head">${L('md-left', ink)}${L('md-right', ink)}${L('md-whole', ink)}<div class="md-wolf"${nose(t)}>${L('', a.w)}</div>${beam}${L('md-eyes', a.e)}</div>`
    + L('md-part md-gems', a.gm) + L('md-part md-crown', a.cr) + L('md-light', shine(t)) + (t ? '<b class="md-seam"></b>' : '')
    + Array.from({ length: sparks }, (_, i) => `<b class="md-spark" style="--x:${n1((rnd(i + 40) - .5) * 250)}px;--y:${n1(20 + rnd(i + 7) * 60)}px;--s:${n1(.9 + rnd(i + 3) * .9)};--t:${n1(3.4 + rnd(i + 11) * 2.4)}s;--w:${n1(rnd(i + 21) * 4.5)}s"></b>`).join('') + '</div>';
}

/* animations started through one of these are kept in list, so they can all be dropped at once. A part the emblem
   doesn't have is skipped */
export const player = list => (el, frames, delay, duration, o = {}) => {
  if (!el) return null;
  const a = el.animate(frames, { delay, duration, fill: 'both', easing: 'linear', ...o }); list.push(a); return a;
};
const OUT = 'cubic-bezier(.22,1,.36,1)', IO = 'ease-in-out', ROW = [['.md-r', 1], ['.md-l', -1]];

/* put the emblem in m (a .medal) together from t0 on; every tier keeps what the one below does and adds something.
   flood: how far V and VI's colour spreads (the opening fills the screen with it), 0 for none. Returns when it's whole.
   Only transforms and opacity move, so it stays smooth while the app is still loading */
export function forge(m, t, play, { t0 = 0, flood = 0 } = {}) {
  t = cap(t); const q = s => m.querySelector(s), all = s => [...m.querySelectorAll(s)];
  if (t === 5) return forgeLast(m, play, t0, flood, q, all);
  const R = m.clientWidth / 2, H = t0 + 300;
  const hit = (at0, k) => play(q('.md-head'), [{ transform: 'none' }, { transform: `scale(${1 + k},${1 - k * .7})`, offset: .22 }, { transform: `scale(${1 - k * .25},${1 + k * .3})`, offset: .56 }, { transform: 'none' }], at0, 380, { easing: 'ease-out', fill: 'none' });
  /* I: only a line drawing fades in, and takes one slow breath */
  if (!t) {
    play(q('.md-wolf'), [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], t0, 420, { easing: OUT });
    play(q('.md-eyes'), [{ opacity: 0 }, { opacity: 1 }], t0 + 160, 260);
    play(q('.md-head'), [{ transform: 'none' }, { transform: 'scale(1.03)', offset: .5 }, { transform: 'none' }], t0 + 260, 520, { easing: IO, fill: 'none' });
    return t0 + 640;
  }
  /* II: the wolf's two halves lock, the seam lights and its eyes open */
  for (const [s, x] of [['.md-left', -1], ['.md-right', 1]]) play(q(s), [{ transform: `translate(${x * 9}%,${x * 15}%)`, opacity: 0 }, { opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], t0, 300, { easing: 'cubic-bezier(.7,0,.6,1)' });
  play(q('.md-whole'), [{ opacity: 0 }, { opacity: 1 }], H, 1); hit(H - 10, .045);
  const wake = at0 => play(q('.md-wolf'), [{ opacity: 0 }, { opacity: 1 }], at0, 90); if (t < 3) wake(H);
  seam(q('.md-seam'), play, H - 20, 330);
  play(q('.md-eyes'), [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1.5)', offset: .5 }, { opacity: 1, transform: 'none' }], H + 40, 300, { easing: 'ease-out' });
  const S = H + [0, 20, 50, 80, 190][t], rows = PAIRS[t].length;
  /* V floods the whole screen first */
  if (t === 4 && flood) play(q('.md-flood'), [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: `scale(${flood})` }], H + 30, 300, { easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
  /* III: the shield slams round it */
  play(q('.md-shield'), [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(.975)', offset: .6 }, { opacity: 1, transform: 'none' }], S, 340, { easing: IO });
  if (t > 2) {
    /* from IV it leans in as the fangs open, a little further with every tier */
    wake(S + 110);
    play(q('.md-head'), [{ transform: 'none' }, { transform: 'scale(.96)', offset: .24, easing: 'cubic-bezier(.3,0,.1,1)' }, { transform: `scale(${.955 + t * .035})`, offset: .55, easing: 'cubic-bezier(.4,0,.3,1)' }, { transform: 'none' }], S + 130, 620, { fill: 'none' });
  }
  /* the ring turns until its gaps meet the shield, and locks */
  play(q('.md-ring'), [{ opacity: 0, transform: 'rotate(-64deg) scale(1.1)' }, { opacity: 1, offset: .4 }, { opacity: 1, transform: 'none' }], S + 70, 460, { easing: 'cubic-bezier(.2,.9,.25,1)' });
  const B = S + 180, step = t > 3 ? 54 : 70;
  all('.md-wave').forEach((e, i) => play(e, [{ opacity: .7, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${1.3 + t * .05 + i * .16})` }], B + i * 90, 620, { easing: 'cubic-bezier(.15,.7,.25,1)', fill: 'forwards' }));
  all('.md-spark').forEach((e, i, l) => {
    const a = (i + rnd(i) * .8) / l.length * 6.283, r1 = R * .7, r2 = R * (1.12 + rnd(i + 9) * (t > 3 ? .8 : .45)), g = t === 4 ? -R * .5 * rnd(i + 3) : R * .2 * rnd(i + 3), p = (k, y = 0) => `translate(${n1(Math.cos(a) * k)}px,${n1(Math.sin(a) * k + y)}px)`;
    play(e, [{ opacity: 0, transform: p(r1) + ' rotate(45deg) scale(.4)' }, { opacity: 1, transform: p(r1 + (r2 - r1) * .55) + ' rotate(80deg) scale(1.15)', offset: .3 }, { opacity: 0, transform: p(r2, g) + ' rotate(160deg) scale(.2)' }], B + rnd(i + 5) * (t > 3 ? 200 : 60), t > 3 ? 860 : 520, { easing: 'cubic-bezier(.15,.7,.35,1)' });
  });
  /* the fangs sweep up round the ring, pair by pair */
  for (let i = 0; i < rows; i++) for (const [k, d] of ROW) play(q(k + '.p' + i), [{ opacity: 0, transform: `rotate(${d * 46}deg)` }, { opacity: 1, offset: .25 }, { opacity: 1, transform: 'none' }], B - 30 + i * step, 520, { easing: 'cubic-bezier(.16,1,.3,1)' });
  const W = B - 30 + Math.max(0, rows - 1) * step;
  play(q('.md-gems'), [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(.985)', offset: .6 }, { opacity: 1, transform: 'none' }], W + 150, 280, { easing: IO });
  if (t > 2) light(q, play, W + 90, W + 130, 1);
  return W + [0, 230, 320, 400, 420][t];
}
const seam = (el, play, at0, d) => play(el, [{ transform: 'scaleY(0)', transformOrigin: '50% 0' }, { transform: 'none', transformOrigin: '50% 0', offset: .45, easing: 'ease-in' }, { transform: 'none', transformOrigin: '50% 100%', offset: .46 }, { transform: 'scaleY(0)', transformOrigin: '50% 100%' }], at0, d, { easing: 'ease-out' });
function light(q, play, a, b, k) {
  play(q('.bd-shine'), [{ transform: 'translateX(-260px)' }, { transform: 'translateX(420px)' }], a, 450, { easing: IO });
  play(q('.bd-glint'), [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: `scale(${k}) rotate(45deg)`, offset: .42 }, { opacity: 0, transform: 'scale(0) rotate(90deg)' }], b, 440, { easing: IO, fill: 'none' });
}
/* VI is a scene of its own: two eyes open in the dark, three claws tear the dark away (opening.js draws those), and
   everything after that lands with weight. TEAR is when they tear */
export const DARK = 290, TEAR = DARK + 100;
function forgeLast(m, play, t0, flood, q, all) {
  const R = m.clientWidth / 2, T = flood ? t0 + TEAR + 30 : t0 + 300;
  /* the whole emblem jolts; k: how hard */
  const jolt = (at0, k) => play(m, [[0, 0, 1], [-5, 3, 1.03], [4, -4, .985], [-2, 2, 1.008], [0, 0, 1]].map(([x, y, z]) => ({ transform: `translate(${n1(x * k)}px,${n1(y * k)}px) scale(${1 + (z - 1) * k})` })), at0, 300, { easing: 'ease-out', fill: 'none' });
  /* the eyes are huge in the dark: they open, narrow, open wide, and draw in as the wolf forms round them */
  const E = T + 120 - t0, f = x => Math.min(1, (T - t0 - 30) * x / E), big = 2.3;
  play(q('.md-eyes'), [{ opacity: 0, transform: `scale(${big},0)`, easing: 'ease-out' }, { opacity: 1, transform: `scale(${big},.9)`, offset: f(.2) }, { opacity: 1, transform: `scale(${big},.6)`, offset: f(.42) }, { opacity: 1, transform: `scale(${big})`, offset: f(.66) },
    { opacity: 1, transform: `scale(${big * 1.06})`, offset: f(1), easing: 'cubic-bezier(.6,0,.9,.6)' }, { opacity: 1, transform: 'none' }], t0 + 30, E);
  play(q('.md-beam'), [{ opacity: 0, transform: `scale(${big * .6},${big * .8})` }, { opacity: 1, transform: `scale(${big})`, offset: .55 }, { opacity: 0, transform: `scale(${big * 1.35},${big})` }], t0 + 30 + (T - t0) * .4, (T - t0) * .6, { easing: 'ease-out' });
  if (flood) play(q('.md-flood'), [{ opacity: 0, transform: `scale(${flood})` }, { opacity: 1, transform: `scale(${flood})` }], t0 + TEAR + 150, 90, { fill: 'forwards' });
  /* the wolf's halves crash together round the eyes */
  for (const [s, x] of [['.md-left', -1], ['.md-right', 1]]) play(q(s), [{ transform: `translate(${x * 46}%,${x * 30}%) rotate(${x * 14}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], T - 30, 190, { easing: 'cubic-bezier(.7,0,.8,.6)' });
  const H = T + 160; play(q('.md-wolf'), [{ opacity: 0 }, { opacity: 1 }], flood ? H - 20 : H + 190, 40); jolt(H, .9); seam(q('.md-seam'), play, H - 20, 260);
  /* the shield drops from above the screen; the ring spins up and bites */
  const S = H + 50, B = S + 172;
  play(q('.md-shield'), [{ opacity: 0, transform: `scale(${flood ? 2.3 : 1.45})` }, { opacity: 1, offset: .45 }, { opacity: 1, transform: 'scale(.95)', offset: .72, easing: 'ease-out' }, { opacity: 1, transform: 'none' }], S, 240, { easing: 'cubic-bezier(.6,0,.9,.5)' }); jolt(B, 1.5);
  play(q('.md-ring'), [{ opacity: 0, transform: 'rotate(-430deg) scale(1.35)' }, { opacity: 1, offset: .25 }, { opacity: 1, transform: 'none' }], B - 50, 470, { easing: 'cubic-bezier(.12,.85,.2,1)' });
  /* the fangs punch out pair by pair, past their mark and back */
  for (let i = 0; i < 4; i++) for (const [k, d] of ROW) play(q(k + '.p' + i), [{ opacity: 0, transform: `rotate(${d * 34}deg) scale(.45)` }, { opacity: 1, offset: .2 }, { opacity: 1, transform: `rotate(${-d * 5}deg) scale(1.1)`, offset: .55 }, { opacity: 1, transform: 'none' }], B + 10 + i * 42, 300, { easing: 'cubic-bezier(.2,.8,.3,1)' });
  const G = B + 225; play(q('.md-gems'), [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(.98)', offset: .65 }, { opacity: 1, transform: 'none' }], G - 50, 200, { easing: 'ease-in' });
  /* last, the crown stone falls into the notch, and everything it holds goes off */
  const C = G + 150;
  play(q('.md-crown'), [{ opacity: 0, transform: 'translateY(-75%) scale(1.8)' }, { opacity: 1, offset: .4 }, { opacity: 1, transform: 'translateY(1.8%) scale(1)', offset: .8, easing: 'ease-out' }, { opacity: 1, transform: 'none' }], C - 160, 210, { easing: 'cubic-bezier(.6,0,.95,.6)' }); jolt(C, 2);
  play(q('.md-head'), [{ transform: 'none' }, { transform: 'scale(1.13)', offset: .3, easing: 'cubic-bezier(.4,0,.3,1)' }, { transform: 'none' }], C, 560, { easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'none' });
  play(q('.md-rays'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.12)', offset: .35 }, { opacity: flood ? .8 : .5, transform: 'none' }], C - 10, 620, { easing: 'cubic-bezier(.16,1,.3,1)' });
  play(q('.md-rays b'), [{ transform: 'rotate(-50deg)' }, { transform: 'none' }], C - 10, 1500, { easing: 'cubic-bezier(.1,.7,.4,1)' });
  all('.md-wave').forEach((e, i) => play(e, [{ opacity: i ? 1 : .8, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${[1.6, 2.1, 3][i]})` }], i ? C + (i - 1) * 80 : B, [420, 560, 760][i], { easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }));
  all('.md-spark').forEach((e, i, l) => {
    const a = (i + rnd(i) * .8) / l.length * 6.283, r1 = R * .6, r2 = R * (1.35 + rnd(i + 9) * 1.1), p = (k, y = 0) => `translate(${n1(Math.cos(a) * k)}px,${n1(Math.sin(a) * k + y)}px) rotate(${n1(a * 57.3)}deg)`;
    play(e, [{ opacity: 0, transform: p(r1) + ' scale(.6,1)' }, { opacity: 1, transform: p(r1 + (r2 - r1) * .6) + ' scale(3.4,1)', offset: .28 }, { opacity: 0, transform: p(r2, R * .3 * rnd(i + 3)) + ' scale(.4)' }], C + rnd(i + 5) * 70, 640 + rnd(i + 2) * 380, { easing: 'cubic-bezier(.12,.75,.35,1)' });
  });
  light(q, play, C + 150, C + 40, 1.5);
  return C + 430;
}

/* an emblem that comes together where it stands (the Consistency page, a new tier), then stays alive: el gets the layers, and
   once whole they blink, breathe and, at VI, float. from: the tier it was, whose emblem leaves first (up: it shakes and
   gives way; down: it sinks and the lower one simply appears). whole: it's there already, and only stays alive. Returns a function that stops it all */
export function showMedal(el, t, { still = false, whole = false, lite = false, from = null } = {}) {
  const list = [], play = player(list), was = from == null ? '' : `<span class="md-was">${badgeSVG(from)}</span>`, down = from != null && from > t;
  el.innerHTML = medalHTML(t, { lite }) + (still ? '' : was);
  const m = el.firstElementChild, old = el.querySelector('.md-was'), stop = () => { for (const a of list) a.cancel(); list.length = 0; };
  const live = () => { stop(); old?.remove(); if (!still) m.classList.add('live'); };
  if (still) return stop;
  if (whole) { live(); return stop; }
  let end;
  if (down) {
    play(old, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8%) scale(.9)' }], 350, 800, { easing: 'cubic-bezier(.5,0,.8,.4)' });
    play(m, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], 1000, 700, { easing: OUT }); end = 1700;
  } else {
    if (old) play(old, [0, 1, -1.5, 2, -2.5, 3, -3].map((x, i, l) => ({ opacity: i < l.length - 1 ? 1 : 0, transform: `translateX(${x}px) scale(${1 - i * .03})` })), 250, 520, { easing: 'ease-in' });
    end = forge(m, t, play, { t0: old ? 720 : 120 }) + (t === 5 ? 700 : 350);
  }
  play(el, [{ opacity: 1 }, { opacity: 1 }], end, 1, { fill: 'none' }).onfinish = live;
  return stop;
}

/* the badge on Home (and the emblem on Consistency) rests while the page moves and once it's out of sight, so a scroll has nothing else to draw;
   it goes on from where it was */
export function initBadgeRest() {
  let t = 0, held = [], root = null;
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  addEventListener('scroll', () => {
    if (!t && !held.length) { root = document.querySelector('#view :is(.badge-art,.medal).live'); held = root?.getAnimations({ subtree: true }).filter(a => a.animationName && a.playState === 'running') || []; for (const a of held) a.pause(); }
    clearTimeout(t); t = setTimeout(() => { t = 0; if (root?.isConnected && !seen(root)) return; for (const a of held) if (a.effect?.target?.isConnected) a.play(); held = []; }, 180);
  }, { passive: true });
}
