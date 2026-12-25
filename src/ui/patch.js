/* Draws a page again where it stands (main.js, render).

   Every change in the app draws its page from scratch, as text. Putting that text in as it is threw away everything on
   the screen and made it anew: glass was rebuilt, animations stopped halfway, pictures and scrollers started over, and
   an iPhone flickered. Here the new page is made off the screen and compared with the one that's on it: what is the
   same is left alone, what changed is changed in place, and only what is new is added.

   The page ends up exactly as if it had been drawn from scratch, but for what other parts of the app have put on it and
   still need: a few classes and measures (STAY, VARS), an animation still running (ONCE), and nodes of their own (OWN;
   among them the label an iPhone's tick is played on, which sits in the button being tapped, see ui/haptics.js). */
const STAY = new Set(['pill', 'lz', 'more-l', 'more-r', 'rv-wait', 'rv-in', 'rv-old', 'stuck', 'lq-hide']);
const ONCE = new Set(['a-in', 'a-pop', 'pop-on']);
const VARS = ['--x', '--w', '--i', '--ri', '--at', '--lg-r', '--fa', '--fe'];
const OWN = '.lens,.gl,.lq-tint,.sw-was,vibration-relay';
/* two of a kind that stand for different things are never turned into one another */
const KEYS = ['data-item', 'data-set', 'data-id', 'data-w', 'data-day', 'data-k', 'data-v', 'data-t', 'data-i', 'data-act', 'data-f', 'data-fx', 'type'];
/* a split's day that becomes the next one, or stops being it, shows its old look over the new one: it needs both */
const swap = (a, b) => a.classList.contains('sw-d') && a.classList.contains('nx') !== b.classList.contains('nx');
/* drawn by the app itself, not by the page (the emblem on Consistency): left as it is */
const HOLD = '.tp-big';

const isEl = n => n.nodeType === 1;
const own = n => isEl(n) && n.matches(OWN);
const next = n => { while (n && own(n)) n = n.nextSibling; return n; };
const first = e => (e.getAttribute('class') || '').trim().split(/\s+/).find(c => !STAY.has(c) && !ONCE.has(c)) || '';
function same(a, b) {
  if (a.nodeType !== b.nodeType) return false;
  if (!isEl(a)) return true;
  if (a.nodeName !== b.nodeName || a.id !== b.id || first(a) !== first(b)) return false;
  for (const k of KEYS) if (a.getAttribute(k) !== b.getAttribute(k)) return false;
  if (swap(a, b)) return false;
  /* a field being typed in is made anew, which also puts the keyboard away */
  return !(a === document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName));
}
const live = a => { try { return a.getAnimations().some(x => x.playState === 'running'); } catch { return false; } };
function classes(a, b) {
  const was = a.getAttribute('class') || '', now = b.getAttribute('class') || ''; if (was === now) return;
  const want = now.split(/\s+/).filter(Boolean), has = was.split(/\s+/).filter(Boolean); let run = null;
  for (const c of has) if (!want.includes(c) && (STAY.has(c) || (ONCE.has(c) && (run ??= live(a))))) want.push(c);
  if (want.length !== has.length || want.some(c => !has.includes(c))) a.setAttribute('class', want.join(' '));
}
function style(a, b) {
  const was = a.getAttribute('style'), now = b.getAttribute('style'); if (was === now) return;
  const keep = VARS.map(v => [v, a.style.getPropertyValue(v)]).filter(([v, x]) => x && !b.style.getPropertyValue(v));
  if (now) a.setAttribute('style', now); else a.removeAttribute('style');
  for (const [v, x] of keep) a.style.setProperty(v, x);
}
function attrs(a, b) {
  for (const { name, value, namespaceURI } of b.attributes) if (name !== 'class' && name !== 'style' && a.getAttribute(name) !== value) a.setAttributeNS(namespaceURI, name, value);
  for (const { name } of [...a.attributes]) if (name !== 'class' && name !== 'style' && !b.hasAttribute(name)) a.removeAttribute(name);
  classes(a, b); style(a, b);
}
function patch(a, b) {
  if (!isEl(a)) { if (a.data !== b.data) a.data = b.data; return; }
  attrs(a, b); if (a._h != null) a._h = null;
  /* a number still rolling to the same end goes on; to another, it stops */
  if (a._run != null) { if (a._run === b.textContent) return; a._run = null; }
  if (!a.matches(HOLD)) kids(a, b);
  /* what a field shows is not what its tag says once it's been used */
  if (a.nodeName === 'INPUT') { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.checked; else if (a.type !== 'file' && a.value !== b.value) a.value = b.value; }
  else if (/^(TEXTAREA|SELECT)$/.test(a.nodeName) && a.value !== b.value) a.value = b.value;
}
/* something new: simply there, also while the page around it is still coming in */
function fresh(n) {
  if (isEl(n)) for (const e of [n, ...n.querySelectorAll('.rv')]) if (e.classList.contains('rv')) e.classList.add('rv-old');
  return n;
}
function kids(a, b) {
  let x = next(a.firstChild);
  for (let n = b.firstChild, after; n; n = after) {
    after = n.nextSibling;
    if (x && same(x, n)) { const y = x; x = next(x.nextSibling); patch(y, n); continue; }
    /* it stands further down (what was before it went, or it moved up), or it's new */
    let s = x && next(x.nextSibling); while (s && !same(s, n)) s = next(s.nextSibling);
    if (s && isEl(s)) {
      let stays = false; for (let m = after; m && !stays; m = m.nextSibling) stays = same(x, m);
      if (stays) a.insertBefore(s, x); else { while (x !== s) { const y = next(x.nextSibling); x.remove(); x = y; } x = next(s.nextSibling); }
      patch(s, n);
    } else a.insertBefore(fresh(n), x);
  }
  while (x) { const y = next(x.nextSibling); x.remove(); x = y; }
}

/* root shows html from now on */
export function redraw(root, html) {
  const t = document.createElement('template'); t.innerHTML = html;
  kids(root, t.content);
}
