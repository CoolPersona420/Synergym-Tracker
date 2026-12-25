/* Sounds, made of real things being touched: a key bottoming out under a tap, a camera lens's aperture ring for each
   step of the weight and reps dial, a watch crown's detent for each step of a slide (the dock, a switch), a latch for a
   switch, an iron plate seated on the bar for a set ticked off, wooden clappers (hyoshigi) counting
   down a rest and temple bowls (rin) ending it, a taiko drum to start a session, bowls ringing out to finish one, a
   brush across paper to discard one and a drop of water and a ring of glass for a new theme. The materials are the
   app's own: Japanese wood, bronze and paper from its themes, the gym's iron, and water and glass for Liquid Glass.

   Each is made here (Web Audio, no sound files) the way a struck thing sounds: a contact (a few milliseconds of
   coloured noise) and the thing's own modes, partials at its own mostly inharmonic ratios, each dying away at its own
   rate, then a breath of a small room. Every play varies a little, as a real object does, and a dial spun fast clicks
   lighter. Each is felt as the same tick (ui/haptics.js), the one an iPhone can play.

   They are one set: each thing's own note is a note of one scale (D pentatonic, NOTE), so whatever follows whatever,
   it fits. A switch goes up a fourth when it's turned on and down it when it's turned off; a rest ends, and a session
   finishes, on the same notes. Nothing starts or stops with an edge (hit, mode), and what is harsh on a phone's small
   speaker is held back on the way out (make).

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
  /* the room: small, wood and paper. A moment of nothing, a few soft reflections, then a smooth tail that darkens as it
     goes (its highs die first), different in each ear */
  const m = Math.round(c.sampleRate * .34), ir = c.createBuffer(2, m, c.sampleRate), ms = c.sampleRate / 1000;
  for (let ch = 0; ch < 2; ch++) {
    const x = ir.getChannelData(ch); let a = 0, b = 0;
    for (let i = 0; i < m; i++) { const s = i / c.sampleRate, k = .5 * Math.exp(-s / .06) + .06; a += (r() - a) * k; b += (a - b) * k;
      x[i] = b * Math.min(1, Math.max(0, (s - .004) / .012)) * Math.exp(-s / .062) * Math.min(1, (m - i) / (20 * ms)); }
    for (const [at, g] of [[4.3, .16], [7.9, .13], [12.7, .1], [18.1, .07], [25.3, .045]]) { const p = Math.round((at + ch * .7) * ms), n = Math.round(.5 * ms); for (let i = -n; i <= n; i++) x[p + i] += (ch ? -g : g) * (.5 + .5 * Math.cos(Math.PI * i / n)); }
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
  /* on the way there: no rumble a small speaker would only flap at, a dip where phones are shrill, and softer air */
  let at = out; for (const [type, f, q, g] of [['highpass', 55, .6, 0], ['peaking', 3400, .8, -2.5], ['highshelf', 8500, .7, -4]]) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; at.connect(b); at = b; }
  at.connect(pre); pre.connect(cap); cap.connect(ctx.destination);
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
/* the notes everything is tuned to: D pentatonic (D E F# A B), by name */
const NOTE = { A2: 110, B2: 123.47, D3: 146.83, Fs3: 185, A3: 220, D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440, D5: 587.33, A5: 880, B5: 987.77, D6: 1174.66, E6: 1318.51, Fs6: 1479.98, A6: 1760, D7: 2349.32 };
const { A2, B2, D3, Fs3, A3, D4, E4, Fs4, A4, D5, A5, B5, D6, E6, Fs6, A6, D7 } = NOTE;
/* no two the same: a hair of pitch (p, small enough to stay in tune) and a little level (l) of its own each time */
const vary = (p, l) => { P = 1 + (Math.random() * 2 - 1) * p; L = 1 + (Math.random() * 2 - 1) * l; };
/* the contact: a few milliseconds of coloured noise (a fingertip, a stick, a mallet, a plate meeting the collar). It
   swells in over half a millisecond: started at full, it was a click of its own, on every sound */
function hit(t, { f, q = .8, vol, dur = .005, type = 'bandpass' }) {
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = amp();
  src.buffer = noise; fl.type = type; fl.frequency.value = f * (.94 + Math.random() * .12); fl.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * L, t + .0006); g.gain.setTargetAtTime(0, t + .0006, dur / 4); g.gain.linearRampToValueAtTime(0, t + dur * 1.7);
  src.connect(fl); fl.connect(g); g.connect(dest); src.start(t, Math.random() * .35); src.stop(t + dur * 1.7 + .002);
}
/* one way a struck thing rings: a partial at f dying away over `decay` s (to -40 dB), a touch sharp for its first
   moment as the struck thing is. `beat` splits it into two close pitches, so it shimmers as bronze and iron do. */
