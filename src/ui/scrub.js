/* Slide along a trend (.tr) to read it: a line and a dot stand on the nearest session, and a small label says its
   number and date. A finger that goes up or down is still a scroll; a mouse only has to pass over it. The points come
   with the chart: [across %, down %, words] each (src/main.js trend()). */
export function chartScrub({ buzz = () => {} } = {}) {
  let c = null, P = null, at = -1;
  const show = x => {
    const r = c.querySelector('.tr-b').getBoundingClientRect(), f = (x - r.left) / r.width * 100;
    let i = 0; P.forEach((p, k) => { if (Math.abs(p[0] - f) < Math.abs(P[i][0] - f)) i = k; });
    if (i === at) return; if (at >= 0) buzz(5); at = i;
    const [px, py, t] = P[i], tip = c.querySelector('.tr-t');
    c.style.setProperty('--tx', px + '%'); c.style.setProperty('--ty', py + '%');
    tip.textContent = t; const w = tip.offsetWidth / r.width * 50; tip.style.left = `${Math.max(w, Math.min(100 - w, px))}%`;
    c.classList.add('on');
  };
  const off = () => { if (c) c.classList.remove('on'); c = P = null; at = -1; };
  const take = e => { const el = e.target instanceof Element ? e.target.closest('.tr') : null; if (!el) return false; if (el !== c) { off(); c = el; try { P = JSON.parse(el.dataset.p); } catch { P = null; } if (!P || !P.length) { c = null; return false; } } return true; };
  document.addEventListener('pointerdown', e => { if (take(e)) show(e.clientX); });
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !e.buttons) { if (take(e)) show(e.clientX); else if (c) off(); return; }
    if (c) show(e.clientX);
  }, { passive: true });
  document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); });
  document.addEventListener('pointercancel', off);
}
