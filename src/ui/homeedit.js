/* Home is arranged like a phone's home screen. Hold a widget and Home goes into editing: keep holding and drag to move
   it while the others make room; pull its corner to size it (small, wide or large); take it off with the minus; the
   shelf holds the rest. Home always keeps at least one widget, so the last has no minus.

   The widgets are the cells of one grid (style.css: #dash), one column wide when small, two when wide, two by two when
   large, on a phone (two columns) and on a wide screen (four) alike. What's under the finger is a copy that floats
   above the page (.wlift); its place in the grid stays as an empty slot, so the layout is always the real one.

   h: grid() the grid now (null when Home isn't showing) · list() the widgets, [{id, size}] · save(list) · inner(id,
   size) and cell(entry, i) their HTML · name(id) · all() every id that can be on Home · initial() the default list ·
   start(id) a widget's first size · tick() a haptic · sound(kind) · calm() · idle() nothing else is open ·
   done() editing ended · dropped() a drag ended (a redraw that waited for it can run) */
const SIZES = ['s', 'm', 'l'], NAME = { s: 'small', m: 'wide', l: 'large' }, HOLD = 450;
const next = z => SIZES[(SIZES.indexOf(z) + 1) % 3];

/* ---------- a new size ----------
   Whatever both sizes show (the number, the chart, the days, a row with the same name) glides to its new place, and only
   what is new fades in, so the widget is never empty. Charts and rows are really resized, so round ends stay round; the
   number and the dots scale. */
const SCALE = '.wi-v,.wi-dy,.wi-ht', SHARE = SCALE + ',.wi-b,.wi-ln,.wi-bb,.wi-rw,.wi-hb';
const FREE = { transform: '', width: '', height: '', flex: '', margin: '', maxHeight: '', minHeight: '' };
function shared(w) {
  const m = new Map();
  for (const e of w.querySelectorAll(SHARE)) {
    const c = e.classList[0]; let k = c + (c === 'wi-v' ? e.textContent : c === 'wi-b' ? e.children.length : c === 'wi-rw' || c === 'wi-hb' ? e.firstElementChild.textContent : '');
    while (m.has(k)) k += '+'; m.set(k, e);
  }
  return m;
}
function morph(w, html, calm) {
  if (calm) { w.innerHTML = html; return; }
  w.querySelector('.wi-was')?.remove();
  const o = w.getBoundingClientRect();
  const old = [...shared(w)].map(([k, e]) => { const r = e.getBoundingClientRect(); return [k, e, { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, f: parseFloat(getComputedStyle(e).fontSize) }]; });
  const was = document.createElement('div'); was.className = 'wi-was'; was.style.cssText = `width:${w.clientWidth}px;height:${w.clientHeight}px`; was.append(...w.childNodes); w.innerHTML = html;
  const now = shared(w), kept = old.flatMap(([k, e, A]) => now.has(k) ? [(e.classList.add('same'), [now.get(k), A])] : []);
  const is = c => kept.some(k => k[0] === c), has = c => kept.some(k => c.contains(k[0]));
  const fresh = n => [...n.children].flatMap(c => c.matches('.wi-k') ? [...c.children].slice(1) : is(c) ? [] : has(c) ? fresh(c) : [c]);
  for (const c of fresh(w)) c.animate({ opacity: [0, 1] }, { delay: 70, duration: 220, easing: 'ease-out', fill: 'backwards' });
  /* the new place is read again every frame, because the card is still growing under the finger */
  const t0 = performance.now();
  const glide = () => {
    if (!w.isConnected || kept.some(k => !k[0].isConnected)) return;
    for (const [b] of kept) Object.assign(b.style, FREE);
    const p = Math.min(1, (performance.now() - t0) / 340), e = (1 - p) ** 3; if (p === 1) return;
    const O = w.getBoundingClientRect();
    const to = kept.map(([b, A]) => {
      const B = b.getBoundingClientRect(), t = `translate(${(A.x - B.left + O.left) * e}px,${(A.y - B.top + O.top) * e}px)`;
      if (b.matches(SCALE)) { const n = b.matches('.wi-v') ? A.f / parseFloat(getComputedStyle(b).fontSize) : A.w / Math.max(B.width, 1); return { transformOrigin: '0 0', transform: `${t} scale(${1 + (n - 1) * e})` }; }
      const x = B.width + (A.w - B.width) * e, y = B.height + (A.h - B.height) * e;
      return { transform: t, flex: 'none', minHeight: 0, maxHeight: 'none', width: x + 'px', height: y + 'px', margin: `0 ${B.width - x}px ${B.height - y}px 0` };
    });
    kept.forEach((k, n) => Object.assign(k[0].style, to[n])); requestAnimationFrame(glide);
  };
  if (kept.length) glide();
  w.append(was); was.animate({ opacity: [1, 0] }, { duration: 120, easing: 'ease-out', fill: 'forwards' }).finished.then(() => was.remove(), () => was.remove());
}

