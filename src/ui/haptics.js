/* Haptics: a light tap under the finger on key taps (Settings › Haptics, on by default, kept on this device).

   Android has navigator.vibrate. iPhone has no web vibration, but Safari (iOS 18 and later) plays its own system
   tap when a switch control (<input type="checkbox" switch>) is flipped, so a hidden one is flipped through its
   label, inside the tap that asked for it. On older iPhones and on computers nothing happens. */
import { isIOS } from '../lib/env.js';

const KEY = 'sg-haptics';
const coarse = typeof matchMedia === 'function' ? matchMedia('(pointer:coarse)') : { matches: false };

export const hapticsOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export function setHaptics(on) { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }
/* only phones and tablets have anything to feel */
export const canHaptic = () => coarse.matches && (isIOS() || 'vibrate' in navigator);

function iosTap() {
  /* a fresh hidden switch each time, flipped through its label and taken away again */
  const label = document.createElement('label'), box = document.createElement('input');
  label.setAttribute('aria-hidden', 'true'); label.style.display = 'none';
  box.type = 'checkbox'; box.setAttribute('switch', ''); box.tabIndex = -1;
  /* its clicks stop here, so nothing listening on the page takes them for a tap of its own */
  label.addEventListener('click', e => e.stopPropagation()); box.addEventListener('click', e => e.stopPropagation());
  label.appendChild(box); document.head.appendChild(label);
  label.click(); label.remove();
}

/* one tap; ms is how long on Android (iPhone's is fixed) */
export function haptic(ms = 8) {
  if (!coarse.matches || !hapticsOn()) return;
  try { if (isIOS()) iosTap(); else if (navigator.vibrate) navigator.vibrate(ms); } catch { /* not allowed here */ }
}
