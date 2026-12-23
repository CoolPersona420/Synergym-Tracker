/* The dock's menu: hold a tab and the glass under it grows a neck and opens into a panel of what you most likely want
   from it, the likeliest line nearest your thumb. One shape from capsule to panel, moved by springs. The finger can
   stay down: slide up onto a line and let go to pick it, or along the dock to another tab and the glass follows.
   dockdrag.js says where the finger is; here is the glass, its lines and the picking. */
const PAD = 8, NECK = 13, HW = 27, Q = 21, ROW = 50, WIDE = 60, GAP = 12, RAD = 26, ROOM = 300;
const f = n => n.toFixed(2);

/* the outline of the glass. c: the tab's centre, l and r: how far the panel reaches past the capsule each side,
   h: the panel's height, k: the capsule's size (0 none, 1 full), cy: the capsule's middle */
export function outline({ c, l, r, h, k }, cy) {
  if (k < .05) return 'M0 0Z';
  const hw = HW * k, q = Q * k, cl = c - hw, cr = c + hw, ct = cy - q, cb = cy + q;
  const A = (a, x, y, s = 1) => `A${f(a)} ${f(a)} 0 0 ${s} ${f(x)} ${f(y)}`;
  const foot = `V${f(cy)}${A(q, cr - q, cb)}H${f(cl + q)}${A(q, cl, cy)}`;
  if (h < 2) return `M${f(cl + q)} ${f(ct)}H${f(cr - q)}${A(q, cr, cy)}${foot}${A(q, cl + q, ct)}Z`;
  const n = NECK * Math.min(1, h / 70), pb = ct - n, pt = pb - h, L = Math.max(0, l), R = Math.max(0, r), xl = cl - L, xr = cr + R;
  const rr = Math.min(RAD, (xr - xl) / 2, h / 2), bl = Math.min(rr, L * .62), br = Math.min(rr, R * .62), fl = Math.min(n + 4, L - bl), fr = Math.min(n + 4, R - br);
  return `M${f(xl + rr)} ${f(pt)}H${f(xr - rr)}${A(rr, xr, pt + rr)}V${f(pb - br)}${A(br, xr - br, pb)}H${f(cr + fr)}${A(fr, cr, pb + fr, 0)}${foot}V${f(pb + fl)}${A(fl, cl - fl, pb, 0)}H${f(xl + bl)}${A(bl, xl, pb - bl)}V${f(pt + rr)}${A(rr, xl + rr, pt)}Z`;
}

/* where the panel stands: over its tab, inside the screen; at a side its edge runs straight down into the capsule */
export function place(c, width, W) {
  const w = Math.min(width, W - 2 * GAP); let x = Math.max(GAP, Math.min(W - GAP - w, c - w / 2));
  if (c - HW - x < 24) x = c - HW; else if (x + w - c - HW < 24) x = c + HW - w;
  return { x: Math.max(4, Math.min(W - 4 - w, x)), w };
}

/* one step of the springs: s toward t, dt seconds. false once everything has come to rest */
export function spring(s, v, t, dt, [stiff, damp]) {
  for (let i = 0; i < 4; i++) for (const p in s) {
    const a = p === 'h' ? stiff * 1.35 : p === 'k' ? 420 : stiff, b = p === 'h' ? damp * 1.16 : p === 'k' ? 26 : damp;
    v[p] += (-(s[p] - t[p]) * a - v[p] * b) * dt / 4; s[p] += v[p] * dt / 4;
  }
  for (const p in s) if (Math.abs(s[p] - t[p]) > (p === 'k' ? .004 : .15) || Math.abs(v[p]) > (p === 'k' ? .05 : 4)) return true;
  for (const p in s) { s[p] = t[p]; v[p] = 0; }
  return false;
}

/* items(tab): its lines from the top, each { html, fn, main } or { themes: [{ id, name, c }], fn }.
   theme: { now(), like(id), wear(id), keep(id) }, for trying one on under the finger (like: which of the ones offered
   an automatic theme looks like) */
