/* Liquid Glass: what floats over the page (the session bar, the mini player, the toast) is clear glass that bends what
   lies behind it at the rim (style.css, "Liquid Glass").

   The bending is an SVG displacement map run through backdrop-filter, which only Chromium does; there <html> gets
   .refract. It bends red a little more than green and blue a little less, as real glass does, so a sharp edge passing
   under the rim splits into a hair of warm and cool colour. Elsewhere (Safari, Firefox) the same glass is frosted a
   little more, with the same rims and the same light on them; on low-end devices (.lite) and for anyone who asks for
   less transparency it is solid.

   Each shape's glass is a layer a little larger than what shows (M px all round), clipped to the shape, so its rim
   can reach outward: what lies just beyond the edge is pulled in and squeezed into the rim, as through the edge of
   a thick lens. A map is drawn per size, and only again when that size changes.

   The light on the rims (initFringe, below) is one light for the whole screen: it follows the finger or the pointer
   and leans as the page scrolls, so the bright arc and its warm and cool ends travel along each rim, then rest. */
import { LITE } from '../lib/env.js';
import { rgbaOf } from './liquid.js';
import { eco, onEco } from '../lib/pace.js';

const NS = 'http://www.w3.org/2000/svg';
export const M = 12;            /* how far each glass layer reaches past its shape (style.css --lg-m) */
const BEZEL = 16, REACH = 11;   /* the rim's width, and how far out it looks at the very edge */
const SPLIT = .08;              /* how much more red bends than green, and how much less blue does */

let svg = null, ro = null;
const made = new Map();         /* filter id → the size its map was drawn for */

/* Chromium on a capable device, unless the person has asked for less transparency */
export function canRefract() {
  if (LITE) return false;
  try { if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return false; } catch { /* older browsers */ }
  return /Chrome\/\d+/.test(navigator.userAgent) && !/iPhone|iPad|iPod/.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)');
}

/* a displacement map: red is the x shift, green the y shift, 128 none */
function canvasMap(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (!g) return null;
  const im = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = fn(i + .5, j + .5), k = (j * w + i) * 4;
    im.data[k] = d ? Math.round(128 + d[0] * 127) : 128; im.data[k + 1] = d ? Math.round(128 + d[1] * 127) : 128; im.data[k + 2] = 128; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}

/* a rounded rect drawn inside a box W×H (inset by M): its rim reaches outward. Towards the edge it looks further
   out, always faster than the pixel itself moves, so nothing folds. */
export function rimShift(W, H, x, y, { r = null } = {}) {
  const x0 = M, x1 = W - M, y0 = M, y1 = H - M, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
  const rr = Math.min(r ?? hh, hh, hw), px = x - cx, py = y - cy, qx = Math.abs(px) - (hw - rr), qy = Math.abs(py) - (hh - rr);
  const d = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr);
  /* a pixel or two past the edge bends as the edge does, so the rim meets it cleanly */
  if (d < -2 || d > BEZEL) return null;
  let nx = 0, ny = 0;
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
  else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
  const u = Math.min(1, 1 - d / BEZEL) ** 2;
  return [nx * u, ny * u];
}

/* the filter: a neutral map under the drawn one, so nothing outside it moves */
const urls = new Map();         /* size → its drawn map, so a shape back at a size it had before is not drawn again */
function filter(id, W, H, key, draw, reach) {
  if (made.get(id) === key) return;
  let url = urls.get(key);
  if (!url) { url = canvasMap(W, H, draw); if (!url) return; if (urls.size > 11) urls.delete(urls.keys().next().value); urls.set(key, url); }
  made.set(id, key);
  let f = svg.querySelector('#' + id); if (f) f.remove();
  f = document.createElementNS(NS, 'filter');
  for (const [k, v] of Object.entries({ id, x: -W, y: -H, width: 3 * W, height: 3 * H, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }))
    f.setAttribute(k, v);
  f.innerHTML = `<feFlood flood-color="rgb(128,128,128)" result="n"/><feImage href="${url}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="i"/>`
    + '<feComposite in="i" in2="n" operator="over" result="m"/>'
    /* each colour through its own bend, then put back together */
    + [['r', 1 + SPLIT, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0'], ['g', 1, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0'], ['b', 1 - SPLIT, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0']].map(([c, k, keep]) =>
      `<feDisplacementMap in="SourceGraphic" in2="m" scale="${(reach * 2 * k).toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${keep} 0 0 0 1 0" result="${c}"/>`).join('')
    + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
  svg.appendChild(f);
}

/* draw (or redraw) the maps for whatever glass is on screen now. It runs when a glass shape is first laid out or
   changes size (the observer below, which the browser calls once the page is laid out, so measuring costs nothing);
   glassWatch() hands it newly drawn glass */
const SHAPES = [['#view .transport', 'lg-tr'], ['#toast', 'lg-to'], ['#nav > .mini', 'lg-mn']];
export function glassWatch() { if (svg && ro) for (const [sel] of SHAPES) { const el = document.querySelector(sel); if (el) ro.observe(el); } }
function glassRefresh() {
  for (const [sel, id] of SHAPES) {
    const el = document.querySelector(sel);
    if (!el || !el.offsetWidth) continue;
    const w = el.offsetWidth, h = el.offsetHeight, W = Math.round(w + 2 * M), H = Math.round(h + 2 * M);
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 999, h / 2);
    /* set only when it changes: setting it at all makes the page work its styles out again */
    if (el.style.getPropertyValue('--lg-r') !== r + 'px') el.style.setProperty('--lg-r', r + 'px');
    filter(id, W, H, `${W}x${H}r${Math.round(r)}`, (x, y) => rimShift(W, H, x, y, { r }), REACH);
    ro.observe(el);
  }
}

