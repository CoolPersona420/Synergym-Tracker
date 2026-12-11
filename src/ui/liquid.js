/* Liquid motion, the same idea as the rest button pouring out into its card, all over the app:
   - a button gives under your finger like a drop of water (a little wider, a little shorter) and wobbles back when
     you let go;
   - a panel (a sheet, the rest-length picker, the theme picker) pours out of what you tapped: the drop squashes,
     streams to where the panel sits, spreads out to fill it and settles with a wobble; then its contents rise in;
   - when it goes, it drains back the same way into the button it came from (or down, if that's gone);
   - a section opens and closes with a little give, as if it were full of water.
   Everything is drawn with clip-path and scale, so the page under it never moves. With Reduce motion or on a slow
   device none of this runs and the plain fades in style.css stay. */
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
  if (!liquid()) return;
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
const boxOf = el => { const r = el.getBoundingClientRect(); return { el, r: { left: r.left, top: r.top, width: r.width, height: r.height } }; };

/* ---------- buttons ---------- */
const PRESS = '.btn,.chip,.opt,.fab,.iconbtn,.xbtn,.row,.ss-set,.lb-d,.st-day,.stepper button,.rir-bar button,.cal-days button,.transport .tb,.tfin,.dl-tog,.th-cur,.thx-c,.lb-jump,.mp-m,.guide-toc a,.rc-min,.toast-act';
/* these have a press of their own (a hold, a slide, the dock's magnifier, the Home cards' focus) */
const OWN = '.rest-fab,.seg button,.auth-tabs button,.toggle,.nav-i,.nav-train,.eff button,#dash > *';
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

/* ---------- a shape between two boxes ----------
   A panel is clipped to a rounded shape that starts as the button and grows to the panel; while the shape is away
   from where the panel sits, the panel is moved so the shape stays under it (only the shape shows). Along is the way
   it mostly travels and grows, across the other way. */
function geo(R, s) {
  const sw = clamp(s.width, 14, R.width), sh = clamp(s.height, 14, R.height);
  const sc = [s.left + s.width / 2, s.top + s.height / 2], fc = [R.left + R.width / 2, R.top + R.height / 2];
  /* where in the panel the drop starts: as near the button as the panel reaches */
  const p0 = [clamp(sc[0] - R.left, sw / 2, R.width - sw / 2), clamp(sc[1] - R.top, sh / 2, R.height - sh / 2)];
  const vert = Math.abs(fc[1] - sc[1]) + R.height - sh >= Math.abs(fc[0] - sc[0]) + R.width - sw;
  return { R, sw, sh, sc, fc, p0, pf: [R.width / 2, R.height / 2], vert };
}
/* one keyframe: m is how far from the button to the panel (0 the button, 1 the panel), w and h the shape's size */
function frame(g, m, w, h, rad, extra) {
  const { R } = g, px = lerp(g.p0[0], g.pf[0], m), py = lerp(g.p0[1], g.pf[1], m);
  const tx = lerp(g.sc[0], g.fc[0], m) - (R.left + px), ty = lerp(g.sc[1], g.fc[1], m) - (R.top + py);
  const r = rad == null ? Math.min(w, h) / 2 : rad, f = n => Math.round(n * 10) / 10 + 'px';
  return { transform: `translate(${f(tx)},${f(ty)})`, clipPath: `inset(${f(py - h / 2)} ${f(R.width - px - w / 2)} ${f(R.height - py - h / 2)} ${f(px - w / 2)} round ${f(r)})`, ...extra };
}
/* sizes given along and across the way it travels */
const sz = (g, a, c) => g.vert ? [c, a] : [a, c];

