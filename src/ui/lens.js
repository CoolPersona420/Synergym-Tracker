/* The glass in every switch: the thumb of an on/off switch (.toggle) and the pill of a segmented control (.seg, and the
   login's .auth-tabs). At rest a pill is pressed into its tray. Press it, slide it or tap across and it lifts: it grows
   a little past the tray, clears, and becomes a lens over what is really under it. The options' own words and the
   tray's edge are drawn again inside it, larger in the middle and squeezed in from beyond the rim, as through a thick
   lens, with a hair of warm and cool where they bend. Then it sets down. A switch's bead is always a lens, a little
   taller than its track: the track's outline is bent through it as it goes (bend). At rest style.css draws it, still.

   Drawn from copies of what's under it, not with backdrop-filter, so it bends the same in Safari (an iPhone's only
   engine), which can't bend a backdrop. A copy is a few words; it lives only while something moves.

   One spring carries it, whatever moves it: a tap, a finger, letting go, or the page being drawn again half way (the
   place, speed and lift are handed to the new control: lensAt). It stretches with its speed and never past its ends.
   With Reduce motion, less transparency or on a lite device none of this runs and the plain pill slides (style.css). */
import { LITE } from '../lib/env.js';
import { rgbaOf } from './liquid.js';

/* the bend, from the rim inwards: how wide each band is, and how far past the rim it reaches (px). The middle reaches
   less far than it is wide: it magnifies */
const BANDS = [[1.5, 9], [1.5, 6.6], [1.5, 4.4], [1.5, 2.4], [2, .8]], MID = -2.6;
const GROW = 5, BEAD = 5.4;                 /* how far a pill, and a switch's bead, swell past their resting place, all round */
const REST = .86;                           /* a bead at rest is up this much (style.css .tg-l is drawn at that) */
const RUN = { k: 560, c: 38 }, HELD = { k: 1500, c: 72 }, LIFT = { k: 620, c: 40 }, SET = { k: 420, c: 40 };
let off = () => true;
const live = new Map();
let raf = 0, t0 = 0;

export const lensOn = () => !LITE && !off();
export function initLens({ calm }) {
  let clear = false; try { clear = matchMedia('(prefers-reduced-transparency: reduce)').matches; } catch { /* older browsers */ }
  off = () => clear || calm();
  if (lensOn()) document.documentElement.classList.add('lens-on');
  /* a control that changes where it stands, with no redraw to hand its glass on (login's tabs, a switch in a panel) */
  document.addEventListener('click', e => {
    if (!lensOn() || !(e.target instanceof Element)) return;
    const c = e.target.closest('.toggle,.seg,.auth-tabs') || e.target.closest('button,label')?.querySelector('.toggle'); if (!c) return;
    const from = lensAt(c) || restOf(c);
    requestAnimationFrame(() => {
      const L = live.get(c), to = c.isConnected && restOf(c); if (!from || !to || (L && (L.held || (L.tx === to[0] && L.tw === to[1])))) return;
      if (!isTog(c)) { c.style.setProperty('--x', to[0] + 'px'); c.style.setProperty('--w', to[1] + 'px'); }
      lensRun(c, L ? lensAt(c) : from, to);
    });
  }, true);
}

const isTog = c => c.classList.contains('toggle');
/* where the glass rests for what the control shows now: [left, width], inside its border */
export function restOf(c, on = c.classList.contains('on')) {
  if (isTog(c)) { const pad = 3, w = parseFloat(getComputedStyle(c).getPropertyValue('--kw')) * rem() || c.clientHeight - 2 * pad; return [on ? c.clientWidth - pad - w : pad, w]; }
  const b = c.querySelector(':scope > button.on'); return b ? [b.offsetLeft, b.offsetWidth] : null;
}
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/* the colour really behind an element: its own and its parents' laid over each other until nothing shows through */
function behind(el) {
  const out = [0, 0, 0]; let left = 1;
  for (let e = el; e && left > .02; e = e.parentElement) {
    const c = rgbaOf(getComputedStyle(e).backgroundColor); if (!c || !c[3]) continue;
    for (let i = 0; i < 3; i++) out[i] += c[i] * c[3] * left;
    left *= 1 - c[3];
  }
  if (left > .02) { const c = rgbaOf(getComputedStyle(document.documentElement, '::after').backgroundColor) || [0, 0, 0]; for (let i = 0; i < 3; i++) out[i] += c[i] * left; }
  return `rgb(${out.map(Math.round).join(',')})`;
}

