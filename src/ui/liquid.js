/* Morph fade, the one motion for the whole app: whatever opens grows out of what you tapped and fades into itself as
   it does, and closes back into it the same way, a little quicker. Kept calm: one spring, a hint of give, never a
   wobble.
   - a button gives under your finger (a little wider, a little shorter) and eases back when you let go;
   - a panel (a sheet, a picker, a menu) is the button scaled up, its proportions kept: its outline (a rounded clip)
     starts as the button and opens to the panel on the spring, while the button's face dissolves in its first third
     and the panel's contents fade up through the middle, each row rising into place a moment after the one above. It
     keeps the button's colour while it's open;
   - when it goes, it closes back into the button it came from (or sinks away, if that's gone);
   - a section opens and closes smoothly to its new height.
   Only transform, opacity and clip-path move, so the page under it never lays out again. With Reduce motion or on a
   slow device none of this runs and the plain fades in style.css stay. */
import { webkit } from '../lib/env.js';
import { eco } from '../lib/pace.js';
let calmFn = () => true;
let last = null;
const T = () => performance.now();
const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
const lerp = (a, b, t) => a + (b - a) * t;
export const liquid = () => !calmFn();

/* easing out to rest, never past it */
const E_OUT = 'cubic-bezier(.2,.8,.2,1)';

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
const PRESS = '.btn,.chip,.opt,.fab,.nav-train .ring,.iconbtn,.xbtn,.row,.ss-set,.lb-d,.st-day,.stepper button,.rir-bar button,.cal-days button,.transport .tb,.rest-fab,.tfin,.daybar.tabs button,.th-cur,.thx-c,.lb-jump,.mp-m,.guide-toc a,.rc-min,.toast-act';
/* these have a press of their own (a slide, the dock's magnifier, the Home cards' focus); the floating buttons,
   the dock's + among them, all give the same way, and the rest timer like the other buttons beside it */