/* pour a panel out of what was just tapped (or `from`: an element or a box). kids rise in once it has filled. */
export function pour(el, opts) { try { return pour1(el, opts || {}); } catch { stop(el); return null; } }
function pour1(el, { from, dur = 680, jelly = true, kids = [] }) {
  if (!liquid() || !el || !el.isConnected) return null;
  stop(el);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return null;
  const R = { left: b.left, top: b.top, width: b.width, height: b.height };
  const src = from === undefined ? tapped() : from && (from.r ? from : from.getBoundingClientRect ? boxOf(from) : { r: from });
  const s = src && inView(src.r) ? src.r : { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  el._lqFrom = src && src.el ? { el: src.el, r: s } : { r: s };
  const g = geo(R, s), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const A = g.vert ? R.height : R.width, C = g.vert ? R.width : R.height, sA = g.vert ? g.sh : g.sw, sC = g.vert ? g.sw : g.sh;
  const k = (m, a, c, o, e, r) => ({ ...frame(g, m, ...sz(g, a, c), r), offset: o, easing: e });
  const ks = [
    k(0, sA, sC, 0, E_SQ),
    k(0, sA * .84, sC * 1.14, .08, E_SQ),
    k(0, sA * 1.08, sC * .94, .16, E_GO),
    k(.62, lerp(sA, A, .62), Math.max(sC * .8, lerp(sC, C, .2) * .82), .4, E_FLOW),
    k(1, A, Math.max(sC, C * .9), .54, E_IN),
    k(1, A, C, .68, 'ease-out', rad),
    { transform: 'translate(0px,0px)', clipPath: `inset(-48px round ${rad + 48}px)`, offset: 1 }];
  const a = el.animate(ks, { duration: dur, fill: 'backwards' });
  const anims = [a]; let jel = null;
  /* it lands: the far side holds, the near side wobbles, a few pixels whatever the size */
  if (jelly) {
    const j = Math.min(12, A * .035) / A, jc = Math.min(8, C * .02) / C;
    const sc = (x, y) => (g.vert ? `${1 + y} ${1 + x}` : `${1 + x} ${1 + y}`);
    const hold = g.vert ? (g.sc[1] < g.fc[1] ? '50% 100%' : '50% 0%') : (g.sc[0] < g.fc[0] ? '100% 50%' : '0% 50%');
    el.style.transformOrigin = hold;
    anims.push(jel = el.animate([
      { scale: '1 1', offset: 0 }, { scale: '1 1', offset: .58, easing: E_JEL }, { scale: sc(j, -jc), offset: .7, easing: E_JEL },
      { scale: sc(-.45 * j, .5 * jc), offset: .81, easing: E_JEL }, { scale: sc(.15 * j, -.15 * jc), offset: .91, easing: E_JEL }, { scale: '1 1' }], { duration: dur + 80 }));
  }
  kids.slice(0, 10).forEach((c, i) => anims.push(c.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
    { duration: 340, delay: dur * .5 + i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })));
  el._lq = anims;
  (jel || a).onfinish = () => { if (el._lq === anims) el.style.transformOrigin = ''; };
  return a;
}
/* stop a pour or drain still running on el */
export function stop(el) { if (el && el._lq) { for (const a of el._lq) a.cancel(); el._lq = null; el.style.transformOrigin = ''; } }
const inView = r => r && r.width > 0 && r.left < innerWidth && r.left + r.width > 0 && r.top < innerHeight && r.top + r.height > 0;

/* drain a panel back into the button it came from. With ghost (the default) the panel goes at once and an empty copy
   of its glass drains in its place, so nothing in it can be pressed or found while it does; scrim fades out with it. */
