/* Press and hold anything marked data-long and, after a moment, its long action runs instead of its tap (the rest
   button: hold it to pick how long). A plain tap is still a tap, on release as ever. Moving the finger off (a scroll)
   cancels the hold. A right-click, or the keyboard's menu key, does what holding does; so does the long-press menu a
   phone would open, which never shows. The click a hold ends with isn't also a tap. */
export function longPress({ run, ms = 450 }) {
  let h = null, swallowUntil = 0;
  const clear = () => { if (!h) return; clearTimeout(h.t); h.el.classList.remove('held'); h = null; };
  const fire = () => { if (!h || h.fired) return; h.fired = true; clearTimeout(h.t); h.el.classList.remove('held'); run(h.el); };
  document.addEventListener('pointerdown', e => {
    clear();
    if (e.button !== 0) return;
    const el = e.target instanceof Element ? e.target.closest('[data-long]') : null; if (!el || el.disabled) return;
    h = { el, id: e.pointerId, x0: e.clientX, y0: e.clientY, fired: false };
    el.classList.add('held');
    h.t = setTimeout(fire, ms);
  }, true);
  document.addEventListener('pointermove', e => {
    if (h && !h.fired && e.pointerId === h.id && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) > 12) clear();
  }, { passive: true });
  const up = e => {
    if (!h || e.pointerId !== h.id) return;
    if (h.fired) swallowUntil = performance.now() + 450;
    clear();
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  addEventListener('blur', clear);
  document.addEventListener('contextmenu', e => {
    const el = e.target instanceof Element ? e.target.closest('[data-long]') : null; if (!el) return;
    e.preventDefault();
    /* a finger still down: the hold (fired already, or now, a little early) */
    if (h && h.el === el) return fire();
    run(el);
  });
  document.addEventListener('click', e => {
    if (performance.now() > swallowUntil || !(e.target instanceof Element) || !e.target.closest('[data-long]')) return;
    swallowUntil = 0; e.preventDefault(); e.stopImmediatePropagation();
  }, true);
}
