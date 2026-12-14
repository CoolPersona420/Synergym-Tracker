/* Liquid motion, the same idea as the rest button pouring out into its card, all over the app:
   - a button gives under your finger like a drop of water (a little wider, a little shorter) and wobbles back when
     you let go;
   - a panel (a sheet, the rest-length picker, the theme picker) pours out of what you tapped: the drop squashes,
     streams to where the panel sits, spreads out to fill it and settles with a wobble; then its contents rise in. It
     keeps the button's colour while it's open;
   - when it goes, it drains back the same way into the button it came from (or down, if that's gone);
   - a section opens and closes with a little give, as if it were full of water.
   Everything is drawn with clip-path and scale, so the page under it never moves. With Reduce motion or on a slow
   device none of this runs and the plain fades in style.css stay. */
import { webkit } from '../lib/env.js';
let calmFn = () => true;
let last = null;
const T = () => performance.now();
const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
const lerp = (a, b, t) => a + (b - a) * t;
export const liquid = () => !calmFn();

/* a wobble settling */
const E_JEL = 'cubic-bezier(.33,0,.4,1)';

export function liquidInit({ isCalm }) {
  calmFn = isCalm;
  /* what was tapped is noted even without the motion: a panel still takes its button's colour */
  if (!liquid()) { addEventListener('pointerdown', e => { if (e.target instanceof Element) mark(e.target.closest(TOUCH) || e.target); }, { capture: true, passive: true }); return; }
  MV = moveVars();
  document.documentElement.classList.add('lq');
  addEventListener('pointerdown', down, { capture: true, passive: true });
  /* a long press still counts as just tapped when it lets go */
  addEventListener('pointerup', () => { if (last) last.t = T(); }, { capture: true, passive: true });
  addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && document.activeElement && document.activeElement !== document.body) mark(document.activeElement); }, true);
  document.addEventListener('click', sectionClick);
}

/* ---------- what you touched ---------- */
const TOUCH = 'button,a,summary,label,input,select,[data-act],[role=button],[tabindex]';
function mark(el) {
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  last = { el, r: { left: r.left, top: r.top, width: r.width, height: r.height }, t: T() };
}
/* the element tapped in the last moment, and where it was */
export function tapped(ms = 900) { return last && T() - last.t < ms ? last : null; }

/* ---------- buttons ---------- */
const PRESS = '.btn,.chip,.opt,.fab,.nav-train .ring,.iconbtn,.xbtn,.row,.ss-set,.lb-d,.st-day,.stepper button,.rir-bar button,.cal-days button,.transport .tb,.tfin,.dl-tog,.th-cur,.thx-c,.lb-jump,.mp-m,.guide-toc a,.rc-min,.toast-act';
/* these have a press of their own (a slide, the dock's magnifier, the Home cards' focus); the floating buttons,
   the rest timer and the dock's + among them, all give the same way */
const OWN = '.seg button,.auth-tabs button,.toggle,.nav-i,.nav-train,.eff button,#dash > *';
const held = new WeakMap();
function down(e) {
  if (e.button > 0 || !(e.target instanceof Element)) return;
  const t = e.target.closest(TOUCH); mark(t || e.target);
  const b = e.target.closest(PRESS);
  if (!b || b.disabled || b.matches(OWN) || b.getAttribute('aria-disabled') === 'true') return;
  if (!held.has(b) && getComputedStyle(b).scale !== 'none') return;
  const w = b.offsetWidth, h = b.offsetHeight; if (!w || !h) return;
  /* a few pixels each way whatever the size: a chip squashes visibly, a wide button only just */
  const ex = Math.min(.07 * w, 6) / w, ey = Math.min(.12 * h, 5) / h;
  const old = held.get(b); if (old) old.a.cancel();
  const a = b.animate([{ scale: `${1 + ex} ${1 - ey}` }], { duration: 130, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
  const st = { a, ex, ey }; held.set(b, st);
  const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); letGo(b, st); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
}
/* let go: it springs back past round and wobbles to rest, as much as it was squashed */
function letGo(b, st) {
  if (held.get(b) !== st) return; held.delete(b);
  const s = getComputedStyle(b).scale, [cx, cy = cx] = s === 'none' ? [1, 1] : s.split(' ').map(Number);
  st.a.cancel();
  const fx = cx - 1, fy = 1 - cy; if (Math.abs(fx) < .002 && Math.abs(fy) < .002) return;
  b.animate([
    { scale: `${cx} ${cy}`, easing: 'cubic-bezier(.2,.7,.3,1)' },
    { scale: `${1 - .5 * fx} ${1 + .55 * fy}`, offset: .28, easing: E_JEL },
    { scale: `${1 + .2 * fx} ${1 - .22 * fy}`, offset: .55, easing: E_JEL },
    { scale: `${1 - .06 * fx} ${1 + .07 * fy}`, offset: .8, easing: E_JEL },
    { scale: '1 1' }], { duration: 520 });
}

/* ---------- what a panel pours out of ----------
   The painted part of what was tapped (a button's coloured circle, not the space around it): its box, colour, corner
   radius and icon. A panel starts as exactly that, in its colour with its icon, and turns into the panel; while the
   panel is open that part of the button is hidden, as if it had become the panel, and it comes back when the panel
   has drained back into it and turned back into the button. */
const alphaOf = c => {
  if (!c || c === 'transparent') return 0;
  const m = c.match(/^rgba?\(([^)]+)\)$/); if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; }
  const a = c.match(/\/\s*([\d.]+)(%?)\s*\)$/); return a ? parseFloat(a[1]) / (a[2] ? 100 : 1) : 1;
};
const rectOf = r => ({ left: r.left, top: r.top, width: r.width, height: r.height });
export function paintOf(el) {
  if (!el || !el.isConnected) return null;
  for (const c of [el, ...el.querySelectorAll(':scope > *, :scope > * > *')].slice(0, 14)) {
    const cs = getComputedStyle(c); if (alphaOf(cs.backgroundColor) < .6) continue;
    const r = c.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue;
    return { el: c, r: rectOf(r), color: cs.backgroundColor, ink: cs.color, rad: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(r.width, r.height) / 2) };
  }
  return null;
}
/* the corners of a button with nothing painted (an outline, or nothing): those of whatever in it is its whole size
   (the Home day card's chip), else round */
