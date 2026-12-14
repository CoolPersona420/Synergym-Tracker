/* Haptics: a light tap under the finger on key taps (Settings › Haptics, on by default, kept on this device).

   The vibration library plays them. Android vibrates. iPhone has no web vibration: Safari's one haptic is the tick
   of a switch control (<input type="checkbox" switch>) being flipped, and since iOS 26.5 only a real tap's click
   counts (a hidden switch flipped from a script no longer ticks). So there the library slips an invisible label
   under the finger as it lifts, inside the element tapped: the tap's click lands on it and goes on through the page
   as usual, and when a handler asks for a haptic, the label gets a hidden switch for that same click to flip. One
   tick per tap; a timer can't play one there. iOS 18 to 26.4 still tick for a script; older iPhones, iPads and
   computers have nothing to feel. */
import { haptic as play, engine } from 'vibration';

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