export function homeEdit(h) {
  document.body.insertAdjacentHTML('beforeend', `<div class="wbar" role="group" aria-label="Edit Home"><button class="wbar-add" aria-expanded="false" aria-controls="wshelf">Add widget</button><button class="wbar-done">Done</button></div>
    <section class="wshelf" id="wshelf" aria-label="Add a widget"></section>`);
  const bar = document.querySelector('.wbar'), shelfEl = document.getElementById('wshelf'), addB = bar.querySelector('.wbar-add'), root = document.body;
  let on = false, L = [], PR = null, D = null, mute = -1e4;
  bar.inert = true; shelfEl.inert = true;
  const cells = () => [...(h.grid()?.children || [])], cellOf = id => cells().find(c => c.dataset.w === id), ix = id => L.findIndex(e => e.id === id);
  const keep = () => h.save(L.map(e => ({ ...e })));

  /* the grid's own measures: a column, the gap and a row */
  function measure() { const g = h.grid(), s = getComputedStyle(g), gap = parseFloat(s.columnGap) || 0, n = s.gridTemplateColumns.split(' ').length, col = (g.clientWidth - gap * (n - 1)) / n; return { gap, half: col, full: col * 2 + gap, row: parseFloat(s.gridAutoRows) || 158 }; }

  /* put the grid as the list says, then put the list in the order it reads on screen (a small widget fills a gap higher
     up), so what you see is what is kept */
  function place() {
    const g = h.grid(); if (!g) return;
    L.forEach((e, i) => { const c = cellOf(e.id); if (!c) return; c.style.order = i;
      if (!c.classList.contains('wz-' + e.size)) { c.classList.remove('wz-s', 'wz-m', 'wz-l', 'wz-fill'); c.classList.add('wz-' + e.size); c.querySelector('.wg').innerHTML = h.inner(e.id, e.size); }
      c.querySelector('.wrz').setAttribute('aria-label', `Size of ${h.name(e.id)}: ${NAME[e.size]}`); });
    const W = g.clientWidth, at = new Map(L.map(e => [e, cellOf(e.id)]));
    for (const c of g.children) c.classList.toggle('wr', c.classList.contains('wz-s') && c.offsetLeft + c.offsetWidth > W - 8);
    L.sort((a, b) => at.get(a).offsetTop - at.get(b).offsetTop || at.get(a).offsetLeft - at.get(b).offsetLeft).forEach((e, i) => { at.get(e).style.order = i; });
  }
  /* whatever changes, every other widget glides to its new place */
  function reflow(change) {
    const old = new Map(cells().map(c => [c, c.getBoundingClientRect()])); change(); place(); if (h.calm()) return;
    for (const c of cells()) {
      const a = old.get(c); for (const n of c.getAnimations()) n.cancel(); if (!a || c.classList.contains('wslot')) continue;
      const b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.3,1.22,.4,1)' });
    }
  }
  const order = () => { const g = h.grid(); if (g) for (const e of L) { const c = cellOf(e.id); if (c) g.append(c); } };

  function edit(v) {
    if (on === v || (v && !h.grid())) return; on = v;
    if (v) { L = h.list(); for (const c of cells()) c.classList.remove('rv', 'rv-in', 'rv-wait'); }
    root.classList.toggle('home-ed', v); bar.inert = !v; const nav = document.getElementById('nav'); if (nav) nav.inert = v;
    if (v) place(); else { drop(); shelf(false); if (h.grid()) order(); h.done(); }
  }

  /* ---------- lifting one ---------- */
  function lift(c, x, y, mode) {
    edit(true); shelf(false);
    const id = c.dataset.w, e = L[ix(id)]; if (!e) return;
    const r = c.getBoundingClientRect(), f = document.createElement('div'), left = c.classList.contains('wr');
    f.className = `wcell wlift wz-${e.size}${left ? ' wr' : ''}`; f.setAttribute('aria-hidden', 'true');
    f.innerHTML = `<div class="wg">${h.inner(id, e.size)}</div>${mode === 'size' ? '<span class="wrz"></span>' : ''}`;
    Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    root.append(f); c.classList.add('wslot');
    D = { id, c, f, mode, x, y, px: x, py: y, r, left, last: c, w: r.width, h: r.height, W: r.width, H: r.height, m: measure() };
    h.tick(); h.sound('lift'); void f.offsetWidth; f.classList.add('air'); requestAnimationFrame(tick);
  }
  /* the widget under the finger, by where they stand and not where they're gliding */
  function over(x, y) {
    const g = h.grid().getBoundingClientRect();
    for (const c of cells()) { const a = g.left + c.offsetLeft, b = g.top + c.offsetTop; if (x >= a && x <= a + c.offsetWidth && y >= b && y <= b + c.offsetHeight) return c; }
    return y > g.bottom ? 'end' : null;
  }
  function shift() {
    const o = over(D.px, D.py); if (o === D.last) return; D.last = o; if (!o || o === D.c) return;
    const a = ix(D.id), b = o === 'end' ? L.length - 1 : ix(o.dataset.w); if (a === b || b < 0) return;
    reflow(() => L.splice(b, 0, ...L.splice(a, 1))); D.last = over(D.px, D.py); h.sound('tick');
  }
  /* past the smallest and the largest it still gives a little */
  const soft = (v, a, b) => v < a ? a - (a - v) * .22 : v > b ? b + (v - b) * .16 : v;
  function resize() {
    const { half, full, row, gap } = D.m, tall = row * 2 + gap, w = soft(D.r.width + (D.px - D.x) * (D.left ? -1 : 1), half, full), wide = w > (half + full) / 2, hh = soft(D.r.height + D.py - D.y, row, wide ? tall : row);
    D.W = w; D.H = hh; size(!wide ? 's' : hh > (row + tall) / 2 ? 'l' : 'm');
  }
  function size(z) {
    const e = L[ix(D.id)]; if (e.size === z) return; e.size = z; reflow(() => {});
    D.f.classList.remove('wz-s', 'wz-m', 'wz-l'); D.f.classList.add('wz-' + z); morph(D.f.firstElementChild, h.inner(D.id, z), h.calm()); h.tick(); h.sound('tick');
  }
  /* the same feel at 60 and 120 frames a second; near the top or the bottom of the screen the page scrolls along */
  function tick(t) {
    if (!D || D.end) return; const dt = Math.min(50, t - (D.t || t - 16.7)); D.t = t;
    if (D.mode === 'move') {
      const v = D.py < 90 ? (D.py - 90) / 7 : D.py > innerHeight - 120 ? (D.py - innerHeight + 120) / 7 : 0; if (v) { scrollBy(0, v * dt / 16.7); shift(); }
      D.f.style.transform = `translate(${D.px - D.x}px,${D.py - D.y}px) scale(1.04)`;
    } else {
      const k = h.calm() ? 1 : 1 - Math.pow(.62, dt / 16.7); D.w += (D.W - D.w) * k; D.h += (D.H - D.h) * k;
      D.f.style.width = D.w + 'px'; D.f.style.height = D.h + 'px'; if (D.left) D.f.style.left = D.r.right - D.w + 'px';
    }
    requestAnimationFrame(tick);
  }
  const finish = d => { if (D === d) D = null; d.f.remove(); d.c.classList.remove('wslot'); if (!D) { order(); h.dropped(); } };
  function settle(tap) {
    const d = D; d.end = true; mute = performance.now(); if (tap && d.mode === 'size') size(next(L[ix(d.id)].size));
    const g = h.grid(); keep(); if (!g || !d.c.isConnected) return finish(d);
    const G = g.getBoundingClientRect(), to = { left: G.left + d.c.offsetLeft + 'px', top: G.top + d.c.offsetTop + 'px', width: d.c.offsetWidth + 'px', height: d.c.offsetHeight + 'px', transform: 'none' };
    const cs = getComputedStyle(d.f), from = { left: cs.left, top: cs.top, width: cs.width, height: cs.height, transform: cs.transform }; d.f.classList.remove('air');
    if (h.calm()) return finish(d);
    h.sound('firm'); d.f.animate([from, to], { duration: 380, easing: 'cubic-bezier(.3,1.2,.4,1)', fill: 'forwards' }).finished.then(() => finish(d), () => finish(d));
  }
  /* editing ended with one still in the air (Escape, going back): it lands where it is */
  function drop() { if (PR) { clearTimeout(PR.t); PR = null; } if (D) { const d = D; d.end = true; keep(); finish(d); } }

  /* ---------- fingers and mouse ---------- */
  const inHome = t => t instanceof Element && h.grid()?.contains(t) ? t.closest('.wcell') : null;
  addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || D) return;
    if (on && shelfEl.classList.contains('on') && !e.target.closest?.('.wshelf,.wbar')) shelf(false);
    const c = inHome(e.target); if (!c || (!on && !h.idle()) || e.target.closest('.wrm')) return;
    const x = e.clientX, y = e.clientY; clearTimeout(PR?.t);
    if (on && e.target.closest('.wrz')) { e.preventDefault(); lift(c, x, y, 'size'); if (D) D.p = e.pointerId; return; }
    PR = { x, y, c, p: e.pointerId, mouse: e.pointerType === 'mouse', t: setTimeout(() => { const p = PR; PR = null; if (!p || !c.isConnected || (!on && !h.idle())) return; lift(c, x, y, 'move'); if (D) D.p = p.p; }, on ? 150 : HOLD) };
  }, { passive: false });
  addEventListener('pointermove', e => {
    if (PR && e.pointerId === PR.p && Math.hypot(e.clientX - PR.x, e.clientY - PR.y) > 8) { const p = PR; clearTimeout(p.t); PR = null; if (on && p.mouse) { lift(p.c, p.x, p.y, 'move'); if (D) D.p = p.p; } }
    if (D && !D.end && e.pointerId === D.p) { D.px = e.clientX; D.py = e.clientY; if (D.mode === 'move') shift(); else resize(); }
  }, { passive: true });
  const up = e => { if (PR && e.pointerId === PR.p) { clearTimeout(PR.t); PR = null; } if (D && !D.end && e.pointerId === D.p) settle(Math.hypot(D.px - D.x, D.py - D.y) < 6); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  /* while one is held the page under it stays put. The listener is only there for a finger that came down on a widget,
     so any other scroll never waits for it */
  addEventListener('touchstart', e => {
    const t = e.target; if (e.touches.length > 1 || !inHome(t)) return;
    const hold = m => { if (D && m.cancelable) m.preventDefault(); }, off = () => { t.removeEventListener('touchmove', hold); t.removeEventListener('touchend', off); t.removeEventListener('touchcancel', off); };
    t.addEventListener('touchmove', hold, { passive: false }); t.addEventListener('touchend', off, { passive: true }); t.addEventListener('touchcancel', off, { passive: true });
  }, { passive: true });
  /* a right-click does what holding does; a phone's own long-press menu never shows */
  addEventListener('contextmenu', e => { if (!inHome(e.target)) return; e.preventDefault(); if (e.pointerType === 'mouse' && h.idle()) edit(true); });
  /* while editing, a tap on a widget opens nothing, and one beside the widgets ends it. The tap a hold ends with isn't a
     tap either */
  addEventListener('click', e => {
    const t = e.target; if (!(t instanceof Element)) return;
    const c = inHome(t);
    if (!on) { if (c && performance.now() - mute < 350) e.stopPropagation(); return; }
    if (t.closest('.wbar,.wshelf')) { e.stopPropagation(); return press(t); }
    if (!t.closest('#view')) return;
    e.stopPropagation(); if (performance.now() - mute < 350) return;
    if (!c) return edit(false);
    if (t.closest('.wrm')) return away(c.dataset.w);
    if (t.closest('.wrz') && !e.detail) { reflow(() => { const n = L[ix(c.dataset.w)]; n.size = next(n.size); }); keep(); h.tick(); }
  }, true);
  addEventListener('keydown', e => {
    if (!on) return;
    if (e.key === 'Escape') { e.stopPropagation(); return shelfEl.classList.contains('on') ? shelf(false) : edit(false); }
    const w = e.target.closest?.('.wg'), c = w && inHome(w); if (!c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); return; }
    if (!/^Arrow/.test(e.key)) return; e.preventDefault();
    const a = ix(c.dataset.w), b = a + (/Up|Left/.test(e.key) ? -1 : 1);
    if (b >= 0 && b < L.length) { reflow(() => L.splice(b, 0, ...L.splice(a, 1))); keep(); h.sound('tick'); }
  }, true);

  /* ---------- the shelf: every widget that isn't on Home, ready to add ---------- */
  const off = () => h.all().filter(id => ix(id) < 0);
  function shelf(v) {
    if (v) { const ids = off(); shelfEl.innerHTML = `<header><b>Add a widget</b><button class="wshelf-reset">Reset</button></header><div class="wshelf-row">${ids.map(id => `<div class="wcell wz-s"><button class="wg" data-add="${id}" aria-label="Add ${h.name(id)}">${h.inner(id, 's')}</button></div>`).join('') || '<p>Every widget is on your Home.</p>'}</div>`; }
    shelfEl.classList.toggle('on', v); shelfEl.inert = !v; addB.setAttribute('aria-expanded', v);
  }
  function add(id) {
    const e = { id, size: h.start(id) }; L.push(e); const g = h.grid(); if (!g) return;
    reflow(() => { g.insertAdjacentHTML('beforeend', h.cell(e, L.length - 1)); g.lastElementChild.classList.remove('rv'); }); keep(); h.tick(); h.sound('firm'); shelf(off().length > 0);
    const c = cellOf(id); if (!h.calm()) c.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,1.3,.4,1)' });
    c.scrollIntoView({ block: 'center', behavior: h.calm() ? 'auto' : 'smooth' });
  }
  function away(id) {
    const c = cellOf(id); if (!c || c.classList.contains('going') || L.length - cells().filter(x => x.classList.contains('going')).length < 2) return;
    c.classList.add('going'); h.tick(); h.sound('off');
    const end = () => { if (ix(id) < 0) return; reflow(() => { L.splice(ix(id), 1); c.remove(); }); keep(); if (shelfEl.classList.contains('on')) shelf(true); };
    if (h.calm()) return end(); c.animate([{}, { opacity: 0, transform: 'scale(.7)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.then(end, end);
  }
  function press(t) {
    if (t.closest('.wbar-done')) { h.tick(); h.sound('tap'); return edit(false); }
    if (t.closest('.wbar-add')) { h.tick(); h.sound('tap'); return shelf(!shelfEl.classList.contains('on')); }
    const a = t.closest('[data-add]'); if (a) return add(a.dataset.add);
    if (t.closest('.wshelf-reset')) { L = h.initial(); keep(); const g = h.grid(); g.innerHTML = L.map(h.cell).join(''); for (const c of g.children) c.classList.remove('rv'); place(); shelf(true); h.tick(); scrollTo({ top: 0, behavior: h.calm() ? 'auto' : 'smooth' }); }
  }

  return {
    edit, on: () => on, busy: () => !!D,
    /* Home was drawn again: its widgets as they are kept now, editing if it was */
    drawn() { if (!on) return; if (!h.grid()) return edit(false); L = h.list(); for (const c of cells()) c.classList.remove('rv'); place(); }
  };
}
