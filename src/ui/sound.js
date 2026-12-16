/* Sounds, made of real things being touched: a key bottoming out under a tap, a camera lens's aperture ring for each
   step of the weight and reps dial, a watch crown's detent for each step of a slide (the dock, a switch), a latch for a
   switch, an iron plate seated on the bar for a set ticked off, wooden clappers (hyoshigi) counting
   down a rest and temple bowls (rin) ending it, a taiko drum to start a session, bowls ringing out to finish one, a
   brush across paper to discard one and a drop of water and a ring of glass for a new theme. The materials are the
   app's own: Japanese wood, bronze and paper from its themes, the gym's iron, and water and glass for Liquid Glass.

   Each is made here (Web Audio, no sound files) the way a struck thing sounds: a contact (a few milliseconds of
   coloured noise) and the thing's own modes, partials at its own mostly inharmonic ratios, each dying away at its own
   rate, then a breath of a small room. Every play varies a little in pitch and level, as a real object does, and a
   dial spun fast clicks lighter. Each is felt as the same tick (ui/haptics.js), the one an iPhone can play.

   Two settings: Settings › Feel › Sounds (the clicks and ticks, on by default, kept on this device) and Settings ›
   Rest sound (the rest timer's countdown and chime, kept with your profile).

   The audio engine is slow to make (tens of milliseconds on a phone), so it's made once while nothing else is
   happening and only woken by a tap, never made in the middle of one. It sleeps again after a quiet half minute
   unless a rest is running. On iPhone the sounds play alongside your music and follow the silent switch. */

const KEY = 'sg-sounds';
let ctx = null, out = null, room = null, noise = null, grain = null, curve = null, dest = null, last = null, quietT = 0, keepAwake = () => false;
let P = 1, L = 1, tickAt = -1, dialAt = -1;

export const soundsOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export function setSounds(on) { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '0'); } catch { /* private mode */ } }

/* what every sound is made from: half a second of noise and of paper's grain (sparse little crackles), both seeded so
   they're the same each time, a soft saturation (warmth a phone's small speaker can still carry) and a small room */
function stock(c) {
  const n = Math.round(c.sampleRate * .5), buf = () => c.createBuffer(1, n, c.sampleRate);
  let s = 12345; const r = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1;
  noise = buf(); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = r();
  grain = buf(); const e = grain.getChannelData(0);
  for (let i = 0; i < n; i++) if (r() > .99) { const a = r(); for (let k = 0; k < 24 && i + k < n; k++) e[i + k] += a * Math.exp(-k / 5) * (k % 2 ? -1 : 1); }
  curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(2.2 * (i / 511.5 - 1)) / Math.tanh(2.2);
  /* the room: a few early reflections and a short, dark tail, a little different in each ear */
  const m = Math.round(c.sampleRate * .16), ir = c.createBuffer(2, m, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const x = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < m; i++) { lp += (r() - lp) * .35; x[i] = lp * Math.exp(-i / (c.sampleRate * .035)); }
    for (const [ms, g] of [[3.1, .5], [7.3, .35], [11.9, .25], [17.2, .15]]) x[Math.round((ms + ch * .4) * c.sampleRate / 1000)] += ch ? -g : g;
  }
  room = c.createConvolver(); room.buffer = ir; room.connect(out);
}
/* the ceiling's curve, for input halved (so it reaches twice full scale): straight up to -4 dBFS, then bending
   smoothly towards -1 dBFS */
