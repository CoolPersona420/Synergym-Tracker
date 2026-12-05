/* Liquid Glass: the floating controls (the dock, the session bar, the toast) are clear glass that bends what lies
   behind it at the rim, and dragging along the dock lifts a loupe that magnifies the tab under it (style.css,
   "Liquid Glass").

   The bending is an SVG displacement map run through backdrop-filter, which only Chromium does; there <html> gets
   .refract. Elsewhere (Safari, Firefox) the same glass shows frosted a little more, with the same rims; on low-end
   devices (.lite) and for anyone who asks for less transparency it is solid.

   Each shape's glass is a layer a little larger than what shows (M px all round), clipped to the shape, so its rim
   can reach outward: what lies just beyond the edge is pulled in and squeezed into the rim, as through the edge of
   a thick lens. A map is drawn per size, and only again when that size changes. */
import { LITE } from '../lib/env.js';

const NS = 'http://www.w3.org/2000/svg';
export const M = 12;            /* how far each glass layer reaches past its shape (style.css --lg-m) */
const MX = 8;                   /* the dock's, sideways: it sits 10px from the sides of a small phone (--lg-mx) */
const BEZEL = 16, REACH = 11;   /* the rim's width, and how far out it looks at the very edge */
const LENS_IN = 1.3, LENS_OUT = 1.42;   /* the loupe: how much it magnifies its middle, how far its rim reaches */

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

/* a rounded rect drawn inside a box W×H (inset by M, or mx at the sides, and by mr more on the right): its rim reaches outward. Towards
   the edge it looks further out, always faster than the pixel itself moves, so nothing folds. */
export function rimShift(W, H, x, y, { mr = 0, r = null, mx = M } = {}) {
  const x0 = mx, x1 = W - mx - mr, y0 = M, y1 = H - M, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
  const rr = Math.min(r ?? hh, hh, hw), px = x - cx, py = y - cy, qx = Math.abs(px) - (hw - rr), qy = Math.abs(py) - (hh - rr);
  const d = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr);
  if (d < 0 || d > BEZEL) return null;
  let nx = 0, ny = 0;
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
  else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
  const u = (1 - d / BEZEL) ** 2;
  return [nx * u, ny * u];
}

/* the loupe, a circle of radius R in a box of side B: its middle magnified, its rim reaching out */
export function lensShift(B, R, x, y) {
  const c = B / 2, px = x - c, py = y - c, rad = Math.hypot(px, py), q = rad / R;
  if (q > 1 || !rad) return null;
  const s = q / LENS_IN + (LENS_OUT - 1 / LENS_IN) * q ** 5, d = (s - q) * R, max = (LENS_OUT - 1) * R;
  return [px / rad * d / max, py / rad * d / max];
}

/* the filter: a neutral map under the drawn one, so nothing outside it moves */
function filter(id, W, H, key, draw, reach) {
  if (made.get(id) === key) return;
  const url = canvasMap(W, H, draw); if (!url) return;
  made.set(id, key);
  let f = svg.querySelector('#' + id); if (f) f.remove();
  f = document.createElementNS(NS, 'filter');
  for (const [k, v] of Object.entries({ id, x: -W, y: -H, width: 3 * W, height: 3 * H, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }))
    f.setAttribute(k, v);
  f.innerHTML = `<feFlood flood-color="rgb(128,128,128)" result="n"/><feImage href="${url}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="i"/>`
    + `<feComposite in="i" in2="n" operator="over" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${(reach * 2).toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>`;
  svg.appendChild(f);
}

/* draw (or redraw) the maps for whatever glass is on screen now */
export function glassRefresh() {
  const nav = document.getElementById('nav');
  if (nav) {
    let gl = nav.querySelector(':scope > .lg-dock');
    if (!gl) { gl = document.createElement('i'); gl.className = 'lg-dock'; gl.setAttribute('aria-hidden', 'true'); nav.prepend(gl); if (ro) ro.observe(gl); }
    if (!svg) return;
    const W = Math.round(gl.offsetWidth), H = Math.round(gl.offsetHeight);
    /* on Settings the pill stretches into the session button's place, so its right end moves */
    const mr = document.body.classList.contains('on-prefs') ? 0 : Math.round(parseFloat(getComputedStyle(nav).getPropertyValue('--xr')) || 0);
    if (W > 2 * M && H > 2 * M) filter('lg-dock', W, H, `${W}x${H}r${mr}`, (x, y) => rimShift(W, H, x, y, { mr, mx: MX }), REACH);
    const glow = nav.querySelector(':scope > .nav-glow');
    if (glow && glow.offsetWidth) {
      const R = glow.offsetWidth / 2, B = Math.round(2 * R + 2 * M);
      filter('lg-lens', B, B, 'b' + B, (x, y) => lensShift(B, R, x, y), (LENS_OUT - 1) * R);
    }
  }
  if (!svg) return;
  for (const [el, id] of [[document.querySelector('#view .transport'), 'lg-tr'], [document.getElementById('toast'), 'lg-to']]) {
    if (!el || !el.offsetWidth) continue;
    const w = el.offsetWidth, h = el.offsetHeight, W = Math.round(w + 2 * M), H = Math.round(h + 2 * M);
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 999, h / 2);
    el.style.setProperty('--lg-r', r + 'px');
    filter(id, W, H, `${W}x${H}r${Math.round(r)}`, (x, y) => rimShift(W, H, x, y, { r }), REACH);
    if (ro) ro.observe(el);
  }
}

export function initGlass() {
  if (!canRefract()) return;
  document.documentElement.classList.add('refract');
  svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.id = 'lg-defs';
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.appendChild(svg);
  let t = 0;
  ro = new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(glassRefresh); });
  const toast = document.getElementById('toast'); if (toast) ro.observe(toast);
  glassRefresh();
}
