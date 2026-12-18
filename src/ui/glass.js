/* Liquid Glass: the floating controls (the session bar, the toast) are clear glass that bends what lies behind it at
   the rim (style.css, "Liquid Glass"). The phone dock has no glass of its own: its icons float over a band of blur
   (style.css, "the dock floats").

   The bending is an SVG displacement map run through backdrop-filter, which only Chromium does; there <html> gets
   .refract. Elsewhere (Safari, Firefox) the same glass shows frosted a little more, with the same rims; on low-end
   devices (.lite) and for anyone who asks for less transparency it is solid.

   Each shape's glass is a layer a little larger than what shows (M px all round), clipped to the shape, so its rim
   can reach outward: what lies just beyond the edge is pulled in and squeezed into the rim, as through the edge of
   a thick lens. A map is drawn per size, and only again when that size changes. */
import { LITE } from '../lib/env.js';

const NS = 'http://www.w3.org/2000/svg';
export const M = 12;            /* how far each glass layer reaches past its shape (style.css --lg-m) */
const BEZEL = 16, REACH = 11;   /* the rim's width, and how far out it looks at the very edge */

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
  if (d < 0 || d > BEZEL) return null;
  let nx = 0, ny = 0;
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; }
  else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
  const u = (1 - d / BEZEL) ** 2;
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
    + `<feComposite in="i" in2="n" operator="over" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${(reach * 2).toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>`;
  svg.appendChild(f);
}

/* draw (or redraw) the maps for whatever glass is on screen now. It runs when a glass shape is first laid out or
   changes size (the observer below, which the browser calls once the page is laid out, so measuring costs nothing);
   glassWatch() hands it a newly drawn session bar */
export function glassWatch() { const el = svg && ro && document.querySelector('#view .transport'); if (el) ro.observe(el); }
export function glassRefresh() {
  if (!svg) return;
  for (const [el, id] of [[document.querySelector('#view .transport'), 'lg-tr'], [document.getElementById('toast'), 'lg-to']]) {
    if (!el || !el.offsetWidth) continue;
    const w = el.offsetWidth, h = el.offsetHeight, W = Math.round(w + 2 * M), H = Math.round(h + 2 * M);
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 999, h / 2);
    /* set only when it changes: setting it at all makes the page work its styles out again */
    if (el.style.getPropertyValue('--lg-r') !== r + 'px') el.style.setProperty('--lg-r', r + 'px');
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
  ro = new ResizeObserver(glassRefresh);
  const toast = document.getElementById('toast'); if (toast) ro.observe(toast);
  glassRefresh();
}
