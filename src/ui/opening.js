/* Opening the app. The emblem of the tier you've earned comes together (badge.js forge), then everything on this screen
   turns into something on Home, so nothing just vanishes: the emblem leaps up and becomes the badge, a drop of its light
   falls and becomes the + button, and the dock and the page follow from there. It is always your own tier's: up a tier it
   gets fancier, down a tier it doesn't. In full the first time the app opens in a day; after that a short one, only the
   wolf. A tap skips it. If the app isn't ready by the end the drop beats until it is, for three seconds at most.
   Phones only, never with Reduce Motion (public/theme.js puts up the empty cover from the first frame). */
import { reduced, LITE } from '../lib/env.js';
import { medalHTML, forge, player, mountTierDefs, DARK, TEAR } from './badge.js';
import { TIERS } from '../lib/tier.js';

export const OP = { el: null };
const hooks = { enter: () => {} };
export const setOpeningHooks = h => Object.assign(hooks, h);

/* what the next opening needs to know before anything has loaded: your tier when Home was last drawn, and the last day
   it played in full (theme.js reads it too) */
const KEY = 'sg-open', day = () => new Date().toDateString();
const read = () => { try { const [t, d] = (localStorage.getItem(KEY) || '').split('|'); return { t: /^[0-5]$/.test(t) ? +t : null, d: d || '' }; } catch { return { t: null, d: '' }; } };
const save = (t, d) => { try { localStorage.setItem(KEY, `${t ?? ''}|${d}`); } catch { /* storage blocked: always the short one */ } };
export function openingTier(t) { const was = read(); if (was.t !== t) save(t, was.d); }

const OUT = 'cubic-bezier(.22,1,.36,1)', FLY = 540, FALL = 380;
const mid = el => { const b = el?.getBoundingClientRect(); return b && b.width ? [b.left + b.width / 2, b.top + b.height / 2, b.width] : null; };

