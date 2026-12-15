/* Haptics: each tap felt as it sounds (FEEL below; Settings › Haptics, on by default, kept on this device).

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

/* What each moment feels like, shaped like its sound (ui/sound.js): when it lands, how hard, how it dies away.
   Pulses of { delay, duration (ms), intensity (0 to 1) }: Android plays them as written, iPhone up to iOS 26.4 as a
   tick a pulse, and from 26.5 one tick per tap. */
export const FEEL = {
  tap: [{ duration: 9, intensity: .6 }], // a key bottoming out
  tick: [{ duration: 5 }], // a detent: the lightest there is
  firm: [{ duration: 12, intensity: .8 }], // a deeper notch
  bump: [{ duration: 16, intensity: .9 }, { delay: 36, duration: 10, intensity: .5 }], // a rubber stop, met twice
  on: [{ duration: 4 }, { delay: 14, duration: 10 }], // a latch: over the cam, then seated, crisp
  off: [{ duration: 4 }, { delay: 18, duration: 12, intensity: .7 }], // the same, seated dull
  done: [{ duration: 18 }, { delay: 30, duration: 60, intensity: .2 }], // a plate's thunk, then its ring
  lift: [{ duration: 6, intensity: .5 }], // the plate lifted off
  count: [{ duration: 24 }], // a clapper's clack (firm enough for a pocket)
  go: [{ duration: 60 }, { delay: 110, duration: 90 }, { duration: 240, intensity: .25 }], // a clack, two bowls, their hum
  start: [{ duration: 6, intensity: .5 }, { delay: 84, duration: 36 }, { duration: 80, intensity: .25 }], // ka-DON
  finish: [{ duration: 30 }, { delay: 110, duration: 16, intensity: .7 }, { delay: 114, duration: 16, intensity: .7 }, { duration: 200, intensity: .15 }], // three bowls
  discard: [{ duration: 10, intensity: .6 }, { delay: 14, duration: 10, intensity: .5 }, { delay: 16, duration: 8 }, { delay: 22, duration: 6 }, { delay: 30, duration: 5 }], // a brush, thinning out
  theme: [{ duration: 8, intensity: .7 }, { delay: 77, duration: 6 }] // two drops of water
};

/* a moment's feel (FEEL), or a plain tap of ms. lag (s): how late its sound reaches the ear; Android waits as long,
   so the two land together (an iPhone's tick can't wait: it is the tap's own). n: the countdown's second, the last
   one firmer. */
export function haptic(kind = 'tap', { lag = 0, n } = {}) {
  if (!coarse.matches || !hapticsOn()) return;
  let p = typeof kind === 'string' ? FEEL[kind] : kind; if (!p) return;
  if (kind === 'count' && n === 1) p = [{ duration: 32 }];
  if (lag > 0 && engine === 'vibrate' && Array.isArray(p) && typeof p[0] === 'object') p = [{ ...p[0], delay: (p[0].delay || 0) + Math.round(lag * 1000) }, ...p.slice(1)];
  try { play(p); } catch { /* not allowed here */ }
}