export function ceiling() {
  const n = 4097, c = new Float32Array(n), K = .63, C = .89;
  for (let i = 0; i < n; i++) { const x = 2 * (i / (n - 1) * 2 - 1), a = Math.abs(x); c[i] = a <= K ? x : Math.sign(x) * (K + (C - K) * Math.tanh((a - K) / (C - K))); }
  return c;
}
function make() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return null;
  /* iPhone: mix with whatever is playing, and stay quiet when the phone is on silent */
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ }
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
  out = ctx.createGain(); out.gain.value = 1;
  /* a ceiling: however many sounds pile up, nothing reaches the speaker over -1 dBFS (and nothing clips); a sound on
     its own peaks well under -4 dBFS, where it starts, so it is never touched */
  const pre = ctx.createGain(), cap = ctx.createWaveShaper(); pre.gain.value = .5; cap.curve = ceiling();
  out.connect(pre); pre.connect(cap); cap.connect(ctx.destination);
  try { stock(ctx); } catch { ctx = null; return null; }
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
/* how late a sound reaches the ear (seconds): a haptic waits this long, so the two land together (Android) */
export function soundLag(force = false) {
  if (!ctx || ctx.state !== 'running' || !(force || soundsOn())) return 0;
  return Math.min(.04, (ctx.baseLatency || 0) + (ctx.outputLatency || 0)) + .004;
}

/* ---------- what a sound is made of ---------- */
/* a gain, silent until its sound sets it. (A new gain is 1 until told otherwise, and a source can start a sample before
   the time its gain is set for: that one sample went out at full level, a click as loud as -5 dBFS on a tick.) */
const amp = () => { const g = ctx.createGain(); g.gain.value = 0; return g; };
/* no two the same: a little pitch (p) and level (l) of its own each time */
const vary = (p, l) => { P = 1 + (Math.random() * 2 - 1) * p; L = 1 + (Math.random() * 2 - 1) * l; };
/* the contact: a few milliseconds of coloured noise (a fingertip, a stick, a mallet, a plate meeting the collar) */
function hit(t, { f, q = .8, vol, dur = .005, type = 'bandpass' }) {
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = amp();
  src.buffer = noise; fl.type = type; fl.frequency.value = f * P; fl.Q.value = q;
  g.gain.setValueAtTime(vol * L, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(fl); fl.connect(g); g.connect(dest); src.start(t, Math.random() * .35); src.stop(t + dur + .01);
}
/* one way a struck thing rings: a partial at f dying away over `decay` s (to -40 dB), a touch sharp for its first
   moment as the struck thing is. `beat` splits it into two close pitches, so it shimmers as bronze and iron do. */
function mode(t, f, vol, decay, beat = 0) {
  const g = amp(), k = beat ? .5 : 1, end = t + decay * 1.5;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * L * k, t + .0012); g.gain.setTargetAtTime(.0001, t + .0012, decay / 4.6);
  g.connect(dest);
  for (const d of beat ? [-beat / 2, beat / 2] : [0]) {
    const o = ctx.createOscillator(), fr = f * P + d;
    o.frequency.setValueAtTime(fr * 1.012, t); o.frequency.exponentialRampToValueAtTime(fr, t + .012);
    o.connect(g); o.start(t); o.stop(end);
  }
}
/* a struck thing: its modes as [ratio to f, level, decay, beat] */
const strike = (t, f, modes) => { for (const [r, vol, decay, beat] of modes) mode(t, f * r, vol, decay, beat); };
/* a drum skin: its pitch drops as it settles, warmed so a phone's small speaker still hears it */
function drum(t, { f, f2, vol, decay }) {
  const o = ctx.createOscillator(), g = amp(), w = ctx.createWaveShaper();
  o.frequency.setValueAtTime(f * P, t); o.frequency.exponentialRampToValueAtTime(f2 * P, t + .16);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * L, t + .003); g.gain.setTargetAtTime(.0001, t + .003, decay / 4.6);
  w.curve = curve; o.connect(g); g.connect(w); w.connect(dest); o.start(t); o.stop(t + decay * 1.5);
}
/* a brush dragged across paper: noise whose colour falls, and the paper's grain, rough at first, thinning out */
function brush(t, { f, f2, vol, dur }) {
  for (const [buf, v, type, a, h] of [[noise, vol, 'bandpass', .045, .5], [grain, vol * 2.2, 'highpass', .012, .25]]) {
    const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = amp();
    src.buffer = buf; fl.type = type; fl.Q.value = .8;
    if (type === 'bandpass') { fl.frequency.setValueAtTime(f * P, t); fl.frequency.exponentialRampToValueAtTime(f2 * P, t + dur); } else fl.frequency.value = 2400;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * L, t + a); g.gain.setTargetAtTime(.0001, t + dur * h, dur * .16);
    src.connect(fl); fl.connect(g); g.connect(dest); src.start(t, Math.random() * .1); src.stop(t + dur * 1.6);
  }
}
/* a drop of water: a bubble's ring, rising fast */
function drop(t, { f, f2, vol }) {
  const o = ctx.createOscillator(), g = amp();
  o.frequency.setValueAtTime(f * P, t); o.frequency.exponentialRampToValueAtTime(f2 * P, t + .05);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * L, t + .004); g.gain.setTargetAtTime(.0001, t + .012, .016);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + .12);
}
/* a rin, a small temple bowl: the wooden mallet's knock, then partials at a bowl's ratios, each a slowly beating pair */
const bowl = (t, f, v, len = 1) => {
  hit(t, { f: 1100, q: .9, vol: v * .5, dur: .006 });
  strike(t, f, [[1, v, 2.4 * len, .9], [2.71, v * .5, 1.5 * len, 1.7], [5.06, v * .22, .8 * len, 2.6], [8.03, v * .08, .45 * len]]);
};
/* hyoshigi: two hardwood clappers struck together, each a little different */
const clack = (t, f, v) => { hit(t, { f: 4200, q: .7, vol: v * .8, dur: .004 }); strike(t, f, [[1, v, .1], [2.76, v * .45, .05], [5.4, v * .2, .025]]); strike(t, f * 1.075, [[1, v * .6, .08], [2.76, v * .25, .04]]); };