export function initGlass() {
  if (!canRefract()) return;
  document.documentElement.classList.add('refract');
  svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.id = 'lg-defs';
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.appendChild(svg);
  ro = new ResizeObserver(glassRefresh);
  const toast = document.getElementById('toast'); if (toast) ro.observe(toast);
  glassWatch();
}

/* ---------- what the glass picks up ----------
   Glass has no colour of its own: it shows what is beside it. Eight places round each piece (five along its top, three
   along its bottom) are looked up on the page as it is drawn: what is really beside it, on it or under it there, and
   its colour. The rim carries those colours at those places (style.css: --e0 to --e7), so a red button, a record or a
   chart's bar sliding past lights the edge it passes and moves along it. Plain surfaces give nothing. */
const SPOTS = [[0, -1], [.25, -1], [.5, -1], [.75, -1], [1, -1], [0, 1], [.5, 1], [1, 1]], OUT = 9;
const seen = new Map(), GLASSY = '#nav > .dock-c, #nav > .mini, #view .transport, #toast, .dock-veil, .lens, .sheet .scrim';
let paper = 0;
const lightOf = c => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;
/* an element's own colour, with how strongly it shows on glass (0 to 1): how vivid it is, and how far from the page */
function colourOf(el) {
  if (seen.has(el)) return seen.get(el);
  const s = getComputedStyle(el), svg = el instanceof SVGElement && el.tagName !== 'svg';
  if (s.visibility === 'hidden') return null;
  let c = null;
  for (const v of svg ? [s.fill, s.stroke] : [s.backgroundColor, el.dataset.glow != null ? s.color : '']) { const q = v && rgbaOf(v); if (q && q[3] > .4) { c = q; break; } }
  let out = null;
  if (c) { const vivid = (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) / 255, k = Math.min(.95, vivid * 1.35 + Math.max(0, Math.abs(lightOf(c) - paper) - .25) * .5);
    out = k > .1 ? `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${k.toFixed(2)})` : ''; }
  seen.set(el, out); return out;
}
const NONE = 'rgba(0,0,0,0)';
const faded = (c, k) => c.replace(/[\d.]+\)$/, a => (parseFloat(a) * k).toFixed(2) + ')');
/* Everything with a colour on the page, and on each piece of glass, noted down once the page has settled: [left, top,
   right, bottom, colour], in the order it is drawn. While the page moves, looking is then only sums; asking the browser
   what is at a point instead took most of a slow phone's time as it scrolled. Noted a few milliseconds at a time,
   between frames. */
