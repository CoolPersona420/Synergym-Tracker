/* Haptics: a light tap under the finger on key taps (Settings › Haptics, on by default, kept on this device).

   The vibration library plays them. Android vibrates. iPhone has no web vibration: Safari's one haptic is the tick
   of a switch control (<input type="checkbox" switch>) being flipped, and since iOS 26.5 only a real tap's click
   counts (a hidden switch flipped from a script no longer ticks). So there the library slips an invisible label
   under the finger as it lifts, inside the element tapped: the tap's click lands on it and goes on through the page
   as usual, and when a handler asks for a haptic, the label gets a hidden switch for that same click to flip. One
   tick per tap; a timer can't play one there. iOS 18 to 26.4 still tick for a script; older iPhones, iPads and
   computers have nothing to feel. */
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

/* one tap; ms is how long on Android, or an on/off pattern (iPhone's tick is fixed) */
export function haptic(ms = 8) {
  if (!coarse.matches || !hapticsOn()) return;
  try { play(ms); } catch { /* not allowed here */ }
}