export function holdMenu(nav, { items, theme, buzz = () => {}, calm = () => false }) {
  const zero = () => ({ c: 0, l: 0, r: 0, h: 0, k: 0 }), S = zero(), V = zero(), T = zero();
  let el = null, glass, rim, drop, list, K = [300, 27], raf = 0, last = 0, cy = 0, top0 = 0;
  let open = null, R = [], B = null, hit = -1, from = null, base = null, worn = null, g = null, mute = 0, near = null, dwell = 0;

  function build() {
    el = document.createElement('div'); el.id = 'hold'; el.hidden = true;
    el.innerHTML = `<div class="hm-dim"></div><div class="hm-drop"></div><div class="hm-glass"></div><svg class="hm-rim" aria-hidden="true"><defs><linearGradient id="hm-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${ROOM}"><stop offset="0" stop-color="var(--lg-hi)"/><stop offset=".22" stop-color="var(--lg-edge)"/><stop offset="1" stop-color="var(--lg-edge)"/></linearGradient></defs><path stroke="url(#hm-g)"/></svg><div class="hm-list" role="menu"></div>`;
    nav.before(el); [, drop, glass, rim, list] = el.children; rim = rim.querySelector('path');
    /* a finger that comes down on the menu: it can slide from line to line too, and picks where it lets go */
    list.addEventListener('pointerdown', e => { if (e.button || !open) return; g = e.pointerId; try { list.setPointerCapture(g); } catch { /* the pointer is gone */ } track(e.clientX, e.clientY); });
    list.addEventListener('pointermove', e => { if (e.pointerId === g) track(e.clientX, e.clientY); });
    list.addEventListener('pointerup', e => { if (e.pointerId !== g) return; g = null; mute = performance.now() + 450; lift(e.clientX, e.clientY); });
    list.addEventListener('pointercancel', () => { if (g != null) { g = null; hide(); } });
    /* the keyboard and screen readers press a line without a finger */
    list.addEventListener('click', e => { const b = e.target.closest('button'); if (b && open) { if (b.dataset.t) wear(b.dataset.t); pick(+b.closest('[data-i]').dataset.i, b.dataset.t); } });
    list.addEventListener('keydown', e => {
      const bs = [...list.querySelectorAll('button')], i = bs.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: bs.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); bs[(to + bs.length) % bs.length].focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); hide(true); }
    });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', () => hide(), { passive: true });
  }
  /* a press anywhere but on the menu or a tab closes it, and does nothing else */
  addEventListener('pointerdown', e => {
    if (e.isTrusted) mute = 0;
    if (!open || !(e.target instanceof Element) || e.target.closest('#hold .hm-list,#nav .nav-i')) return;
    e.preventDefault(); e.stopImmediatePropagation(); mute = performance.now() + 700; hide();
  }, true);
  addEventListener('click', e => { if (e.isTrusted && performance.now() < mute) { mute = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('resize', () => hide());
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });

  const draw = () => { const d = outline(S, cy - top0); glass.style.clipPath = `path("${d}")`; rim.setAttribute('d', d);
    /* its lines show only where the glass has got to */
    if (B) list.style.clipPath = `inset(${f(Math.max(-PAD, B.h - S.h))}px ${f(B.x + B.w - S.c - HW - S.r - PAD)}px -${PAD}px ${f(S.c - HW - S.l - B.x - PAD)}px)`; };
  function frame(t) {
    raf = 0; const live = spring(S, V, T, Math.min(.034, Math.max(0, t - last) / 1000 || .016), K); last = t; draw();
    if (live) raf = requestAnimationFrame(frame); else if (!T.k) rest();
  }
  function run() {
    if (calm()) { Object.assign(S, T); Object.assign(V, zero()); draw(); if (!T.k) rest(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  /* gone: it costs nothing until the next hold */
  const rest = () => { if (!open) el.hidden = true; };

  /* the tab's middle, whatever is swelling it */
  const mid = tab => { const r = tab.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const tabs = () => [...nav.querySelectorAll('.nav-i')];
  const light = tab => { for (const t of tabs()) t.classList.toggle('hot', t === tab); };
  function stand(tab, tall = 0) {
    if (!el) build();
    const m = mid(tab); cy = m.y; top0 = Math.max(0, cy - Q - NECK - Math.max(ROOM, tall + 24));
    glass.style.top = rim.ownerSVGElement.style.top = top0 + 'px'; el.hidden = false;
    return m.x;
  }

  /* the press gathers: the tab's capsule swells before the menu comes */
  function charge(tab) {
    if (open) return;
    const c = stand(tab); if (S.k < .05) { S.c = c; S.k = 0; } T.c = c; S.l = S.r = S.h = T.l = T.r = T.h = 0; T.k = .94; K = [300, 27]; run();
  }
  function uncharge() { if (open || !el || !T.k) return; T.k = 0; run(); }

  function show(tab, { first = !open, focus = false } = {}) {
    if (tab === open) return;
    R = items(tab); let y = 0; for (const r of R) { r.y = y; r.h = r.themes ? WIDE : ROW; y += r.h; }
    const h = y + 2 * PAD, c = stand(tab, h); B = place(c, 276, innerWidth); B.h = h; B.y = cy - Q - NECK - h;
    if (first) base = worn = theme.now(); else unwear();
    open = tab; from = tab; hit = -1; light(tab); nav.classList.add('held'); buzz(first ? 14 : 7);
    if (S.k < .05) { S.c = c; S.k = .6; } if (first) V.k = 4.5;
    Object.assign(T, { c, l: c - HW - B.x, r: B.x + B.w - c - HW, h, k: 1 }); K = first ? [250, 24] : [340, 31]; run();
    const at = p => ({ left: B.x + p + 'px', top: B.y + p + 'px', width: B.w - 2 * p + 'px', height: h - 2 * p + 'px' });
    Object.assign(drop.style, at(0)); Object.assign(list.style, at(PAD));
    list.setAttribute('aria-label', (tab.getAttribute('aria-label') || '').split(',')[0]);
    list.innerHTML = `<i class="hm-hl"></i>${R.map((r, i) => r.themes
      ? `<div class="hm-row sw" data-i="${i}" role="group" aria-label="Theme" style="--n:${R.length - 1 - i}">${r.themes.map(t => `<button role="menuitemradio" data-t="${t.id}" aria-label="${t.name}" style="--a:${t.c[0]};--b:${t.c[3]}"></button>`).join('')}</div>`
      : `<button class="hm-row${r.main ? ' main' : ''}" role="menuitem" data-i="${i}" style="--n:${R.length - 1 - i}">${r.html}</button>`).join('')}`;
    ticks(); el.classList.remove('on'); void list.offsetWidth; el.classList.add('on');
    if (focus) list.querySelector('button').focus({ preventScroll: true });
  }
  function hide(refocus = false) {
    if (!open) return uncharge();
    unwear(); aim(null); open = null; hit = -1; g = null; el.classList.remove('on'); nav.classList.remove('held'); light(null);
    list.querySelector('.hm-hl')?.classList.remove('on'); if (refocus || list.contains(document.activeElement)) from.focus({ preventScroll: true });
    Object.assign(T, { l: 0, r: 0, h: 0, k: 0 }); K = [420, 41]; run();
  }

  /* a theme under the finger is worn by the whole app; off it, or closed, yours comes back */
  const ticks = () => { for (const b of list.querySelectorAll('[data-t]')) { const on = b.dataset.t === theme.like(worn); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } };
  function wear(id) { if (id === theme.like(base)) id = base; if (id === worn) return; worn = id; theme.wear(id); ticks(); buzz(5); }
  function unwear() { if (worn !== base) { worn = base; theme.wear(base); ticks(); } }

  function mark(i) {
    if (i === hit) return; hit = i;
    const hl = list.querySelector('.hm-hl'), r = R[i];
    list.querySelectorAll('.hm-row').forEach((b, n) => b.classList.toggle('hot', n === i));
    if (!r) return hl.classList.remove('on');
    if (!hl.classList.contains('on')) hl.style.transition = 'opacity .15s';
    hl.style.transform = `translateY(${r.y}px)`; hl.style.height = r.h + 'px'; void hl.offsetWidth; hl.style.transition = ''; hl.classList.add('on'); buzz(5);
  }
  function track(x, y) {
    if (!open) return;
    const t = B.y + PAD;
    if (y < cy - 30 && y > t - 26 && x > B.x - 36 && x < B.x + B.w + 36) {
      let i = R.findIndex(r => y - t < r.y + r.h); if (i < 0) i = R.length - 1;
      mark(i); aim(null);
      if (!R[i].themes) return unwear();
      const n = R[i].themes.length; return wear(R[i].themes[Math.max(0, Math.min(n - 1, Math.floor((x - B.x - PAD) / (B.w - 2 * PAD) * n)))].id);
    }
    unwear(); mark(-1);
    /* along the dock, the tab it rests on for a moment: a thumb on its way up to a line crosses others */
    aim(y >= cy - 26 ? tabs().find(tab => tab !== open && Math.abs(x - mid(tab).x) < 22) || null : null);
  }
  function aim(tab) { if (tab === near) return; clearTimeout(dwell); near = tab; if (tab) dwell = setTimeout(() => { near = null; if (open) show(tab, { first: false }); }, 90); }
  /* let go: on a line it is picked; on the dock the menu stays open for a tap; anywhere else it closes */
  function lift(x, y) { if (!open) return; if (near) { const tab = near; aim(null); return show(tab, { first: false }); } if (hit >= 0) pick(hit); else if (y < cy - 30) hide(); }
  function pick(i) {
    const r = R[i], id = worn; if (!r) return;
    if (r.themes) { const kept = id !== base; base = id; hide(); if (kept) theme.keep(id); return; }
    hide(); r.fn();
  }
  return { get open() { return !!open; }, charge, uncharge, show, track, lift, hide };
}