let things = [], own = new Map(), noting = 0;
/* what was noted on each page, so that coming back to one the glass has its colours at once, and which page it is */
const kept = new Map();
let page = '';
const idle = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 300 }) : setTimeout(f, 16));
function note(hosts, done) {
  const id = ++noting, view = document.getElementById('view'); if (!view) return;
  const found = [], on = new Map(), jobs = [[view, found, true], ...hosts.map(h => { const l = []; on.set(h, l); return [h, l, false]; })];
  let job = null, walk = null;
  /* on the page: not the glass itself, nor what is on it, nor anything else that stays put as the page moves. On the
     dock's capsule, not the icons drawn in its lens (docklens.js) */
  const enter = e => (e.matches('.dz') || (job[2] && e !== view && (e.matches(GLASSY) || getComputedStyle(e).position === 'fixed')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  const some = () => {
    if (id !== noting) return;
    for (const t = performance.now(); performance.now() - t < 4;) {
      if (!walk) { job = jobs.shift(); if (!job) { things = found; own = on; kept.set(page, found); done(); return; } walk = document.createTreeWalker(job[0], NodeFilter.SHOW_ELEMENT, enter); }
      const e = walk.nextNode(); if (!e) { walk = null; continue; }
      const q = colourOf(e); if (q === null) continue;
      const b = e.getBoundingClientRect(), y = job[2] ? scrollY : 0;
      /* a chart's line is no block of colour: all that its box holds is the thin line */
      if ((b.width > 28 || b.height > 28) && e instanceof SVGElement && getComputedStyle(e).fill === 'none') continue;
      if (b.width > 3 && b.height > 3) job[1].push([b.left, b.top + y, b.right, b.bottom + y, q]);
    }
    idle(some);
  };
  idle(some);
}
const hit = (list, x, y) => { for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return b[4]; } return null; };
/* the first thing with a colour at a point: beside the glass, or (on) on it and then under it */
const at = (x, y, on) => (y <= 0 || y >= innerHeight ? '' : (on && hit(on, x, y)) ?? hit(things, x, y + scrollY) ?? '');
function lookAround(el, r) {
  const on = own.get(el) || [];
  return SPOTS.map(([fx, side]) => {
    const edge = side < 0 ? r.top : r.bottom, x = Math.max(1, Math.min(innerWidth - 2, r.left + r.width * fx)), xi = Math.max(r.left + 14, Math.min(r.right - 14, x));
    /* right beside it; else on it or under it, just inside the rim; else a little further off, fainter */
    let c = at(x, edge + side * OUT);
    if (!c) { c = at(xi, edge - side * 12, on); if (c) c = faded(c, .8); }
    if (!c && side < 0) { c = at(x, edge - 30); if (c) c = faded(c, .55); }
    return c || NONE;
  });
}
/* The colours are drawn on two layers (style.css, .gl): new ones go on the layer out of sight and the two change over by
   opacity alone, which costs a slow phone nothing. A redraw or a new message may have taken the layers away */
const shown = new WeakMap();
function put(el, colours) {
  let two = [...el.querySelectorAll(':scope > .gl')];
  if (two.length < 2) { two.forEach(e => e.remove()); two = [0, 1].map(() => el.appendChild(Object.assign(document.createElement('i'), { className: 'gl', ariaHidden: 'true' }))); shown.delete(el); }
  const key = colours.join(); if (shown.get(el) === key) return; shown.set(el, key);
  const now = two[0].classList.contains('on') ? 1 : 0;
  colours.forEach((c, i) => two[now].style.setProperty('--e' + i, c)); two[now].classList.add('on'); two[1 - now].classList.remove('on');
}
/* what each piece shows at the moment */
const showing = el => (shown.get(el)?.match(/rgba\([^)]*\)/g)) || SPOTS.map(() => NONE);

/* ---------- the light on the rims ----------
   Each rim's bright arc faces the light (--fa, its angle) and brightens while things move (--fe, 0 to 1). It runs only
   while something moves, on the two or three pieces of glass on screen, and not at all on a lite device or with
   Reduce motion, where the rims keep their resting light from the top left. */
const LIT = '#nav > .dock-c s, #nav > .nav-train > .ring, #nav > .mini, #view .transport, #toast.show';
const REST = 225;               /* degrees: where the light rests */
const LOOK = 90;                /* ms between looks at what's around while the page moves */
let nudge = () => {}, flare = () => {};
/* the page was drawn again: look again, once it has settled. on: which page it is. Another one than before: what was
   noted there the last time is what the glass shows until then */