export function drain(el, opts = {}) { let ok = false; const o = { ...opts, done: () => { ok = true; opts.done && opts.done(); } }; try { return drain1(el, o); } catch { for (const g of document.querySelectorAll('.lq-ghost')) g.remove(); if (!ok) o.done(); return null; } }
function drain1(el, { to, ghost = true, dur = 600, scrim, done }) {
  const fin = () => { done && done(); };
  if (!liquid() || !el || !el.isConnected) return fin();
  stop(el);
  const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return fin();
  const R = { left: b.left, top: b.top, width: b.width, height: b.height };
  const back = to !== undefined ? (to && (to.r ? to : boxOf(to))) : el._lqFrom;
  let s = null;
  if (back) { if (back.el && back.el.isConnected) { const r = back.el.getBoundingClientRect(); if (inView(r)) s = r; } if (!s && back.r && inView(back.r)) s = back.r; }
  const away = !s; if (away) s = { left: R.left + R.width / 2 - 26, top: R.top + R.height - 52, width: 52, height: 52 };
  const cs = getComputedStyle(el), rad = parseFloat(cs.borderTopLeftRadius) || 0;
  let g0 = el, sg = null;
  if (ghost) {
    g0 = document.createElement('div'); g0.className = 'lq-ghost'; g0.setAttribute('aria-hidden', 'true');
    Object.assign(g0.style, { left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', borderRadius: cs.borderRadius,
      backgroundColor: cs.backgroundColor, backgroundImage: cs.backgroundImage, boxShadow: cs.boxShadow, backdropFilter: cs.backdropFilter, webkitBackdropFilter: cs.backdropFilter });
    if (scrim && scrim.isConnected) {
      const ss = getComputedStyle(scrim), sr = scrim.getBoundingClientRect();
      sg = document.createElement('div'); sg.className = 'lq-ghost'; sg.setAttribute('aria-hidden', 'true');
      Object.assign(sg.style, { left: sr.left + 'px', top: sr.top + 'px', width: sr.width + 'px', height: sr.height + 'px', background: ss.backgroundColor, opacity: ss.opacity });
      document.body.append(sg);
      sg.animate([{ opacity: ss.opacity }, { opacity: 0 }], { duration: dur * .85, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
    }
    document.body.append(g0);
  }
  const g = geo(R, s), A = g.vert ? R.height : R.width, C = g.vert ? R.width : R.height, sA = g.vert ? g.sh : g.sw, sC = g.vert ? g.sw : g.sh;
  const k = (m, a, c, o, e, r, x) => ({ ...frame(g, 1 - m, ...sz(g, a, c), r, x), offset: o, ...(e ? { easing: e } : {}) });
  const ks = away
    /* nothing to go back to: it gathers into a drop and sinks away */
    ? [k(0, A, C, 0, E_SQ, rad, { opacity: 1 }), k(.2, A * .97, C * .985, .14, E_GO, rad), k(.55, lerp(A, sA, .7), lerp(C, sC, .8), .5, E_FLOW),
      k(1, sA * 1.1, sC * .9, .78, E_SQ, null, { opacity: 1 }), k(1, sA * .6, sC * .6, 1, null, null, { opacity: 0 })]
    : [
      { ...frame(g, 1, ...sz(g, A, C), rad), clipPath: `inset(-48px round ${rad + 48}px)`, offset: 0, easing: E_SQ, opacity: 1 },
      k(0, A * .97, C * .985, .12, E_GO, rad),
      k(.25, lerp(A, sA, .12), sC * .86, .36, E_FLOW),
      k(.7, lerp(A, sA, .74), sC * .78, .58, E_IN),
      k(1, sA * .84, sC * 1.16, .72, E_SQ, null, { opacity: 1 }),
      k(1, sA * 1.07, sC * .93, .83, E_SQ),
      k(1, sA * .98, sC * 1.03, .92, E_SQ),
      k(1, sA, sC, 1, null, null, { opacity: 0 })];
  const a = g0.animate(ks, { duration: dur, fill: 'forwards' });
  g0._lq = [a];
  const end = () => { if (ghost) { g0.remove(); sg && sg.remove(); } fin(); };
  a.onfinish = end; a.oncancel = end;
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
   and wobbles (the pill is the control's ::before, placed by --x and --w) */
export function pillFlow(seg, [x0, w0], [x, w]) {
  if (!liquid() || !seg.animate) return false;
  const right = x > x0, lead = right ? Math.max(x + w, x0 + w0) : Math.min(x, x0);
  /* the leading edge gets there first, the trailing edge has gone a quarter of the way */
  const tx = right ? lerp(x0, x, .22) : x, tw = right ? lead - tx : lerp(x0 + w0, x + w, .22) - x;
  try {
    const a = seg.animate([{ transform: `translateX(${x0}px)`, width: w0 + 'px', easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: `translateX(${tx}px)`, width: tw + 'px', offset: .4, easing: 'cubic-bezier(.3,1.45,.5,1)' },
      { transform: `translateX(${x}px)`, width: w + 'px' }], { duration: 560, pseudoElement: '::before' });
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
    const k = t.animate([{ transform: `translateX(${a})`, width: '1.55rem', easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: `translateX(${on ? '.12rem' : '0rem'})`, width: '2.5rem', offset: .38, easing: 'cubic-bezier(.3,1.4,.5,1)' },
      { transform: `translateX(${b})`, width: '1.55rem' }], { duration: 520, pseudoElement: '::after' });
    t.classList.add('lq-k'); k.onfinish = k.oncancel = () => t.classList.remove('lq-k');
    return true;
  } catch { return false; }
}