const OWN = '.seg button,.auth-tabs button,.toggle,.nav-i,.nav-train,.eff button,#dash > *';
const held = new WeakMap();
function down(e) {
  if (e.button > 0 || !(e.target instanceof Element)) return;
  const t = e.target.closest(TOUCH); mark(t || e.target);
  const b = e.target.closest(PRESS);
  if (!b || b.disabled || b.matches(OWN) || b.getAttribute('aria-disabled') === 'true') return;
  if (!held.has(b) && getComputedStyle(b).scale !== 'none') return;
  const w = b.offsetWidth, h = b.offsetHeight; if (!w || !h) return;
  /* a few pixels each way whatever the size: a chip gives visibly, a wide button only just */
  const ex = Math.min(.05 * w, 4) / w, ey = Math.min(.08 * h, 3) / h;
  const old = held.get(b); if (old) old.a.cancel();
  const a = b.animate([{ scale: `${1 + ex} ${1 - ey}` }], { duration: 90, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
  const st = { a, ex, ey }; held.set(b, st);
  const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); letGo(b, st); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
}
/* let go: it eases back to round, once */
function letGo(b, st) {
  if (held.get(b) !== st) return; held.delete(b);
  const s = getComputedStyle(b).scale, [cx, cy = cx] = s === 'none' ? [1, 1] : s.split(' ').map(Number);
  st.a.cancel();
  if (Math.abs(cx - 1) < .002 && Math.abs(1 - cy) < .002) return;
  b.animate([{ scale: `${cx} ${cy}` }, { scale: '1 1' }], { duration: 260, easing: E_OUT });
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
    const cs = getComputedStyle(c), clear = alphaOf(cs.backgroundColor) < .6; if (clear && !(cs.backgroundImage.includes('gradient') && cs.boxShadow !== 'none')) continue;
    const r = c.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue;
    return { el: c, r: rectOf(r), color: clear ? 'var(--lg-ctl)' : cs.backgroundColor, ink: cs.color, rad: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(r.width, r.height) / 2) };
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
   the same tokens mixed from those two (style.css, .lq-dye). A see-through button (glass) or one the colour of the
   paper (a card) opens a panel of plain paper. */
export const rgbaOf = c => {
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
  /* a see-through (glass) button opens paper */
  const c = s && rgbaOf(s.color); if (!c || c[3] < .9) return;
  const pg = under(), bg = c[3] < .995 ? [0, 1, 2].map(i => c[i] * c[3] + pg[i] * (1 - c[3])) : c;
  /* a button in the paper's own colour (a card, a field: under 1.5 to 1 against it in every theme, where every + is
     over 2) opens paper: a panel a shade off the page reads as a mistake */
  if (contrast(bg, pg) < 1.6) return;
  /* its text colour, or black or white, whichever reads on it */
  let ink = rgbaOf(s.ink);
  if (!ink || ink[3] < .6 || contrast(ink, bg) < 3) ink = contrast([255, 255, 255], bg) >= contrast([0, 0, 0], bg) ? [255, 255, 255] : [14, 14, 14];
  el.style.setProperty('--dye', css(bg)); el.style.setProperty('--dye-ink', css(ink));
  el.classList.add('lq-dye', 'lq-dyeing'); el.classList.toggle('lq-dark', lum(bg) < .3); void el.offsetWidth; el.classList.remove('lq-dyeing');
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
  /* the big button in a live session's panel is one place whatever it says: Add exercise there becomes Log */
  if (el.classList.contains('lv-go')) return '.lv-pan .lv-go';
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
  if (el && el._lqFrom) show(el._lqFrom);
  else { for (const e of document.querySelectorAll('.lq-hide')) e.classList.remove('lq-hide'); poured.clear(); }
}
const inView = r => r && r.width > 0 && r.left < innerWidth && r.left + r.width > 0 && r.top < innerHeight && r.top + r.height > 0;

/* ---------- a panel out of its button ----------
   The button scaled up into the panel on one spring (mfSpring), its proportions kept, while the button's face fades
   out and the panel's fades in (shape, skin, fadeIn below); closing is the same thing backwards, landing in the button
   and staying there. Every frame of the spring is worked out here and handed over as keyframes (a frame every 16 ms),
   so it moves the same in every browser, whether or not it knows spring curves. */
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
/* a weight on a spring let go from rest toward 1, held back just enough that it arrives without going past (critically
   damped), within .15% of there by dur ms: quick at first, then easing in. How far it is at each of n + 1 even steps,
   and when (0 to 1 of the way through) it's all but there (99%). */
const U = 8.78;   /* (1 + U)·e^-U = .0015 */
export function spring(dur) {
  const n = Math.max(12, Math.round(dur / 16)), xs = []; let near = 1;
  for (let i = 0; i <= n; i++) {
    const u = U * i / n, x = i === n ? 1 : 1 - (1 + u) * Math.exp(-u);
    if (near === 1 && x >= .99) near = i / n;
    xs.push(x);
  }
  return { xs, n, near };
}
/* The morph-fade spring: resp seconds for one swing, bounce how far short of critical damping (0 none, .06 a hint of
   give that settles at once). Sampled every 16 ms until it is within .15% of rest, so it moves the same in every
   browser, with or without CSS spring curves. ms: how long that takes. */
export const RESP = .32, BOUNCE = .1;
export function mfSpring(resp = RESP, bounce = BOUNCE) {
  const w = 2 * Math.PI / resp, z = 1 - bounce, wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const x = t => z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)) : 1 - Math.exp(-w * t) * (1 + w * t);
  let T = .05; for (let t = 0; t < 2; t += .004) if (Math.abs(1 - x(t)) > .0015) T = t;
  const ms = Math.round(T * 1000), n = Math.max(12, Math.round(ms / 16)), xs = []; let near = 1;
  for (let i = 0; i <= n; i++) { const v = i === n ? 1 : x(T * i / n); if (near === 1 && v >= .99) near = i / n; xs.push(v); }
  return { xs, n, near, ms };
}
/* the panel (box R, corners rad) e of the way from the button (box S, corners srad; e 0) to itself (e 1): scaled
   from its top left, its proportions kept, so that at the start a strip at its top middle, the button's shape at
   1/k0 of its size, lies exactly on the button; the outline (cut in the panel's own space) opens from that strip to
   the whole panel as it grows. pad lets the outline out past its edges (for its shadow). at: the point in the panel
   on the button's middle at the start. A spring with give takes e a hair past 1 and back: the panel swells by that
   much and settles. */