function radOf(el, r) {
  const half = Math.min(r.width, r.height) / 2;
  if (!el.isConnected) return half;
  for (const c of [el, ...el.querySelectorAll(':scope > *, :scope > * > *')].slice(0, 14)) {
    const b = c.getBoundingClientRect(); if (Math.abs(b.width - r.width) > 2 || Math.abs(b.height - r.height) > 2) continue;
    const v = parseFloat(getComputedStyle(c).borderTopLeftRadius); if (v > 0) return Math.min(v, half);
  }
  return half;
}
function sourceOf(from) {
  const t = from === undefined ? tapped() : from; if (!t) return null;
  const el = t.getBoundingClientRect ? t : t.el || null, p = el && paintOf(el);
  const r = p ? p.r : el && el.isConnected ? rectOf(el.getBoundingClientRect()) : t.r;
  if (!r || !inView(r)) return null;
  const s = { el, r, paint: p && p.el, color: p && p.color, ink: p && p.ink, rad: p ? p.rad : el ? radOf(el, r) : Math.min(r.width, r.height) / 2, key: keyOf(el) };
  const svg = p && p.el.querySelector('svg'), ir = svg && svg.getBoundingClientRect();
  if (ir && ir.width > 4) s.icon = { html: svg.outerHTML, w: ir.width, h: ir.height, color: getComputedStyle(svg).color, dx: ir.left + ir.width / 2 - (r.left + r.width / 2), dy: ir.top + ir.height / 2 - (r.top + r.height / 2) };
  return s;
}
/* ---------- the panel in the button's colour ----------
   A panel poured out of a coloured button stays that colour while it's open (a red sheet from the red +, a black one
   from the black +): its background is the button's, its text the button's text colour, and everything in it reads
   the same tokens mixed from those two (style.css, .lq-dye). A see-through button gives the colour it shows over the
   page. */
const rgbaOf = c => {
  let m = c && c.match(/^rgba?\(([^)]+)\)$/);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  m = c && c.match(/^color\(srgb\s+([^)]+)\)$/);
  if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
  return null;
};
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const css = ([r, g, b]) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
function under() {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;width:0;height:0;background:var(--bg)';
  document.body.append(d); const c = rgbaOf(getComputedStyle(d).backgroundColor); d.remove(); return c && c[3] > .5 ? c : [237, 237, 237, 1];
}
function dye(el, s) {
  undye(el);
  /* a see-through (glass) button opens a panel of glass, as it was */
  const c = s && rgbaOf(s.color); if (!c || c[3] < .9) return;
  const u = c[3] < .995 ? under() : null, bg = u ? [0, 1, 2].map(i => c[i] * c[3] + u[i] * (1 - c[3])) : c;
  /* its text colour, or black or white, whichever reads on it */
  let ink = rgbaOf(s.ink);
  if (!ink || ink[3] < .6 || contrast(ink, bg) < 3) ink = contrast([255, 255, 255], bg) >= contrast([0, 0, 0], bg) ? [255, 255, 255] : [14, 14, 14];
  el.style.setProperty('--dye', css(bg)); el.style.setProperty('--dye-ink', css(ink));
  el.classList.add('lq-dye'); el.classList.toggle('lq-dark', lum(bg) < .3);
}
/* back to its own colours (a sheet that closed, or opens again from something else) */
export function undye(el) {
  if (!el || !el.classList.contains('lq-dye')) return;
  el.classList.remove('lq-dye', 'lq-dark'); el.style.removeProperty('--dye'); el.style.removeProperty('--dye-ink');
}
/* The page can be drawn again while a panel is open (pick an exercise and the session redraws, and may scroll):
   the button it came from is then a new element, maybe somewhere else. A source keeps a way to find it again (its
   action and id), so the new one stays hidden while the panel is open and the panel drains back to where it is now,
   not to where the old one was (which left two + buttons on the screen). */
