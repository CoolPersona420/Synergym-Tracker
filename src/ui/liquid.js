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

/* the springs: a drop squashing as it lets go, flowing, then easing into place */
const E_SQ = 'cubic-bezier(.45,0,.55,1)', E_GO = 'cubic-bezier(.3,0,.3,1)', E_FLOW = 'cubic-bezier(.25,.8,.35,1)', E_IN = 'cubic-bezier(.4,0,.3,1)', E_JEL = 'cubic-bezier(.33,0,.4,1)';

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
function sourceOf(from) {
  const t = from === undefined ? tapped() : from; if (!t) return null;
  const el = t.getBoundingClientRect ? t : t.el || null, p = el && paintOf(el);
  const r = p ? p.r : el && el.isConnected ? rectOf(el.getBoundingClientRect()) : t.r;
  if (!r || !inView(r)) return null;
  const s = { el, r, paint: p && p.el, color: p && p.color, ink: p && p.ink, rad: p ? p.rad : Math.min(r.width, r.height) / 2, key: keyOf(el) };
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
export function unhide(el) { if (el && el._lqFrom) show(el._lqFrom); else { for (const e of document.querySelectorAll('.lq-hide')) e.classList.remove('lq-hide'); poured.clear(); } }
const inView = r => r && r.width > 0 && r.left < innerWidth && r.left + r.width > 0 && r.top < innerHeight && r.top + r.height > 0;

/* ---------- a shape between two boxes ----------
   A panel is clipped to a rounded shape that starts as the button and grows to the panel. When the button is inside
   the panel's box (a panel that opens where its button is), the shape grows out of it in place: it streams out the
   long way, then floods across. When the button is elsewhere, the panel is moved so the shape stays under it while it
   flows over (only the shape shows). Along is the way it mostly grows or travels, across the other way. */
const px = n => Math.round(n * 10) / 10 + 'px';
/* Safari moves an element on a thread of its own but cuts its shape (clip-path) on the page's, so the moment the page
   was busy (as it is the moment a panel opens) the shape stood still while the panel went on, then jumped after it: a
   drop in the wrong place, the wrong shape. So the panel is moved by two registered lengths instead (--lq-x, --lq-y;
   style.css .lq-mv), which are worked out with the shape, frame by frame, in every browser. Where they can't be
   registered (Safari before 16.4) it's moved as before. */
let MV = false;
function moveVars() {
  if (!window.CSS || !CSS.registerProperty) return false;
  for (const name of ['--lq-x', '--lq-y']) try { CSS.registerProperty({ name, syntax: '<length>', inherits: false, initialValue: '0px' }); } catch (e) { if (!e || e.name !== 'InvalidModificationError') return false; }
  return true;
}
const mv = (x, y) => MV ? { '--lq-x': px(x), '--lq-y': px(y) } : { transform: `translate(${px(x)},${px(y)})` };
const moving = (el, on) => { if (MV) el.classList.toggle('lq-mv', on); };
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
function geo(R, s) {
  const W = R.width, H = R.height, sw = clamp(s.width, 14, W), sh = clamp(s.height, 14, H);
  const sc = [s.left + s.width / 2, s.top + s.height / 2], fc = [R.left + W / 2, R.top + H / 2];
  const inside = sc[0] >= R.left && sc[0] <= R.left + W && sc[1] >= R.top && sc[1] <= R.top + H;
  const S = [clamp(s.left - R.left, 0, W), clamp(s.top - R.top, 0, H), clamp(s.left + s.width - R.left, 0, W), clamp(s.top + s.height - R.top, 0, H)];
  /* where in the panel the drop starts: as near the button as the panel reaches */
  const p0 = inside ? [(S[0] + S[2]) / 2, (S[1] + S[3]) / 2] : [clamp(sc[0] - R.left, sw / 2, W - sw / 2), clamp(sc[1] - R.top, sh / 2, H - sh / 2)];
  const vert = inside ? H - sh >= W - sw : Math.abs(fc[1] - sc[1]) + H - sh >= Math.abs(fc[0] - sc[0]) + W - sw;
  return { R, W, H, S, sw, sh, sc, fc, p0, pf: [W / 2, H / 2], vert, inside };
}
/* a keyframe from a box [left, top, right, bottom] in the panel */
function box(g, [l, t, r, b], rad, extra) {
  const rr = rad == null ? Math.min(r - l, b - t) / 2 : rad;
  return { ...mv(0, 0), clipPath: `inset(${px(t)} ${px(g.W - r)} ${px(g.H - b)} ${px(l)} round ${px(rr)})`, ...extra };
}
/* the button's box squashed about its centre (ka along, kc across), kept in the panel */
function about(g, ka, kc) {
  const [l, t, r, b] = g.S, cx = (l + r) / 2, cy = (t + b) / 2, [kx, ky] = g.vert ? [kc, ka] : [ka, kc], hw = (r - l) * kx / 2, hh = (b - t) * ky / 2;
  return [clamp(cx - hw, 0, g.W), clamp(cy - hh, 0, g.H), clamp(cx + hw, 0, g.W), clamp(cy + hh, 0, g.H)];
}
/* the button's box spread toward the panel's: pa of the way along, pc across, first narrowed across by thin */
function spread(g, pa, pc, thin = 1) {
  const [l, t, r, b] = g.S, [qx, qy, tx, ty] = g.vert ? [pc, pa, thin, 1] : [pa, pc, 1, thin];
  const cx = (l + r) / 2, cy = (t + b) / 2, hw = (r - l) * tx / 2, hh = (b - t) * ty / 2;
  return [lerp(cx - hw, 0, qx), lerp(cy - hh, 0, qy), lerp(cx + hw, g.W, qx), lerp(cy + hh, g.H, qy)];
}
/* a keyframe for a shape on its way between the button and the panel: m is how far (0 the button, 1 the panel),
   w and h its size */
function frame(g, m, w, h, rad, extra) {
  const { R } = g, qx = lerp(g.p0[0], g.pf[0], m), qy = lerp(g.p0[1], g.pf[1], m);
  const tx = lerp(g.sc[0], g.fc[0], m) - (R.left + qx), ty = lerp(g.sc[1], g.fc[1], m) - (R.top + qy);
  const r = rad == null ? Math.min(w, h) / 2 : rad;
  return { ...mv(tx, ty), clipPath: `inset(${px(qy - h / 2)} ${px(R.width - qx - w / 2)} ${px(R.height - qy - h / 2)} ${px(qx - w / 2)} round ${px(r)})`, ...extra };
}
/* sizes given along and across */
const sz = (g, a, c) => g.vert ? [c, a] : [a, c];
const sizes = g => ({ A: g.vert ? g.H : g.W, C: g.vert ? g.W : g.H, sA: g.vert ? g.sh : g.sw, sC: g.vert ? g.sw : g.sh });
/* the button's icon over the panel, where the shape starts: it melts as the panel pours and wells back as it drains.
   A panel in its own colours (not the button's) gets the button's colour over it too, fading the same way. */
function skin(el, s, g) {
  if (!s || !s.color) return null;
  const t = document.createElement('div'); t.className = 'lq-tint'; t.setAttribute('aria-hidden', 'true');
  Object.assign(t.style, { background: el.classList.contains('lq-dye') ? 'transparent' : s.color, top: el.scrollTop + 'px', height: el.clientHeight + 'px' });
  let i = null;
  if (s.icon) {
    i = document.createElement('div'); i.className = 'lq-ico'; i.innerHTML = s.icon.html;
    Object.assign(i.style, { width: s.icon.w + 'px', height: s.icon.h + 'px', left: g.p0[0] + s.icon.dx - s.icon.w / 2 + 'px', top: g.p0[1] + s.icon.dy - s.icon.h / 2 + 'px', color: s.icon.color });
    t.append(i);
  }
  el.append(t); return { t, i };
}

/* without the motion (Reduce motion, a slow device): the panel only takes the colour of what was tapped (or `from`) */
export function tint(el, from) { try { if (el) dye(el, sourceOf(from)); } catch { /* its own colours, then */ } }
/* pour a panel out of what was just tapped (or `from`: an element). kids rise in once it has filled. */
export function pour(el, opts) { try { return pour1(el, opts || {}); } catch { stop(el); unhide(el); return null; } }
function pour1(el, { from, dur = 700, jelly = true, kids = [] }) {
  if (!liquid() || !el || !el.isConnected) return null;
  stop(el);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return null;
  const R = rectOf(b), src = sourceOf(from);
  const s = src ? src.r : { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  el._lqFrom = src || { r: s }; dye(el, src);
  const g = geo(R, s), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, srad = src ? src.rad : 26;
  const { A, C, sA, sC } = sizes(g), end = { ...mv(0, 0), clipPath: `inset(-48px round ${rad + 48}px)`, offset: 1 };
  const k = (m, a, c, o, e, r) => ({ ...frame(g, m, ...sz(g, a, c), r), offset: o, easing: e });
  const ks = g.inside ? [
    box(g, g.S, srad, { offset: 0, easing: E_SQ }),
    box(g, about(g, .86, 1.12), null, { offset: .08, easing: E_SQ }),
    box(g, about(g, 1.08, .94), null, { offset: .16, easing: E_GO }),
    box(g, spread(g, .6, 0, .86), null, { offset: .4, easing: E_FLOW }),
    box(g, spread(g, 1, 0, .9), null, { offset: .54, easing: E_IN }),
    box(g, [0, 0, g.W, g.H], rad, { offset: .68, easing: 'ease-out' }), end]
    : [
      k(0, sA, sC, 0, E_SQ, srad),
      k(0, sA * .84, sC * 1.14, .08, E_SQ),
      k(0, sA * 1.08, sC * .94, .16, E_GO),
      k(.62, lerp(sA, A, .62), Math.max(sC * .8, lerp(sC, C, .2) * .82), .4, E_FLOW),
      k(1, A, Math.max(sC, C * .9), .54, E_IN),
      k(1, A, C, .68, 'ease-out', rad), end];
  moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'backwards' });
  const anims = [a]; let jel = null;
  /* its glass frosts once it's the whole panel (Safari) */
  const fr = frost(el, true, .68, .8, dur); if (fr) anims.push(fr);
  a.addEventListener('finish', () => { if (el._lq === anims) moving(el, false); });
  /* the button turns into the panel: its icon melts (and a panel not in its colour takes over from it) */
  const sk = skin(el, src, g);
  if (sk) {
    hide(src);
    anims.push(sk.t.animate([{ opacity: 1 }, { opacity: 1, offset: .14, easing: 'cubic-bezier(.4,0,.5,1)' }, { opacity: 0, offset: .52 }, { opacity: 0 }], { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate([{ opacity: 1, scale: 1, easing: 'cubic-bezier(.4,0,.7,.5)' }, { opacity: 0, scale: .5, offset: .24 }, { opacity: 0, scale: .5 }], { duration: dur, fill: 'forwards' }));
  }
  /* it lands: the side it came from holds, the rest wobbles, a few pixels whatever the size */
  if (jelly) {
    const j = Math.min(12, A * .035) / A, jc = Math.min(8, C * .02) / C;
    const sc = (x, y) => (g.vert ? `${1 + y} ${1 + x}` : `${1 + x} ${1 + y}`);
    const hx = g.sc[0] < g.fc[0] ? '0%' : '100%', hy = g.sc[1] < g.fc[1] ? '0%' : '100%';
    el.style.transformOrigin = g.inside ? `${hx} ${hy}` : g.vert ? (g.sc[1] < g.fc[1] ? '50% 100%' : '50% 0%') : (g.sc[0] < g.fc[0] ? '100% 50%' : '0% 50%');
    anims.push(jel = el.animate([
      { scale: '1 1', offset: 0 }, { scale: '1 1', offset: .58, easing: E_JEL }, { scale: sc(j, -jc), offset: .7, easing: E_JEL },
      { scale: sc(-.45 * j, .5 * jc), offset: .81, easing: E_JEL }, { scale: sc(.15 * j, -.15 * jc), offset: .91, easing: E_JEL }, { scale: '1 1' }], { duration: dur + 80 }));
  }
  kids.slice(0, 10).forEach((c, i) => anims.push(c.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
    { duration: 360, delay: dur * .6 + i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })));
  el._lq = anims;
  (jel || a).onfinish = () => { if (el._lq !== anims) return; el.style.transformOrigin = ''; sk && sk.t.remove(); };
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
  let ok = false; const o = { ...opts, done: () => { if (ok) return; ok = true; show(opts.src || el && el._lqFrom); opts.done && opts.done(); } };
  try { return drain1(el, o); } catch { o.done(); return null; }
}
function drain1(el, { src, dur = 640, scrim, done, clear }) {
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
  const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, srad = src && src.rad != null ? Math.min(src.rad, Math.min(s.width, s.height) / 2) : null;
  const g = geo(R, s), { A, C, sA, sC } = sizes(g), sk = away ? null : skin(el, src, g);
  const fade = sk ? {} : { opacity: 1 }, gone = sk ? {} : { opacity: 0 };
  const start = { ...mv(0, 0), clipPath: `inset(-48px round ${rad + 48}px)`, offset: 0, easing: E_SQ };
  const k = (m, a, c, o, e, r, x) => ({ ...frame(g, 1 - m, ...sz(g, a, c), r, x), offset: o, ...(e ? { easing: e } : {}) });
  const ks = away
    /* nothing to go back to: it gathers into a drop and sinks away */
    ? [{ ...start, opacity: 1 }, k(.2, A * .97, C * .985, .14, E_GO, rad), k(.55, lerp(A, sA, .7), lerp(C, sC, .8), .5, E_FLOW),
      k(1, sA * 1.1, sC * .9, .78, E_SQ, null, { opacity: 1 }), k(1, sA * .6, sC * .6, 1, null, null, { opacity: 0 })]
    : g.inside ? [
      { ...start, ...fade },
      box(g, spread(g, .985, .97), rad, { offset: .14, easing: E_GO }),
      box(g, spread(g, .92, 0, .86), null, { offset: .36, easing: E_FLOW }),
      box(g, spread(g, .3, 0, .8), null, { offset: .58, easing: E_IN }),
      box(g, about(g, .84, 1.16), null, { offset: .72, easing: E_SQ, ...fade }),
      box(g, about(g, 1.07, .93), null, { offset: .83, easing: E_SQ }),
      box(g, about(g, .98, 1.03), null, { offset: .92, easing: E_SQ }),
      box(g, g.S, srad, { offset: 1, ...gone })]
    : [
      { ...start, ...fade },
      k(0, A * .97, C * .985, .12, E_GO, rad),
      k(.25, lerp(A, sA, .12), sC * .86, .36, E_FLOW),
      k(.7, lerp(A, sA, .74), sC * .78, .58, E_IN),
      k(1, sA * .84, sC * 1.16, .72, E_SQ, null, fade),
      k(1, sA * 1.07, sC * .93, .83, E_SQ),
      k(1, sA * .98, sC * 1.03, .92, E_SQ),
      k(1, sA, sC, 1, null, srad, gone)];
  moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'forwards' }), anims = [a];
  /* its glass lets go while it's still the whole panel (Safari) */
  const fr = frost(el, false, 0, .1, dur); if (fr) anims.push(fr);
  /* what's in it fades as it starts to go, and is then taken out (clear), so nothing in the copy can be found */
  const inner = [...el.children].filter(c => !c.classList.contains('lq-tint'));
  inner.forEach(c => anims.push(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' })));
  if (clear) setTimeout(() => { if (!el.isConnected) return; el.style.height = R.height + 'px'; el.style.overflow = 'hidden'; inner.forEach(c => c.remove()); if (sk) sk.t.style.top = '0px'; }, 160);
  /* and it turns back into the button: its icon wells back (and its colour, over a panel not in it) */
  if (sk) {
    anims.push(sk.t.animate([{ opacity: 0 }, { opacity: 0, offset: .4, easing: 'cubic-bezier(.4,0,.5,1)' }, { opacity: 1, offset: .68 }, { opacity: 1 }], { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate([{ opacity: 0, scale: .55 }, { opacity: 0, scale: .55, offset: .72, easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, scale: 1 }], { duration: dur, fill: 'forwards' }));
  }
  if (scrim && scrim.isConnected) { const o = getComputedStyle(scrim).opacity; anims.push(scrim.animate([{ opacity: o }, { opacity: 0 }], { duration: dur * .85, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' })); }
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
  a.onfinish = done; a.oncancel = done;
  /* whatever happens, the button comes back */
  setTimeout(done, dur + 500);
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