function shape(R, S, srad, rad) {
  const W = R.width, H = R.height, k0 = clamp(Math.max(S.width / W, S.height / H), .04, 1);
  const lw = S.width / k0, lh = S.height / k0, ox = (W - lw) / 2, x0 = S.left - R.left - k0 * ox, y0 = S.top - R.top;
  const frame = (e, pad = 0) => {
    const k = lerp(k0, 1, e), r = Math.max(0, lerp(srad / k0, rad, e));
    const t = -pad, ri = lerp(W - ox - lw, 0, e) - pad, b = lerp(H - lh, 0, e) - pad, l = lerp(ox, 0, e) - pad;
    return { ...mv(lerp(x0, 0, e), lerp(y0, 0, e), k), clipPath: `inset(${px(t)} ${px(ri)} ${px(b)} ${px(l)} round ${px(r + pad)})` };
  };
  return { frame, k0, at: [ox + lw / 2, lh / 2] };
}
/* what's in a panel fades up through the middle of its opening (18% to 66% of the way), each of the first few rows
   rising into place on the spring a moment after the one above; on a small panel (a menu) it only fades */
function fadeIn(kids, sp, small) {
  const op = t => clamp((t - .18) / .48, 0, 1);
  if (eco()) return [];   /* the panel fades as a whole */
  return kids.filter(Boolean).slice(0, 8).map((c, i) => {
    const d = small ? 0 : 10 + i * 2;
    return c.animate(sp.xs.map((e, j) => { const t = j / sp.n; return { opacity: num(op(t)), transform: d ? `translateY(${px((1 - e) * d)})` : 'none', offset: t }; }),
      { duration: sp.ms, delay: small ? 0 : i * 14, fill: 'backwards' });
  });
}
/* the button's face over the panel, where the shape starts: it fades as the panel opens and comes back as it closes.
   A panel in its own colours (not the button's) gets the button's colour over it too, fading the same way. Placed
   and sized against what's in the panel being k0 of its size there, so it lies exactly on the button's own. */
function skin(el, s, at, k0) {
  if (!s || !s.color) return null;
  const t = document.createElement('div'); t.className = 'lq-tint'; t.setAttribute('aria-hidden', 'true');
  Object.assign(t.style, { background: el.classList.contains('lq-dye') ? 'transparent' : s.color, top: el.scrollTop + 'px', height: el.clientHeight + 'px' });
  let i = null;
  if (s.icon) {
    i = document.createElement('div'); i.className = 'lq-ico'; i.innerHTML = s.icon.html;
    Object.assign(i.style, { width: s.icon.w + 'px', height: s.icon.h + 'px', left: at[0] + s.icon.dx / k0 - s.icon.w / 2 + 'px', top: at[1] + s.icon.dy / k0 - s.icon.h / 2 + 'px', color: s.icon.color });
    t.append(i);
  }
  el.append(t); return { t, i };
}

/* without the motion (Reduce motion, a slow device): the panel only takes the colour of what was tapped (or `from`) */
export function tint(el, from) { try { if (el) dye(el, sourceOf(from)); } catch { /* its own colours, then */ } }
/* open a panel out of what was just tapped (or `from`: an element). kids (what's in it) fade up as it opens. small:
   a menu-sized panel, quicker and with a touch more give (else worked out from its size). */
/* (if anything goes wrong, nothing is left hidden: the button comes back) */
/* Saving power (lib/pace.js), the app is redrawn only 30 times a second: a panel isn't cut to shape on the way then. It
   grows out of the middle of its button (box s) by scale alone, e of the way there, fading by itself: the graphics chip
   does that at full speed, whatever the app is busy with */
