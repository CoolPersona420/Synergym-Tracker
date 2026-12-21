/* Slide along the dock, as on a Mac: press anywhere on the tabs and slide. The icons swell as your finger passes, the
   one under it most and its neighbours less, and they part to make room around it, so the one under your finger
   stays under it. Its name comes up out of it (as a panel comes out of its button), a light tick marks each tab you
   pass, and letting go opens that tab with a little bounce. A plain tap still works as a tap (and bounces too). The + beside the tabs keeps its own hold
   gesture and isn't part of this.
   Each tab's swell and shift are written straight into its transform, frame by frame, and only when they change: as
   CSS variables they were inherited by every line of its icon, which then had to be laid out again each frame, and
   that dropped most frames on a slow phone. The swell eases in as the drag starts and settles back when you let go. */
const MAG = .75;     /* the tab under the finger grows to 1.75× */
const REACH = 1.75;  /* how far the swell spreads each side, in tabs */
const ROOM = 30;     /* px: the icon size the tabs part to make room for */
const EDGE = 14;     /* px: the furthest the end tabs part outward (the + sits just past the last one) */

/* how much a tab d tabs from the finger swells, 1 under it to 0 at REACH, on a smooth bell */
export const swell = d => (d < REACH ? (1 + Math.cos(Math.PI * d / REACH)) / 2 : 0);

/* one frame of the swell easing toward goal (1 while dragging, 0 after) over dt ms, at the same pace whatever the
   screen's frame rate. dt is held to 0–64 ms: a frame stamped before the last (a busy frame can be) must not push it
   the wrong way, which compounds frame on frame until the icons blow up */
export function settle(amt, goal, dt) {
  const t = Math.max(0, Math.min(64, dt || 0)), a = amt + (goal - amt) * (1 - Math.exp(-t / (goal ? 60 : 85)));
  return Math.abs(goal - a) < .004 ? goal : a;
}

/* each tab's size and shift for a finger at f (in tabs) with the swell at amt (0–1): the tabs part around the finger,
   pinned there, so the tab under it doesn't slide away; the ends part no further than EDGE */
export function magnify(n, f, amt) {
  const s = Array.from({ length: n }, (_, i) => 1 + MAG * amt * swell(Math.abs(i - f)));
  const extra = s.map(v => (v - 1) * ROOM);
  let pin = 0, acc = 0;
  extra.forEach((e, k) => { pin += e * Math.max(0, Math.min(1, f + .5 - k)); });
  const x = extra.map(e => { const c = acc + e / 2 - pin; acc += e; return c; });
  const out = Math.max(0, -x[0], x[n - 1]), k = out > EDGE ? EDGE / out : 1;
  return { s, x: x.map(v => v * k) };
}

/* the system's own easing for things settling into place (liquid.js): quick, then easing in, never past */
const E_OUT = 'cubic-bezier(.2,.8,.2,1)', E_IN = 'cubic-bezier(.4,0,.6,1)';