export const glassLook = on => nudge(on);
/* something just happened at an element (a set ticked): the glass near it flares, facing it */
export const glint = el => flare(el);
export function initFringe({ calm = () => false } = {}) {
  let raf = 0, drawn = 0, energy = 0, twist = 0, y0 = scrollY, light = null, hosts = [], at = new Map(), stale = true, looked = 0, later = 0, moved = true;
  /* only glass that can be seen: during a session the dock is there but out of sight */
  const inSight = el => el.offsetWidth > 0 && (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true }) ?? true);
  const measure = () => {
    const had = hosts.map(([el]) => el);
    stale = false; hosts = [...document.querySelectorAll(LIT)].filter(inSight).map(el => { const r = el.getBoundingClientRect(); return [el, r.left + r.width / 2, r.top + r.height / 2, r, el.querySelector(':scope > .rim') || el]; });
    return hosts.some(([el]) => !had.includes(el));   /* is there a piece that wasn't there before? */
  };
  const look = () => {
    looked = performance.now(); if (document.documentElement.classList.contains('vt')) return;
    /* all of it read first, then written: a colour set between two looks makes the browser work the page out again */
    const found = hosts.map(([el, , , r]) => lookAround(el, r)); hosts.forEach(([el], h) => put(el, found[h]));
    moved = false;
  };
  /* the page has settled, or grown or shrunk since: note it down again, then look */
  let tall = 0;
  /* a colour still fading into another theme's isn't the one to note down */
  const fading = () => document.getAnimations().some(a => /^background/.test(a.transitionProperty || ''));
  const survey = () => { if (calm()) return; if (fading()) return nudge(); const p = rgbaOf(getComputedStyle(document.documentElement, '::after').backgroundColor); paper = p ? lightOf(p) : 0;
    tall = document.documentElement.scrollHeight; seen.clear(); measure(); note(hosts.map(([el]) => el), look); };
  const near = (a, b) => ((b - a + 540) % 360) - 180;
  const step = now => {
    /* 30 times a second is plenty for a light this faint, and half the work */
    if (now - drawn < 24) { raf = requestAnimationFrame(step); return; }
    drawn = now; raf = 0; if (stale && (measure() || document.documentElement.scrollHeight !== tall)) { moved = true; nudge(); }
    /* only the page moving changes what's beside it; a light that is just fading has nothing new to see */
    if (moved && performance.now() - looked > LOOK) look();
    let busy = energy > .04;
    for (const [el, cx, cy, , rim] of hosts) {
      const goal = (light ? Math.atan2(light[0] - cx, cy - light[1]) * 180 / Math.PI + 360 : REST + 90) + twist, was = at.get(el) ?? REST + 90, d = near(was, goal), now = was + d * .3;
      if (Math.abs(d) > .5) busy = true;
      at.set(el, now);
      rim.style.setProperty('--fa', now.toFixed(1) + 'deg'); rim.style.setProperty('--fe', energy.toFixed(3));
    }
    energy *= .8; twist *= .85;
    if (busy) raf = requestAnimationFrame(step);
    else { if (moved) look(); for (const [, , , , rim] of hosts) rim.style.setProperty('--fe', '0'); at = new Map(hosts.map(([el]) => [el, at.get(el)])); }
  };
  const wake = e => { if (calm() || eco() || document.hidden) return; energy = Math.min(1, energy + e); if (!raf) { stale = true; raf = requestAnimationFrame(step); } };
  nudge = on => {
    if (calm()) return;
    if (on && on !== page) { page = on; noting++; looked = 0; things = kept.get(on) || []; y0 = scrollY; measure(); look(); }
    if (looked > performance.now()) return; clearTimeout(later); later = setTimeout(survey, 260);
  };
  /* saving power (lib/pace.js) the light doesn't follow: it lies where it rests, and what's beside the glass is looked up
     once the page has come to a stop */
  let stop = 0;
  const halt = () => { clearTimeout(stop); stop = setTimeout(() => { if (measure() || document.documentElement.scrollHeight !== tall) nudge(); look(); }, 140); };
  onEco(v => { if (!v) return nudge(); if (raf) cancelAnimationFrame(raf); raf = 0; light = null; energy = twist = 0; at = new Map(); for (const [, , , , rim] of hosts) { rim.style.setProperty('--fa', REST + 90 + 'deg'); rim.style.setProperty('--fe', '0'); } });
  /* its own colour lands on the glass where it faces it, and is gone in half a second */
  flare = el => {
    if (calm() || !el) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2; light = [x, r.top + r.height / 2]; seen.clear(); measure();
    const c = colourOf(el); looked = performance.now() + 420;
    if (c) for (const [h, , , b] of hosts) if (b.width > 160) { const all = showing(h), n = Math.round(Math.max(0, Math.min(1, (x - b.left) / b.width)) * 4); for (const [d, k] of [[0, 1.6], [-1, .7], [1, .7]]) if (n + d >= 0 && n + d < 5) all[n + d] = faded(c, k); put(h, all); }
    energy = 1; wake(1); clearTimeout(later); later = setTimeout(() => { looked = 0; survey(); }, 460);
  };
  /* what lies over the page or colours it changed: the opening or a panel is gone, a page has finished coming in, or
     there's another theme */
  const changed = new MutationObserver(l => { if (l.some(m => m.attributeName === 'data-theme')) kept.clear(); nudge(); }), sheet = document.getElementById('sheet');
  changed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] }); changed.observe(document.body, { childList: true });
  if (sheet) changed.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  /* a card growing into its page scrolls to the top: the light sits that out */
  addEventListener('scroll', () => { const d = scrollY - y0; y0 = scrollY; moved = true; if (document.documentElement.classList.contains('vt') || calm()) return; if (eco()) return halt(); twist = Math.max(-70, Math.min(70, twist + d * .35)); wake(Math.min(.25, Math.abs(d) / 120)); }, { passive: true });
  addEventListener('pointermove', e => { light = [e.clientX, e.clientY]; wake(.05); }, { passive: true });
  addEventListener('pointerdown', e => { light = [e.clientX, e.clientY]; if (!e.target.closest?.('#nav')) wake(.35); }, { passive: true });
}