/* t: the tier (null: not known yet, so just the wolf); full: the whole scene; home: it may land on Home's badge */
function play(t, { full, home, ready }) {
  const pre = document.getElementById('opening'), el = pre || document.createElement('div'), list = [], mv = player(list);
  const v = t ?? 1, W = innerWidth, H = innerHeight, B = Math.min(284, W * .74, H * .4), cx = Math.round(W / 2), top = Math.round(H * .41 - B / 2);
  full = full || v === 0;
  /* VI's own scene, and V's and VI's colour filling the screen */
  const lit = full && v > 3, last = full && v === 5, chin = top + B * (v < 2 ? .89 : full ? .985 : .755), low = v < 2 || !full ? chin + 26 : top + B + 16;
  const u = W * .27, cover = lit ? Math.hypot(W, H * 1.25) / (B * .82) * 1.12 : 0;
  el.id = 'opening'; el.className = lit ? `lit t${v + 1}` : ''; el.setAttribute('aria-hidden', 'true');
  if (full && v > 3) el.style.setProperty('--bead', v === 4 ? '#fff' : '#F3CF7A');
  el.innerHTML = `<div class="op-bg"></div>${last ? `<div class="op-dark"></div><div class="op-claw" style="--u:${u}px;--h:${Math.hypot(W, H) * 1.1}px"><b></b><b></b><b></b><i></i><i></i><i></i></div>` : ''}`
    + `<div class="op-x op-fly" style="left:${cx - B / 2}px;top:${top}px;width:${B}px;height:${B}px"><div class="op-y">${medalHTML(v, { lite: LITE })}</div></div>`
    + `<div class="op-word" style="top:${low}px">${[...'SYNERGYM'].map(c => `<i><u>${c}</u></i>`).join('')}</div>${t == null ? '' : `<div class="op-tier" style="top:${low + 50}px"><span>Tier ${TIERS[t]}</span></div>`}`
    + `<div class="op-x op-drop" style="left:${cx - 6}px;top:${chin - 3}px"><div class="op-y"><b class="op-bead"></b><b class="op-bead"></b></div></div>`;
  mountTierDefs(); if (!pre) document.body.appendChild(el);
  const q = s => el.querySelector(s), m = q('.medal'), HIT = last ? TEAR + 230 : 300;
  const op = OP.el === el ? OP : Object.assign(OP, { el });
  Object.assign(op, { list, mv, ready: !!ready, whole: false, left: false, home, lit, last, full, v, B, cx, cy: top + B / 2, chin, cover, W, H });

  /* VI starts in the dark: three claw marks rip down it, then tear open until only red is left */
  if (last) {
    const wide = (W * .457 + H * .21 - u) / u * 2 + .3, claw = q('.op-claw');
    claw.querySelectorAll('i').forEach((e, i) => mv(e, [{ transform: 'scale(.3,0)' }, { transform: 'none' }], DARK + [30, 0, 50][i], 120, { easing: 'cubic-bezier(.3,0,.2,1)' }));
    claw.querySelectorAll('b').forEach((e, i) => mv(e, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${wide})` }], TEAR + 30 + [20, 0, 38][i], 175, { easing: 'cubic-bezier(.65,0,.45,1)' }));
    for (const s of ['.op-dark', '.op-claw']) mv(q(s), [{ opacity: 1 }, { opacity: 0 }], TEAR + 250, 1, { fill: 'forwards' });
  }
  let end;
  if (full) end = forge(m, v, mv, { flood: cover }) + (last ? 20 : v > 2 ? 60 : 20);
  else {
    /* the short one: the wolf alone; its emblem opens round it on the way up (leave) */
    const PART = '.md-part,.md-wave,.md-spark,.md-wolf';
    m.querySelectorAll(v > 1 ? PART : '.md-wave,.md-spark').forEach(e => mv(e, [{ opacity: 0 }, { opacity: 0 }], 0, 1));
    forge(m, 1, (e, ...a) => v > 1 && e?.matches(PART) ? null : mv(e, ...a)); end = 580;
  }
  const word = v === 0 ? 200 : last ? HIT + 240 : lit ? HIT + 190 : HIT;
  el.querySelectorAll('.op-word i').forEach((e, i) => mv(e, [{ transform: 'translateY(110%)' }, { transform: 'none' }], word + Math.abs(i - 3.5) * 26, 420, { easing: OUT }));
  mv(q('.op-tier span'), [{ transform: 'translateY(110%)' }, { transform: 'none' }], word + 150, 420, { easing: OUT });
  mv(q('.op-drop'), [{ opacity: 0 }, { opacity: 1 }], HIT + 229, 1);
  for (const b of el.querySelectorAll('.op-bead')) mv(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], HIT + 230, 240, { easing: 'ease-out', fill: 'backwards' });
  if (lit) mv(q('.op-bg'), [{ opacity: 1 }, { opacity: 0 }], HIT + 350, 1);
  /* counted by an animation, not a timer: it starts with the first frame on screen, however busy the app is */
  mv(el, [{ visibility: 'visible' }, { visibility: 'visible' }], 0, end, { fill: 'none' }).onfinish = () => {
    if (OP.el !== el || OP.left) return; OP.whole = true;
    if (OP.ready) return leave();
    OP.beat = mv(q('.op-drop .op-y'), [{ transform: 'none' }, { transform: 'scale(1.5)', offset: .3 }, { transform: 'none' }], 0, 760, { iterations: Infinity, easing: 'ease-in-out', fill: 'none' });
  };
  el.onpointerdown = e => {
    e.preventDefault(); e.stopPropagation(); if (OP.ready) skip(); else OP.skip = true;
    /* the tap is the opening's: the click it ends in never reaches what's under it */
    const eat = c => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', eat, true);
    addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', eat, true), 60), { capture: true, once: true });
    addEventListener('pointercancel', () => removeEventListener('click', eat, true), { capture: true, once: true });
  };
}

/* the end: every part goes where it belongs */
function leave() {
  const { el, mv, v, B, cx, cy, chin, lit, last, full } = OP, q = s => el.querySelector(s); if (OP.left) return; OP.left = true;
  OP.beat?.cancel(); el.classList.add('go');
  const badge = OP.home ? document.querySelector('#view .hero-tier .badge-art') : null, to = mid(badge), ring = document.querySelector('#nav:not([hidden]) .nav-train .ring'), fab = mid(ring);
  el.querySelectorAll('.op-word i u').forEach((e, i) => mv(e, [{ opacity: 1 }, { opacity: 0 }], Math.abs(i - 3.5) * 14, 150));
  mv(q('.op-tier'), [{ opacity: 1 }, { opacity: 0 }], 0, 140);
  if (to) {
    const [bx, by, bw] = to, fly = q('.op-fly');
    mv(fly, [{ transform: 'none' }, { transform: `translateX(${bx - cx}px)` }], 90, FLY - 90, { easing: 'cubic-bezier(.45,0,.25,1)' });
    mv(fly.firstElementChild, [{ transform: 'none', easing: 'ease-out' }, { transform: 'translateY(12px) scale(.95)', offset: .2, easing: 'cubic-bezier(.5,0,.15,1)' }, { transform: `translateY(${by - cy}px) scale(${bw / B})` }], 0, FLY);
    if (!full && v > 1) {
      el.querySelectorAll('.md-part').forEach(e => { const w = e.matches('.md-l') ? -1 : e.matches('.md-r') ? 1 : 0; mv(e, [{ opacity: 0, transform: `rotate(${w * 80}deg) scale(.3)` }, { opacity: 1, offset: .3 }, { opacity: 1, transform: 'none' }], 40 + (w ? 90 : 0), 400, { easing: 'cubic-bezier(.3,0,.2,1)' }); });
      mv(q('.md-wolf'), [{ opacity: 0 }, { opacity: 1 }], 90, 130);
    }
    /* a flooded screen closes into it like an iris */
    if (lit) {
      if (last) mv(q('.md-rays'), [{ opacity: .8 }, { opacity: 0 }], 0, 200, { fill: 'forwards' });
      mv(q('.md-flood'), [{ opacity: 1, transform: `scale(${OP.cover})` }, { opacity: 1, transform: 'scale(.5)', offset: .98 }, { opacity: 0, transform: 'scale(.5)' }], 90, FLY - 110, { easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    } else mv(q('.op-bg'), [{ opacity: 1 }, { opacity: 0 }], 40, 280, { easing: 'ease-out' });
    /* the badge itself takes over (these end by themselves, on the page) */
    const own = { fill: 'backwards' };
    badge.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLY - 8, ...own });
    badge.animate([{ transform: 'none' }, { transform: 'scale(1.16)', offset: .3 }, { transform: 'none' }], { delay: FLY, duration: 420, easing: 'ease-out' });
    badge.nextElementSibling?.animate([{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], { delay: FLY + 40, duration: 300, easing: OUT, ...own });
  } else {
    /* nowhere to land (signing in, a workout still open, another tier's opening): it comes at you and is gone */
    mv(q('.op-fly .op-y'), [{ transform: 'none' }, { transform: 'scale(1.35)' }], 0, 420, { easing: 'cubic-bezier(.6,0,.4,1)' });
    mv(el, [{ opacity: 1 }, { opacity: 0 }], 60, 360, { easing: 'ease-in-out' });
  }
  if (fab && !document.body.matches('.no-nav,.has-mini')) {
    /* the drop falls and swells into the + button; the dock follows from there */
    const dx = fab[0] - cx, dy = fab[1] - (chin + 3), deg = -Math.atan2(dx, dy) * 57.3, own = { fill: 'backwards' };
    mv(q('.op-drop'), [{ transform: 'none' }, { transform: `translateX(${dx}px)` }], 0, FALL, { easing: 'cubic-bezier(.35,0,.75,.75)' });
    mv(q('.op-drop .op-y'), [{ transform: 'none' }, { transform: `translateY(${dy}px)` }], 0, FALL, { easing: 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' });
    for (const b of el.querySelectorAll('.op-bead')) mv(b, [{ transform: `rotate(${deg}deg)` }, { transform: `rotate(${deg}deg) scale(.8,1.7)`, offset: .75 }, { transform: `rotate(${deg}deg)` }], 0, FALL, { fill: 'forwards' });
    mv(q('.op-bead + .op-bead'), [{ opacity: 1 }, { opacity: 0 }], FALL * .7, FALL * .3); mv(q('.op-drop'), [{ opacity: 1 }, { opacity: 0 }], FALL, 1, { fill: 'forwards' });
    ring.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FALL - 8, ...own });
    ring.animate([{ transform: 'scale(.22)' }, { transform: 'scale(1.16,1.04)', offset: .36 }, { transform: 'scale(.95,1.03)', offset: .66 }, { transform: 'none' }], { delay: FALL, duration: 460, easing: 'ease-out', ...own });
    if (matchMedia('(max-width:47.99rem)').matches) {
      const tabs = [...document.querySelectorAll('#nav > .nav-i')];
      tabs.forEach((e, i) => e.animate([{ opacity: 0, transform: 'translate(18px,16px) scale(.6)' }, { opacity: 1, transform: 'none' }], { delay: FALL + 40 + (tabs.length - 1 - i) * 38, duration: 440, easing: 'cubic-bezier(.3,1.35,.5,1)', ...own }));
      document.querySelector('#nav > .dock-c')?.animate([{ opacity: 0 }, { opacity: 1 }], { delay: FALL + 190, duration: 260, ...own });
    }
  } else mv(q('.op-drop'), [{ opacity: 1 }, { opacity: 0 }], 0, 120);
  hooks.enter();
  mv(el, [{ visibility: 'visible' }, { visibility: 'visible' }], 0, to ? FLY : 430, { fill: 'none' }).onfinish = () => drop(el);
}
function drop(el) { if (OP.el !== el) return; for (const a of OP.list) a.cancel(); el.remove(); Object.assign(OP, { el: null, list: null, beat: null, skip: false }); }
/* tapped: straight to Home */
function skip() {
  const el = OP.el; if (!el || OP.left) return; OP.left = true; el.classList.add('go'); hooks.enter();
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = () => drop(el);
}
export function openDrop() { if (OP.el) { OP.left = true; drop(OP.el); } }

/* the app opens */
export function openIn() {
  if (OP.el) return;
  if (!matchMedia('(pointer:coarse)').matches || reduced) { document.getElementById('opening')?.remove(); return; }
  const { t, d } = read(), full = t != null && d !== day();
  document.documentElement.classList.add('qs'); if (full) save(t, day());
  play(t, { full, home: true });
  const el = OP.el; setTimeout(() => { if (OP.el !== el || OP.left) return; OP.ready = true; if (OP.whole) leave(); else if (document.hidden || OP.skip) skip(); }, 3000);
}
/* the first screen is drawn */
export function openOut() { if (!OP.el || OP.ready) return; OP.ready = true; if (OP.skip) skip(); else if (OP.whole) leave(); }
/* from the Consistency page: any tier you've reached, in full. Only your own lands on the badge */
export function openAgain(t, own) { if (OP.el || reduced) return; play(t, { full: true, home: own, ready: true }); }