function mode(t, f, vol, decay, beat = 0) {
  const g = amp(), k = beat ? .5 : 1, end = t + decay * 1.7, up = Math.min(.0022, .0009 + .6 / f);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * L * k, t + up); g.gain.setTargetAtTime(0, t + up, decay / 4.6);
  g.gain.setTargetAtTime(0, t + decay * 1.4, decay / 20);
  g.connect(dest);
  for (const d of beat ? [-beat / 2, beat / 2] : [0]) {
    const o = ctx.createOscillator(), fr = f * P + d;
    o.frequency.setValueAtTime(fr * 1.006, t); o.frequency.exponentialRampToValueAtTime(fr, t + .014);
    /* the two sides of a shimmer stand a little apart, so a long ring opens up in headphones */
    if (d && decay > .3 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = d < 0 ? -.3 : .3; o.connect(p); p.connect(g); } else o.connect(g);
    o.start(t); o.stop(end);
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
  tap: t => { vary(.008, .1); hit(t, { f: 900, q: .6, vol: .04, dur: .007, type: 'lowpass' }); const s = t + .005;
    hit(s, { f: 1500, q: .8, vol: .085, dur: .005 }); strike(s, D5, [[1, .1, .036], [2.43, .034, .02], [4.1, .01, .01]]); mode(s, D3, .085, .045); },
  /* one step of a slide (the dock, a switch, a list): a watch crown's detent, tiny and dry, lighter when slid fast */
  tick: t => { const fast = t - tickAt < .05; tickAt = t; vary(.01, .14); if (fast) L *= .65;
    hit(t, { f: 4600, q: .9, vol: .03, dur: .003 }); strike(t, D7, [[1, .036, fast ? .009 : .014], [1.73, .012, .008], [2.61, .005, .005]]); mode(t, A5, .012, .012); },
  /* every fifth step: a deeper notch, with a wooden body */
  firm: t => { tickAt = t; vary(.008, .1); hit(t, { f: 3200, q: .8, vol: .045, dur: .004 }); strike(t, D7, [[1, .03, .014], [1.73, .01, .009]]);
    strike(t, A5, [[1, .07, .034], [2.2, .022, .018]]); mode(t, A3, .07, .045); },
  /* the dial, a step at a time (dir: which way it turned); every 5 kg (or 25 lb) a deeper click, every 10 kg (or 5
     reps) a fuller thock, and pushed past zero, the ring's stop */
  dial: (t, n, dir) => { const d = ring(t, dir, .008, .12); hit(t, { f: 1700, q: .7, vol: .045, dur: .005, type: 'lowpass' });
    strike(t, D6, [[1, .032, .011 * d], [2.1, .009, .006]]); mode(t, A4, .034, .014 * d); },
  dialMid: (t, n, dir) => { const d = ring(t, dir, .008, .1); hit(t, { f: 1500, q: .7, vol: .055, dur: .005, type: 'lowpass' });
    strike(t, B5, [[1, .037, .013 * d], [2.1, .011, .007]]); mode(t, E4, .046, .018 * d); },
  dialMajor: (t, n, dir) => { ring(t, dir, .006, .08); hit(t, { f: 1200, q: .7, vol: .08, dur: .006, type: 'lowpass' });
    mode(t, D4, .068, .034); strike(t, A5, [[1, .034, .017], [2.1, .01, .008]]); },
  dialStop: t => { vary(.008, .08); hit(t, { f: 480, q: .7, vol: .17, dur: .032, type: 'lowpass' }); mode(t, D3, .1, .07); mode(t, E4, .026, .03); },
  /* the end of a range: a rubber stop, met twice */
  bump: t => { vary(.008, .08); for (const [d, k] of [[0, 1], [.052, .5]]) { hit(t + d, { f: 600, q: .7, vol: .18 * k, dur: .026, type: 'lowpass' }); strike(t + d, Fs3, [[1, .15 * k, .075], [1.87, .06 * k, .045], [3.1, .02 * k, .025]]); } },
  /* a switch: a latch. The lever passes over the cam, then seats: up a fourth and bright going on, down it and round
     going off */
  on: t => { vary(.006, .08); hit(t, { f: 2600, q: 1, vol: .035, dur: .004 }); mode(t, A5, .022, .014); const s = t + .026;
    hit(s, { f: 2200, q: .9, vol: .08, dur: .005 }); strike(s, D6, [[1, .075, .046], [2.07, .024, .02], [3.6, .008, .01]]); mode(s, A4, .05, .036); },
  off: t => { vary(.006, .08); hit(t, { f: 2200, q: 1, vol: .035, dur: .004 }); mode(t, D6, .02, .012); const s = t + .026;
    hit(s, { f: 1400, q: .9, vol: .085, dur: .006 }); strike(s, A5, [[1, .075, .044], [2.07, .02, .02], [3.6, .005, .009]]); mode(s, D4, .06, .042); },
  /* a set logged: a plate seated on the bar. Its edge meets the collar, a firm thunk, and iron ringing: its own note,
     and a fifth above it that comes up a moment later */
  done: t => { vary(.004, .06); hit(t, { f: 3600, q: 1, vol: .035, dur: .004 }); hit(t, { f: 1200, q: .8, vol: .14, dur: .013 });
    mode(t, D3, .13, .075); mode(t, A3, .1, .065); mode(t, A4, .055, .05);
    strike(t + .006, D6, [[1, .052, .42, 1.1], [2.32, .02, .24, 1.8], [4.25, .007, .13, 2.6]]); mode(t + .045, A6, .02, .5, 1.3); },
  /* a set unticked: the plate lifted off, a light clink */
  lift: t => { vary(.008, .1); hit(t, { f: 3200, q: 1, vol: .03, dur: .004 }); strike(t, D6, [[1, .022, .1, 1.1], [2.32, .01, .07]]); strike(t + .03, A5, [[1, .026, .14, .9], [2.32, .008, .07]]); mode(t, D4, .04, .03); },
  /* the rest timer's last three seconds (n: 3, 2, 1): hyoshigi, the wooden clappers, sharp enough to cut through a
     gym, the last one a little higher */
  count: (t, n) => { vary(.003, .03); clack(t, n === 1 ? Fs6 : E6, n === 1 ? .23 : .2); },
  /* rest over: a clack, then two bowls struck rising */
  go: t => { vary(.002, .02); clack(t, Fs6, .17); bowl(t + .014, A5, .2, .9); bowl(t + .17, D6, .2, .95); },
  /* a session starts: ka-DON, the taiko's rim and then its skin */
  start: t => { vary(.006, .05); hit(t, { f: 2600, q: 1, vol: .07, dur: .005 }); strike(t, A6, [[1, .036, .04], [2.4, .01, .02]]);
    const d = t + .09; hit(d, { f: 560, q: .8, vol: .24, dur: .032 }); drum(d, { f: 196, f2: B2, vol: .14, decay: .55 });
    strike(d, Fs3, [[1.59, .25, .28], [2.14, .15, .19], [2.65, .09, .13], [3.16, .05, .08], [4.1, .02, .05]]); },
  /* a session finished: a soft drum, and three bowls struck up an open scale (D, A, E), ringing out */
  finish: t => { vary(.002, .03); hit(t, { f: 700, q: .6, vol: .09, dur: .032, type: 'lowpass' }); drum(t, { f: D3, f2: A2, vol: .15, decay: .6 });
    bowl(t + .02, D5, .1); bowl(t + .15, A5, .088); bowl(t + .29, E6, .076, 1.05); mode(t + .3, Fs4, .02, 1.6, .7); },
  /* a session discarded: a brush swept across paper */
  discard: t => { vary(.02, .08); brush(t, { f: 2900, f2: 400, vol: .14, dur: .36 }); mode(t + .02, D3, .05, .13); },
  /* a new theme: a drop of water, then a ring of glass */
  theme: t => { vary(.006, .06); drop(t, { f: D5, f2: E6, vol: .14 }); drop(t + .085, { f: A5, f2: 1975.5, vol: .075 });
    strike(t + .03, D7, [[1, .04, 1, 1.2], [2.61, .012, .45, 2.2], [5.1, .003, .2]]); mode(t + .03, A5, .02, .8, .8); }
};
/* how loud each one is (matched by ear-weighted loudness to the sounds this kit replaced, the rest timer's a touch
   over), and how much of it reaches the room: the small things barely, the bowls and the drum the most */
export const LEVEL = { tap: .44, tick: .38, firm: .47, dial: .45, dialMid: .42, dialMajor: .92, dialStop: .94, bump: .49, on: .48, off: .45, done: 1.11, lift: .53, count: .58, go: .98, start: .57, finish: 1.17, discard: .78, theme: .64 };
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
