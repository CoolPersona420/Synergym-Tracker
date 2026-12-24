/* The slides of a live session (main.js, vLive). One rule: right logs, left deletes.
   - A set: slid right, its bar fills under the finger and past the point it's logged; a logged one empties, and is
     taken back. Slid left, the bin comes in behind it and past the point the set goes, with Undo in the message.
   - An exercise that's closed: right logs all its sets, left takes it out.
   - Held: a set opens its menu, an exercise lifts and can be moved up or down.
   - The panel: pulled down it lowers to one line, pulled up it's whole again.
   Up and down is still a scroll. Every one of these has a button or a menu too. The numbers in the panel slide as well
   (ui/dial.js). Pointer events, so a mouse works as a finger does. */
const LOG = .42, DEL = 104, HOLD = 380, EASE = 'cubic-bezier(.22,1,.36,1)';

export function liveGestures({ enabled, buzz = () => {}, calm = () => false, canPull = () => true, x, fold, log, del, all, drop, move, menu, low, redraw }) {
  let g = null, until = 0, last = [0, 0];
  const lx = p => x(Math.max(0, Math.min(100, p)));
  const bin = d => { g.bin.style.transform = `translateX(${(g.w - Math.max(0, d - 6)).toFixed(1)}px)`; g.bin.firstElementChild.style.transform = `translateX(${(Math.max(0, d - 6) / 2 - 10).toFixed(1)}px)`; };
  const slide = dx => {
    if (dx >= 0) {
      g.el.style.transform = ''; bin(0);
      if (g.k === 'row' && g.ok) return;
      const p = dx / g.w, on = p > LOG;
      if (g.ok) { g.f.style.transform = lx(g.was * (1 - p / LOG / 1.4)); if (g.m) g.m.style.transform = lx(0); }
      else { g.f.style.transform = lx(p * 100); g.el.classList.toggle('fill', p > (g.k === 'row' ? .1 : .16)); }
      if (on !== g.on) { g.on = on; buzz(8); if (g.t) g.t.textContent = on ? 'Log all sets' : g.t0; }
      g.off = false; g.bin.classList.remove('on');
    } else {
      const d = -dx < DEL ? -dx : DEL + (-dx - DEL) * .5, off = -dx > DEL;
      g.f.style.transform = lx(g.was); if (g.m) g.m.style.transform = lx(g.wm); g.el.classList.remove('fill'); g.on = false;
      g.el.style.transform = `translateX(${-d.toFixed(1)}px)`; bin(d);
      if (off !== g.off) { g.off = off; g.bin.classList.toggle('on', off); buzz(8); }
    }
  };
  /* back where it was */
  const home = s => {
    const done = () => { s.box.classList.remove('sl'); s.bin.classList.remove('on'); for (const e of [s.el, s.f, s.m, s.bin]) if (e) e.style.transition = ''; };
    s.el.classList.remove('fill'); if (s.t) s.t.textContent = s.t0;
    const t = calm() ? 'none' : `transform .34s ${EASE}`; for (const e of [s.el, s.f, s.m, s.bin]) if (e) e.style.transition = t;
    s.el.style.transform = ''; s.f.style.transform = lx(s.was); if (s.m) s.m.style.transform = lx(s.wm); s.bin.style.transform = `translateX(${s.w}px)`; setTimeout(done, 360);
  };
  const gone = s => {
    const end = () => s.k === 'row' ? drop(s.id) : del(s.id); if (calm()) return end();
    for (const e of [s.el, s.bin, s.bin.firstElementChild]) e.style.transition = 'transform .18s ease-in';
    s.el.style.transform = `translateX(${-s.w - 20}px)`; s.bin.style.transform = 'none'; s.bin.firstElementChild.style.transform = `translateX(${s.w / 2 - 10}px)`;
    setTimeout(() => { if (s.box.isConnected) fold(s.box, end); }, 150);
  };
  /* ---- lifted: it follows the finger and the others make room, as in ui/reorder.js; the panel steps aside ---- */
  const lift = () => {
    if (!g || g.go) return; buzz(18); until = performance.now() + 60000;
    if (g.k === 'set') { g.go = true; g.k = 'menu'; return menu(g.id); }
    const rows = [...g.box.parentElement.children]; if (rows.length < 2) { g = null; until = 0; return; }
    const at = rows.indexOf(g.box); Object.assign(g, { k: 'move', go: true, rows, at, to: at, sy: scrollY, dy: 0, pos: rows.map(r => [r.offsetTop, r.offsetHeight]) });
    document.documentElement.classList.add('lv-lift'); g.box.classList.add('lift'); g.box.style.transition = 'transform .2s'; place(); g.raf = requestAnimationFrame(edge);
  };
  const place = () => {
    const dy = g.dy + scrollY - g.sy, [t, h] = g.pos[g.at], mid = t + h / 2 + dy; let to = 0;
    g.box.style.transform = `translateY(${dy.toFixed(1)}px) scale(1.03)`;
    g.pos.forEach(([a, b], k) => { if (k !== g.at && a + b / 2 < mid) to++; }); if (to !== g.to) { g.to = to; buzz(6); }
    g.rows.forEach((r, k) => { if (k === g.at) return; const s = k > g.at && k <= to ? -1 : k < g.at && k >= to ? 1 : 0; r.style.transition = `transform .26s ${EASE}`; r.style.transform = s ? `translateY(${s * (h + 8)}px)` : ''; });
  };
  const edge = () => {
    if (!g || g.k !== 'move') return; const v = g.py < 84 ? -(84 - g.py) / 6 : g.py > innerHeight - 84 ? (g.py - innerHeight + 84) / 6 : 0;
    if (v) { scrollBy(0, v); g.box.style.transition = 'none'; place(); } g.raf = requestAnimationFrame(edge);
  };
  document.addEventListener('pointerdown', e => {
    if (g || e.button > 0 || !(e.target instanceof Element) || !enabled()) return; until = 0;
    const t = e.target, base = { x0: e.clientX, y0: e.clientY, py: e.clientY, id: null, pid: e.pointerId, go: false, on: false, off: false, v: 0, last: [e.timeStamp, e.clientX] };
    if (t.closest('.lv-pan')) { if (canPull() && !t.closest('.lv-ring')) g = { ...base, k: 'pan', el: t.closest('.lv-pan') }; return; }
    const lw = t.closest('.lv-s'), box = t.closest('.lv-i'); if (!box || t.closest('input,.iconbtn,.rir,.set-sus,.chip,.cx-t,.eff')) return;
    const at = i => i ? new DOMMatrixReadOnly(getComputedStyle(i).transform).m41 / (i.offsetWidth || 1) * 100 + 100 : 0;
    const bar = lw ? lw.querySelector('.lv-b') : box.querySelector(':scope > .lv-t');
    if (lw && !t.closest('.lv-b')) return;
    if (bar) { const f = bar.querySelector('.f'), m = bar.querySelector('.m'), s = !lw && bar.querySelector('.t');
      g = { ...base, k: lw ? 'set' : 'row', box: lw || box, el: bar, id: lw ? lw.dataset.set : box.dataset.item, w: bar.offsetWidth, f, m, was: at(f), wm: at(m), ok: bar.classList.contains(lw ? 'ok' : 'done'), bin: (lw || box).querySelector('.lv-x'), ...(s ? { t: s, t0: s.textContent } : {}) }; }
    else if (t.closest('.lv-ch')) g = { ...base, k: 'card', el: box, box, id: box.dataset.item };
    else return;
    g.hold = setTimeout(lift, HOLD);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.pid) return; const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.go) {
      if (Math.hypot(dx, dy) < 8) return; clearTimeout(g.hold); const side = Math.abs(dx) > Math.abs(dy);
      if (g.k === 'card' || side === (g.k === 'pan')) { g = null; return; }
      g.go = true; until = performance.now() + 60000; g.x0 += Math.sign(dx) * (side ? 8 : 0); try { g.el.setPointerCapture(g.pid); } catch { /* gone */ }
      if (g.k !== 'pan') { g.box.classList.add('sl'); for (const i of [g.el, g.f, g.m, g.bin]) if (i) { for (const a of i.getAnimations()) a.cancel(); i.style.transition = 'none'; } }
    }
    if (!g.el.isConnected) { g = null; until = 0; return; }
    if (g.k === 'menu') return;
    if (g.k === 'move') { g.py = e.clientY; g.dy = dy; g.box.style.transition = 'none'; return place(); }
    if (g.k === 'pan') { g.d = dy; g.el.style.transform = `translateY(${(g.el.classList.contains('low') ? Math.min(0, dy) * .5 : dy > 0 ? dy : dy * .12).toFixed(1)}px)`; return; }
    if (e.timeStamp > g.last[0]) g.v = (e.clientX - g.last[1]) / (e.timeStamp - g.last[0]); g.last = [e.timeStamp, e.clientX];
    g.dx = e.clientX - g.x0; slide(g.dx);
  }, true);
  const up = e => {
    last = [e.clientX, e.clientY]; if (!g || e.pointerId !== g.pid) return; const s = g, stop = e.type === 'pointercancel'; clearTimeout(s.hold); g = null;
    if (!s.go) return; until = performance.now() + 400; if (!s.el.isConnected) { document.documentElement.classList.remove('lv-lift'); return; }
    if (s.k === 'menu') return;
    if (s.k === 'pan') { const isLow = s.el.classList.contains('low'); if (!stop && (isLow ? s.d < -24 : s.d > 56)) return low();
      s.el.style.transition = `transform .3s ${EASE}`; s.el.style.transform = ''; setTimeout(() => { s.el.style.transition = ''; }, 320); return; }
    if (s.k === 'move') { cancelAnimationFrame(s.raf); document.documentElement.classList.remove('lv-lift'); if (!stop && s.to !== s.at) return move(s.at, s.to);
      const t = calm() ? 'none' : `transform .3s ${EASE}`; for (const r of s.rows) { r.style.transition = t; r.style.transform = ''; } setTimeout(() => { s.box.classList.remove('lift'); for (const r of s.rows) r.style.transition = ''; }, 300); return; }
    /* a quick flick counts from half way */
    const flick = Math.abs(s.v) > .6 && e.timeStamp - s.last[0] < 80 ? Math.sign(s.v) : 0, dx = s.dx || 0;
    if (!stop && !(s.k === 'row' && s.ok) && (s.on || (flick > 0 && dx > s.w * LOG / 2))) { s.box.classList.remove('sl'); s.el.classList.remove('fill'); for (const i of [s.f, s.m]) if (i) i.style.transition = ''; return s.k === 'row' ? all(s.id) : log(s.id); }
    if (!stop && (s.off || (flick < 0 && -dx > DEL / 2))) return gone(s);
    home(s);
  };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && g?.k === 'move') { e.stopPropagation(); up({ pointerId: g.pid, type: 'pointercancel' }); redraw(); } }, true);
  /* the tap a slide or a hold ends with isn't a tap, whatever is under the finger by then (the shade behind a menu); and a held set or exercise doesn't bring up the phone's own menu */
  document.addEventListener('click', e => { if (performance.now() < until && (Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 24 || (e.target instanceof Element && e.target.closest('#view .lv-list,#view .lv-pan')))) { until = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener('contextmenu', e => { const b = e.target instanceof Element && enabled() && e.target.closest('.lv-b,.lv-t'); if (!b) return; e.preventDefault();
    /* a right-click on a set does what holding it does */
    if (!g && e.button === 2 && b.matches('.lv-b')) menu(b.dataset.set); });
  return {
    busy: () => !!(g && g.go), settling: () => performance.now() < until,
    /* while an exercise is lifted the page holds still under it. Only the list asks for that; the rest of the page
       scrolls without waiting */
    hold: list => list.addEventListener('touchmove', e => { if (g && g.k === 'move' && e.cancelable) e.preventDefault(); }, { passive: false })
  };
}