function make(c, [x, w]) {
  const tog = isTog(c), H = c.clientHeight, W = c.clientWidth, pad = c.classList.contains('auth-tabs') ? 4 : 3;
  const el = document.createElement('div'), L = { c, el, tog, H, W, h: H - 2 * pad, pad, x, w, tx: x, tw: w, v: 0, vw: 0, l: tog ? REST : 0, vl: 0, held: false, d0: 1 };
  el.className = 'lens'; el.setAttribute('aria-hidden', 'true');
  if (tog) { el.innerHTML = '<div class="lz-b"><i class="lz-v"></i></div>'; L.track = el.querySelector('.lz-v'); return L; }
  let scene = `<i class="lz-t" style="width:${W}px;height:${H}px;background:${behind(c)}"></i><i class="lz-p"></i>`;
  for (const b of c.querySelectorAll(':scope > button')) {
    if (!b.offsetWidth) continue;
    const s = getComputedStyle(b);
    scene += `<span class="lz-l${b.classList.contains('on') ? ' on' : ''}" style="left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px;font:${s.font.replace(/"/g, "'")};letter-spacing:${s.letterSpacing};gap:${s.columnGap === 'normal' ? 0 : s.columnGap}">${b.innerHTML}</span>`;
  }
  /* one disc on another, each inside the last by a band's width, the middle on top. Only the first
     has the card's colour behind it: drawn in each, it showed as a hairline round every one */
  const out = behind(c.parentElement), disc = (a, e) => `<div class="lz-r" style="inset:${a}px${a ? '' : `;background:${out}`}"><div class="lz-s${e ? ' lz-e' : ''}">${scene}</div></div>`;
  let a = 0; el.innerHTML = `<div class="lz-b">${BANDS.map(([w]) => { const h = disc(a, true); a += w; return h; }).join('')}${disc(a, false)}</div>`;
  L.rings = [...el.querySelectorAll('.lz-s')]; L.mid = L.rings.pop();
  return L;
}

/* take up the glass of a control: from where it lies, or where a finger or a redraw left it */
function take(c, from) {
  let L = live.get(c); if (L) return L;
  const at = from || restOf(c); if (!at) return null;
  L = make(c, at); if (from && from.length > 2) { L.l = from[2]; L.v = from[3] || 0; }
  live.set(c, L); c.append(L.el); c.classList.add('lz'); draw(L); go();
  return L;
}
/* a finger is on it: it lifts and stays up until dropped */
export function lensHold(c) { if (!lensOn()) return false; const L = take(c); if (!L) return false; L.held = true; go(); return true; }
/* the finger is here: the glass is drawn along to it */
export function lensTo(c, x, w) { const L = live.get(c); if (!L) return; L.tx = x; if (w) L.tw = w; go(); }
/* let go: it runs home to what the control shows and sets down */
export function lensDrop(c) { const L = live.get(c); if (!L) return; L.held = false; const r = restOf(c); if (r) aim(L, r); go(); }
/* across from one place to another, lifting on the way */
export function lensRun(c, from, to) {
  if (!lensOn() || !from || !to || (from[0] === to[0] && from[1] === to[1] && !(from[2] > .02))) return false;
  const L = take(c, from); if (!L) return false;
  L.held = false; aim(L, to); go(); return true;
}
const aim = (L, [x, w]) => { L.tx = x; L.tw = w; L.d0 = Math.max(1, Math.abs(x - L.x)); };
/* where a control's glass is this moment, for the control that takes its place: [left, width, lift, speed] */
export const lensAt = c => { const L = live.get(c); return L ? [L.x, L.w, L.l, L.v] : null; };