function keyOf(el) {
  if (!el || !el.getAttribute) return null;
  const a = el.getAttribute('data-act'); if (!a) return null;
  const id = el.getAttribute('data-id');
  return `[data-act="${CSS.escape(a)}"]` + (id ? `[data-id="${CSS.escape(id)}"]` : '');
}
const poured = new Set();
const hide = s => { if (s && s.paint && s.color) { s.paint.classList.add('lq-hide'); poured.add(s); } };
/* a button tapped again while its last panel was still draining is hidden for the new one: the old one's end doesn't
   show it */
const show = s => { if (!s) return; poured.delete(s); if (s.paint && ![...poured].some(o => o.paint === s.paint)) s.paint.classList.remove('lq-hide'); };
function relink1(s) {
  if (!s || !s.key || (s.paint ? s.paint.isConnected : s.el && s.el.isConnected)) return;
  /* the one nearest where it was, of those on the screen */
  const c = s.r ? [s.r.left + s.r.width / 2, s.r.top + s.r.height / 2] : [0, 0];
  let best = null, bd = Infinity;
  for (const e of document.querySelectorAll(s.key)) {
    const p = paintOf(e), r = p ? p.r : rectOf(e.getBoundingClientRect()); if (!r.width || !inView(r)) continue;
    const d = Math.hypot(r.left + r.width / 2 - c[0], r.top + r.height / 2 - c[1]); if (d < bd) { bd = d; best = { e, p, r }; }
  }
  if (!best) return;
  const was = poured.has(s); if (was) show(s);
  s.el = best.e; s.paint = best.p ? best.p.el : null; s.r = best.r;
  if (was) hide(s);
}
/* after the page is drawn again: the buttons open panels came from are found again and kept hidden */
export function relink() { for (const s of [...poured]) relink1(s); }
/* whatever a panel was poured from comes back (a panel that went without draining) */
export function unhide(el) {
  if (el && el._lqFrom) { show(el._lqFrom); release(el._lqFrom.held); el._lqFrom.held = null; }
  else { for (const e of document.querySelectorAll('.lq-hide, .lq-held')) e.classList.remove('lq-hide', 'lq-held'); poured.clear(); }
}
const inView = r => r && r.width > 0 && r.left < innerWidth && r.left + r.width > 0 && r.top < innerHeight && r.top + r.height > 0;

/* ---------- a panel out of its button ----------
   A panel comes out of what was tapped the way a real thing would: on a spring. Its outline (a rounded clip) starts as
   the button and swings out to the panel, going a touch past and settling back; what's in it comes along, a little
   smaller at first and reaching full size as the outline does, so nothing stands still while its frame moves. The
   button's colour and icon lie over it at first and melt into it. Draining is the same thing backwards, landing in the
   button with a small give. Every frame of the spring is worked out here and handed over as keyframes (straight lines
   between them, a frame every 16 ms), so it moves the same in every browser, whether or not it knows spring curves. */
const px = n => Math.round(n * 10) / 10 + 'px';
/* Safari moves an element on a thread of its own but cuts its shape (clip-path) on the page's, so the moment the page
   was busy (as it is the moment a panel opens) the shape stood still while the panel went on, then jumped after it: a
   drop in the wrong place, the wrong shape. So the panel is moved and scaled by registered values instead (--lq-x,
   --lq-y, --lq-s; style.css .lq-mv), which are worked out with the shape, frame by frame, in every browser. Where they
   can't be registered (Safari before 16.4) it's moved as before. */
let MV = false;
function moveVars() {
  if (!window.CSS || !CSS.registerProperty) return false;
  for (const [name, syntax, initialValue] of [['--lq-x', '<length>', '0px'], ['--lq-y', '<length>', '0px'], ['--lq-s', '<number>', '1']])
    try { CSS.registerProperty({ name, syntax, inherits: false, initialValue }); } catch (e) { if (!e || e.name !== 'InvalidModificationError') return false; }
  return true;
}
const num = n => String(Math.round(n * 1e4) / 1e4);
const mv = (x, y, k) => MV ? { '--lq-x': px(x), '--lq-y': px(y), '--lq-s': num(k) } : { transform: `translate(${px(x)},${px(y)}) scale(${num(k)})` };
const moving = (el, on) => { el.style.transformOrigin = on ? '0 0' : ''; if (MV) el.classList.toggle('lq-mv', on); };
/* Safari frosts a backdrop-filter's whole box whatever clip-path cuts it to: a glass panel pouring out of a button
   showed as a frosted slab the size of the panel from the first frame. There, its frost waits until the shape is the
   whole panel, and a draining one lets it go before its shape leaves the panel's edges (comes: it comes in between a
   and b of the way through; or goes) */
function frost(el, comes, a, b, dur) {
  if (!webkit) return null;
  const cs = getComputedStyle(el), f = cs.backdropFilter || cs.webkitBackdropFilter; if (!f || f === 'none') return null;
  const k = v => ({ backdropFilter: v, webkitBackdropFilter: v }), [p, q] = comes ? [k('none'), k(f)] : [k(f), k('none')];
  return el.animate([p, { ...p, offset: a }, { ...q, offset: b }, q], { duration: dur, fill: comes ? 'backwards' : 'forwards' });
}
/* a weight on a spring let go from rest toward 1, settling in dur ms: z is how much it's held back (1 arrives without
   going past; less goes a little past and comes back). How far it is at each of n + 1 even steps, and when (0 to 1 of
   the way through) it first gets there. */
