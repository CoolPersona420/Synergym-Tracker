/* The dock's gestures (phone). The tabs are icons over the page with one capsule under the tab you're on.
   - Tap a tab: the capsule springs to it.
   - Press one: its name rises out of the icon.
   - Slide along them: the capsule goes with your finger, the icons under it swell a little and part, and the page
     changes with it once you rest on a tab; letting go opens the one you're on at once. A light tick marks each tab.
   - Hold one: the glass under it opens into a menu of what you most likely want from it (holdmenu.js). Keep the finger
     down, slide onto a line and let go to pick it, or let go and tap.
   The + beside the tabs is not part of this. The tabs and the capsule only ever move by transform (style.css, "the
   dock"), so nothing is laid out again while a finger moves. */
import { capAt, lensCopies, lensLift, lensFollow } from './docklens.js';
const MAG = .3;      /* the tab under the finger grows to 1.3× */
const REACH = 1.75;  /* how far the swell spreads each side, in tabs */
const ROOM = 30;     /* px: the icon size the tabs part to make room for */
const SEEN = 1.3;    /* and how far off a tab can be, in tabs, and still show in the glass */
const EDGE = 14;     /* px: the furthest the end tabs part outward (the + sits just past the last one) */
const NAME = 170, HOLD = 440, REST = 130; /* ms: a press shows the name, a hold opens the menu, a rest while sliding turns the page */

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

/* where the capsule is for a finger at f: over a tab it holds on, between two it lets go and runs across */
export const cling = f => { const k = Math.round(f), e = f - k; return k + Math.sign(e) * 2 * e * e; };

/* the capsule goes d tabs over (style.css moves it): it stretches the way it runs, more the further it goes, and
   settles as it lands. As glass it lifts too, and is a lens on the way (docklens.js) */
export function flow(nav, d) {
  const k = Math.min(3, Math.abs(d)), s = nav.querySelector('.dock-c s'); if (!k || !s || !s.animate) return;
  const up = lensLift(nav), of = (x, y) => `scale(${x.toFixed(2)},${y.toFixed(2)})`;
  s.animate([{ transform: of(1, 1), easing: 'cubic-bezier(.3,0,.5,1)' }, { transform: up ? of(1.05 + .06 * k, 1 - .025 * k) : of(1.1 + .09 * k, .96 - .03 * k), offset: .26, easing: 'cubic-bezier(.4,0,.3,1)' },
    { transform: of(.97, 1.03), offset: .66, easing: 'ease-in-out' }, { transform: of(1, 1) }], { duration: 520 });
}

/* the system's own easing for things settling into place (liquid.js): quick, then easing in, never past */
const E_OUT = 'cubic-bezier(.2,.8,.2,1)', E_IN = 'cubic-bezier(.4,0,.6,1)';

/* onPick(tab): open it. onSlide(tab, first): open it while the finger is still down (null: don't). menu: what
   holding a tab opens (holdmenu.js). changing: whether a page change is running */
