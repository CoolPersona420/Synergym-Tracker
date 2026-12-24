/* How often this phone draws. One saving power (an iPhone in Low Power Mode, or too warm) redraws an app 30 times a
   second instead of 60, and nothing tells the page. It shows, though: every frame then takes twice as long. So now and
   then, as you touch the screen, eight frames are timed. While they come at half speed <html> has .eco: what moves is
   then only what the graphics chip moves by itself, which goes on at full speed, and what the app would have to redraw
   for every frame is left out (style.css, "Power saving"; liquid.js, glass.js, and route in main.js). */
import { webkit } from './env.js';

const N = 8, SLOW = 28, QUICK = 24, EVERY = 6000;   /* frames timed; ms a frame takes at half and at full speed; ms between looks */
let on = false, timing = false, looked = -EVERY, streak = 0, flips = 0;
const hooks = new Set();
export const eco = () => on;
export const onEco = f => hooks.add(f);

/* what eight gaps between frames say: true (half speed), false (full speed) or null (can't tell). A busy moment makes
   some frames late, never all: it is half speed only if hardly one of them was quick */
export function halfSpeed(gaps) {
  if (gaps.length < 4) return null;
  const s = [...gaps].sort((a, b) => a - b);
  /* (much slower than half speed is a phone that's busy, not one that saves power) */
  return s[1] >= SLOW ? (s[s.length >> 1] <= 40 ? true : null) : s[1] < QUICK ? false : null;
}
export function setEco(v) {
  if (on === v) return; on = v; if (v) flips++;
  document.documentElement.classList.toggle('eco', v); for (const f of hooks) f(v);
}
/* it takes two looks in a row to change, and a phone that needed it twice keeps it until the app is opened again */
export function note(slow) {
  if (slow == null || slow === on) { streak = 0; return; }
  if (++streak < 2) { looked = -EVERY; setTimeout(look, 300); return; }
  streak = 0; if (!slow && flips > 1) return; setEco(slow);
}
function look() {
  if (timing || document.hidden || performance.now() - looked < EVERY) return;
  /* Chrome slows its own clock when nothing on screen changes, which says nothing about the phone */
  if (!webkit && !document.getAnimations().some(a => a.playState === 'running')) return;
  timing = true; looked = performance.now(); const t = [];
  const frame = now => {
    if (document.hidden) { timing = false; return; }
    t.push(now); if (t.length <= N) return requestAnimationFrame(frame);
    timing = false; note(halfSpeed(t.slice(1).map((x, i) => x - t[i])));
  };
  requestAnimationFrame(frame);
}
export function initPace() {
  /* driven by a test, the app draws as fast as that machine manages, which says nothing either */
  if (navigator.webdriver) return;
  addEventListener('pointerdown', () => setTimeout(look, 0), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { looked = -EVERY; if (!document.hidden) setTimeout(look, 400); });
  look();
}
