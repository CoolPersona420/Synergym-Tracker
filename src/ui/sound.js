/* Sounds: a soft click under the finger on taps, a tick for each step of a dial, knob or switch, and the rest timer's
   countdown and chime. All of it is made here (Web Audio), with no sound files.

   Two settings: Settings › Feel › Sounds (the clicks and ticks, on by default, kept on this device) and Settings ›
   Rest sound (the rest timer's countdown and chime, kept with your profile).

   The audio engine is slow to make (tens of milliseconds on a phone), so it's made once while nothing else is
   happening and only woken by a tap, never made in the middle of one. It sleeps again after a quiet half minute
   unless a rest is running. On iPhone the sounds play alongside your music and follow the silent switch. */

const KEY = 'sg-sounds';
let ctx = null, out = null, noise = null, quietT = 0, keepAwake = () => false;

export const soundsOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export function setSounds(on) { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }

function make() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return null;
  /* iPhone: mix with whatever is playing, and stay quiet when the phone is on silent */
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ }
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
  out = ctx.createGain(); out.gain.value = 1; out.connect(ctx.destination);
  /* a short burst of noise, the body of every click (seeded, so it sounds the same each time) */
  const n = Math.round(ctx.sampleRate * 0.06), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let s = 12345; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; }
  noise = b;
  return ctx;
}
function wake() {
  const c = make(); if (!c) return null;
  if (c.state !== 'running') c.resume().catch(() => {});
  return c;
}
/* once the app has drawn: make the engine when the phone is idle, wake it with the first tap (a browser only lets
   sound start from one), and let it sleep after a quiet half minute */
export function prepareSound({ awake = () => false } = {}) {
  keepAwake = awake;
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  idle(() => make(), { timeout: 4000 });
  for (const t of ['pointerup', 'keydown', 'touchend']) addEventListener(t, () => { if (!ctx || ctx.state !== 'running') wake(); }, { capture: true, passive: true });
}
function rest() {
  clearTimeout(quietT);
  quietT = setTimeout(() => { if (ctx && ctx.state === 'running' && !keepAwake()) ctx.suspend().catch(() => {}); else if (keepAwake()) rest(); }, 30000);
}

/* one layer: a filtered click of noise, or a tone that falls in pitch, both shaped to die away fast */
function click(t, { f = 2400, q = 1.2, vol = .2, dur = .012, type = 'bandpass' }) {
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(fl); fl.connect(g); g.connect(out); src.start(t); src.stop(t + dur + .01);
}
function tone(t, { f = 880, f2 = f, vol = .15, dur = .08, type = 'sine', attack = .002 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
}
const SOUNDS = {
  /* a button: a soft, woody tap */
  tap: t => { click(t, { f: 2300, q: 1.4, vol: .16, dur: .014 }); tone(t, { f: 720, f2: 420, vol: .05, dur: .03 }); },
  /* one step of a dial, knob or switch: a small, dry tick */
  tick: t => click(t, { f: 4200, q: 2.2, vol: .11, dur: .006 }),
  /* a round number on a dial: a firmer tick with a little body */
  firm: t => { click(t, { f: 3000, q: 1.6, vol: .16, dur: .01 }); tone(t, { f: 260, f2: 150, vol: .1, dur: .04 }); },
  /* the end of a range: a dull bump */
  bump: t => { click(t, { f: 700, q: .9, vol: .2, dur: .02, type: 'lowpass' }); tone(t, { f: 130, f2: 80, vol: .16, dur: .07 }); },
  /* a switch going on rises, going off falls */
  on: t => { click(t, { f: 3000, q: 1.6, vol: .15, dur: .01 }); tone(t, { f: 620, f2: 900, vol: .05, dur: .05 }); },
  off: t => { click(t, { f: 1900, q: 1.6, vol: .15, dur: .01 }); tone(t, { f: 620, f2: 400, vol: .05, dur: .05 }); },
  /* a set ticked off: a stamp, with a bright edge */
  done: t => { click(t, { f: 1700, q: 1, vol: .2, dur: .018 }); tone(t, { f: 540, f2: 360, vol: .12, dur: .07 }); tone(t + .03, { f: 1320, vol: .045, dur: .18 }); },
  /* the rest timer's last three seconds */
  count: t => tone(t, { f: 988, vol: .16, dur: .09, type: 'triangle' }),
  /* rest over: two rising notes, loud enough for a gym */
  go: t => { tone(t, { f: 784, vol: .3, dur: .22, type: 'triangle' }); tone(t + .16, { f: 1175, vol: .3, dur: .34, type: 'triangle' }); }
};
/* play a sound. The clicks follow the Sounds setting; the rest timer passes force, as it has its own (Rest sound). */
export function sound(kind, { force = false } = {}) {
  if (!force && !soundsOn()) return;
  const fn = SOUNDS[kind]; if (!fn) return;
  const c = ctx && ctx.state === 'running' ? ctx : wake(); if (!c) return;
  try { fn(c.currentTime + .004); } catch { /* the engine went away */ }
  rest();
}