export function dockDrag(nav, { enabled = () => true, onPick, onSlide = null, menu = null, buzz = () => {}, calm = () => false, changing = () => false }) {
  let g = null, dropUntil = 0, amt = 0, raf = 0, f = 0, cs = [], box = null, tip = null;
  const cells = () => [...nav.querySelectorAll('.nav-i')].filter(c => c.offsetWidth > 0);
  const openAt = () => cs.findIndex(t => t.classList.contains('on'));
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
    tip.style.width = b.offsetWidth + 'px';
    const soft = !fresh && !calm() && b.animate;
    if (old) {
      if (!soft) old.remove();
      else { old.classList.add('out'); old.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(3px)' }], { duration: 120, easing: E_IN, fill: 'forwards' }).onfinish = () => old.remove(); }
    }
    if (soft) b.animate([{ opacity: 0, filter: 'blur(3px)', transform: 'translateY(3px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: 220, delay: 40, easing: E_OUT, fill: 'backwards' });
  };
  /* it rises out of the icon, growing, and goes back down into it when the finger lifts */
  const AWAY = [{ opacity: 0, transform: 'translateY(20px) scale(.4)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }];
  const rise = k => {
    box = measure();
    tip = nav.querySelector(':scope > .nav-tip');
    if (!tip) { tip = document.createElement('span'); tip.className = 'nav-tip'; tip.setAttribute('aria-hidden', 'true'); nav.append(tip); }
    /* it starts clean: no leftover leaving, and put straight over the tab before it rises */
    tip.getAnimations({ subtree: true }).forEach(a => a.cancel());
    tip.replaceChildren(); tip.classList.add('jump');
    say(name(cs[k]), true); tip.style.setProperty('--tx', (box.mid[k] - box.nl).toFixed(1) + 'px');
    void tip.offsetWidth; tip.classList.remove('jump'); nav.classList.add('named');
    if (!calm() && tip.animate) tip.animate(AWAY, { duration: 300, easing: E_OUT });
  };
  const sink = () => {
    if (!nav.classList.contains('named')) return; nav.classList.remove('named');
    if (!calm() && tip && tip.animate) tip.animate([...AWAY].reverse(), { duration: 200, easing: E_IN });
  };

  const paint = () => {
    if (!cs.length || !box) return;
    const { s, x } = magnify(cs.length, f, amt), k = Math.round(f);
    cs.forEach((c, i) => { const t = `translateX(${x[i].toFixed(1)}px) scale(${s[i].toFixed(3)})`; if (c.style.transform !== t) c.style.transform = t; if (Math.abs(i - f) < SEEN) lensFollow(nav, i, x[i], s[i]); });
    if (g && g.on) capAt(nav, (cling(f) + x[k] / box.w).toFixed(3));
    if (tip) tip.style.setProperty('--tx', (box.mid[k] - box.nl + x[k]).toFixed(1) + 'px');
  };
  const clear = () => {
    cancelAnimationFrame(raf); raf = 0; amt = 0;
    cs.forEach((c, i) => { c.style.transform = ''; lensFollow(nav, i); });
    nav.classList.remove('mag');
  };
  /* the swell eases toward 1 while sliding and back to 0 after. Time comes only from the frames' own stamps (the
     first frame counts as one at 60 Hz): mixed with performance.now(), a frame's stamp can be the earlier of the two.
     A finger moving asks for a frame; one that rests costs nothing */
  let t0 = null;
  const run = () => {
    if (raf) return;
    raf = requestAnimationFrame(now => {
      raf = 0;
      const goal = g && g.on ? 1 : 0;
      amt = calm() ? goal : settle(amt, goal, t0 == null ? 16 : now - t0); t0 = now;
      paint();
      if (!goal && !amt) { t0 = null; clear(); } else if (amt !== goal) run(); else t0 = null;
    });
  };
  /* a tab you open is lifted a little as the capsule comes in under it, and floats back down: in the glass too */
  const HOP = [{ translate: '0 0', easing: 'cubic-bezier(.3,0,.3,1)' }, { translate: '0 -5px', offset: .36, easing: 'cubic-bezier(.4,0,.3,1)' }, { translate: '0 1px', offset: .74, easing: 'ease-in-out' }, { translate: '0 0' }];
  const bounce = c => {
    const svg = c.querySelector('svg'); if (!svg || calm() || !svg.animate) return;
    for (const e of [svg, ...lensCopies(nav, cells().indexOf(c))]) e.animate(HOP, { duration: 520 });
  };
  const keep = () => { try { nav.setPointerCapture(g.id); } catch { /* the pointer is gone */ } };
  /* resting on a tab while sliding turns the page to it: really resting, since drawing a page takes a moment, and one
     drawn under a moving finger would hold it up. g.sent: the last tab it was turned to */
  const rest = (k, x) => {
    clearTimeout(g.rest); g.rx = x; if (!onSlide) return;
    g.rest = setTimeout(() => { if (!g || !g.on || k === (g.sent ?? openAt())) return; const first = g.sent == null; g.sent = k; onSlide(cs[k], first); }, REST);
  };
  const hold = k => { sink(); g.menu = true; keep(); menu.show(cs[k]); };

  nav.addEventListener('pointerdown', e => {
    if (g || e.button !== 0 || !enabled() || e.target.closest('.nav-train,.mini')) return;
    const c = cells(); if (c.length < 2) return;
    /* a menu is open: a press on another tab brings its menu instead */
    if (menu?.open) { const tab = e.target.closest('.nav-i'); if (!tab) return; cs = c; g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, menu: true }; keep(); menu.show(tab); return; }
    /* a new press while the last swell is still settling starts clean */
    if (amt) clear();
    cs = c; g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, last: -1, t: 0, rest: 0, sent: null, menu: false, far: false };
    const k = cs.indexOf(e.target.closest('.nav-i')); if (k < 0) return;
    g.t = setTimeout(() => { rise(k); if (menu) { menu.charge(cs[k]); g.t = setTimeout(hold, HOLD - NAME, k); } }, NAME);
  });
  nav.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    /* its menu is open and the finger still down: the line under it lights up */
    if (g.menu) { if (g.far || Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 8) { g.far = true; menu.track(e.clientX, e.clientY); } return; }
    if (!g.on) {
      if (Math.abs(e.clientX - g.x0) < 8) { if (Math.abs(e.clientY - g.y0) > 14) { clearTimeout(g.t); sink(); menu?.uncharge(); } return; }
      clearTimeout(g.t); menu?.uncharge(); g.on = true; keep();
      /* the tabs hold their places while a finger is on them, whichever page it turns to (style.css: --sp) */
      const sp = getComputedStyle(nav).getPropertyValue('--sp').trim(); nav.style.setProperty('--sp', sp); nav.classList.toggle('wide', sp !== '0px');
      box = measure(); f = at(e.clientX); g.last = Math.round(f); light(g.last);
      if (nav.classList.contains('named')) say(name(cs[g.last])); else rise(g.last);
      nav.classList.add('drag', 'mag'); lensLift(nav, true); buzz(6); rest(g.last, e.clientX);
    }
    /* the dock can redraw under the finger (a refresh): find the tabs again */
    if (!cs[0].isConnected) { cs = cells(); box = measure(); }
    f = at(e.clientX);
    const k = Math.round(f);
    if (k !== g.last) { g.last = k; light(k); say(name(cs[k])); buzz(6); rest(k, e.clientX); }
    else if (Math.abs(e.clientX - g.rx) > 3) rest(k, e.clientX);
    run();
  });
  const end = cancel => e => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null; clearTimeout(s.t); clearTimeout(s.rest); sink(); if (!s.menu) menu?.uncharge();
    /* the click a slide or a hold ends with isn't a tap, wherever it lands: a finger's lands on what is under it by
       then, which after a hold is the shade behind the menu, and that would close it again */
    if (s.on || s.menu) dropUntil = performance.now() + 450;
    if (s.menu) { if (cancel) menu.hide(); else if (s.far) menu.lift(e.clientX, e.clientY); return; }
    if (!s.on) return;
    const k = Math.round(f), cell = cs[k], here = s.sent ?? openAt(), go = !cancel && cell && k !== here;
    cs.forEach(c => c.classList.remove('hot'));
    nav.classList.remove('drag', 'wide'); nav.style.removeProperty('--sp'); lensLift(nav);
    /* the capsule settles on the tab let go on, or back on the one that is open; the swell settles back */
    capAt(nav, go ? k : Math.max(0, here));
    run();
    if (go) { bounce(cell); onPick(cell, s.sent != null); }
  };
  nav.addEventListener('pointerup', end(false));
  nav.addEventListener('pointercancel', end(true));
  addEventListener('click', e => { if (e.isTrusted && performance.now() < dropUntil) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  /* a page change is a picture laid over the page, dock and all, and it takes every touch until it ends: half a second
     in which quick taps from tab to tab were lost. A finger that lands on the dock meanwhile is handed to the button
     under it, and so is the rest of that touch */
  let lent = null;
  const on = (b, e) => { const r = b.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  const pass = e => lent.b.dispatchEvent(new PointerEvent(e.type, { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, button: e.button, buttons: e.buttons, clientX: e.clientX, clientY: e.clientY }));
  addEventListener('pointerdown', e => {
    /* a new press is a new tap, however soon after a slide */
    if (!e.isTrusted) return; lent = null; dropUntil = 0;
    if (e.button !== 0 || e.target !== document.documentElement || !changing()) return;
    const b = [...nav.querySelectorAll('.nav-i,.nav-train,.mini')].find(x => on(x, e) && getComputedStyle(x).pointerEvents !== 'none');
    if (b) { lent = { id: e.pointerId, b }; pass(e); }
  }, true);
  /* (heard after the dock's own listeners, which say whether it was a slide) */
  for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, e => {
    if (!lent || !e.isTrusted || e.pointerId !== lent.id) return;
    if (!nav.contains(e.target)) pass(e);
    if (t === 'pointermove') return;
    const { b } = lent; lent = null;
    /* its tap, unless it became a slide or a hold; the browser's own click for it is not a second one */
    if (t === 'pointerup' && performance.now() >= dropUntil && on(b, e)) b.click();
    dropUntil = performance.now() + 450;
  });
  /* a plain tap on another tab lifts it too */
  nav.addEventListener('click', e => { const c = e.target.closest('.nav-i'); if (c && !c.classList.contains('on') && enabled()) bounce(c); });
  /* a right-click, or the keyboard's menu key, does what holding does; the menu a phone would open never shows */
  nav.addEventListener('contextmenu', e => {
    const c = e.target.closest('.nav-i'); if (!c || !menu || !(g || enabled())) return; e.preventDefault();
    if (g) { if (!g.on && !g.menu) { clearTimeout(g.t); hold(cs.indexOf(c)); } } else menu.show(c, { focus: true });
  });
}
