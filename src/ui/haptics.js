/* Haptics: one tick, the same on every phone (Settings › Haptics, on by default, kept on this device).

   The vibration library plays it. Android vibrates. iPhone has no web vibration: Safari's one haptic is the tick
   of a switch control (<input type="checkbox" switch>) being flipped, and since iOS 26.5 only a real tap's click
   counts (a hidden switch flipped from a script no longer ticks). So there the library slips an invisible label
   under the finger as it lifts, inside the element tapped: the tap's click lands on it and goes on through the page
   as usual, and when a handler asks for a haptic, the label gets a hidden switch for that same click to flip. One
   tick per tap; a timer can't play one there. Older iPhones, iPads and computers have nothing to feel.
   Android and iOS 18 to 26.4 could play more, but are held to the same (see TAP below), so a tap feels the same on
   every phone. */
import { haptic as play, engine } from 'vibration';

/* Most taps here draw the page again in their click handler, which throws away the button tapped, and the label in
   it with it, before the click is done: the label's switch was never flipped, and nothing was felt. So a label
   taken out of the page along with what it was in is put straight back, at the end of the page, in time for the
   click to finish on it, and only then: outside a click, a stray one would catch the next tap there. One the
   library takes out itself (its tap is over) is left out, and forgotten. */
if (engine === 'ios-relay' && typeof MutationObserver === 'function') {
  let relay = null, clicking = false;
  addEventListener('click', e => { if (!e.isTrusted) return; clicking = true; setTimeout(() => { clicking = false; }, 0); }, { capture: true, passive: true });
  new MutationObserver(recs => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.localName === 'vibration-relay') relay = n;
      for (const n of r.removedNodes) if (n === relay && !relay.isConnected) relay = null;
    }
    if (clicking && relay && !relay.isConnected) document.body.append(relay);
  }).observe(document.documentElement, { childList: true, subtree: true });
}

const KEY = 'sg-haptics';
const coarse = typeof matchMedia === 'function' ? matchMedia('(pointer:coarse)') : { matches: false };

export const hapticsOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export function setHaptics(on) { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }
/* only phones and tablets that can play one */
export const canHaptic = () => coarse.matches && engine !== 'none';

/* The one tick every tap is felt as: crisp and short, as near an iPhone's as a vibration motor gets. */
export const TICK = [{ duration: 10 }];
/* What an iPhone can't feel at all, so only Android plays it: the end of a rest, firm enough for a pocket (each of
   the last three seconds, the last firmer, then go: a clack, two bowls, their hum, as it sounds in ui/sound.js), and
   each step of a slide (a dial, a switch, the dock), as the TICK. */
export const REST = {
  count: [{ duration: 24 }], last: [{ duration: 32 }],
  go: [{ duration: 60 }, { delay: 110, duration: 90 }, { duration: 240, intensity: .25 }]
};
const ANDROID = engine === 'vibrate';

/* Android, and iOS 18 to 26.4, as an iPhone from 26.5 plays it: a tap is felt once, with its click. A tick asked for
   while the click is being handled plays then; one asked for between the finger coming down and the click plays with
   the click (and not at all if none comes: a scroll); one asked for at any other time (a timer, typing) isn't felt. */
const GATE = ANDROID || engine === 'ios-switch';
let touch = null, click = null;
if (GATE && typeof addEventListener === 'function') {
  const o = { capture: true, passive: true };
  addEventListener('pointerdown', e => { touch = e.isTrusted && e.isPrimary && e.pointerType !== 'mouse' ? { asked: false } : null; }, o);
  addEventListener('pointercancel', e => { if (e.isPrimary) touch = null; }, o);
  addEventListener('click', e => {
    if (!e.isTrusted) return;
    click = { e, felt: !!touch?.asked }; touch = null;
    if (click.felt) feel(TICK);
  }, o);
}
function feel(p, lag = 0) {
  if (lag > 0 && ANDROID) p = [{ ...p[0], delay: (p[0].delay || 0) + Math.round(lag * 1000) }, ...p.slice(1)];
  try { play(p); } catch { /* not allowed here */ }
}

/* a tap's tick, whatever the tap was (kind: the sound it makes, ui/sound.js). lag (s): how late its sound reaches
   the ear; Android waits as long, so the two land together (an iPhone's tick can't wait: it is the tap's own). On
   Android, the rest's end (kind count, with its second n; go) and a slide's steps (slide) play whenever asked. */
export function haptic(kind = 'tap', { lag = 0, n, slide = false } = {}) {
  if (!coarse.matches || !hapticsOn()) return;
  const rest = kind === 'count' || kind === 'go';
  if (ANDROID && (rest || slide)) return feel(rest ? kind === 'go' ? REST.go : n === 1 ? REST.last : REST.count : TICK, lag);
  if (rest) return;
  if (GATE) {
    if (!click || globalThis.event !== click.e) { if (touch) touch.asked = true; return; }
    if (click.felt) return;
    click.felt = true;
  }
  feel(TICK, lag);
}