function spring(z, dur) {
  const q = Math.sqrt(1 - z * z), w = Math.log(1 / q / .0015) / (z * dur / 1000), wd = w * q, c = z / q;
  const n = Math.max(12, Math.round(dur / 16)), xs = []; let cross = 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * dur / 1000, x = i === n ? 1 : 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + c * Math.sin(wd * t));
    if (cross === 1 && i < n && x >= 1) cross = i / n;
    xs.push(x);
  }
  return { xs, n, cross };
}
/* what's in a panel is this big (of its own size) where it leaves the button, or as big as it has to be to be the
   button's whole shape there (a button nearly as wide as its panel: smaller, the panel started narrower than it) */
const K0 = .86;
/* the panel (box R, corners rad) e of the way from the button (box S, corners srad; e 0) to itself (e 1): moved and
   scaled from its top left so that its outline, cut in its own space, lands where it should on the screen, and what's
   in it is as near the middle of that as the panel lets it be. full: the whole panel, a touch bigger or smaller about
   the place it's going (past 1, on a spring); pad lets the outline out past its edges (for its shadow). at: the point
   in the panel that sits on the button's middle at the start.
   Like a drop, it doesn't grow evenly: along the way it has furthest to go, its edge runs ahead and the sides catch
   up (on the way back that edge leads the shrinking), and its corners swell rounder while it's moving fastest. Both
   meet the panel exactly where its shape first fills it, so nothing jumps there. way: 1 pouring, -1 draining. */
const ahead = e => e > 0 && e < 1 ? e ** .78 : e, behind = e => e > 0 && e < 1 ? e ** 1.28 : e;
function shape(R, S, srad, rad, way = 1) {
  const W = R.width, H = R.height, cx = S.left + S.width / 2 - R.left, cy = S.top + S.height / 2 - R.top;
  const tall = H / Math.max(1, S.height) >= W / Math.max(1, S.width), long = way > 0 ? ahead : behind, short = way > 0 ? behind : ahead;
  const k0 = clamp(Math.max(K0, S.width / W, S.height / H), .1, 1);
  const fx = tall ? short : long, fy = tall ? long : short;
  const frame = (e, full, pad = 0) => {
    const ex = full ? e : fx(e), ey = full ? e : fy(e);
    const vw = Math.max(4, lerp(S.width, W, ex)), vh = Math.max(4, lerp(S.height, H, ey));
    const vx = lerp(S.left - R.left, 0, ex) + vw / 2, vy = lerp(S.top - R.top, 0, ey) + vh / 2;
    let k = 1, lx = W / 2, ly = H / 2, hw = W / 2, hh = H / 2, r = rad;
    if (full) k = (vw / W + vh / H) / 2;
    else {
      k = Math.max(.1, lerp(k0, 1, e), Math.min(1, vw / W), Math.min(1, vh / H)); hw = Math.min(vw / k, W) / 2; hh = Math.min(vh / k, H) / 2;
      lx = clamp(lerp(cx, W / 2, e), hw, W - hw); ly = clamp(lerp(cy, H / 2, e), hh, H - hh);
      const swell = e > 0 && e < 1 ? Math.sin(Math.PI * e) * Math.min(26, Math.min(vw, vh) * .12) : 0;
      r = Math.min((Math.max(0, lerp(srad, rad, e)) + swell) / k, hw, hh);
    }
    return { ...mv(vx - k * lx, vy - k * ly, k), clipPath: `inset(${px(ly - hh - pad)} ${px(W - lx - hw - pad)} ${px(H - ly - hh - pad)} ${px(lx - hw - pad)} round ${px(r + pad)})` };
  };
  const hw = Math.min(S.width / k0, W) / 2, hh = Math.min(S.height / k0, H) / 2;
  return { frame, k0, at: [clamp(cx, hw, W - hw), clamp(cy, hh, H - hh)] };
}
/* the button's icon over the panel, where the shape starts: it melts as the panel pours and wells back as it drains.
   A panel in its own colours (not the button's) gets the button's colour over it too, fading the same way. Placed
   and sized against what's in the panel being k0 of its size there, so it lies exactly on the button's own. */
function skin(el, s, at, k0, icon = true) {
  if (!s || !s.color) return null;
  const t = document.createElement('div'); t.className = 'lq-tint'; t.setAttribute('aria-hidden', 'true');
  Object.assign(t.style, { background: el.classList.contains('lq-dye') ? 'transparent' : s.color, top: el.scrollTop + 'px', height: el.clientHeight + 'px' });
  let i = null;
  if (s.icon && icon) {
    i = document.createElement('div'); i.className = 'lq-ico'; i.innerHTML = s.icon.html;
    Object.assign(i.style, { width: s.icon.w + 'px', height: s.icon.h + 'px', left: at[0] + s.icon.dx / k0 - s.icon.w / 2 + 'px', top: at[1] + s.icon.dy / k0 - s.icon.h / 2 + 'px', color: s.icon.color });
    t.append(i);
  }
  el.append(t); return { t, i };
}