/* the weight and reps dial: a camera lens's aperture ring, damped and low, a felt-lined thk rather than a tick. The
   faster it turns, the lighter and shorter each click, smoothly (0 spun hard: a step every 20 ms or less; 1 turned
   slowly: 120 ms or more), as a real ring's are; and a hair brighter turned up (dir 1), darker turned down (-1).
   Returns how long its ring lasts, as a share. */
function ring(t, dir, p, l) {
  const k = Math.max(0, Math.min(1, (t - dialAt - .02) / .1)); dialAt = t;
  vary(p, l); L *= .5 + .5 * k; P *= dir > 0 ? 1.015 : dir < 0 ? .985 : 1;
  return .6 + .4 * k;
}

/* ---------- the sounds ---------- */
const SOUNDS = {
  /* a button: a soft key travelling, then bottoming out, muffled (a thock) */
  tap: t => { vary(.03, .12); hit(t, { f: 900, q: .6, vol: .05, dur: .006, type: 'lowpass' }); const s = t + .005;
    hit(s, { f: 1900, q: .9, vol: .12, dur: .004 }); strike(s, 560, [[1, .09, .03], [2.43, .045, .02], [4.1, .02, .012]]); mode(s, 190, .07, .035); },
  /* one step of a slide (the dock, a switch, a list): a watch crown's detent, tiny and dry, lighter when slid fast */
  tick: t => { const fast = t - tickAt < .05; tickAt = t; vary(.04, .15); if (fast) L *= .65;
    hit(t, { f: 7000, q: .7, vol: .03, dur: .002, type: 'highpass' }); strike(t, 3300, [[1, .034, fast ? .008 : .012], [1.73, .02, .008], [2.61, .012, .005]]); },
  /* every fifth step: a deeper notch, with a wooden body */
  firm: t => { tickAt = t; vary(.03, .1); hit(t, { f: 5000, q: .8, vol: .06, dur: .003 }); strike(t, 2900, [[1, .045, .014], [1.73, .025, .009]]);
    strike(t, 1100, [[1, .06, .03], [2.2, .03, .018]]); mode(t, 240, .06, .04); },
  /* the dial, a step at a time (dir: which way it turned); every 5 kg (or 25 lb) a deeper click, every 10 kg (or 5
     reps) a fuller thock, and pushed past zero, the ring's stop */
  dial: (t, n, dir) => { const d = ring(t, dir, .03, .12); hit(t, { f: 1800, q: .7, vol: .05, dur: .004, type: 'lowpass' });
    strike(t, 1250, [[1, .03, .009 * d], [2.1, .012, .006]]); mode(t, 420, .03, .012 * d); },
  dialMid: (t, n, dir) => { const d = ring(t, dir, .03, .1); hit(t, { f: 1500, q: .7, vol: .06, dur: .005, type: 'lowpass' });
    strike(t, 1050, [[1, .034, .011 * d], [2.1, .014, .007]]); mode(t, 340, .04, .016 * d); },
  dialMajor: (t, n, dir) => { ring(t, dir, .02, .08); hit(t, { f: 1200, q: .7, vol: .09, dur: .006, type: 'lowpass' });
    mode(t, 260, .06, .03); strike(t, 900, [[1, .03, .015], [2.1, .012, .008]]); },
  dialStop: t => { vary(.02, .08); hit(t, { f: 500, q: .7, vol: .18, dur: .03, type: 'lowpass' }); mode(t, 150, .08, .06); mode(t, 330, .03, .03); },
  /* the end of a range: a rubber stop, met twice */
  bump: t => { vary(.02, .08); for (const [d, k] of [[0, 1], [.052, .55]]) { hit(t + d, { f: 650, q: .7, vol: .2 * k, dur: .025, type: 'lowpass' }); strike(t + d, 205, [[1, .13 * k, .07], [1.87, .07 * k, .045], [3.1, .03 * k, .025]]); } },
  /* a switch: a latch. The lever passes over the cam, then seats: bright going on, dull going off */
  on: t => { vary(.02, .1); hit(t, { f: 3400, q: 1.2, vol: .045, dur: .003 }); const s = t + .018;
    hit(s, { f: 2600, q: 1, vol: .13, dur: .004 }); strike(s, 1850, [[1, .06, .022], [2.07, .035, .014], [3.6, .015, .008]]); mode(s, 420, .05, .03); },
  off: t => { vary(.02, .1); hit(t, { f: 2600, q: 1.2, vol: .045, dur: .003 }); const s = t + .022;
    hit(s, { f: 1600, q: 1, vol: .13, dur: .005 }); strike(s, 1180, [[1, .06, .026], [2.07, .03, .016], [3.6, .012, .009]]); mode(s, 290, .055, .035); },
  /* a set ticked off: a plate seated on the bar. Its edge chinks on the collar, a firm thunk, and a short ring of iron,
     pitched a little differently each time, as every plate is */
  done: t => { vary(.015, .08); hit(t, { f: 5200, q: 1.2, vol: .05, dur: .003 }); hit(t, { f: 1400, q: .8, vol: .17, dur: .012 });
    mode(t, 230, .12, .06); mode(t, 470, .07, .045); P *= 1 + (Math.random() * 2 - 1) * .03;
    strike(t + .006, 1240, [[1, .045, .32, 1.2], [2.32, .03, .22, 2], [4.25, .016, .13, 3], [6.63, .007, .08]]); },
  /* a set unticked: the plate lifted off, a light clink */
  lift: t => { vary(.03, .1); hit(t, { f: 4200, q: 1.2, vol: .04, dur: .003 }); strike(t, 1310, [[1, .025, .12, 1.2], [2.32, .015, .08]]); mode(t, 300, .04, .025); },
  /* the rest timer's last three seconds (n: 3, 2, 1): hyoshigi, the wooden clappers, sharp enough to cut through a
     gym, the last one a little higher */
  count: (t, n) => { vary(.005, .03); clack(t, n === 1 ? 1480 : 1320, n === 1 ? .23 : .2); },
  /* rest over: a clack, then two bowls struck rising */
  go: t => { vary(.003, .02); clack(t, 1480, .2); bowl(t + .012, 784, .2, .9); bowl(t + .17, 1175, .2, .9); },
  /* a session starts: ka-DON, the taiko's rim and then its skin */
  start: t => { vary(.01, .05); hit(t, { f: 3100, q: 1.1, vol: .09, dur: .004 }); strike(t, 1650, [[1, .05, .04], [2.4, .02, .02]]);
    const d = t + .09; hit(d, { f: 620, q: .8, vol: .26, dur: .03 }); drum(d, { f: 200, f2: 124, vol: .13, decay: .5 });
    strike(d, 200, [[1.59, .24, .25], [2.14, .15, .17], [2.65, .1, .12], [3.16, .06, .08], [4.1, .03, .05]]); },
  /* a session finished: a soft drum, and three bowls struck up an open scale (D, A, E), ringing out */
  finish: t => { vary(.004, .03); hit(t, { f: 800, q: .6, vol: .1, dur: .03, type: 'lowpass' }); drum(t, { f: 130, f2: 85, vol: .16, decay: .6 });
    bowl(t + .02, 587.33, .09); bowl(t + .14, 880, .085); bowl(t + .27, 1318.5, .08); },
  /* a session discarded: a brush swept across paper */
  discard: t => { vary(.03, .08); brush(t, { f: 3300, f2: 420, vol: .14, dur: .34 }); mode(t + .02, 180, .05, .12); },
  /* a new theme: a drop of water, then a ring of glass */
  theme: t => { vary(.02, .06); drop(t, { f: 520, f2: 1500, vol: .14 }); drop(t + .085, { f: 760, f2: 2100, vol: .08 });
    strike(t + .03, 2093, [[1, .045, .9, 1.4], [2.61, .02, .45, 2.6], [5.1, .008, .2]]); }
};
/* how loud each one is (matched by ear-weighted loudness to the sounds this kit replaced, the rest timer's a touch
   over), and how much of it reaches the room: the small things barely, the bowls and the drum the most */
