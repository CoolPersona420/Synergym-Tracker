/* The dock's capsule as real glass (phone). At rest it lies under the tab you're on. As it goes to another, or while a
   finger slides it, it lifts over the icons and becomes a lens: what is inside it is drawn again, solid, larger in the
   middle and squeezed in from beyond the rim, so each icon turns from outline to solid just where the glass reaches it.

   The copies stand still on the page while the glass runs over them: they are moved back by just as much as the capsule
   is moved on, on the same curve (style.css, .dz-s and .dock-c > b, both from --on). All of it is transform, scale and
   opacity, so a page being drawn behind can't hold it up, and it bends the same in Safari. With Reduce motion, less
   transparency or on a lite device the plain capsule slides, as before (lens.js, lensOn). */

/* (lens.js says so on the page; it isn't asked here, as the unit tests read this file with no browser) */
const lensOn = () => document.documentElement.classList.contains('lens-on');

/* from the rim inwards: how wide each band is, and how large what's under it looks; then the middle: once on its way,
   and under a finger, where the icons swell by themselves (dockdrag.js) */
const BANDS = [[2.9, .78], [4.1, .96]], MID = 1.17, SLID = 1.03;
/* The lens is laid out as large as it ever gets, and made smaller to lie at rest: a layer made larger as it moves is a
   picture blown up, and soft. BIG is how much larger its icons are laid out than the dock's own (style.css, --big) */
const BIG = 1.17;
const TABS = ['today', 'splits', 'exercises', 'history', 'prefs'];
const UP = 230, OVER = 640;   /* ms: when it starts to set down, and when it is down for good */

/* an icon as the glass shows it, solid: one shape to cut a square of the glass's ink with (a mask), instead of the whole
   drawing again in every band; what is cut into it (the book's lines, the nut's hole) is a second shape that takes itself
   out of the first (style.css, mask-composite). Never a <mask> inside the picture: Safari draws that at one pixel to the
   point and blows it up, so on an iPhone the icon came out blurred */
function solid(svg) {
  const pic = l => `url(&quot;data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>*{fill:none;stroke:#000;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.so{fill:#000}.bar{stroke-width:3.1}circle.cut{fill:#000;stroke:none}</style>${l.map(e => e.outerHTML).join('')}</svg>`)}&quot;)`;
  const all = [...svg.children], cut = all.filter(e => e.matches('.cut')), body = all.filter(e => !e.matches('.cut'));
  return (cut.length ? pic(cut) + ',' : '') + pic(body);
}
/* drawn ahead of time, with the dock, so that it's there to move the moment a tab is tapped */
export function dockLens(nav) {
  const s = nav.querySelector(':scope > .dock-c s'); if (!s || s.querySelector('.dz')) return;
  const icons = TABS.map((v, i) => { const g = nav.querySelector(`:scope > .nav-i[data-v="${v}"] svg`); const m = g && solid(g); return g ? `<i class="dz-i" style="--i:${i}"><b style="-webkit-mask-image:${m};mask-image:${m}"></b></i>` : ''; }).join('');
  let a = 0; const disc = (m, d) => `<i class="dz-r" style="inset:${a}px;--m:${m};--md:${d}"><i class="dz-p"></i><i class="dz-s">${icons}</i></i>`;
  const on = capOn(nav); s.insertAdjacentHTML('beforeend', `<i class="dz"><i class="dz-d"></i>${BANDS.map(([w, m]) => { const h = disc(m, Math.min(m, SLID)); a += w; return h; }).join('')}${disc(MID, SLID)}<i class="dz-h"></i></i>`); if (on !== '') capAt(nav, on);
}
/* the capsule at v, in tabs (0 is the first), and where it is */
export function capAt(nav, v) { for (const e of nav.querySelectorAll(':scope > .dock-c,:scope > .dock-c > b,:scope > .dock-c .dz-s')) e.style.setProperty('--on', v); }
export const capOn = nav => nav.querySelector(':scope > .dock-c')?.style.getPropertyValue('--on') ?? '';
let down = 0, off = 0;
/* it lifts, and sets down again on its way in */
export function lensLift(nav, hold = false) {
  if (!lensOn()) return false;
  clearTimeout(down); clearTimeout(off); nav.classList.add('dk-lens', 'dk-lift');
  if (!hold) { down = setTimeout(() => nav.classList.remove('dk-lift'), UP); off = setTimeout(() => nav.classList.remove('dk-lens'), OVER); }
  return true;
}
/* the copies of tab k's icon, one in each disc; and what they do with the icon itself while a finger slides along: swell and part */
const copies = (nav, k, of = '') => nav.querySelectorAll(`:scope > .dock-c .dz-i:nth-child(${k + 1})${of}`);
export const lensCopies = (nav, k) => (lensOn() ? copies(nav, k, ' > b') : []);
export function lensFollow(nav, k, x, s) { const t = s ? `translateX(${(x * BIG).toFixed(1)}px) scale(${s.toFixed(3)})` : ''; for (const e of copies(nav, k)) if (e.style.transform !== t) e.style.transform = t; }