/* ---------- what a panel carries ----------
   Parts of a button that have a place in its panel too (the Home day card's day and name are the day picker's row;
   its chevron is the sheet's ✕) don't vanish into the panel: each one flies on the panel's own spring from where it
   is to where it goes and turns into it on the way, a copy of each end (frozen as it looks) fading into the other.
   The real ones are hidden meanwhile: where it lands until it has, the button's until the panel drains back into it.
   carry: [from, to, how] pairs; how 'turn' for an icon (it turns about its middle), else text (it keeps its left edge
   and grows to the other's size). */
const LOOK = ['display', 'box-sizing', 'width', 'height', 'min-width', 'max-width', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style',
  'border-left-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-top-left-radius',
  'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius', 'background-color', 'background-image', 'background-size',
  'background-position', 'background-repeat', 'box-shadow', 'color', '-webkit-text-fill-color', 'font-family', 'font-size', 'font-weight', 'font-style',
  'font-stretch', 'font-variant-numeric', 'font-feature-settings', 'font-variation-settings', 'letter-spacing', 'word-spacing', 'line-height',
  'text-transform', 'text-align', 'text-overflow', 'text-shadow', 'text-decoration-line', 'white-space', 'overflow-x', 'overflow-y', 'vertical-align',
  'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'justify-items', 'row-gap', 'column-gap', 'flex-grow', 'flex-shrink', 'flex-basis',
  'align-self', 'grid-template-columns', 'grid-template-rows', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
const INK = ['color', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
/* a copy of el that looks as it does now (or as it will once its transitions have run: done), on its own */
function frozen(el, done) {
  if (done) el.classList.add('lq-now');
  try {
    const c = /** @type {Element} */ (el.cloneNode(true));
    const walk = (a, b, top) => {
      const cs = getComputedStyle(a), deep = !top && a instanceof SVGElement && !(a instanceof SVGSVGElement);
      let t = ''; for (const p of deep ? INK : LOOK) { const v = cs.getPropertyValue(p); if (v) t += `${p}:${v};`; }
      for (const n of [...b.attributes]) if (/^(id|class|style|role|tabindex|for|name|data-.*|aria-.*)$/.test(n.name)) b.removeAttribute(n.name);
      b.setAttribute('style', t);
      for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i], false);
    };
    walk(el, c, true);
    return c;
  } finally { if (done) el.classList.remove('lq-now'); }
}
/* each end of a pair, measured and copied, and the real ones hidden (the from ends handed back to whoever brings
   them back). within: where both ends have to be for it to be seen at all */
function prep(carry, within) {
  const out = [];
  for (const [a, b, how] of carry || []) {
    if (!a || !b || !a.isConnected || !b.isConnected) continue;
    const ra = rectOf(a.getBoundingClientRect()), rb = rectOf(b.getBoundingClientRect());
    if (ra.width < 1 || rb.width < 1 || !inView(ra) || !inView(rb) || (within && !within(ra, rb))) continue;
    const turn = how === 'turn', size = e => turn ? e.getBoundingClientRect().width : parseFloat(getComputedStyle(e).fontSize) || 1;
    out.push({ a, b, ra, rb, turn, k: size(b) / Math.max(1, size(a)), ga: frozen(a, false), gb: frozen(b, true) });
  }
  for (const p of out) { p.a.classList.add('lq-held'); p.b.classList.add('lq-held'); }
  return out.length ? out : null;
}
const release = els => { for (const e of els || []) e.classList.remove('lq-held'); };
/* fly them on the spring xs (n steps over dur ms): the copy of where it starts fades out between fade[0] and fade[1]
   of the way through, the copy of where it lands in between fade[2] and fade[3]. A part's path bends a little, the
   way it has furthest to go leading. Returns the animations and the layer they're on. */
function fly(ps, xs, n, dur, fade) {
  const layer = document.createElement('div'); layer.className = 'lq-carry'; layer.setAttribute('aria-hidden', 'true'); layer.inert = true;
  const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), smooth = v => v * v * (3 - 2 * v);
  const anims = [];
  for (const p of ps) {
    /* where each is held: its left edge's middle (text) or its middle (an icon) */
    const pin = r => p.turn ? [r.left + r.width / 2, r.top + r.height / 2] : [r.left, r.top + r.height / 2];
    const [x0, y0] = pin(p.ra), [x1, y1] = pin(p.rb), across = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    const fx = across ? ahead : behind, fy = across ? behind : ahead;
    for (const [g, r, k0, k1, r0, r1, op] of [[p.ga, p.ra, 1, p.k, 0, 90, t => 1 - smooth(ramp(t, fade[0], fade[1]))],
      [p.gb, p.rb, 1 / p.k, 1, -90, 0, t => smooth(ramp(t, fade[2], fade[3]))]]) {
      /* text gets a pixel more than it had: a box a hair narrower than its words (its size rounded) cuts them short */
      Object.assign(g.style, { position: 'absolute', left: px(r.left), top: px(r.top), width: px(r.width + (p.turn ? 0 : 1)), height: px(r.height), margin: '0', boxSizing: 'border-box' });
      layer.append(g);
      const [ax, ay] = pin(r), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ks = xs.map((e, i) => {
        const t = i / n, k = lerp(k0, k1, e), x = lerp(x0, x1, fx(e)), y = lerp(y0, y1, fy(e));
        const tx = x - cx - k * (ax - cx), ty = y - cy - k * (ay - cy);
        return { transform: `translate(${px(tx)},${px(ty)}) scale(${num(k)})${p.turn ? ` rotate(${num(lerp(r0, r1, e))}deg)` : ''}`, opacity: num(op(t)), offset: t };
      });
      anims.push(g.animate(ks, { duration: dur, fill: 'both' }));
    }
  }
  document.body.append(layer);
  return { anims, layer };
}

