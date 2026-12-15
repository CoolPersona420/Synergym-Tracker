/* Haptics: one tick, the same on every phone (Settings › Haptics, on by default, kept on this device).

   The vibration library plays it. Android vibrates. iPhone has no web vibration: Safari's one haptic is the tick
   of a switch control (<input type="checkbox" switch>) being flipped, and since iOS 26.5 only a real tap's click
   counts (a hidden switch flipped from a script no longer ticks). So there the library slips an invisible label
   under the finger as it lifts, inside the element tapped: the tap's click lands on it and goes on through the page
   as usual, and when a handler asks for a haptic, the label gets a hidden switch for that same click to flip. One
   tick per tap; a timer can't play one there. Older iPhones, iPads and computers have nothing to feel.
   Android and iOS 18 to 26.4 could play more (a buzz from a timer, a tick per step of a slide), but are held to
   the same (GATE below), so a tap feels the same on every phone, and nothing else is felt on any. */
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

/* Android, and iOS 18 to 26.4, as an iPhone from 26.5 plays it: a tap is felt once, with its click. A tick asked for
   while the click is being handled plays then; one asked for between the finger coming down and the click (a slide,
   a hold) plays with the click (and not at all if none comes: a scroll); one asked for at any other time (a timer,
   the rest's end, typing) isn't felt. */
const GATE = engine === 'vibrate' || engine === 'ios-switch';
let touch = null, click = null;
if (GATE && typeof addEventListener === 'function') {
  const o = { capture: true, passive: true };
  addEventListener('pointerdown', e => { touch = e.isTrusted && e.isPrimary && e.pointerType !== 'mouse' ? { asked: false } : null; }, o);
  addEventListener('pointercancel', e => { if (e.isPrimary) touch = null; }, o);
  addEventListener('click', e => {
    if (!e.isTrusted) return;
    click = { e, felt: !!touch?.asked }; touch = null;
    if (click.felt) feel();
  }, o);
}
function feel(lag = 0) {
  const p = lag > 0 && engine === 'vibrate' ? [{ ...TICK[0], delay: Math.round(lag * 1000) }] : TICK;
  try { play(p); } catch { /* not allowed here */ }
}

/* a tap's tick, whatever the tap was. lag (s): how late its sound reaches the ear; Android waits as long, so the two
   land together (an iPhone's tick can't wait: it is the tap's own). */
export function haptic(lag = 0) {
  if (!coarse.matches || !hapticsOn()) return;
  if (GATE) {
    if (!click || globalThis.event !== click.e) { if (touch) touch.asked = true; return; }
    if (click.felt) return;
    click.felt = true;
  }
  feel(lag);
}
