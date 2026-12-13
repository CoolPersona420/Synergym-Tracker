/* Sounds: a soft click under the finger on taps, a tick for each step of a dial or switch, a sound of its own for the
   big moments (starting a session, finishing one, discarding one, a new theme), and the rest timer's countdown and
   chime. All of it is made here (Web Audio), with no sound files.

   Two settings: Settings › Feel › Sounds (the clicks and ticks, on by default, kept on this device) and Settings ›
   Rest sound (the rest timer's countdown and chime, kept with your profile).

   The audio engine is slow to make (tens of milliseconds on a phone), so it's made once while nothing else is
   happening and only woken by a tap, never made in the middle of one. It sleeps again after a quiet half minute
   unless a rest is running. On iPhone the sounds play alongside your music and follow the silent switch. */

const KEY = 'sg-sounds';
let ctx = null, out = null, noise = null, dest = null, last = null, quietT = 0, keepAwake = () => false;

export const soundsOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export function setSounds(on) { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }

function make() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return null;
  /* iPhone: mix with whatever is playing, and stay quiet when the phone is on silent */
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ }
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
  out = ctx.createGain(); out.gain.value = 1; out.connect(ctx.destination);
  /* half a second of noise: its start is the body of every click, the whole of it a swish (seeded, so it sounds the
     same each time) */
  const n = Math.round(ctx.sampleRate * 0.5), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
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

/* one layer: a filtered click of noise, a tone that slides in pitch, a breath of noise whose colour moves (a swish),
   or a struck note that rings. Each goes to the sound it's part of (dest). */
function click(t, { f = 2400, q = 1.2, vol = .2, dur = .012, type = 'bandpass' }) {
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(fl); fl.connect(g); g.connect(dest); src.start(t); src.stop(t + dur + .01);
}
function tone(t, { f = 880, f2 = f, vol = .15, dur = .08, type = 'sine', attack = .002 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
}
function sweep(t, { f = 1200, f2 = f, q = 1, vol = .1, dur = .25, type = 'bandpass', attack = .03 }) {
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(fl); fl.connect(g); g.connect(dest); src.start(t); src.stop(t + dur + .02);
}
function bell(t, { f, vol = .1, dur = .5 }) {
  tone(t, { f, vol, dur, attack: .004 });
  tone(t, { f: f * 2, vol: vol * .3, dur: dur * .55, attack: .003 });
  tone(t, { f: f * 3, vol: vol * .1, dur: dur * .3, attack: .002 });
}
const SOUNDS = {
  /* a button: a soft, woody tap */
  tap: t => { click(t, { f: 2300, q: 1.4, vol: .16, dur: .014 }); tone(t, { f: 720, f2: 420, vol: .05, dur: .03 }); },
  /* one step of a dial or switch: a small, dry tick */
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
  go: t => { tone(t, { f: 784, vol: .3, dur: .22, type: 'triangle' }); tone(t + .16, { f: 1175, vol: .3, dur: .34, type: 'triangle' }); },
  /* a session starts: a low thump, a lift, and a rising fifth (C, G) */
  start: t => {
    click(t, { f: 900, q: .8, vol: .18, dur: .02, type: 'lowpass' }); tone(t, { f: 150, f2: 60, vol: .2, dur: .13 });
    sweep(t, { f: 500, f2: 2600, q: .9, vol: .045, dur: .18, attack: .12 });
    tone(t + .06, { f: 523.25, vol: .09, dur: .15, type: 'triangle' }); tone(t + .13, { f: 783.99, vol: .1, dur: .3, type: 'triangle' });
  },
  /* a session finished: a major chord struck up the notes (C, E, G, C), ringing out */
  finish: t => {
    click(t, { f: 1700, q: 1, vol: .14, dur: .016 });
    bell(t, { f: 523.25, vol: .08, dur: .6 }); bell(t + .07, { f: 659.25, vol: .075, dur: .6 });
    bell(t + .14, { f: 783.99, vol: .075, dur: .65 }); bell(t + .22, { f: 1046.5, vol: .09, dur: 1 });
  },
  /* a session discarded or deleted: swept away, falling */
  discard: t => {
    sweep(t, { f: 3000, f2: 280, q: 1.1, vol: .12, dur: .32, attack: .02 });
    tone(t, { f: 440, f2: 150, vol: .08, dur: .28, type: 'triangle' }); tone(t + .02, { f: 330, f2: 110, vol: .05, dur: .26 });
  },
  /* a new theme: an airy shimmer rising, and two glassy pings (G, D) */
  theme: t => {
    sweep(t, { f: 1800, f2: 7500, q: 1.4, vol: .05, dur: .24, attack: .09 });
    bell(t + .04, { f: 1567.98, vol: .05, dur: .35 }); bell(t + .1, { f: 2349.32, vol: .04, dur: .45 });
  }
};
/* the tap a finger just made, taken back: a moment with its own sound plays that instead (main.js cue) */
export function hush() {
  if (!ctx || !last || ctx.currentTime - last.at > .05) return;
  try { last.bus.gain.cancelScheduledValues(ctx.currentTime); last.bus.gain.setTargetAtTime(0, ctx.currentTime, .002); } catch { /* gone */ }
  last = null;
}
/* play a sound. The clicks follow the Sounds setting; the rest timer passes force, as it has its own (Rest sound). */
export function sound(kind, { force = false } = {}) {
  if (!force && !soundsOn()) return;
  const fn = SOUNDS[kind]; if (!fn) return;
  const c = ctx && ctx.state === 'running' ? ctx : wake(); if (!c) return;
  /* each sound on its own bus, so a tap can be taken back (hush) */
  try { dest = c.createGain(); dest.connect(out); last = { bus: dest, at: c.currentTime }; fn(c.currentTime + .004); } catch { /* the engine went away */ }
  rest();
}