export function dockDrag(nav, { enabled = () => true, onPick, buzz = () => {}, calm = () => false }) {
  let g = null, swallowUntil = 0, amt = 0, raf = 0, f = 0, cs = [], box = null, tip = null, wide = new Map();
  const cells = () => [...nav.querySelectorAll('.nav-i')].filter(c => c.offsetWidth > 0);
  /* the tabs' centres, measured before anything swells (a centre doesn't move when a pressed tab shrinks) */
  const measure = () => {
    const nl = nav.getBoundingClientRect().left;
    const mid = cs.map(c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; });
    return { nl, mid, w: (mid[mid.length - 1] - mid[0]) / (mid.length - 1) };
  };
  /* where the finger is, in tabs: 0 is the first tab's centre, n-1 the last's */
  const at = x => Math.max(0, Math.min(cs.length - 1, (x - box.mid[0]) / box.w));
  const light = k => cs.forEach((c, i) => c.classList.toggle('hot', i === k));
  const name = c => { const t = c.querySelector('.roll [data-t]'); return t ? t.dataset.t : c.getAttribute('aria-label') || ''; };
  /* the name tag: its words in their own line, so a new name can cross-fade over the last one; the tag's width follows
     the name (style.css: .nav-tip). fresh: put straight in, with no glide */
  const say = (text, fresh) => {
    const old = tip.querySelector(':scope > b:not(.out)');
    if (old && old.textContent === text) return;
    const b = document.createElement('b'); b.textContent = text; tip.append(b);
    tip.style.width = (wide.get(text) ?? b.offsetWidth) + 'px';
    const soft = !fresh && !calm() && b.animate;
    if (old) {
      if (!soft) old.remove();
      else { old.classList.add('out'); old.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(3px)' }], { duration: 120, easing: E_IN, fill: 'forwards' }).onfinish = () => old.remove(); }
    }
    if (soft) b.animate([{ opacity: 0, filter: 'blur(3px)', transform: 'translateY(3px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: 220, delay: 40, easing: E_OUT, fill: 'backwards' });
  };
  /* it rises out of the icon, growing, and goes back down into it when the finger lifts */
  const AWAY = [{ opacity: 0, transform: 'translateY(20px) scale(.4)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }];
  const rise = () => { if (!calm() && tip.animate) tip.animate(AWAY, { duration: 300, easing: E_OUT }); };
  const sink = () => { if (!calm() && tip.animate) tip.animate([...AWAY].reverse(), { duration: 200, easing: E_IN }); };

  const paint = () => {
    if (!cs.length || !box) return;
    const { s, x } = magnify(cs.length, f, amt);
    /* growing up from its foot, rising a little more as it grows (style.css: .nav.mag .nav-i) */
    cs.forEach((c, i) => {
      const t = s[i] === 1 && !x[i] ? '' : `translate(${x[i].toFixed(1)}px,${((1 - s[i]) * 10).toFixed(2)}px) scale(${s[i].toFixed(3)})`;
      if (c._mt !== t) { c._mt = t; c.style.transform = t; }
    });
    /* the name tag glides to the tab under the finger; it's sent on only once it would move a whole pixel, since each
       new place starts its glide again */
    const k = Math.round(f), tx = box.mid[k] - box.nl + x[k];
    if (tip && !(Math.abs(tx - tip._tx) < 1)) { tip._tx = tx; tip.style.setProperty('--tx', tx.toFixed(1) + 'px'); }
  };
  const clear = () => {
    cancelAnimationFrame(raf); raf = 0; amt = 0;
    for (const c of cs) { c._mt = ''; c.style.removeProperty('transform'); }
    nav.classList.remove('mag');
  };
  /* the swell eases toward 1 while dragging and back to 0 after. Time comes only from the frames' own stamps (the
     first frame counts as one at 60 Hz): mixed with performance.now(), a frame's stamp can be the earlier of the two */
  const run = () => {
    if (raf) return;
    let t0 = null;
    const step = now => {
      const goal = g && g.on ? 1 : 0;
      amt = calm() ? goal : settle(amt, goal, t0 == null ? 16 : now - t0); t0 = now;
      paint();
      if (!goal && !amt) { clear(); return; }
      raf = amt === goal ? 0 : requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  /* a tab you open hops, once and a little, as an app does when it opens */
  const bounce = c => {
    const svg = c.querySelector('svg'); if (!svg || calm() || !svg.animate) return;
    const up = 'cubic-bezier(.25,.7,.4,1)', down = 'cubic-bezier(.6,0,.75,.3)';
    svg.animate([{ translate: '0 0', easing: up }, { translate: '0 -13px', offset: .32, easing: down }, { translate: '0 0', offset: .6, easing: up },
      { translate: '0 -4px', offset: .8, easing: down }, { translate: '0 0' }], { duration: 620 });
  };

  nav.addEventListener('pointerdown', e => {
    if (g || e.button !== 0 || !enabled() || e.target.closest('.nav-train')) return;
    const c = cells(); if (c.length < 2) return;
    /* a new press while the last swell is still settling starts clean */
    if (amt) clear();
    g = { id: e.pointerId, x0: e.clientX, on: false, last: -1 };
    cs = c;
  });
  nav.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    if (!g.on) {
      if (Math.abs(e.clientX - g.x0) < 8) return;
      g.on = true; try { nav.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ }
      box = measure();
      tip = nav.querySelector(':scope > .nav-tip');
      if (!tip) { tip = document.createElement('span'); tip.className = 'nav-tip'; tip.setAttribute('aria-hidden', 'true'); nav.append(tip); }
      /* a new drag starts clean: no leftover leaving, and the tag put straight over the tab before it rises */
      tip.getAnimations({ subtree: true }).forEach(a => a.cancel());
      tip.replaceChildren(); tip.classList.add('jump'); tip._tx = NaN;
      /* every tab's name is measured now, all at once: measured as each comes up, each would have the page lay itself
         out again in the middle of a frame */
      const bs = cs.map(c => { const b = document.createElement('b'); b.textContent = name(c); return b; });
      tip.append(...bs); wide = new Map(bs.map(b => [b.textContent, b.offsetWidth])); tip.replaceChildren();
      f = at(e.clientX); g.last = Math.round(f); light(g.last); say(name(cs[g.last]), true); paint();
      void tip.offsetWidth; tip.classList.remove('jump');
      nav.classList.add('drag', 'mag'); rise(); buzz(6);
    }
    /* the dock can redraw under the finger (a refresh): find the tabs again */
    if (!cs[0].isConnected) { cs = cells(); box = measure(); }
    f = at(e.clientX);
    const k = Math.round(f);
    if (k !== g.last) { g.last = k; light(k); say(name(cs[k])); buzz(6); }
    paint(); run();
  });
  const end = cancel => e => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null; if (!s.on) return;
    const k = Math.round(f), cell = cs[k];
    cs.forEach(c => c.classList.remove('hot'));
    nav.classList.remove('drag'); if (tip) sink();
    /* the swell settles back, and the tap a drag ends with isn't a tap */
    run();
    swallowUntil = performance.now() + 450;
    if (!cancel && cell && !cell.classList.contains('on')) { bounce(cell); onPick(cell); }
  };
  nav.addEventListener('pointerup', end(false));
  nav.addEventListener('pointercancel', end(true));
  nav.addEventListener('click', e => { if (performance.now() < swallowUntil && !e.target.closest('.nav-train')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  /* a plain tap on another tab hops it too */
  nav.addEventListener('click', e => { const c = e.target.closest('.nav-i'); if (c && !c.classList.contains('on') && enabled()) bounce(c); });
}