function go() { if (!raf) { t0 = 0; raf = requestAnimationFrame(tick); } }
const pull = (p, v, to, s, dt) => { v += (-s.k * (p - to) - s.c * v) * dt; return [p + v * dt, v]; };
function tick(t) {
  const dt = t0 ? Math.min(.032, Math.max(.004, (t - t0) / 1000)) : .016; t0 = t; raf = 0;
  for (const [c, L] of live) {
    if (!c.isConnected) { live.delete(c); continue; }
    const rest = L.tog ? REST : 0;
    for (let i = 0; i < 4; i++) {
      const s = L.held ? HELD : RUN, h = dt / 4;
      [L.x, L.v] = pull(L.x, L.v, L.tx, s, h); [L.w, L.vw] = pull(L.w, L.vw, L.tw, s, h);
      /* up while held or with a way to go; down for the last third of the way */
      const up = L.held || (Math.abs(L.tx - L.x) > Math.min(26, L.d0 * .34)) ? 1 : rest;
      [L.l, L.vl] = pull(L.l, L.vl, up, up === 1 ? LIFT : SET, h);
    }
    if (!L.held && Math.abs(L.x - L.tx) < .3 && Math.abs(L.v) < 6 && Math.abs(L.w - L.tw) < .4 && Math.abs(L.l - rest) < .02) { live.delete(c); L.el.remove(); c.classList.remove('lz'); continue; }
    draw(L); go();
  }
}
const f1 = n => n.toFixed(2);
/* the track as seen through the bead: its outline, each point moved out along its ray from the middle. A thick bead
   spreads what lies near its rim, so the track flares where it leaves the glass. (.tg-t: 5px in from the top and foot,
   1px from the ends) */
function bend(L, x, y, w, h, cx, cy, l) {
  const a = w / 2, b = h / 2, k = .34 * Math.min(1, l), X0 = 1, X1 = L.W - 1, Y0 = 5, Y1 = L.H - 5, R = (Y1 - Y0) / 2, my = L.H / 2, P = [];
  for (let p = X0 + R; p <= X1 - R; p += 1.6) P.push([p, Y0]);
  for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + Math.PI * i / 10; P.push([X1 - R + R * Math.cos(t), my + R * Math.sin(t)]); }
  for (let p = X1 - R; p >= X0 + R; p -= 1.6) P.push([p, Y1]);
  for (let i = 0; i <= 10; i++) { const t = Math.PI / 2 + Math.PI * i / 10; P.push([X0 + R + R * Math.cos(t), my + R * Math.sin(t)]); }
  /* how far out a point is, 0 in the middle and 1 on the rim, in a pill of the bead's shape */
  const out = (dx, dy) => { let lo = 0, hi = 4; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (Math.hypot(Math.max(0, Math.abs(dx) / m - (a - b)), dy / m) > b) lo = m; else hi = m; } return (lo + hi) / 2; };
  L.track.style.clipPath = `polygon(${P.map(([px, py]) => {
    const dx = px - cx, dy = py - cy, r = out(dx, dy); let q = r; for (let i = 0; i < 5; i++) q = r / (1 - k * Math.min(1.15, q) ** 3);
    const m = r > .01 ? q / r : 1; return `${f1(a + dx * m)}px ${f1(b + dy * m)}px`; }).join(',')})`;
}
function draw(L) {
  const l = Math.max(0, Math.min(1.08, L.l)), g = (L.tog ? BEAD : GROW) * l, fast = Math.min(1, Math.abs(L.v) / 1500);
  /* its speed draws it out along the way and thins it, its volume kept */
  const w = L.w + 2 * g + fast * 9, h = L.h + 2 * g - fast * 3.5, lo = L.pad - g - 5, hi = L.W - L.pad + g + 5 - w;
  const x = Math.max(lo, Math.min(hi, L.x - g - fast * (L.v > 0 ? 6 : 3))), y = (L.H - h) / 2, cx = x + w / 2, cy = y + h / 2, s = L.el.style;
  s.width = f1(w) + 'px'; s.height = f1(h) + 'px'; s.transform = `translate3d(${f1(x)}px,${f1(y)}px,0)`; s.setProperty('--l', f1(Math.min(1, l)));
  /* its glint runs round the rim as it goes across */
  s.setProperty('--fa', f1(285 + 150 * (cx / L.W)) + 'deg');
  if (L.tog) { bend(L, x, y, w, h, cx, cy, l); return; }
  const at = (el, a, r) => { r *= l; el.style.transformOrigin = `${f1(cx)}px ${f1(cy)}px`; el.style.transform = `translate(${f1(-x - a)}px,${f1(-y - a)}px) scale(${(w / 2 / (w / 2 + r)).toFixed(4)},${(h / 2 / (h / 2 + r)).toFixed(4)})`; };
  let a = 0; L.rings.forEach((r, i) => { at(r, a, BANDS[i][1]); a += BANDS[i][0]; }); at(L.mid, a, MID);
}
