/* Press and hold a stepper's − or + (anything marked data-hold) and it repeats: the first repeat after 0.42 s, then
   faster the longer you hold, down to 20 a second. A plain tap is one step, as ever, on release. Holding is felt at
   each step; run() returns false at the end of the range, which stops it (the step itself bumps).
   The page is usually drawn again at each step, so the button under the finger is found again by what it does, and
   shown pressed. Moving the finger off (a scroll) stops it. */
export function holdRepeat({ run, enabled = () => true }) {
  let h = null, swallowUntil = 0;
  const key = el => ['act', 'k', 'd', 'v'].map(k => el.dataset[k] != null ? `[data-${k}="${CSS.escape(el.dataset[k])}"]` : '').join('');
  const live = () => { const n = h && document.querySelector('[data-hold]' + h.sel); if (n) n.classList.add('held'); return n; };
  const stop = () => { if (!h) return; clearTimeout(h.t); document.querySelectorAll('[data-hold].held').forEach(b => b.classList.remove('held')); h = null; };
  const rep = () => {
    if (!h) return;
    h.n++;
    const ok = run(h.el);
    if (ok === false) return stop();
    live();
    h.delay = Math.max(50, h.delay * .8);
    h.t = setTimeout(rep, h.delay);
  };
  document.addEventListener('pointerdown', e => {
    swallowUntil = 0; stop();
    if (e.button !== 0 || !enabled()) return;
    const el = e.target instanceof Element ? e.target.closest('[data-hold]') : null; if (!el || el.disabled) return;
    h = { el, sel: key(el), id: e.pointerId, x0: e.clientX, y0: e.clientY, n: 0, delay: 420 };
    h.t = setTimeout(rep, 420);
  }, true);
  document.addEventListener('pointermove', e => { if (h && e.pointerId === h.id && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) > 12) stop(); }, { passive: true });
  const up = e => {
    if (!h || e.pointerId !== h.id) return;
    /* held: the steps were the action, the click that ends it isn't another */
    if (h.n) swallowUntil = performance.now() + 450;
    stop();
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  /* a context menu or the page going away stops it too */
  addEventListener('blur', stop); document.addEventListener('contextmenu', e => { if (h) { e.preventDefault(); } });
  document.addEventListener('click', e => {
    if (performance.now() > swallowUntil || !(e.target instanceof Element) || !e.target.closest('[data-hold]')) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
}