/* without the motion (Reduce motion, a slow device): the panel only takes the colour of what was tapped (or `from`) */
export function tint(el, from) { try { if (el) dye(el, sourceOf(from)); } catch { /* its own colours, then */ } }
/* pour a panel out of what was just tapped (or `from`: an element). kids (what's in it) come in as it opens. */
/* (if anything goes wrong, nothing is left hidden: neither the button nor what it carried, here or in the panel) */
export function pour(el, opts) { try { return pour1(el, opts || {}); } catch { stop(el); unhide(el); if (el) release(el.querySelectorAll('.lq-held')); return null; } }
function pour1(el, { from, dur = 700, kids = [], carry }) {
  if (!liquid() || !el || !el.isConnected) return null;
  stop(el);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return null;
  const R = rectOf(b), src = sourceOf(from);
  const s = src ? src.r : { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  el._lqFrom = src || { r: s }; dye(el, src);
  const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, srad = src ? src.rad : 26;
  /* what it carries is measured where it lands before anything moves (only what lands inside it) */
  const cp = prep(carry, (_, r) => r.top >= R.top - 1 && r.top + r.height <= R.top + R.height + 1);
  if (cp) el._lqFrom.held = [...el._lqFrom.held || [], ...cp.map(p => p.a)];
  /* a spring with a little give: it goes about 2.5% past and settles */
  const { frame, at, k0 } = shape(R, s, srad, rad), { xs, n, cross } = spring(.76, dur);
  /* once it's first the whole panel, its outline lets out past the edges so its shadow comes in */
  const ks = xs.map((e, i) => { const t = i / n, full = t >= cross; return { ...frame(e, full, full ? 48 * (t - cross) / (1 - cross || 1) : 0), offset: t }; });
  moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'backwards' }), anims = [a];
  /* its glass frosts once it's the whole panel (Safari) */
  const fr = frost(el, true, cross, Math.min(1, cross + .12), dur); if (fr) anims.push(fr);
  /* the button turns into the panel: its icon melts (and a panel not in its colour takes over from it) */
  const sk = skin(el, src, at, k0, !cp);
  if (sk) {
    hide(src);
    anims.push(sk.t.animate([{ opacity: 1 }, { opacity: 1, offset: .04, easing: 'cubic-bezier(.3,0,.4,1)' }, { opacity: 0, offset: .3 }, { opacity: 0 }], { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate([{ opacity: 1, scale: num(1 / k0), easing: 'cubic-bezier(.4,0,.7,.5)' }, { opacity: 0, scale: num(.6 / k0), offset: .16 }, { opacity: 0, scale: num(.6 / k0) }], { duration: dur, fill: 'forwards' }));
  }
  /* what's in it comes in while it opens, not after */
  kids.slice(0, 10).forEach((c, i) => anims.push(c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
    { duration: 300, delay: dur * .1 + i * 24, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })));
  /* what it carries flies across; the button's ends come back when it drains, the panel's when they've landed */
  if (cp) {
    const f = fly(cp, xs, n, dur, [.02, .26, .08, .36]); anims.push(...f.anims);
    const end = () => { f.layer.remove(); release(cp.map(p => p.b)); };
    a.addEventListener('finish', end); a.addEventListener('cancel', end);
  }
  el._lq = anims;
  a.addEventListener('finish', () => { if (el._lq !== anims) return; moving(el, false); sk && sk.t.remove(); });
  return a;
}
/* stop a pour or drain still running on el */
export function stop(el) {
  if (!el) return;
  if (el._lq) { for (const a of el._lq) a.cancel(); el._lq = null; el.style.transformOrigin = ''; }
  el.classList.remove('lq-mv'); for (const v of ['--lq-fx', '--lq-fy']) el.style.removeProperty(v);
  for (const t of el.querySelectorAll(':scope > .lq-tint')) t.remove();
}

/* drain a panel back into what it was poured from (src, or el's own), then call done. el is animated itself: pass a
   copy of a panel that has to go at once (main.js copies a closing sheet without anything that can be pressed or
   found in it). Its contents fade first; scrim fades out alongside. */
