/* Swipe a set in a session: right ticks it (or unticks it), left deletes it, with Undo in the message after.
   It starts anywhere on the row but the weight and the reps, where a sideways slide dials the number (ui/dial.js).
   The row follows the finger and what will happen shows beside it; past the point where letting go does it, it lights
   up and is felt once. Let go sooner and it springs back. Up and down is still a scroll. */
const GO = 76, MAX = 132, ease = 'cubic-bezier(.2,.9,.25,1)';

export function swipeSets({ enabled = () => true, onDone, onDelete, buzz = () => {}, reduced = false }) {
  let g = null, swallowUntil = 0;
  const paint = (row, x) => { row.style.transform = x ? `translate3d(${x.toFixed(1)}px,0,0)` : ''; };
  /* past the point it gives less and less, so the end of the slide is felt as well as seen */
  const pull = d => { const a = Math.abs(d); return Math.sign(d) * (a <= GO ? a : GO + (MAX - GO) * (1 - 1 / (1 + (a - GO) / 90))); };
  const clean = row => { row.classList.remove('sw', 'go', 'l', 'r'); row.style.transform = ''; row.parentElement?.classList.remove('sw-in'); };
  const home = (row, x) => {
    if (reduced || !row.animate || Math.abs(x) < 1) return clean(row);
    row.style.transform = '';
    row.animate([{ transform: `translate3d(${x}px,0,0)` }, { transform: 'none' }], { duration: 300, easing: ease }).finished.then(() => clean(row), () => clean(row));
  };
  const move = e => {
    if (!g) return;
    const p = e.touches[0], dx = p.clientX - g.x0, dy = p.clientY - g.y0;
    if (!g.on) {
      if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
      if (Math.abs(dy) >= Math.abs(dx)) return drop();
      g.on = true; g.row.dataset.r = g.row.classList.contains('done') ? 'Not done' : 'Done';
      g.row.classList.add('sw'); g.row.parentElement.classList.add('sw-in');
    }
    if (e.cancelable) e.preventDefault();
    const [t0, x0] = g.last; if (e.timeStamp > t0) g.v = (p.clientX - x0) / (e.timeStamp - t0); g.last = [e.timeStamp, p.clientX];
    g.x = pull(dx); paint(g.row, g.x);
    g.row.classList.toggle('r', dx > 0); g.row.classList.toggle('l', dx < 0);
    const go = Math.abs(dx) > GO; if (go !== g.go) { g.go = go; g.row.classList.toggle('go', go); if (go) buzz(10); }
  };
  const drop = () => { const t = g && g.tgt; g = null; removeEventListener('touchmove', move); if (t) t.removeEventListener('touchend', end); };
  const end = () => {
    if (!g) return; const s = g; drop();
    if (!s.on) return;
    swallowUntil = performance.now() + 400;
    /* a quick flick counts from half way */
    const go = s.go || (Math.abs(s.x) > GO / 2 && Math.abs(s.v) > .6 && Math.sign(s.v) === Math.sign(s.x));
    if (!go) return home(s.row, s.x);
    if (s.x > 0) { home(s.row, s.x); return onDone(s.id); }
    if (reduced || !s.row.animate) { clean(s.row); return onDelete(s.id, s.row); }
    s.row.animate([{ transform: `translate3d(${s.x}px,0,0)`, opacity: 1 }, { transform: 'translate3d(-60%,0,0)', opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      .finished.then(() => onDelete(s.id, s.row), () => onDelete(s.id, s.row));
  };
  addEventListener('touchstart', e => {
    if (g) { if (g.on) home(g.row, g.x); drop(); }
    if (e.touches.length !== 1 || !(e.target instanceof Element) || e.target.closest('input,.rir,.rir-tip,.set-sus,.set-pr')) return;
    const row = e.target.closest('#view .set'), id = row && row.querySelector('.chk')?.dataset.set; if (!id || !enabled()) return;
    const p = e.touches[0];
    g = { row, id, tgt: e.target, x0: p.clientX, y0: p.clientY, x: 0, v: 0, on: false, go: false, last: [e.timeStamp, p.clientX] };
    /* only a touch on a set may need to hold the page still; every other scroll goes ahead without asking */
    addEventListener('touchmove', move, { passive: false });
  }, { passive: true });
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', () => { if (!g) return; const s = g; drop(); if (s.on) home(s.row, s.x); }, { passive: true });
  /* the tap a swipe ends with isn't a tap on the row */
  document.addEventListener('click', e => { if (performance.now() < swallowUntil && e.target instanceof Element && e.target.closest('.set')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

/* Pull a live session down by its header to put it away: it keeps running, in the bar above the dock. A pill
   under the top edge says what letting go will do. */
export function pullAway({ canPull, run, text = 'Minimise', buzz = () => {} }) {
  document.body.insertAdjacentHTML('beforeend', '<div id="pull-hint" aria-hidden="true"><span class="ph-i"><svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span><span class="ph-t"></span></div>');
  let g = null; const PULL = 96, hint = () => document.getElementById('pull-hint');
  const off = () => { const h = hint(); if (h) { h.classList.remove('show', 'armed'); h.style.opacity = '0'; } };
  addEventListener('touchstart', e => {
    g = null; if (e.touches.length !== 1 || !(e.target instanceof Element) || !canPull(e)) return;
    g = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false, arm: false };
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!g) return; const p = e.touches[0], dx = p.clientX - g.x, dy = p.clientY - g.y, h = hint();
    if (!g.on) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (dy <= Math.abs(dx)) { g = null; return; } g.on = true; if (h) { h.querySelector('.ph-t').textContent = text; h.classList.add('show'); } }
    const arm = dy > PULL; if (h) { h.style.transform = `translate3d(-50%,${Math.max(0, Math.min(46, dy * .4)).toFixed(1)}px,0)`; h.style.opacity = Math.min(1, Math.max(0, (dy - 14) / 50)).toFixed(2); }
    if (arm !== g.arm) { g.arm = arm; if (h) h.classList.toggle('armed', arm); if (arm) buzz(10); }
  }, { passive: true });
  const end = () => { if (!g) return; const s = g; g = null; if (s.on) off(); if (s.arm) run(); };
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', () => { if (g && g.on) off(); g = null; }, { passive: true });
}
