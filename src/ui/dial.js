/* Weight and reps: type them, or dial them. Tap a number and the keyboard opens, as ever. Slide it sideways instead,
   right for more: in a live session's panel the ruler under the number goes along with your finger; in the table of a
   session being edited a bigger one rises above the row with the number on it. It clicks at every step (2.5 kg or 5 lb, one rep), deeper every 5 kg and fuller every 10 kg (25 lb, 5 reps), as a lens's
   aperture ring does (ui/sound.js), and a flick coasts and settles on a step. Cardio's time and distance dial too.
   There is no top to it, only zero (one rep) at the bottom. Up and down is still a scroll.

   Each step writes the number into the field and tells the page it changed, exactly as typing does, so saving,
   syncing and the live numbers all work the one way. */

const STEP = { kg: [2.5, 4, 2], lb: [5, 5, 0] };
const fmt = v => String(Math.round(v * 100) / 100);
const dur = v => { const s = Math.round(v * 60); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const read = (raw, f) => f !== 'ct' ? parseFloat(String(raw).replace(',', '.')) : String(raw).includes(':') ? String(raw).split(':').reduce((t, x) => t * 60 + (+x || 0), 0) / 60 : parseFloat(raw);

/* click(ev, dir): a step heard, ev step | mid (5 kg, 25 lb) | major (10 kg, 5 reps) | stop (pushed past the bottom),
   dir which way it went (1 up, -1 down) */
export function numberDial({ enabled = () => true, unit = () => 'kg', click = () => {}, distStep = () => .1, reduced = false }) {
  let d = null, fly = 0, tape = null, cv = null, val = null, hideT = 0, swallowUntil = 0;
  const spec = inp => {
    const f = inp.dataset.f, pan = !!inp.closest('.lv-n'), px = pan ? 16 : 0;
    if (f === 'r') return { pan, f, step: 1, major: 5, mid: 0, min: 1, px: px || 22, u: 'reps' };
    if (f === 'ct') return { pan, f, step: 1, major: 5, mid: 0, min: 0, px, u: 'min', fmt: dur };
    if (f === 'cd') { const step = distStep(inp); return { pan, f, step, major: step < 1 ? 10 : 4, mid: step < 1 ? 5 : 0, min: 0, px, u: '' }; }
    const [step, major, mid] = STEP[unit()] || STEP.kg;
    return { pan, f, step, major, mid, min: 0, px: px || (unit() === 'lb' ? 13 : 15), u: unit() };
  };
  const field = t => t instanceof Element ? t.closest('#view .lv-n')?.querySelector('input') || t.closest('#view .set input[data-f="w"], #view .set input[data-f="r"]') : null;

  /* the ruler: one for the page, drawn on a canvas, placed over the row being dialled */
  function build() {
    tape = document.createElement('div'); tape.className = 'dial-tape'; tape.setAttribute('aria-hidden', 'true');
    tape.innerHTML = '<b class="dt-v"></b><canvas></canvas><i class="dt-n"></i><span class="dt-m"></span>';
    document.body.appendChild(tape); cv = tape.querySelector('canvas'); val = tape.querySelector('.dt-v');
  }
  function place(inp) {
    if (!tape) build();
    clearTimeout(hideT);
    const row = inp.closest('.set') || inp, r = row.getBoundingClientRect(), f = inp.getBoundingClientRect();
    const w = Math.min(innerWidth - 24, 440), h = 92;
    const left = Math.max(12, Math.min(innerWidth - 12 - w, f.left + f.width / 2 - w / 2));
    const above = r.top - h - 10, top = above > 8 ? above : r.bottom + 10;
    tape.style.cssText = `left:${left}px;top:${top}px;width:${w}px;--nx:${Math.round(f.left + f.width / 2 - left)}px`;
    tape.classList.toggle('below', above <= 8);
    tape.classList.remove('out'); tape.classList.add('on');
  }
  function hide(now) {
    clearTimeout(hideT);
    if (!tape) return;
    hideT = setTimeout(() => { tape.classList.add('out'); tape.classList.remove('on'); }, now ? 0 : 520);
  }
  function draw() {
    if (!d) return;
    /* in the panel: its own small ruler, one mark a step, so it's home again at every step */
    if (d.s.pan) { const k = d.inp.closest('.lv-n')?.querySelector('.rk'), n = d.pos / d.s.step; if (k) k.style.transform = `translateX(${((n - Math.round(n)) * 10).toFixed(2)}px)`; return; }
    if (!tape) return;
    const s = d.s, dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const cs = getComputedStyle(tape), ink = cs.color, mut = getComputedStyle(tape.querySelector('.dt-m')).color;
    const nx = parseFloat(cs.getPropertyValue('--nx')) || W / 2, span = Math.ceil(Math.max(nx, W - nx) / s.px) + 1, i0 = Math.round(d.pos / s.step);
    g.font = '500 12px ' + (cs.getPropertyValue('--font-mono') || 'monospace'); g.textAlign = 'center';
    for (let i = i0 - span; i <= i0 + span; i++) {
      const v = i * s.step; if (v < s.min - 1e-9) continue;
      const x = Math.round(nx - (v - d.pos) / s.step * s.px) + .5, major = i % s.major === 0, mid = s.mid && i % s.mid === 0;
      g.strokeStyle = major ? ink : mut; g.lineWidth = major ? 2 : 1.2;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, major ? 20 : mid ? 13 : 8); g.stroke();
      if (major) { g.fillStyle = mut; g.fillText(fmt(v), x, 36); }
    }
    val.textContent = fmt(d.v) + (s.u === 'reps' ? (d.v === 1 ? ' rep' : ' reps') : ' ' + s.u);
  }
  /* a new place along the ruler: the number snaps to a step; each step is felt and written in */
  function move(p) {
    const s = d.s; d.pos = p;
    let v = Math.max(s.min, Math.round(p / s.step) * s.step);
    /* a number typed between steps (81) stays put until the finger has gone a step its way, then goes to the next one */
    if (d.v0 != null) { if (p >= d.v0 && v < d.v0) v = d.v0; else if (p <= d.v0 && v > d.v0) v = d.v0; }
    /* the row may have been drawn again under the finger: carry on in the new field */
    if (!d.inp.isConnected) { const n = document.querySelector(`#view input[data-f="${d.inp.dataset.f}"][data-set="${d.inp.dataset.set}"]`); if (n) { n.classList.add('dialing'); d.inp = n; } }
    if (v !== d.v) {
      const i = Math.round(v / s.step);
      click(i % s.major === 0 ? 'major' : s.mid && i % s.mid === 0 ? 'mid' : 'step', Number.isNaN(d.v) ? 0 : Math.sign(v - d.v));
      d.v = v; d.inp.value = (s.fmt || fmt)(v); d.inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    /* pushed past the bottom: one bump, until it comes back */
    if (p < s.min - s.step * .25) { if (!d.atMin) { d.atMin = true; click('stop', -1); } } else if (p >= s.min) d.atMin = false;
    draw();
  }
  const rubber = (x, s) => (1 - 1 / (x / s.step * .5 + 1)) * s.step * 1.6;
  const clampP = p => p < d.s.min ? d.s.min - rubber(d.s.min - p, d.s) : p;
  function settle(vel) {
    cancelAnimationFrame(fly);
    /* time comes only from the frames' own stamps (the first counts as one at 60 Hz), held to 0–40 ms: mixed with
       performance.now(), a frame's stamp can be the earlier, and a step back in time would throw the number away from
       where it should settle */
    const s = d.s; let v = reduced ? 0 : Math.max(d.s.pan ? -.03 : -.12, Math.min(d.s.pan ? .03 : .12, vel)) * s.step, t = null;
    const frame = now => {
      if (!d) return;
      const dt = t == null ? 16 : Math.max(0, Math.min(40, now - t)); t = now;
      let p = d.pos;
      if (Math.abs(v) > s.step * .0012 && p >= s.min) {
        p += v * dt; v *= Math.pow(.9955, dt);
        if (p < s.min) { p = s.min - s.step * .3; v = 0; }
      } else {
        v = 0; const target = Math.max(s.min, Math.round(p / s.step) * s.step);
        p += (target - p) * (1 - Math.pow(.78, dt / 16));
        if (Math.abs(target - p) < s.step * .004 || reduced) { move(target); finish(); return; }
      }
      move(p); fly = requestAnimationFrame(frame);
    };
    fly = requestAnimationFrame(frame);
  }
  function finish() {
    if (!d) return;
    d.inp.classList.remove('dialing'); const k = d.s.pan && d.inp.closest('.lv-n')?.querySelector('.rk'); if (k) k.style.transform = ''; d = null; hide();
  }

  document.addEventListener('pointerdown', e => {
    swallowUntil = 0;
    if (e.button > 0 || !enabled()) return;
    const inp = field(e.target);
    /* a tap while the number still coasts stops it where it is */
    if (d && d.flying) { cancelAnimationFrame(fly); move(Math.max(d.s.min, Math.round(d.pos / d.s.step) * d.s.step)); finish(); }
    if (!inp || inp.readOnly || inp.disabled) return;
    /* a field being typed in keeps its caret and selection */
    if (document.activeElement === inp) return;
    if (d) { cancelAnimationFrame(fly); finish(); }
    const typed = inp.value.trim() !== '', raw = read(typed ? inp.value : inp.placeholder || '', inp.dataset.f);
    const s = spec(inp), v0 = isFinite(raw) ? Math.max(s.min, raw) : s.min, has = typed && isFinite(raw);
    d = { inp, s, id: e.pointerId, x0: e.clientX, y0: e.clientY, pos: v0, p0: v0, v: has ? raw : NaN, v0: has && Math.abs(raw / s.step - Math.round(raw / s.step)) > 1e-6 ? raw : null, on: false, atMin: false, pts: [[e.timeStamp, e.clientX]] };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id || d.flying) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { d = null; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      d.on = true; d.x0 = e.clientX;
      try { d.inp.setPointerCapture(e.pointerId); } catch { /* gone */ }
      if (document.activeElement === d.inp) d.inp.blur();
      d.inp.classList.add('dialing'); if (!d.s.pan) place(d.inp);
      /* an empty field starts from the number it suggests, and that number is now written in */
      if (!(d.v >= 0)) { const s = d.s; if (Math.abs(d.p0 / s.step - Math.round(d.p0 / s.step)) > 1e-6) d.v0 = d.p0; move(d.p0); }
      draw();
      return;
    }
    d.pts.push([e.timeStamp, e.clientX]); if (d.pts.length > 6) d.pts.shift();
    move(clampP(d.p0 + (e.clientX - d.x0) / d.s.px * d.s.step));
  });
  const end = e => {
    if (!d || e.pointerId !== d.id || d.flying) return;
    if (!d.on) { d = null; return; }
    /* the click a slide ends with doesn't open the keyboard */
    swallowUntil = performance.now() + 450;
    const a = d.pts[0], b = d.pts[d.pts.length - 1], dt = b[0] - a[0];
    const vx = e.type === 'pointerup' && dt > 0 && e.timeStamp - b[0] < 80 ? (b[1] - a[1]) / dt : 0;
    d.flying = true; settle(vx / d.s.px);
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('click', e => {
    if (performance.now() > swallowUntil || !field(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  /* leaving the page (or it being drawn again) puts the ruler away */
  addEventListener('scroll', () => { if (tape && tape.classList.contains('on') && !(d && d.on)) hide(true); }, { passive: true });
  return { busy: () => !!(d && d.on) };
}