const plain = (R, s) => {
  const x = s.left + s.width / 2 - R.left, y = s.top + s.height / 2 - R.top;
  return e => { const k = lerp(.5, 1, e); return { transform: `translate(${px(x * (1 - k))},${px(y * (1 - k))}) scale(${num(k)})` }; };
};
export function pour(el, opts) { try { return pour1(el, opts || {}); } catch { stop(el); unhide(el); return null; } }
function pour1(el, { from, kids = [], small }) {
  if (!liquid() || !el || !el.isConnected) return null;
  stop(el);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return null;
  const R = rectOf(b), src = sourceOf(from);
  const s = src ? src.r : { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  el._lqFrom = src || { r: s }; dye(el, src);
  if (small == null) small = R.width * R.height < innerWidth * innerHeight * .22;
  const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, srad = src ? src.rad : 26;
  const sp = small ? mfSpring(RESP * .8, Math.min(.3, BOUNCE + .06)) : mfSpring(), { xs, n, near, ms: dur } = sp;
  /* once it's all but the whole panel, its outline lets out past the edges so its shadow comes in */
  const { frame, at, k0 } = shape(R, s, srad, rad);
  const thin = eco() && plain(R, s);
  const ks = xs.map((e, i) => { const t = i / n; return thin ? { ...thin(e), opacity: num(clamp(t / .28, 0, 1)), offset: t } : { ...frame(e, t > near ? 48 * (t - near) / (1 - near || 1) : 0), offset: t }; });
  if (thin) el.style.transformOrigin = '0 0'; else moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'backwards' }), anims = [a];
  /* its glass frosts once it's the whole panel (Safari) */
  const fr = !thin && frost(el, true, near, Math.min(1, near + .12), dur); if (fr) anims.push(fr);
  /* the button's face (its colour over a panel not in it, and its icon) dissolves in the first third */
  const sk = thin ? null : skin(el, src, at, k0);
  if (sk) {
    hide(src);
    anims.push(sk.t.animate([{ opacity: 1 }, { opacity: 0, offset: .34 }, { opacity: 0 }], { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate([{ opacity: 1, scale: num(1 / k0) }, { opacity: 0, scale: num(1 / k0), offset: .34 }, { opacity: 0, scale: num(1 / k0) }], { duration: dur, fill: 'forwards' }));
  }
  /* and the panel's own face fades up through the middle */
  anims.push(...fadeIn(kids, sp, small));
  el._lq = anims;
  a.addEventListener('finish', () => { if (el._lq !== anims) return; moving(el, false); sk && sk.t.remove(); });
  return a;
}
/* ---------- one panel into the next ----------
   A menu that turns into the question it asks, or a popup whose content changed: the same panel goes from the box it
   had (was) to the one it has now, on the spring. It really changes size, so its glass, rim, corners and shadow stay
   true all the way; what's in it is laid out once, for the size it ends at, and keeps still on the screen while the
   panel opens over it or closes in on it (body: what holds it; fade: how much of it shows at the start). src: what the last panel came from, from:
   what this one belongs to, if that's another button. */
export function morph(el, opts) { try { return morph1(el, opts); } catch { stop(el); return null; } }
function morph1(el, { was, src, from, body, fade = 1 }) {
  if (!liquid() || !el || !el.isConnected) return null;
  stop(el);
  if (src || from) { const s = src && (!from || src.el === from || !from.isConnected) ? src : sourceOf(from) || src; if (src && s !== src) show(src); el._lqFrom = s; dye(el, s); hide(s); }
  const R = rectOf(el.getBoundingClientRect()); if (R.width < 4 || R.height < 4) return null;
  const sh = el.parentElement, at = sh.classList.contains('at');
  /* the edge it stands on: its size changes from there */
  const ax = at ? 0 : .5, ay = at ? (sh.classList.contains('hang') ? 0 : 1) : getComputedStyle(sh).alignItems === 'center' ? .5 : 1;
  if (was.top == null) was = { left: R.left, width: R.width, height: was.height, top: R.top + ay * (R.height - was.height) };
  const sp = mfSpring(RESP, BOUNCE * .5), { xs, n, ms: duration } = sp, anims = [], op = t => num(fade + (1 - fade) * clamp((t - .18) / .48, 0, 1));
  if (fade < 1 && body) anims.push(body.animate(xs.map((e, i) => ({ opacity: op(i / n), offset: i / n })), { duration }));
  if (Math.abs(was.height - R.height) + Math.abs(was.width - R.width) + Math.abs(was.top - R.top) + Math.abs(was.left - R.left) > 2) {
    /* saving power it takes its new size at once and settles into it */
    if (eco()) { const g = glide(el, 0, clamp((R.height - was.height) * (ay ? 1 : -1), -28, 28), { o: .6 }); if (g) anims.push(g); el._lq = anims; return anims; }
    const ks = [], bs = [];
    xs.forEach((e, i) => {
      const w = lerp(was.width, R.width, e), h = lerp(was.height, R.height, e), l = lerp(was.left, R.left, e), t = lerp(was.top, R.top, e), offset = i / n;
      ks.push({ width: px(w), height: px(h), maxHeight: px(h), transform: `translate(${px(l - R.left - ax * (R.width - w))},${px(t - R.top - ay * (R.height - h))})`, offset });
      bs.push({ transform: `translate(${px(R.left - l)},${px(R.top - t)})`, offset });
    });
    if (body) { body.style.width = body.offsetWidth + 'px'; anims.push(body.animate(bs, { duration })); }
    el.style.overflow = 'hidden'; const off = el._lqOff = () => { el.style.overflow = ''; if (body) body.style.width = ''; };
    const a = el.animate(ks, { duration }); anims.push(a);
    a.addEventListener('finish', () => { if (el._lqOff === off) { off(); el._lqOff = null; } });
  }
  el._lq = anims; return anims;
}
/* still on its way: 'size' while it changes size, 'pour' while it opens or closes */
export const running = el => (el && el._lq && el._lq.some(a => a.playState === 'running') ? (el._lqOff ? 'size' : 'pour') : '');
/* on the page: something glides from (dx, dy) away to where it is now, or, new, rises into place and fades up. o: how
   strong it starts. Handed over as keyframes on the same spring */
export function glide(el, dx, dy, { o = 1, delay = 0, resp = RESP * 1.1 } = {}) {
  if (!liquid() || !el) return null;
  const { xs, n, ms } = mfSpring(resp, BOUNCE * .5);
  return el.animate(xs.map((e, i) => ({ transform: `translate(${px((1 - e) * dx)},${px((1 - e) * dy)})`, opacity: num(o + (1 - o) * clamp(i / n / .55, 0, 1)), offset: i / n })), { duration: ms, delay, fill: 'backwards' });
}
/* stop a pour or drain still running on el */
export function stop(el) {
  if (!el) return;
  if (el._lq) { for (const a of el._lq) a.cancel(); el._lq = null; el.style.transformOrigin = ''; }
  if (el._lqOff) { el._lqOff(); el._lqOff = null; }
  el.classList.remove('lq-mv'); for (const v of ['--lq-fx', '--lq-fy']) el.style.removeProperty(v);
  for (const t of el.querySelectorAll(':scope > .lq-tint')) t.remove();
}

/* drain a panel back into what it was poured from (src, or el's own), then call done. el is animated itself: pass a
   copy of a panel that has to go at once (main.js copies a closing sheet without anything that can be pressed or
   found in it). Its contents fade first; scrim fades out alongside. */
export function drain(el, opts = {}) {
  let ok = false; const o = { ...opts, done: () => { if (ok) return; ok = true; const s = opts.src || el && el._lqFrom; show(s); opts.done && opts.done(); } };
  try { return drain1(el, o); } catch { o.done(); return null; }
}
function drain1(el, { src, scrim, done, clear }) {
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
  /* the same move backwards, a little quicker and with no give: it lands in the button and stays */
  const small = R.width * R.height < innerWidth * innerHeight * .22;
  const { xs, n, ms: dur } = mfSpring((small ? RESP * .8 : RESP) * .85, 0);
  const { frame, at, k0 } = shape(R, s, srad, rad), thin = eco() && plain(R, s), sk = away || thin ? null : skin(el, src, at, k0);
  /* its shadow goes first; with nothing to go back to it sinks as it fades, and a panel with no colour of the
     button's to turn into fades as it lands */
  const ks = xs.map((d, i) => {
    const t = i / n, kf = { ...(thin ? thin(1 - d) : frame(1 - d, 48 * Math.max(0, 1 - t / .1))), offset: t };
    if (away) kf.opacity = num(clamp((1 - t) / .55, 0, 1)); else if (!sk) kf.opacity = num(clamp((.7 - t) / .35, 0, 1));
    return kf;
  });
  if (thin) el.style.transformOrigin = '0 0'; else moving(el, true);
  const a = el.animate(ks, { duration: dur, fill: 'forwards' }), anims = [a];
  /* its glass lets go while it's still the whole panel (Safari) */
  const fr = !thin && frost(el, false, 0, .06, dur); if (fr) anims.push(fr);
  /* what's in it fades as it starts to go, and is then taken out (clear), so nothing in the copy can be found */
  const inner = [...el.children].filter(c => !c.classList.contains('lq-tint'));
  const out = Math.round(dur * .3);
  inner.forEach(c => anims.push(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: out, easing: 'linear', fill: 'forwards' })));
  if (clear) setTimeout(() => { if (!el.isConnected) return; el.style.height = R.height + 'px'; el.style.overflow = 'hidden'; inner.forEach(c => c.remove()); if (sk) sk.t.style.top = '0px'; }, out + 10);
  /* and the button's face comes back over it as it lands (20% to 70% of the way) */
  if (sk) {
    const back = [{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .7 }, { opacity: 1 }];
    anims.push(sk.t.animate(back, { duration: dur, fill: 'forwards' }));
    if (sk.i) anims.push(sk.i.animate(back.map(f => ({ ...f, scale: num(1 / k0) })), { duration: dur, fill: 'forwards' }));
  }
  /* (a copied scrim would start its own fade-in again from nothing: held where it is, then faded out) */
  if (scrim && scrim.isConnected) { scrim.style.animation = 'none'; const o = getComputedStyle(scrim).opacity; anims.push(scrim.animate([{ opacity: o }, { opacity: 0 }], { duration: dur * .8, easing: 'linear', fill: 'forwards' })); }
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
      if (MV && !thin) { el.style.setProperty('--lq-fx', far ? px(r.left - x0) : '0px'); el.style.setProperty('--lq-fy', far ? px(r.top - y0) : '0px'); }
      else el.style.translate = far ? `${px(r.left - x0)} ${px(r.top - y0)}` : '';
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }
  const end = () => done();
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
/* saving power a section takes its size at once and what's under it slides there by itself: a height that grows lays the
   whole page out again for every frame */
