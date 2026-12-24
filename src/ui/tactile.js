/* Whatever you press lights up under your finger: a pool of light on the glass where you touched, following the finger
   and fading when it lifts, while a button sinks and springs back (the press itself is CSS). --mx/--my is where the
   finger is in the thing pressed; the light is drawn by style.css (.lit, over the thing's own --face).
   A button lights at once. A whole card waits to see that the finger isn't there to scroll: lighting it paints all of
   it again, which would cost the scroll its first frame. */
const BTN = '.btn,.chip,.opt,.fab,.iconbtn,.xbtn,.tfin,.rc-b', PANE = '.co-ti,.wg,.sw-d,.tpc,.card,.sg-b', WAIT = 80;
export function tactile({ reduced }) {
  if (reduced) return;
  let g = null;
  const at = () => { g.el.style.setProperty('--mx', (g.cx - g.x).toFixed(1) + 'px'); g.el.style.setProperty('--my', (g.cy - g.y).toFixed(1) + 'px'); };
  const on = () => { if (!g || g.on) return; g.on = true; clearTimeout(g.t); clearTimeout(g.el._lit); g.el.classList.remove('off'); at(); g.el.classList.add('lit'); };
  const off = () => {
    const { el, on, t } = g; g = null; clearTimeout(t); if (!on) return;
    el.classList.add('off'); el._lit = setTimeout(() => { el.classList.remove('lit', 'off'); el.style.removeProperty('--mx'); el.style.removeProperty('--my'); }, 470);
  };
  addEventListener('pointerdown', e => {
    if (g) off(); if (e.button > 0 || !(e.target instanceof Element)) return;
    const el = e.target.closest(BTN) || e.target.closest(PANE); if (!el || el.disabled) return;
    const r = el.getBoundingClientRect(); g = { el, id: e.pointerId, x: r.left, y: r.top, cx: e.clientX, cy: e.clientY, on: false, t: 0 };
    if (e.pointerType === 'mouse' || el.matches(BTN)) on(); else g.t = setTimeout(on, WAIT);
  }, { passive: true });
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; g.cx = e.clientX; g.cy = e.clientY; if (g.on) at(); }, { passive: true });
  addEventListener('pointerup', e => { if (g && e.pointerId === g.id) { on(); off(); } }, { passive: true });
  /* the browser took the touch to scroll with */
  addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) off(); }, { passive: true });
}
