/* On/off switches (.toggle) you can drag: press and the thumb stretches toward the other side; slide and it follows
   your finger, stretching at the ends, clicks as it passes half way and lights the switch for the side it's on; let
   go and it springs there. Going over changes the setting, by clicking the switch, so each keeps its own handler. A
   plain tap is still a tap, and up and down still scrolls the page.
   The thumb is the switch's ::after, placed by --tx while dragging (style.css). When the switch is drawn again by the
   change, it starts from where the finger let go (main.js, fluidApply reads data-drag-x). */
import { lensHold, lensTo, lensDrop } from './lens.js';
export function switchDrag({ enabled = () => true, buzz = () => {} } = {}) {
  let g = null, swallowUntil = 0;
  /* how far the thumb can go while held (--kw, its width; style.css) */
  const geo = t => {
    /* the thumb's inset: its top, the same all round (its left moves it, so that's 3px only while off) */
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, pad = parseFloat(getComputedStyle(t, '::after').top) || 3;
    return { pad, travel: Math.max(4, t.clientWidth - pad * 2 - (parseFloat(getComputedStyle(t).getPropertyValue('--kw')) || 1.95) * rem) };
  };
  const rub = x => (1 - 1 / (x / 14 + 1)) * 10;

  document.addEventListener('pointerdown', e => {
    swallowUntil = 0;
    if (g || e.button !== 0 || !enabled()) return;
    const t = e.target instanceof Element ? e.target.closest('.toggle') : null; if (!t || t.disabled) return;
    g = { t, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, was: t.classList.contains('on'), hot: t.classList.contains('on') };
    const h = g; h.hold = setTimeout(() => { if (g === h) h.lens = lensHold(t); }, 70);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.on) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) >= Math.abs(dx)) { clearTimeout(g.hold); if (g.lens) lensDrop(g.t); g = null; return; }
      g.on = true; g.x0 = e.clientX; const G = geo(g.t); g.T = G.travel; g.pad = G.pad; clearTimeout(g.hold); g.lens = lensHold(g.t);
      try { g.t.setPointerCapture(e.pointerId); } catch { /* gone */ }
      g.t.classList.add('tg-drag');
    }
    const T = g.T; let x = (g.was ? T : 0) + (e.clientX - g.x0);
    if (x < 0) x = -rub(-x); else if (x > T) x = T + rub(x - T);
    g.t.style.setProperty('--tx', x.toFixed(1) + 'px'); g.x = x; if (g.lens) lensTo(g.t, g.pad + x);
    const hot = x > T / 2;
    if (hot !== g.hot) { g.hot = hot; g.t.classList.toggle('on', hot); buzz(6); }
  });
  const end = cancel => e => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null; clearTimeout(s.hold); if (!s.on) { if (s.lens) lensDrop(s.t); return; }
    swallowUntil = performance.now() + 450;
    const pick = cancel ? s.was : s.hot;
    s.t.classList.remove('tg-drag');
    /* back to what it shows for real; the click below changes it if the finger took it over */
    s.t.classList.toggle('on', s.was);
    if (pick !== s.was) {
      s.t.dataset.dragX = String(Math.max(0, Math.min(s.T, s.x)));
      s.t.style.setProperty('--tx', s.x.toFixed(1) + 'px');
      s.t.click();
      /* not drawn again (a switch that changes itself in place): it springs over from here */
      if (s.t.isConnected) { delete s.t.dataset.dragX; }
    }
    s.t.style.removeProperty('--tx');
    if (s.lens && s.t.isConnected) lensDrop(s.t);
  };
  document.addEventListener('pointerup', end(false));
  document.addEventListener('pointercancel', end(true));
  document.addEventListener('click', e => {
    if (!e.isTrusted || performance.now() > swallowUntil || !(e.target instanceof Element) || !e.target.closest('.toggle')) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
}