export function drain(el, opts = {}) {
  let ok = false; const o = { ...opts, done: () => { if (ok) return; ok = true; const s = opts.src || el && el._lqFrom; show(s); if (s) { release(s.held); s.held = null; } opts.done && opts.done(); } };
  try { return drain1(el, o); } catch { o.done(); return null; }
}
function drain1(el, { src, dur = 640, scrim, done, clear, carry }) {
  if (!liquid() || !el || !el.isConnected) return done();
  src = src || el._lqFrom; stop(el); relink1(src);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return done();
  const R = rectOf(b);
  let s = null, tgt = null;
  if (src) {
    const p = src.paint && src.paint.isConnected ? src.paint : src.el && src.el.isConnected ? src.el : null;
    if (p) { const r = p.getBoundingClientRect(); if (inView(r)) { s = rectOf(r); tgt = p; } }
    if (!s && src.r && inView(src.r)) s = src.r;
  }
  const away = !s; if (away) s = { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, half = Math.min(s.width, s.height) / 2;
  const srad = src && src.rad != null ? Math.min(src.rad, half) : half;
  /* a firmer spring: it lands in the button with a small give (about 1.5%) */
  const { frame, at, k0 } = shape(R, s, srad, rad, -1), { xs, n } = spring(.8, dur), sk = away ? null : skin(el, src, at, k0, !carry || !carry.length);
  /* its shadow goes first; with nothing to go back to it gathers into a drop and fades as it sinks, and a panel
     with no colour of the button's to turn into fades as it lands */
  const ks = xs.map((d, i) => {
    const t = i / n, kf = { ...frame(1 - d, false, 48 * Math.max(0, 1 - t / .1)), offset: t };
    if (away) kf.opacity = clamp((1 - t) / .55, 0, 1); else if (!sk) kf.opacity = clamp((.7 - t) / .35, 0, 1);
    return kf;
  });
  moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'forwards' }), anims = [a];
  /* its glass lets go while it's still the whole panel (Safari) */
  const fr = frost(el, false, 0, .06, dur); if (fr) anims.push(fr);
  /* what's in it fades as it starts to go, and is then taken out (clear), so nothing in the copy can be found */
  const inner = [...el.children].filter(c => !c.classList.contains('lq-tint'));
  inner.forEach(c => anims.push(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-in', fill: 'forwards' })));
  if (clear) setTimeout(() => { if (!el.isConnected) return; el.style.height = R.height + 'px'; el.style.overflow = 'hidden'; inner.forEach(c => c.remove()); if (sk) sk.t.style.top = '0px'; }, 140);
  /* and it turns back into the button: its colour comes back over it (over a panel not in it), then its icon */
  if (sk) {
    anims.push(sk.t.animate([{ opacity: 0 }, { opacity: 0, offset: .08, easing: 'cubic-bezier(.4,0,.6,1)' }, { opacity: 1, offset: .3 }, { opacity: 1 }], { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate([{ opacity: 0, scale: num(.6 / k0) }, { opacity: 0, scale: num(.6 / k0), offset: .26, easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, scale: num(1 / k0), offset: .6 }, { opacity: 1, scale: num(1 / k0) }], { duration: dur, fill: 'forwards' }));
  }
  if (scrim && scrim.isConnected) { const o = getComputedStyle(scrim).opacity; anims.push(scrim.animate([{ opacity: o }, { opacity: 0 }], { duration: dur * .7, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' })); }
  el._lq = anims;
  /* the button can move while it drains (the page scrolls to what was just added, or is drawn again): the panel
     follows it, so it lands where the button is now */
  if (tgt) {
    const x0 = s.left, y0 = s.top;
    const follow = () => {
      if (el._lq !== anims || !el.isConnected) return;
      if (!tgt.isConnected) { relink1(src); tgt = src.paint && src.paint.isConnected ? src.paint : src.el && src.el.isConnected ? src.el : null; if (!tgt) return; }
      const r = tgt.getBoundingClientRect(), far = Math.abs(r.left - x0) + Math.abs(r.top - y0) > .5;
      /* (style.css .lq-mv adds this to how it's moved) */
      if (MV) { el.style.setProperty('--lq-fx', far ? px(r.left - x0) : '0px'); el.style.setProperty('--lq-fy', far ? px(r.top - y0) : '0px'); }
      else el.style.translate = far ? `${px(r.left - x0)} ${px(r.top - y0)}` : '';
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }
  /* what it carried flies back: once whatever closing it does to the page is done (a day picked draws Home again, so
     where it lands is only there then) */
  let f = null, cp = null;
  if (carry && carry.length && !away) queueMicrotask(() => {
    if (el._lq !== anims || !el.isConnected) return;
    try {
      cp = prep(carry.map(([x, y, how]) => [x, typeof y === 'function' ? y() : y, how]), r => r.top >= R.top - 1 && r.top + r.height <= R.top + R.height + 1);
      if (cp) { f = fly(cp, xs, n, dur, [.02, .24, .06, .32]); anims.push(...f.anims); }
    } catch { if (cp) release(cp.map(p => p.b)); cp = null; }
  });
  const end = () => { if (f) f.layer.remove(); if (cp) release(cp.map(p => p.b)); done(); };
  a.onfinish = end; a.oncancel = end;
  /* whatever happens, the button comes back */
  setTimeout(end, dur + 500);
  return a;
}

/* ---------- sections that open and close ---------- */
function sectionClick(e) {
  const s = e.target instanceof Element && e.target.closest('summary'); if (!s || e.defaultPrevented || !liquid()) return;
  const d = s.parentElement; if (!d || d.tagName !== 'DETAILS') return;
  e.preventDefault();
  if (d.open && !d._shut) shut(d); else open(d);
}
const inner = d => [...d.children].filter(c => c.tagName !== 'SUMMARY');
function open(d) {
  const h0 = d.getBoundingClientRect().height; stop(d); d._shut = false; d.classList.remove('lq-shut');
  d.open = true; const h1 = d.getBoundingClientRect().height; if (Math.abs(h1 - h0) < 2) return;
  const o = Math.min(14, (h1 - h0) * .08);
  d.style.overflow = 'clip';
  const a = d.animate([{ height: h0 + 'px', easing: 'cubic-bezier(.3,0,.2,1)' }, { height: h1 + o + 'px', offset: .46, easing: E_JEL },
    { height: h1 - o * .4 + 'px', offset: .7, easing: E_JEL }, { height: h1 + o * .12 + 'px', offset: .87, easing: E_JEL }, { height: h1 + 'px' }], { duration: 560 });
  const anims = [a, ...inner(d).map((c, i) => c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 320, delay: 90 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }))];
  d._lq = anims; a.onfinish = () => { if (d._lq === anims) { d._lq = null; d.style.overflow = ''; } };
}
function shut(d) {
  const h1 = d.getBoundingClientRect().height; stop(d);
  d.open = false; const h0 = d.getBoundingClientRect().height; d.open = true;
  if (h1 - h0 < 2) { d.open = false; return; }
  d._shut = true; d.classList.add('lq-shut'); d.style.overflow = 'clip';
  const u = Math.min(6, (h1 - h0) * .05);
  const anims = inner(d).map(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }));
  const a = d.animate([{ height: h1 + 'px', easing: 'cubic-bezier(.5,0,.3,1)' }, { height: h0 - u + 'px', offset: .7, easing: E_JEL },
    { height: h0 + u * .35 + 'px', offset: .87, easing: E_JEL }, { height: h0 + 'px' }], { duration: 440 });
  anims.unshift(a); d._lq = anims;
  a.onfinish = () => { if (d._lq !== anims) return; for (const x of anims) x.cancel(); d._lq = null; d._shut = false; d.classList.remove('lq-shut'); d.style.overflow = ''; d.open = false; };
}

/* ---------- switches ---------- */
/* a segmented control's pill moving from [x0, w0] to [x, w]: its leading edge runs ahead, then the rest catches up
   and wobbles (the pill is the control's ::before, placed by --x and --w). It moves by left, not transform, as the
   switch's knob does: Safari would move it on a thread of its own and stretch it on the page's, so whenever the page
   was busy (it just changed) its two edges came apart */
export function pillFlow(seg, [x0, w0], [x, w]) {
  if (!liquid() || !seg.animate) return false;
  const right = x > x0, lead = right ? Math.max(x + w, x0 + w0) : Math.min(x, x0);
  /* the leading edge gets there first, the trailing edge has gone a quarter of the way */
  const tx = right ? lerp(x0, x, .22) : x, tw = right ? lead - tx : lerp(x0 + w0, x + w, .22) - x;
  try {
    const a = seg.animate([{ left: x0 + 'px', width: w0 + 'px', easing: 'cubic-bezier(.4,0,.6,1)' },
      { left: tx + 'px', width: tw + 'px', offset: .4, easing: 'cubic-bezier(.3,1.45,.5,1)' },
      { left: x + 'px', width: w + 'px' }], { duration: 560, pseudoElement: '::before' });
    /* the pill's own slide (a CSS transition) stays off while this runs: a transition would win over it */
    seg.classList.add('nt'); a.onfinish = a.oncancel = () => seg.classList.remove('nt');
    return true;
  } catch { return false; }
}
/* a switch's knob, to on or off: it stretches toward where it's going, then the back catches up */
export function knobFlow(t, on) {
  if (!liquid() || !t.animate) return false;
  const [a, b] = on ? ['0rem', '1.2rem'] : ['1.2rem', '0rem'];
  try {
    const k = t.animate([{ left: `calc(3px + ${a})`, width: '1.55rem', easing: 'cubic-bezier(.4,0,.6,1)' },
      { left: `calc(3px + ${on ? '.12rem' : '0rem'})`, width: '2.5rem', offset: .38, easing: 'cubic-bezier(.3,1.4,.5,1)' },
      { left: `calc(3px + ${b})`, width: '1.55rem' }], { duration: 520, pseudoElement: '::after' });
    t.classList.add('lq-k'); k.onfinish = k.oncancel = () => t.classList.remove('lq-k');
    return true;
  } catch { return false; }
}
