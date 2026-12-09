/* The rest knob: a kitchen-timer dial from 0 to 10 minutes. Turn it and it clicks every 15 seconds (a firmer click
   on each minute) and stops hard at both ends. In a rest it is the timer too: it unwinds as the rest runs down.

   Turning moves the value in steps from where it was when you took hold, so one click is always 15 seconds, even
   part way through a rest. The finger's angle around the centre drives it; a touch right in the middle is ignored,
   where the angle jumps about. */

const C = 130, A0 = -150, A1 = 150, MAX = 600, SPAN = A1 - A0;
const ang = v => A0 + Math.max(0, Math.min(MAX, v)) / MAX * SPAN;
const P = (r, a) => { const t = a * Math.PI / 180; return [(C + r * Math.sin(t)).toFixed(2), (C - r * Math.cos(t)).toFixed(2)]; };
const arc = (r, a, b) => `M${P(r, a)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${P(r, b)}`;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* the drawing: the scale, a track the value fills, and the cap that turns (its knurled edge shows it turning) */
export function knobSVG(label = 'Rest length', sub = '') {
  let s = `<svg class="knob" viewBox="0 0 260 260" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="${MAX}">
  <defs><radialGradient id="kn-cap" cx="36%" cy="28%" r="85%"><stop offset="0" class="kn-hi"/><stop offset="1" class="kn-lo"/></radialGradient>
  <radialGradient id="kn-sh"><stop offset=".8" stop-color="#000" stop-opacity=".24"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <path class="kn-track" d="${arc(94, A0, A1)}"/><path class="kn-fill" d=""/>`;
  for (let v = 0; v <= MAX; v += 15) {
    const a = ang(v), m = v % 60 === 0, p = P(m ? 101 : 103, a), q = P(m ? 112 : 108, a);
    s += `<line class="${m ? 'kn-mj' : 'kn-mn'}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
    if (m) { const t = P(123, a); s += `<text class="kn-l" x="${t[0]}" y="${t[1]}">${v / 60}</text>`; }
  }
  s += `<circle cx="${C + 2}" cy="${C + 7}" r="76" fill="url(#kn-sh)"/><g class="kn-cap"><circle class="kn-face" cx="${C}" cy="${C}" r="68"/>`;
  for (let i = 0; i < 60; i++) { const p = P(62, i * 6), q = P(68, i * 6); s += `<line class="kn-knurl" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }
  const d = P(52, 0);
  s += `<circle class="kn-dot" cx="${d[0]}" cy="${d[1]}" r="4.5"/></g><text class="kn-v" x="${C}" y="${C - 4}"></text><text class="kn-s" x="${C}" y="${C + 30}">${sub}</text></svg>`;
  return s;
}

/* make a drawn knob turn. value: seconds; onChange(v) on each click; onTake/onLet when a finger takes and lets go */
export function knob(svg, { value = 90, min = 0, max = MAX, step = 15, onChange = () => {}, onTake = () => {}, onLet = () => {}, buzz = () => {}, reduced = false }) {
  const cap = svg.querySelector('.kn-cap'), fill = svg.querySelector('.kn-fill'), txt = svg.querySelector('.kn-v');
  let v = value, d = null;
  const draw = () => {
    const a = ang(v); cap.style.transform = `rotate(${a}deg)`;
    fill.setAttribute('d', v > 0 ? arc(94, A0, a) : `M${P(94, A0)} L${P(94, A0)}`);
    txt.textContent = mmss(v);
    svg.setAttribute('aria-valuenow', Math.round(v)); svg.setAttribute('aria-valuetext', mmss(v));
  };
  /* a firmer click on passing (or landing on) a minute mark, whichever way it turns and wherever it started */
  const feel = (nv, ov) => buzz((nv > ov ? Math.floor(nv / 60) > Math.floor(ov / 60) : Math.ceil(nv / 60) < Math.ceil(ov / 60)) ? 12 : 6);
  const bump = dir => {
    buzz([12, 40, 12]);
    if (!reduced && cap.animate) { const a = ang(v); cap.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${a + dir * 4}deg)` }, { transform: `rotate(${a}deg)` }], { duration: 180, easing: 'ease-out' }); }
  };
  /* a new value from a turn or a key: clamped, felt, told */
  const to = (nv, dir) => {
    const c = Math.max(min, Math.min(max, nv));
    let felt = false;
    if (c !== nv && dir) { if (!d || d.stop !== dir) { bump(dir); felt = true; } if (d) d.stop = dir; }
    else if (d) d.stop = 0;
    if (c === v) return;
    const ov = v; v = c; if (!felt) feel(v, ov); draw(); onChange(v);
  };
  const angleAt = e => {
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * .1) return null;
    return Math.atan2(x, -y) * 180 / Math.PI;
  };
  svg.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const a = angleAt(e); if (a == null) return;
    e.stopPropagation();
    d = { id: e.pointerId, last: a, acc: 0, base: v, k: 0, stop: 0 };
    try { svg.setPointerCapture(e.pointerId); } catch { /* gone */ }
    svg.classList.add('held'); onTake();
  });
  svg.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const a = angleAt(e); if (a == null) return;
    let dl = a - d.last; if (dl > 180) dl -= 360; if (dl < -180) dl += 360; d.last = a;
    /* past an end the turn is held there, so turning back answers at once */
    const lo = (min - d.base) / step * (SPAN * step / MAX), hi = (max - d.base) / step * (SPAN * step / MAX);
    const want = d.acc + dl; d.acc = Math.max(lo - 4, Math.min(hi + 4, want));
    const k = Math.round(d.acc / (SPAN * step / MAX));
    const dir = want < lo ? -1 : want > hi ? 1 : 0;
    if (k !== d.k || dir) { d.k = k; to(d.base + k * step, dir); }
  });
  const end = e => { if (!d || e.pointerId !== d.id) return; d = null; svg.classList.remove('held'); onLet(); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  /* the sheet under it doesn't take the touch for a swipe down */
  svg.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  svg.addEventListener('keydown', e => {
    const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[e.key];
    if (m) { e.preventDefault(); const n = Math.max(min, Math.min(max, v + m * step)); if (n === v) bump(m > 0 ? 1 : -1); else to(n, 0); }
    else if (e.key === 'Home') { e.preventDefault(); to(min, 0); }
    else if (e.key === 'End') { e.preventDefault(); to(max, 0); }
  });
  draw();
  return {
    /* set from outside (the rest running down): no click, no message */
    set(nv) { if (d) return; v = Math.max(min, Math.min(max, nv)); draw(); },
    get: () => v,
    held: () => !!d,
    el: svg
  };
}