const LEVEL = { tap: .47, tick: .36, firm: .44, dial: .45, dialMid: .46, dialMajor: 1.09, dialStop: 1.3, bump: .48, on: .66, off: .59, done: .91, lift: .57, count: .52, go: .63, start: .6, finish: .79, discard: .61, theme: .58 };
const ROOM = { tap: .05, tick: 0, firm: .04, dial: 0, dialMid: 0, dialMajor: .03, dialStop: .04, bump: .05, on: .04, off: .04, done: .12, lift: .08, count: .15, go: .3, start: .2, finish: .3, discard: .1, theme: .25 };

/* the tap a finger just made, taken back: a moment with its own sound plays that instead (main.js cue) */
export function hush() {
  if (!ctx || !last || ctx.currentTime - last.at > .05) return;
  try { last.bus.gain.cancelScheduledValues(ctx.currentTime); last.bus.gain.setTargetAtTime(0, ctx.currentTime, .002); } catch { /* gone */ }
  last = null;
}
/* play a sound. The clicks follow the Sounds setting; the rest timer passes force, as it has its own (Rest sound).
   n: which second of the countdown. dir: which way the dial turned. */
export function sound(kind, { force = false, n, dir = 0 } = {}) {
  if (!force && !soundsOn()) return;
  const fn = SOUNDS[kind]; if (!fn) return;
  const c = ctx && ctx.state === 'running' ? ctx : wake(); if (!c) return;
  /* each sound on its own bus (so a tap can be taken back: hush), a little of it sent to the room */
  try {
    const t = c.currentTime + .004;
    dest = amp(); dest.gain.setValueAtTime(LEVEL[kind], t); dest.connect(out);
    if (ROOM[kind]) { const s = c.createGain(); s.gain.value = ROOM[kind]; dest.connect(s); s.connect(room); }
    last = { bus: dest, at: c.currentTime }; fn(t, n, dir);
  } catch { /* the engine went away */ }
  rest();
}