function beneath(d, by) {
  const out = [];
  for (let e = d; e && e.id !== 'view' && !e.matches('.sp'); e = e.parentElement) for (let s = e.nextElementSibling; s; s = s.nextElementSibling) {
    const r = s.getBoundingClientRect(); if (r.height && r.top < innerHeight + by && getComputedStyle(s).position !== 'fixed') out.push(s);
  }
  return out;
}
const slide = (d, by, away) => {
  const ks = [{ transform: `translateY(${px(-by)})` }, { transform: 'none' }], o = { duration: away ? 240 : 300, easing: 'cubic-bezier(.3,.7,.2,1)', fill: away ? 'forwards' : 'none' };
  return [d, ...beneath(d, by)].map((s, i) => s.animate(i ? away ? [ks[1], ks[0]] : ks : [{ opacity: 1 }, { opacity: 1 }], o));
};
function open(d) {
  const h0 = d.getBoundingClientRect().height; stop(d); d._shut = false; d.classList.remove('lq-shut');
  d.open = true; const h1 = d.getBoundingClientRect().height; if (Math.abs(h1 - h0) < 2) return;
  const thin = eco() && slide(d, h1 - h0); if (!thin) d.style.overflow = 'clip';
  const a = thin ? thin[0] : d.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)' });
  const anims = [...(thin || [a]), ...inner(d).map((c, i) => c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 240, delay: 40 + i * 28, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }))];
  d._lq = anims; a.onfinish = () => { if (d._lq === anims) { d._lq = null; d.style.overflow = ''; } };
}
function shut(d) {
  const h1 = d.getBoundingClientRect().height; stop(d);
  d.open = false; const h0 = d.getBoundingClientRect().height; d.open = true;
  if (h1 - h0 < 2) { d.open = false; return; }
  d._shut = true; d.classList.add('lq-shut'); d.style.overflow = 'clip';
  const anims = inner(d).map(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }));
  const thin = eco() && slide(d, h1 - h0, true), a = thin ? thin[0] : d.animate([{ height: h1 + 'px' }, { height: h0 + 'px' }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' });
  anims.unshift(...(thin || [a])); d._lq = anims;
  a.onfinish = () => { if (d._lq !== anims) return; for (const x of anims) x.cancel(); d._lq = null; d._shut = false; d.classList.remove('lq-shut'); d.style.overflow = ''; d.open = false; };
}

/* ---------- switches ---------- */
/* a segmented control's pill moving from [x0, w0] to [x, w]: its leading edge is a little ahead, then the rest
   catches up and it settles (the pill is the control's ::before, placed by --x and --w). It moves by left, not transform, as the
   switch's knob does: Safari would move it on a thread of its own and stretch it on the page's, so whenever the page
   was busy (it just changed) its two edges came apart */
export function pillFlow(seg, [x0, w0], [x, w]) {
  if (!liquid() || !seg.animate) return false;
  const right = x > x0, lead = right ? Math.max(x + w, x0 + w0) : Math.min(x, x0);
  /* the leading edge gets there first, the trailing edge has gone more than half the way */
  const tx = right ? lerp(x0, x, .55) : x, tw = right ? lead - tx : lerp(x0 + w0, x + w, .55) - x;
  try {
    const a = seg.animate([{ left: x0 + 'px', width: w0 + 'px', easing: 'cubic-bezier(.4,0,.7,.6)' },
      { left: tx + 'px', width: tw + 'px', offset: .45, easing: 'cubic-bezier(.2,.5,.2,1)' },
      { left: x + 'px', width: w + 'px' }], { duration: 300, pseudoElement: '::before' });
    /* the pill's own slide (a CSS transition) stays off while this runs: a transition would win over it */
    seg.classList.add('nt'); a.onfinish = a.oncancel = () => seg.classList.remove('nt');
    return true;
  } catch { return false; }
}
