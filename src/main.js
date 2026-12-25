import './ui/openboot.js';
import { makeClient } from './lib/sb.js';
import { findTypos } from './lib/typos.js';
import { readSnap, writeSnap, clearSnaps } from './lib/snapcache.js';
import './style.css';
import { analyse, readiness, withBreak, prescribe, parseRange, goalPlan, muscleRest } from './lib/coach.js';
import { suggestNext, liftChange, upLine, monthGain } from './lib/progress.js';
import * as ldb from './lib/localdb.js';
import { planSync } from './lib/sync.js';
import { bodyAt, bodyMap, bodyPick } from './ui/bodymap.js';
import { DEFAULT_EXERCISES } from './data/exercises.js';
import { reduced, LITE, isIOS } from './lib/env.js';
import { eco, initPace } from './lib/pace.js';
import { installHow } from './lib/install.js';
import { bundled, inTwa, site, newer, nativeSave, nativeBoot, offlineApp, RELEASES } from './lib/native.js';
import { $, $$, esc, uuid, sid, pad, sleep, clone, fmtDate, fmtTime, mmss, dayKey, plural, weekStart, shiftWeek, setWeekStart, weekStartDay, roll, toast } from './lib/util.js';
import { num, cleanSession, cleanDays, cleanKind } from './lib/sanitize.js';
import { CARDIO, METRICS, howOf, defaultMetrics, parseTime, fmtDur, fmtMin, distUnit, fmtDist, parseDist, pace, fmtPace, effortInt, effortWord, CARDIO_LABEL } from './lib/cardio.js';
import { DEFAULT_PROFILE, profFromDb, profToDb } from './lib/profile.js';
import { parseImport, SPLIT_MAX } from './lib/importer.js';
import { ICON, brand, lockup, big, disp, countUp } from './ui/brand.js';
import { THEMES, themePref, isDark, applyTheme, markDark, themePicker, themeCards, markTheme } from './ui/themes.js';
import { haptic, hapticsOn, setHaptics, canHaptic } from './ui/haptics.js';
import { sound, soundsOn, setSounds, prepareSound, hush, soundLag } from './ui/sound.js';
import { numberDial } from './ui/dial.js';
import { switchDrag } from './ui/switchdrag.js';
import { holdRepeat } from './ui/hold.js';
import { longPress } from './ui/longpress.js';
import { SPL, setSplashHooks, splashIn, splashOut } from './ui/splash.js';
import { OP, setOpeningHooks, openOut, openingTier } from './ui/opening.js';
import { TEMPLATES, recommendTemplate } from './data/templates.js';
import { guideSections, tourSlides } from './ui/guide.js';
import { rubberBand } from './ui/rubber.js';
import { swipeRows } from './ui/swiperow.js';
import { swipeSets, pullAway } from './ui/setswipe.js';
import { liveGestures } from './ui/live.js';
import { dockDrag, flow } from './ui/dockdrag.js';
import { holdMenu } from './ui/holdmenu.js';
import { liquidInit, liquid, pour, drain, morph as panelMorph, running, glide, stop as lqStop, unhide, undye, relink, tint, paintOf, pillFlow } from './ui/liquid.js';
import { segDrag } from './ui/segdrag.js';
import { chartScrub } from './ui/scrub.js';
import { reorderDrag } from './ui/reorder.js';
import { PLATES, BARS, platesFor, sideText } from './lib/plates.js';
import { bestPerSession, repTable, classify as prKind, PR_LABEL, PR_RANK } from './lib/records.js';
import { weekChart } from './lib/week.js';
import { statsRun, statsStep, statsFork } from './lib/stats.js';
import { backupJSON, csvText, csvHead } from './lib/exporter.js';
import { logBw, unlogBw, bwSeries, bwChange, weekSummary } from './lib/body.js';
import { monthSummary, monthStart } from './lib/month.js';
import { buildIcs, weekPlan, sessionMinutes, DEFAULT_DAYS } from './lib/ics.js';
import { trackErrors, startAnalytics } from './lib/telemetry.js';
import { nextFx } from './lib/titlefx.js';
import { tierOf, TIERS, RULES, HOLD } from './lib/tier.js';
import { medalHTML, badgeSVG, showMedal, mountTierDefs, initBadgeRest } from './ui/badge.js';
import * as W from './ui/widgets.js';
import { homeEdit } from './ui/homeedit.js';
import { linePool, pickLine } from './lib/greeting.js';
import { capAt, capOn, dockLens } from './ui/docklens.js';
import { initGlass, glassWatch, glassLook, glint, initFringe } from './ui/glass.js';
import { initLens, lensAt, lensRun, restOf } from './ui/lens.js';
import { redraw } from './ui/patch.js';

/* ================= config ================= */
// The project URL and publishable key are public by design (every browser receives them; Row Level
// Security protects the data). They're the defaults here so a deploy works without extra setup;
// VITE_SUPABASE_URL / VITE_SUPABASE_KEY in the environment override them, e.g. for a staging project.
const SB_URL = (import.meta.env.VITE_SUPABASE_URL || 'https://dqpxqinejgovkhwvsqem.supabase.co').trim();
const SB_KEY = (import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_jTBU_Y-1T3ouNej7YUsCIQ_E5ceELbu').trim();
/* Synergym Offline (the Android app with no account) never makes a Supabase client: it has no server at all */
const OFFLINE = offlineApp();
const sb = !OFFLINE && SB_URL && SB_KEY
  ? makeClient(SB_URL, SB_KEY, { flowType: 'pkce' })
  : null;

/* errors reach the database only for a signed-in user (S is defined below; this runs later, on an error) */
const REPO = 'https://github.com/CoolPersona420/Synergym-Tracker';
/* version from package.json (semver, e.g. 1.0.0-beta); the build file name tells deploys of it apart */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0-dev';
const [VER_NUM, VER_PRE] = VERSION.split('-');
const BUILD_ID = (document.querySelector('script[type="module"][src*="/assets/index-"]')?.getAttribute('src') || 'dev').replace(/^.*\/index-|\.js$/g, '');
const BUILD = `${VERSION}+${BUILD_ID}`;
const reportError = trackErrors(e => { if (sb && S.user && !S.local) sb.rpc('report_error', { p_message: e.message, p_stack: e.stack, p_path: e.path, p_build: BUILD, p_ua: navigator.userAgent.slice(0, 300) }).then(() => {}, () => {}); });
if (import.meta.env.PROD && !bundled() && !OFFLINE) startAnalytics();

/* ================= constants ================= */
const DEFAULT_MUSCLES = ['Chest','Back','Shoulders','Biceps','Triceps','Quads','Hamstrings','Glutes','Calves','Core','Full body'];
const muscles = () => (Array.isArray(S.profile.muscles) && S.profile.muscles.length ? S.profile.muscles : DEFAULT_MUSCLES);
const DAY_TYPES = ['Push','Pull','Legs','Upper','Lower','Full body','Chest & Back','Arms','Shoulders','Glutes','Cardio','Rest'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const KG_LB = 2.2046226;


/* ================= state ================= */
/* History's filters, empty */
const HF0 = () => ({ open: false, split: null, ex: null, muscle: null, tag: null, pr: null, from: null, to: null, range: null });
const S = {
  authReady: false, user: null, loaded: false, loadError: null,
  profile: { ...DEFAULT_PROFILE }, library: [], sessions: new Map(), splits: new Map(), shared: [], recipients: new Map(),
  view: 'today', arg: null, link: null, rest: null, q: '', hf: HF0(), exq: '', exm: '', showArchived: false, A: null, animate: false,
  ob: { step: 2, name: '', username: '', unit: 'kg', bw: 75, exp: null, goal: null, days: 3, tpl: null },
  pk: {}, authMode: 'signin', authMsg: null, recover: false, pub: null, lastFetch: 0,
  /* a finished session being edited: { id, orig (as it was before), dirty } */
  edit: null
};

/* ================= utils ================= */
const unit = () => S.profile.unit === 'lb' ? 'lb' : 'kg';
const toU = kg => S.profile.unit === 'lb' ? kg * KG_LB : kg;
const fromU = v => S.profile.unit === 'lb' ? v / KG_LB : v;
const fmtW = kg => { if (kg == null || !isFinite(kg)) return ''; return String(Math.round(toU(kg) * 10) / 10); };
const NUM = new Intl.NumberFormat('en-US');
/* volume: tonnes from 1,000 kg (thousands of pounds in lb), so a list never mixes 6,510 kg with 15.2 t */
const fmtVol = kg => { const v = toU(kg || 0); if (v >= 1000) return (v / 1000).toFixed(1) + (unit() === 'lb' ? 'k lb' : ' t'); return NUM.format(Math.round(v)) + ' ' + unit(); };

/* ================= themes ================= */
function flipTheme() {
  const t = THEMES.find(x => x.id === themePref());
  const next = t && t.pair ? t.pair : (isDark() ? 'light' : 'dark');
  applyTheme(next);
  if (S.user && S.loaded && S.profile.onboarded) { S.profile.theme = next; queue('p', 300); }
  render(false);
}

/* ================= sanitising ================= */

/* ================= db mapping ================= */
const exFromDb = r => ({ id: r.id, name: r.name, muscle: r.muscle, kind: cleanKind(r.kind), archived: !!r.archived, isDefault: !!r.is_default, oneRm: r.one_rm != null ? +r.one_rm : null, oneRmAt: r.one_rm_at ? Date.parse(r.one_rm_at) : null, note: typeof r.note === 'string' ? r.note : '' });
const exToDb = e => ({ id: e.id, user_id: S.user.id, name: e.name.trim(), muscle: e.muscle, kind: e.kind, archived: !!e.archived, is_default: !!e.isDefault, one_rm: e.oneRm > 0 ? Math.round(e.oneRm * 100) / 100 : null, one_rm_at: e.oneRm > 0 && e.oneRmAt ? new Date(e.oneRmAt).toISOString() : null, note: (e.note || '').trim().slice(0, 200) || null });
const sessFromDb = r => cleanSession({ id: r.id, name: r.name, startedAt: Date.parse(r.started_at), endedAt: r.ended_at ? Date.parse(r.ended_at) : null, notes: r.notes, items: r.items, splitId: r.split_id, splitDay: r.split_day, deload: r.deload });
const sessToDb = s => ({ id: s.id, user_id: S.user.id, name: s.name, started_at: new Date(s.startedAt).toISOString(), ended_at: s.endedAt ? new Date(s.endedAt).toISOString() : null, notes: s.notes || '', items: s.items, split_id: s.splitId || null, split_day: s.splitDay ?? null, deload: !!s.deload, updated_at: new Date().toISOString() });
const splitFromDb = r => ({ id: r.id, name: r.name, description: r.description || '', days: cleanDays(r.days), shareToken: r.share_token || null, copiedFrom: r.copied_from || null, updatedAt: Date.parse(r.updated_at) || 0 });
const splitToDb = p => ({ id: p.id, user_id: S.user.id, name: p.name.trim() || 'Untitled split', description: p.description || '', days: p.days, share_token: p.shareToken, copied_from: p.copiedFrom, updated_at: new Date().toISOString() });

/* ================= save queue (survives reloads and dropped connections) ================= */
const OB = { lastOk: new Map(), pending: new Set(), timers: new Map(), inflight: new Set(), again: new Set(), failing: false, backoff: 2000, retryT: null };
const obKey = () => S.user ? 'sg-outbox-' + S.user.id : null;
/* outbox keys are "s:<id>", "x:<id>", "sp:<id>", or plain "p" for the profile */
const splitKey = key => { const i = key.indexOf(':'); return i < 0 ? [key, ''] : [key.slice(0, i), key.slice(i + 1)]; };
/* what may be saved of a session: while it's being edited, only the version from before the edit, so a draft
   never reaches the server or the phone's store, even if the app closes mid-edit */
const savedSess = id => S.edit && S.edit.id === id ? S.edit.orig : S.sessions.get(id);
function snapshot(key) {
  const [t, id] = splitKey(key);
  if (t === 's') return savedSess(id) || null;
  if (t === 'x') return S.library.find(e => e.id === id) || null;
  if (t === 'sp') return S.splits.get(id) || null;
  if (t === 'p') return S.profile;
  return null;
}
function persistOutbox() {
  const k = obKey(); if (!k) return;
  try { if (!OB.pending.size) localStorage.removeItem(k); else { const o = {}; for (const key of OB.pending) o[key] = snapshot(key); localStorage.setItem(k, JSON.stringify(o)); } } catch {}
}
function restoreOutbox() {
  const k = obKey(); let o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch {}
  if (!o || typeof o !== 'object') return;
  for (const [key, val] of Object.entries(o)) {
    const [t, id] = splitKey(key);
    if (t === 's') { if (val) { const s = cleanSession(val); if (s) S.sessions.set(id, s); } else S.sessions.delete(id); }
    else if (t === 'x') { S.library = S.library.filter(e => e.id !== id); if (val && val.name) S.library.push({ id, name: String(val.name).slice(0, 60), muscle: val.muscle || 'Full body', kind: cleanKind(val.kind), archived: !!val.archived, isDefault: !!val.isDefault, oneRm: num(val.oneRm), oneRmAt: num(val.oneRmAt), note: typeof val.note === 'string' ? val.note.slice(0, 200) : '' }); }
    else if (t === 'sp') { if (val) S.splits.set(id, { ...val, days: cleanDays(val.days) }); else S.splits.delete(id); }
    else if (t === 'p' && val) S.profile = { ...S.profile, ...val, username: S.profile.username, onboarded: S.profile.onboarded };
    else continue;
    queue(key, 300);
  }
}
function queue(key, delay = 600) {
  if (!S.user) return;
  EDITS++;
  /* a change to the session being edited is a draft: the numbers and records update, nothing is saved */
  if (S.edit && key === 's:' + S.edit.id) { DATA_REV++; S.edit.dirty = true; return; }
  if (!(key.startsWith('s:') && S.sessions.get(key.slice(2))?.endedAt == null)) DATA_REV++;
  OB.pending.add(key); persistOutbox(); snapSoon();
  clearTimeout(OB.timers.get(key)); OB.timers.set(key, setTimeout(() => flush(key), delay)); syncUI();
}
async function runJob(key) {
  if (S.local) return runLocal(key);
  const [t, id] = splitKey(key);
  if (t === 's') { const s = savedSess(id); return s ? sb.from('sessions').upsert(sessToDb(s)) : sb.from('sessions').delete().eq('id', id); }
  if (t === 'x') { const e = S.library.find(x => x.id === id); return e ? sb.from('exercises').upsert(exToDb(e)) : sb.from('exercises').delete().eq('id', id); }
  if (t === 'sp') { const p = S.splits.get(id); return p ? sb.from('splits').upsert(splitToDb(p)) : sb.from('splits').delete().eq('id', id); }
  if (t === 'p') return sb.from('profiles').update(profToDb(S.profile)).eq('id', S.user.id);
  return { error: null };
}
const isPermanent = e => !!e && (/^\d{5}$/.test(e.code || '') || /^PGRST/.test(e.code || ''));
async function flush(key) {
  clearTimeout(OB.timers.get(key));
  if (!OB.pending.has(key) || !S.user) return;
  if (OB.inflight.has(key)) { OB.again.add(key); return; }
  OB.inflight.add(key); OB.pending.delete(key); syncUI();
  let ok = false;
  try {
    const r = await runJob(key);
    if (r.error) throw r.error;
    ok = true; OB.failing = false; OB.backoff = 2000; OB.lastOk.set(key, Date.now()); snapSoon(250);
  } catch (e) {
    if (isPermanent(e)) { saveError(key, e); }
    else { OB.pending.add(key); OB.failing = true; scheduleRetry(); }
  } finally {
    OB.inflight.delete(key); persistOutbox(); syncUI();
    if (OB.again.has(key)) { OB.again.delete(key); if (ok || !OB.failing) { OB.pending.add(key); flush(key); } }
  }
}
function scheduleRetry() { clearTimeout(OB.retryT); OB.retryT = setTimeout(flushAll, OB.backoff); OB.backoff = Math.min(30000, OB.backoff * 2); }
function flushAll() { for (const k of [...OB.pending]) flush(k); }
async function flushNow(key) { if (OB.pending.has(key)) await flush(key); while (OB.inflight.has(key)) await sleep(80); return !OB.pending.has(key); }
function saveError(key, e) {
  /* while going online, a rejected record stops the sync so the phone keeps its copy */
  if (S.syncing) { SYNC_FAILED.push(key); console.error('Sync rejected', key, e); return; }
  console.error('Save failed', key, e); reportError(`Save failed (${splitKey(key)[0]}): ${e.code || ''} ${e.message || ''}`, null);
  if (e.code === '23505' && key.startsWith('x:')) { toast('You already have an exercise with that name'); reloadLibrary(); return; }
  if (e.code === '23514') { toast('That value isn’t allowed. Check lengths and limits.'); return; }
  toast('Couldn’t save a change: ' + (e.message || 'unknown error'));
}
addEventListener('online', flushAll);
addEventListener('pagehide', () => { flushAll(); snapNow(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { flushAll(); snapNow(); }
  else if (S.loaded && Date.now() - S.lastFetch > 120000 && !OB.pending.size && !OB.inflight.size) refresh();
});
const autosaveText = () => OB.pending.has('p') || OB.inflight.has('p') ? 'Saving…' : S.local ? (OB.failing ? 'Couldn’t save on this phone · retrying' : 'Saved on this phone') : OB.failing ? 'Saved on this device · syncs when online' : 'Changes save automatically';
function syncUI() {
  const busy = OB.pending.size || OB.inflight.size;
  let txt = 'Synced';
  if (OB.failing) txt = S.local ? 'Couldn’t save on this phone · retrying' : navigator.onLine ? 'Couldn’t save · retrying' : 'Offline · saved on this device';
  else if (busy) txt = 'Saving';
  const net = $('#net'); if (net && !net.classList.contains('upd')) { net.hidden = !OB.failing; if (OB.failing) net.textContent = txt; }
  const as = $('#autosave'); if (as) as.textContent = autosaveText();
}

/* ================= loading ================= */
async function fetchAll(make) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await make().range(from, from + 999);
    if (error) throw error; out.push(...data); if (data.length < 1000) break;
  }
  return out;
}
async function loadAll() {
  const uid = S.user.id, t0 = Date.now();
  let [pr, ex, ss, sp, sh] = await Promise.all([
    sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
    fetchAll(() => sb.from('exercises').select('*').order('name')),
    fetchAll(() => sb.from('sessions').select('*').order('started_at', { ascending: false })),
    fetchAll(() => sb.from('splits').select('*').order('updated_at', { ascending: false })),
    sb.rpc('shared_with_me')
  ]);
  if (pr.error) throw pr.error;
  if (!pr.data) {
    const ins = await sb.from('profiles').insert({ id: uid }).select().single();
    if (ins.error) throw ins.error; pr = ins;
    await sb.rpc('restore_default_exercises');
    ex = await fetchAll(() => sb.from('exercises').select('*').order('name'));
  }
  const keep = k => OB.pending.has(k) || OB.inflight.has(k) || (OB.lastOk.get(k) || 0) >= t0;
  const prof = profFromDb(pr.data);
  /* a profile change still waiting to save wins, but the account's own facts (set-up done, username, device)
     always come from the server: the waiting copy was built before they were known */
  S.profile = keep('p') ? { ...S.profile, username: prof.username, onboarded: prof.onboarded || S.profile.onboarded, activeSession: prof.activeSession } : prof;
  const lib = new Map(ex.map(r => [r.id, exFromDb(r)]));
  for (const e of S.library) if (keep('x:' + e.id)) lib.set(e.id, e);
  for (const id of [...lib.keys()]) if (keep('x:' + id) && !S.library.some(e => e.id === id)) lib.delete(id);
  S.library = [...lib.values()];
  const sess = new Map(ss.map(r => { const s = sessFromDb(r); return [s.id, s]; }));
  for (const [id] of sess) if (keep('s:' + id) && !S.sessions.has(id)) sess.delete(id);
  for (const [id, s] of S.sessions) if (keep('s:' + id)) sess.set(id, s);
  /* a session being edited keeps its draft; what the server has becomes the version Discard goes back to */
  if (S.edit) { const id = S.edit.id; if (sess.has(id) && S.sessions.has(id)) { if (!keep('s:' + id)) S.edit.orig = sess.get(id); sess.set(id, S.sessions.get(id)); } else S.edit = null; }
  S.sessions = sess;
  const spl = new Map(sp.map(r => [r.id, splitFromDb(r)]));
  for (const [id] of spl) if (keep('sp:' + id) && !S.splits.has(id)) spl.delete(id);
  for (const [id, p] of S.splits) if (keep('sp:' + id)) spl.set(id, p);
  S.splits = spl;
  S.shared = (sh.error ? [] : sh.data || []).map(r => ({ id: r.split_id, name: r.name, description: r.description || '', days: cleanDays(r.days), from: r.from_username, sharedAt: Date.parse(r.shared_at) }));
  S.lastFetch = S.sharedAt = Date.now();
}
async function refresh() { if (S.local || S.syncing) return; try { const was = dataNow(); await loadAll(); if (!sameData(dataNow(), was)) { snapSoon(500); soft(); } } catch (e) { console.warn(e); } }
/* ---------- instant start: a copy of the account on this device ----------
   An online account opens from the copy at once, then what the server has replaces it in the background. The copy
   is written after each load from the server, a few seconds after changes, and when the app goes to the background;
   changes still waiting to upload (the outbox) are applied on top of it, as they are on top of the server's data. */
let snapT = 0;
function snapNow() {
  clearTimeout(snapT); snapT = 0;
  if (S.local || !S.user || !S.loaded || S.syncing) return;
  writeSnap(S.user.id, { profile: S.profile, library: S.library, sessions: [...S.sessions.values()], splits: [...S.splits.values()], shared: S.shared });
}
/* the copy is the whole account, so it is written when the phone has a moment to spare (or within two seconds), not
   in the middle of a tap or an animation */
const whenIdle = f => typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 2000 }) : f();
function snapSoon(ms = 1500) { if (S.local || !S.user || !S.loaded) return; clearTimeout(snapT); snapT = setTimeout(() => whenIdle(() => { if (snapT) snapNow(); }), ms); }
/* whether the server's copy of the account differs from this device's: when it doesn't, the page isn't drawn again
   (nothing would change, but focus and animations would). dataNow() keeps hold of the data as it is (a load swaps in
   new objects rather than changing these), and sameData() compares two holds the way their JSON would, in any key
   order, stopping at the first difference: no copy of the account is made, and nothing runs before the first frame. */
const dataNow = () => [S.profile, S.library, [...S.sessions.values()], [...S.splits.values()], S.shared];
function sameData(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!sameData(a[i], b[i])) return false; return true; }
  let n = 0;
  for (const k in a) { if (a[k] === undefined || typeof a[k] === 'function') continue; n++; if (!sameData(a[k], b[k])) return false; }
  for (const k in b) if (b[k] !== undefined && typeof b[k] !== 'function') n--;
  return n === 0;
}
function applySnap(d) {
  S.profile = { ...DEFAULT_PROFILE, ...d.profile };
  S.library = Array.isArray(d.library) ? d.library.filter(e => e && e.id && e.name) : [];
  S.sessions = new Map((d.sessions || []).map(cleanSession).filter(Boolean).map(x => [x.id, x]));
  S.splits = new Map((d.splits || []).filter(x => x && x.id).map(x => [x.id, { ...x, days: cleanDays(x.days) }]));
  S.shared = Array.isArray(d.shared) ? d.shared : [];
  S.lastFetch = 0;
}
async function reloadLibrary() { if (S.local) return render(false); try { const ex = await fetchAll(() => sb.from('exercises').select('*').order('name')); S.library = ex.map(exFromDb); render(false); } catch {} }

/* ================= metrics ================= */
/* Derived data is worked out again only when the data changes: every edit goes through queue(), which bumps EDITS,
   and loads swap in new Maps and arrays (or change their size). */
let EDITS = 0;
const same = (a, b) => !!a && a.length === b.length && a.every((x, i) => x === b[i]);
const EXM = { k: null, m: new Map() };
const exOf = id => { const k = [S.library, S.library.length]; if (!same(EXM.k, k)) { EXM.k = k; EXM.m = new Map(S.library.map(e => [e.id, e])); } return EXM.m.get(id); };
const exName = id => exOf(id)?.name || '';
/* ---------- tags ----------
   An exercise in a session can carry tags (it.tags: Hammer, Rope, Belt, Paused, Wide grip): short labels for finding
   sessions again. They never change the numbers, which stay one per exercise. Tags carry over to the next session. */
const itemTags = it => (Array.isArray(it.tags) ? it.tags : []);
/* the tags an exercise had the last time it was done */
function lastTags(exId, excludeSid) { for (const s of sorted()) { if (s.id === excludeSid) continue; const it = [...s.items].reverse().find(i => i.exId === exId); if (it) return itemTags(it).slice(); } return []; }
/* every tag in use, most used first: n uses overall, and on each exercise */
const LBC = { k: null, v: null };
function labelUse() {
  const k = [S.sessions, S.sessions.size, EDITS]; if (LBC.v && same(LBC.k, k)) return LBC.v;
  const all = new Map(), byEx = new Map();
  for (const s of S.sessions.values()) for (const it of s.items) for (const t of itemTags(it)) {
    const key = t.toLowerCase(); const a = all.get(key) || { name: t, n: 0 }; a.n++; all.set(key, a);
    if (!byEx.has(it.exId)) byEx.set(it.exId, new Map()); const m = byEx.get(it.exId), b = m.get(key) || { name: t, n: 0 }; b.n++; m.set(key, b);
  }
  const sortN = m => [...m.values()].sort((x, y) => y.n - x.n || x.name.localeCompare(y.name));
  LBC.k = k; LBC.v = { all: sortN(all), ex: id => sortN(byEx.get(id) || new Map()) }; return LBC.v;
}
/* a 1RM set by hand for an exercise. Your 1RM is the higher of it and your best set's estimate, so it keeps itself up
   to date: a set that beats it raises it, and fixing that set brings it back. */
function savedOrm(exId) { const ex = exOf(exId); return ex && ex.oneRm > 0 ? { kg: ex.oneRm, at: ex.oneRmAt || null } : null; }
function setSavedOrm(exId, kg, at = Date.now()) {
  const ex = exOf(exId); if (!ex) return;
  ex.oneRm = kg > 0 ? kg : null; ex.oneRmAt = kg > 0 ? at : null; queue('x:' + ex.id, 0);
}
const loadOf = (st, ex) => { const w = +st.w || 0; return ex?.kind === 'bw' ? (+S.profile.bw || 75) + w : w; };
const e1rm = (l, r) => (!(l > 0) || !(r > 0)) ? 0 : r === 1 ? l : l * (1 + r / 30);
/* a set is logged once it has reps; a cardio bout once it has time */
const setLogged = st => +st.r > 0 || +st.t > 0;
const isCardio = ex => ex?.kind === 'c';
/* a cardio item's metrics (time is always there): what it was given, else the exercise's usual ones */
const itemMetrics = it => it.m || defaultMetrics(exOf(it.exId)?.name);
/* what was last tracked for a cardio exercise, and its last bout with time */
function lastMetrics(exId, excludeId) { for (const s of sorted()) { if (s.id === excludeId) continue; const it = s.items.find(i => i.exId === exId && i.m); if (it) return it.m.slice(); } return null; }
function lastBoutFor(exId, excludeId) { for (const s of sorted()) { if (s.id === excludeId) continue; for (const it of s.items) if (it.exId === exId) { const b = it.sets.filter(st => +st.t > 0).pop(); if (b) return b; } } return null; }
/* sessions, newest first (shared: callers copy it before changing its order) */
const SORT = { k: null, v: [] };
const sorted = () => { const k = [S.sessions, S.sessions.size, EDITS]; if (!same(SORT.k, k)) { SORT.k = k; SORT.v = [...S.sessions.values()].sort((a, b) => b.startedAt - a.startedAt); } return SORT.v; };
const activeSession = () => sorted().find(s => !s.endedAt);
const cur = () => S.sessions.get(S.arg);
const CMP = { k: null };
/* ---------- sets that look like typos (GitHub issue #3; the rules are in lib/typos.js) ----------
   Until a suspected typo is kept as it is or fixed, it's left out of records, estimated maxes, intensity, volume,
   hints and the coach, and its row asks about it. */
const SUSC = { k: null, info: new Map() };
function suspects() {
  const k = [S.sessions, S.sessions.size, S.library, S.library.length, EDITS];
  if (SUSC.k && same(SUSC.k, k)) return SUSC.info;
  const kind = new Map(S.library.map(e => [e.id, e.kind]));
  SUSC.k = k; SUSC.info = findTypos(S.sessions.values(), id => kind.get(id)); return SUSC.info;
}
/* a set that counts toward the numbers: logged, and not a suspected typo */
const counted = st => +st.r > 0 && !suspects().has(st.id);
/* a session as the numbers see it: without its suspected typos (the same object when it has none) */
function cleanOf(s, sus = suspects()) {
  if (!sus.size || !s.items.some(it => it.sets.some(st => sus.has(st.id)))) return s;
  return { ...s, items: s.items.map(it => it.sets.some(st => sus.has(st.id)) ? { ...it, sets: it.sets.filter(st => !sus.has(st.id)) } : it) };
}
/* the history (every session but the live one), worked out once and kept until something in it changes: queue()
   bumps DATA_REV for every save but a live session's, and a load swaps in new Maps. A tick then adds just the live
   session to a copy of it. Sets that look like typos are judged against all sessions, the live one included, so
   when a tick changes which past sets look like typos, the history is worked out again. */
const HIST = { k: null, T: null, sus: null };
const susOutside = (sus, sid) => { const o = []; for (const [id, x] of sus) if (x.sid !== sid) o.push(id); return o.sort().join(' '); };
function compute() {
  const ck = [S.sessions, S.sessions.size, S.library, S.library.length, EDITS];
  if (S.A && same(CMP.k, ck)) return S.A;
  CMP.k = ck;
  const exMap = new Map(S.library.map(e => [e.id, e])), sus = suspects(), byStart = (a, b) => a.startedAt - b.startedAt;
  const ctx = { exMap, savedOrm, loadOf, e1rm, effortInt,
    /* weight and rep PRs; a live session's faded weights count, as they do when a set is ticked */
    weightOf: (st, s, it) => { const w = +(s.endedAt ? st.w : st.w ?? st.pw) || 0; return exMap.get(it.exId)?.kind === 'bw' || w > 0 ? w : null; },
    /* cardio: records (longest, farthest, fastest) and each session's time, distance and effort */
    how: id => { const e = exMap.get(id); return e && e.kind === 'c' ? howOf(e.name) : null; } };
  const all = [...S.sessions.values()], live = all.filter(s => !s.endedAt);
  let T = null;
  if (live.length === 1) {
    const L = live[0], hk = [S.sessions, S.sessions.size, S.library, S.library.length, DATA_REV, L.id], out = susOutside(sus, L.id);
    if (!HIST.T || !same(HIST.k, hk) || HIST.sus !== out) {
      HIST.T = statsRun(all.filter(s => s !== L).map(s => cleanOf(s, sus)).sort(byStart), ctx); HIST.k = hk; HIST.sus = out;
    }
    /* the live session is the newest; one that was moved back in time goes through it all */
    if (L.startedAt > HIST.T.maxStart) { T = statsFork(HIST.T, L); statsStep(T, cleanOf(L, sus), ctx); }
  }
  if (!T) T = statsRun(all.map(s => cleanOf(s, sus)).sort(byStart), ctx);
  S.A = { sess: T.sess, set: T.set, ex: T.ex, sus, rec: T.rec, cr: T.cr, splitUse: T.splitUse };
  return S.A;
}
/* the best estimated 1RM for a lift from finished sessions, leaving out one session if asked */
function prevBestE1rm(exId, excludeSid) {
  const e = compute().ex.get(exId); if (!e) return 0;
  return e.top1Sid && e.top1Sid === excludeSid ? e.top2 : e.top1;
}
/* your 1RM for a lift: the higher of the one set by hand and the best estimate (leaving out one session) */
const oneRmOf = (key, excludeSid) => Math.max(savedOrm(key)?.kg || 0, prevBestE1rm(key, excludeSid));
/* 22 Dec */
const fmtDay = t => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
const roundW = kg => { const st = unit() === 'lb' ? 1 : 0.5; return fromU(Math.round(toU(kg) / st) * st); };
function liveTop(s, it) { const ex = exOf(it.exId), sus = suspects(); let b = 0, bs = null; for (const st of it.sets) { if (sus.has(st.id)) continue; const v = e1rm(loadOf(st, ex), +st.r || 0); if (v > b) { b = v; bs = st; } } return { v: b, st: bs }; }
function ormLine(s, it) {
  const ex = exOf(it.exId); if (!ex) return '';
  const base = oneRmOf(it.exId, s.id), top = liveTop(s, it).v, saved = (savedOrm(it.exId)?.kg || 0) >= base - 1e-6 && base > 0;
  if (!base && !top) return `${esc(ex.muscle)} · first log`;
  const b = S.A.rec?.before.get(s.id + ':' + it.exId);
  /* a set that beats your 1RM shows as the change, kept in one piece: est. 1RM 131.5 → 134 kg ↑ */
  const lbl = saved ? '1RM' : 'est. 1RM', up = top > base * 1.0001 && base > 0;
  const orm = up ? `<span class="nw">${lbl} ${fmtW(roundW(base))} → <em class="pr">${fmtW(roundW(top))} ${unit()} ↑</em></span>`
    : `${lbl} ${base ? fmtW(roundW(base)) + ' ' + unit() : '—'}${top > 0 && !base ? ` · today ${fmtW(roundW(top))}` : ''}`;
  return `${esc(ex.muscle)}${b && b.w >= 0 ? ` · PR ${prSet({ w: b.w, r: b.wr }, ex)}` : ''} · ${orm}`;
}
/* a ticked set that beats your 1RM raises it there and then (your 1RM is the higher of the one you set and your best
   set's estimate): a short message says so, once per new value. Fix the set and the 1RM follows it back. */
const ormSaid = new Map();
function oneRmNote(s, it, st) {
  const ex = exOf(it.exId), k = it.exId; if (!ex || isCardio(ex) || s.endedAt || suspects().has(st.id)) return;
  const v = e1rm(loadOf(st, ex), +st.r || 0), base = oneRmOf(k, s.id);
  if (!(v > 0) || !(base > 0) || v <= base * 1.0001) return;
  const val = roundW(v), sk = s.id + ':' + k; if (val <= base || (ormSaid.get(sk) || 0) >= val) return;
  ormSaid.set(sk, val);
  toast(`New 1RM: ${fmtW(val)} ${unit()} on ${exName(k)}`);
}
/* set a 1RM by hand (a tested max) for an exercise */
function editOneRm(key) {
  const ex = exOf(key); if (!ex) return; const est = prevBestE1rm(key), u = unit(), sv = savedOrm(key);
  openSheet(`<div class="sh-h"><h3>${esc(exName(key))} 1RM</h3>${xBtn()}</div><div class="form">
  <label>One-rep max (${u})<input class="field" id="orm-v" inputmode="decimal" value="${sv ? fmtW(sv.kg) : ''}" placeholder="${est ? fmtW(roundW(est)) : '0'}"></label>
  <p class="muted" style="font-size:13px">${est ? `Your best estimate from logged sets is ${fmtW(roundW(est))} ${u}.` : 'Log a few sets and Synergym will estimate it for you.'} Your 1RM is the higher of this and your best set, so a set that beats it raises it by itself.</p></div>
  <div class="btns">${sv ? '<button class="btn line" id="orm-clear" style="margin-right:auto">Use estimate instead</button>' : ''}<button class="btn" id="orm-save">Save</button></div>`, r => {
    const save = v => { if (!(v > 0 && v < 2000)) return toast('Enter a weight above 0'); setSavedOrm(key, v); closeSheet(); render(false); toast(`1RM saved: ${fmtW(v)} ${u}`); };
    r.querySelector('#orm-save').onclick = () => save(fromU(parseFloat(r.querySelector('#orm-v').value.replace(',', '.'))));
    r.querySelector('#orm-clear')?.addEventListener('click', () => { setSavedOrm(key, 0); closeSheet(); render(false); toast('Using your best estimate'); });
  });
}
/* muscle groups: the user's own list (falls back to the defaults) */
function editMuscles() {
  const rows = muscles().map(m => ({ orig: m, name: m }));
  const count = m => S.library.filter(e => !e.archived && e.muscle === m).length;
  const draw = () => {
    $('#sheet-body').innerHTML = `<div class="sh-h"><h3>Muscle groups</h3>${xBtn()}</div>
    <p class="muted" style="font-size:13px;margin-bottom:var(--s0)">Rename a group and its exercises move with it. A group can be removed once no exercises use it.</p>
    <div class="share-row" style="margin-bottom:var(--s0)"><input class="field" id="mg-new" placeholder="New muscle group, e.g. Forearms" maxlength="30"><button class="btn ghost" id="mg-add">Add</button></div>
    <div class="mg-list">${rows.map((r, i) => `<div class="mg-row"><input class="field" data-mg="${i}" value="${esc(r.name)}" maxlength="30" aria-label="Muscle group name"><span class="lbl mg-n">${r.orig ? count(r.orig) : 0} ex</span>
      <button class="iconbtn" data-mg-del="${i}" aria-label="Remove ${esc(r.name)}"${r.orig && count(r.orig) ? ' disabled title="Move or remove its exercises first" style="opacity:.35"' : ''}>${ICON.x}</button></div>`).join('')}</div>
    <div class="btns sheet-foot"><button class="btn line" id="mg-reset" style="margin-right:auto">Reset</button><button class="btn" id="mg-save">Save</button></div>`;
    const r = $('#sheet-body');
    r.querySelectorAll('[data-mg]').forEach(inp => inp.oninput = () => { rows[+inp.dataset.mg].name = inp.value; });
    r.querySelectorAll('[data-mg-del]').forEach(b => b.onclick = () => { if (b.disabled) return; rows.splice(+b.dataset.mgDel, 1); draw(); });
    const add = () => { const v = r.querySelector('#mg-new').value.trim().slice(0, 30); if (!v) return; if (rows.some(x => x.name.trim().toLowerCase() === v.toLowerCase())) return toast('That group already exists'); if (rows.length >= 40) return toast('Up to 40 groups'); rows.push({ orig: null, name: v }); draw(); setTimeout(() => $('#mg-new')?.focus(), 0); };
    r.querySelector('#mg-add').onclick = add;
    r.querySelector('#mg-new').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    r.querySelector('#mg-reset').onclick = () => { const used = new Set(S.library.filter(e => !e.archived).map(e => e.muscle)); rows.length = 0; for (const m of DEFAULT_MUSCLES) rows.push({ orig: muscles().includes(m) ? m : null, name: m }); for (const m of used) if (!DEFAULT_MUSCLES.includes(m)) rows.push({ orig: m, name: m }); draw(); };
    r.querySelector('#mg-save').onclick = () => {
      const names = rows.map(x => x.name.trim().slice(0, 30));
      if (names.some(n => !n)) return toast('Muscle groups need a name');
      if (new Set(names.map(n => n.toLowerCase())).size !== names.length) return toast('Two groups have the same name');
      /* every rename at once, so swapping two names (A → B and B → A) doesn't merge the groups */
      const ren = new Map(rows.filter(x => x.orig && x.orig !== x.name.trim()).map(x => [x.orig, x.name.trim()]));
      let moved = 0;
      for (const e of S.library) if (ren.has(e.muscle)) { e.muscle = ren.get(e.muscle); queue('x:' + e.id, 200); moved++; }
      for (const sp of S.splits.values()) { let ch = false; for (const d of sp.days) for (const x of d.exercises) if (ren.has(x.muscle)) { x.muscle = ren.get(x.muscle); ch = true; } if (ch) queue('sp:' + sp.id, 400); }
      S.profile.muscles = names; queue('p', 0); closeSheet(); render(false);
      toast(moved ? `Muscle groups saved · ${plural(moved, 'exercise')} moved` : 'Muscle groups saved');
    };
  };
  openSheet('', null); draw();
}
const tier = v => v >= 88 ? 'Max effort' : v >= 75 ? 'Hard' : v >= 60 ? 'Moderate' : v > 0 ? 'Easy' : 'No working sets yet';
const tierShort = v => v >= 88 ? 'MAX' : v >= 75 ? 'HARD' : v >= 60 ? 'MOD' : v > 0 ? 'EASY' : '—';
function sessName(s) {
  if (s.name) return s.name; const cnt = new Map();
  for (const it of s.items) { const e = exOf(it.exId), m = isCardio(e) ? 'Cardio' : e?.muscle; if (m) cnt.set(m, (cnt.get(m) || 0) + Math.max(1, it.sets.length)); }
  const top = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  /* cardio alone is named after what was done: Run, or Run + Row */
  if (top.length === 1 && top[0] === 'Cardio') { const n = [...new Set(s.items.map(it => exOf(it.exId)?.name).filter(Boolean))]; return n.slice(0, 2).join(' + ') + (n.length > 2 ? ` +${n.length - 2}` : ''); }
  return top.length ? top.join(' + ') : 'Session';
}
function groupsOf(s) {
  const map = new Map();
  s.items.forEach((it, ii) => it.sets.forEach((st, si) => { if (st.g) { if (!map.has(st.g)) map.set(st.g, []); map.get(st.g).push({ it, st, ii, si }); } }));
  const out = []; let n = 0;
  for (const [g, m] of map) { if (m.length < 2) continue; m.sort((a, b) => a.ii - b.ii || a.si - b.si); out.push({ g, letter: String.fromCharCode(65 + (n++ % 26)), ...classify(m), m }); }
  return out;
}
function classify(m) {
  const exs = [...new Set(m.map(x => x.it.exId))];
  if (exs.length >= 3) return { type: 'Giant set', ab: 'GS' };
  if (exs.length === 2) return { type: 'Superset', ab: 'SS' };
  const w = m.map(x => +(x.st.w ?? x.st.pw) || 0); let down = false, up = false;
  for (let i = 1; i < w.length; i++) { if (w[i] < w[i - 1] - 1e-6) down = true; else if (w[i] > w[i - 1] + 1e-6) up = true; }
  if (down && !up) return { type: 'Drop set', ab: 'DS' };
  if (!down && !up) return { type: 'Rest-pause', ab: 'RP' };
  return { type: 'Pyramid', ab: 'PY' };
}
function cleanGroups(s) { const c = new Map(); for (const it of s.items) for (const st of it.sets) if (st.g) c.set(st.g, (c.get(st.g) || 0) + 1); for (const it of s.items) for (const st of it.sets) if (st.g && c.get(st.g) < 2) st.g = null; }
function consistency() {
  const target = S.profile.target || 3, list = sorted().filter(s => s.items.length), cw = weekStart(Date.now()), counts = new Map();
  for (const s of list) { const k = weekStart(s.startedAt); counts.set(k, (counts.get(k) || 0) + 1); }
  const thisWeek = counts.get(cw) || 0;
  if (!list.length) return { score: null, thisWeek, target, streak: 0 };
  const firstW = weekStart(list[list.length - 1].startedAt); let sum = 0, n = 0;
  for (let i = 1; i <= 8; i++) { const w = shiftWeek(cw, -i); if (w < firstW) break; sum += Math.min(1, (counts.get(w) || 0) / target); n++; }
  const score = n ? sum / n * 100 : Math.min(1, thisWeek / target) * 100;
  let streak = thisWeek >= target ? 1 : 0; for (let i = 1; i < 520; i++) { if ((counts.get(shiftWeek(cw, -i)) || 0) >= target) streak++; else break; }
  return { score, thisWeek, target, streak };
}
/* the consistency badge (src/lib/tier.js, src/ui/badge.js): worked out again only when the data, the target or the
   week changes; null until a session is logged */
const TC = { k: null, v: null };
function tierNow() {
  const now = Date.now(), target = S.profile.target || 3, k = [DATA_REV, target, weekStart(now), weekStartDay()].join('|');
  if (TC.k === k && TC.s === S.sessions) return TC.v;
  const v = tierOf(sorted().filter(s => s.items.length).map(s => s.startedAt), target, now);
  Object.assign(TC, { k, s: S.sessions, v });
  return v;
}
const tierName = t => `Tier ${TIERS[t]}`;
/* what each tier asks, in words */
const tierRule = t => t === 0 ? 'Log a session' : t === 5 ? `Tier V for ${HOLD} weeks in a row` : `Score ${RULES[t][0]}+${RULES[t][1] ? ` over ${RULES[t][1]} weeks` : ''}`;
const tierNext = T => !T ? '' : T.next ? `${tierName(T.next.tier)} in ${plural(T.next.weeks, 'week')} on target` : T.tier === 5 ? 'The top tier. Keep it.' : '';
function dayIntensity() { const m = new Map(); for (const s of S.sessions.values()) { if (!s.items.length) continue; const k = dayKey(s.startedAt), v = S.A.sess.get(s.id)?.int || 0; m.set(k, Math.max(m.get(k) ?? 0, v)); } return m; }
function lastSetsFor(exId, excludeId) {
  for (const s of sorted()) { if (s.id === excludeId) continue; const it = s.items.find(i => i.exId === exId && i.sets.some(counted)); if (it) return it.sets.filter(counted); }
  return null;
}
/* the last n sessions' logged sets for an exercise, newest first */
function historyFor(exId, excludeId, n = 2) {
  const out = [];
  for (const s of sorted()) { if (s.id === excludeId) continue; const it = s.items.find(i => i.exId === exId && i.sets.some(counted)); if (it) { out.push(it.sets.filter(counted)); if (out.length >= n) break; } }
  return out;
}
/* weights snap to what you can load: 2.5 kg or 5 lb steps */
const loadStep = () => unit() === 'lb' ? 5 : 2.5;
const snapW = kg => fromU(Math.round(toU(kg) / loadStep()) * loadStep());
/* what the split planned for an exercise in a session started from a split day */
const dayPlan = (s, exId) => { const sp = s.splitId && S.splits.get(s.splitId), d = sp && sp.days[s.splitDay]; return d ? d.exercises.find(x => x.exId === exId) || null : null; };
const suggestFor = (s, it) => { const x = dayPlan(s, it.exId); return planFor(it.exId, { reps: x ? x.reps : null, sets: x ? x.sets : it.sets.length || 3, excludeSid: s.id, deload: !!s.deload }); };

/* the one close button: every sheet, the Coach and full-screen widgets show it, top right */
/* the control that puts an open panel away, the tour included: a ✕ (style.css, round buttons) */
const xBtn = (act = 'close', label = 'Close', cls = '', icon = ICON.x) => `<button class="xbtn${cls}" data-act="${act}" aria-label="${label}">${icon}</button>`;

/* ================= coach ================= */
/* The coach (src/lib/coach.js) reads finished sessions only, so its reading is worked out again only when they,
   the exercises, splits, goals or the date change. queue() bumps DATA_REV on every save except edits to a live
   session; loads swap in new Maps and arrays, which the cache also notices. */
let DATA_REV = 0;
const CO = { a: null, k: null };
/* the coach can be switched off in Settings: then every hint of it goes, and suggestions are the plain next-set rule */
const coachOn = () => S.profile.coachOn !== false;
function coach() {
  const now = Date.now(), p = S.profile;
  const k = [DATA_REV, dayKey(now), p.exp, p.target, bwNow(), p.unit, JSON.stringify(p.liftGoals || []), (p.restDays || []).slice(-1)[0] || ''].join('|');
  if (CO.a && CO.k === k && CO.s === S.sessions && CO.l === S.library && CO.p === S.splits) return CO.a;
  const exMap = new Map(S.library.map(e => [e.id, e]));
  const log = [...S.sessions.values()].filter(s => s.endedAt).sort((a, b) => a.startedAt - b.startedAt).map(s => ({ id: s.id, t: s.startedAt, splitId: s.splitId, splitDay: s.splitDay,
    items: s.items.filter(it => exMap.get(it.exId)?.kind !== 'c').map(it => { const ex = exMap.get(it.exId); return { exId: it.exId, sets: it.sets.filter(counted).map(st => ({ w: +st.w || 0, r: +st.r, load: loadOf(st, ex) })) }; }) }))
    /* the coach reads lifting: a session of cardio alone isn't training load for it */
    .filter(s => s.items.some(it => it.sets.length));
  const nx = nextSplitDay(), last = log[log.length - 1], sp = nx ? nx.sp : (last && last.splitId && S.splits.get(last.splitId)) || null, day = nx && nx.sp.days[nx.i];
  const ctx = { now, exp: p.exp, target: p.target, round: snapW, split: sp && { id: sp.id, name: sp.name, days: sp.days }, lastSplitDay: last && sp && last.splitId === sp.id ? last.splitDay : null,
    nextMuscles: day ? [...new Set(day.exercises.filter(x => x.kind !== 'c').map(x => x.muscle))] : [], muscleOf: id => exMap.get(id)?.muscle,
    goals: (p.liftGoals || []).filter(g => exMap.has(g.exId)), savedOf: id => savedOrm(id) };
  const a = analyse(log, ctx);
  /* trained today: the call is for tomorrow morning */
  if (doneToday().length) { const t = new Date(now); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0); a.next = { ...withBreak(readiness(log, a.series, { ...ctx, now: t.getTime() }), a.deload), when: 'tomorrow' }; }
  else a.next = { ...a.ready, when: 'today' };
  a.ctx = ctx; a.rest = muscleRest(log, now, ctx.muscleOf);
  Object.assign(CO, { a, k, s: S.sessions, l: S.library, p: S.splits });
  return a;
}
/* the coach's target for an exercise next time: weight, reps and sets. A goal on the lift sets its work; an easy
   day lightens everything, and so does a session the lifter switched to Deload. */
function planFor(key, { reps = null, sets = 3, excludeSid = null, deload = false } = {}) {
  const ex = exOf(key); if (!ex || isCardio(ex)) return null;
  if (!coachOn()) { const p = suggestNext(historyFor(key, excludeSid), { bw: ex.kind === 'bw', step: fromU(loadStep()), round: snapW }); return p && { ...p, sets }; }
  const a = coach(), g = a.goals.find(x => x.goal.exId === key && x.plan && x.status !== 'ready' && x.status !== 'no-data');
  return prescribe(historyFor(key, excludeSid), { range: parseRange(reps), sets, bw: ex.kind === 'bw', step: fromU(loadStep()), round: snapW,
    call: a.ready.call === 'train' ? 'train' : 'easy', deload: deload || a.deload.status === 'now', goalWeek: g ? g.plan.week : null, e1: g ? g.cur : 0 });
}
const bwNow = () => { const l = S.profile.bwLog; return l && l.length ? l[l.length - 1].kg : S.profile.bw; };
const isRestDay = d => d.rest || /^rest$/i.test(d.type.trim());
/* twice a day: a split day marked "same" is a second session on the same calendar day as the day before it
   (only when both are training days). Labels count calendar days: Day 1, Day 1 · 2nd session, Day 2 … */
const isSecond = (days, i) => i > 0 && !!days[i] && !!days[i].same && !isRestDay(days[i]) && !isRestDay(days[i - 1]) && !isSecond(days, i - 1);
/* the most sessions one day can hold */
const DAY_MAX = 2;
function dayNum(days, i) { let n = 0, k = 1; for (let j = 0; j <= i && j < days.length; j++) { if (isSecond(days, j)) k++; else { n++; k = 1; } } return [n, k]; }
const ord = k => ['', '1st', '2nd', '3rd'][k] || k + 'th';
function dayLabel(days, i) { if (!days || !days[i]) return `Day ${i + 1}`; const [n, k] = dayNum(days, i); return k > 1 ? `Day ${n} · ${ord(k)} session` : `Day ${n}`; }
/* finished sessions started today with at least one logged set, newest first */
const doneToday = () => { const t = dayKey(Date.now()); return sorted().filter(s => s.endedAt && dayKey(s.startedAt) === t && s.items.some(it => it.sets.some(setLogged))); };
/* a planned second session: the split day before it was trained today */
const plannedSecond = (spid, i) => { const sp = S.splits.get(spid); return !!sp && isSecond(sp.days, i) && doneToday().some(s => s.splitId === spid && s.splitDay === i - 1); };
/* the split you're on: the one you switched to, as long as you keep it; until you ever do, the one you last trained.
   plain: what its order says, leaving out a day picked by hand */
function nextSplitDay(plain = false) {
  if (!S.splits.size) return null;
  /* a day the user picked by hand wins until they start their next session */
  const pk = S.profile.nextDay, newest = sorted()[0];
  if (!plain && pk && (!newest || newest.startedAt < pk.at)) { const sp = S.splits.get(pk.sp), d = sp && sp.days[pk.i]; if (d && !isRestDay(d)) return { sp, i: pk.i, picked: true }; }
  const main = S.splits.get(S.profile.mainSplit), own = main && main.days.some(d => !isRestDay(d)) ? main : null;
  const last = sorted().find(s => (own ? s.splitId === own.id : s.splitId && S.splits.has(s.splitId)));
  const sp = own || (last ? S.splits.get(last.splitId) : [...S.splits.values()].sort((a, b) => b.updatedAt - a.updatedAt)[0]);
  if (!sp || !sp.days.length || sp.days.every(isRestDay)) return null;
  const used = last && last.splitId === sp.id ? last.splitDay : -1;
  let i = ((used ?? -1) + 1) % sp.days.length;
  for (let k = 0; k < sp.days.length && isRestDay(sp.days[i]); k++) i = (i + 1) % sp.days.length;
  /* a second session is up next only on the day its first session was trained; otherwise the split moves on */
  if (isSecond(sp.days, i) && !(last && last.splitId === sp.id && last.splitDay === i - 1 && dayKey(last.startedAt) === dayKey(Date.now())))
    for (let k = 0; k < sp.days.length && (isSecond(sp.days, i) || isRestDay(sp.days[i])); k++) i = (i + 1) % sp.days.length;
  return { sp, i, second: isSecond(sp.days, i) };
}

/* ================= router ================= */
let depth = 0;
function parsePath() {
  const seg = location.pathname.split('/').filter(Boolean);
  switch (seg[0]) {
    case undefined: return ['today'];
    case 'history': return ['history'];
    case 'exercises': return seg[1] ? ['exercise', seg[1]] : ['exercises'];
    case 'splits': if (seg[1] === 'shared' && seg[2]) return ['shared', seg[2]]; return seg[1] ? ['split', seg[1]] : ['splits'];
    case 'session': return seg[1] ? ['session', seg[1]] : ['today'];
    case 'settings': return ['prefs'];
    case 'guide': return ['guide'];
    case 'coach': return ['coach', seg[1]];
    case 'w': return seg[1] ? ['widget', seg[1]] : ['today'];
    case 'logbook': return ['logbook'];
    case 's': return seg[1] ? ['public', seg[1]] : ['today'];
    case 'go': return ['go', seg.slice(1).join('/')];
    default: return ['today'];
  }
}
const pathOf = (v, a) => ({ today: '/', history: '/history', exercises: '/exercises', exercise: '/exercises/' + a, splits: '/splits', split: '/splits/' + a, shared: '/splits/shared/' + a, session: '/session/' + a, prefs: '/settings', guide: '/guide', coach: '/coach' + (a ? '/' + a : ''), public: '/s/' + a, widget: '/w/' + a, logbook: '/logbook' })[v] || '/';
function go(v, a = null, { replace = false } = {}) {
  const path = pathOf(v, a);
  if (replace) history.replaceState({ d: depth }, '', path); else { depth++; history.pushState({ d: depth, from: S.view }, '', path); }
  route(true);
}
function back() {
  if (depth > 0) return history.back();
  navDir = 'back'; go(upOf(S.view), null, { replace: true });
}
/* where Back goes when there's no history to go back through (a page opened straight from a link) */
const upOf = v => ({ exercise: 'exercises', split: 'splits', shared: 'splits', guide: 'prefs' })[v] || 'today';
addEventListener('popstate', e => { const d = e.state?.d || 0; navDir = d < depth ? 'back' : 'fwd'; depth = d; route(true); });
/* page change: a curtain wipe through the View Transitions API where the browser has it
   (old page lifts away, new page is revealed from below; reversed when going back). */
let navDir = 'fwd';
const TABS = ['today', 'splits', 'exercises', 'history', 'prefs'];
/* the Logbook tab: History is its List, the calendar its Calendar; the tab opens on whichever was used last */
const LB_VIEWS = new Set(['history', 'logbook']);
function lbMode(v) {
  if (v) { try { localStorage.setItem('sg-lbmode', v); } catch {} return v; }
  try { const m = localStorage.getItem('sg-lbmode'); return LB_VIEWS.has(m) ? m : 'history'; } catch { return 'history'; }
}
/* the switch's glass goes across from where it was on the other view (or, with no lens, the pill is put back there for a
   frame and let go: it glides to the side just picked) */
function lbGlide(v) {
  const m = $('.lb-mode', v), p = S.lbPill; S.lbPill = null; if (!m || !p || lensRun(m, p, restOf(m))) return;
  const x = m.style.getPropertyValue('--x'), w = m.style.getPropertyValue('--w');
  m.classList.add('nt'); m.style.setProperty('--x', p[0] + 'px'); m.style.setProperty('--w', p[1] + 'px'); void m.offsetWidth;
  m.classList.remove('nt'); m.style.setProperty('--x', x); m.style.setProperty('--w', w);
}
/* the tab's header, the same in both views so nothing moves when it flips */
const lbHead = (on, cls = '') => `<header class="wf-top lb-top ${cls}"><div><h1 class="h1">Logbook</h1></div>${lbSwitch(on)}</header>`;
const lbSwitch = on => `<span class="seg lb-mode" role="tablist" aria-label="Logbook view">${[['logbook', 'Calendar'], ['history', 'List']].map(([v, l]) => `<button role="tab" class="${on === v ? 'on' : ''}" aria-selected="${on === v}" data-act="lb-mode" data-v="${v}">${l}</button>`).join('')}</span>`;
function route(enter = true) {
  const [v, a] = parsePath();
  /* leaving the page closes the theme picker over it, and the dock's menu */
  closeThemes(); HM?.hide();
  /* a link from a calendar reminder: remember it, show Home, and open the workout once the data is in (after
     signing in, if need be) */
  if (v === 'go') { try { localStorage.setItem('sg-go', JSON.stringify({ to: a || '', at: Date.now() })); } catch {} history.replaceState({ d: depth }, '', '/'); return route(enter); }
  const arg = a ? decodeURIComponent(a) : null, changed = v !== S.view || arg !== S.arg, from = S.view;
  if (S.edit && (v !== 'session' || arg !== S.edit.id)) endEdit();
  /* a finished session can be changed wherever it's opened: its Edit button is always there (GitHub issue #3) */
  S.lbCtx = v === 'session' ? arg : null;
  S.view = v; S.arg = arg; S.link = null; S.spLink = null;
  let dir = navDir; navDir = 'fwd';
  /* tab to tab: a sideways slide in the direction of the tab bar (the Logbook's Calendar sits in History's place) */
  const tab = x => TABS.indexOf(x === 'logbook' ? 'history' : x), ti = tab(from), tj = tab(v);
  if (ti >= 0 && tj >= 0 && ti !== tj) dir = tj > ti ? 'tab-fwd' : 'tab-back';
  /* the Logbook's Calendar and List are one tab: flipping between them swaps the page in place */
  const lbSwap = LB_VIEWS.has(from) && LB_VIEWS.has(v);
  if (LB_VIEWS.has(v)) lbMode(v);
  if (v !== 'today' && v !== 'widget') S.homeRestore = null;
  /* Consistency's Ending month lasts while it's open */
  if (v !== 'widget') S.cEnd = null;
  if (changed) S.tierAt = null;
  /* Calendar to List and back: the switch's pill glides from where it was, the page under the header slides
     sideways (Calendar is on the left, List on the right), as a tab change does, and nothing rises in again */
  if (lbSwap) { const m = $('#view .lb-mode'); S.lbPill = m && (lensAt(m) || restOf(m)); S.lbSwap = true; dir = v === 'history' ? 'lb-fwd' : 'lb-back'; }
  /* an expanded view (a widget or the Coach, full screen) grows out of the card or button it was opened from, and
     shrinks back into it on the way back, if it's still there */
  let grew = null;
  if (EXPANDED.has(v) && dir === 'fwd') {
    /* a widget's card as a whole, whatever in it was tapped */
    const t = tapAt(), el = t && !t.closest('#nav') ? t.closest('.wcell[data-w] > .wg') || t : null;
    grew = el && onScreen(el) ? el : null; growFrom = grew ? { view: from, sel: selOf(el) } : null; if (grew) dir = 'grow';
  }
  else if (EXPANDED.has(from) && dir === 'back' && growFrom && growFrom.view === v && growFrom.sel) dir = 'shrink';
  else if (!EXPANDED.has(v)) growFrom = null;
  if (enter && changed && !SPL.el && S.loaded && !document.hidden) {
    const root = document.documentElement, gen = ++vtGen, back = dir === 'shrink' ? growFrom : null;
    if (back) growFrom = null;
    /* (while the phone saves power, lib/pace.js, the page alone comes up from where the card is: the two as one shape
       would have to be drawn again for every frame) */
    if (grew && eco()) { growAt(grew); return turn('up', gen, lbSwap); }
    if (!(grew || back) || eco() || !document.startViewTransition) return turn(dir === 'grow' ? 'fwd' : dir === 'shrink' ? 'back' : dir, gen, lbSwap);
    clearTimeout(turnT);
    /* a card and the page it opens are one shape for the change (style.css: morph): the card before and the page
       after on the way in, the page before and the card after on the way back. It's measured before anything changes */
    if (grew) growAt(grew);
    $('#view').classList.remove('pg-in', 'pg-parts', 'pg-out');
    root.dataset.nav = dir;
    morph(grew || $('#view'));
    root.classList.add('vt');
    vtNow = true;
    const t = document.startViewTransition(() => {
      render(true);
      /* a change cut short by a newer one leaves the naming to that one */
      if (gen !== vtGen) return;
      if (grew) return morph($('#view'));
      /* back to the card it grew from, where it is now that its page is drawn (and scrolled back to where it was) */
      const el = $(`#view ${back.sel}`), into = el && onScreen(el) ? el : null;
      if (into) growAt(into); else root.dataset.nav = 'back';
      morph(into);
    });
    /* a change skipped for a newer one has nothing to report */
    t.ready.catch(() => {});
    t.finished.finally(() => { if (gen === vtGen) { vtNow = false; morph(null); root.classList.remove('vt'); } });
  } else { if (dir === 'shrink') growFrom = null; render(enter); }
}
/* every other page change is played on the page itself (style.css: pg-out, pg-in): the old page goes in a blink, then the
   new one is drawn and comes in. The dock and a session's panel aren't touched by it, so they stay live glass all the way
   and answer at once. Between the Logbook's Calendar and List only what's under the header changes, straight away */
const PG_OUT = 70;
let turnT = 0, turnAt = 0;
function turn(dir, gen, swap) {
  const v = $('#view'), root = document.documentElement, going = v.classList.contains('pg-out');
  clearTimeout(turnT); vtNow = false; morph(null); root.classList.remove('vt');
  const next = () => {
    if (gen !== vtGen) return;
    root.dataset.nav = dir; v.classList.remove('pg-out'); v.classList.toggle('lb-swap', swap && !reduced); v.classList.toggle('pg-parts', S.view === 'session' && !reduced); if (!reduced) v.classList.add('pg-in');
    render(true);
    turnT = setTimeout(() => v.classList.remove('pg-in', 'pg-parts', 'lb-swap'), 450);
  };
  v.classList.remove('pg-in', 'pg-parts');
  if (swap || reduced) return next();
  /* (one already on its way out goes on, whichever page comes after it) */
  if (!going) { root.dataset.nav = dir; turnAt = performance.now(); v.classList.add('pg-out'); }
  turnT = setTimeout(next, Math.max(0, turnAt + PG_OUT - performance.now()));
}
const EXPANDED = new Set(['widget', 'coach']);
let growFrom = null;
/* page changes: the latest one (an earlier one still running is cut short by it), whether a card is growing into its page
   or back (a view transition), and the one element that is both (style.css: morph), or none */
let vtGen = 0, vtNow = false, morphEl = null;
const morph = el => { if (morphEl) morphEl.style.viewTransitionName = ''; morphEl = el || null; if (morphEl) morphEl.style.viewTransitionName = 'morph'; };
/* how to find a card or button again once its page is drawn anew */
function selOf(el) {
  const q = (k, v) => v == null ? '' : `[${k}="${CSS.escape(v)}"]`;
  const w = el.matches('.wg') && el.parentElement.dataset.w; if (w) return q('data-w', w) + ' > .wg';
  return el.dataset.act ? q('data-act', el.dataset.act) + q('data-id', el.dataset.id) + q('data-v', el.dataset.v) : null;
}
/* its box, if any of it is on screen */
function onScreen(el) { const r = el.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null; }
/* its box where it comes to rest: a card just drawn is still rising into place, a little bigger and lower, so its
   entrance (and its page's) is skipped to its end while it's measured and put straight back, before anything is
   drawn: nothing restarts and nothing finishes */
function restBox(el) {
  const held = [];
  for (let n = el; n && n !== document.body; n = n.parentElement) for (const a of n.getAnimations()) {
    const end = a.effect ? Number(a.effect.getComputedTiming().endTime) : NaN;
    if (a.playState === 'running' && a.currentTime != null && Number.isFinite(end) && end > 1) { held.push([a, a.currentTime]); a.currentTime = end - 1; }
  }
  const r = el.getBoundingClientRect();
  for (const [a, t] of held) a.currentTime = t;
  return r;
}
/* the box a page grows from or shrinks into, for the change's own layers (style.css: vt-grow, vt-shrink) */
function growAt(el) {
  /* (the screen's size is read here too: asked for between two of the lines below, it has the whole page styled again) */
  const r = restBox(el), h = document.documentElement.style, W = innerWidth, H = innerHeight, px = v => Math.round(v) + 'px', cr = getComputedStyle(el).borderTopLeftRadius;
  /* its corners: a round button's are a share of its size, which the page's own edge would take as a share of the screen */
  const rad = /%$/.test(cr) ? parseFloat(cr) / 100 * Math.min(r.width, r.height) : parseFloat(cr) || 0;
  h.setProperty('--g-t', px(r.top)); h.setProperty('--g-r', px(W - r.right)); h.setProperty('--g-b', px(H - r.bottom)); h.setProperty('--g-l', px(r.left));
  h.setProperty('--g-rad', px(rad)); h.setProperty('--g-ox', px(r.left + r.width / 2)); h.setProperty('--g-oy', px(r.top + r.height / 2));
}

/* ================= rendering ================= */
let rT;
const isTyping = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.closest('#view')); };
/* never in the middle of a tap: a button drawn again between a finger's down and up never gets its click */
let downAt = 0;
addEventListener('pointerdown', () => { downAt = performance.now(); }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { downAt = 0; }, true);
function soft() { clearTimeout(rT); rT = setTimeout(() => { if (downAt && performance.now() - downAt < 1500) return soft(); if (isTyping()) { S.pendingRender = true; return; } render(false); }, 60); }
document.addEventListener('focusout', () => setTimeout(() => { if (S.pendingRender && !isTyping()) { S.pendingRender = false; render(false); } }, 320));

const KEEPX = ['.hscroll', '.themes'];
/* fluid controls: segmented pills slide, switches glide, chips pop, even though views re-render */
const POPSEL = '.chip,.daysel button,.opt,.theme-card';
function fluidCapture(root) {
  return {
    /* a switch let go mid-drag (segdrag.js) starts its pill from where the finger left it */
    seg: $$('.seg, .auth-tabs', root).map(s => { const g = lensAt(s); if (g) return g; if (s.dataset.dragAt) return s.dataset.dragAt.split(',').map(Number); const b = s.querySelector('button.on'); return b ? [b.offsetLeft, b.offsetWidth] : null; }),
    /* a switch let go mid-drag (switchdrag.js) starts its thumb from where the finger left it */
    tog: $$('.toggle', root).map(t => lensAt(t) ? { lens: lensAt(t) } : t.dataset.dragX != null ? { x: +t.dataset.dragX, on: t.classList.contains('on') } : t.classList.contains('on')),
    pop: $$(POPSEL, root).map(e => e.classList.contains('on'))
  };
}
/* text boxes that wrap and grow instead of cutting long text off */
const grow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
function wireScrollers(root) {
  for (const t of $$('textarea.autosize', root)) { grow(t); if (!t._ag) { t._ag = 1; t.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } }); } }
  /* fade hints at the edges that have more to scroll to: all measured first, then marked (one layout, not one each) */
  const sc = $$('.hscroll, .types', root), mark = (el, m) => { el.classList.toggle('more-l', m[0] > 4); el.classList.toggle('more-r', m[1] - m[0] > 4); };
  const ms = sc.map(el => [el.scrollLeft, el.scrollWidth - el.clientWidth]);
  sc.forEach((el, i) => { mark(el, ms[i]); if (!el._sw) { el._sw = 1; el.addEventListener('scroll', () => mark(el, [el.scrollLeft, el.scrollWidth - el.clientWidth]), { passive: true }); } });
}
function fluidApply(root, prev) {
  wireScrollers(root);
  /* dressed as glass first, then measured: the other way round, the words faded over from the plain switch's colours */
  const segs = $$('.seg, .auth-tabs', root), bare = segs.filter(s => !s.style.getPropertyValue('--w')); for (const s of segs) s.classList.add('pill');
  /* one drawn for the first time has its pill where it belongs at once: it used to slide in from the left edge */
  for (const s of bare) s.classList.add('nt');
  const at = segs.map(s => { const b = s.querySelector('button.on'); return b ? [b.offsetLeft, b.offsetWidth] : null; });
  segs.forEach((s, i) => {
    if (!at[i]) { s.style.setProperty('--w', '0px'); return; }
    const [x, w] = at[i], p = prev && prev.seg[i];
    /* the glass goes across as a lens (lens.js), from wherever it was on the switch this one takes the place of */
    if (p && lensRun(s, p, [x, w])) { s.style.setProperty('--x', x + 'px'); s.style.setProperty('--w', w + 'px'); return; }
    if (p && (p[0] !== x || p[1] !== w) && pillFlow(s, p, [x, w])) { s.style.setProperty('--x', x + 'px'); s.style.setProperty('--w', w + 'px'); return; }
    if (p && (p[0] !== x || p[1] !== w)) { s.classList.add('nt'); s.style.setProperty('--x', p[0] + 'px'); s.style.setProperty('--w', p[1] + 'px'); void s.offsetWidth; s.classList.remove('nt'); }
    s.style.setProperty('--x', x + 'px'); s.style.setProperty('--w', w + 'px');
  });
  if (bare.length) { void bare[0].offsetWidth; for (const s of bare) s.classList.remove('nt'); }
  if (!prev) return;
  $$('.toggle', root).forEach((t, i) => {
    const p = prev.tog[i], now = t.classList.contains('on');
    if (p && p.lens) { lensRun(t, p.lens, restOf(t)); return; }
    /* across: the track changes colour on the way */
    if (typeof p === 'boolean' && p !== now && lensRun(t, restOf(t, p), restOf(t))) { t.classList.toggle('on', p); void t.offsetWidth; t.classList.toggle('on', now); return; }
    if (p && typeof p === 'object') {
      t.classList.add('nt', 'tg-from'); t.style.setProperty('--tx', p.x + 'px'); void t.offsetWidth;
      t.classList.remove('nt', 'tg-from'); t.style.removeProperty('--tx'); return;
    }
    const was = p; if (was == null || was === now) return;
    t.classList.add('nt'); t.classList.toggle('on', was); void t.offsetWidth; t.classList.remove('nt'); t.classList.toggle('on', now);
  });
  $$(POPSEL, root).forEach((e, i) => { if (prev.pop[i] === false && e.classList.contains('on')) e.classList.add('pop-on'); });
}
let fluidT = 0;
addEventListener('resize', () => { clearTimeout(fluidT); fluidT = setTimeout(() => { fluidApply($('#view'), null); wireScrollers($('#sheet-body')); }, 150); }, { passive: true });
document.fonts?.ready.then(() => fluidApply($('#view'), null));
function render(enter) {
  /* while the login mascot glides into the splash, the login page stays put underneath; the render runs when it lands */
  if (SPL.hold) { SPL.dirty = true; SPL.dirtyEnter = SPL.dirtyEnter || !!enter; return; }
  /* a widget is in the air: Home is drawn again when it lands */
  if (HE && HE.busy() && S.view === 'today') { HE.late = true; return; }
  /* (another page starts at its own top: measuring the one about to go would have it worked out once more for nothing) */
  const v = $('#view'), y = enter ? 0 : scrollY, nav = $('#nav');
  let html = '', app = false, bare = false;
  S.animate = !!enter; setWeekStart(S.profile.weekStart);
  try {
    if (!sb && !OFFLINE) { html = vNoConfig(); bare = true; }
    else if (S.recover) { html = vRecover(); bare = true; }
    else if (S.syncFlow) { html = vAuth(); bare = true; }
    else if (S.view === 'public') { html = vPublic(); app = !!(S.user && S.loaded && S.profile.onboarded); }
    else if (!S.authReady || (S.user && !S.loaded && !S.loadError)) html = '<div class="boot"></div>';
    else if (!S.user) { html = vAuth(); bare = true; }
    else if (S.loadError) { html = vLoadError(); bare = true; }
    else if (!S.profile.onboarded) { html = vWizard(); bare = true; }
    else {
      app = true; compute();
      switch (S.view) {
        case 'session': html = cur() ? vSession() : vMissing('That session doesn’t exist any more.'); break;
        case 'history': html = vHistory(); break;
        case 'exercises': html = vExercises(); break;
        case 'exercise': html = exOf(S.arg) ? vExercise() : vMissing('That exercise doesn’t exist any more.'); break;
        case 'splits': html = vSplits(); break;
        case 'split': html = S.splits.has(S.arg) ? vSplit() : vMissing('That split doesn’t exist any more.'); break;
        case 'shared': html = vShared(); break;
        case 'prefs': html = vPrefs(); break;
        case 'guide': html = vGuide(); break;
        case 'coach': html = vCoach(); break;
        case 'widget': html = vWidget(); break;
        case 'logbook': html = vLogbook(); break;
        default: html = vToday();
      }
    }
  } catch (err) { console.error(err); reportError(`Render ${S.view}: ${err && err.message}`, err && err.stack); html = `<div class="empty"><b>Something went wrong drawing this view.</b>Reload the page. Your data is safe.</div>`; }
  S.animate = false;
  const keepX = enter ? null : KEEPX.map(q => $$(q, v).map(el => el.scrollLeft)), fprev = enter ? null : fluidCapture(v), was = enter ? null : flowFrom(v), lvWas = enter ? null : lvFrom(v);
  /* the page already on the screen is changed where it stands (ui/patch.js); another page is put in its place */
  const here = !enter && v._on === S.view + ':' + S.arg && v.firstChild;
  if (here) redraw(v, html); else v.innerHTML = html;
  if (enter || !here) v._in = performance.now();
  /* a widget opened full screen comes in as the Coach does: its header, options and each section rise one after
     another (playEnter staggers every .rv) */
  if (S.view === 'widget') for (const el of $$('.wfull > .wf-top, .wfull > .wf-opts, .wf-body > *', v)) el.classList.add('rv');
  /* everything that changes the page's layout is set first and only then is anything measured, so the new page is
     laid out once: a measurement after a change makes the browser lay the whole page out again, there and then */
  v.classList.toggle('linking', !!S.link);
  nav.hidden = !app;
  const bc = document.body.classList, home = !!$('#dash', v);
  bc.toggle('no-nav', !app); bc.toggle('bare', bare);
  bc.toggle('in-session', app && S.view === 'session');
  bc.toggle('on-prefs', app && (S.view === 'prefs' || S.view === 'guide'));
  bc.toggle('in-full', app && (S.view === 'widget' || S.view === 'coach'));
  document.documentElement.classList.toggle('home', home); v.classList.toggle('home', home);
  viewFlags(v); if (HE) HE.drawn();
  /* still coming in: it goes on doing so */
  if (!enter && performance.now() - v._in > 2400) v.classList.remove('enter');
  const play = enter && !S.lbSwap && !SPL.el && (!OP.el || OP.left); if (play) { asOne(v); v.classList.add('enter'); }
  fluidApply(v, fprev);
  if (keepX) KEEPX.forEach((q, i) => $$(q, v).forEach((el, j) => { if (keepX[i][j] && el.scrollLeft !== keepX[i][j]) el.scrollLeft = keepX[i][j]; }));
  if (!enter && scrollY !== y) scrollTo(0, y);
  if (S.toTop) { S.toTop = false; scrollTo(0, 0); }
  if (!enter) lvSee();
  v._on = S.view + ':' + S.arg;
  relink();
  if (enter) {
    const hr = S.view === 'today' && S.homeRestore;
    if (hr) { scrollTo(0, hr.y); S.homeRestore = null; } else scrollTo(0, 0);
    if (S.lbSwap) { S.lbSwap = false; v.classList.remove('enter'); lbGlide(v); }
    else if (play) playEnter(v, true);
    if (S.view === 'session') { if (S.lv) S.lv.see = true; lvSee(); lvNudge(); }
  }
  if (app) renderNav();
  syncUI(); tick();
  wake(app && S.view === 'session' && cur() && !cur().endedAt);
  if (S.view === 'widget') tierLive(enter);
  flowed = was; afterRender(enter); lvTo(v, lvWas);
  const ready = !((sb || OFFLINE) && (!S.authReady || (S.user && !S.loaded && !S.loadError)));
  if (SPL.el && ready) splashOut();
  if (OP.el && ready) openOut();
}
/* a page drawn again in place: what's still there glides from where it was to where it is now, what's new rises in, and a
   day that becomes the next one turns black: its old look is laid over the new one and fades. Read before the drawing (flowFrom) and after (flowTo),
   nothing in between, and only what's on the screen or near it. What each page keeps track of, and by what name: */
const idIn = e => e.dataset.id || e.querySelector('[data-id]')?.dataset.id || '';
const FLOW = {
  splits: [['.sn,.split-card', e => 's' + idIn(e)], ['.tpc', e => 't' + idIn(e)], ['.gh', e => 'h' + e.querySelector('h2')?.textContent]],
  session: [['.ex[data-item],.lv-i[data-item]', e => 'x' + e.dataset.item], ['.lv-meta,.lv-add', e => e.classList[0]]],
  exercises: [['#exlist .exrow', e => 'x' + idIn(e)], ['#exlist .gh', e => 'h' + e.querySelector('h2')?.textContent]]
};
const nearScreen = r => r.bottom > -80 && r.top < innerHeight + 80 && r.width > 0, nxKey = e => { const b = e.querySelector('[data-day]'); return b ? b.dataset.sp + b.dataset.day : ''; };
function flowFrom(v) {
  const f = FLOW[S.view]; if (!f || calm() || !liquid() || v._on !== S.view + ':' + S.arg) return null;
  const at = new Map(), nx = new Map();
  for (const [q, key] of f) for (const el of $$(q, v)) { const r = el.getBoundingClientRect(); at.set(key(el), { x: r.left, y: r.top, on: nearScreen(r), c: el.classList[0] }); }
  if (S.view === 'splits') for (const el of $$('.sw-d:not(.sw-was)', v)) nx.set(nxKey(el), el);
  return at.size ? { at, nx, solo: !!S.toTop } : null;
}
function flowTo(v, was) {
  if (!was || !FLOW[S.view]) return; const go = [];
  /* where each one comes to rest, not where its last glide had got to */
  for (const [q] of FLOW[S.view]) for (const el of $$(q, v)) if (el._gl) { el._gl.cancel(); el._gl = null; }
  for (const [q, key] of FLOW[S.view]) for (const el of $$(q, v)) {
    const r = el.getBoundingClientRect(), p = was.at.get(key(el)), on = nearScreen(r);
    if (!p) { if (on && !el.matches('.inv,.ex,.lv-i')) go.push([el, 0, 14, 0]); continue; }
    const dx = p.x - r.left, dy = p.y - r.top; if (Math.abs(dx) + Math.abs(dy) < 2 || !(on || p.on)) continue;
    /* what became something else (a split now yours, out of its card) comes all the way, over the rest; anything else that
       has far to go, or would cross it, rises into place where it is */
    if (p.c !== el.classList[0] && el.matches('.sn')) go.push([el, dx, dy, .2]);
    else if (was.solo || Math.abs(dy) > 180 || Math.abs(dx) > innerWidth) { if (on) go.push([el, 0, 14, .15]); } else go.push([el, dx, dy, 1]);
  }
  let late = 0; for (const [el, dx, dy, o] of go) el._gl = glide(el, dx, dy, { o, delay: Math.abs(dy) === 14 ? Math.min(late++ * 12, 90) : 0 });
  for (const el of $$('.sw-d', v)) { const a = was.nx.get(nxKey(el)), b = el.classList.contains('nx'); if (!a || a.classList.contains('nx') === b) continue;
    $$('.sw-was', a).forEach(e => e.remove()); husk(a); a.classList.add('sw-was'); a.setAttribute('aria-hidden', 'true'); a.inert = true; el.append(a);
    const end = () => a.remove(); a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.4,1)', fill: 'forwards' }).finished.then(end, end);
    if (b) el.querySelector('mark')?.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); }
}
/* part of a page drawn again by itself */
const flowIn = (v, fn) => { const was = flowFrom(v); fn(); flowTo(v, was); };
const riseIn = (els, at = 0, dy = 10, o = 0) => { if (!calm()) els.slice(0, 8).forEach((el, i) => glide(el, 0, dy, { o, delay: at + i * 14 })); };
let rvObs = null;
/* a page change brings the whole page in as one already: its parts are then simply there (style.css: #view.pg-one), so two
   fades don't stack and empty the screen between pages */
const asOne = v => v.classList.toggle('pg-one', v.classList.contains('pg-in') || document.documentElement.classList.contains('vt'));
function playEnter(v, fresh = false) {
  if (rvObs) { rvObs.disconnect(); rvObs = null; }
  /* --ri is a part's place in the order, for itself alone (style.css); only Home's charts, which draw themselves in, need
     to know the place of the card they're in (--i): handed down, it has everything in the page styled a second time */
  const vh = innerHeight, late = [], io = 'IntersectionObserver' in window && !reduced, cards = S.view === 'today' && !v.classList.contains('pg-one');
  /* every position is read before anything is changed: reading after a change makes the browser lay the page out
     again, once per element, which on a long list took most of a second */
  const rvs = $$('.rv', v), rows = io ? $$('.list > .row, .exrow', v) : [];
  const top = el => el.getBoundingClientRect().top, rvTop = io ? rvs.map(top) : [], rowTop = rows.map(top);
  let i = 0;
  rvs.forEach((el, k) => { if (io && rvTop[k] > vh * .9) { el.classList.add('rv-wait'); late.push(el); } else { const n = Math.min(i++, LITE ? 5 : 10); el.style.setProperty('--ri', n); if (cards) el.style.setProperty('--i', n); } });
  /* (a list's next screenful waits to rise in; further down it is simply there, so a flick never runs into blank rows) */
  rows.forEach((el, k) => { if (rowTop[k] > vh && rowTop[k] < vh * 2 && !el.closest('.rv-wait')) { el.classList.add('rv-wait'); late.push(el); } });
  /* a page just drawn starts its animations as it is first styled (render); one already on screen needs them restarted */
  if (!fresh) { v.classList.remove('enter'); asOne(v); void v.offsetWidth; v.classList.add('enter'); }
  countUp(v);
  if (!late.length) return;
  rvObs = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.replace('rv-wait', 'rv-in'); rvObs.unobserve(e.target); } }, { rootMargin: '0px 0px -6% 0px' });
  late.forEach(el => rvObs.observe(el));
}

const PHONE_MQ = matchMedia('(max-width:47.99rem)'), onPhone = () => PHONE_MQ.matches;
/* small moments, kept slight (0.2–0.5 s) and skipped with Reduce motion or on a slow device: what appears after a
   change rises in (only what is new, so typing never makes the page move), a ticked set's check pops, the session
   bar nudges when its count changes, the session's intensity rolls to its new value, and what is removed folds away */
const calm = () => reduced || LITE;
const APPEAR = [['.lv-i[data-item]', e => 'x' + e.dataset.item], ['.lv-s[data-set]', e => 'w' + e.dataset.set], ['.ex[data-item]', e => 'x' + e.dataset.item], ['.set', e => 's' + (e.querySelector('[data-set]')?.dataset.set || '')], ['.split-card.inv', e => 'i' + (e.querySelector('[data-id]')?.dataset.id || '')],
  ['.set-sus', e => 'u' + (e.closest('.set')?.querySelector('[data-set]')?.dataset.set || '')], ['.rir-tip', e => 't' + (e.closest('.set')?.querySelector('[data-set]')?.dataset.set || '')], ['.wk-g', e => 'g' + e.textContent]];
let seenKeys = null, seenOn = '';
function markNew(entered) {
  const on = S.view + ':' + S.arg, keys = new Set(), fresh = [];
  for (const [sel, key] of APPEAR) for (const el of $$('#view ' + sel)) { const k = key(el); keys.add(k); if (seenKeys && seenOn === on && !seenKeys.has(k)) fresh.push(el); }
  if (!entered && !calm()) for (const el of fresh) el.classList.add('a-in');
  seenKeys = keys; seenOn = on;
}
const rolled = new Map();
function rollTo(el, to, key) {
  const from = rolled.get(key); rolled.set(key, to);
  if (from == null || from === to || calm() || !el) return;
  const t0 = performance.now(), dur = 420, end = el._run = String(to), step = t => { if (el._run !== end) return; const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - (1 - k) ** 3; if (el.isConnected) el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); else el._run = null; };
  el.textContent = from; requestAnimationFrame(step);
}
function foldOut(el, then) {
  if (!el || calm() || !el.animate) return then();
  const h = el.offsetHeight; el.style.overflow = 'hidden'; el.style.pointerEvents = 'none';
  el.animate([{ opacity: 1, height: h + 'px' }, { opacity: 0, height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 200, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(then, then);
}
/* the end of a range: what was pressed nudges that way and back */
function nudgeX(sel, dir) {
  let el = null; try { el = document.querySelector(sel); } catch { /* an older browser without :has */ }
  if (!el || calm() || !el.animate) return;
  el.animate([{ transform: 'none' }, { transform: `translateX(${dir > 0 ? 4 : -4}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
}
/* the session's own looks: locked once finished, editing, and the finish summary's preview */
function viewFlags(v) {
  const sv = S.view === 'session' ? cur() : null; v.dataset.page = S.view; v.classList.toggle('s-locked', locked(sv)); v.classList.toggle('s-editing', editing(sv));
  const lv = liveOn(sv) && !!$('.lv-pan', v), h = document.documentElement; v.classList.toggle('lv', lv); h.classList.toggle('lv-on', lv); h.classList.toggle('lv-low', lv && !!S.lv?.low); if (lv) LG?.hold($('.lv-list', v));
  v.classList.toggle('fin-pre', !!sv && S.fin === sv.id && locked(sv) && !$('#sheet').hidden);
}
let flowed = null;
function afterRender(entered) {
  glassWatch(); glassLook(S.view + ':' + S.arg);
  if (S.loaded && S.user && S.profile.onboarded) goPending();
  markNew(entered);
  /* a ticked set's check pops; it began in the frame before this drawing (tickNow), so it carries on from there */
  if (S.justDone) {
    const c = $(`#view .chk[data-set="${S.justDone}"]`), t = S.popAt ? performance.now() - S.popAt : 0; S.justDone = null;
    if (c && !calm() && t < 480 && !c.classList.contains('a-pop')) { if (t > 0) c.style.setProperty('--at', `-${Math.round(t)}ms`); c.classList.add('a-pop'); }
  }
  { const n = S.view === 'session' && $('#sint .n'); if (n) { if (Number.isFinite(+n.textContent)) rollTo(n, +(n._run ?? n.textContent), 'sint:' + S.arg); else rolled.set('sint:' + S.arg, 0); } }
  if (S.view === 'today' && S.loaded && S.profile.onboarded) tierCheck();
  if (S.view === 'logbook') wireLogbook();
  if (S.view === 'split' && S.spAt && S.spAt.i) spGo(S.spAt.i, false);
  if (S.view === 'splits') swShow();
  flowTo($('#view'), flowed); flowed = null;
  if (S.view === 'today' && S.loaded && !S.hinted && coarse.matches && !reduced) {
    S.hinted = true;
    let n = 0; try { n = +localStorage.getItem('sg-fab-hint') || 0; localStorage.setItem('sg-fab-hint', n + 1); } catch {}
    if (n < 3)
    setTimeout(() => { document.body.classList.add('fab-hint'); setTimeout(() => document.body.classList.remove('fab-hint'), 2400); }, SPL.el ? 2300 : 800);
  }
  if (S.view === 'history') wireHMore(); else { if (hObs) { hObs.disconnect(); hObs = null; } stickWatch(); }
  if (S.view === 'split' && S.splits.has(S.arg) && !S.recipients.has(S.arg)) loadRecipients(S.arg);
  if (S.view === 'public' && (!S.pub || S.pub.token !== S.arg)) loadPublic(S.arg);
  if (S.view === 'splits' && S.loaded && entered && Date.now() - (S.sharedAt || 0) > 3000) loadShared();
}
async function loadShared() {
  if (S.local) return;
  S.sharedAt = Date.now();
  const { data, error } = await sb.rpc('shared_with_me');
  if (error) return;
  S.shared = (data || []).map(r => ({ id: r.split_id, name: r.name, description: r.description || '', days: cleanDays(r.days), from: r.from_username, sharedAt: Date.parse(r.shared_at), status: r.status || 'pending', message: r.message || '' }));
  renderNav();
  if (S.view === 'splits' || S.view === 'shared') soft();
}
let navKey = null;
function renderNav() {
  const a = activeSession(), on = v => S.view === v || (v === 'history' && S.view === 'logbook') || (v === 'exercises' && S.view === 'exercise') || (v === 'splits' && (S.view === 'split' || S.view === 'shared')) || (v === 'prefs' && S.view === 'guide');
  const key = ['today', 'splits', 'exercises', 'history', 'coach', 'prefs'].find(on) || '', pop = key !== navKey; navKey = key;
  const it = (v, l, i, x = '') => `<button class="nav-i${x}${on(v) ? ' on' + (pop ? ' pop' : '') : ''}" data-act="nav" data-v="${v}" aria-label="${l}"${on(v) ? ' aria-current="page"' : ''}>${i}${roll(l)}</button>`;
  /* the session button is kept across renders (only its contents change), so hiding and showing it can animate */
  const nav = $('#nav'); let fab = nav.querySelector(':scope > .nav-train');
  if (!fab) {
    nav.innerHTML = ''; fab = document.createElement('button'); fab.className = 'nav-train'; nav.appendChild(fab);
  }
  /* behind the dock, a band where the page fades into its colour (style.css: .dock-veil), so the floating
     icons stand clear of it; it sits just under the dock, inside the app */
  if (!nav.previousElementSibling || !nav.previousElementSibling.classList.contains('dock-veil')) {
    const veil = document.createElement('div'); veil.className = 'dock-veil'; veil.setAttribute('aria-hidden', 'true'); nav.before(veil);
  }
  /* the dock's capsule (phone), under the tab you're on: it springs to the next one (dockdrag.js moves it while a finger slides) */
  const at = ['today', 'splits', 'exercises', 'history', 'prefs'].indexOf(key);
  if (!nav.querySelector(':scope > .dock-c')) nav.insertAdjacentHTML('afterbegin', '<i class="dock-c" aria-hidden="true"><b><s><i class="rim"></i></s></b></i>');
  drawMini(nav, a);
  nav.classList.toggle('no-on', at < 0);
  if (at >= 0 && !nav.classList.contains('drag')) { const was = capOn(nav); capAt(nav, at); if (was !== '' && !calm()) flow(nav, at - was); }
  /* the tabs are kept too, so they can glide when the dock stretches; only which one is on changes */
  const sig = coachOn() ? 'coach' : '-', tabs = [...nav.querySelectorAll(':scope > .nav-i')];
  if (nav.dataset.sig === sig && tabs.length) {
    for (const b of tabs) {
      const o = on(b.dataset.v); b.classList.toggle('on', o); b.classList.toggle('pop', o && pop);
      if (o) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  } else { buildTabs(nav, fab, it); nav.dataset.sig = sig; }
  dockLens(nav);
  /* split invitations waiting for an answer: a count on the Splits tab */
  const st = nav.querySelector(':scope > .nav-i[data-v="splits"]'), n = invites().length;
  if (st) { let b = st.querySelector('.nav-badge'); if (n && !b) { b = document.createElement('span'); b.className = 'nav-badge'; b.setAttribute('aria-hidden', 'true'); st.append(b); }
    if (b) { if (n) b.textContent = n > 9 ? '9+' : n; else b.remove(); } st.setAttribute('aria-label', n ? `Splits, ${plural(n, 'invitation')} waiting` : 'Splits'); }
  /* on a rest day it shows a moon and stars; tapping it still asks to undo the rest day before anything starts */
  const rest = !a && S.loaded && isRestToday(), mode = a ? 'live:' + a.id : rest ? 'rest' : 'idle';
  if (fab.dataset.mode !== mode) {
    fab.dataset.mode = mode; fab.classList.toggle('live', !!a); fab.classList.toggle('rest', rest);
    fab.dataset.act = a ? 'resume' : 'start-menu'; fab.dataset.id = a ? a.id : '';
    fab.setAttribute('aria-label', a ? 'Resume session' : rest ? 'Rest day: undo it to start a session' : 'Start session');
    fab.innerHTML = `<span class="ring">${a ? ICON.play : rest ? ICON.rest : ICON.plus}</span><span class="nl">${roll(a ? 'Resume session' : rest ? 'Rest day' : 'Start session')}</span>`;
  }
}
/* A live session away from its page (phone): a bar of glass over the dock with what's next and the rest left, tapped or
   swiped up to go back to it. It takes the round button's place. */
function drawMini(nav, a) {
  let m = nav.querySelector(':scope > .mini'); const on = !!a && S.view !== 'session';
  document.body.classList.toggle('has-mini', on);
  if (!on) { if (m) m.remove(); return; }
  if (!m) {
    m = document.createElement('button'); m.className = 'mini'; m.dataset.act = 'resume'; nav.prepend(m); glassWatch();
    let y0 = null;
    m.addEventListener('pointerdown', e => { y0 = e.clientY; });
    m.addEventListener('pointermove', e => { if (y0 != null && y0 - e.clientY > 26) { y0 = null; buzz(10); go('session', m.dataset.id); } });
  }
  m.dataset.id = a.id; m.setAttribute('aria-label', 'Back to your session');
  const html = `<span class="mn-i">${ICON.play}</span><span class="mn-t">${nextSet(a)}</span><span class="mn-r" id="mn-r"></span>`;
  if (m._h !== html) { m._h = html; m.innerHTML = html; }
  miniRest();
}
function miniRest() {
  const r = $('#mn-r'); if (!r) return; const left = S.rest ? S.rest.end - Date.now() : 0, t = left > 0 ? mmss(left) : '';
  if (r.textContent !== t) r.textContent = t;
}
function buildTabs(nav, fab, it) {
  for (const c of [...nav.children]) if (c !== fab && !c.matches('.dock-c,.mini')) c.remove();
  fab.insertAdjacentHTML('beforebegin', `<div class="nav-brand">${brand()}</div>${it('today', 'Home', ICON.home)}${it('splits', 'Splits', ICON.split)}`);
  fab.insertAdjacentHTML('afterend', `${it('exercises', 'Exercises', ICON.ex)}${it('history', 'Logbook', ICON.book)}${coachOn() ? it('coach', 'Coach', ICON.coach, ' nav-desk nav-coach') : ''}${it('prefs', 'Settings', ICON.prefs, ' nav-desk')}`);
}
function pageTop(title, extra = '', logo = false) {
  return `<header class="top rv"><div class="ttl${logo ? '' : ' no-logo'}" aria-label="${esc(title)}">${logo ? brand() : ''}<span class="ttl-c" aria-hidden="true">${esc(title)}</span></div>${extra ? `<div class="hx">${extra}</div>` : ''}</header>`;
}
const vMissing = msg => `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button></header><div class="empty rv"><b>${esc(msg)}</b>It may have been deleted on another device.</div>`;
const shell = inner => `<div class="ob ob-plain"><div class="ob-main"><div class="ob-top">${brand()}</div><div class="ob-in">${inner}</div></div></div>`;
const vNoConfig = () => shell(`<div class="msg err">This deployment is missing its Supabase settings. Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in Vercel, then redeploy.</div>`);
const vLoadError = () => shell(`<h1>Couldn’t load <em>your log</em>.</h1><p class="lead">${esc(S.loadError)}</p><button class="btn lg" data-act="retry-load">Try again</button>${OFFLINE ? '' : '<button class="linkbtn" data-act="signout">Sign out</button>'}`);

/* ---------- auth ---------- */
/* Synergym Offline has no Account step: its steps are counted from You */
const OB_K = OFFLINE ? 1 : 0;
function obBar(step) { return `<div class="ob-bar" style="--n:${OB_N - OB_K}" aria-label="Step ${step - OB_K} of ${OB_N - OB_K}">${OB_STEPS.slice(OB_K).map((_, j) => `<i class="${j + OB_K < step ? 'on' : ''}"></i>`).join('')}</div>`; }
function vAuth() {
  const m = S.authMode, msg = S.authMsg;
  const msgHTML = msg ? `<div class="msg${msg.err ? ' err' : ''}" role="alert">${esc(msg.text)}</div>` : '';
  let box;
  if (m === 'forgot') box = `<div><h2>Reset your password</h2><p class="muted" style="margin-top:6px">We’ll email you a link to set a new one.</p></div>
    <form id="f-forgot" novalidate><label>Email<input class="field" type="email" name="email" autocomplete="email" required></label>${msgHTML}<button class="btn lg" type="submit">Send reset link</button></form>
    <button class="linkbtn" data-act="auth-mode" data-m="signin">Back to log in</button>`;
  else if (m === 'check') box = `${obBar(1)}<div><span class="lbl">Step 1 of ${OB_N}</span><h2 style="margin-top:6px">Check your inbox</h2><p class="muted" style="margin-top:6px">We sent a confirmation link to <b style="color:var(--ink)">${esc(S.pendingEmail || 'your email')}</b>. Tap it to confirm your account, and you’ll come straight back here to finish setting up.</p></div>
    ${msgHTML}<button class="btn line lg" data-act="resend">Resend the email</button><button class="linkbtn" data-act="auth-mode" data-m="signin">I’ve confirmed, log in</button>`;
  else if (m === 'signup') box = `${S.syncFlow ? '' : obBar(1)}<div>${S.syncFlow ? '' : `<span class="lbl">Step 1 of ${OB_N} · Account</span>`}<h2 style="margin-top:6px">Create your account</h2><p class="muted" style="margin-top:6px">Free. Your log stays private to you.</p></div>
    <div class="auth-tabs"><button data-act="auth-mode" data-m="signin">Log in</button><button class="on">Register</button></div>
    <form id="f-auth" novalidate>
      <label>Email<input class="field" type="email" name="email" autocomplete="email" required></label>
      <label>Password<input class="field" type="password" name="password" data-f="pw" autocomplete="new-password" minlength="8" required></label>
      <div class="pw-meter" aria-hidden="true"><i id="pwm"></i></div><span class="muted" id="pwt" style="font-size:.78rem;margin-top:-8px">${PW_HINT}</span>
      <label>Confirm password<input class="field" type="password" name="password2" autocomplete="new-password" minlength="8" required></label>
      ${msgHTML}<button class="btn lg" type="submit">Create account</button>
    </form><p class="muted" style="font-size:.78rem">Passwords are handled by Supabase Auth and stored hashed. We never see them.</p>`;
  else box = `<div><h2>Welcome back</h2><p class="muted" style="margin-top:6px">Log in to pick up where you left off.</p></div>
    <div class="auth-tabs"><button class="on">Log in</button><button data-act="auth-mode" data-m="signup">Register</button></div>
    <form id="f-auth" novalidate>
      <label>Email<input class="field" type="email" name="email" autocomplete="email" required value="${esc(S.syncFlow ? S.authEmail || '' : '')}"></label>
      <label>Password<input class="field" type="password" name="password" autocomplete="current-password" required></label>
      ${msgHTML}<button class="btn lg" type="submit">Log in</button>
    </form><button class="linkbtn" data-act="auth-mode" data-m="forgot" style="align-self:flex-start">Forgot password?</button>`;
  const swap = S.authSwap; S.authSwap = false;
  /* going online from offline: same forms, with what will happen spelled out and a way back */
  const sync = S.syncFlow ? `<div class="sync-note"><b>Go online</b><span>${m === 'signup' ? 'Create an account' : 'Log in'} and everything on this phone is uploaded to ${m === 'signup' ? 'it' : 'that account'}. Nothing on the phone is removed until the upload finishes.</span></div>` : '';
  const back = S.syncFlow ? `<button class="linkbtn" data-act="sync-cancel" style="align-self:center">Stay offline</button>` : '';
  /* offline is for the installed app on a phone; in a phone browser, say how to get it */
  const off = S.syncFlow || m === 'forgot' || m === 'check' ? '' : canGoLocal()
    ? `<div class="auth-or"><span>or</span></div><button class="btn line lg auth-off" data-act="go-local-new">Use offline without an account</button><p class="muted auth-off-n">Everything stays on this phone. Create an account later to sync.</p>`
    : coarse.matches && !standalone() ? `<p class="muted auth-off-n">Want to use Synergym without an account? Add it to your Home Screen and open it from there.</p>` : '';
  /* not installed yet: how to put it on the Home Screen, or in its own window on a computer */
  const inst = S.syncFlow || standalone() ? '' : `<button class="auth-inst" data-act="install">${INSTALL_ICO}Install the app</button>`;
  return `<div class="auth"><main class="auth-main"><div class="auth-box${swap ? ' swap' : ''}"><div class="auth-logo">${lockup()}</div>${sync}${box}${off}${back}${inst}</div></main></div>`;
}
const INSTALL_ICO = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.5l3 3 3-3"/></svg>';
function vRecover() {
  return shell(`<h1>Set a <em>new password</em>.</h1>
  <form id="f-recover" novalidate><label>New password<input class="field" type="password" name="password" data-f="pw" autocomplete="new-password" minlength="8" required></label><div class="pw-meter" aria-hidden="true"><i id="pwm"></i></div><span class="muted" id="pwt" style="font-size:.78rem;margin-top:-8px">${PW_HINT}</span>${S.authMsg ? `<div class="msg${S.authMsg.err ? ' err' : ''}">${esc(S.authMsg.text)}</div>` : ''}<button class="btn lg wide" type="submit">Save password</button></form>`);
}
const GOALS = [['strength', 'Get stronger', 'Heavier lifts, lower reps'], ['muscle', 'Build muscle', 'More volume, moderate reps'], ['fitness', 'General fitness', 'Feel good, stay consistent'], ['fat_loss', 'Lose fat', 'Keep strength while you cut']];
const LEVELS = [['beginner', 'Beginner', 'Under a year of lifting'], ['intermediate', 'Intermediate', 'One to three years'], ['advanced', 'Advanced', 'Three years or more']];
/* onboarding: six steps. Phones get a progress bar and Back / Continue pinned to the bottom; wider screens get a
   side rail with every step named */
const OB_STEPS = ['Account', 'You', 'Body', 'Goal', 'Split', 'Look'], OB_N = OB_STEPS.length;
function obRail(step) {
  return `<aside class="ob-rail" aria-hidden="true"><div class="ob-rail-in">${lockup()}
    <ol class="ob-steps">${OB_STEPS.map((t, i) => i < OB_K ? '' : `<li class="${i + 1 < step ? 'done' : i + 1 === step ? 'now' : ''}"><span class="n">${i + 1 < step ? ICON.check : i + 1 - OB_K}</span><span class="t">${i === 0 && S.local ? 'Offline' : t}</span></li>`).join('')}</ol>
    <p class="ob-rail-f">Every answer can be changed later in Settings.</p></div></aside>`;
}
function vWizard() {
  const o = S.ob, step = Math.min(Math.max(o.step, 2), OB_N), msg = S.authMsg ? `<div class="msg${S.authMsg.err ? ' err' : ''}" role="alert">${esc(S.authMsg.text)}</div>` : '';
  const head = (t, lead) => `<div class="ob-head">${obBar(step)}<span class="lbl">Step ${step - OB_K} of ${OB_N - OB_K} · ${OB_STEPS[step - 1]}</span><h1>${t}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;
  const nav = (next, label = 'Continue') => `<div class="ob-nav">${step > 2 ? `<button class="btn line lg" data-act="ob-back">Back</button>` : '<span></span>'}<button class="btn lg" ${next}>${label}</button></div>`;
  const card = (k, v, on, t, d, extra = '') => `<button class="opt${on ? ' on' : ''}" data-act="ob-pick" data-k="${k}" data-v="${v}" aria-pressed="${on}"><span class="opt-t"><b>${t}</b>${extra}</span><span>${d}</span><i class="opt-c" aria-hidden="true">${ICON.check}</i></button>`;
  let body = '';
  if (step === 2 && OFFLINE) body = head('Pick a <em>username</em>.', 'That’s all it takes. No account and no sign-in: everything you log is saved in this app, on this phone.') + `
    <form id="f-ob2" class="ob-form" novalidate>
      <label>Username<input class="field" name="name" value="${esc(o.name)}" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="e.g. heavy_alex"><span class="hint">${UNAME_HINT}</span></label>
      ${msg}<div class="ob-nav"><span></span><button class="btn lg" type="submit">Continue</button></div></form>`;
  else if (step === 2) body = head('Who’s <em>lifting</em>?', S.local ? 'Your name is just for you. It’s used in your greeting.' : 'Your name is just for you. Your username is how other lifters share splits with you.') + `
    <form id="f-ob2" class="ob-form" novalidate>
      <label>Your name<input class="field" name="name" value="${esc(o.name)}" maxlength="40" autocomplete="given-name" placeholder="e.g. Alex"></label>
      ${S.local ? '' : `<label>Username<input class="field" name="username" value="${esc(o.username)}" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="e.g. heavy_alex"><span class="hint">Lowercase letters, numbers and underscores, 3 to 20 characters.</span></label>`}
      ${msg}<div class="ob-nav"><span></span><button class="btn lg" type="submit">Continue</button></div></form>`;
  else if (step === 3) body = head('Your body, <em>your units</em>.', 'Bodyweight counts toward pull-ups, dips and other bodyweight moves.') + `
    <div class="ob-form">
      <div class="ob-row"><span class="k">Units</span><span class="seg"><button class="${o.unit === 'kg' ? 'on' : ''}" data-act="ob-unit" data-u="kg">kg</button><button class="${o.unit === 'lb' ? 'on' : ''}" data-act="ob-unit" data-u="lb">lb</button></span></div>
      <label>Bodyweight<span class="unitin"><input class="field" data-f="obbw" inputmode="decimal" value="${o.bw ? Math.round((o.unit === 'lb' ? o.bw * KG_LB : o.bw) * 10) / 10 : ''}" placeholder="${o.unit === 'lb' ? '165' : '75'}"><span class="lbl">${o.unit}</span></span></label>
      <div><span class="lbl">Experience</span><div class="choice">${LEVELS.map(([k, t, d]) => card('exp', k, o.exp === k, t, d)).join('')}</div></div>
    </div>${msg}${nav('data-act="ob-next"')}`;
  else if (step === 4) body = head('What are you <em>training for</em>?', 'This shapes the split we suggest next. You can change everything later.') + `
    <div class="ob-form">
      <div class="choice two">${GOALS.map(([k, t, d]) => card('goal', k, o.goal === k, t, d)).join('')}</div>
      <div><span class="lbl">Days a week you can train</span><div class="daysel">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="${o.days === n ? 'on' : ''}" data-act="ob-pick" data-k="days" data-v="${n}" aria-label="${n} days" aria-pressed="${o.days === n}">${n}</button>`).join('')}</div>
      <p class="hint">This becomes your weekly target for the consistency score.</p></div>
    </div>${msg}${nav('data-act="ob-next"')}`;
  else if (step === 5) {
    const rec = recommendTemplate(o.days, o.exp), list = [rec, ...TEMPLATES.filter(t => t.id !== rec.id)];
    const days = t => `<span class="tpl-days">${t.plan.map(d => (d[1] ? `<i>${esc(d[0].replace(/^Full body /, 'FB '))}</i>` : '<i class="r" title="Rest"></i>')).join('')}</span>`;
    body = head('Pick a <em>starting split</em>.', `Based on ${o.days} day${o.days === 1 ? '' : 's'} a week. It’s yours to edit in the Splits tab.`) + `
    <div class="choice">${list.map(t => card('tpl', t.id, o.tpl === t.id, esc(t.name), esc(t.desc) + days(t), t.id === rec.id ? '<span class="badge acc">Recommended</span>' : '')).join('')}
    ${card('tpl', 'none', o.tpl === 'none', 'I’ll build my own', 'Start with an empty Splits tab')}</div>
    ${msg}${nav('data-act="ob-next"' + (o.tpl ? '' : ' disabled'))}`;
  } else body = head('Make it <em>yours</em>.', 'Pick a look. It changes right away, and you can switch any time in Settings.') + `
    <div class="ob-themes">${themePicker('ob-theme')}</div>
    ${msg}${nav('data-act="ob-finish"', 'Finish setup')}`;
  const exit = OFFLINE ? '' : S.local ? `<button class="linkbtn" data-act="leave-local">Use an account instead</button>` : `<button class="linkbtn" data-act="signout">Sign out</button>`;
  return `<div class="ob ob-step-${step}">${obRail(step)}<div class="ob-main"><div class="ob-top">${brand()}${exit}</div><div class="ob-in">${body}</div></div></div>`;
}

function splitFromTemplate(t) {
  const days = t.plan.map(([type, exs]) => ({ id: sid(), type, rest: !exs, exercises: (exs || []).map(([name, sets, reps]) => {
    const lib = S.library.find(e => e.name.toLowerCase() === name.toLowerCase());
    const e = ensureExercise({ exId: lib?.id, name, muscle: lib?.muscle || 'Full body', kind: lib?.kind || 'w' });
    if (e.archived) { e.archived = false; queue('x:' + e.id, 0); }
    return { id: sid(), exId: e.id, name: e.name, muscle: e.muscle, kind: e.kind, sets, reps };
  }) }));
  const sp = { id: uuid(), name: t.name, description: t.desc, days, shareToken: null, copiedFrom: null, updatedAt: Date.now() };
  S.splits.set(sp.id, sp); queue('sp:' + sp.id, 0); return sp;
}
/* the same rule the auth server enforces: 8+ characters with a lowercase letter, a capital and a number */
const PW_HINT = 'At least 8 characters, with a capital letter and a number.';
const pwIssue = v => v.length < 8 ? 'Use at least 8 characters for your password.' : !/[a-z]/.test(v) || !/[A-Z]/.test(v) ? 'Add both a capital and a lowercase letter to your password.' : !/\d/.test(v) ? 'Add a number to your password.' : null;
const authErr = e => {
  const m = (e && e.message) || 'Something went wrong. Try again.';
  if ((e && e.code === 'weak_password') || /password should/i.test(m)) return PW_HINT;
  if (/failed to fetch|networkerror|load failed/i.test(m)) return navigator.onLine ? 'Couldn’t reach the server. Try again in a moment.' : 'You’re offline. Connect and try again.';
  if ((e && e.code === 'user_already_exists') || /already registered/i.test(m)) return 'There’s already an account with that email. Log in instead.';
  if (/invalid login/i.test(m)) return 'That email and password don’t match.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first. Check your inbox for the link.';
  /* the project-wide cap on outgoing auth emails, not this person's attempts */
  if ((e && e.code === 'over_email_send_rate_limit') || /email rate limit/i.test(m)) return 'We can’t send emails right now because too many went out recently. Try again in an hour.';
  if (/rate limit|too many/i.test(m)) return 'Too many attempts. Wait a minute and try again.';
  return m;
};
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.id || !f.id.startsWith('f-')) return; e.preventDefault();
  const fd = new FormData(f), btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.style.opacity = .5;
  const done = (text, err) => { S.authMsg = text ? { text, err } : null; render(false); };
  try {
    if (f.id === 'f-auth') {
      const email = String(fd.get('email') || '').trim(), password = String(fd.get('password') || '');
      if (!/^\S+@\S+\.\S+$/.test(email)) return done('Enter a valid email address.', true);
      if (S.authMode === 'signup') {
        const bad = pwIssue(password); if (bad) return done(bad, true);
        if (password !== String(fd.get('password2') || '')) return done('The two passwords don’t match.', true);
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: site() } });
        if (error) return done(authErr(error), true);
        if (!data.session) { S.pendingEmail = email; S.authMode = 'check'; return done(null); }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return done(authErr(error), true);
      }
      S.authMsg = null;
    } else if (f.id === 'f-bw') {
      const v = parseFloat(String(fd.get('bw') || '').replace(',', '.')), kg = fromU(v);
      if (!(kg >= 30 && kg <= 300)) return toast(`Enter a weight between ${fmtW(30)} and ${fmtW(300)} ${unit()}`);
      S.profile.bw = kg; S.profile.bwLog = logBw(S.profile.bwLog, kg); queue('p', 0); buzz(); render(false); toast('Weight logged');
    } else if (f.id === 'f-forgot') {
      const email = String(fd.get('email') || '').trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return done('Enter a valid email address.', true);
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: site() + '/settings' });
      if (error) return done(authErr(error), true);
      done('If that email has an account, a reset link is on its way.', false);
    } else if (f.id === 'f-recover') {
      const password = String(fd.get('password') || '');
      const bad = pwIssue(password); if (bad) return done(bad, true);
      const { error } = await sb.auth.updateUser({ password });
      if (error) return done(authErr(error), true);
      S.recover = false; S.authMsg = null; claimDevice(); toast('Password updated'); go('today', null, { replace: true });
    } else if (f.id === 'f-ob2') {
      const name = String(fd.get('name') || '').trim().slice(0, 40);
      S.ob.name = name; S.ob.username = String(fd.get('username') || '');
      if (OFFLINE) { const bad = unameIssue(name); if (bad) return done(bad, true); S.profile.username = name; }
      if (!name) return done('Tell us what to call you.', true);
      if (!S.local && !(await setUsername(S.ob.username))) return;
      S.profile.name = name;
      const { error } = S.local ? (queue('p', 0), { error: null }) : await sb.from('profiles').update({ display_name: name }).eq('id', S.user.id);
      if (error) return done('Couldn’t save your name. Try again.', true);
      S.authMsg = null; S.ob.step = 3; render(true);
    }
  } catch (err) {
    /* the request itself failed (offline, or the connection dropped): say so rather than nothing */
    console.error(err); done(navigator.onLine ? 'Couldn’t reach the server. Try again in a moment.' : 'You’re offline. Connect and try again.', true);
  } finally { btn.disabled = false; btn.style.opacity = ''; }
});
async function setUsername(raw) {
  const u = raw.trim().toLowerCase().replace(/^@/, '');
  const bad = t => { S.authMsg = { text: t, err: true }; render(false); toast(t); return false; };
  if (!/^[a-z0-9_]{3,20}$/.test(u)) return bad('Use 3–20 lowercase letters, numbers or underscores.');
  const { error } = await sb.from('profiles').update({ username: u }).eq('id', S.user.id);
  if (error) return bad(error.code === '23505' ? `@${u} is taken. Try another.` : 'Couldn’t save that username. Try again.');
  S.profile.username = u; return true;
}
const pendingPublic = () => { try { const t = localStorage.getItem('sg-open-split'); localStorage.removeItem('sg-open-split'); return t; } catch { return null; } };

/* the greeting varies per visit, but stays put while you use the app */
const SEED = Math.random();
const pick = (arr, salt = 0) => arr[Math.floor(((SEED * 9301 + salt * 49297) % 1) * arr.length)];
/* 60 × 9, or 12 reps for a bodyweight lift with no load */
const shortTarget = t => t.e.kind === 'bw' && !t.g.next.w ? `${t.g.next.r} reps` : `${fmtW(t.g.next.w)} × ${t.g.next.r}`;
/* rest days are chosen by hand from Home */
const isRestToday = () => (S.profile.restDays || []).includes(dayKey(Date.now()));
function setRestToday(on) {
  const k = dayKey(Date.now()), cur = (S.profile.restDays || []).filter(d => d !== k);
  S.profile.restDays = on ? [...cur, k].slice(-400) : cur; queue('p', 200); buzz(); render(false);
  toast(on ? 'Rest day logged. Recover well.' : 'Rest day removed');
}
/* ---------- catch-up: the days you didn't log ----------
   Opened after a day with nothing logged, Home asks about it. Any of the six days before today with no session and no
   rest day counts (never today, never before your first session), so every one is in the strip. The greeting names it, and the Up next place shows the last
   seven days as the Logbook's calendar draws them, the open ones outlined, with Rest day and Log under them. Rest days
   are stored as they always are; Log is the Logbook's own Log a session. ✕ puts it away until tomorrow, and Settings ›
   Training can turn it off, on this device. */
const GAP_X = 'sg-gap-x', GAP_ASK = 'sg-gap-ask';
const gapAsk = () => { try { return localStorage.getItem(GAP_ASK) !== '0'; } catch { return true; } };
function gapDays() {
  /* only while today is open: once you've trained or rested today, Home leads with today */
  if (!gapAsk() || activeSession() || isRestToday() || doneToday().length) return [];
  try { if (localStorage.getItem(GAP_X) === dayKey(Date.now())) return []; } catch { /* storage off: ask */ }
  const all = sorted(); if (!all.length) return [];
  const first = dayStart(dayKey(all[all.length - 1].startedAt)), rd = new Set(S.profile.restDays || []), seen = new Set(all.map(x => dayKey(x.startedAt)));
  const out = [], noon = new Date(); noon.setHours(12, 0, 0, 0);
  for (let i = 6; i >= 1; i--) {
    const d = new Date(noon); d.setDate(noon.getDate() - i); const k = dayKey(d);
    if (dayStart(k) >= first && !seen.has(k) && !rd.has(k)) out.push(k);
  }
  return out;
}
const gapLine = open => open.length > 1 ? `${open.length} days blank.` : `${dayName(dayStart(open[0]))}’s blank.`;
function gapHTML(open) {
  const sel = open.includes(S.gapSel) ? S.gapSel : open[0], set = new Set(open), n = open.length;
  const di = dayIntensity(), rd = new Set(S.profile.restDays || []), tk = dayKey(Date.now()), noon = new Date(); noon.setHours(12, 0, 0, 0);
  let heads = '', cells = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(noon); d.setDate(noon.getDate() - i); const k = dayKey(d), on = k === sel;
    heads += `<span class="lbl">${DAYS[d.getDay()][0]}</span>`;
    if (set.has(k)) { cells += `<button class="lb-d open${on ? ' sel' : ''}" data-act="gap-pick" data-k="${k}" aria-pressed="${on}" aria-label="${dayName(d.getTime())} ${d.getDate()} ${MONTHS[d.getMonth()]}, not logged"><span>${d.getDate()}</span></button>`; continue; }
    const v = di.get(k), c = v != null ? (v >= 85 ? 'l4' : v >= 72 ? 'l3' : v >= 55 ? 'l2' : 'l1') : sessOn(k).length ? 'l1' : rd.has(k) ? 'rd' : '';
    cells += `<span class="lb-d ${c}${k === tk ? ' today' : ''}" aria-hidden="true"><span>${d.getDate()}</span></span>`;
  }
  const t = dayStart(sel), nm = dayName(t);
  return `<div class="gap" id="gap" role="group" aria-labelledby="gap-h">
    <div class="gap-h"><span class="lbl" id="gap-h">Last 7 days · ${n} not logged</span><span class="gap-acts">${n > 1 ? `<button class="gap-all" data-act="gap-all">${ICON.moon}All rest</button>` : ''}${xBtn('gap-x', 'Not now')}</span></div>
    <div class="gap-days"><div class="lb-wk" aria-hidden="true">${heads}</div><div class="lb-grid">${cells}</div></div>
    <p class="gap-q">${nm} ${fmtDate(t)}: nothing logged.${n > 1 ? ' Tap a day to pick it.' : ''}</p>
    <div class="gap-row"><button class="btn line sm" data-act="gap-rest" data-k="${sel}">${ICON.moon}Rest day</button><button class="btn line sm" data-act="gap-log" data-k="${sel}">${ICON.plus}Log ${nm}</button></div></div>`;
}
function gapRest(keys) {
  const ks = new Set(keys);
  S.profile.restDays = [...(S.profile.restDays || []).filter(k => !ks.has(k)), ...keys].slice(-400); queue('p', 200); buzz(); render(false);
  toast(keys.length > 1 ? `${plural(keys.length, 'day')} marked as rest` : `${dayName(dayStart(keys[0]))} is a rest day`,
    { label: 'Undo', fn: () => { S.profile.restDays = (S.profile.restDays || []).filter(k => !ks.has(k)); queue('p', 200); render(false); } });
}
function greet(hi) {
  const h = new Date().getHours(), tod = h < 5 || h >= 22 ? 'Up late' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  return hi ? pick([`Hi ${hi}.`, `${tod}, ${hi}.`, `Hey ${hi}.`], 1) : pick(['Hi there.', `${tod}.`], 1);
}
/* the greeting's second line: one plain sentence, smaller and quieter */
const say = t => `<em>${t}</em>`;

/* once you've trained, the greeting names the best true thing about today: a record, the week's target reached,
   a round streak, or else what's next in the split. Built from today's sessions, with suspected typos left out
   (they never make a record), so it can't cheer a mistake. */
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
function doneLines(done, nx, hi) {
  const good = hi ? pick([`Nice work, ${hi}.`, `Well done, ${hi}.`], 9) : 'Nice work.';
  const prs = [...new Set(done.flatMap(x => S.A.sess.get(x.id)?.prs || []))].filter(id => exOf(id));
  if (prs.length === 1) return [good, say(`New PR on ${esc(exName(prs[0]))}.`)];
  if (prs.length > 1) { const n = NUMW[prs.length] || String(prs.length); return [good, say(`${n[0].toUpperCase()}${n.slice(1)} new PRs today.`)]; }
  const tgt = S.profile.target || 3, wk = weekCount();
  if (wk >= tgt && wk - done.length < tgt) {
    const st = consistency().streak;
    if (st >= 4 && st % 4 === 0) return [good, say(`${st} weeks in a row.`)];
    return [good, say(`Week done: ${tgt} of ${tgt}.`)];
  }
  if (nx && !nx.second) return [`${esc(sessName(done[0]))} is done.`, say(`${esc(nx.sp.days[nx.i].type || 'Training')} is next.`)];
  return [good, say(esc(cheer('done')))];
}
/* the greeting's second line made for you (src/lib/greeting.js): this gathers what it works from. The line changes
   each time Home opens (HOME_N) and holds while Home is redrawn; never the same one twice running */
const GL = { n: -1, line: '', prev: '' };
function cheer(state, o = {}) {
  const p = S.profile, last = sorted().find(x => x.items.length);
  const pool = linePool({ state, goal: p.goal, exp: p.exp, week: { done: weekCount(), target: p.target || 3 }, streak: consistency().streak, tier: tierNow(),
    gapDays: last ? Math.floor((Date.now() - last.startedAt) / 864e5) : null, ...o });
  if (GL.n === HOME_N && pool.includes(GL.line)) return GL.line;
  if (GL.n !== HOME_N) GL.prev = GL.line;
  GL.n = HOME_N; GL.line = pickLine(pool, HOME_N, SEED, GL.prev);
  return GL.line;
}
/* today's first lift and its best set last time, for "Beat 80×8." */
function liftToBeat(d) {
  for (const x of d.exercises) {
    const ex = exOf(x.exId); if (!ex || (ex.kind !== 'w' && ex.kind !== 'bw')) continue;
    const sets = lastSetsFor(x.exId); if (!sets || !sets.length) return null;
    const top = sets.reduce((b, st) => (+st.w || 0) > (+b.w || 0) || ((+st.w || 0) === (+b.w || 0) && +st.r > +b.r) ? st : b);
    return { name: ex.name, w: +top.w > 0 ? fmtW(+top.w) : '', r: +top.r };
  }
  return null;
}

/* the session's intensity meter: a row of segments rising left to right, lit up to the score. The lit part goes from
   ink to green the closer the score is to 100 (nothing at 40 or under, full green at 100); the number stays ink.
   Opening a session sweeps the segments on one by one after the page slides in (style.css: .imeter) */
const METER_N = 24;
const heatOf = v => Math.min(1, Math.max(0, ((+v || 0) - 40) / 60)) ** 1.1;
function meterBars(v) {
  return Array.from({ length: METER_N }, (_, k) => {
    const at = (k + .5) / METER_N * 100, on = at <= v;
    return `<i${on ? ' class="on"' : ''} style="--h:${(34 + 66 * k / (METER_N - 1)).toFixed(1)}%;--d:${on ? Math.round(260 + 900 * (at / v) ** 1.15) : 0}ms"></i>`;
  }).join('');
}
const meterHTML = v => `<div class="imeter" id="smeter" aria-hidden="true" style="--c:${Math.round(heatOf(v) * 100)}%"><div class="im-bars">${meterBars(v)}</div>
  <div class="im-scale"><span>Easy</span><b style="left:60%"></b><b style="left:75%"></b><b style="left:88%"></b><span>Max</span></div></div>`;
/* a logged set moves the score: the segments light or go out in place and the colour follows, so the change fades */
function setMeter(v) {
  const m = $('#smeter'); if (!m) return;
  m.style.setProperty('--c', Math.round(heatOf(v) * 100) + '%');
  [...m.querySelector('.im-bars').children].forEach((el, k) => el.classList.toggle('on', (k + .5) / METER_N * 100 <= v));
}

/* ---------- Home ---------- */
/* Home's name, one span per letter so the opening animations can move each one; screen readers read the hidden copy.
   data-t is the whole name, for the animations that draw it as one piece */
const nameHTML = (raw, fx) => { const cs = [...raw];
  return `<span class="g-name${cs.length > 12 ? ' long' : ''}" data-fx="${fx}" data-t="${esc(raw)}"><span class="sr">${esc(raw)}</span><span aria-hidden="true">${cs.map((c, i) => `<span class="gc" style="--i:${i}">${esc(c)}</span>`).join('')}</span></span>`; };
/* which animation brings the name in: the next of a shuffled deck (src/lib/titlefx.js) each time Home opens, kept on
   this device; a refresh of Home keeps the one it has */
const FX_KEY = 'sg-title-fx';
let TFX = null, HOME_N = 0;
function titleFx(advance) {
  if (TFX && !advance) return TFX;
  HOME_N++;
  let st = null; try { st = JSON.parse(localStorage.getItem(FX_KEY) || 'null'); } catch {}
  const r = nextFx(st); TFX = r.fx;
  try { localStorage.setItem(FX_KEY, JSON.stringify(r.state)); } catch {}
  return TFX;
}
/* Home: the greeting, your badge and your widgets (WIDGETS, below); the dock's + starts a workout. When a day went by
   with nothing logged, it asks about that first */
function vToday() {
  const now = new Date(), a = activeSession(), nx = !a && nextSplitDay(), done = a ? [] : doneToday(), raw = ((S.profile.name || '').trim().split(/\s+/)[0] || S.profile.username || '').slice(0, 24);
  /* the name is set apart in the greeting: in the titles' face and the accent colour, and it comes in a different way
     each time Home opens */
  const nm = raw && nameHTML(raw, titleFx(S.animate)), gaps = gapDays();
  let lines;
  if (gaps.length) lines = [greet(nm), say(esc(gapLine(gaps)))];
  else if (a) lines = [greet(nm), say(esc(cheer('session', { setsLeft: a.items.reduce((t, it) => t + it.sets.filter(st => !setLogged(st)).length, 0) })))];
  else if (nx && nx.second) lines = [greet(nm), say(esc(cheer('second')))];
  /* trained today: show it as done; the split's next day waits for the next visit */
  else if (done.length) lines = doneLines(done, nx, nm);
  else if (isRestToday()) lines = [nm ? `Rest day, ${nm}.` : 'Rest day.', say(esc(cheer('rest')))];
  else if (nx) {
    /* the greeting agrees with the coach: no push to train when a week off or a rest day is the call */
    const d = nx.sp.days[nx.i], co = coachOn() && coach().next, cc = co && co.when === 'today' && callOf(co);
    lines = [greet(nm), say(cc === 'rest' ? co.brk === 'off' ? 'Time for a week off.' : 'Rest is the call today.'
      : esc(cc === 'easy' ? cheer('easy', { day: d.type || 'Training' }) : coachOn() && coach().deload.status === 'now' ? cheer('deload') : cheer('train', { lift: liftToBeat(d) })))];
  } else lines = [greet(nm), say(esc(cheer(S.sessions.size ? 'free' : 'first')))];
  const T = tierNow();
  return pageTop('Home', '', false) + `
  <section class="hero rv">
    <div class="hero-top"><div><span class="lbl eyebrow">${DAYS[now.getDay()]} · ${fmtDate(now)} · <span data-now="t">${fmtTime(now)}</span></span>${disp(lines)}</div>
    ${T ? `<button class="hero-tier" data-act="w-open" data-id="consistency" aria-label="Consistency badge: ${tierName(T.tier)}. Open Consistency">${badgeSVG(T.tier, { live: true })}<span aria-hidden="true">${TIERS[T.tier]}</span></button>` : ''}</div>
    ${gaps.length ? gapHTML(gaps) : ''}
  </section>
  <div class="dash" id="dash">${homeCells(homeEntries())}</div>
  <div class="home-edit rv"><button class="btn ghost sm" data-act="edit-home">${ICON.pen}${roll('Edit widgets')}</button></div>`;
}

/* the day's training is done: nothing live, and no second session still planned */
function dayDone() {
  if (activeSession()) return false;
  const n = doneToday().length, nx = nextSplitDay();
  return n >= DAY_MAX || (n > 0 && !(nx && nx.second));
}
let SW = null;

/* ---------- the Coach page: today's call, next session's targets, recovery, the split and goals ---------- */
const CALL = { train: ['Train', 'Good to go'], easy: ['Go easy', 'Train, but lighter'], rest: ['Rest day', 'Recovery is training too'] };
/* a rest day marked for today wins over anything the coach worked out */
const callOf = r => r.when === 'today' && isRestToday() && !activeSession() ? 'rest' : r.call;
/* the call's name: a due week off reads Week off, a deload's easy day reads Deload */
const callTitle = (r, c) => c === 'rest' && r.brk === 'off' ? 'Week off' : c === 'easy' && r.brk === 'deload' ? 'Deload' : CALL[c][0];
const callReason = r => r.when === 'today' && isRestToday() && !activeSession() ? 'You marked today as a rest day.' : r.reasons[0] || '';
const WHY = { load: 'Last time went well: add weight.', 'range-up': 'Every set reached the top of the range: add weight, back to the bottom.', reps: 'Same weight, one more rep.',
  repeat: 'Last time slipped: match it before moving on.', consolidate: 'Later sets fell short: own this weight first.', reset: 'Too heavy twice running: 5% lighter, build back up.',
  easy: 'Easy day: about 10% lighter, one set fewer.', deload: 'Deload: about 10% lighter, half the sets.', goal: 'This week of your goal block.' };
const WHY_SHORT = { load: 'add weight', 'range-up': 'top of the range: add weight', reps: 'one more rep', repeat: 'match last time', consolidate: 'own this weight first', reset: 'too heavy twice: 5% lighter', easy: 'easy day: lighter', deload: 'deload: lighter, fewer sets', goal: 'goal block' };
const REC = { ok: ['On track', 'good'], soon: ['Deload next week', 'warn'], now: ['Deload now', 'warn'], ask: ['Deload due', 'warn'], off: ['Take a week off', 'warn'], rested: ['Rested', 'good'] };
const recKey = d => d.status === 'now' && d.kind === 'week-off' ? 'off' : d.status;
const SPLIT_ST = { keep: ['Keep it', 'good'], consider: ['Worth a tweak', 'warn'], change: ['Time to change', 'warn'], none: ['No split', ''] };
const GOAL_ST = { ready: ['Ready to test', 'good'], 'on-track': ['On track', 'good'], behind: ['Behind the deadline', 'warn'], stalled: ['Stalled', 'warn'], long: ['Long-term', ''], 'no-data': ['No data yet', ''] };
const monthYear = t => new Date(t).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
const weeksText = w => w < 9 ? plural(w, 'week') : w < 104 ? `${Math.round(w / 4.35)} months` : `${(w / 52).toFixed(1).replace(/\.0$/, '')} years`;
const pill = ([t, c]) => `<span class="co-pill${c ? ' ' + c : ''}">${t}</span>`;
const whyList = l => l.length ? `<ul class="co-why">${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
/* a computer's width: the Coach has room for the day's targets on the page (vCoach), and is drawn again when the window
   crosses it */
const CO_WIDE = matchMedia('(min-width:60rem)');
CO_WIDE.addEventListener?.('change', () => { if (S.view === 'coach' && S.loaded) render(false); });
const HOW_DELOAD = { off: 'No lifting for 5 to 7 days. Walk, stretch and sleep. Strength holds for several weeks, so you lose nothing; tiredness clears and joints recover. Come back at about 90% for the first session.',
  deload: 'Keep the same exercises and days. Do about half your usual sets at about 90% of your usual weights, stopping 3 to 4 reps short of failure. One week, then back to normal: most people come back stronger. In a deload session the targets do this for you.' };
const tgtText = (g, bw) => bw && !g.next.w ? `${g.next.r} reps` : `${fmtW(g.next.w)} ${unit()} × ${g.next.r}`;
/* the split day's exercises with the coach's target for each */
function dayTargets(d) {
  return d.exercises.map(x => {
    const e = (x.exId && exOf(x.exId)) || S.library.find(y => y.name.toLowerCase() === String(x.name).toLowerCase());
    return { x, e, g: e ? planFor(e.id, { reps: x.reps, sets: x.sets }) : null };
  });
}
/* what's lightening today's targets, if anything: a deload week, then an easy or rest call */
function coachMood(a) {
  if (a.deload.status === 'now') return { k: 'deload', t: a.deload.kind === 'week-off' ? 'Week off due' : 'Deload week', b: 'Targets are about 10% lighter with half the sets.' };
  if (a.ready.call !== 'train') return { k: 'easy', t: a.ready.call === 'rest' ? 'Rest was the call' : 'Easy day', b: 'Targets are about 10% lighter, one set fewer.' };
  return null;
}
/* ---------- the Coach page: a sentence that says what to do, then a tile for each thing worth knowing ----------
   It fits a phone's screen. A tile opens what's behind it in a popup, where it was tapped; nothing is said twice. */
const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], inWords = n => NUMS[n] || String(n);
const capUp = s => s ? s[0].toUpperCase() + s.slice(1) : s, listOf = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
const oneLine = s => /^.+?[.!?](?= |$)/.exec(s)?.[0] || s;
/* a day as you'd say it: legs, push, upper body. A name of your own (Day A, Heavy Bench) stays as it's written */
const SAID = /^(push|pull|legs?|upper|lower|(full|upper|lower)[ -]body|chest|back|shoulders?|arms?|core|glutes|cardio)$/i;
const sayName = n => SAID.test(n) ? n.toLowerCase() : n, daySaid = (days, i) => sayName((days[i].type || '').trim()) || dayLabel(days, i);
const inDays = n => n === 1 ? 'tomorrow' : dayName(Date.now() + n * 864e5);
/* what the day's targets add up to: the one thing to go for */
function coachAim(rows) {
  const n = (...w) => rows.filter(x => x.g && w.includes(x.g.why)).length, kg = n('load', 'range-up'), rep = n('reps'), on = k => k === rows.length && k > 1 ? 'every lift' : `${inWords(k)} lift${k === 1 ? '' : 's'}`;
  return kg && rep ? `add <b>weight</b> on ${on(kg)} and <b>a rep</b> on ${inWords(rep)}` : kg ? `add <b>weight</b> on ${on(kg)}` : rep ? `go for <b>one more rep</b> on ${on(rep)}`
    : n('goal') ? 'follow your <b>goal’s plan</b>' : rows.some(x => x.g) ? 'match <b>last time</b>' : '';
}
/* the sentence. Bold is what matters: what to train, and how */
function coachSay(a, nx, act) {
  const r = a.next, c = callOf(r), why = esc(oneLine(callReason(r))), day = nx && `<b>${esc(daySaid(nx.sp.days, nx.i))}</b>`, tgt = S.profile.target || 3;
  if (act) return act.name ? `You’re training <b>${esc(sayName(act.name.trim()))}</b> right now.` : 'You have a <b>session</b> open.';
  if (!a.rest.length && ![...S.sessions.values()].some(s => s.endedAt)) return nx ? `Start with ${day}. The coach learns from <b>every session</b> you log.` : 'Log your <b>first session</b>. The coach learns from every one.';
  if (r.when === 'tomorrow') return nx && nx.second && !dayDone() ? `One more today: ${day}, your <b>second session</b>.`
    : `<b>Done</b> for today. ${c === 'rest' ? `Tomorrow, <b>rest</b>. ${why}` : `Tomorrow, ${day || 'train again'}${c === 'easy' ? `, but <b>go easy</b>. ${why}` : '.'}`}`;
  if (c === 'rest') return r.when === 'today' && isRestToday() ? `<b>Rest</b> today. You marked it yourself${day ? `, and ${day} can wait` : ''}.` : r.brk === 'off' ? 'Take a <b>week off</b>. Strength holds, and the tiredness clears.' : `<b>Rest</b> today. ${why}`;
  if (c === 'easy') return `Train ${day || ''}${day ? ' ' : ''}today, but <b>go easy</b>. ${why}`;
  if (!nx) { const l = a.rest.filter(m => m.left).map(m => m.m.toLowerCase()); return `<b>Train</b> today. ${l.length ? `Everything but your <b>${esc(listOf(l))}</b> is rested.` : 'Every muscle is <b>rested</b>.'}`; }
  if (weekCount() >= tgt) return `Train ${day} today if you like. You’ve hit your <b>${plural(tgt, 'session')}</b> this week, so it’s a bonus.`;
  const rows = dayTargets(nx.sp.days[nx.i]), aim = coachAim(rows), mus = [...new Set(rows.filter(x => x.e && !isCardio(x.e)).map(x => x.e.muscle))], tired = mus.filter(m => a.rest.some(x => x.m === m && x.left));
  if (!rows.some(x => x.g)) return `Train ${day} today. It’s a <b>first</b>, so pick weights you could lift for three more reps.`;
  return `Train ${day} today. ${!tired.length ? 'Everything in it is <b>rested</b>' : tired.length < mus.length ? 'Most of it is <b>rested</b>' : 'It’s a little <b>early</b> for it'}${aim ? `, so ${aim}` : ''}.`;
}
/* what changes from last time, beside a target */
function tgtDelta(g) {
  if (!g || !g.last) return '';
  const dw = Math.round((toU(g.next.w || 0) - toU(g.last.w || 0)) * 10) / 10, dr = g.next.r - g.last.r;
  return g.why === 'goal' ? 'for your goal' : g.why === 'deload' || g.why === 'easy' || dw < 0 ? 'lighter' : dw > 0 ? `<i>↑ ${dw} ${unit()}</i>` : dr > 0 ? `<i>↑ ${plural(dr, 'rep')}</i>` : g.why === 'reps' ? 'on every set' : 'same again';
}
/* the next day's targets: a popup on a phone, on the page on a computer */
function coachTargets(a, nx, x = '') {
  const d = nx.sp.days[nx.i], mood = coachMood(a);
  return `<div class="sh-h"><h3>${esc(d.type || dayLabel(nx.sp.days, nx.i))}</h3><button class="linkbtn co-chg" data-act="next-day">Change day</button>${x}</div>${mood ? `<p class="co-mood">${mood.b}</p>` : ''}<div class="co-rows">${dayTargets(d).map(({ x, e, g }) => `<button data-act="open-ex" data-id="${e ? e.id : ''}"${e ? '' : ' disabled'}><span><b>${esc(e ? e.name : x.name)}</b><small>${x.kind === 'c' ? 'cardio' : plural(+(g ? g.sets : x.sets) || 3, 'set')}</small></span><span><b>${g ? tgtText(g, e.kind === 'bw') : x.kind === 'c' ? planText(x) : `${esc(x.reps)} reps`}</b><small>${g ? tgtDelta(g) : x.kind === 'c' ? 'by feel' : 'first time'}</small></span></button>`).join('') || '<p class="muted">No exercises on this day yet.</p>'}</div>`;
}
/* a goal's road: the best of each of the last twelve weeks, evened out, today, then dots to the goal */
function goalRoad(a, g, h, w) {
  const now = Date.now(), wk = 7 * 864e5, best = new Map();
  for (const p of a.series.get(g.goal.exId) || []) { const k = Math.floor((now - p.t) / wk); if (k >= 0 && k < 12) best.set(k, Math.max(best.get(k) || 0, p.e1)); }
  const raw = [...best].sort((x, y) => y[0] - x[0]), run = raw.map(([k], i) => { const l = raw.slice(Math.max(0, i - 1), i + 2); return [now - (k + .5) * wk, l.reduce((n, q) => n + q[1], 0) / l.length]; }); run.push([now, g.cur]);
  const ready = g.status === 'ready', t0 = run[0][0], end = ready ? now : Math.min(g.eta && g.eta.likely || Infinity, now + 12 * wk), hi = Math.max(g.goal.kg, ...run.map(p => p[1])), lo = Math.min(...run.map(p => p[1])), n = v => +v.toFixed(1);
  const X = t => n(6 + (t - t0) / (end - t0 || 1) * (w - 12)), Y = v => n(h - 7 - (v - lo) / (hi - lo || 1) * (h - 14)), pts = run.map(p => [X(p[0]), Y(p[1])]), [nx, ny] = pts[pts.length - 1];
  const line = pts.slice(1).reduce((o, [x, y], i) => { const [px, py] = pts[i], m = n((px + x) / 2); return `${o}C${m} ${py} ${m} ${y} ${x} ${y}`; }, `M${pts[0].join(' ')}`);
  return `<svg class="co-road" viewBox="0 0 ${w} ${h}" role="img" aria-label="${fmtW(roundW(g.cur))} ${unit()} now, on the way to ${fmtW(g.goal.kg)} ${unit()}"><path class="was" pathLength="1" d="${line}"/>${ready ? '' : `<path class="to" d="M${nx} ${ny}L${X(end)} ${Y(g.goal.kg)}"/><circle class="now" cx="${nx}" cy="${ny}" r="4.5"/>`}<circle class="goal" cx="${X(end)}" cy="${ready ? ny : Y(g.goal.kg)}" r="5.5"/></svg>`;
}
/* by 14 February, by May, by May 2028; or what's in the way */
const goalWhen = g => { if (g.status === 'no-data') return 'log a set to see the way'; if (g.status === 'ready') return 'ready to test'; const w = g.weeks.likely; if (w == null || w > 260) return 'a long way off';
  const d = new Date(g.eta.likely); return `by ${w <= 8 ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : MONTHS[d.getMonth()] + (w > 43 ? ' ' + d.getFullYear() : '')}`; };
const goalState = g => g.deadline === 'passed' ? 'past its deadline' : g.status === 'stalled' ? 'stalled lately' : g.status === 'behind' ? 'behind your deadline' : goalWhen(g);
const goalNow = g => Math.round(toU(g.cur));
/* weeks since the last lighter one, a block each, out of the usual run */
const weekDots = dl => `<span class="co-dots" role="img" aria-label="${dl.weeks} of about ${dl.every} weeks">${Array.from({ length: dl.every }, (_, i) => `<i${i < dl.weeks ? ' class="on"' : ''}></i>`).join('')}</span>`;
const DL_SAID = { soon: 'Next week', ask: 'Due now', now: 'Now', off: 'Week off', rested: 'Not needed' };
function vCoach() {
  const bar = `<header class="co-top rv"><span class="co-tt">Coach</span>${xBtn('coach-close', 'Close the coach')}</header>` + pageTop('Coach');
  if (!coachOn()) return bar + `<div class="co"><section class="card rv co-offc"><h2 class="co-call-t">Coach is off</h2><p class="co-lead">Turn it on for targets in every session, a call each day to train, go easy or rest, deload and split checks, and goals with a plan. Your goals are kept while it’s off.</p><div class="co-acts"><button class="btn" data-act="coach-switch">${roll('Turn the coach on')}</button></div></section></div>`;
  const a = coach(), r = a.next, c = callOf(r), nx = nextSplitDay(), act = activeSession(), wide = CO_WIDE.matches, today = r.when === 'today', dl = a.deload, dk = recKey(dl), sc = a.split;
  const list = !!nx && nx.sp.days[nx.i].exercises.length, go = nx && !dayDone() && (today ? c !== 'rest' : nx.second);
  const acts = act ? `<button class="btn lg" data-act="resume" data-id="${act.id}">${roll('Resume session')}</button>`
    : (go ? `<button class="btn lg" data-act="start-day" data-sp="${nx.sp.id}" data-day="${nx.i}">${roll(`Start ${nx.sp.days[nx.i].type || 'session'}`)}</button>` : today && c === 'rest' && !isRestToday() ? `<button class="btn lg" data-act="rest-today">${ICON.moon}${roll('Rest day')}</button>` : !nx && today ? `<button class="btn lg" data-act="start-menu">${roll('Start a session')}</button>` : '')
      + (!nx ? `<button class="btn line lg" data-act="nav" data-v="splits">${roll('Plan a split')}</button>` : list && !wide ? `<button class="btn line lg" data-act="co-see">${list === 1 ? 'See the target' : `See the ${list} targets`}</button>` : '');
  const tile = (k, h, big, foot, id = '') => `<button class="co-ti rv" data-act="${k}"${id}><span>${h}</span><b>${big}</b>${foot}</button>`, em = x => `<em>${x}</em>`;
  const goals = a.goals.map(g => tile('co-goal', esc(exOf(g.goal.exId)?.name || 'Lift'), g.status === 'no-data' ? `${fmtW(g.goal.kg)}<small> ${unit()}</small>` : `${goalNow(g)}<small> / ${fmtW(g.goal.kg)} ${unit()}</small>`, (g.status === 'no-data' ? '' : goalRoad(a, g, 84, 150)) + em(capUp(goalState(g))), ` data-id="${g.goal.exId}"`));
  if (!goals.length) goals.push(tile('goal-new', 'Goal', 'Set one', em(`Say, squat ${unit() === 'lb' ? '315 lb' : '150 kg'}. You get a date and a plan`)));
  const tired = a.rest.filter(m => m.left);
  const rest = !a.rest.length ? '' : tired.length ? tile('co-rest', 'Still resting', `${tired[0].left}<small> ${tired[0].left === 1 ? 'day' : 'days'} left</small>`, em(esc(capUp(listOf(tired.map(m => m.m.toLowerCase())))))) : tile('co-rest', 'Recovery', 'All ready', em('Every muscle is rested'));
  const left = Math.max(1, dl.every - dl.weeks), light = !a.rest.length ? '' : tile('co-light', 'Lighter week', DL_SAID[dk] || `${left}<small> ${left === 1 ? 'week' : 'weeks'} away</small>`, dk === 'rested' ? em('You’ve just had a break') : weekDots(dl));
  /* back from a break, the weeks away would read as a split that isn't working */
  const fit = dk !== 'rested' && (sc.status === 'change' || sc.status === 'consider') ? tile('co-fit', 'Your split', SPLIT_ST[sc.status][0], em(esc(oneLine(sc.reasons[0])))) : '';
  const say = `<p class="co-say rv" role="heading" aria-level="2">${coachSay(a, nx, act)}</p>${acts ? `<div class="co-go rv">${acts}</div>` : ''}`, tiles = `<div class="co-tl">${goals.join('')}${rest}${light}${fit}</div>`;
  const foot = `<p class="co-foot rv">${a.goals.length ? '<button data-act="goal-new">Add a goal</button>' : ''}<button data-act="how">How it works</button></p>`;
  if (wide) return pageTop('Coach') + `<header class="wf-top co-head rv"><h1 class="h1">Coach</h1></header><div class="co co-wide"><div class="co-main">${say}${list && !act ? `<section class="rv co-day">${coachTargets(a, nx)}</section>` : ''}</div><div class="co-side">${tiles}${foot}</div></div>`;
  return bar + `<div class="co">${say}${tiles}${foot}</div>`;
}
/* ---------- behind the tiles ---------- */
/* the pace, the deadline, what each block is for, the steps on the way and the tips: one tap further in */
function goalDetails(g) {
  const u = unit(), by = fmtDate(g.goal.by), pc = v => (v * 100).toFixed(1); let o = '';
  if (g.weeks && g.weeks.likely != null && g.status !== 'ready') { const f = monthYear(g.eta.fast), l = g.eta.slow ? monthYear(g.eta.slow) : 'later';
    o += `<p>About ${weeksText(g.weeks.likely)} away at a realistic pace for you, about ${pc(g.rate)}% a week (${fmtW(g.cur * g.rate)} ${u}).${f === l ? '' : ` It could be ${f} to ${l}.`}</p>`; }
  if (g.deadline === 'yes') o += `<p class="co-dl good">Deadline ${by}: on pace.</p>`;
  if (g.status !== 'ready') o += `<p>${esc(g.plan.focus)} Train it twice a week; the session targets follow the block.</p>`;
  if (g.milestones && g.milestones.length) o += `<div class="co-ms">${g.milestones.map(m => `<span><b>${fmtW(m.kg)}</b> ${new Date(m.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>`).join('')}</div>`;
  return o + whyList(g.tips);
}
function goalPop(exId) {
  const a = coach(), g = a.goals.find(x => x.goal.exId === exId), u = unit(); if (!g) return goalSheet(exId);
  const by = fmtDate(g.goal.by), w = g.plan && g.plan.week, ready = g.status === 'ready';
  const warn = g.deadline === 'tight' ? `Your deadline, ${by}, is tight. It needs about ${(g.needed * 100).toFixed(1)}% a week, so follow the plan closely.` : g.deadline === 'no' ? `Your deadline, ${by}, isn’t realistic. It needs about ${(g.needed * 100).toFixed(1)}% a week.${g.eta.likely ? ` Aim for ${monthYear(g.eta.likely)} instead.` : ''}` : g.deadline === 'passed' ? `Your deadline, ${by}, has passed. Edit the goal to set a new one.` : '';
  openSheet(`<div class="sh-h"><h3>${esc(exOf(exId)?.name || 'Lift')}</h3><button class="iconbtn" data-act="goal-menu" data-id="${exId}" aria-label="Goal options">${ICON.dots}</button>${xBtn()}</div><div class="co-pop co-goal">
    ${g.status === 'no-data' ? `<p>Aiming for <b>${fmtW(g.goal.kg)} ${u}</b>. Log a set of 1 to 12 reps and the plan appears.</p>` : `<div class="co-ends"><span><b>${goalNow(g)}</b> ${u} now</span><span><b>${fmtW(g.goal.kg)}</b> ${u} ${goalWhen(g)}</span></div>${goalRoad(a, g, 150, 320)}
    <div class="co-wk"><span>${ready ? 'Test it' : 'This week'}<small>${ready ? 'rest 3 to 5 minutes between singles' : `${esc(g.plan.name)} block, week ${g.plan.weekNo} of 4`}</small></span><b>${ready || w.test ? `Work up to ${fmtW(ready ? g.goal.kg : roundW(Math.max(g.goal.kg, w.kg)))} ${u}` : `${w.sets} × ${w.reps} at ${fmtW(w.kg)} ${u}`}</b></div>
    ${warn ? `<p class="co-dl warn">${warn}</p>` : ''}${ready ? `<button class="btn lg wide" data-act="goal-hit" data-id="${exId}">${roll('I lifted it')}</button>` : ''}<details class="co-more"><summary>The plan</summary>${goalDetails(g)}</details>`}</div>`);
}
function restPop() {
  const a = coach(), r = a.next, tired = a.rest.filter(m => m.left);
  openSheet(`<div class="sh-h"><h3>Recovery</h3>${xBtn()}</div><div class="co-pop">${callOf(r) !== 'train' && r.reasons.length ? r.reasons.map(t => `<p>${esc(t)}</p>`).join('') : ''}
    ${tired.length ? `<div class="co-mus">${tired.map(m => `<div><b>${esc(m.m)}</b><i aria-hidden="true"><s style="width:${Math.max(8, Math.round(100 * (m.need - m.left) / m.need))}%"></s></i><small>${inDays(m.left)}</small></div>`).join('')}</div>` : ''}<p>${tired.length ? 'Everything else is ready.' : 'Every muscle is ready.'}</p>
    <p class="muted">Counted from your sets: two days after six or more, three after ten. It’s guidance, not medical advice, so if something hurts, stop.</p></div>`);
}
function lightPop() {
  const dl = coach().deload, k = recKey(dl);
  openSheet(`<div class="sh-h"><h3>${k === 'off' ? 'A week off' : 'Lighter week'}</h3>${xBtn()}</div><div class="co-pop co-rec">${dl.reasons.map(t => `<p>${esc(t)}</p>`).join('')}${weekDots(dl)}
    ${k === 'ask' ? '<p>It’s your call, one session at a time: in a session’s <b>⋯</b>, choose <b>Make it a deload</b>.</p>' : ''}${k === 'off' || k === 'ask' || k === 'now' || k === 'soon' ? `<p class="muted">${k === 'off' ? HOW_DELOAD.off : HOW_DELOAD.deload}</p>` : ''}</div>`);
}
/* what the coach makes of the split you're on, from its tile and from the split's own page */
function fitPop() {
  const a = coach(), sc = a.split, nx = nextSplitDay(); if (!nx) return;
  openSheet(`<div class="sh-h"><h3>${esc(nx.sp.name)}</h3>${xBtn()}</div><div class="co-pop co-split">${sc.reasons.map(t => `<p>${esc(t)}</p>`).join('')}${whyList(sc.ideas)}
    ${S.view === 'split' ? '' : `<button class="btn line lg wide" data-act="ts-split" data-id="${nx.sp.id}">${roll('Open split')}</button>`}</div>`);
}
/* an exercise page's next-time target, with the rep range and sets from the split it's in, if any */
function exNext(ex) {
  if (!coachOn()) return '';
  const nx = nextSplitDay(), sps = [...(nx ? [nx.sp] : []), ...S.splits.values()];
  let x = null; for (const sp of sps) { for (const d of sp.days) { x = d.exercises.find(y => y.exId === ex.id); if (x) break; } if (x) break; }
  const k = ex.id, g = planFor(k, { reps: x ? x.reps : null, sets: x ? x.sets : 3 }); if (!g) return '';
  return `<p class="co-nx"><span class="lbl">Coach · next time</span><b>${tgtText(g, ex.kind === 'bw')}</b> · ${plural(g.sets, 'set')}<small>${WHY[g.why]}</small></p>`;
}
/* in a live session: why today's targets are lighter, or that a lift follows a goal's block */
/* a deload is per session, and the lifter's call: Make it a deload, in a session's ⋯, makes that session lighter (about
   10% off, half the sets) and marks it, in the Logbook, its calendar, on the session and in an exercise's history */
const dlTag = s => s.deload ? '<span class="st-dl">Deload</span>' : '';
/* the switch: on a live session's date line, and on a past session while editing it */
/* banners closed with Dismiss, for this visit */
const BAND_OFF = new Set();
const dismissBtn = s => `<button class="btn sm ghost" data-act="band-dismiss" data-id="${s.id}">${roll('Dismiss')}</button>`;
function sessCoachBand(s) {
  if (s.endedAt || !coachOn()) return '';
  const a = coach(), mood = coachMood(a), goal = a.goals.find(g => g.plan && g.status !== 'ready' && g.status !== 'no-data' && s.items.some(it => it.exId === g.goal.exId));
  const d = a.deload, off = BAND_OFF.has(s.id);
  if (s.deload) return off ? '' : `<div class="co-band co-ask rv"><span class="co-pill warn">Deload session</span><span>Targets about 10% lighter with half the sets.</span><div class="btns">${dismissBtn(s)}</div></div>`;
  if (d.status === 'ask' && !off) return `<div class="co-band co-ask rv"><span class="co-pill warn">Deload due</span><span>${esc(d.reasons[0] || 'A lighter session is due.')} Make this a deload session?</span><div class="btns">${dismissBtn(s)}<button class="btn sm" data-act="deload-tog" data-id="${s.id}">${roll('Deload this session')}</button></div></div>`;
  if (mood) return `<button class="co-band rv" data-act="nav" data-v="coach"><span class="co-pill warn">${mood.t}</span><span>${mood.b}</span>${ICON.coach}</button>`;
  if (goal) { const ex = exOf(goal.goal.exId); return `<button class="co-band rv" data-act="nav" data-v="coach"><span class="co-pill good">Goal</span><span>${esc(ex ? ex.name : 'This lift')} follows your ${fmtW(goal.goal.kg)} ${unit()} plan: ${esc(goal.plan.name)}, week ${goal.plan.weekNo} of 4.</span>${ICON.coach}</button>`; }
  return '';
}
/* the lift's goal on its exercise page */
function exGoalCard(ex) {
  if (ex.kind === 'bw' || !coachOn()) return '';
  const g = coach().goals.find(x => x.goal.exId === ex.id);
  if (!g) return `<section class="card span rv co-exg"><div class="card-h"><span class="lbl">Goal</span></div><p class="muted">Set a target one-rep max and the coach plans a realistic way there: how long it takes, 4-week blocks and your weights each week.</p><div class="btns" style="justify-content:flex-start"><button class="btn sm" data-act="goal-new" data-id="${ex.id}">${roll('Set a goal')}</button></div></section>`;
  return `<section class="card span rv co-exg"><div class="card-h"><span class="lbl">Goal · ${fmtW(g.goal.kg)} ${unit()}</span>${pill(GOAL_ST[g.status])}</div>
    ${g.status === 'no-data' ? '<p class="muted">Log a set and the plan appears.</p>' : `<div class="co-bar"><i style="width:${Math.round(g.progress * 100)}%"></i></div><p class="muted co-sub">Now about ${fmtW(roundW(g.cur))} ${unit()}${g.eta && g.eta.likely && g.status !== 'ready' ? ` · likely ${monthYear(g.eta.likely)}` : ''}${g.plan && g.status !== 'ready' ? ` · this week ${g.plan.week.sets} × ${g.plan.week.reps} at ${fmtW(g.plan.week.kg)}` : ''}</p>`}
    <div class="btns" style="justify-content:flex-start"><button class="btn line sm" data-act="co-goal" data-id="${ex.id}">${roll('Open the plan')}</button><button class="btn ghost sm" data-act="goal-new" data-id="${ex.id}">${roll('Edit')}</button></div></section>`;
}
const isoDay = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
/* set or change a goal: the lift, a target one-rep max and an optional deadline, with a live, realistic preview */
function goalSheet(exId = null) {
  const a = coach(), use = new Map(); for (const [id, p] of a.series) use.set(id, (use.get(id) || 0) + p.length);
  const lifts = S.library.filter(e => e.kind === 'w' && (!e.archived || e.id === exId)).sort((x, y) => (use.get(y.id) || 0) - (use.get(x.id) || 0) || x.name.localeCompare(y.name));
  if (!lifts.length) return toast('Add a weighted exercise first');
  const goals = S.profile.liftGoals || [], g0 = exId && goals.find(g => g.exId === exId), u = unit(), first = exId || (lifts.find(e => !goals.some(g => g.exId === e.id)) || lifts[0]).id;
  openSheet(`<div class="sh-h"><h3>${g0 ? 'Edit goal' : 'New goal'}</h3>${xBtn()}</div><div class="form">
    <label>Lift<select class="field" id="gl-ex">${lifts.map(e => `<option value="${e.id}"${e.id === first ? ' selected' : ''}>${esc(e.name)}${goals.some(g => g.exId === e.id) && e.id !== exId ? ' (has a goal)' : ''}</option>`).join('')}</select></label>
    <label>Target one-rep max (${u})<input class="field" id="gl-kg" inputmode="decimal" autocomplete="off" value="${g0 ? fmtW(g0.kg) : ''}"></label>
    <label>Deadline, if you have one<input class="field" id="gl-by" type="date" min="${isoDay(Date.now() + 864e5)}" value="${g0 && g0.by ? isoDay(g0.by) : ''}"></label>
    <div class="co-pre" id="gl-pre" aria-live="polite"></div>
    <div class="btns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="gl-save">Save goal</button></div></div>`, r => {
    const exEl = r.querySelector('#gl-ex'), kgEl = r.querySelector('#gl-kg'), byEl = r.querySelector('#gl-by'), pre = r.querySelector('#gl-pre');
    const read = () => { const id = exEl.value, v = fromU(parseFloat(String(kgEl.value).replace(',', '.'))), d = byEl.value ? new Date(byEl.value + 'T12:00').getTime() : null;
      const old = goals.find(g => g.exId === id); return { id, kg: v, by: d, at: old ? old.at : Date.now(), from: old ? old.from : null }; };
    const show = () => {
      const x = read(), saved = savedOrm(x.id);
      const p = goalPlan({ exId: x.id, kg: x.kg > 0 ? x.kg : 1, by: x.by, at: x.at, from: x.from }, a.series.get(x.id), { ...a.ctx, saved });
      if (!kgEl.value) kgEl.placeholder = p.cur > 0 ? `e.g. ${fmtW(Math.ceil(p.cur * 1.1 / fromU(loadStep())) * fromU(loadStep()))}` : 'e.g. 100';
      if (!(p.cur > 0)) { pre.innerHTML = `<p class="muted">No sets of this lift yet. Save the goal and the plan appears after your first session with it.</p>`; return; }
      if (!(x.kg > 0)) { pre.innerHTML = `<p class="muted">Your estimated max now: <b>${fmtW(roundW(p.cur))} ${u}</b>.</p>`; return; }
      if (p.status === 'ready') { pre.innerHTML = `<p>Your estimated max (${fmtW(roundW(p.cur))} ${u}) is already there. Save it and test it, or aim higher.</p>`; return; }
      const dl = p.deadline === 'yes' ? '<span class="good">The deadline works.</span>' : p.deadline === 'tight' ? '<span class="warn">The deadline is tight but possible.</span>' : p.deadline === 'no' ? `<span class="warn">The deadline isn’t realistic${p.eta.likely ? `; ${monthYear(p.eta.likely)} is` : ''}.</span>` : '';
      pre.innerHTML = p.weeks.likely == null ? `<p>From about ${fmtW(roundW(p.cur))} ${u}, that’s more than five years away at a realistic pace. Try a nearer goal first.</p>`
        : `<p>From about <b>${fmtW(roundW(p.cur))} ${u}</b>: likely <b>${monthYear(p.eta.likely)}</b> (about ${weeksText(p.weeks.likely)}), at ${(p.rate * 100).toFixed(1)}% a week. ${dl}</p>`;
    };
    exEl.onchange = show; kgEl.oninput = show; byEl.onchange = show; show();
    r.querySelector('#gl-save').onclick = () => {
      const x = read(), ex = exOf(x.id);
      if (!(x.kg > 0 && x.kg < 2000)) return toast('Enter a target weight');
      const p = goalPlan({ exId: x.id, kg: x.kg, at: Date.now() }, a.series.get(x.id), { ...a.ctx, saved: savedOrm(x.id) });
      const keep = goals.filter(g => g.exId !== x.id && g.exId !== exId);
      S.profile.liftGoals = [...keep, { id: uuid(), exId: x.id, kg: x.kg, by: x.by, at: x.at, from: x.from || (p.cur > 0 ? Math.round(p.cur * 100) / 100 : null) }];
      queue('p', 0); closeSheet(); render(false); toast(`Goal saved: ${ex ? ex.name : 'lift'} ${fmtW(x.kg)} ${u}`);
    };
  });
}
const goalDrop = exId => { S.profile.liftGoals = (S.profile.liftGoals || []).filter(x => x.exId !== exId); queue('p', 0); render(false); };
/* lifted: it's the one-rep max now, and the goal is done */
function goalHit(exId) { const g = (S.profile.liftGoals || []).find(x => x.exId === exId); if (!g) return; if (exOf(exId)) setSavedOrm(exId, g.kg); goalDrop(exId); toast(`Goal reached: ${fmtW(g.kg)} ${unit()}. Set the next one.`); }
function goalMenu(exId) {
  const g = (S.profile.liftGoals || []).find(x => x.exId === exId), ex = exOf(exId); if (!g) return;
  menuSheet(`${ex ? ex.name : 'Lift'} · ${fmtW(g.kg)} ${unit()}`, [
    { label: 'I lifted it', hint: 'Saves it as your one-rep max and closes the goal', fn: () => goalHit(exId) },
    { label: 'Edit goal', fn: () => goalSheet(exId) },
    { label: 'Delete goal', warn: true, fn: () => confirmSheet('Delete this goal?', 'Your sessions and records stay; only the goal and its plan go.', 'Delete', () => { goalDrop(exId); toast('Goal deleted'); }) }
  ]);
}

/* ---------- Home widgets ---------- */
const DEFAULT_WIDGETS = ['week:m', 'coach:m', 'intensity:s', 'month:s', 'consistency:m', 'recent:m'];
/* stored as "id:size" (size s, m or l); older plain ids get the widget's first size */
const WSIZES = [['s', 'Small'], ['m', 'Wide'], ['l', 'Large']], WZ = new Set(['s', 'm', 'l']), WNAME = Object.fromEntries(WSIZES);
/* one of these on Home: known, and not the coach's while it's off */
const canShow = id => !!WIDGETS[id] && (id !== 'coach' || coachOn());
const entriesOf = raw => { const out = [], seen = new Set();
  for (const r of raw) { const [id, z] = String(r).split(':'); if (!canShow(id) || seen.has(id)) continue; seen.add(id); out.push({ id, size: WZ.has(z) ? z : WIDGETS[id].size || 'm' }); }
  return out; };
/* Home always has a widget: a list with none left (a very old one, or the coach's alone while it's off) is the default one */
const homeEntries = () => { const e = Array.isArray(S.profile.widgets) ? entriesOf(S.profile.widgets) : []; return e.length ? e : entriesOf(DEFAULT_WIDGETS); };
const saveEntries = list => {
  /* while the coach is off its card isn't listed, so put it back where it was: it returns when the coach does */
  const raw = Array.isArray(S.profile.widgets) ? S.profile.widgets : DEFAULT_WIDGETS, k = coachOn() ? -1 : raw.findIndex(r => String(r).split(':')[0] === 'coach'), out = list.map(e => e.id + ':' + e.size);
  if (k >= 0) out.splice(Math.min(k, out.length), 0, String(raw[k]));
  out.push(...raw.filter(r => String(r).startsWith('~')));
  S.profile.widgets = out; queue('p', 400);
};
const WOPT = (() => { try { return JSON.parse(localStorage.getItem('sg-wopt') || '{}') || {}; } catch { return {}; } })();
const wopt = id => { const o = WIDGETS[id].opts; if (!o) return null; return o.some(x => x[0] === WOPT[id]) ? WOPT[id] : o[0][0]; };
const sessIn = days => { const t = days ? Date.now() - days * 864e5 : 0; return sorted().filter(s => s.items.length && s.startedAt >= t); };
const avgInt = list => { const d = list.filter(s => s.endedAt); return d.length ? d.reduce((x, s) => x + (S.A.sess.get(s.id)?.int || 0), 0) / d.length : 0; };
const kvs = pairs => `<div class="kv wf-kv">${pairs.map(([k, v]) => `<div><span class="lbl">${k}</span><div class="term">${v}</div></div>`).join('')}</div>`;
const wSect = (t, html) => `<section class="card wf-sec"><div class="card-h"><span class="lbl">${t}</span></div>${html}</section>`;
const nothing = t => `<div class="empty">${t}</div>`;
/* a widget's inside for a size: its name, what the number covers, and the picture (src/ui/widgets.js) */
function wInner(id, z) {
  const c = WIDGETS[id].card(z);
  return `<span class="wi-k"><b>${esc(c.t || WIDGETS[id].title)}</b><span>${c.r || ''}</span></span>${c.h}`;
}
/* one cell of Home's grid: the widget, which opens its page, and what editing Home needs (src/ui/homeedit.js) */
function wCell({ id, size }, i = 0, all = []) {
  const X = WIDGETS[id], n = all.slice(0, i).reduce((t, e) => t + { s: 1, m: 2, l: 4 }[e.size], 0);
  /* a wide screen has four columns: a wide widget alone on the last row takes all of it */
  const fill = i > 0 && i === all.length - 1 && size === 'm' && n % 4 === 0;
  return `<div class="wcell wz-${size}${fill ? ' wz-fill' : ''} rv" data-w="${id}"><div class="wg" data-act="${X.link ? 'nav' : 'w-open'}" ${X.link ? `data-v="${X.link}"` : `data-id="${id}"`} role="button" tabindex="0" aria-label="Open ${esc(X.title)}">${wInner(id, size)}</div><button class="wrm" aria-label="Remove ${esc(X.title)}" tabindex="-1"></button><button class="wrz" aria-label="Size of ${esc(X.title)}: ${WNAME[size].toLowerCase()}" tabindex="-1"></button></div>`;
}
const homeCells = list => list.map(wCell).join('');
let HE = null;
const homeEditor = () => homeEdit({
  grid: () => S.view === 'today' ? $('#dash') : null, list: homeEntries, save: saveEntries, inner: wInner, cell: wCell, name: id => WIDGETS[id].title,
  all: () => Object.keys(WIDGETS).filter(canShow), initial: () => entriesOf(DEFAULT_WIDGETS), start: id => WIDGETS[id].size || 'm',
  tick: () => buzz(), sound, calm: () => reduced, idle: () => S.loaded && $('#sheet').hidden && !SPL.el && !OP.el,
  done: () => { if (S.view === 'today') render(false); }, dropped: () => { if (HE && HE.late) { HE.late = false; render(false); } }
});
/* your tier, first on the Consistency page (the badge on Home opens it): the emblem comes together as the page lands,
   with where it stands and what the next one takes. Of the six under it an arrow marks yours; each can be looked at.
   S.tierAt: the one looked at, while the page is open */
function tierView() {
  const T = tierNow(), now = T ? T.tier : -1, t = S.tierAt ?? Math.max(now, 0), mine = t === now;
  const text = !T && !t ? 'Log your first session to earn Tier I.'
    : mine ? [`${tierScore(T)}${t === 4 && T.held ? `, held ${plural(T.held, 'week')}` : ''}.`, tierNext(T) && (t === 5 ? tierNext(T) : tierNext(T) + '.')].filter(Boolean).join(' ')
    : t < now ? 'You’re past this one.' : `${tierRule(t)} to earn it${T && T.next && T.next.tier === t ? `, in ${plural(T.next.weeks, 'week')} on target` : ''}.`;
  return { T, now, t, text, name: !T && !t ? 'No tier yet' : tierName(t), ahead: t > now };
}
function tierCard() {
  const V = tierView(), { T, now } = V, target = S.profile.target || 3;
  const of = i => i === now ? ', yours' : i > now ? ', not earned yet' : '';
  return `<section class="card tier-card"><div class="tp"><div class="tp-big${V.ahead ? ' ahead' : ''}">${medalHTML(V.t, { lite: LITE })}</div>
    <h2 class="tp-n" aria-live="polite">${V.name}</h2><p class="tp-s">${V.text}</p>${T && T.best > now ? `<p class="tp-best">Best: ${tierName(T.best)}</p>` : ''}
    <div class="tp-lad" role="group" aria-label="The six tiers">${TIERS.map((n, i) => `<button data-act="tier-at" data-t="${i}" class="${i > now ? 'ahead' : i === now ? 'mine' : ''}" aria-pressed="${i === V.t}" aria-label="${tierName(i)}${of(i)}">${badgeSVG(i)}<span>${n}</span></button>`).join('')}</div></div>
    <div class="tier-how"><span class="lbl">How it works</span><ul>
    <li>Hit your target, ${plural(target, 'session')} a week. Your score is your last 8 weeks.</li>
    <li>A higher score unlocks a higher tier. The top tiers also take weeks to earn.</li>
    <li>Miss weeks and it drops. Your best tier is kept.</li></ul></div></section>`;
}
const tierScore = T => `Score ${Math.round(T.score)}${T.weeks ? ` over ${plural(T.weeks, 'week')}` : ' this week'}`;
let tierStop = null;
/* the emblem on the page just drawn: put together when the page opens, simply there when it's only drawn again */
function tierLive(come) {
  const big = $('.tier-card .tp-big'); if (!big) return;
  const V = tierView(); if (!come && big._t === V.t && big.querySelector('.medal')) return; big._t = V.t; tierStop?.(); tierStop = showMedal(big, V.t, { still: reduced || V.ahead, whole: !come, lite: LITE });
}
function tierAt(t) {
  const c = $('.tier-card'); if (!c || t === tierView().t) return; S.tierAt = t;
  const V = tierView();
  $('.tp-big', c).classList.toggle('ahead', V.ahead); $('.tp-n', c).textContent = V.name; $('.tp-s', c).textContent = V.text;
  for (const e of $$('.tp-lad button', c)) e.setAttribute('aria-pressed', String(+e.dataset.t === t));
  tierLive(true);
}
/* the tier changes: in a sheet, the old emblem gives way and the new one comes together (badge.js showMedal), bigger with
   every tier on the way up, quiet on the way down; once per change, on this device. The first look on a device only remembers the
   tier. Moving the day the week starts (here or on another device) counts the weeks afresh, and can move the tier
   without any training: then the new tier is only remembered, not celebrated (TIER_WS keeps the day it was counted
   from). */
const TIER_KEY = () => 'sg-tier:' + (S.user?.id || 'local');
const TIER_WS = () => 'sg-tier-ws:' + (S.user?.id || 'local');
const TIER_LINE = ['The wolf is asleep. Wake it.', 'The wolf is awake.', 'Red eyes, and a shield to stand in.', 'Steel, a ruby and the first fangs.', 'Red, with three rubies and two pairs of fangs.', 'Gold. Half a year at Tier V earned it.'];
/* beside the tier's name: up in green, down in red */
const TIER_ARROW = { up: '<svg class="tu-dir up" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12.5H15.5V21.5H8.5V12.5H2.5Z"/></svg>', down: '<svg class="tu-dir down" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5 21.5 11.5H15.5V2.5H8.5V11.5H2.5Z"/></svg>' };
let TIER_UP = 0;
function tierCheck() {
  const T = tierNow(); openingTier(T ? T.tier : null); if (!T || TIER_UP) return;
  let was = null; try { const v = localStorage.getItem(TIER_KEY()); was = v == null ? null : +v; } catch { return; }
  const keep = t => { try { localStorage.setItem(TIER_KEY(), String(t)); } catch {} };
  let ws = null; const wsd = String(weekStartDay());
  try { ws = localStorage.getItem(TIER_WS()); if (ws !== wsd) localStorage.setItem(TIER_WS(), wsd); } catch { /* storage blocked */ }
  if (ws != null && ws !== wsd && was != null) return keep(T.tier);
  if (was === T.tier) return;
  if (was == null) return keep(T.tier);
  const up = T.tier > was;
  /* remembered only once it has been shown: if Home is covered when the moment comes, the next visit tries again */
  TIER_UP = setTimeout(() => { TIER_UP = 0;
    if (S.view !== 'today' || !$('#sheet').hidden || SPL.el || OP.el) return;
    keep(T.tier);
    const line = up ? TIER_LINE[T.tier] : `Down from ${tierName(was)}. It comes back the way it came.`;
    const best = !up && T.best > T.tier ? ` Your best, ${tierName(T.best)}, stays on record.` : '';
    openSheet(`<div class="tier-up${up ? '' : ' down'}">${xBtn()}<div class="tp-big" role="img" aria-label="${tierName(T.tier)}"></div><span class="lbl">Consistency badge</span>
      <h2 class="tu-t">${up ? TIER_ARROW.up : TIER_ARROW.down}<span class="sr">${up ? 'Up to' : 'Down to'} </span>${tierName(T.tier)}</h2><p class="tu-s">${line}</p><p class="tu-m">Score ${Math.round(T.score)}${T.weeks ? ` over ${plural(T.weeks, 'week')}` : ''}.${T.next ? ` ${tierNext(T)}.` : ''}${best}</p>
      <button class="btn solid" data-act="close">${up ? 'Keep going' : 'Back to it'}</button></div>`, r => { tierStop?.(); tierStop = showMedal(r.querySelector('.tp-big'), T.tier, { from: was, still: reduced, lite: LITE }); });
    buzz(); }, SPL.el ? 2600 : OP.el ? 1900 : 700);
}

function vWidget() {
  const id = S.arg, W = WIDGETS[id]; if (!W || !W.full) return vMissing('That widget doesn’t exist.');
  const o = wopt(id), ent = homeEntries().find(e => e.id === id);
  return `<div class="wfull">
    <header class="wf-top"><div><span class="lbl">${esc(W.desc)}</span><h1 class="h1">${esc(W.title)}</h1></div>${xBtn('w-close')}</header>
    <div class="wf-opts">${W.opts ? `<span class="seg" role="group" aria-label="Range">${W.opts.map(([v, l]) => `<button class="${o === v ? 'on' : ''}" data-act="w-opt" data-id="${id}" data-v="${v}">${l}</button>`).join('')}</span>` : ''}
    ${W.end ? `<button class="chip wf-end${S.cEnd ? ' on' : ''}" data-act="c-end" aria-haspopup="dialog" aria-label="Weeks ending ${S.cEnd ? monYear(S.cEnd) : 'now'}. Change">${ICON.today}<span>Ending <b>${S.cEnd ? monYear(S.cEnd) : 'now'}</b></span>${ICON.down}</button>` : ''}
    ${ent ? `<span class="wf-size"><span class="lbl">Size on home</span><span class="seg" role="group" aria-label="Size on home">${WSIZES.map(([z, l]) => `<button class="${ent.size === z ? 'on' : ''}" data-act="w-size" data-id="${id}" data-v="${z}">${l}</button>`).join('')}</span></span>` : ''}</div>
    <div class="wf-body">${W.full(o)}</div></div>`;
}
function chartDays(days) {
  const di = dayIntensity(), W = 300, H = 100, step = W / days, t0 = new Date(), grid = days <= 45; t0.setHours(12, 0, 0, 0);
  let g = '', f = '';
  for (let i = 0; i < days; i++) {
    const d = new Date(t0); d.setDate(d.getDate() - (days - 1 - i)); const v = di.get(dayKey(d)); const x = (i * step + step / 2).toFixed(2);
    if (grid) for (const off of [-step / 3, 0, step / 3]) g += `<line class="gl" x1="${(+x + off).toFixed(2)}" x2="${(+x + off).toFixed(2)}" y1="2" y2="${H}"/>`;
    else if (i % 7 === 0) g += `<line class="gl" x1="${x}" x2="${x}" y1="2" y2="${H}"/>`;
    if (v != null) { const hh = Math.max(4, Math.min(100, v) / 100 * (H - 6)); f += `<line class="${i === days - 1 ? 'al' : 'fl'}" x1="${x}" x2="${x}" y1="${H}" y2="${(H - hh).toFixed(1)}"/>`; }
  }
  const lab = n => n >= 365 ? '1y' : n + 'd';
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Daily session intensity, last ${lab(days)}">${g}${f}</svg>
  <div class="axis"><span class="lbl">${lab(days)}</span><span class="lbl">${Math.round(days * 2 / 3)}d</span><span class="lbl">${Math.round(days / 3)}d</span><span class="lbl">today</span></div></div>`;
}
/* with a mouse, a day's square opens that day in the Logbook (as a day on GitHub's activity graph does) */
const FINE = matchMedia('(hover:hover) and (pointer:fine)');
function heatCells(start, weeks, ctx) {
  const { di, tk, rd, open } = ctx, now = Math.min(ctx.now, ctx.until || Infinity); let h = '';
  for (let w = 0; w < weeks; w++) { const ws = shiftWeek(start, w); for (let d = 0; d < 7; d++) { const dt = new Date(ws); dt.setDate(dt.getDate() + d); const k = dayKey(dt), past = dt.getTime() <= now;
    let c = ''; if (!past) c = 'fut'; else if (di.has(k)) { const v = di.get(k); c = v >= 85 ? 'l4' : v >= 72 ? 'l3' : v >= 55 ? 'l2' : 'l1'; } else if (rd.has(k)) c = 'rd';
    if (k === tk && !ctx.until) c += ' today';
    h += `<i class="${c}"${open && past ? ` data-act="lb-day" data-t="${dt.getTime()}"` : ''} title="${fmtDate(dt)}${di.has(k) ? ' · int ' + Math.round(di.get(k)) : rd.has(k) ? ' · rest day' : ''}${open && past ? ' · open in the Logbook' : ''}"></i>`; } }
  return h;
}
const monYr = t => { const d = new Date(t); return d.toLocaleString('en', { month: 'short' }) + ' ' + String(d.getFullYear()).slice(2); };
/* end: the last week shown (any day in it); now by default, or the end of a month picked on Consistency */
function heatWeeks(weeks, end = Date.now()) {
  const cw = weekStart(end), start = shiftWeek(cw, -(weeks - 1)), isNow = end >= startOfDay(Date.now());
  /* days after the end (a past month's last week runs on into the next month) are left blank, like the future */
  const ctx = { di: dayIntensity(), tk: dayKey(Date.now()), now: Date.now(), until: isNow ? 0 : startOfDay(end) + 864e5 - 1, rd: new Set(S.profile.restDays || []), open: FINE.matches };
  /* a year on a phone is two rows of half a year, older above, so each day is twice the size */
  if (weeks > 30 && onPhone()) {
    const half = Math.ceil(weeks / 2), mid = shiftWeek(start, half);
    return `<div class="heat-rows" aria-label="Training days, last ${weeks} weeks">`
      + `<div><span class="lbl">${monYr(start)} – ${monYr(mid - 864e5)}</span><div class="heat">${heatCells(start, half, ctx)}</div></div>`
      + `<div><span class="lbl">${monYr(mid)} – ${isNow ? 'now' : monYr(end)}</span><div class="heat">${heatCells(mid, weeks - half, ctx)}</div></div></div>`;
  }
  return `<div class="heat${weeks > 30 ? ' dense' : ''}" aria-label="Training days, last ${weeks} weeks">${heatCells(start, weeks, ctx)}</div>`;
}
const heatKey = `<div class="heat-f"><span class="lbl">Less</span><span class="lbl"><i class="rd-key"></i>Rest</span><span class="lbl">More intense</span></div>`;
const restIn = days => { const t = Date.now() - days * 864e5; return (S.profile.restDays || []).filter(k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime() >= t; }).length; };
function weekCounts() { const m = new Map(); for (const s of S.sessions.values()) if (s.items.length) { const k = weekStart(s.startedAt); m.set(k, (m.get(k) || 0) + 1); } return m; }
function bestStreak() {
  const m = weekCounts(), target = S.profile.target || 3; if (!m.size) return 0;
  let w = Math.min(...m.keys()), best = 0, run = 0; const end = weekStart(Date.now());
  for (; w <= end; w = shiftWeek(w, 1)) { if ((m.get(w) || 0) >= target) { run++; best = Math.max(best, run); } else run = 0; }
  return best;
}
function weeklyVol(weeks) {
  const cw = weekStart(Date.now()), out = []; for (let i = weeks - 1; i >= 0; i--) out.push({ w: shiftWeek(cw, -i), v: 0, n: 0 });
  const idx = new Map(out.map((o, i) => [o.w, i]));
  for (const s of S.sessions.values()) { const k = idx.get(weekStart(s.startedAt)); if (k != null) { out[k].v += S.A.sess.get(s.id)?.vol || 0; out[k].n++; } }
  return out;
}
function volBars(weeks) {
  const data = weeklyVol(weeks), max = Math.max(1, ...data.map(d => d.v)), W = 300, H = 100, bw = W / weeks;
  const bars = data.map((d, i) => { const h = d.v ? Math.max(3, d.v / max * (H - 8)) : 2, x = (i * bw + bw * .18).toFixed(1); return `<rect class="${d.v ? (i === weeks - 1 ? 'vb now' : 'vb') : 'vb0'}" x="${x}" y="${(H - h).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}"/>`; }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Weekly volume, last ${weeks} weeks">${bars}</svg><div class="axis"><span class="lbl">${weeks}w ago</span><span class="lbl">This week</span></div></div>`;
}
function exVolIn(days) { const t = Date.now() - days * 864e5, m = new Map(); for (const s of S.sessions.values()) { if (s.startedAt < t) continue; for (const it of s.items) { const v = it.sets.reduce((x, st) => x + (counted(st) ? (+st.w || 0) * +st.r : 0), 0); if (v) m.set(it.exId, (m.get(it.exId) || 0) + v); } } return [...m].map(([id, v]) => [exOf(id)?.name || 'Exercise', v]).sort((a, b) => b[1] - a[1]); }
function muscleSets(days) {
  const t = Date.now() - days * 864e5, m = new Map();
  for (const s of S.sessions.values()) { if (s.startedAt < t) continue; for (const it of s.items) { const n = it.sets.filter(counted).length; if (n) { const k = exOf(it.exId)?.muscle || 'Other'; m.set(k, (m.get(k) || 0) + n); } } }
  return [...m].sort((a, b) => b[1] - a[1]);
}
function hbars(rows, fmt = v => v) {
  if (!rows.length) return ''; const max = Math.max(...rows.map(r => r[1])) || 1;
  return `<div class="hbars">${rows.map(([k, v]) => `<div class="hb"><span class="hb-k">${esc(k)}</span><span class="hb-t"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span class="hb-v">${fmt(v)}</span></div>`).join('')}</div>`;
}
/* records in a range, one per exercise per session (its strongest), newest first */
function prEvents(days) { const t = days ? Date.now() - days * 864e5 : 0; return bestPerSession(S.A.rec.events).filter(p => p.t >= t).sort((a, b) => b.t - a.t); }
/* a set as a record shows it: 100×5, or 12 reps for bodyweight with no added load */
const prSet = (p, ex = exOf(p.exId)) => ex?.kind === 'bw' && !p.w ? `${p.r} reps` : `${ex?.kind === 'bw' ? '+' : ''}${fmtW(p.w)}×${p.r}`;
const PR_CHIP = { w: 'weight', r: 'reps', wr: 'both' };
const prRow = p => `<button class="row" data-act="open" data-id="${p.sid}"><span class="row-m"><span class="t">${esc(exName(p.exId) || 'Exercise')}</span><span class="sub">${fmtDate(p.t)} · ${PR_LABEL[p.kind]}</span></span><span class="row-r"><span class="d">${prSet(p)}</span><span class="ichip hot">${PR_CHIP[p.kind]}</span></span></button>`;
/* what a set beat, under the set while logging */
function prText(ev) {
  const ex = exOf(ev.exId), bw = ex?.kind === 'bw', u = bw ? '' : ' ' + unit(), was = ev.prevW >= 0 ? (bw && !ev.prevW ? `${ev.prevWr} reps` : `${bw ? '+' : ''}${fmtW(ev.prevW)}${u} × ${ev.prevWr}`) : '';
  const why = ev.kind === 'r' ? (bw && !ev.w ? `most reps yet · was ${ev.prevR}` : `most reps at ${bw ? '+' : ''}${fmtW(ev.w)}${u} or more · was ${ev.prevR}`)
    : ev.kind === 'wr' ? `heavier, and more reps · was ${was}` : `heaviest yet · was ${was}`;
  return `<b>${PR_LABEL[ev.kind]}</b><span>${why}</span>`;
}
/* each exercise with its 1RM: the higher of the one set by hand and the best estimate */
const topLifts = () => [...S.A.ex].map(([k, e]) => ({ k, ex: exOf(k), e, orm: Math.max(savedOrm(k)?.kg || 0, e.best) })).filter(x => x.ex && !x.ex.archived).sort((a, b) => b.e.n - a.e.n || b.orm - a.orm);
const liftRow = ({ k, ex, e, orm }) => `<button class="row" data-act="open-ex" data-id="${ex.id}"><span class="row-m"><span class="t">${esc(exName(k))}</span><span class="sub">${plural(e.n, 'session')} · 1RM</span></span><span class="row-r"><span class="d">${fmtW(roundW(orm))}</span><span class="ichip">${unit()}</span></span></button>`;
const planDays = nx => { const dn = new Set(doneToday().filter(s => s.splitId === nx.sp.id).map(s => s.splitDay));
  return `<div class="plan">${nx.sp.days.map((d, i) => `<div class="pd${i === nx.i ? ' next' : ''}${isRestDay(d) ? ' rest' : ''}${dn.has(i) ? ' done' : ''}${isSecond(nx.sp.days, i) ? ' second' : ''}"><span class="lbl">${dayLabel(nx.sp.days, i)}${i === nx.i ? ' · next' : dn.has(i) ? ' · done' : ''}</span><b>${esc(isRestDay(d) ? 'Rest' : d.type || 'Training')}</b>${!isRestDay(d) ? `<span class="sub">${d.exercises.map(x => esc(x.name)).join(' · ') || 'No exercises yet'}</span>` : ''}</div>`).join('')}</div>`; };

const thisWeek = () => weekSummary(sorted().map(s => cleanOf(s)), weekStart(Date.now()));
/* a month against the one before: this month so far, or ('last') the month just finished. In a month's first five
   days the Home card looks back at the month just gone, since the new one has too little to say. */
function monthAt(which = new Date().getDate() <= 5 ? 'last' : 'this') {
  const now = Date.now(), cur = monthStart(now), from = which === 'last' ? monthStart(now, -1) : cur, to = which === 'last' ? cur - 1 : now;
  const M = monthSummary(sorted().map(s => cleanOf(s)), from, to, { loadOf: (st, id) => loadOf(st, exOf(id)), isLift: id => { const e = exOf(id); return !!e && !isCardio(e); } });
  M.prs = bestPerSession(S.A.rec.events).filter(p => p.t >= from && p.t <= to).length; M.done = which === 'last';
  return M;
}
const monName = (t, short) => new Date(t).toLocaleDateString('en-GB', { month: short ? 'short' : 'long' });
const pctTxt = p => { const a = Math.abs(p); return `${p >= 0 ? '+' : '−'}${a < 10 ? String(Math.round(a * 10) / 10) : Math.round(a)}%`; };
/* the month in one line: stronger first (it's the point), then volume, then simply showing up */
function monthLine(M) {
  const was = monName(M.prevFrom);
  if (M.strength != null) return M.strength >= 0.5 ? `<b>${pctTxt(M.strength)}</b> stronger than in ${was}` : M.strength > -0.5 ? `As strong as in ${was}` : `<b class="dn">${pctTxt(M.strength)}</b> on ${was}: a lighter month`;
  if (M.volPct != null) return `<b>${pctTxt(M.volPct)}</b> volume on the same days of ${was}`;
  return M.count ? `<b>${plural(M.count, 'session')}</b> in ${monName(M.from)}` : `Your first session in ${monName(M.from)} starts the count`;
}
/* how a month's strength came about: after each session of the two months, the lifts trained in both, each against last
   month's best, averaged. Returns the points and how many of them are last month */
function strengthLine(M) {
  const ls = M.lifts.map(l => ({ from: l.from, pts: (S.A.ex.get(l.exId)?.pts || []).filter(p => p.t >= M.prevFrom) })), at = [...new Set(ls.flatMap(l => l.pts.map(p => p.t)))].sort((x, y) => x - y), vals = [];
  const top = ls.map(() => 0); let old = 0;
  for (const t of at) { ls.forEach((l, i) => { for (const p of l.pts) if (p.t === t) top[i] = Math.max(top[i], p.v / l.from); }); const on = top.filter(Boolean); vals.push(on.reduce((x, y) => x + y, 0) / on.length); if (t < M.from) old++; }
  return vals.length > 1 ? [W.points(vals), old] : [[], 0];
}
const monthTitle = M => M.done ? `${monName(M.from)} in review` : `${monName(M.from)} so far`;
const liftLine = l => `<div class="wk-g"><span>${esc(exName(l.exId) || 'Exercise')}</span><span class="muted">${fmtW(roundW(l.from))} → ${fmtW(roundW(l.to))}</span><b${l.pct < 0 ? ' class="dn"' : ''}>${pctTxt(l.pct)}</b></div>`;
/* sessions this week, the one count everywhere (Home's This week, the Coach, today's plan): from the start of the
   week you chose in Settings, each with a set logged, as the Week widget counts them */
const weekCount = () => { const from = weekStart(Date.now()); return sorted().filter(s => s.startedAt >= from && logged(s)).length; };
const volDelta = W => W.lastVol ? `${W.vol >= W.lastVol ? '+' : '−'}${Math.round(Math.abs(W.vol - W.lastVol) / W.lastVol * 100)}%` : '–';
const bwDelta = ch => ch == null ? '–' : `${ch > 0 ? '+' : ch < 0 ? '−' : '±'}${fmtW(Math.abs(ch))} ${unit()}`;
/* a line through the logged weights; the y-axis fits the range with a little headroom */
function bwChart(days) {
  const pts = bwSeries(S.profile.bwLog, days); if (pts.length < 2) return `<div class="empty bw-empty">${pts.length ? 'One entry so far. Log again on another day to see a trend.' : 'Log your weight to start a trend.'}</div>`;
  const W = 300, H = 100, t0 = days ? Date.now() - days * 864e5 : pts[0].t, t1 = Date.now(), lo = Math.min(...pts.map(p => p.kg)), hi = Math.max(...pts.map(p => p.kg)), pad = Math.max(.5, (hi - lo) * .2);
  const X = t => ((t - t0) / Math.max(1, t1 - t0) * (W - 8) + 4).toFixed(1), Y = kg => (H - 6 - (kg - lo + pad) / (hi - lo + 2 * pad) * (H - 12)).toFixed(1);
  const line = pts.map(p => `${X(p.t)},${Y(p.kg)}`).join(' '), last = pts[pts.length - 1];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Bodyweight trend"><polygon class="bw-area" points="${X(pts[0].t)},${H} ${line} ${X(last.t)},${H}"/><polyline class="bw-line" points="${line}" vector-effect="non-scaling-stroke"/></svg>
  <div class="axis"><span class="lbl">${days ? days + 'd' : fmtDate(pts[0].t)}</span><span class="lbl">${fmtW(lo)}–${fmtW(hi)} ${unit()}</span><span class="lbl">today</span></div></div>`;
}
const WIDGETS = {
  coach: {
    title: 'Coach', desc: 'Today’s call, your recovery and your goal', link: 'coach',
    card: z => { const a = coach(), r = a.next, c = callOf(r), f = W.fig(callTitle(r, c)), why = esc(callReason(r)) || 'Your next call shows here', dk = recKey(a.deload);
      const rest = `<b>${['soon', 'now', 'ask', 'off'].includes(dk) ? REC[dk][0] : `Deload in ${plural(Math.max(1, a.deload.every - a.deload.weeks), 'week')}`}</b>`;
      const g = a.goals.find(x => x.status !== 'no-data') || a.goals[0], gl = g && `${esc(exOf(g.goal.exId)?.name || 'Lift')} ${fmtW(g.goal.kg)} ${unit()}`;
      const h = { r: r.when === 'tomorrow' ? 'Tomorrow' : 'Today' };
      if (z === 's') return { ...h, h: f + W.box(W.cap(why)) };
      /* a training day: its lifts and what to aim for; any other: how recovered you are and the goal */
      const nx = nextSplitDay(), tl = c === 'rest' || !nx ? [] : dayTargets(nx.sp.days[nx.i]);
      const aim = t => W.line(esc(t.e ? t.e.name : t.x.name), t.g ? shortTarget(t) : planText(t.x), z === 'l' && t.g ? plural(t.g.sets, 'set') : '');
      const rows = tl.length ? tl.slice(0, z === 'l' ? 4 : 3).map(aim) : [W.line('Recovery', rest), W.line(gl || 'Goal', !g ? 'Set one' : g.status === 'no-data' ? 'Log it' : `${Math.round(g.progress * 100)}%`)];
      if (z === 'm') return { ...h, h: W.two(f + W.cap(oneLine(why)), W.box(rows.join(''))) };
      return { ...h, h: W.top(f, why) + W.list(tl.length ? rows : rows.slice(0, 1)) + (g && g.status !== 'no-data' ? W.goal(`<b>${gl}</b>`, g.progress) : `<span class="wi-rows">${tl.length ? W.line('Recovery', rest) : rows[1]}</span>`) }; }
  },
  intensity: {
    title: 'Intensity', size: 's', desc: 'How hard each training day was', opts: [[30, '30d'], [90, '90d'], [365, '1y']],
    card: z => { const L = sessIn(30).filter(s => s.endedAt), iv = s => S.A.sess.get(s.id)?.int || 0, v = L.slice(0, z === 's' ? 13 : 16).map(iv).reverse();
      const by = [['Max effort', 88, 1e9], ['Hard', 75, 88], ['Moderate', 60, 75], ['Easy', .001, 60]].map(([k, lo, hi]) => [k, L.filter(s => iv(s) >= lo && iv(s) < hi).length]).filter(x => x[1]).slice(0, 3);
      return { r: '30 days', h: W.std(z, { f: W.fig(L.length ? Math.round(avgInt(L)) : '–'), c: L.length ? `${{ MAX: 'Max effort', HARD: 'Hard', MOD: 'Moderate', EASY: 'Easy' }[tierShort(avgInt(L))] || 'Easy'} on average, <b>${plural(L.length, 'session').replace(' ', '&nbsp;')}</b>` : 'Finish a session to see how hard it was',
        sv: () => W.bars(v, 100, W.effort), rows: by.length ? by : [['Sessions', 0]] }) }; },
    full: d => {
      const L = sessIn(d), done = L.filter(s => s.endedAt), iv = s => S.A.sess.get(s.id)?.int || 0;
      const tiers = [['Max effort', 88, 1e9], ['Hard', 75, 88], ['Moderate', 60, 75], ['Easy', 0.001, 60]].map(([k, lo, hi]) => [k, done.filter(s => iv(s) >= lo && iv(s) < hi).length]).filter(t => t[1]);
      const top = [...done].sort((a, b) => iv(b) - iv(a)).slice(0, 5);
      return `<section class="card">${chartDays(d)}</section>` + kvs([['Average', Math.round(avgInt(L))], ['Sessions', L.length], ['Hardest', top.length ? Math.round(iv(top[0])) : '–'], ['Records', L.reduce((x, s) => x + (S.A.sess.get(s.id)?.prs.length || 0), 0)]])
        + wSect('By effort', hbars(tiers) || nothing('No finished sessions in this range.')) + wSect('Hardest sessions', top.length ? `<div class="list">${top.map(rowSession).join('')}</div>` : nothing('Nothing logged in this range yet.'));
    }
  },
  consistency: {
    title: 'Consistency', desc: 'Training days against your weekly target', opts: [[18, '18w'], [52, '52w']],
    card: z => { const C = consistency(), T = tierNow(), tgt = C.target, wc = weekCounts(), cw = weekStart(Date.now()), f = W.fig(C.streak, C.streak === 1 ? 'week' : 'weeks'), c = C.streak ? 'on target in a row' : `${C.thisWeek} of ${tgt} this week`;
      if (z === 's') return { h: f + W.box(W.weeks(Array.from({ length: 10 }, (_, i) => [wc.get(shiftWeek(cw, i - 9)) || 0, tgt])), 'mid') };
      const wk = 18, from = shiftWeek(cw, 1 - wk), ctx = { di: dayIntensity(), tk: dayKey(Date.now()), now: Date.now(), until: 0, rd: new Set(S.profile.restDays || []), open: FINE.matches };
      const map = `<span class="wi-ht heat" aria-label="Training days, last ${wk} weeks">${heatCells(from, wk, ctx)}</span>`, h = { r: T ? tierName(T.tier) : `${tgt} a week` };
      if (z === 'm') return { ...h, h: W.two(f + W.cap(c), W.box(map)) };
      /* each month under the week it starts in */
      const mo = []; for (let i = 0; i < wk; i++) { const t = shiftWeek(from, i), d = new Date(t); if (d.getDate() <= 7 && i < wk - 1) mo.push(`<span style="grid-column:${i + 1}/span 3">${MONTHS[d.getMonth()].slice(0, 3)}</span>`); }
      return { ...h, h: W.top(f, c) + map + `<span class="wi-mo">${mo.join('')}</span>` + W.list([W.line('Score', C.score == null ? '–' : Math.round(C.score), 'last 8 weeks'), W.line('Best run', plural(bestStreak(), 'week'))]) }; },
    /* the map ends this week, or in a month picked with Ending (S.cEnd): then what's counted is those weeks, and
       the score and streak, which are about now, say so */
    end: true,
    full: w => {
      const C = consistency(), m = weekCounts(), endT = S.cEnd ? nextMonth(S.cEnd) - 864e5 : Date.now(), cw = weekStart(endT), t0 = shiftWeek(cw, -(w - 1));
      let hit = 0, run = 0, best = 0;
      for (let i = w - 1; i >= 0; i--) { if ((m.get(shiftWeek(cw, -i)) || 0) >= C.target) { hit++; run++; best = Math.max(best, run); } else run = 0; }
      const span = `<div class="card-h"><span class="lbl">${monYr(t0)} – ${S.cEnd ? monYr(endT) : 'now'}</span></div>`;
      if (!S.cEnd) return tierCard() + `<section class="card">${span}${heatWeeks(w)}${heatKey}</section>`
        + kvs([['Score', C.score == null ? '–' : Math.round(C.score)], ['This week', `${C.thisWeek}/${C.target}`], ['Streak', plural(C.streak, 'wk')], ['Best streak', plural(bestStreak(), 'wk')], ['Weeks on target', `${hit}/${w}`], ['Rest days', restIn(w * 7)]])
        + `<p class="muted wf-note">Your weekly target is in Settings. A week at or above target scores 100; the score averages your last 8 full weeks.</p>`;
      const t1 = Math.min(shiftWeek(cw, 1), nextMonth(S.cEnd)), n = sorted().filter(s => s.items.length && s.startedAt >= t0 && s.startedAt < t1).length;
      const rest = (S.profile.restDays || []).filter(k => { const t = dayStart(k); return t >= t0 && t < t1; }).length;
      return `<section class="card">${span}${heatWeeks(w, endT)}${heatKey}</section>`
        + kvs([['Weeks on target', `${hit}/${w}`], ['Sessions', n], ['Rest days', rest], ['Best streak in it', plural(best, 'wk')], ['Score · now', C.score == null ? '–' : Math.round(C.score)], ['Streak · now', plural(C.streak, 'wk')]])
        + `<p class="muted wf-note">${plural(w, 'week')} ending ${MONTHS[new Date(endT).getMonth()]} ${new Date(endT).getFullYear()}. Score and streak are about now: the score averages your last 8 full weeks.</p>`;
    }
  },
  recent: {
    title: 'Recent sessions', desc: 'Your latest workouts', link: 'history',
    card: z => { const L = sorted().filter(s => s.items.length), num = s => { const a = S.A.sess.get(s.id); return !s.endedAt ? 'Live' : a && a.int ? Math.round(a.int) : a && a.ct ? `${Math.round(a.ct / 60)}<small>min</small>` : '–'; }, day = s => fmtDay(s.startedAt);
      if (!L.length) return { h: W.box(W.cap('<b>No sessions yet.</b> Tap + to start your first.')) };
      if (z === 's') { const s = L[0]; return { h: W.fig(esc(sessName(s))) + W.box(W.meter(S.A.sess.get(s.id)?.int || 0, 'big') + W.cap(`<b>${num(s)}</b>, ${day(s)}`), 'gap') }; }
      const n = z === 'l' ? 7 : 3, rows = L.slice(0, n).map(s => { const a = S.A.sess.get(s.id); return W.line(esc(sessName(s)), num(s), `<small>${day(s)}</small>${a && a.prs.length ? '<small class="up">PR</small>' : ''}${W.meter(a?.int || 0)}`, ` data-act="open" data-id="${s.id}"`); });
      return { r: 'Logbook', h: W.list(rows) }; }
  },
  volume: {
    title: 'Volume', size: 's', desc: 'Weight × reps, week by week', opts: [[8, '8w'], [26, '26w'], [52, '52w']],
    card: z => { const n = z === 'l' ? 12 : 8, v = weeklyVol(n), now = v[n - 1].v, last = v[n - 2].v, vals = v.map(d => d.v), best = Math.max(...vals), [a, u] = fmtVol(now).split(' ');
      const nb = t => t.replace(' ', '&nbsp;');
      return { r: `${n} weeks`, h: W.std(z, { f: best ? W.fig(a, u || '') : W.fig('–'), c: last ? `so far, <b>${nb(fmtVol(last))}</b> last&nbsp;week` : best ? 'lifted so far this week' : 'Your weekly total shows here',
        sv: () => W.bars(vals), rows: [['Best week', best ? fmtVol(best) : '–'], [`${n}-week total`, fmtVol(vals.reduce((x, y) => x + y, 0))], ['Sessions', v.reduce((x, d) => x + d.n, 0)]] }) }; },
    full: w => {
      const v = weeklyVol(w), tot = v.reduce((x, d) => x + d.v, 0), best = v.reduce((b, d) => d.v > b.v ? d : b, v[0]), act = v.filter(d => d.v).length;
      return `<section class="card">${volBars(w)}</section>` + kvs([['Total', fmtVol(tot)], ['Per active week', fmtVol(act ? tot / act : 0)], ['Best week', best.v ? fmtVol(best.v) : '–'], ['Sessions', v.reduce((x, d) => x + d.n, 0)]])
        + wSect('Top exercises by volume', hbars(exVolIn(w * 7).slice(0, 10), fmtVol) || nothing('No volume logged in this range.'));
    }
  },
  muscles: {
    title: 'Muscle focus', desc: 'Working sets per muscle group', opts: [[7, '7d'], [30, '30d'], [90, '90d']],
    card: z => { const r = muscleSets(30).map(([k, n]) => [esc(k), n]);
      if (!r.length) return { r: '30 days', h: W.box(W.cap('Log a session to see which muscles you train most.')) };
      if (z === 's') return { h: W.fig(r[0][0]) + W.box(W.share(r.slice(0, 6).map(x => x[1])) + W.cap(`<b>${plural(r[0][1], 'set')}</b> in 30 days`), 'gap') };
      return { r: 'Sets, 30 days', h: W.hbars(r.slice(0, z === 'l' ? 7 : 5)) }; },
    full: d => { const r = muscleSets(d), tot = r.reduce((x, y) => x + y[1], 0); return kvs([['Working sets', tot], ['Groups trained', r.length], ['Most trained', r.length ? esc(r[0][0]) : '–']]) + wSect('Sets per muscle group', hbars(r) || nothing('No sets logged in this range.')); }
  },
  prs: {
    title: 'Records', desc: 'Weight and rep PRs', opts: [[30, '30d'], [90, '90d'], [0, 'All']],
    card: z => { const n = prEvents(30).length, seen = new Set(), e = prEvents(0).filter(p => !seen.has(p.exId) && seen.add(p.exId)), p = e[0], bw = p && exOf(p.exId)?.kind === 'bw' && !p.w, nm = p && esc(exName(p.exId) || 'Exercise');
      if (!p) return { r: '30 days', h: W.box(W.cap('Beat a previous best and it lands here.')) };
      /* the bar as it was loaded, or for a lift with no weight, how it got there */
      const pic = () => { const u = unit(), side = bw ? [] : platesFor(Math.round(toU(p.w) * 100) / 100, BARS[u][0], PLATES[u]).side; if (side.length) return W.barbell(side, PLATES[u][0]);
        const pts = S.A.ex.get(p.exId)?.pts.slice(-8).map(x => x.v) || []; return W.curve(pts.length > 1 ? W.points(pts) : []); };
      return { r: `${n} in 30 days`, h: W.std(z, { f: bw ? W.fig(p.r, 'reps') : W.fig(fmtW(p.w), unit()), c: `${nm}${bw ? '' : `&nbsp;×&nbsp;${p.r}`}, <b>${fmtDay(p.t).replace(' ', '&nbsp;')}</b>`, sv: pic,
        rows: e.slice(1, 4).map(x => [esc(exName(x.exId) || 'Exercise'), prSet(x), fmtDay(x.t), ` data-act="open" data-id="${x.sid}"`]) }) }; },
    full: d => { const e = prEvents(d); return kvs([['Records', e.length], ['Exercises', new Set(e.map(x => x.exId)).size]]) + wSect('All records', e.length ? `<div class="list">${e.map(prRow).join('')}</div>` : nothing('No records in this range yet.')); }
  },
  lifts: {
    title: 'Top lifts', desc: 'Your 1RM on the lifts you train most',
    card: z => { const t = topLifts(), pts = x => x.e.pts.slice(-8).map(q => q.v), n1 = x => fmtW(roundW(x.orm));
      if (!t.length) return { r: `1RM, ${unit()}`, h: W.box(W.cap('Your best lifts show up after your first session.')) };
      if (z === 's') return { h: W.fig(n1(t[0]), unit()) + W.box(W.curve(pts(t[0]).length > 1 ? W.points(pts(t[0])) : []) + W.cap(`${esc(exName(t[0].k))} 1RM`), 'gap') };
      return { r: `1RM, ${unit()}`, h: W.list(t.slice(0, z === 'l' ? 7 : 3).map(x => W.line(esc(exName(x.k)), n1(x), W.spark(pts(x)), ` data-act="open-ex" data-id="${x.ex.id}"`))) }; },
    full: () => { const t = topLifts(); return wSect('Every exercise you’ve logged', t.length ? `<div class="list">${t.map(liftRow).join('')}</div>` : nothing('Nothing logged yet.')); }
  },
  week: {
    title: 'This week', desc: 'Sessions so far and the lifts that went up',
    card: z => { const w = thisWeek(), tgt = S.profile.target || 3, g = w.gains[0], from = weekStart(Date.now()), tk = dayKey(Date.now()), rd = new Set(S.profile.restDays || []), nx = nextSplitDay(), done = new Map(), run = activeSession();
      for (const s of sorted()) if (s.startedAt >= from && logged(s)) done.set(dayKey(s.startedAt), s);
      const day = new Date(from), ds = []; day.setHours(12, 0, 0, 0); const todo = nx && !isRestToday() && !done.has(tk) ? nx.sp.days[nx.i].type || dayLabel(nx.sp.days, nx.i) : '';
      for (let i = 0; i < 7; i++, day.setDate(day.getDate() + 1)) { const k = dayKey(day), s = done.get(k), rest = rd.has(k), now = k === tk ? ' n' : '';
        ds.push([DAYS[day.getDay()][0], s ? ICON.check : rest ? ICON.moon : day.getDate(), s ? esc(sessName(s)) : rest ? 'Rest' : now ? esc(todo) : '', (s ? 'd' : rest ? 'r' : '') + now]); }
      const today = done.has(tk) ? '<b>Trained</b> today' : isRestToday() ? '<b>Rest</b> today' : run ? '<b>In progress</b>' : todo ? `<b>${esc(todo)}</b> today` : `${plural(Math.max(0, tgt - w.count), 'session')} to go`;
      const h = { r: `${w.count} of ${tgt}` };
      if (z === 's') return { h: W.fig(w.count, `of ${tgt}`) + W.box(W.dots(ds.map(d => d[3])) + W.cap(today), 'mid') };
      if (z === 'm') return { ...h, h: W.box(W.days(ds)) };
      const rows = [...done.values()].slice(0, 3).reverse().map(s => { const a = S.A.sess.get(s.id); return W.line(esc(sessName(s)), a?.int ? Math.round(a.int) : '–', `<small>${dayName(s.startedAt)}</small>${W.meter(a?.int || 0)}`, ` data-act="open" data-id="${s.id}"`); });
      if (todo) rows.push(W.line(esc(todo), plural(nx.sp.days[nx.i].exercises.length, 'lift'), '<small class="up">Today</small>'));
      return { ...h, h: `<span class="wi-dl">${W.days(ds)}</span>` + W.list(rows.length ? rows : [W.line('Nothing logged yet', '')]) + W.cap(g ? `<b>${esc(exName(g.exId) || 'A lift')}</b> is up ${fmtW(g.by)} ${unit()} this week.` : w.lastVol ? `<b>${volDelta(w)}</b> volume against last week so far.` : 'Beat a recent top weight and it shows up here.') }; },
    full: () => { const W = thisWeek(), from = weekStart(Date.now()), list = sorted().filter(s => s.items.length && s.startedAt >= from);
      return kvs([['Sessions', `${W.count}/${S.profile.target || 3}`], ['Volume', W.vol ? fmtVol(W.vol) : '–'], ['vs last week', volDelta(W)], ['Lifts up', W.gains.length]])
        + wSect('Lifts that went up', W.gains.length ? `<div class="wk-gs">${W.gains.map(x => `<div class="wk-g"><span>${esc(exName(x.exId) || 'Exercise')}</span><span class="muted">${fmtW(x.from)} → ${fmtW(x.to)}</span><b>+${fmtW(x.by)} ${unit()}</b></div>`).join('')}</div>` : nothing('Compared with your best in the four weeks before. Nothing has gone up yet this week.'))
        + wSect('Sessions this week', list.length ? `<div class="list">${list.map(rowSession).join('')}</div>` : nothing('Nothing logged yet this week.')); }
  },
  month: {
    title: 'This month', size: 's', desc: 'Your lifts, sessions and volume against last month', opts: [['this', 'This month'], ['last', 'Last month']],
    card: z => { const M = monthAt(), was = monName(M.prevFrom), r = z === 's' ? '' : `vs ${was}`, up = M.lifts.slice(0, 3).map(l => [esc(exName(l.exId) || 'Exercise'), pctTxt(l.pct)]);
      if (M.strength == null) { const v = weeklyVol(8).map(d => d.v); return { t: monName(M.from), r, h: W.std(z, { f: M.volPct != null ? W.fig(pctTxt(M.volPct)) : W.fig(M.count, M.count === 1 ? 'session' : 'sessions'), c: M.volPct != null ? `volume on the same days of ${was}` : M.count ? `so far in ${monName(M.from)}` : `The first in ${monName(M.from)} starts the count`, sv: () => W.bars(v), rows: [['Sessions', M.count], ['Records', M.prs]] }) }; }
      return { t: monName(M.from), r, h: W.std(z, { f: W.fig(pctTxt(M.strength)), c: M.strength >= .5 ? `stronger than ${was}` : M.strength > -.5 ? `as strong as ${was}` : `on ${was}, a lighter month`, sv: () => { const [p, old] = strengthLine(M); return W.curve(p, old); }, rows: up }) }; },
    full: which => { const M = monthAt(which), was = monName(M.prevFrom);
      return `<section class="card mo-hero"><span class="lbl">${monthTitle(M)}</span><div class="mo-line">${monthLine(M)}</div></section>`
        + kvs([['Sessions', `${M.count}`], [M.done ? `In ${was}` : `By now in ${was}`, M.done ? M.prevCount : M.prevSame], ['Volume', M.volPct == null ? '–' : pctTxt(M.volPct)], ['Records', M.prs]])
        + wSect(`Lifts against ${was} · est. 1RM ${unit()}`, M.lifts.length ? `<div class="wk-gs">${M.lifts.map(liftLine).join('')}</div>` : nothing(`Train a lift you also did in ${was} and it’s compared here.`))
        + `<p class="muted wf-note">Stronger compares each lift’s best estimated one-rep max this month with its best in ${was}, averaged over the ${plural(M.lifts.length, 'lift')} you trained in both. Sessions and volume are counted against the same days of ${was}${M.done ? ' (the whole month, now it’s over)' : ''}. Warm-ups and numbers flagged as likely typos are left out.</p>`; }
  },
  bw: {
    title: 'Bodyweight', size: 's', desc: 'Your weight over time', opts: [[90, '90d'], [30, '30d'], [365, '1y'], [0, 'All']],
    card: z => { const log = S.profile.bwLog, p = bwSeries(log, 90), ch = bwChange(log, 90);
      return { r: '90 days', h: W.std(z, { f: W.fig(fmtW(bwNow()), unit()), c: ch == null ? 'Log it again to start a trend' : ch === 0 ? 'the same as 90&nbsp;days ago' : `${ch > 0 ? 'up' : 'down'} <b>${fmtW(Math.abs(ch))}&nbsp;${unit()}</b> in 90&nbsp;days`,
        sv: () => W.curve(p.length > 1 ? W.points(p.map(x => x.kg), p.map(x => x.t)) : []), rows: [['30 days', bwDelta(bwChange(log, 30))], ['90 days', bwDelta(ch)], ['Entries', (log || []).length]] }) }; },
    full: d => { const pts = bwSeries(S.profile.bwLog, d), ks = pts.map(p => p.kg), log = [...(S.profile.bwLog || [])].reverse();
      return `<form id="f-bw" class="bw-log" novalidate><label>Today’s weight<span class="unitin"><input class="field" name="bw" inputmode="decimal" placeholder="${fmtW(bwNow())}" aria-label="Today’s weight"><span class="lbl">${unit()}</span></span></label><button class="btn" type="submit">Log</button></form>`
        + `<section class="card">${bwChart(d)}</section>`
        + kvs([['Now', `${fmtW(bwNow())} ${unit()}`], ['Change', bwDelta(bwChange(S.profile.bwLog, d))], ['Lowest', ks.length ? `${fmtW(Math.min(...ks))} ${unit()}` : '–'], ['Highest', ks.length ? `${fmtW(Math.max(...ks))} ${unit()}` : '–']])
        + wSect('Entries', log.length ? `<div class="bw-list">${log.slice(0, 30).map(e => `<div class="bw-e"><span>${esc(fmtDate(new Date(e.d + 'T12:00').getTime()))}</span><b>${fmtW(e.kg)} ${unit()}</b><button class="iconbtn sm" data-act="bw-del" data-d="${e.d}" aria-label="Delete ${esc(e.d)}">${ICON.x}</button></div>`).join('')}</div>` : nothing('No entries yet. Log your weight above.')); }
  },
  plan: {
    title: 'Your week', desc: 'The split you’re following',
    card: z => { const nx = nextSplitDay(); if (!nx) return { h: W.box(W.cap('<b>No split yet.</b> Plan one in Splits and your days show here.')) };
      const D = nx.sp.days, d = D[nx.i], n = z === 'l' ? 6 : 3, dn = new Set(doneToday().filter(s => s.splitId === nx.sp.id).map(s => s.splitDay)), of = D.length > n ? Math.min(nx.i, D.length - n) : 0;
      if (z === 's') return { t: 'Next up', h: W.fig(esc(d.type || 'Training')) + W.box(W.cap(`${esc(nx.sp.name)}, ${dayLabel(D, nx.i)}`)) };
      return { r: esc(nx.sp.name), h: W.list(D.slice(of, of + n).map((x, j) => { const i = of + j, rest = isRestDay(x);
        return W.line(rest ? 'Rest' : esc(x.type || 'Training'), rest ? '' : plural(x.exercises.length, 'lift'), `<small>${dayLabel(D, i)}</small>${i === nx.i ? '<small class="up">Next</small>' : dn.has(i) ? '<small>Done</small>' : ''}`); })) }; },
    full: () => { const nx = nextSplitDay(); if (!nx) return nothing('No split yet. Plan one in the Splits tab.'); return planDays(nx) + `<div class="wf-actions"><button class="btn line" data-act="open-split" data-id="${nx.sp.id}">${roll('Open split')}</button><button class="btn" data-act="start-day" data-sp="${nx.sp.id}" data-day="${nx.i}">${roll('Start ' + dayLabel(nx.sp.days, nx.i))}</button></div>`; }
  }
};

/* edit Home: hold a widget there, or from its button, Settings or the dock's Home menu */
function editHome() { if (S.view !== 'today') go('today'); scrollTo(0, 0); HE.edit(true); }

/* a session row with its actions: on a phone, swipe it left for Edit and Delete; on a computer they show beside
   the row while it's hovered */
const rowDel = (s, act = 'open') => { const name = `${esc(sessName(s))}, ${fmtDate(s.startedAt)}`;
  return `<div class="rsw" data-sw="${s.id}">${rowDay(s, act)}<div class="rsw-acts"><button class="rsw-edit" data-act="row-edit" data-id="${s.id}" aria-label="Edit ${name}" title="Edit session">${ICON.pen}</button><button class="rsw-del" data-act="row-del" data-id="${s.id}" aria-label="Delete ${name}" title="Delete session">${ICON.trash}</button></div></div>`; };
/* sets and volume, cardio minutes, or both */
const sessSum = a => [a.sets || !a.ct ? `${plural(a.sets, 'set')} · ${fmtVol(a.vol)}` : '', a.ct ? `${fmtMin(a.ct)} cardio${a.cd && !a.sets ? ` · ${fmtKm(a.cd)}` : ''}` : ''].filter(Boolean).join(' · ');
const fmtKm = m => `${fmtDist(m, unit() === 'lb' ? 'mi' : 'km')} ${unit() === 'lb' ? 'mi' : 'km'}`;
/* a session in a list, its date in the line under its name */
function rowSession(s) {
  const a = S.A.sess.get(s.id) || { ex: 0, sets: 0, vol: 0, prs: [], int: 0 };
  return `<button class="row" data-act="open" data-id="${s.id}"><span class="row-m"><span class="t">${esc(sessName(s))}${dlTag(s)}</span><span class="sub">${fmtDate(s.startedAt)} · ${sessSum(a)}${a.prs.length ? ` · <em class="pr">${a.prs.length} PR</em>` : ''}</span></span>
  <span class="row-r"><span class="d">${!a.int && a.ct ? Math.round(a.ct / 60) : Math.round(a.int)}</span><span class="ichip${s.endedAt ? (a.int >= 75 ? ' hot' : '') : ' hot'}">${s.endedAt ? (!a.int && a.ct ? 'MIN' : tierShort(a.int)) : 'LIVE'}</span></span></button>`;
}
/* a session in the Logbook: its day at the left, so a week reads down the page, its sets as small bars at the right, and
   the best of what it beat under its name */
function rowDay(s, act = 'open') {
  const a = S.A.sess.get(s.id) || { ex: 0, sets: 0, vol: 0, prs: [], int: 0 }, d = new Date(s.startedAt), pr = bestsOf(s.id);
  return `<button class="row row-w" data-act="${act}" data-id="${s.id}"><span class="rw-d"><small>${DAYS[d.getDay()].slice(0, 3)}</small><b>${d.getDate()}</b></span><span class="row-m"><span class="t">${esc(sessName(s))}${dlTag(s)}</span><span class="sub">${sessSum(a)}</span></span>${s.endedAt ? setBars(s) : '<span class="ichip hot">LIVE</span>'}${pr.length ? `<span class="rw-pr"><span class="sr">New best: </span><i aria-hidden="true">↑</i> ${esc(exName(pr[0].exId) || 'Exercise')} ${prSet(pr[0])}</span>` : ''}</button>`;
}
/* what each session beat, one per exercise, the biggest kind first */
const BESTS = { k: null, m: null };
function bestsOf(id) {
  if (BESTS.k !== S.A) { const m = new Map(); for (const p of bestPerSession(S.A.rec.events)) { if (!m.has(p.sid)) m.set(p.sid, []); m.get(p.sid).push(p); } for (const l of m.values()) l.sort((a, b) => PR_RANK[b.kind] - PR_RANK[a.kind]); BESTS.k = S.A; BESTS.m = m; }
  return BESTS.m.get(id) || [];
}
const volOf = s => S.A.sess.get(s.id)?.vol || 0;
/* a session's sets as bars: as tall as the weight times the reps, a gap before each next exercise, a record in the
   accent. A long session's bars are thinner, so they never crowd its name. Two paths, however many sets there are */
function setBars(s) {
  const H = 34, W = 116, G = s.items.map(it => { const ex = exOf(it.exId); return isCardio(ex) ? [] : it.sets.filter(counted).map(st => ({ v: loadOf(st, ex) * (+st.r || 0), pr: S.A.rec.bySet.has(st.id) })); }).filter(g => g.length);
  const n = G.reduce((k, g) => k + g.length, 0); if (!n) return '';
  const full = n * 6 + (G.length - 1) * 3 - 2, k = Math.min(1, W / full), bw = Math.max(1.6, 4 * k), mx = Math.max(1, ...G.flat().map(b => b.v)); let x = bw / 2, a = '', b = '';
  G.forEach((g, i) => { if (i) x += 3 * k; for (const y of g) { const h = Math.max(bw, y.v / mx * H), p = `M${x.toFixed(1)} ${(H - bw / 2).toFixed(1)}V${(H - h + bw / 2 - .01).toFixed(1)}`; if (y.pr) b += p; else a += p; x += 6 * k; } });
  const w = Math.ceil(full * k + bw - 4 * k); return `<svg class="sb" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" stroke-width="${bw.toFixed(1)}" aria-hidden="true"><path d="${a}"/>${b ? `<path class="pr" d="${b}"/>` : ''}</svg>`;
}

/* ---------- Session ---------- */
function vSession() {
  if (liveOn(cur())) return vLive(cur());
  const s = cur(), a = S.A.sess.get(s.id), live = !s.endedAt, groups = groupsOf(s), gmap = new Map(), ro = locked(s), ed = editing(s);
  for (const g of groups) for (const x of g.m) gmap.set(x.st.id, g);
  const sp = splitOf(s.splitId);
  return `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button>
    <input class="s-name" data-f="sname" value="${esc(s.name || '')}" placeholder="${esc(sessName({ ...s, name: null }))}" aria-label="Session name" maxlength="80"${ro ? ' readonly' : ''}>
    ${ro && S.lbCtx === s.id ? `<button class="btn line sm s-edit" data-act="sess-edit">${ICON.pen}Edit</button>` : ''}
    <button class="iconbtn" data-act="sess-menu" aria-label="Session options">${ICON.dots}</button></header>
  <div class="s-meta lbl rv"><span>${live ? `<i class="live-d" aria-hidden="true"></i>${sp ? `${dayLabel(sp.days, s.splitDay ?? 0)} · ${esc(sp.name)}` : fmtDate(s.startedAt)}<span class="sr"> · live</span>`
      : `${fmtDate(s.startedAt)} · ${fmtTime(s.startedAt)}${sp ? ` · ${esc(sp.name)} · ${dayLabel(sp.days, s.splitDay ?? 0)}` : ''} · ${ed ? '<b class="ed-tag">editing</b>' : 'completed'}`}</span>${dlTag(s)}${ro ? '' : sNow(s, a, live)}</div>${sessCoachBand(s)}
  ${ro ? `<section class="s-hero rv"><div class="lbl">Session intensity · <span class="tier" id="stier">${tierText(a)}</span></div>
    <div class="s-int"><div class="bignum" id="sint">${big(intNum(a))}</div>${meterHTML(a.int)}</div></section>
  <div class="wave rv" id="wave"${waveOn(s) ? '' : ' hidden'}>${wave(s)}</div>
  <div class="strip rv" id="strip">${stripHTML(a)}</div>${finCard(s)}` : ''}
  <div class="items" data-ro-list="items">${s.items.map(it => isCardio(exOf(it.exId)) ? cardioCard(it) : exCard(it, gmap)).join('') || `<div class="empty rv"><b>No exercises yet.</b>${ro ? '' : 'Tap + below to add one from your library.'}</div>`}</div>
  <div class="groups" id="gsum">${groupsHTML(groups)}</div>
  <textarea class="notes rv" data-f="notes" placeholder="${ro ? 'No notes' : 'Notes: how it felt, sleep, anything worth remembering'}" maxlength="4000"${ro ? ' readonly' : ''}>${esc(s.notes || '')}</textarea>
  ${live || ed ? '' : `<div class="done-bar rv"><button class="btn" data-act="repeat" data-id="${s.id}">${roll('Repeat this session')}</button><button class="btn ghost" data-act="sess-edit">${ICON.pen}${roll('Edit')}</button></div>`}
  ${transport(s)}`;
}
/* A live session leads with its sets: its intensity, tier and set-by-set chart share the line under its name, and the
   bar at the foot has the totals. A finished one opens on the big number. Before the first working set there's a dash, not a zero
   and an empty chart. */
const intNum = a => a.int ? Math.round(a.int) : '–';
const sNow = (s, a, live) => `<section class="s-now" aria-label="Session intensity"><div class="wave" id="wave"${waveOn(s) ? '' : ' hidden'}>${wave(s)}</div><div class="bignum" id="sint">${big(intNum(a))}</div><div class="s-now-t"><span class="sr">Intensity</span><div class="tier" id="stier">${tierText(a, live)}</div></div></section>`;
/* the chart of a session being lifted has a shape to show from its third set */
const waveOn = s => s.items.reduce((n, it) => n + it.sets.filter(st => (S.A.set.get(st.id) || 0) > 0 || (+st.t > 0 && st.e)).length, 0) >= (locked(s) ? 1 : 3);
const tierText = (a, live = false) => `${!a.int && a.ct ? 'Cardio' : !a.int && live ? 'No sets yet' : tier(a.int)}${a.prs.length && (a.int || a.ct || !live) ? ` · <em class="pr">${a.prs.length} PR</em>` : ''}${a.calib ? ' · calibrating' : ''}`;
const stripHTML = a => `${a.sets || !a.ct ? `<span><b>${fmtVol(a.vol)}</b></span><span><b>${a.sets}</b> set${a.sets === 1 ? '' : 's'}</span>` : ''}${a.ct ? `<span><b>${fmtMin(a.ct)}</b> cardio</span>` : ''}<span><b>${a.ex}</b> exercise${a.ex === 1 ? '' : 's'}</span>${a.prs.length ? `<span class="pr">${a.prs.length} record${a.prs.length === 1 ? '' : 's'}</span>` : ''}`;
/* set by set: one bar per set, its height the set's intensity, grouped by exercise with a gap between. A live session
   shows each set still to do as a dot in its exercise's group, so the strip reads as how far through you are; a
   finished one shows only the sets done. */
function wave(s) {
  const live = !s.endedAt, H = 54, parts = []; let x = 0, g = 0;
  for (const it of s.items) {
    const bars = it.sets.map(st => ({ p: S.A.set.get(st.id) || (+st.t > 0 && st.e ? effortInt(st.e) : 0), d: st.done || !live })).filter(b => b.p || live);
    if (!bars.length) continue;
    if (g++) x += 9;
    for (const b of bars) {
      if (b.p) { const h = Math.max(3, Math.min(100, b.p) / 100 * (H - 4)); parts.push(`<rect class="wb${b.d ? '' : ' o'}" x="${x + 1.5}" y="${(H - h) / 2}" width="3" height="${h}" rx="1.5"/>`); }
      else parts.push(`<rect class="tk" x="${x + 2}" y="${H / 2 - 1}" width="2" height="2" rx="1"/>`);
      x += 6;
    }
  }
  return `<div class="lbl">Set by set · ${plural(g, 'exercise')}</div><svg viewBox="0 0 ${Math.max(x, 1)} ${H}" preserveAspectRatio="xMinYMid meet" aria-label="Set intensity, in order, by exercise">${parts.join('')}</svg>`;
}
/* the handle to drag an exercise to a new place: a live session, or one being edited, outside linking */
const gripFor = () => { const s = cur(); return s && !locked(s) && !S.link ? '<span class="grip" data-grip aria-hidden="true" title="Drag to reorder"></span>' : ''; };
/* ---------- tags and the setup note, on an exercise's card ----------
   The tags line shows the exercise's tags in this session; tapping it opens the tags sheet. With none, there is no
   line: the exercise's menu (its ⋯, or holding its name) offers Tags and Setup note, so the card stays about the sets.
   Tags are labels (the machine, the grip, a belt): they help you find sessions again and never change the numbers. The
   setup note (seat, grip) is the exercise's own and shows under the line. */
const tagHint = ex => ex.kind === 'w' ? 'machine, belt, grip' : isCardio(ex) ? 'treadmill, outdoors' : 'grip, paused, rings';
const tagChips = it => itemTags(it).map(t => `<span class="tc">${esc(t)}</span>`).join('');
function tagLine(ex, it) {
  if (!ex || !ex.id || !it) return '';
  const s = cur(), ls = itemTags(it); if (!ls.length) return '';
  if (!s || locked(s)) return `<div class="tline ro">${tagChips(it)}</div>`;
  return `<button class="tline tl-main" data-act="tags" data-id="${ex.id}" data-item="${it.id}" aria-label="Tags: ${esc(ls.join(', '))}. Change">${tagChips(it)}</button>`;
}
/* a session's sets on one line, the same weight said once: "67.5 × 6, 6, 5 · 70 × 3" */
function setRun(sets) {
  const g = [];
  for (const st of sets) { const w = fmtW(+st.w || 0), l = g.at(-1); if (l && l.w === w) l.r.push(st.r); else g.push({ w, r: [st.r] }); }
  return g.map(x => `<span class="hs-g"><b>${x.w}</b> <i>×</i> ${x.r.join('<i>,</i> ')}</span>`).join('<i class="hs-d"> · </i>');
}
/* the setup note: it stays with the exercise and shows on its card in every session */
function noteLine(ex, page = false) {
  if (!ex || !ex.id) return '';
  if (ex.note) return `<button class="ex-note" data-act="ex-note" data-id="${ex.id}" aria-label="Edit the setup note for ${esc(ex.name)}">${ICON.pen}<span><b>Your setup</b> · ${esc(ex.note)}</span></button>`;
  return page ? `<button class="ex-note-add" data-act="ex-note" data-id="${ex.id}">${ICON.pen}Add a setup note</button>` : '';
}
function noteSheet(id) {
  const ex = exOf(id); if (!ex) return;
  openSheet(`<div class="sh-h"><h3>${esc(ex.name)} setup</h3>${xBtn()}</div>
    <div class="nt-w"><textarea class="field note-f" id="nt-v" maxlength="200" rows="2" placeholder="Seat height, grip, anything to remember">${esc(ex.note || '')}</textarea>
    <div class="nt-b">${ex.note ? `<button class="btn line sm" id="nt-del">${roll('Remove')}</button>` : ''}<button class="btn sm" id="nt-save">${roll('Save')}</button></div></div>`, r => {
    const save = v => { ex.note = v.trim().slice(0, 200); queue('x:' + ex.id, 0); closeSheet(); render(false); toast(ex.note ? 'Setup note saved' : 'Setup note removed'); };
    r.querySelector('#nt-save').onclick = () => save(r.querySelector('#nt-v').value);
    r.querySelector('#nt-del')?.addEventListener('click', () => save(''));
    const t = r.querySelector('#nt-v'); setTimeout(() => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 60);
  });
}
/* ---------- the tags sheet ----------
   From a card: this exercise's tags as chips to tap on or off, a new one, and ideas (tags from your other exercises,
   then a few that fit the exercise). Changes apply as you tap. Edit tags renames a tag everywhere, or takes it off
   this exercise's sessions. From the exercise page it opens on Edit tags. */
const TAG_IDEAS = [[/cable|pushdown|push-down|pulldown|pull-down|crossover|face pull|pull-through/i, ['Cable stack', 'Rope', 'Straight bar', 'V-bar']],
  [/smith/i, ['Smith machine', 'Belt']], [/leg press|hack|pendulum/i, ['Plate-loaded', 'Selectorized', 'Feet high']],
  [/squat|deadlift|lunge/i, ['Belt', 'Paused', 'Straps', 'Smith machine']], [/press|row|fly|curl|extension|raise|pec|deck/i, ['Plate-loaded', 'Selectorized', 'Hammer Strength', 'Paused']]];
const IDEAS_BY_KIND = { w: ['Belt', 'Paused', 'Wide grip', 'Close grip', 'Slow negatives'], bw: ['Wide grip', 'Chin-up grip', 'Paused', 'Rings', 'Weighted vest'], c: ['Treadmill', 'Outdoors', 'Intervals'] };
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function tagsSheet(exId, itemId = null, o = {}) {
  const ex = exOf(exId); if (!ex) return;
  const s = itemId && cur(), it = s && !locked(s) ? s.items.find(x => x.id === itemId) : null;
  let edit = !it, adding = !!o.add, sure = null;
  const draw = r => {
    let h = `<div class="tg-top"><div><span class="lbl">${edit ? 'Edit tags' : 'Tags'}</span><h3>${esc(ex.name)}</h3></div>${xBtn()}</div>`, body = '';
    const mine = labelUse().ex(ex.id);
    if (!edit) {
      const on = itemTags(it), list = [...on, ...mine.map(x => x.name)].filter((x, i, a) => a.findIndex(y => sameName(x, y)) === i);
      const own = (TAG_IDEAS.find(([re]) => re.test(ex.name)) || [null, []])[1];
      const sug = [...labelUse().all.map(x => x.name), ...own, ...(IDEAS_BY_KIND[ex.kind] || IDEAS_BY_KIND.w)].filter((x, i, a) => !list.some(y => sameName(x, y)) && a.findIndex(y => sameName(x, y)) === i).slice(0, 8);
      body += `<p class="tg-lead muted">Tag what you want to find again: the machine, the grip, a belt. Tags don’t change your numbers.</p>
        <div class="chips tg-chips">${list.map(t => { const y = on.some(x => sameName(x, t)); return `<button class="chip${y ? ' on' : ''}" aria-pressed="${y}" data-act="tg-lb" data-v="${esc(t)}">${esc(t)}</button>`; }).join('')}${adding ? '' : '<button class="chip addc" data-act="tg-add">+ New tag</button>'}</div>
        ${adding ? `<div class="tg-addr"><div class="tg-addi"><input class="field" id="tg-new" maxlength="20" autocomplete="off" placeholder="Hammer Strength, Belt, Paused…" aria-label="New tag"><button class="btn sm" data-act="tg-ok">${roll('Add')}</button></div></div>` : ''}
        ${sug.length ? `<p class="tg-sugl">${labelUse().all.length ? 'From your other exercises, and ideas' : 'Ideas'}</p><div class="chips">${sug.map(t => `<button class="chip sug" data-act="tg-lb" data-v="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}`;
    } else {
      body += `<p class="tg-lead muted">Renaming a tag renames it everywhere you’ve used it.</p><div class="tg-list">${mine.map(x => `<div class="tg-ed"><input class="field" data-ren="${esc(x.name)}" value="${esc(x.name)}" maxlength="20" aria-label="Name of ${esc(x.name)}">
        <div class="tg-eb"><span class="tg-n">${plural(x.n, 'session')}</span>${sure === x.name ? `<button class="tg-del" data-act="tg-rm" data-v="${esc(x.name)}">Remove from ${plural(x.n, 'session')}</button>` : `<button class="tg-del" data-act="tg-sure" data-v="${esc(x.name)}">Remove</button>`}</div></div>`).join('') || '<p class="muted tg-empty">No tags yet. Add them from the line on the exercise’s card in a session.</p>'}</div>`;
    }
    const foot = edit ? `<button class="btn" data-act="tg-done">${it ? 'Done editing' : 'Done'}</button>` : `${mine.length ? '<button class="linkbtn" data-act="tg-edit">Edit tags</button>' : ''}<button class="btn" data-act="tg-close">Done</button>`;
    r.innerHTML = `<div class="tgs">${h}<div class="tg-body">${body}</div><div class="tg-foot">${foot}</div></div>`;
    const inp = r.querySelector('#tg-new'); if (inp) setTimeout(() => inp.focus(), 60);
  };
  const toggle = (name, r) => {
    if (!it) return; name = name.replace(/\s+/g, ' ').trim().slice(0, 20); if (!name) return toast('Give the tag a name');
    const ls = itemTags(it), had = ls.find(x => sameName(x, name));
    if (had) it.tags = ls.filter(x => x !== had); else if (ls.length >= 8) return toast('Up to 8 tags on one exercise'); else it.tags = [...ls, name];
    if (!it.tags.length) delete it.tags;
    queue('s:' + s.id, 0); adding = false; draw(r); render(false);
  };
  /* a tag's new name everywhere it's used */
  const rename = (from, v) => {
    v = v.replace(/\s+/g, ' ').trim().slice(0, 20); if (!v || v === from) return;
    for (const x of S.sessions.values()) { let ch = false; for (const i of x.items) if (itemTags(i).some(t => sameName(t, from))) { i.tags = itemTags(i).map(t => sameName(t, from) ? v : t).filter((t, k, a) => a.findIndex(y => sameName(y, t)) === k); ch = true; } if (ch) queue('s:' + x.id, 0); }
    render(false); toast(`Renamed to ${v}`);
  };
  /* off every session of this exercise */
  const remove = name => {
    for (const x of S.sessions.values()) { let ch = false; for (const i of x.items) if (i.exId === ex.id && itemTags(i).some(t => sameName(t, name))) { i.tags = itemTags(i).filter(t => !sameName(t, name)); if (!i.tags.length) delete i.tags; ch = true; } if (ch) queue('s:' + x.id, 0); }
    render(false); toast(`${name} removed from ${ex.name}`);
  };
  openSheet('<div id="tg-root"></div>', root => {
    const r = root.querySelector('#tg-root'); draw(r);
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b || !r.contains(b)) return; const a = b.dataset.act;
      e.stopPropagation();
      if (a === 'close' || a === 'tg-close') return closeSheet();
      if (a === 'tg-lb') return toggle(b.dataset.v, r);
      if (a === 'tg-add') { adding = true; return draw(r); }
      if (a === 'tg-ok') return toggle(r.querySelector('#tg-new')?.value || '', r);
      if (a === 'tg-edit') { edit = true; adding = false; sure = null; return draw(r); }
      if (a === 'tg-done') { if (!it) return closeSheet(); edit = false; return draw(r); }
      if (a === 'tg-sure') { sure = b.dataset.v; return draw(r); }
      if (a === 'tg-rm') { remove(b.dataset.v); sure = null; return draw(r); }
    });
    r.addEventListener('change', e => { const t = e.target; if (t.dataset.ren) { rename(t.dataset.ren, t.value); draw(r); } });
    r.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'tg-new') { e.preventDefault(); toggle(e.target.value, r); } if (e.key === 'Enter' && e.target.dataset.ren) e.target.blur(); });
  });
}
const setInt = st => { const p = S.A.set.get(st.id); return p ? Math.round(p) : '·'; };
function exCard(it, gmap) {
  const ex = exOf(it.exId) || { name: 'Deleted exercise', muscle: '', kind: 'w' }, bw = ex.kind === 'bw', last = lastSetsFor(it.exId, S.arg);
  return `<article class="ex rv" data-item="${it.id}" data-ro="${it.id}">
  <div class="ex-h">${gripFor()}<button class="nm" data-act="open-ex" data-id="${esc(it.exId)}" data-long><h3>${esc(ex.name)}</h3><div class="sub" data-orm="${it.id}">${ormLine(cur() || { id: null }, it)}</div>${locked(cur()) ? finTop(it, cur()) : ''}</button>
  <button class="iconbtn" data-act="item-menu" data-item="${it.id}" aria-label="Exercise options">${ICON.dots}</button></div>
  ${tagLine(ex, it)}${noteLine(ex)}${suggLine(it, bw)}
  <div class="set-head lbl"><span>Set</span><span>${bw ? '+' + unit() : unit()}</span><span>Reps</span><span data-lih="${it.id}">${lastOrInt(it)}</span><span></span></div>
  ${it.wu ? '<p class="wu-note">Warm-ups first · not counted in records, intensity or volume</p>' : ''}<div class="sets">${(it.wu || []).map(wuRow).join('')}${it.sets.map((st, i) => setRow(st, i, gmap, it, last)).join('')}</div>
  <div class="ex-f"><button class="btn ghost sm ex-add" data-act="add-set" data-item="${it.id}">${ICON.plus}Add set</button>${!bw && !it.wu && !locked(cur()) && !it.sets.some(x => x.done) ? `<button class="linkbtn" data-act="add-wu" data-item="${it.id}">Warm-up</button>` : ''}${bw ? '' : `<button class="linkbtn ex-plates" data-act="plates" data-item="${it.id}">Plates</button>`}</div></article>`;
}
/* The fourth column. Until a set is done it shows what you did for it last time; once it's ticked, the set's intensity.
   The heading follows: Last until the exercise has a set done, then Int. */
const lastTxt = (l, bw) => !l || !(+l.r > 0) ? '' : bw && !(+l.w > 0) ? `${l.r}` : `${fmtW(l.w || 0)}×${l.r}`;
const lastOrInt = it => it.sets.some(st => S.A.set.get(st.id)) || !lastSetsFor(it.exId, S.arg) ? 'Int' : 'Last';
/* by how much a ticked set beat the same set last time: more weight for as many reps or a better estimate, or more reps
   at that weight. Only ever in the session being lifted, and nothing when it didn't */
function beatBy(st, l) {
  if (!st.done || !l || !(+st.r > 0) || !(+l.r > 0) || cur()?.endedAt) return '';
  const w = +st.w || 0, lw = +l.w || 0, r = +st.r, lr = +l.r;
  if (Math.abs(w - lw) < .01) return r > lr ? `+${plural(r - lr, 'rep')}` : '';
  return w > lw && (r >= lr || (lw > 0 && w * (1 + r / 30) > lw * (1 + lr / 30))) ? `+${fmtW(w - lw)} ${unit()}` : '';
}
function intCell(st, l, bw) {
  const p = S.A.set.get(st.id), was = p ? '' : lastTxt(l, bw);
  return p || !was ? `<span class="int${p >= 99.5 ? ' top' : ''}${p && beatBy(st, l) ? ' up' : ''}" data-int="${st.id}">${setInt(st)}</span>` : `<span class="int was" data-int="${st.id}" data-was="${was}" title="Last time">${was}</span>`;
}
/* A cardio exercise in a session: one bout, with time always and the metrics chosen for it (distance with its
   pace or speed, average heart rate, calories, effort 1–10). The chips under the name choose them; they're
   remembered for the exercise. */
const cMeasure = ex => { const how = howOf(ex.name); return { how, du: distUnit(how, unit()) }; };
function cardioCard(it) {
  const ex = exOf(it.exId), ro = locked(cur()), m = itemMetrics(it);
  const chips = ro ? '' : `<div class="cx-m hscroll" role="group" aria-label="What to track"><span class="lbl">Track</span>${METRICS.map(([k, l]) => `<button class="chip${m.includes(k) ? ' on' : ''}" data-act="c-m" data-item="${it.id}" data-k="${k}" aria-pressed="${m.includes(k)}">${l}</button>`).join('')}</div>`;
  return `<article class="ex cx rv" data-item="${it.id}" data-ro="${it.id}">
  <div class="ex-h">${gripFor()}<button class="nm" data-act="open-ex" data-id="${esc(it.exId)}" data-long><h3>${esc(ex.name)}</h3><div class="sub" data-crl="${it.id}">${cardioLine(it)}</div></button>
  <button class="iconbtn" data-act="item-menu" data-item="${it.id}" aria-label="Exercise options">${ICON.dots}</button></div>
  ${tagLine(ex, it)}${noteLine(ex)}${chips}${it.sets.map(st => boutRow(it, st, ex, m, ro)).join('')}</article>`;
}
const effBar = (st, ro) => `<div class="eff" role="radiogroup" aria-label="Effort, 1 to 10">${Array.from({ length: 10 }, (_, i) => `<button style="--k:${i}" class="${st.e >= i + 1 ? 'on' : ''}${st.e === i + 1 ? ' cur' : ''}" role="radio" aria-checked="${st.e === i + 1}" aria-label="Effort ${i + 1}" data-act="c-eff" data-set="${st.id}" data-v="${i + 1}"${ro ? ' disabled' : ''}></button>`).join('')}</div><span class="eff-w">${st.e ? `<b>${st.e}</b> ${effortWord(st.e)}` : 'Effort'}</span>`;
function boutRow(it, st, ex, m, ro) {
  const { how, du } = cMeasure(ex), r = ro ? ' readonly' : '', p = pace(st.t ?? st.pt, st.d ?? st.pd, how, unit());
  const has = k => m.includes(k) || (ro && st[k] != null);
  const tile = (f, label, val, ph, u, mode = 'numeric') => `<label class="cx-t"><span class="lbl">${label}</span><span class="cx-v"><input data-f="${f}" data-set="${st.id}" inputmode="${mode}" enterkeyhint="next" value="${val}" placeholder="${ph}" aria-label="${label}" autocomplete="off"${r}>${u ? `<i>${u}</i>` : ''}</span></label>`;
  return `<div class="bout${st.done ? ' done' : ''}"><div class="cx-g">
    ${tile('ct', 'Time', fmtDur(st.t), st.pt ? fmtDur(st.pt) : 'min', '', 'decimal')}
    ${has('d') ? tile('cd', 'Distance', fmtDist(st.d, du), fmtDist(st.pd, du) || '0', du, 'decimal') + `<div class="cx-t cx-p"><span class="lbl">${how === 'ride' ? 'Speed' : 'Pace'}</span><b data-pace="${st.id}"${st.d == null || st.t == null ? ' class="hint"' : ''}>${fmtPace(p) || '–'}</b></div>` : ''}
    ${has('hr') ? tile('chr', 'Avg HR', st.hr ?? '', '–', 'bpm') : ''}
    ${has('kc') ? tile('ckc', 'Calories', st.kc ?? '', '–', 'kcal') : ''}</div>
  <div class="bout-f">${has('e') ? effBar(st, ro) : `<span class="muted bout-n">${st.done ? 'Done' : 'Log the time, then tick it'}</span>`}
    <button class="chk" data-act="done" data-set="${st.id}" aria-label="${st.done ? 'Mark not done' : 'Mark done'}" aria-pressed="${!!st.done}">${ICON.check}</button></div>
  ${cprLine(st, ex)}</div>`;
}
/* under the name: the records so far */
function cardioLine(it) {
  const ex = exOf(it.exId), r = S.A.cr?.ex.get(it.exId); if (!ex) return '';
  if (!r) return 'Cardio · first log';
  const { how, du } = cMeasure(ex), parts = ['Cardio', `longest ${fmtDur(r.long.v)}`];
  if (r.far) parts.push(`farthest ${fmtDist(r.far.v, du)} ${du}`);
  if (r.fast) parts.push(`best ${fmtPace(pace(r.fast.t0, r.fast.d0, how, unit()))}`);
  return parts.join(' · ');
}
/* a bout that beat a record: what, and what it was */
function cprText(evs, ex) {
  const { how, du } = cMeasure(ex);
  const was = e => e.kind === 'long' ? fmtDur(e.prev) : e.kind === 'far' ? `${fmtDist(e.prev, du)} ${du}` : fmtPace(pace(e.prev * 1000, 1000, how, unit()));
  return `<b>${evs.map(e => CARDIO_LABEL[e.kind]).join(' + ')} yet</b><span>was ${evs.map(was).join(', ')}</span>`;
}
const cprLine = (st, ex) => { const evs = S.A.cr?.bySet.get(st.id); return `<span class="set-pr" data-cprb="${st.id}" role="status"${evs ? '' : ' hidden'}>${evs ? cprText(evs, ex) : ''}</span>`; };
function cardioMetric(itemId, k) {
  const s = cur(), it = s && s.items.find(x => x.id === itemId); if (!it) return;
  const m = new Set(itemMetrics(it));
  /* turning one off clears what was typed in it, so nothing hidden still counts */
  if (m.has(k)) { m.delete(k); for (const st of it.sets) { st[k] = null; if (k === 'd') st.pd = null; } } else m.add(k);
  it.m = METRICS.map(x => x[0]).filter(x => m.has(x)); queue('s:' + s.id, 300); render(false);
}
/* a built-in cardio kind, added to the library the first time it's picked */
function ensureCardio(key) {
  const c = CARDIO.find(x => x.key === key); if (!c) return null;
  let e = S.library.find(y => y.kind === 'c' && y.name.toLowerCase() === c.name.toLowerCase());
  if (e && e.archived) { e.archived = false; queue('x:' + e.id, 0); }
  if (!e) { const taken = S.library.some(y => y.name.toLowerCase() === c.name.toLowerCase());
    e = { id: uuid(), name: taken ? `${c.name} (cardio)` : c.name, muscle: 'Cardio', kind: 'c', archived: false, isDefault: true, oneRm: null, oneRmAt: null }; S.library.push(e); queue('x:' + e.id, 0); }
  return e;
}
/* the sets "Use" would fill: the working ones still to do (a lighter set, hinted under last time's weight, stays as it
   is while there are others) */
const suggSets = (it, g) => { const open = it.sets.filter(st => !st.done && st.w == null), work = open.filter(st => st.pw == null || st.pw >= g.last.w - 1e-6); return work.length ? work : open; };
/* "Try 82.5×8, and why", on one line, while the session is live, the exercise has history and there's a set left to do
   (what you did last time is in each set's own row). Use is there while the sets don't already say so. */
/* the reps to aim for in set i: the target's, but never fewer than that set got last time with the same weight (a
   lighter day, a reset or a goal's week keeps its own) */
const aimReps = (g, last, i) => { const l = last && last[i]; return l && /^(reps|repeat|consolidate)$/.test(g.why) && Math.abs((l.w || 0) - (g.next.w || 0)) < 1e-6 ? Math.max(l.r || 0, g.next.r) : g.next.r; };
function suggLine(it, bw) {
  const s = cur(); if (!s || s.endedAt) return '';
  const g = suggestFor(s, it); if (!g || (it.sets.length && it.sets.every(st => st.done))) return '';
  const last = lastSetsFor(it.exId, s.id), use = it.sets.length < g.sets || suggSets(it, g).some(st => { const r = aimReps(g, last, it.sets.indexOf(st)), dw = (st.pw || 0) - (g.next.w || 0);
    /* not once you've gone past it: Use would only take you back down (a lighter day's target is meant to) */
    return /^(easy|deload|reset|goal)$/.test(g.why) ? st.pw !== g.next.w || st.pr !== r : dw < -1e-6 || Math.abs(dw) < 1e-6 && (st.pr || 0) < r; });
  const fmt = x => bw && !x.w ? `${x.r} reps` : `${fmtW(x.w)}×${x.r}`;
  const why = [it.sets.length !== g.sets ? plural(g.sets, 'set') : '', WHY_SHORT[g.why]].filter(Boolean).join(' · ');
  return `<div class="sugg"><span class="sugg-t"><span class="lbl">Try</span> <b>${fmt(g.next)}</b><small>${why}</small></span>${use ? `<button class="chip" data-act="sugg-use" data-item="${it.id}">Use</button>` : ''}</div>`;
}
/* a warm-up set: W1, W2…, the same fields as a working set, lighter on the page */
function wuRow(st, i) {
  const ro = locked(cur()) ? ' readonly' : '';
  return `<div class="set wu${st.done ? ' done' : ''}">
  <button class="sno" data-act="set-menu" data-set="${st.id}" aria-label="Warm-up ${i + 1} options">W${i + 1}</button>
  <input data-f="w" data-set="${st.id}" inputmode="decimal" enterkeyhint="next" value="${fmtW(st.w)}" placeholder="${st.pw != null ? fmtW(st.pw) : '0'}" aria-label="Weight, warm-up ${i + 1}" autocomplete="off"${ro}>
  <input data-f="r" data-set="${st.id}" inputmode="numeric" enterkeyhint="next" value="${st.r ?? ''}" placeholder="${st.pr ?? '0'}" aria-label="Reps, warm-up ${i + 1}" autocomplete="off"${ro}>
  <span class="int">·</span>
  <button class="chk" data-act="done" data-set="${st.id}" aria-label="${st.done ? 'Mark warm-up not done' : 'Mark warm-up done'}" aria-pressed="${!!st.done}">${ICON.check}</button></div>`;
}
function setRow(st, i, gmap, it, last) {
  const g = gmap.get(st.id), sel = S.link && S.link.has(st.id), ro = locked(cur()) ? ' readonly' : '';
  const sx = suspects().get(st.id);
  return `<div class="set${st.done ? ' done' : ''}${sel ? ' sel' : ''}" data-susk="${sx ? sx.kind : ''}"${S.link ? ` data-act="link-pick" data-set="${st.id}"` : ''}>
  <button class="sno" data-act="set-menu" data-set="${st.id}" aria-label="Set ${i + 1} options">${i + 1}<span data-gtag="${st.id}">${g ? `<span class="gtag">${g.ab}·${g.letter}</span>` : ''}</span>${st.rir != null ? rirDots(st.rir) : ''}</button>
  <input data-f="w" data-set="${st.id}" inputmode="decimal" enterkeyhint="next" value="${fmtW(st.w)}" placeholder="${st.pw != null ? fmtW(st.pw) : '0'}" aria-label="Weight, set ${i + 1}" autocomplete="off"${ro}>
  <input data-f="r" data-set="${st.id}" inputmode="numeric" enterkeyhint="next" value="${st.r ?? ''}" placeholder="${st.pr ?? '0'}" aria-label="Reps, set ${i + 1}" autocomplete="off"${ro}>
  ${intCell(st, last && last[i], (exOf(it.exId) || {}).kind === 'bw')}
  <button class="chk" data-act="done" data-set="${st.id}" aria-label="${st.done ? 'Mark set not done' : 'Mark set done'}" aria-pressed="${!!st.done}">${ICON.check}</button>
  ${prLine(st)}${susLine(st)}${rirAsk(st, i, it)}${rirTip(st, it)}</div>`;
}
/* reps in reserve: after a working set is ticked, how many more reps were left in it (0 to 4+). Optional: the row
   under the set waits for a tap and goes when the next set is ticked. */
const rirText = v => v >= 4 ? '4+' : String(v);
/* under a finished set's number: four dots, one filled for each rep that was left (the words are for screen readers) */
const rirDots = v => `<span class="tank" title="${rirText(v)} left in the tank">${[1, 2, 3, 4].map(k => `<i${v >= k ? ' class="f"' : ''}></i>`).join('')}<span class="vh">${rirText(v)} left</span></span>`;
/* the question: one bar from "all out" to "easy", with a dot on what this set was last time, and a way to skip it */
function rirAsk(st, i, it) {
  if (S.rirAsk !== st.id || !st.done || locked(cur())) return '';
  const prev = it && lastSetsFor(it.exId, S.arg), was = prev && prev[i] ? prev[i].rir : null;
  return `<div class="rir" role="group" aria-label="Reps left in the tank"><div class="rir-h"><span class="rir-q">How many more could you do?</span><button class="rir-skip" data-act="rir-skip">Skip</button></div>
  <div class="rir-bar">${[0, 1, 2, 3, 4].map(v => `<button class="${st.rir === v ? 'on' : ''}${was === v ? ' was' : ''}" data-act="rir" data-set="${st.id}" data-v="${v}" aria-pressed="${st.rir === v}" aria-label="${v === 0 ? 'None, all out' : `${rirText(v)} more`}${was === v ? ', same as last time' : ''}">${rirText(v)}</button>`).join('')}</div>
  <div class="rir-ends"><span>All out</span>${was != null ? '<span class="rir-was">last time</span>' : ''}<span>Easy</span></div></div>`;
}
/* once answered, a one-line steer for the next set of the same exercise: ease off when it was all out, keep it at
   1 or 2, add a step when there was plenty left. Only while there is a next set, and only until it's ticked. */
function rirTip(st, it) {
  if (!S.rirTip || S.rirTip !== st.id || st.rir == null || !it || locked(cur())) return '';
  const k = it.sets.indexOf(st); if (!it.sets.slice(k + 1).some(x => !x.done)) return '';
  const ex = exOf(it.exId), bw = ex && ex.kind === 'bw', step = `${loadStep()} ${unit()}`, v = st.rir;
  const t = v === 0 ? ['All out.', bw ? 'Next set, aim for a rep or two fewer.' : `Next set, consider ${step} less.`]
    : v <= 2 ? ['Right on target.', 'Keep the weight for the next set.']
    : ['Plenty left.', bw ? 'Next set, go for a couple more reps.' : `Next set, you could add ${step}.`];
  return `<p class="rir-tip" role="status"><b>${t[0]}</b> ${t[1]}</p>`;
}
/* the question under a set that looks like a typo: Keep it, or take the likely meant number; in a session that's
   only being viewed, Fix it opens it for editing */
const susVal = x => x.kind === 'r' ? `${x.v} reps` : `${fmtW(x.v)} ${unit()}`;
const susUsual = x => x.usual == null ? '' : x.kind === 'r' ? `your usual ${x.usual}` : `your heaviest ${fmtW(x.usual)} ${unit()}`;
function susInner(x, st) {
  if (locked(cur())) return `<b>Typo?</b><span>${susVal(x)} is far more than ${susUsual(x) || 'usual'}. Left out of your records until you fix or keep it.</span><button class="sus-go" data-act="sus-edit">Fix it</button>`;
  return `<b>${susVal(x)}?</b><span>${x.usual == null ? 'That’s a lot for this exercise' : x.kind === 'r' ? `You usually do ${x.usual}` : `Your heaviest is ${fmtW(x.usual)} ${unit()}`}</span><span class="sus-acts"><button class="chip" data-act="sus-keep" data-set="${st.id}">Keep</button>${x.fix != null ? `<button class="chip on" data-act="sus-fix" data-set="${st.id}" data-k="${x.kind}" data-v="${x.fix}">Make it ${x.kind === 'r' ? x.fix : fmtW(x.fix)}</button>` : ''}</span>`;
}
const susLine = st => { const x = suspects().get(st.id); return `<span class="set-sus" data-sus="${st.id}" role="status"${x ? '' : ' hidden'}>${x ? susInner(x, st) : ''}</span>`; };
const prLine = st => { const ev = S.A.rec?.bySet.get(st.id); return `<span class="set-pr" data-prb="${st.id}" role="status"${ev ? '' : ' hidden'}>${ev ? prText(ev) : ''}</span>`; };
function groupsHTML(groups) {
  return groups.map(g => { const names = [...new Set(g.m.map(x => exOf(x.it.exId)?.name || '?'))];
    return `<div class="grp"><span class="gtag">${g.ab}·${g.letter}</span><span><b style="font-weight:500">${g.type}</b> <span class="muted">· ${g.m.length} sets · ${esc(names.join(' + '))}</span></span><button class="gx lbl" data-act="unlink" data-g="${g.g}">${roll('Unlink')}</button></div>`; }).join('');
}
/* + in the bar, in the theme's own + colour, so it's always at the thumb; the panel it opens is the same colour */
const addExBtn = `<button class="tb t-add" data-act="add-ex" aria-label="Add exercise" title="Add exercise">${ICON.plus}</button>`;
function transport(s) {
  if (S.link) {
    const sel = [...S.link], prev = sel.length >= 2 ? previewGroup(s, sel) : null;
    return `<div class="transport"><button class="tb on" data-act="link-cancel" aria-label="Cancel linking">${ICON.x}</button>
    <div class="tlink"><b>${sel.length < 2 ? 'Select sets to link' : prev.type}</b><span class="muted">${sel.length} selected${sel.length < 2 ? ' · tap 2 or more' : ''}</span></div>
    <button class="tfin" data-act="link-do"${sel.length < 2 ? ' disabled style="opacity:.4"' : ''}>Link</button></div>`;
  }
  /* a finished session has no bar: it reads as done */
  if (locked(s)) return '';
  if (editing(s)) return `<div class="transport ed-bar"><button class="tb" data-act="edit-discard" aria-label="Discard changes" title="Discard changes">${ICON.x}</button>${addExBtn}
  <div class="tlink"><b>${S.edit.orig ? 'Editing' : `Logging ${fmtDate(s.startedAt)}`}</b><span class="muted">Save to keep it</span></div>
  <button class="tfin" data-act="edit-save">Save</button></div>`;
  return '';
}
/* ---------- how long to rest ----------
   Six lengths over the rest's dial: tapped on the dial while it runs, or on the timer button held */
const restingIn = s => !!(S.rest && s && !s.endedAt && (!S.rest.sid || S.rest.sid === s.id));
const REST_PICKS = [60, 90, 120, 150, 180, 300];
let RP = null;
function openRestPick(b) {
  const s = cur(); if (!s || s.endedAt || !b.isConnected || S.view !== 'session') return;
  closeRestPick();
  const bar = b.closest('.lv-pan').getBoundingClientRect(), r = b.getBoundingClientRect(), on = restingIn(s), W = Math.min(bar.width - 24, 366);
  const now = on ? Math.round(S.rest.len / 1000) : S.profile.rest;
  const p = document.createElement('div');
  p.className = 'rest-pick'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Rest length');
  Object.assign(p.style, { left: bar.left + (bar.width - W) / 2 + 'px', width: W + 'px', bottom: (innerHeight - Math.max(r.top, 130) + 10) + 'px' });
  p.innerHTML = `<div class="rp-h">${on ? 'Make this rest' : 'Rest for'}</div><div class="rp-c">${REST_PICKS.map(v =>
    `<button class="chip${v === now ? ' on' : ''}" data-act="rest-pick" data-s="${v}" aria-pressed="${v === now}">${mmss(v * 1000).replace(/^0/, '')}</button>`).join('')}</div>`;
  document.body.append(p); RP = p; buzz(10);
  if (liquid()) { p.style.animation = 'none'; pour(p, { from: b, kids: [...p.children] }); } else tint(p, b);
  (p.querySelector('.on') || p.querySelector('button')).focus({ preventScroll: true });
}
/* a copy that only drains away: nothing in it can be pressed, named or found (no ids, roles, labels-for or data-*) */
function husk(root) { for (const e of [root, ...root.querySelectorAll('*')]) for (const { name } of [...e.attributes]) if (/^(id|name|for|role|aria-modal|data-.+)$/.test(name)) e.removeAttribute(name); }
function closeRestPick() {
  if (!RP) return;
  /* it drains back into the rest button: a copy goes, so the picker itself is gone at once */
  if (liquid() && RP._lqFrom) { const c = RP.cloneNode(true); c.className = 'rp-ghost'; husk(c); c.setAttribute('aria-hidden', 'true'); c.inert = true;
    document.body.append(c); drain(c, { src: RP._lqFrom, clear: true, done: () => c.remove() }); }
  RP.remove(); RP = null;
}
/* it closes on a tap anywhere else, Escape, a scroll, or leaving the page */
document.addEventListener('pointerdown', e => { if (RP && e.target instanceof Element && !RP.contains(e.target) && !e.target.closest('.rest-fab,.lv-ring')) closeRestPick(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && RP) { e.stopPropagation(); closeRestPick(); $('.lv-ring,.rest-fab')?.focus({ preventScroll: true }); } }, true);
addEventListener('scroll', () => closeRestPick(), { passive: true });
addEventListener('popstate', () => closeRestPick());
/* the set that comes next, in words, for the bar over the dock */
function nextSet(s) {
  const x = lvNext(s); if (!x) return s.items.some(it => it.sets.length) ? '<b>All sets done</b><span>Finish when you’re ready</span>' : '<b>No sets yet</b>';
  const ex = exOf(x.it.exId), what = lvWords(ex, x.st);
  return `<b>${esc(ex?.name || 'Set')}</b><span>${isCardio(ex) ? '' : `${x.wu ? 'warm-up' : 'set'} ${x.i + 1}`}${/^No /.test(what) || isCardio(ex) ? '' : ' · ' + what}</span>`;
}
function previewGroup(s, ids) { const m = []; s.items.forEach((it, ii) => it.sets.forEach((st, si) => { if (ids.includes(st.id)) m.push({ it, st, ii, si }); })); m.sort((a, b) => a.ii - b.ii || a.si - b.si); return classify(m); }
/* typing a weight or reps saves at once; the numbers worked out from it (intensity, records) follow when typing pauses */
let liveT = 0;
const liveSoon = () => { clearTimeout(liveT); liveT = setTimeout(liveRefresh, 120); };
function liveRefresh() {
  clearTimeout(liveT);
  const s = cur(); if (!s || S.view !== 'session') return; compute(); const a = S.A.sess.get(s.id);
  const si = $('#sint'); if (si) { setMeter(a.int); const n = si.querySelector('.n'); if (n) { n.textContent = intNum(a); if (a.int) rollTo(n, Math.round(a.int), 'sint:' + S.arg); else rolled.set('sint:' + S.arg, 0); } }
  const t = $('#stier'); if (t) t.innerHTML = tierText(a, !s.endedAt);
  const w = $('#wave'); if (w) { w.innerHTML = wave(s); w.hidden = !waveOn(s); }
  const sp = $('#strip'); if (sp) sp.innerHTML = stripHTML(a);
  const groups = groupsOf(s), gmap = new Map(); for (const g of groups) for (const x of g.m) gmap.set(x.st.id, g);
  for (const it of s.items) { const last = s.endedAt ? null : lastSetsFor(it.exId, s.id); for (const [i, st] of it.sets.entries()) {
    const el = $(`[data-int="${st.id}"]`); if (el) { const p = S.A.set.get(st.id) || 0, was = !p && el.dataset.was; el.textContent = was || setInt(st); el.classList.toggle('was', !!was); el.classList.toggle('top', p >= 99.5); el.classList.toggle('up', !!(p && last && beatBy(st, last[i]))); }
    const gt = $(`[data-gtag="${st.id}"]`); if (gt) { const g = gmap.get(st.id); gt.innerHTML = g ? `<span class="gtag">${g.ab}·${g.letter}</span>` : ''; }
    const sb2 = $(`[data-sus="${st.id}"]`); if (sb2) { const x = S.A.sus.get(st.id), h = x ? susInner(x, st) : '';
      if (sb2.innerHTML !== h) { sb2.innerHTML = h; sb2.hidden = !x; } const row = sb2.closest('.set'); if (row) row.dataset.susk = x ? x.kind : ''; }
    const pb = $(`[data-prb="${st.id}"]`); if (pb) { const ev = S.A.rec.bySet.get(st.id), h = ev ? prText(ev) : '';
      if (pb.innerHTML !== h) { const was = pb.hidden; pb.innerHTML = h; pb.hidden = !ev; if (ev && was) { pb.classList.remove('pop'); void pb.offsetWidth; pb.classList.add('pop'); buzz(14); } } }
  } }
  const gs = $('#gsum'); if (gs) gs.innerHTML = groupsHTML(groups);
  for (const it of s.items) { const el = $(`[data-orm="${it.id}"]`); if (el) el.innerHTML = ormLine(s, it); }
  for (const it of s.items) { const ex = exOf(it.exId); if (!isCardio(ex)) continue; const { how } = cMeasure(ex);
    const cl = $(`[data-crl="${it.id}"]`); if (cl) cl.innerHTML = cardioLine(it);
    for (const st of it.sets) {
      const pe = $(`[data-pace="${st.id}"]`); if (pe) { pe.textContent = fmtPace(pace(st.t ?? st.pt, st.d ?? st.pd, how, unit())) || '–'; pe.classList.toggle('hint', st.d == null || st.t == null); }
      const pb = $(`[data-cprb="${st.id}"]`); if (pb) { const evs = S.A.cr.bySet.get(st.id), h = evs ? cprText(evs, ex) : '';
        if (pb.innerHTML !== h) { const was = pb.hidden; pb.innerHTML = h; pb.hidden = !evs; if (evs && was) { pb.classList.remove('pop'); void pb.offsetWidth; pb.classList.add('pop'); buzz(14); } } }
    } }
  lvPatch(); tick();
}

/* ---------- the live session ----------
   A session being lifted is a list of exercises with one open. The open one shows a bar for each set, sunk into its
   card: grey as far as last time, white as far as today, and what today beat it by in the theme's own red. The others
   are one line each. The panel at the thumb (.lv-pan) holds the set in hand: its weight and reps, and Log. Once a set
   is logged it shows the rest and asks how many reps were left; at the end it says so, and Finish.
   One rule for every slide (ui/live.js): right logs, left deletes; everything a slide does has a button or a menu too.

   A set not logged yet only ever holds hints (pw, pr; for cardio pt, pd): what is dialled in the panel is a hint until
   Log makes it the set's numbers (w, r), so nothing counts before it was lifted. A finished session, one being edited
   and sets being linked keep the full table (exCard). */
const liveOn = s => !!s && !s.endedAt && !S.link && !editing(s);
const lvOn = st => !!st.done;
const lvW = st => st.w ?? st.pw, lvR = st => st.r ?? st.pr, lvT = st => st.t ?? st.pt, lvD = st => st.d ?? st.pd;
const lvDone = it => it.sets.length > 0 && it.sets.every(lvOn);
/* an exercise's sets in the order they're done: warm-ups, then the working ones */
const lvSets = it => [...(it.wu || []).map((st, i) => ({ it, st, i, wu: true })), ...it.sets.map((st, i) => ({ it, st, i }))];
/* its first set still to do; warm-ups are over once a working set is logged */
const lvOpen = it => { const go = it.sets.some(lvOn); return lvSets(it).find(x => !lvOn(x.st) && !(x.wu && go)) || null; };
/* the set after the one just logged: the rest of its group, then the round's first exercise again, then the rest of the
   exercise, the ones after it and the ones before */
function lvNext(s) {
  const f = S.lastTick && findSet(s, S.lastTick); let from = f ? s.items.indexOf(f.it) : 0;
  if (f && f.st.g) { const g = groupsOf(s).find(x => x.g === f.st.g);
    if (g) { const k = g.m.findIndex(x => x.st === f.st), x = g.m.slice(k + 1).find(y => !lvOn(y.st)) || g.m.find(y => !lvOn(y.st)); if (x) return { it: x.it, st: x.st, i: x.si, g: true };
      const a = s.items.indexOf(g.m[0].it); if (lvOpen(s.items[a])) from = a; } }
  for (let k = 0; k < s.items.length; k++) { const x = lvOpen(s.items[(from + k) % s.items.length]); if (x) return x; }
  return null;
}
/* where the session is: item, the exercise that's open (null: none); set, the one in the panel; peek, it was picked by
   hand; after, the set just logged, asked about with no rest running; low, the panel's lowered; touch, sets whose
   numbers were changed and not logged; see, scroll to it at the next drawing */
let lvMoveT = 0, LG = null, ND = null;
function lvState(s) {
  let v = S.lv; if (!v || v.sid !== s.id) { clearTimeout(lvMoveT); v = S.lv = { sid: s.id, item: undefined, set: null, peek: false, after: null, low: false, touch: new Set(), carry: null, see: true, at: -1e3 }; }
  const n = lvNext(s), has = id => id && findSet(s, id);
  if (v.after && !has(v.after)) v.after = null;
  if (v.set && !has(v.set)) { v.set = null; v.peek = false; }
  /* logged somewhere else (another device): on to the next */
  if (v.set && !v.peek && lvOn(has(v.set).st)) v.set = null;
  if (!v.set && !v.peek) { v.set = n ? n.st.id : null; if (n && v.item === undefined) v.item = n.it.id; }
  if (v.item && !s.items.some(x => x.id === v.item)) v.item = n ? n.it.id : null;
  if (v.item === undefined) v.item = null;
  return v;
}
/* what the panel shows */
function lvMode(s, v) {
  if (!s.items.length) return 'none';
  if (v.peek) return v.set ? 'set' : 'empty';
  if (restingIn(s) || v.after) return 'rest';
  return v.set ? 'set' : lvNext(s) ? 'set' : s.items.some(it => it.sets.length) ? 'end' : 'empty';
}
const lvWide = matchMedia('(min-width:60rem)'), lvLow = v => v.low && !lvWide.matches;
/* the panel is beside the list, not over it: a computer, or a phone held sideways */
const lvBeside = () => lvWide.matches || matchMedia('(max-height:30rem) and (min-width:40rem)').matches;
/* a set in words: 90 kg × 7 · 12 reps · +10 kg × 8 · 32:15 · 5 km */
function lvWords(ex, st) {
  if (isCardio(ex)) { const { du } = cMeasure(ex), t = lvT(st), d = lvD(st); return [t > 0 ? fmtDur(t) : '', d > 0 ? `${fmtDist(d, du)} ${du}` : ''].filter(Boolean).join(' · ') || 'No time yet'; }
  const w = lvW(st), r = +lvR(st) || 0, bw = ex?.kind === 'bw', wt = w != null && (+w > 0 || (!bw && r > 0 && st.w != null)) ? `${bw ? '+' : ''}${fmtW(+w)} ${unit()}` : '';
  return wt && r ? `${wt} × ${r}` : wt || (r ? plural(r, 'rep') : 'No numbers yet');
}
/* a set beside the same one last time: how it compares, short (the bar) and in words (the panel) */
const lvEst = (w, r, ex) => (loadOf({ w }, ex) || 1) * (1 + r / 30);
function lvRace(s, it, st, i, last) {
  const ex = exOf(it.exId), w = +lvW(st) || 0, r = +lvR(st) || 0, l = last && last[i], on = lvOn(st);
  const base = S.A.rec?.before.has(s.id + ':' + it.exId), known = ex?.kind === 'bw' || w > 0;
  const rec = r > 0 && !suspects().has(st.id) && (on ? !!S.A.rec?.bySet.has(st.id) : !!(base && known && prKind(S.A.rec.ex.get(it.exId), w, r)));
  if (!l) return { rec, up: rec, t: last ? 'Extra' : '', say: rec ? 'A new record' : last ? 'One more set than last time' : 'First time' };
  const lw = +l.w || 0, lr = +l.r, dw = Math.abs(w - lw) < .01 ? 0 : w - lw, dr = r - lr, by = dw ? `${fmtW(Math.abs(dw))} ${unit()}` : plural(Math.abs(dr), 'rep');
  if (!r) return { l, rec: false, up: false, t: '', say: '' };
  const more = (dw || dr) > 0, up = lvEst(w, r, ex) > lvEst(lw, lr, ex) + .01;
  return { l, rec, up: up || rec, t: dw || dr ? `${more ? '+' : '−'}${by}` : 'Same', say: rec ? 'A new record' : !dw && !dr ? 'Same as last time' : up ? `Beats last time by ${by}` : `${by} ${more ? 'heavier' : 'less'} than last time` };
}
const lvBetter = (s, it, last = lastSetsFor(it.exId, s.id)) => isCardio(exOf(it.exId)) ? 0 : it.sets.filter((st, i) => lvOn(st) && lvRace(s, it, st, i, last).up).length;
/* how far each bar reaches, in %: [last time, today past last time, today] */
function lvWidths(s, it, last) {
  const ex = exOf(it.exId), c = isCardio(ex), lb = c ? lastBoutFor(it.exId, s.id) : null;
  const V = it.sets.map((st, i) => { const l = last && last[i], r = +lvR(st) || 0; return c ? [+lvT(st) || 0, +lb?.t || 0] : [r ? lvEst(+lvW(st) || 0, r, ex) : 0, l ? lvEst(+l.w || 0, +l.r, ex) : 0]; });
  const all = V.flat().filter(Boolean), hi = Math.max(...all, 0), lo = Math.min(...all, hi) * .95, W = v => v ? 45 + (v - lo) / (hi - lo || 1) * 17 : 0;
  return V.map(([v, l], i) => { const on = lvOn(it.sets[i]); return [W(l), on && l && v > l * 1.0002 ? W(v) : 0, on ? W(l ? Math.min(v, l) : v) : 0]; });
}
const lvX = p => `translateX(${(p - 100).toFixed(2)}%)`;
/* the end of a bar: last time until it's logged, then how it compares and how many reps were left */
function lvEnd(s, x, race) {
  const { it, st, wu } = x, ex = exOf(it.exId), on = lvOn(st); if (wu) return 'Warm-up';
  if (isCardio(ex)) { const { how } = cMeasure(ex), lb = !on && lastBoutFor(it.exId, s.id), ev = on && S.A.cr?.bySet.get(st.id);
    return on ? ev ? CARDIO_LABEL[ev[0].kind] : fmtPace(pace(st.t, st.d, how, unit())) : lb ? `Last ${fmtDur(lb.t)}` : ''; }
  if (!on) return race.l ? `Last ${lastTxt(race.l, ex?.kind === 'bw').replace('×', ' × ')}` : '';
  return [race.rec ? 'Record' : race.t, st.rir != null ? `${rirText(st.rir)} left` : ''].filter(Boolean).join(' · ');
}
const lvName = (x, low) => { const c = isCardio(exOf(x.it.exId)), t = x.wu ? 'Warm-up' : c ? x.it.sets.length > 1 ? `Bout ${x.i + 1}` : 'It' : `Set ${x.i + 1}`; return low ? t[0].toLowerCase() + t.slice(1) : t; };
function lvBars(s, it, v, mode, gmap) {
  const ex = exOf(it.exId), last = isCardio(ex) ? null : lastSetsFor(it.exId, s.id), W = lvWidths(s, it, last), all = lvSets(it);
  return all.map((x, k) => {
    const { st, wu, i } = x, on = lvOn(st), race = wu || isCardio(ex) ? { up: false } : lvRace(s, it, st, i, last), w = wu ? [0, 0, on ? 100 : 0] : W[i], g = gmap.get(st.id), z = lvEnd(s, x, race);
    const now = st.id === v.set && mode === 'set', sx = !wu && suspects().get(st.id);
    return `<div class="lv-s" data-set="${st.id}" style="--k:${k}"><span class="lv-x" aria-hidden="true">${ICON.trash}</span><button class="lv-b${wu ? ' wu' : ''}${on ? ' ok' : ''}${on && race.up ? ' up' : ''}${now ? ' now' : ''}" data-act="lv-set" data-set="${st.id}" aria-label="${wu ? `Warm-up ${i + 1}` : isCardio(ex) ? 'This bout' : `Set ${i + 1}`}${g ? `, ${g.type.toLowerCase()} ${g.letter}` : ''}: ${esc(lvWords(ex, st))}${z ? `, ${esc(z)}` : ''}${on ? ', logged' : ''}"${now ? ' aria-current="step"' : ''}><i class="g" style="transform:${lvX(w[0])}"></i><i class="m" style="transform:${lvX(w[1])}"></i><i class="f" style="transform:${lvX(w[2])}"></i><span class="n">${on ? ICON.check : wu ? 'W' : isCardio(ex) ? ICON.watch : i + 1}${g ? `<em class="gt">${g.ab}·${g.letter}</em>` : ''}</span><span class="a">${esc(lvWords(ex, st))}</span><span class="z">${esc(z)}</span></button>${sx ? `<span class="set-sus" data-sus="${st.id}" role="status">${susInner(sx, st)}</span>` : ''}${mode === 'rest' && st.id === S.lastTick ? '' : rirAsk(st, i, it) + (wu ? '' : rirTip(st, it))}</div>`;
  }).join('');
}
/* what cardio can track besides its time and distance: how hard it was, heart rate, calories */
function lvMore(it, ex) {
  const m = itemMetrics(it), st = it.sets.find(x => !lvOn(x)) || it.sets[0]; if (!st) return '';
  const tile = (f, label, val, u) => `<label class="cx-t"><span class="lbl">${label}</span><span class="cx-v"><input data-f="${f}" data-set="${st.id}" inputmode="numeric" enterkeyhint="next" value="${val ?? ''}" placeholder="–" aria-label="${label}" autocomplete="off"><i>${u}</i></span></label>`;
  return `<div class="lv-more">${m.includes('hr') || m.includes('kc') ? `<div class="cx-g">${m.includes('hr') ? tile('chr', 'Avg HR', st.hr, 'bpm') : ''}${m.includes('kc') ? tile('ckc', 'Calories', st.kc, 'kcal') : ''}</div>` : ''}
  ${m.includes('e') ? `<div class="bout-f">${effBar(st)}</div>` : ''}
  <div class="cx-m" role="group" aria-label="What to track"><span class="lbl">Track</span>${METRICS.map(([k, l]) => `<button class="chip${m.includes(k) ? ' on' : ''}" data-act="c-m" data-item="${it.id}" data-k="${k}" aria-pressed="${m.includes(k)}">${l}</button>`).join('')}</div></div>`;
}
/* the exercise that's open */
function lvCard(s, it, v, mode, gmap) {
  const ex = exOf(it.exId) || { name: 'Deleted exercise', muscle: '', kind: 'w' }, c = isCardio(ex);
  return `<section class="lv-c" aria-label="${esc(ex.name)}"><div class="lv-ch"><button class="nm" data-act="open-ex" data-id="${esc(it.exId)}"><h2>${esc(ex.name)}</h2></button><button class="iconbtn" data-act="item-menu" data-item="${it.id}" aria-label="Exercise options">${ICON.dots}</button></div>
  ${tagLine(ex, it)}${noteLine(ex)}${c ? '' : suggLine(it, ex.kind === 'bw')}${lvBars(s, it, v, mode, gmap)}${c ? lvMore(it, ex) : ''}${lvHint() && it.sets.length ? `<p class="lv-tip" aria-hidden="true"><span>${ICON.back}Slide to delete</span><span>Slide to log${ICON.back}</span></p>` : ''}</section>`;
}
/* the others, one line each: what's to come, how far it got, or how it went */
function lvTile(s, it, gmap) {
  const ex = exOf(it.exId), n = it.sets.length, k = it.sets.filter(lvOn).length, d = lvDone(it), b = d ? lvBetter(s, it) : 0, c = isCardio(ex), g = it.sets.map(st => gmap.get(st.id)).find(Boolean);
  const w = it.sets.map(lvW).find(x => +x > 0), t = c ? lvWords(ex, it.sets.at(-1) || {}) : d ? b ? `${b} of ${n} better` : `${plural(n, 'set')} done` : k ? `${k} of ${n} sets` : n ? `${plural(n, 'set')}${w ? ` · ${ex?.kind === 'bw' ? '+' : ''}${fmtW(+w)} ${unit()}` : ''}` : 'No sets yet';
  return `<span class="lv-x" aria-hidden="true">${ICON.trash}</span><button class="lv-t${d ? ' done' : ''}" data-act="lv-open" data-item="${it.id}"><i class="f" style="transform:${lvX(0)}"></i>${d ? `<span class="tk">${ICON.check}</span>` : ''}<b>${esc(ex?.name || 'Deleted exercise')}</b>${g && !d ? `<em class="gt">${g.ab}·${g.letter}</em>` : ''}<span class="t${b ? ' up' : ''}">${c && !d && !(it.sets.some(st => lvT(st) > 0)) ? 'Cardio' : esc(t)}</span></button>`;
}
/* ---------- the panel ---------- */
const lvCh = t => { t = String(t); return `${Math.max(1, t.replace(/[.:]/g, '').length + (t.match(/[.:]/g) || []).length * .5) + .15}ch`; };
/* a field as wide as its number; a long one (1:05:00) is set smaller, so it fits */
const lvFit = t => `width:${lvCh(t)}${String(t).length > 5 ? ';font-size:1.7rem' : ''}`;
/* the ruler under a number: it goes along under the finger (ui/dial.js moves .rk) */
const RULER = `<svg class="rl" viewBox="0 0 110 11" aria-hidden="true"><g class="rk">${Array.from({ length: 13 }, (_, i) => i === 6 ? '' : `<path d="M${i * 10 - 5} 3.5V9"/>`).join('')}</g><path class="rm" d="M55 1.5V9.5"/></svg>`;
const lvField = { w: st => { const w = lvW(st); return w == null ? '' : String(Math.round(toU(+w) * 100) / 100); }, r: st => lvR(st) ?? '', ct: st => fmtDur(lvT(st)), cd: (st, ex) => fmtDist(lvD(st), cMeasure(ex).du) };
function lvDial(x, f, u, n) {
  const ex = exOf(x.it.exId), val = lvField[f](x.st, ex), key = d => `<button data-act="lv-adj" data-k="${f}" data-d="${d}" data-hold aria-label="${d < 0 ? 'Less' : 'More'} ${n}">${d < 0 ? '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>' : ICON.plus}</button>`;
  return `<div class="lv-dl"><label class="lv-n"><span><input data-f="${f}" data-set="${x.st.id}" style="${lvFit(val === '' ? '0' : val)}" inputmode="${f === 'r' ? 'numeric' : 'decimal'}" enterkeyhint="${f === 'r' || f === 'cd' ? 'done' : 'next'}" value="${val}" placeholder="0" aria-label="${n[0].toUpperCase() + n.slice(1)}" autocomplete="off"><small>${u}</small></span>${RULER}</label>${key(-1)}${key(1)}</div>`;
}
/* the rest: 48 marks that go out one by one, the time left in the middle. Tapped, it offers another length */
const LV_TK = 48;
const lvRing = s => { const r = S.rest, on = restingIn(s), left = on ? r.end - Date.now() : 0, k = on ? Math.ceil(Math.max(0, left) / r.len * LV_TK) : 0;
  return `<button class="lv-ring" data-act="${on ? 'rest-len' : 'rest-fab'}" aria-label="${on ? 'Rest. Change its length' : 'Start a rest'}"><svg viewBox="0 0 134 134" aria-hidden="true">${Array.from({ length: LV_TK }, (_, i) => `<rect x="65.7" y="8" width="2.6" height="10.5" rx="1.3" transform="rotate(${i * 360 / LV_TK} 67 67)"${i < k ? ' class="on"' : ''}/>`).join('')}</svg><span><small>Rest</small><b data-rt${on ? ' role="timer"' : ''}>${on ? lvTime(left) : mmss(S.profile.rest * 1000).replace(/^0/, '')}</b></span></button>`; };
const lvTime = left => left > 0 ? mmss(left).replace(/^0/, '') : 'Go';
/* one line of advice for the next set, from the reps that were left in the last */
function lvTip(s, f) {
  if (f.st.rir == null || !f.it.sets.some(x => !lvOn(x))) return '';
  const bw = exOf(f.it.exId)?.kind === 'bw', step = `${loadStep()} ${unit()}`, v = f.st.rir;
  return v === 0 ? bw ? 'Aim for a rep less' : `Try ${step} less next` : v <= 2 ? 'Right on target' : bw ? 'Try a few more reps' : `Try ${step} more next`;
}
function lvPanel(s, v, mode) {
  const low = lvLow(v), n = lvNext(s), grab = `<button class="lv-grab" data-act="lv-low" aria-label="${low ? 'Open' : 'Lower'} the panel" aria-expanded="${!low}"></button>`;
  /* what comes next, from where you are: the set's number, or the exercise when it's another one */
  const to = (x, it) => x.it === it && !isCardio(exOf(x.it.exId)) ? lvName(x, true) : esc(exOf(x.it.exId)?.name || 'next');
  if (mode === 'none' || mode === 'empty') { const it = mode === 'empty' && s.items.find(x => x.id === v.item) || s.items[0], t = it ? 'No sets yet' : 'Nothing here yet', act = it ? `data-act="add-set" data-item="${it.id}"` : 'data-act="add-ex"', b = it ? 'Add a set' : 'Add exercise';
    return low ? `${grab}<div class="lv-lo"><button data-act="lv-low"><b>${t}</b></button><button class="lv-go" ${act}>${b}</button></div>` : `${grab}<div class="lv-end"><b>${t}</b><p>${it ? 'Add one to log it' : 'Add an exercise to begin'}</p></div><button class="lv-go" ${act}>${b}</button>`; }
  if (mode === 'rest') {
    const a = S.lastTick && findSet(s, S.lastTick), go = n ? `Start ${to(n, a ? a.it : s.items.find(x => x.id === v.item))}` : 'Wrap up', skip = `<button class="lv-go" data-act="lv-next"><span>${go}</span></button>`;
    if (low) return `${grab}<div class="lv-lo"><button data-act="lv-low"><small>Rest</small><b data-rt>${restingIn(s) ? lvTime(S.rest.end - Date.now()) : 'Done'}</b></button>${skip}</div>`;
    const ask = a && lvOn(a.st) && !a.wu && !isCardio(exOf(a.it.exId)), prev = ask && lastSetsFor(a.it.exId, s.id), was = prev && prev[a.i] ? prev[a.i].rir : null, tip = ask && lvTip(s, a);
    const q = ask ? `<p>Reps left in you?</p><div class="lv-rir" role="group" aria-label="Reps left in the tank">${[0, 1, 2, 3, 4].map(k => `<button class="${a.st.rir === k ? 'on' : ''}${was === k ? ' was' : ''}" data-act="rir" data-set="${a.st.id}" data-v="${k}" aria-pressed="${a.st.rir === k}" aria-label="${k === 0 ? 'None, all out' : `${rirText(k)} more`}${was === k ? ', same as last time' : ''}">${rirText(k)}</button>`).join('')}</div><div class="lv-ends${tip ? ' tip' : ''}"${tip ? ' role="status"' : ''}>${tip ? `<span>${tip}</span>` : '<span>All out</span><span>Easy</span>'}</div>`
      : n ? `<p>Up next</p><div class="lv-up"><b>${esc(exOf(n.it.exId)?.name || 'Next')}</b><span>${esc(lvWords(exOf(n.it.exId), n.st))}</span></div>` : '';
    const adj = restingIn(s) ? `<div class="lv-adj">${[-15, 15].map(d => `<button data-act="rest-add" data-d="${d}" data-hold aria-label="15 seconds ${d < 0 ? 'less' : 'more'}">${d < 0 ? '−' : '+'}15 s</button>`).join('')}<button data-act="rest-cancel" aria-label="Cancel the rest">Cancel</button></div>` : '';
    return `${grab}<div class="lv-rest">${lvRing(s)}<div class="lv-rr">${q}${adj}</div></div>${ask && lvDone(a.it) ? `<div class="lv-two"><button class="lv-pill" data-act="add-set" data-item="${a.it.id}">+ Set</button>${skip}</div>` : skip}`;
  }
  if (mode === 'end') {
    const a = S.A.sess.get(s.id), c = s.items.reduce((t, it) => t + it.sets.length, 0), b = s.items.reduce((t, it) => t + lvBetter(s, it), 0), fin = '<button class="lv-go" data-act="finish">Finish</button>';
    if (low) return `${grab}<div class="lv-lo"><button data-act="lv-low"><b>All done</b></button>${fin}</div>`;
    return `${grab}<div class="lv-end"><b>${c === 1 ? 'That’s it done' : `All ${c} sets done`}</b><p>${b ? `<em>${plural(b, 'set')} better</em> than last time` : a?.vol ? `${fmtVol(a.vol)} lifted` : a?.ct ? `${fmtMin(a.ct)} of cardio` : ''}</p></div>${fin}`;
  }
  const x = findSet(s, v.set), ex = exOf(x.it.exId), c = isCardio(ex), on = lvOn(x.st), nm = lvName(x), of = x.wu ? x.it.wu.length : x.it.sets.length, title = c ? esc(ex.name) : of > 1 ? `${nm}${x.wu ? ` ${x.i + 1}` : ''} of ${of}` : nm;
  const resting = restingIn(s), back = resting ? 'Back to rest' : n && n.st !== x.st ? `Back to ${to(n, x.it)}` : 'Done';
  const log = `<button class="lv-go" data-act="done" data-set="${x.st.id}">${ICON.check}<span>Log ${low ? '' : lvName(x, true)}</span></button>`;
  if (low) return `${grab}<div class="lv-lo"><button data-act="lv-low"><small>${title}</small><b data-lw>${esc(lvWords(ex, x.st))}</b></button>${on ? '<button class="lv-go" data-act="lv-next">Back</button>' : log}</div>`;
  const dials = c ? lvDial(x, 'ct', 'min', 'time') + (itemMetrics(x.it).includes('d') ? lvDial(x, 'cd', cMeasure(ex).du, 'distance') : '') : lvDial(x, 'w', (ex?.kind === 'bw' ? '+' : '') + unit(), ex?.kind === 'bw' ? 'added weight' : 'weight') + lvDial(x, 'r', 'reps', 'reps');
  const say = lvSay(s, x), fab = resting || !S.profile.restOn ? `<button class="rest-fab${resting ? ' on' : ''}" data-act="rest-fab" data-long aria-label="${resting ? 'Show the rest' : 'Start a rest'}">${resting ? `<b data-rt>${lvTime(S.rest.end - Date.now())}</b>` : ICON.watch}</button>` : '';
  return `${grab}<div class="lv-pt"><h2>${on ? `Edit ${c ? 'it' : lvName(x, true)}` : title}</h2><span id="lv-v" class="${say[1]}">${say[0]}</span></div><div class="lv-dials">${dials}</div>
  ${on ? `<div class="lv-two"><button class="lv-pill" data-act="done" data-set="${x.st.id}">Undo</button><button class="lv-go" data-act="lv-next"><span>${back}</span></button></div>` : fab ? `<div class="lv-two">${fab}${log}</div>` : log}`;
}
/* the panel's verdict on the numbers in it: [words, how it's lit] */
function lvSay(s, x) {
  const ex = exOf(x.it.exId); if (x.wu) return ['Doesn’t count', ''];
  if (isCardio(ex)) { const { how } = cMeasure(ex); return [fmtPace(pace(lvT(x.st), lvD(x.st), how, unit())), '']; }
  const r = lvRace(s, x.it, x.st, x.i, lastSetsFor(x.it.exId, s.id)); return [r.say, r.up ? 'up' : ''];
}
function vLive(s) {
  const v = lvState(s), mode = lvMode(s, v), a = S.A.sess.get(s.id), gmap = new Map(), all = s.items.flatMap(it => it.sets), nm = s.name || '', ph = sessName({ ...s, name: null }), len = (nm || ph).length;
  for (const g of groupsOf(s)) for (const x of g.m) gmap.set(x.st.id, g);
  return `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button>
    <input class="s-name${len > 14 ? ' xs' : len > 8 ? ' sm' : ''}" data-f="sname" value="${esc(nm)}" placeholder="${esc(ph)}" aria-label="Session name" maxlength="80">
    <button class="lv-pill" data-act="finish">Finish</button><button class="iconbtn" data-act="sess-menu" aria-label="Session options">${ICON.dots}</button></header>
  <div class="lv-meta rv"><span id="lv-cnt">${lvCount(all)}</span>${dlTag(s)}<span id="lv-int">${lvInt(a)}</span></div>
  <div class="lv-main">${sessCoachBand(s)}<div class="lv-list">${s.items.map(it => `<div class="lv-i rv${it.id === v.item ? ' open' : ''}" data-item="${it.id}">${it.id === v.item ? lvCard(s, it, v, mode, gmap) : lvTile(s, it, gmap)}</div>`).join('')}</div>
  ${s.items.length ? '<button class="lv-add rv" data-act="add-ex">+ Add exercise</button>' : ''}${s.notes ? `<button class="lv-note rv" data-act="sess-note">${ICON.pen}<span>${esc(s.notes)}</span></button>` : ''}</div>
  <section class="lv-pan${lvLow(v) ? ' low' : ''}" data-p="${mode}" aria-label="The set in hand">${lvPanel(s, v, mode)}</section>`;
}
const lvCount = all => { const k = all.filter(lvOn).length; return all.length ? `<b>${k}</b> of ${plural(all.length, 'set')}` : ''; };
const lvInt = a => a?.int ? `${a.prs.length ? `<em class="pr">${plural(a.prs.length, 'record')}</em>` : ''}Intensity <b>${Math.round(a.int)}</b>` : a?.ct ? `Cardio <b>${fmtMin(a.ct)}</b>` : '';
/* while a number changes only what it changes is written: its bar and the ones after it, the verdict, the totals */
function lvPatch() {
  const s = cur(), v = S.lv; if (!liveOn(s) || !v || S.view !== 'session') return;
  const it = s.items.find(x => x.id === v.item), box = it && $(`#view .lv-i[data-item="${it.id}"]`), put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  if (box) { const ex = exOf(it.exId), c = isCardio(ex), last = c ? null : lastSetsFor(it.exId, s.id), W = lvWidths(s, it, last);
    for (const x of lvSets(it)) { const b = $(`.lv-b[data-set="${x.st.id}"]`, box); if (!b) continue; const r = x.wu || c ? { up: false } : lvRace(s, it, x.st, x.i, last);
      put(b.querySelector('.a'), lvWords(ex, x.st)); put(b.querySelector('.z'), lvEnd(s, x, r)); b.classList.toggle('up', lvOn(x.st) && !!r.up);
      if (!x.wu) ['.g', '.m', '.f'].forEach((q, k) => { const i = b.querySelector(q), t = lvX(W[x.i][k]); if (i.style.transform !== t) i.style.transform = t; }); } }
  const x = v.set && findSet(s, v.set); if (x) { const say = lvSay(s, x), e = $('#lv-v'); if (e) { put(e, say[0]); e.className = say[1]; } put($('#view [data-lw]'), lvWords(exOf(x.it.exId), x.st)); }
  const m = $('#lv-int'), h = lvInt(S.A.sess.get(s.id)); if (m && m._h !== h) { m._h = h; m.innerHTML = h; }
}
/* a drawing starts from the last one: each bar runs from where it had got to, and the panel's new contents rise in */
function lvFrom(v) {
  const p = $('.lv-pan', v); if (!p || calm()) return null; const at = new Map();
  for (const b of $$('.lv-b', v)) at.set(b.dataset.set, [...b.querySelectorAll('i')].map(i => { const m = getComputedStyle(i).transform; return m === 'none' ? 'none' : m; }));
  return { at, p: p.dataset.p, low: p.classList.contains('low'), y: p.getBoundingClientRect().top, set: p.querySelector('[data-f]')?.dataset.set };
}
const LV_EASE = 'cubic-bezier(.22,1,.36,1)';
function lvTo(v, was) {
  const p = $('.lv-pan', v); if (!was || !p) return;
  for (const b of $$('.lv-b', v)) { const a = was.at.get(b.dataset.set); if (a) b.querySelectorAll('i').forEach((i, k) => i.animate([{ transform: a[k] }, { transform: i.style.transform }], { duration: 480, easing: LV_EASE })); }
  if (lvWide.matches) return;
  /* from wherever it was: lowered, opened, pulled, or let down while an exercise was moved */
  const dy = was.y - (innerHeight - parseFloat(getComputedStyle(p).bottom) - p.offsetHeight);
  if (Math.abs(dy) > 1) p.animate([{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: 'none' }], { duration: 380, easing: LV_EASE });
  if (was.low === p.classList.contains('low') && was.p !== p.dataset.p) for (const c of p.children) if (!c.matches('.lv-grab')) c.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: LV_EASE });
}
/* the open exercise, and above all the set in hand, stay clear of the panel; the page moves only when it must */
function lvSee() {
  const v = S.lv; if (!v || !v.see || S.view !== 'session') return; v.see = false;
  const box = $('#view .lv-i.open'), pan = $('#view > .lv-pan'); if (!box || !pan) return;
  /* where things lie, not where an animation has them just now */
  const at = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; }, bar = $('.lv-b.now', box), r = at(box), b = bar && at(bar) + bar.offsetHeight, room = (lvBeside() ? innerHeight : pan.offsetTop) - 10, top = 10;
  let y = Math.max(scrollY, r + box.offsetHeight - room); if (r - y < top) y = r - top; if (b && b + 4 - y > room) y = b + 4 - room;
  /* the header is either there or gone, never cut in half */
  const H = Math.min(r - top, at($('#view .lv-main')) - top); if (y > 0 && y < H) y = y > scrollY ? H : 0;
  if (Math.abs(y - scrollY) > 1) scrollTo(0, Math.max(0, y));
}
/* ---------- what happens in it ---------- */
const lvBusy = () => !!(LG?.busy() || ND?.busy()) || !!document.activeElement?.closest?.('.lv-pan input, .lv-c input');
/* on to the next set; ms: once the bar just filled has been seen, its exercise closes and the next one opens */
function lvGo(s, ms = 0) {
  clearTimeout(lvMoveT);
  const run = () => { const v = S.lv; if (!v || v.sid !== s.id || cur() !== s || !liveOn(s) || v.peek) return; if (ms && lvBusy()) { lvMoveT = setTimeout(run, 250); return; }
    const n = lvNext(s); v.set = n ? n.st.id : null; v.item = n ? n.it.id : null; v.see = true; if (S.view === 'session') render(false); };
  if (ms) lvMoveT = setTimeout(run, ms); else run();
}
function lvLogged(s, f, rest) {
  const v = lvState(s), n = lvNext(s), ex = exOf(f.it.exId); clearTimeout(lvMoveT);
  v.touch.delete(f.st.id); v.carry = null; v.peek = false; v.at = performance.now(); v.see = true;
  v.after = !rest && !f.wu && !isCardio(ex) && !n?.g && (!n || n.it !== f.it) ? f.st.id : null;
  v.set = n ? n.st.id : null;
  /* a number it asks about (a typo?) keeps the exercise open until it's answered */
  if (n && n.it === f.it) v.item = f.it.id; else if (!f.it.sets.some(st => suspects().has(st.id))) lvGo(s, n?.g ? 460 : 1000);
}
/* a set taken back: its numbers go back to being hints, and it's the one in hand */
function lvUndone(s, f) {
  const v = lvState(s), st = f.st; clearTimeout(lvMoveT);
  for (const [a, b] of [['w', 'pw'], ['r', 'pr'], ['t', 'pt'], ['d', 'pd']]) if (st[a] != null) { st[b] = st[a]; st[a] = null; }
  delete st.rir; if (S.lastTick === st.id) { S.lastTick = null; if (restingIn(s)) { S.rest = null; saveRest(); } }
  Object.assign(v, { set: st.id, item: f.it.id, peek: true, after: null, see: true, at: 0 });
}
const lvPick = (s, f, focus) => { const v = lvState(s); clearTimeout(lvMoveT); Object.assign(v, { set: f.st.id, item: f.it.id, peek: true, carry: null, see: true }); render(false); if (focus) $(`#view .lv-pan input[data-f="${focus}"]`)?.focus({ preventScroll: true }); };
function lvOpenItem(id) {
  const s = cur(), it = s && s.items.find(x => x.id === id); if (!it) return; const x = lvOpen(it) || lvSets(it).find(y => !y.wu);
  if (x) return lvPick(s, x); const v = lvState(s); clearTimeout(lvMoveT); Object.assign(v, { set: null, item: id, peek: true, see: true }); render(false);
}
/* a number changed in the panel: a set still to do keeps it as its hint, and the later ones that had the same number
   take it too (a drop or a lighter set keeps its own) */
function lvHintTo(s, x, f, val) {
  const v = lvState(s), own = { w: 'w', r: 'r', ct: 't', cd: 'd' }[f], k = 'p' + own, id = x.st.id + f, get = st => st[own] ?? st[k], was = get(x.st), eq = a => a == null ? was == null : was != null && Math.abs(a - was) < .01;
  if (v.carry?.id !== id) v.carry = { id, to: x.wu || own === 't' || own === 'd' ? [] : x.it.sets.slice(x.i + 1).filter(st => !lvOn(st) && eq(get(st))) };
  for (const st of [x.st, ...v.carry.to]) if (!lvOn(st)) { st[k] = val; if (st[own] != null) st[own] = null; }
  v.touch.add(x.st.id);
}
const LV_STEP = { w: () => loadStep(), r: () => 1, ct: () => 1, cd: ex => { const { how, du } = cMeasure(ex); return du === 'm' ? how === 'swim' ? 25 : 100 : .1; } };
/* − and + (held, they keep going) */
function lvAdj(el) {
  const s = cur(), v = S.lv, x = liveOn(s) && v && v.set && findSet(s, v.set), inp = $(`#view .lv-pan input[data-f="${el.dataset.k}"]`); if (!x || !inp) return false;
  const f = el.dataset.k, ex = exOf(x.it.exId), step = LV_STEP[f](ex), min = f === 'r' ? 1 : 0, now = f === 'ct' ? (parseTime(inp.value) || 0) / 60 : parseFloat(inp.value.replace(',', '.')) || 0;
  const to = Math.max(min, Math.round((now + +el.dataset.d * step) * 100) / 100); if (to === now && inp.value !== '') { buzz([12, 40, 12]); return false; }
  inp.value = f === 'ct' ? fmtDur(to * 60) || '0' : String(to); inp.dispatchEvent(new Event('input', { bubbles: true })); buzz(6); return true;
}
/* an exercise's sets all logged at once, as they're hinted; or the exercise gone. Either can be taken back */
function lvBack(s, text) {
  const was = clone(s.items), t = S.lastTick;
  return () => toast(text, { label: 'Undo', fn: () => { const s2 = S.sessions.get(s.id); if (!s2 || s2.endedAt) return; s2.items = was; S.lastTick = t; S.lv = null; queue('s:' + s2.id, 0); render(false); } });
}
function lvAll(id) {
  const s = cur(), it = s && s.items.find(x => x.id === id); if (!it || !liveOn(s)) return; const open = it.sets.filter(st => !lvOn(st)), c = isCardio(exOf(it.exId));
  if (!open.length || open.some(st => !(+(c ? lvT(st) : lvR(st)) > 0))) { render(false); if (open.length) { toast(c ? 'Add the time first' : 'Add reps first'); lvOpenItem(id); } return; }
  const say = lvBack(s, `${plural(open.length, 'set')} logged`), v = lvState(s);
  for (const st of open) { if (c) { st.t = st.t ?? st.pt; if (itemMetrics(it).includes('d')) st.d = st.d ?? st.pd; } else { st.w = st.w ?? st.pw; st.r = st.r ?? st.pr; } st.done = true; v.touch.delete(st.id); }
  S.rirAsk = S.rirTip = null; queue('s:' + s.id, 300); buzz(12, 'done'); compute(); if (!v.peek && !restingIn(s)) { v.after = null; v.set = null; } lvState(s); if (v.item && lvDone(s.items.find(x => x.id === v.item))) lvGo(s); render(false); say();
}
function lvDrop(id) {
  const s = cur(), k = s ? s.items.findIndex(x => x.id === id) : -1; if (k < 0 || !liveOn(s)) return; const it = s.items[k], say = lvBack(s, `${exOf(it.exId)?.name || 'Exercise'} removed`), v = lvState(s);
  s.items.splice(k, 1); cleanGroups(s); if (S.lastTick && !findSet(s, S.lastTick)) S.lastTick = null;
  if (v.item === id) { clearTimeout(lvMoveT); Object.assign(v, { item: undefined, set: null, peek: false, after: null, see: true }); }
  queue('s:' + s.id, 0); buzz(10); render(false); say();
}
/* the first time, a line under the sets says how they slide, and the set in hand shows it; it goes with the first slide */
const LV_HINT = 'sg-lv-hint', lvHint = () => { try { return coarse.matches && !localStorage.getItem(LV_HINT); } catch { return false; } };
function lvLearnt() { try { localStorage.setItem(LV_HINT, '1'); } catch { /* storage off */ } }
let lvNudged = false;
function lvNudge() {
  if (lvNudged || !lvHint() || calm()) return; lvNudged = true;
  setTimeout(() => { const f = $('#view .lv-b.now:not(.ok) .f'); if (f && !lvBusy() && lvHint()) f.animate([{ transform: lvX(0), opacity: .3 }, { transform: lvX(30), opacity: .3, offset: .45 }, { transform: lvX(0), opacity: .3 }], { duration: 1100, easing: 'ease-in-out' }); }, 1100);
}
/* the session's note, from its ⋯ */
function sessNote() {
  const s = cur(); if (!s) return;
  openSheet(`<div class="sh-h"><h3>Session note</h3>${xBtn()}</div><div class="nt-w"><textarea class="field note-f" data-f="notes" maxlength="4000" rows="4" placeholder="How it felt, sleep, anything worth remembering">${esc(s.notes || '')}</textarea><div class="nt-b"><button class="btn sm" id="sn-ok">${roll('Done')}</button></div></div>`, r => {
    const t = r.querySelector('textarea'); r.querySelector('#sn-ok').onclick = closeSheet; sheetAfter = () => { if (S.view === 'session') render(false); }; setTimeout(() => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 60); });
}

/* ---------- History ---------- */
/* filters: split (deleted ones too), exercise, muscle group, tag, PR kind and a date range; they combine with the search */
const hfOn = f => !!(f.split || f.ex || f.muscle || f.tag || f.pr || f.from || f.to);
const PR_FILTER = { any: 'Any PR', w: 'Weight PRs', r: 'Rep PRs', wr: 'Weight + rep PRs' };
const FILTER_ICON = '<svg class="ico" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const startOfDay = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const DATE_RANGES = [['today', 'Today', () => [startOfDay(Date.now()), null]], ['7', 'Last 7 days', () => [startOfDay(Date.now() - 6 * 864e5), null]], ['30', 'Last 30 days', () => [startOfDay(Date.now() - 29 * 864e5), null]],
  ['month', 'This month', () => { const d = new Date(); return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), null]; }], ['90', 'Last 3 months', () => [startOfDay(Date.now() - 89 * 864e5), null]],
  ['year', 'This year', () => [new Date(new Date().getFullYear(), 0, 1).getTime(), null]]];
const nextMonth = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); };
/* the month the list is narrowed to, when its dates are exactly one month (from Go to month) */
const hfMonth = f => !f.range && f.from && f.to && f.from === monthOf(f.from) && f.to === nextMonth(f.from) ? f.from : null;
function hfDateText(f) {
  if (!f.from && !f.to) return null;
  if (hfMonth(f)) return monYear(f.from);
  const r = DATE_RANGES.find(x => x[0] === f.range); if (r) return r[1];
  return `${f.from ? fmtDate(f.from) : '…'} – ${f.to ? fmtDate(f.to - 864e5) : 'now'}`;
}
function vHistory() {
  const f = S.hf;
  return pageTop('Logbook', `<span class="lbl">${plural(S.sessions.size, 'session')}</span>`) + `${lbHead('history', 'rv')}
  <div class="hsearch rv"><input class="search" data-f="q" data-act="hf-open" placeholder="Exercise, tag or note" value="${esc(S.q)}" autocomplete="off" aria-label="Search history">
  <button class="iconbtn hf-tog${f.open || hfOn(f) ? ' on' : ''}" data-act="hf-toggle" aria-label="Filters" aria-expanded="${f.open || hfOn(f)}" aria-controls="hfil">${FILTER_ICON}</button></div>
  <div id="hfil">${hfHTML()}</div>
  <div id="hlist" class="rv">${historyList()}</div>`;
}
function hfHTML() {
  const f = S.hf; if (!f.open && !hfOn(f)) return '';
  const sp = f.split && splitOf(f.split);
  const chip = (k, label, val) => `<button class="chip hf-c${val ? ' on' : ''}" data-act="hf-pick" data-k="${k}" aria-haspopup="dialog"><span>${val ? esc(val) : label}</span>${ICON.down}</button>`;
  return `<div class="hf"><div class="hf-row">${chip('date', 'Date', hfDateText(f))}${chip('split', 'Split', sp && sp.name)}${chip('ex', 'Exercise', f.ex && (exOf(f.ex)?.name || 'Exercise'))}${chip('muscle', 'Muscle', f.muscle)}${labelUse().all.length || f.tag ? chip('tag', 'Tag', f.tag) : ''}${chip('pr', 'PR', f.pr && PR_FILTER[f.pr])}</div>
  ${hfOn(f) ? `<button class="hf-clear lbl" data-act="hf-clear">${roll('Clear filters')}</button>` : ''}</div>`;
}
function hfMatch(s, f) {
  if (f.split && s.splitId !== f.split) return false;
  if (f.ex && !s.items.some(it => it.exId === f.ex)) return false;
  if (f.muscle && !s.items.some(it => exOf(it.exId)?.muscle === f.muscle)) return false;
  if (f.tag && !s.items.some(it => itemTags(it).some(t => sameName(t, f.tag)))) return false;
  if (f.pr && !(f.pr === 'any' ? S.A.sess.get(s.id)?.prs.length : S.A.rec.events.some(e => e.sid === s.id && e.kind === f.pr))) return false;
  if (f.from && s.startedAt < f.from) return false;
  if (f.to && s.startedAt >= f.to) return false;
  return true;
}
/* History shows the newest sessions first, a page at a time: the next page loads as the end of the list comes into
   view (or with the button). Searching or filtering starts again from the first page. */
/* a week's name in the Logbook: This week, Last week, then its dates (with the year once it isn't this one) */
function weekName(k) {
  const now = weekStart(Date.now()), a = new Date(k), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6), M = d => MONTHS[d.getMonth()].slice(0, 3);
  if (k === now) return 'This week';
  if (k === weekStart(now - 36e5)) return 'Last week';
  return `${a.getDate()}${a.getMonth() === b.getMonth() ? '' : ' ' + M(a)} – ${b.getDate()} ${M(b)}${b.getFullYear() === new Date().getFullYear() ? '' : ' ' + b.getFullYear()}`;
}
/* This week, at the top of the list: a brighter card than the weeks before it, with its seven days as a chart and its
   sessions under them. A day's bar is full when it matches what the same workout lifted last week; the days to come show
   that as their target. */
const sameWorkout = (a, b) => a.splitId ? a.splitId === b.splitId && a.splitDay === b.splitDay : sessName(a) === sessName(b);
function weekNow(ss) {
  const now = Date.now(), k = weekStart(now), w = weekChart(sorted(), { k, now, vol: volOf, same: sameWorkout }); if (!w.n && !ss.length && w.ref == null) return '';
  const cd = !w.v ? ss.reduce((n, s) => n + (S.A.sess.get(s.id)?.ct || 0), 0) : 0, big = !w.n ? '' : cd ? fmtMin(cd) : fmtVol(w.v), d = w.v - w.rv;
  const rd = w.ref == null ? null : new Date(w.ref), than = !rd ? '' : w.ref === shiftWeek(k, -1) ? 'last week' : `the week of ${rd.getDate()} ${MON3(rd.getMonth())}`, by = dayKey(now) === dayKey(shiftWeek(k, 1) - 36e5) ? '' : ` by ${dayName(now)}`;
  const line = w.deload ? 'A deload week, lighter on purpose' : !w.n ? (w.rv ? `Nothing yet. ${than[0].toUpperCase()}${than.slice(1)}: ${fmtVol(w.rv)}${by}` : 'Nothing yet this week') : cd ? 'of cardio so far' : !w.ref ? 'lifted so far'
    : Math.abs(d) < Math.max(50, w.rv * .005) ? `same as ${than}${by}` : `<b${d > 0 ? ' class="up"' : ''}>${fmtVol(Math.abs(d))} ${d > 0 ? 'more' : 'less'}</b> than ${than}${by}`;
  return `<section class="lw now"><div class="lw-h"><h2>This week</h2><span class="lbl"><b>${w.n} of ${S.profile.target || 3}</b> sessions</span></div>
    <p class="lw-t">${big ? `<b>${big.replace(/ (.*)$/, '<small> $1</small>')}</b>` : ''}<span>${line}</span></p>${weekBars(w, than)}${ss.length ? `<div class="lw-l">${ss.map(x => rowDel(x)).join('')}</div>` : ''}</section>`;
}
/* the seven days: a tube for each with something in it. No names or numbers: the sessions under them have those */
function weekBars(w, than) {
  return `<div class="lw-c">${w.days.map((x, i) => {
    const l = x.list.length ? x.list : x.plan, done = x.list.length > 0, day = dayName(x.t), name = l.length ? `${sessName(l[0])}${l.length > 1 ? ` +${l.length - 1}` : ''}` : '';
    const cap = `<small>${x.today ? 'Today' : day.slice(0, 3)}</small>`, cls = `lw-d${done ? '' : l.length ? ' to' : ' off'}${x.today ? ' now' : ''}`;
    if (!done) return `<span class="${cls}" aria-hidden="true">${l.length ? '<span class="lw-f"></span>' : '<i class="lw-o"></i>'}${cap}</span>`;
    const p = x.v && x.rv && !w.deload ? Math.round((x.v / x.rv - 1) * 100) : null, f = p == null ? 100 : Math.max(8, Math.min(100, x.v / x.rv * 100));
    return `<button class="${cls}" data-act="wk-day" data-s="${l[0].id}" aria-label="${esc(name)}, ${day}${x.v ? `, ${fmtVol(x.v)}` : ''}${p == null ? '' : p ? `, ${Math.abs(p)}% ${p > 0 ? 'more' : 'less'} than ${than}` : `, same as ${than}`}"><span class="lw-f"><i style="height:${f.toFixed(1)}%;--n:${i}"></i></span>${cap}</button>`;
  }).join('')}</div>`;
}
const H_PAGE = 60;
let hShown = H_PAGE, hKey = '';
function historyList() {
  const q = S.q.trim().toLowerCase(), f = S.hf, on = hfOn(f); let list = sorted();
  const key = q + '|' + JSON.stringify(f); if (key !== hKey) { hKey = key; hShown = H_PAGE; }
  if (q) list = list.filter(s => sessName(s).toLowerCase().includes(q) || s.items.some(it => (exOf(it.exId)?.name || '').toLowerCase().includes(q) || itemTags(it).some(t => t.toLowerCase().includes(q))) || (s.notes || '').toLowerCase().includes(q) || ('deload'.startsWith(q) && q.length >= 3 && !!s.deload));
  if (on) list = list.filter(s => hfMatch(s, f));
  if (!list.length) return `<div class="empty"><b>${q || on ? 'No sessions match.' : 'Nothing logged yet.'}</b>${on ? 'Try fewer filters, or a wider date range.' : q ? 'Try an exercise name, like “squat”.' : 'Your sessions will collect here, week by week.'}</div>`;
  /* by week, each totalled over everything that matched, so a week split across pages still shows its whole count */
  const mk = s => weekStart(s.startedAt), tot = new Map();
  for (const s of list) { const k = mk(s), t = tot.get(k) || { n: 0, vol: 0 }; t.n++; t.vol += S.A.sess.get(s.id)?.vol || 0; tot.set(k, t); }
  const by = new Map(); for (const s of list.slice(0, hShown)) { const k = mk(s); if (!by.has(k)) by.set(k, []); by.get(k).push(s); }
  const now = weekStart(Date.now()), all = !q && !on;
  let h = all ? weekNow(by.get(now) || []) : `<div class="hf-n lbl">${plural(list.length, 'session')} found</div>`;
  for (const [k, ss] of by) { if (all && k === now) continue; const t = tot.get(k);
    h += `<section class="lw"><div class="month"><h2>${weekName(k)}</h2><span class="lbl">${plural(t.n, 'session')} · ${fmtVol(t.vol)}</span></div><div class="lw-b">${ss.map(x => rowDel(x)).join('')}</div></section>`; }
  if (list.length > hShown) h += `<div class="h-more"><button class="btn ghost sm" data-act="h-more">${roll(`Show older sessions (${list.length - hShown})`)}</button></div>`;
  return h;
}
/* draw the list again, and load the next page by itself when its end scrolls into view */
let hObs = null;
function drawHList() {
  const b = $('#hlist'); if (b) b.innerHTML = historyList();
  wireHMore();
}
/* a week's heading that has stopped at the top paints the page behind it (.month.stuck) */
let stObs = null;
function stickWatch() {
  if (stObs) { stObs.disconnect(); stObs = null; }
  const all = S.view === 'history' && 'IntersectionObserver' in window ? $$('#hlist .month') : []; if (!all.length) return;
  const top = parseFloat(getComputedStyle(all[0]).top) || 0;
  stObs = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('stuck', e.intersectionRatio < 1 && e.boundingClientRect.top <= top + 1); }, { rootMargin: `${-top - 1}px 0px 0px 0px`, threshold: [.98, 1] });
  for (const m of all) stObs.observe(m);
}
function wireHMore() {
  stickWatch();
  if (hObs) { hObs.disconnect(); hObs = null; }
  const m = $('#hlist .h-more'); if (!m || !('IntersectionObserver' in window)) return;
  hObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { hObs.disconnect(); hObs = null; hShown += H_PAGE; drawHList(); } }, { rootMargin: '0px 0px 600px 0px' });
  hObs.observe(m);
}
const hfRefresh = () => { const a = $('#hfil'), t = $('.hf-tog'); if (a) a.innerHTML = hfHTML(); drawHList(); if (t) { const on = S.hf.open || hfOn(S.hf); t.classList.toggle('on', on); t.setAttribute('aria-expanded', on); } };
/* one filter's choices in a sheet: "Any" first, then each option with how many sessions it has */
function hfSheet(k) {
  const f = S.hf, all = sorted(), count = fn => all.filter(fn).length;
  const pick = (title, rows, cur, set, search = false) => {
    const draw = q => { const ql = (q || '').trim().toLowerCase(), rs = rows.filter(r => !ql || r.label.toLowerCase().includes(ql));
      return `<button class="row hf-o${cur == null ? ' on' : ''}" data-hfv=""><span class="row-m"><span class="t">Any</span></span>${cur == null ? ICON.check : ''}</button>` +
        (rs.map(r => `<button class="row hf-o${r.v === cur ? ' on' : ''}" data-hfv="${esc(r.v)}"><span class="row-m"><span class="t">${esc(r.label)}</span>${r.sub ? `<span class="sub">${r.sub}</span>` : ''}</span>${r.v === cur ? ICON.check : ''}</button>`).join('') || `<div class="empty">Nothing matches.</div>`); };
    openSheet(`<div class="sh-h"><h3>${title}</h3>${xBtn()}</div>
    ${search ? `<input class="search" id="hf-q" placeholder="Search" autocomplete="off" style="margin-bottom:10px">` : ''}<div class="list hf-list" id="hf-l">${draw('')}</div>`, r => {
      const l = r.querySelector('#hf-l');
      l.addEventListener('click', e => { const b = e.target.closest('[data-hfv]'); if (!b) return; set(b.dataset.hfv || null); closeSheet(); hfRefresh(); });
      r.querySelector('#hf-q')?.addEventListener('input', e => { l.innerHTML = draw(e.target.value); });
    });
  };
  if (k === 'split') {
    const ids = [...new Set([...S.splits.keys(), ...all.map(s => s.splitId).filter(Boolean)])].map(splitOf).filter(Boolean);
    return pick('Filter by split', ids.map(sp => ({ v: sp.id, label: sp.name, sub: `${plural(count(s => s.splitId === sp.id), 'session')}${sp.deleted ? ' · deleted split' : ''}` })), f.split, v => { f.split = v; });
  }
  if (k === 'ex') {
    const n = new Map(); for (const s of all) for (const id of new Set(s.items.map(it => it.exId))) n.set(id, (n.get(id) || 0) + 1);
    const rows = [...n].map(([id, c]) => ({ e: exOf(id), c })).filter(x => x.e).sort((a, b) => b.c - a.c || a.e.name.localeCompare(b.e.name));
    return pick('Filter by exercise', rows.map(x => ({ v: x.e.id, label: x.e.name, sub: `${esc(x.e.muscle)} · ${plural(x.c, 'session')}` })), f.ex, v => { f.ex = v; }, true);
  }
  if (k === 'muscle') {
    const n = new Map(); for (const s of all) for (const m of new Set(s.items.map(it => exOf(it.exId)?.muscle).filter(Boolean))) n.set(m, (n.get(m) || 0) + 1);
    return pick('Filter by muscle group', [...n].sort((a, b) => b[1] - a[1]).map(([m, c]) => ({ v: m, label: m, sub: plural(c, 'session') })), f.muscle, v => { f.muscle = v; });
  }
  if (k === 'tag') {
    return pick('Filter by tag', labelUse().all.map(x => ({ v: x.name, label: x.name, sub: plural(count(s => hfMatch(s, { tag: x.name })), 'session') })), f.tag, v => { f.tag = v; }, true);
  }
  if (k === 'pr') {
    return pick('Filter by PR', Object.entries(PR_FILTER).map(([v, label]) => ({ v, label, sub: plural(count(s => hfMatch(s, { pr: v })), 'session') })), f.pr, v => { f.pr = v; });
  }
  /* dates: a preset, or any range */
  const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  openSheet(`<div class="sh-h"><h3>Filter by date</h3>${xBtn()}</div>
  <div class="list hf-list">${[['', 'Any time'], ...DATE_RANGES].map(([v, label]) => { const cur = (f.range || '') === v && (v || !f.from && !f.to); return `<button class="row hf-o${cur ? ' on' : ''}" data-hfd="${v}"><span class="row-m"><span class="t">${label}</span></span>${cur ? ICON.check : ''}</button>`; }).join('')}<button class="row hf-o${hfMonth(f) ? ' on' : ''}" data-act="hf-month"><span class="row-m"><span class="t">${hfMonth(f) ? hfDateText(f) : 'One month…'}</span></span>${hfMonth(f) ? ICON.check : ''}</button></div>
  <span class="lbl" style="display:block;margin:16px 0 8px">Or choose dates</span>
  <div class="hf-dates"><label><span class="lbl">From</span><input class="field" type="date" id="hf-from" value="${f.from && !f.range ? iso(f.from) : ''}"></label><label><span class="lbl">To</span><input class="field" type="date" id="hf-to" value="${f.to && !f.range ? iso(f.to - 864e5) : ''}"></label></div>
  <div class="btns"><button class="btn" id="hf-apply">Apply dates</button></div>`, r => {
    r.querySelectorAll('[data-hfd]').forEach(b => b.onclick = () => { const v = b.dataset.hfd, x = DATE_RANGES.find(d => d[0] === v); [f.from, f.to] = x ? x[2]() : [null, null]; f.range = x ? v : null; closeSheet(); hfRefresh(); });
    r.querySelector('#hf-apply').onclick = () => {
      const day = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
      const a = r.querySelector('#hf-from').value, b = r.querySelector('#hf-to').value;
      if (!a && !b) return toast('Pick a start or end date');
      let from = a ? day(a) : null, to = b ? day(b) + 864e5 : null;
      if (from && to && from >= to) [from, to] = [to - 864e5, from + 864e5];
      Object.assign(f, { from, to, range: null }); closeSheet(); hfRefresh();
    };
  });
}

/* ---------- Exercises ---------- */
function vExercises() {
  const active = S.library.filter(e => !e.archived), custom = active.filter(e => !e.isDefault).length;
  return pageTop('Exercises', `<span class="lbl">${active.length} total · ${custom} custom</span>`) + `
  <div class="rv pagehead"><h1 class="h1">Exercises</h1>
  <div class="ph-a"><button class="iconbtn ph-new" data-act="new-ex" aria-label="Add exercise">${ICON.plus}<span>Add exercise</span></button><button class="iconbtn" data-act="lib-menu" aria-label="Library options">${ICON.dots}</button></div></div>
  ${mapCard()}
  <div class="toolbar rv"><input class="search" data-f="exq" placeholder="Search exercises" value="${esc(S.exq)}" autocomplete="off"></div>
  <div class="hscroll rv" id="exm">${muscleChips()}</div>
  <div id="exlist" class="rv">${exList()}</div>`;
}
const muscleChips = () => ['', ...muscles(), ...(S.library.some(e => isCardio(e) && !e.archived) && !muscles().includes('Cardio') ? ['Cardio'] : []), 'Custom'].map(m => `<button class="chip${S.exm === m ? ' on' : ''}" data-act="exm" data-m="${esc(m)}">${esc(m || 'All')}</button>`).join('') + `<button class="chip chip-edit" data-act="edit-muscles">${ICON.plus.replace('class="ico"', 'class="ico" style="width:14px;height:14px"')}Edit groups</button>`;
function exList() {
  const q = S.exq.trim().toLowerCase(), m = S.exm;
  const match = e => (!q || e.name.toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q)) && (!m || (m === 'Custom' ? !e.isDefault : m === 'Cardio' ? isCardio(e) || e.muscle === 'Cardio' : e.muscle === m));
  const lib = S.library.filter(e => !e.archived && match(e)).sort((a, b) => a.name.localeCompare(b.name));
  const arch = S.library.filter(e => e.archived && match(e)).sort((a, b) => a.name.localeCompare(b.name));
  let h = '';
  if (!lib.length) h = `<div class="empty"><b>${q || m ? 'No exercises match.' : 'Your list is empty.'}</b>${q ? `Add “${esc(S.exq.trim())}” as a new exercise with the button above.` : 'Add one with the button above, or restore the default list from the menu.'}</div>`;
  const groups = new Map(); for (const e of lib) { if (!groups.has(e.muscle)) groups.set(e.muscle, []); groups.get(e.muscle).push(e); }
  const wk = new Map(muscleSets(7)), order = [...muscles(), ...[...groups.keys()].filter(k => !muscles().includes(k))];
  for (const mg of order) { const es = groups.get(mg); if (!es) continue;
    h += `<div class="mg"><div class="gh"><h2>${esc(mg)}</h2><span class="lbl">${wk.get(mg) ? plural(wk.get(mg), 'set') + ' in 7 days' : es.length}</span></div><div class="list">${es.map(exRow).join('')}</div></div>`; }
  if (arch.length) h += `<div class="gh"><button class="lbl" data-act="toggle-arch">${roll((S.showArchived ? 'Hide' : 'Show') + ' removed (' + arch.length + ')')}</button><span class="lbl">Kept for history</span></div>${S.showArchived ? `<div class="list">${arch.map(exRow).join('')}</div>` : ''}`;
  return h;
}
/* the top of Exercises: the figure, each muscle as dark as the sets it got in the last seven days, and the numbers
   beside it. With a muscle picked (on the figure or in the filter row), what that muscle has done */
function mapSide() {
  const sets = new Map(muscleSets(7)), m = S.exm && S.exm !== 'Custom' && S.exm !== 'Cardio' ? S.exm : '', n = sets.get(m) || 0;
  const num = (v, t) => `<div class="bm-n"><b>${v}</b><span>${t}</span></div>`;
  if (m) {
    const l = S.library.filter(e => !e.archived && e.muscle === m).map(e => ({ e, x: S.A.ex.get(e.id) })).filter(o => o.x), last = Math.max(0, ...l.map(o => o.x.last));
    const top = l.map(o => ({ n: o.e.name, d: monthGain(o.x.pts) })).filter(o => o.d > 0).sort((a, b) => b.d - a.d)[0], wk = muscleWeeks(m, 8), max = Math.max(...wk);
    return `<span class="lbl">${esc(m)}</span>${num(n, `${n === 1 ? 'set' : 'sets'}`)}<p>${last ? `Trained ${dayAgo(last)}` : 'Not trained yet'}</p>${top ? `<p class="bm-up"><b>↑ ${fmtW(top.d)} ${unit()}</b> ${esc(top.n)}</p>` : ''}${max ? `<div class="bm-w" role="img" aria-label="Sets a week, the last 8 weeks: ${wk.join(', ')}">${wk.map(v => `<i style="height:${Math.max(6, Math.round(v / max * 100))}%"></i>`).join('')}</div><span class="lbl bm-wl">8 weeks</span>` : ''}`;
  }
  const r = [...sets], tot = r.reduce((a, b) => a + b[1], 0), max = r[0]?.[1] || 1;
  if (!tot) return `<span class="lbl">Last 7 days</span><h3>${S.sessions.size ? 'Rested and ready' : 'Yours to fill in'}</h3><p>Each set you log fills in the muscle it works.</p><p>Tap a muscle to see its lifts.</p>`;
  return `<span class="lbl">Last 7 days</span>${num(tot, tot === 1 ? 'set' : 'sets')}<div class="bm-t">${r.slice(0, 10).map(([k, v]) => `<span><em>${esc(k)}</em><b>${v}</b><i style="width:${Math.round(v / max * 100)}%"></i></span>`).join('')}</div>`;
}
const dayAgo = t => { const n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return n < 1 ? 'today' : n < 2 ? 'yesterday' : n < 14 ? `${n} days ago` : fmtDate(t); };
/* sets of a muscle in each of the last n seven days, the newest last */
function muscleWeeks(m, n) {
  const w = Array(n).fill(0), t = Date.now();
  for (const s of S.sessions.values()) { const i = Math.floor((t - s.startedAt) / 6048e5); if (i < 0 || i >= n) continue; for (const it of s.items) if (exOf(it.exId)?.muscle === m) w[n - 1 - i] += it.sets.filter(counted).length; }
  return w;
}
const mapCard = () => `<section class="card bm rv" id="exmap"><div class="bm-s">${mapSide()}</div>${bodyMap(new Set([...muscles(), ...S.library.map(e => e.muscle)]), new Map(muscleSets(7)), S.exm)}</section>`;
/* a muscle picked or let go: the words and the list change, the figure only changes colour */
function pickMuscle(m) {
  S.exm = m; const row = $('#exm'), chips = fluidCapture(row); row.innerHTML = muscleChips(); fluidApply(row, chips); flowIn($('#view'), () => { $('#exlist').innerHTML = exList(); });
  const c = $('#exmap'), on = row.querySelector('.on'); c.querySelector('.bm-s').innerHTML = mapSide(); riseIn([...c.querySelector('.bm-s').children], 0, 6, .15); bodyPick(c.querySelector('.bm-f'), m);
  glassLook();
  if (on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
}
/* a row of the Exercises list: a lift never logged says so under its name, with no number beside it. A tap opens its
   page, which has Edit; holding it goes straight to Edit */
function exRow(e) {
  const wide = S.exm && S.exm !== 'Custom' && !S.exq, row = (sub, n, l, line, up) => `<button class="exrow${line ? ' ln' : ''}${line && wide ? ' wide' : ''}" data-act="open-ex" data-id="${e.id}" data-long><span class="row-m"><span class="n">${esc(e.name)}${e.isDefault ? '' : '<span class="badge acc">Custom</span>'}${e.archived ? '<span class="badge">Removed</span>' : ''}</span><span class="sub">${sub}</span></span>${n && line ? (wide ? W.curve(W.points(line)) : W.spark(line)) : ''}${n ? `<span class="v">${n}<small${up ? ' class="up"' : ''}>${l}</small></span>` : ''}</button>`;
  if (isCardio(e)) { const r = S.A.cr.ex.get(e.id); return row(r ? `${plural(r.n, 'session')} · last ${fmtDate(r.last)}` : 'Not logged yet', r && fmtDur(r.long.v), 'longest'); }
  const x = S.A.ex.get(e.id), bw = e.kind === 'bw' ? 'Bodyweight · ' : '';
  const g = x && monthGain(x.pts);
  return row(x ? `${plural(x.n, 'session')} · ${fmtDate(x.last)}` : bw ? bw + 'not logged yet' : 'Not logged yet', x && fmtW(x.best), g ? `<span class="vh">${g > 0 ? 'up' : 'down'} </span><span aria-hidden="true">${g > 0 ? '↑' : '↓'} </span>${fmtW(Math.abs(g))}<span class="vh"> ${unit()} in 30 days</span>` : g === null ? 'e1RM' : 'steady', x && x.pts.filter((p, i, l) => i === l.length - 1 || !S.sessions.get(p.sid)?.deload).slice(wide ? -30 : -14).map(p => p.v), g > 0);
}
function vExercise() {
  if (isCardio(exOf(S.arg))) return vCardio(exOf(S.arg));
  const ex = exOf(S.arg), k = ex.id, x = S.A.ex.get(k), on = '';
  /* your 1RM: the higher of one set by hand and the best estimate, for the lift the page follows */
  const so = savedOrm(k), est = x ? x.best : 0, orm = Math.max(so?.kg || 0, est), byHand = !!so && so.kg >= est - 1e-6;
  const lf = S.exLabel && S.exLabel.id === ex.id ? S.exLabel.v : null;
  const hist = []; for (const s of sorted()) { for (const it of s.items) if (it.exId === ex.id && (!lf || itemTags(it).some(t => sameName(t, lf)))) { const sets = it.sets.filter(st => +st.r > 0); if (sets.length) hist.push({ s, sets, it }); } if (hist.length >= 12) break; }
  const bs = x?.bestSet;
  /* sets of it that look like typos, newest first, each opening its session ready to fix */
  const sus = [...suspects().entries()].filter(([, v]) => v.exId === ex.id).map(([id, v]) => ({ id, v, s: S.sessions.get(v.sid) })).filter(o => o.s).sort((a, b) => b.s.startedAt - a.s.startedAt);
  const susCard = sus.length ? `<section class="card span rv sus-card"><div class="card-h"><span class="lbl">${sus.length === 1 ? '1 set looks' : `${sus.length} sets look`} like a typo</span></div>
    ${sus.slice(0, 5).map(o => { const st = o.s.items.flatMap(i => i.sets).find(z => z.id === o.id); const w = +(st.w ?? st.pw) || 0; return `<div class="sus-row"><span><b>${w ? `${fmtW(w)} ${unit()} × ${st.r}` : `${st.r} reps`}</b> <span class="muted">· ${fmtDate(o.s.startedAt)}${susUsual(o.v) ? ` · ${susUsual(o.v)}${o.v.kind === 'r' ? ' reps' : ''}` : ''}</span></span><button class="btn sm" data-act="sus-open" data-id="${o.s.id}">${roll('Fix it')}</button></div>`; }).join('')}
    <p class="muted sus-why">Left out of your records, estimated max and the coach until you fix it, or keep it as it is.</p></section>` : '';
  return `<header class="s-top x-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button><h1 class="h1">${esc(ex.name)}${ex.isDefault ? '' : ' <span class="badge acc">Custom</span>'}</h1><button class="btn ghost sm" data-act="edit-ex" data-id="${ex.id}">${roll('Edit')}</button></header>
  <div class="x-sub rv"><p class="muted">${esc(ex.muscle)} · ${ex.kind === 'bw' ? 'Bodyweight (load = bodyweight + added)' : 'Weighted'}${ex.archived ? ' · removed from list' : ''}</p><div class="ex-pnote">${noteLine(ex, true)}</div></div>
  <div class="dash">${susCard}
    <div class="card span rv orm-card"><div class="card-h"><span class="lbl">1RM${on} · ${unit()}</span><button class="btn ghost sm" data-act="edit-orm" data-id="${esc(k)}">${roll(so ? 'Edit' : 'Set 1RM')}</button></div>
      <div class="bignum md">${big(orm ? fmtW(roundW(orm)) : '–')}</div>
      <p class="muted orm-f">${byHand ? `Set by you ${fmtDate(so.at || Date.now())}${est ? `<br>best estimate ${fmtW(roundW(est))} ${unit()}` : ''}` : bs ? `From ${fmtW(loadOf(bs, ex))} ${unit()} × ${bs.r}<br>${fmtDate(x.bestT)}` : 'No sets yet'}</p>${trend(x)}${exNext(ex)}</div>
    ${recordsCard(ex, k)}
    ${exGoalCard(ex)}
    <section class="card span rv"><div class="card-h"><span class="lbl">Recent sets${lf ? ` · ${esc(lf)}` : ''}</span>${labelUse().ex(ex.id).length ? `<button class="btn ghost sm" data-act="tags" data-id="${ex.id}">${roll('Edit tags')}</button>` : ''}</div>${labelFilter(ex, lf)}
    ${hist.length ? hist.map(h => `<button class="hist-s" data-act="open" data-id="${h.s.id}" style="width:100%"><span class="term">${fmtDate(h.s.startedAt)}${dlTag(h.s)}</span><span class="sl">${itemTags(h.it).length ? `<span class="hs-t">${tagChips(h.it)}</span>` : ''}${setRun(h.sets)}</span></button>`).join('') : `<div class="empty">No sets logged for this exercise yet.</div>`}</section>
  </div>`;
}
/* a cardio exercise: its records (longest, farthest, fastest), minutes per session, totals and recent bouts */
const HOW_TEXT = { road: 'pace per km', ride: 'speed', row: 'pace per 500 m', swim: 'pace per 100 m' };
function vCardio(ex) {
  const r = S.A.cr.ex.get(ex.id), { how, du } = cMeasure(ex), u = unit();
  const howText = how === 'road' && u === 'lb' ? 'pace per mile' : HOW_TEXT[how];
  const bouts = []; for (const s of sorted()) { for (const it of s.items) if (it.exId === ex.id) for (const st of it.sets) if (+st.t > 0) bouts.push({ s, st }); if (bouts.length >= 12) break; }
  const rec = (label, x, val) => `<div><span class="lbl">${label}</span><b>${x ? val : '—'}</b><span class="muted">${x ? fmtDate(x.t) : 'not yet'}</span></div>`;
  const boutText = st => [fmtDur(st.t), st.d ? `${fmtDist(st.d, du)} ${du}` : '', st.d ? fmtPace(pace(st.t, st.d, how, u)) : '', st.hr ? `${st.hr} bpm` : '', st.kc ? `${st.kc} kcal` : '', st.e ? `effort ${st.e}` : ''].filter(Boolean).join(' · ');
  const pts = r ? { pts: r.pts.map(p => ({ t: p.t, v: p.v / 60, pr: S.A.cr.events.some(e => e.sid === p.sid && e.exId === ex.id) })) } : null;
  return `<header class="s-top x-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button><h1 class="h1">${esc(ex.name)}${ex.isDefault ? '' : ' <span class="badge acc">Custom</span>'}</h1><button class="btn ghost sm" data-act="edit-ex" data-id="${ex.id}">${roll('Edit')}</button></header>
  <div class="x-sub rv"><p class="muted">Cardio · time, with distance read as ${howText}${ex.archived ? ' · removed from list' : ''}</p></div>
  <div class="dash">
    <section class="card span rv recs"><div class="card-h"><span class="lbl">Records</span>${r && S.A.cr.events.some(e => e.exId === ex.id) ? `<span class="lbl">Last record ${fmtDate(S.A.cr.events.filter(e => e.exId === ex.id).pop().t)}</span>` : ''}</div>
      ${r ? `<div class="rec-top rec-3">${rec('Longest', r.long, r.long && fmtDur(r.long.v))}${rec('Farthest', r.far, r.far && `${fmtDist(r.far.v, du)} ${du}`)}${rec(how === 'ride' ? 'Fastest' : 'Best pace', r.fast, r.fast && fmtPace(pace(r.fast.t0, r.fast.d0, how, u)))}</div>` : '<div class="empty">Log a bout to start your records.</div>'}</section>
    <div class="card span rv"><div class="card-h"><span class="lbl">Minutes by session</span><span class="lbl">${r ? r.n : 0} logged</span></div>${trend(pts, v => Math.round(v), 'Minutes per session', 'min')}</div>
    <div class="kv kv-card span rv"><div><span class="lbl">Sessions</span><div class="term">${r ? r.n : 0}</div></div><div><span class="lbl">Time</span><div class="term">${r ? fmtMin(r.t) : '0 min'}</div></div><div><span class="lbl">Distance</span><div class="term">${r && r.d ? `${fmtDist(r.d, du)} ${du}` : '—'}</div></div><div><span class="lbl">Last</span><div class="term date">${r ? fmtDate(r.last) : '—'}</div></div></div>
    <section class="card span rv"><div class="card-h"><span class="lbl">Recent</span></div>
    ${bouts.length ? bouts.map(b => `<button class="hist-s" data-act="open" data-id="${b.s.id}" style="width:100%"><span class="term">${fmtDate(b.s.startedAt)}</span><span class="sl">${boutText(b.st)}</span></button>`).join('') : `<div class="empty">Nothing logged for ${esc(ex.name)} yet.</div>`}</section>
  </div>`;
}
/* the tags this exercise has had: tap one and Recent sets shows only those sessions, under a line on how it went
   with that tag (sessions, best set, last time). The tag's best set is information only: records stay per exercise. */
function labelFilter(ex, lf) {
  const ls = labelUse().ex(ex.id); if (!ls.length) return '';
  return `<div class="chips lb-f">${ls.slice(0, 8).map(x => { const on = lf && sameName(lf, x.name); return `<button class="chip${on ? ' on' : ''}" aria-pressed="${!!on}" data-act="ex-lb" data-id="${ex.id}" data-v="${esc(x.name)}">${esc(x.name)} <small>${x.n}</small></button>`; }).join('')}</div>${lf ? tagSummary(ex, lf) : ''}`;
}
function tagSummary(ex, tag) {
  let n = 0, last = 0, best = null, bv = 0;
  for (const s of S.sessions.values()) { let hit = false;
    for (const it of s.items) if (it.exId === ex.id && itemTags(it).some(t => sameName(t, tag))) { hit = true;
      for (const st of it.sets) { if (!counted(st)) continue; const v = e1rm(loadOf(st, ex), +st.r); if (v > bv) { bv = v; best = st; } } }
    if (hit) { n++; last = Math.max(last, s.startedAt); } }
  if (!n) return '';
  const bs = best ? ex.kind === 'bw' && !+best.w ? `${best.r} reps` : `${ex.kind === 'bw' ? '+' : ''}${fmtW(+best.w || 0)}×${best.r}` : null;
  return `<p class="tg-sum"><b>With ${esc(tag)}</b> · ${plural(n, 'session')}${bs ? ` · best set ${bs}` : ''} · last ${fmtDate(last)}</p>`;
}
/* the exercise's records: heaviest set, most reps, and best reps at each of the heaviest weights */
function recordsCard(ex, k = ex.id) {
  const rc = S.A.rec.ex.get(k), all = S.A.ex.get(k), bw = ex.kind === 'bw', w = v => bw ? (v ? `+${fmtW(v)}` : 'body') : fmtW(v), on = '';
  if (!rc) return `<section class="card span rv"><div class="card-h"><span class="lbl">Records${on}</span></div><div class="empty">${on ? 'Nothing logged on it yet.' : 'Log a set to start your records.'}</div></section>`;
  const last = S.A.rec.events.filter(e => e.exId === k).pop();
  return `<section class="card span rv recs"><div class="card-h"><span class="lbl">Records${on} · ${bw ? 'added ' : ''}${unit()}</span>${last ? `<span class="lbl">Last PR ${fmtDate(last.t)}</span>` : ''}</div>
  <div class="rec-top"><div><span class="lbl">Heaviest</span><b>${w(rc.w)} × ${rc.wr}</b><span class="muted">${fmtDate(rc.wt)}</span></div><div><span class="lbl">Most reps</span><b>${rc.maxR}</b><span class="muted">at ${w(rc.maxRw)} · ${fmtDate(rc.maxRt)}</span></div></div>
  <div class="rec-t"><span class="lbl">Best reps by weight</span>${repTable(rc, 6).map(x => `<span><b>${w(x.w)}</b><i>× ${x.r}</i></span>`).join('')}</div>${all ? `<p class="rec-n">${plural(all.n, 'session')} · ${fmtVol(all.vol)} lifted · ${plural(S.A.rec.events.filter(e => e.exId === k).length, 'PR')}</p>` : ''}</section>`;
}
/* how a number has gone, session by session: a line, its records as dots, the last one ringed. Slide along it to read
   any of them (ui/scrub.js). */
function trend(x, fmt = fmtW, label = 'Estimated 1RM per session', u = unit()) {
  if (!x || !x.pts.length) return `<div class="empty">Your trend appears after the first session.</div>`;
  const pts = x.pts.slice(-40), vals = pts.map(p => p.v), hi = Math.max(...vals), lo = Math.min(...vals), n = pts.length;
  const P = pts.map((p, i) => [+(n > 1 ? i / (n - 1) * 100 : 50).toFixed(2), +(hi === lo ? 40 : 8 + (hi - p.v) / (hi - lo) * 74).toFixed(2), `${fmt(p.v)} ${u} · ${fmtDate(p.t)}`]);
  const ln = P.map(p => `${p[0]},${p[1]}`).join(' '), dot = (p, c) => `<i class="${c}" style="left:${p[0]}%;top:${p[1]}%"></i>`;
  return `<div class="chart tr" data-p="${esc(JSON.stringify(P))}"><div class="tr-b"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${label}: ${fmt(pts[0].v)} to ${fmt(pts[n - 1].v)} ${u}">${n > 1 ? `<polygon class="tr-a" points="0,100 ${ln} 100,100"/><polyline class="tr-l" points="${ln}"/>` : ''}</svg>
    ${P.map((p, i) => pts[i].pr && i < n - 1 ? dot(p, 'tr-r') : '').join('')}${dot(P[n - 1], 'tr-n')}<i class="tr-x"></i><i class="tr-c"></i><b class="tr-t"></b></div>
  <div class="axis"><span class="lbl">${fmtDate(pts[0].t)}</span>${pts.some(p => p.pr) ? '<span class="lbl"><i class="tr-r"></i>record</span>' : ''}<span class="lbl">${fmtDate(pts[n - 1].t)}</span></div></div>`;
}

/* ---------- Splits ---------- */
/* a day's name on the small day bar: long names are shortened (Full body → FB, Upper → UP) when the days are
   many and narrow, so none is cut off mid-word */
const DAY_SHORT = { upper: 'Up', lower: 'Low', chest: 'Chst', shoulders: 'Shld', arms: 'Arms', back: 'Back' };
function dayShort(name, n) {
  const max = n >= 6 ? 4 : n >= 5 ? 6 : 99;
  if (name.length <= max) return name;
  const w = name.trim().split(/\s+/);
  if (w.length > 1) return w.map(x => /^\d+$/.test(x) ? x : x[0].toUpperCase()).join('').slice(0, max);
  return DAY_SHORT[name.toLowerCase()] || name.slice(0, Math.min(3, max));
}
/* a day's name where a whole week shows: in full if it fits, without what every day shares (Full body A → A, Upper A → Upper) */
function dayWord(days, i) {
  const n = days.filter(d => !isRestDay(d)).length, w = (days[i].type || dayLabel(days, i)).trim().replace(/^full body (?=.)/i, '').replace(/^(.{3,}) [A-F]$/, '$1');
  return w.length <= (n < 4 ? 11 : n < 5 ? 9 : n < 7 ? 5 : 4) ? w : dayShort(w, 6);
}
function dayBar(days, next = -1) {
  return `<div class="daybar${days.filter(d => !isRestDay(d)).length > 5 ? ' many' : ''}">${days.map((d, i) => `<span class="${isRestDay(d) ? 'rest' : 'on'}${i === next ? ' next' : ''}${isSecond(days, i) ? ' twin' : ''}" title="${dayLabel(days, i)}: ${esc(d.type || 'Untitled')}">${esc(isRestDay(d) ? 'rest' : dayWord(days, i))}</span>`).join('')}</div>`;
}
/* ---------- Splits: a card a day, swiped ---------- */
const TPL_MUSCLE = new Map(DEFAULT_EXERCISES.map(e => [e[0], e[1]]));
const tplDays = t => t.plan.map(([type, ex]) => ({ type, rest: !ex, exercises: (ex || []).map(([name, sets, reps]) => ({ name, sets, reps, muscle: TPL_MUSCLE.get(name) })) }));
/* sets for each muscle over some days, most first */
function splitSets(days) {
  const m = new Map();
  for (const d of days) if (!isRestDay(d)) for (const x of d.exercises) { const g = exOf(x.exId)?.muscle || x.muscle; if (g && g !== 'Cardio') m.set(g, (m.get(g) || 0) + (+x.sets || 0)); }
  return [...m].sort((a, b) => b[1] - a[1]);
}
/* where you are in the split: the days done since it last began again, and when. It begins again when a day comes up that isn't later */
function splitRound(sp, next) {
  const l = sorted().filter(s => s.splitId === sp.id && s.splitDay != null).reverse(); let prev = Infinity, at = new Map();
  for (const s of l) { if (s.splitDay <= prev) at = new Map(); at.set(s.splitDay, s.startedAt); prev = s.splitDay; }
  return { at: next <= prev ? new Map() : at, since: l[0]?.startedAt };
}
const doneOn = t => (Date.now() - t < 6 * 864e5 ? new Date(t).toLocaleDateString('en', { weekday: 'long' }) : fmtDate(t));
/* a day's lifts, and how many rest days come after it */
const dayLifts = d => d.exercises.slice(0, d.exercises.length > 7 ? 6 : 7).map(x => `<span class="sn-x"><span>${esc(exOf(x.exId)?.name || x.name)}</span><b>${x.sets || '–'}${x.reps ? ` × ${esc(String(x.reps).replace('-', '–'))}` : ''}</b></span>`).join('') + (d.exercises.length > 7 ? `<span class="sn-x"><span>${d.exercises.length - 6} more</span></span>` : '');
const restAfter = (days, i) => { let n = 0; while (n < days.length - 1 && isRestDay(days[(i + 1 + n) % days.length])) n++; return n; };
/* the days as cards. mine: a split of yours (the next day in black, each day opens to edit); without it, a look at a template */
function dayCards(days, mine) {
  const { sp, nx, at } = mine || {}, l = days.map((d, i) => i).filter(i => !isRestDay(days[i])), usual = nx && nx.picked && nextSplitDay(true);
  return `<div class="sw" tabindex="-1">${l.map((i, k) => { const d = days[i], name = esc(d.type || dayLabel(days, i)), next = nx && nx.i === i, t = at && at.get(i), n = restAfter(days, i), a = sp ? `data-sp="${sp.id}" data-day="${i}"` : '';
    const what = `${splitSets([d]).map(x => esc(x[0])).slice(0, 4).join(', ') || 'No exercises yet'}${n ? `<span>Then ${n > 1 ? `${n} rest days` : 'a rest day'}</span>` : ''}`;
    const top = `<span class="sw-h"><b>${name}</b><em>${next ? '<mark>Next</mark>' : t ? `${ICON.check}${doneOn(t)}` : `${k + 1} of ${l.length}`}</em></span><span class="sw-w">${what}</span><span class="sw-l">${dayLifts(d)}</span>`;
    return `<article class="sw-d${next ? ' nx' : ''}" data-k="d${i}">${sp ? `<button class="sw-o" data-act="sn-edit" ${a}>${top}</button><div class="sw-a">${next ? '' : `<button class="btn line" data-act="sn-next" ${a} aria-label="Make next: ${name}">Make next</button>`}${next && usual && usual.sp.id === sp.id && usual.i !== i ? '<button class="btn line" data-act="sn-usual">Usual order</button>' : ''}<button class="btn line" data-act="sn-edit" ${a} aria-label="Edit ${name}">Edit</button></div>` : `<div class="sw-o">${top}</div>`}</article>`; }).join('')}</div>
  ${l.length > 1 ? `<div class="sw-dots">${l.map((i, k) => `<button data-act="sw-dot" data-k="${k}" aria-label="Show ${esc(days[i].type || dayLabel(days, i))}"></button>`).join('')}</div>` : ''}`;
}
/* the card on screen: its dots follow it. On the page it stays when the page is drawn again (S.sw); a template's cards in
   a popup only move. w.k is the card, w.hold how long its own scrolling is still settling, which isn't a swipe */
const swMark = (w, k) => { w.k = k; const d = w.nextElementSibling; if (d && d.classList.contains('sw-dots')) [...d.children].forEach((b, j) => { b.toggleAttribute('data-on', j === k); b.setAttribute('aria-current', j === k); }); };
function swGo(w, k, smooth = true) {
  const c = w && w.children[k]; if (!c) return; if (S.sw && w.closest('#view')) S.sw.k = k; w.hold = Date.now() + (smooth ? 700 : 300);
  w.scrollTo({ left: c.offsetLeft - w.firstElementChild.offsetLeft, behavior: smooth && !calm() ? 'smooth' : 'auto' }); swMark(w, k);
}
/* a finger or the wheel on the cards takes over */
for (const e of ['pointerdown', 'wheel']) document.addEventListener(e, ev => { const w = ev.target instanceof Element && ev.target.closest('.sw'); if (w) w.hold = 0; }, { capture: true, passive: true });
const swFit = (w, k = 0) => { w.classList.toggle('long', w.scrollWidth > w.clientWidth + 1); swGo(w, k, false); };
function swShow() {
  const w = $('#view .sw'); if (!w) return;
  const next = [...w.children].findIndex(c => c.classList.contains('nx')), id = nextSplitDay()?.sp.id || '';
  const was = S.sw && S.sw.id === id ? S.sw.k : null, k = was == null || S.sw.next !== next ? Math.max(0, next) : was;
  S.sw = { id, next, k }; swFit(w, was ?? k); if (was != null && was !== k) swGo(w, k);
}
/* the card nearest the left edge; at the far end, where the last ones can't reach it, the last */
const swAt = w => { const x = w.scrollLeft, o = [...w.children].map(c => c.offsetLeft - w.firstElementChild.offsetLeft); return x > 2 && x >= w.scrollWidth - w.clientWidth - 2 ? o.length - 1 : o.reduce((b, v, k) => (Math.abs(v - x) < Math.abs(o[b] - x) ? k : b), 0); };
/* the whole split, muscle by muscle: sets for each, the ones it leaves out last */
const GROUPS10 = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];
function splitSum(sp) {
  const l = splitSets(sp.days), has = new Set(l.map(x => x[0])), n = l.reduce((a, b) => a + b[1], 0), miss = has.has('Full body') ? [] : GROUPS10.filter(g => !has.has(g)), tr = sp.days.filter(d => !isRestDay(d)).length;
  return { n, miss, title: tr > 1 ? `All ${tr} days` : 'The whole split', bars: `<div class="bm-t">${[...l, ...miss.map(g => [g, 0])].map(([k, v]) => `<span${v ? '' : ' class="no"'}><em>${esc(k)}</em><b>${v || 'None'}</b><i style="--w:${Math.round(v / (l[0]?.[1] || 1) * 100)}%"></i></span>`).join('')}</div>` };
}
function sumFold(sp) {
  const t = splitSum(sp); if (!t.n) return '';
  return `<details class="sn-r sn-all"><summary><span><b>${t.title}: ${t.n} sets</b><small>${t.miss.length ? `Nothing yet for ${t.miss.length > 3 ? `${t.miss.slice(0, 3).join(', ')} and ${t.miss.length - 3} more` : t.miss.length > 1 ? `${t.miss.slice(0, -1).join(', ')} or ${t.miss.at(-1)}` : t.miss[0]}` : 'Every muscle gets some work'}</small></span>${ICON.down}</summary>${t.bars}</details>`;
}
/* on the split's own page: the same, open */
function roundCard(sp) { const t = splitSum(sp); return t.n ? `<section class="card sn-all rv"><div class="rd-h"><span class="lbl">${t.title}</span><div class="bm-n"><b>${t.n}</b><span>sets</span></div></div>${t.bars}</section>` : ''; }
function vSplits() {
  const nx = nextSplitDay(), mine = [...S.splits.values()].sort((a, b) => (nx ? (b.id === nx.sp.id) - (a.id === nx.sp.id) : 0) || b.updatedAt - a.updatedAt), inv = invites();
  const more = sp => `<button class="iconbtn sc-more" data-act="split-menu" data-id="${sp.id}" aria-label="Options for ${esc(sp.name)}">${ICON.dots}</button>`;
  const now = sp => { const { at, since } = splitRound(sp, nx.i);
    return `<section class="sn rv"><button class="sc-main" data-act="open-split" data-id="${sp.id}"><h3>${esc(sp.name)}</h3><span class="sn-s">${since ? `Week ${Math.floor((Date.now() - since) / 6048e5) + 1} on this split` : 'Ready to start'}</span></button>${more(sp)}${dayCards(sp.days, { sp, nx, at })}${sumFold(sp)}</section>`; };
  const card = sp => { const tr = trainDays(sp).length, shared = (S.recipients.get(sp.id) || []).length;
    return `<div class="split-card rv"><button class="sc-main" data-act="open-split" data-id="${sp.id}"><div><h3>${esc(sp.name)}</h3><span class="sn-s">${plural(tr, 'training day')}${sp.copiedFrom ? ` · from ${esc(sp.copiedFrom)}` : ''}${sp.shareToken || shared ? ' · shared' : ''}</span></div>${dayBar(sp.days)}</button>${more(sp)}${nx && tr ? `<button class="btn line sc-use" data-act="sn-main" data-id="${sp.id}" aria-label="Switch to this split: ${esc(sp.name)}">Switch to this split</button>` : ''}</div>`; };
  const tcard = t => `<button class="tpc rv" data-act="tpl-view" data-id="${t.id}"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small>${dayBar(tplDays(t))}</button>`;
  const shcard = sp => `<div class="split-card inv rv"><button class="sc-main" data-act="open-shared" data-id="${sp.id}"><div><h3>${esc(sp.name)}</h3><div class="from" style="margin-top:4px">from @${esc(sp.from || 'someone')} · ${agoText(sp.sharedAt)} · ${plural(sp.days.filter(d => !isRestDay(d)).length, 'training day')}</div></div>${dayBar(sp.days)}</button>
    ${sp.message ? `<p class="inv-msg">“${esc(sp.message)}”</p>` : ''}<div class="inv-acts"><button class="btn line" data-act="inv-decline" data-id="${sp.id}">${roll('Decline')}</button><button class="btn" data-act="inv-accept" data-id="${sp.id}">${roll('Accept')}</button></div></div>`;
  const rec = mine.length ? null : recommendTemplate(S.profile.target, S.profile.experience), head = (a, b) => `<div class="gh rv"><h2>${a}</h2><span class="lbl">${b}</span></div>`;
  const start = t => `<section class="sn rv"><button class="sc-main" data-act="tpl-view" data-id="${t.id}"><span class="sn-s">A good first split for you</span><h3>${esc(t.name)}</h3><span class="sn-s">${esc(t.desc)}</span></button>${dayCards(tplDays(t))}<button class="btn lg" data-act="tpl-use" data-id="${t.id}">Use this split</button><p class="sn-hint">It becomes yours to rename, reorder and edit.</p></section>`;
  return pageTop('Splits') + `
  <div class="rv pagehead"><h1 class="h1">Splits</h1><div class="ph-a"><button class="iconbtn ph-new" data-act="new-split" aria-label="New split">${ICON.plus}<span>New split</span></button></div></div>
  ${inv.length ? `${head('Waiting for you', `${inv.length} new`)}<div class="split-grid">${inv.map(shcard).join('')}</div>` : ''}
  ${rec ? start(rec) : nx ? now(mine[0]) : ''}
  ${mine.length > (nx ? 1 : 0) ? `${head(nx ? 'Your other splits' : 'Your splits', `${mine.length} of ${SPLIT_MAX}`)}<div class="split-grid">${mine.slice(nx ? 1 : 0).map(card).join('')}</div>` : ''}
  ${head(rec ? 'Or start from another' : 'Templates', 'Tap to look inside')}
  <div class="split-grid">${TEMPLATES.filter(t => t !== rec).map(tcard).join('')}</div>`;
}
function vSplit() {
  const sp = S.splits.get(S.arg), rec = S.recipients.get(sp.id), tr = sp.days.filter(d => !isRestDay(d)).length;
  return `<header class="s-top sp-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button><span class="lbl" style="flex:1">Split</span>
    ${trainDays(sp).length ? `<button class="btn ghost sm cal-btn" data-act="cal-split" data-id="${sp.id}" aria-label="Add to calendar">${CAL_ICON}<span class="cal-l">${roll('Calendar')}</span></button>` : ''}${OFFLINE ? '' : `<button class="btn ghost sm" data-act="share-split" data-id="${sp.id}">${ICON.share}${roll('Share')}</button>`}<button class="iconbtn" data-act="split-menu" data-id="${sp.id}" aria-label="Split options">${ICON.dots}</button></header>
  <div class="rv" style="margin-top:12px"><textarea class="sp-name autosize" data-f="spname" rows="1" maxlength="60" aria-label="Split name" placeholder="Split name">${esc(sp.name)}</textarea>
  <textarea class="sp-desc" data-f="spdesc" maxlength="1000" placeholder="Describe it: goal, who it suits, how to progress" aria-label="Description">${esc(sp.description)}</textarea></div>
  <div class="toolbar rv" style="justify-content:space-between"><div style="display:flex;align-items:center;gap:12px"><span class="lbl">Days</span><span class="stepper" style="background:var(--surface)"><button data-act="days-step" data-d="-1" aria-label="Remove last day">−</button><span>${sp.days.length}</span><button data-act="days-step" data-d="1" aria-label="Add a day">+</button></span></div>
  <span class="lbl">${tr} training · ${sp.days.length - tr} rest${rec && rec.length ? ` · shared with ${rec.length}` : ''}${sp.shareToken ? ' · link on' : ''}</span></div>
  ${splitCoach(sp)}
  ${dayTabs(sp)}
  <div class="days sp-days rv">${sp.days.map((d, i) => dayCard(d, i, false, sp.days)).join('')}</div>
  ${roundCard(sp)}`;
}
/* the split's days as tabs. On a phone the days sit side by side: tap a day, or swipe to the next, one at a time (the
   browser's own scrolling, so it's as smooth as the phone is); on a computer they're all on the page and a tab goes to
   its day. S.spAt keeps the day you're on while the page is drawn again. */
const dayTabs = sp => { const at = spDay(sp); return `<div class="daybar tabs" role="group" aria-label="Days">${sp.days.map((d, i) => `<button class="${isRestDay(d) ? 'rest' : 'on'}${i === at ? ' next' : ''}${isSecond(sp.days, i) ? ' twin' : ''}" data-act="sp-day" data-day="${i}" aria-current="${i === at}" aria-label="${dayLabel(sp.days, i)}: ${esc(d.type || 'Untitled')}">${esc(isRestDay(d) ? 'rest' : dayWord(sp.days, i))}</button>`).join('')}</div>`; };
const spDay = sp => { if (!S.spAt || S.spAt.id !== sp.id) S.spAt = { id: sp.id, i: 0 }; return S.spAt.i = Math.max(0, Math.min(sp.days.length - 1, S.spAt.i)); };
function spGo(i, smooth = true) {
  const box = $('#view .sp-days'), d = box && box.children[i], sp = curSplit(); if (!d || !sp) return; S.spAt = { id: sp.id, i };
  const how = smooth && !calm() ? 'smooth' : 'auto';
  if (box.scrollWidth > box.clientWidth + 1) box.scrollTo({ left: d.offsetLeft - box.firstElementChild.offsetLeft, behavior: how }); else if (smooth) d.scrollIntoView({ block: 'center', behavior: how });
  spMark(i);
}
const spMark = i => document.querySelectorAll('#view .daybar.tabs button').forEach((b, k) => { b.classList.toggle('next', k === i); b.setAttribute('aria-current', k === i); });
/* swiped: the tab follows the day that fills the screen */
document.addEventListener('scroll', e => { const b = e.target; if (!(b instanceof Element)) return;
  if (b.classList.contains('sw')) { if (b.hold > Date.now()) return; const k = swAt(b); if (k !== b.k) { if (S.sw && b.closest('#view')) S.sw.k = k; swMark(b, k); haptic(); } return; }
  if (!b.classList.contains('sp-days') || !S.spAt) return;
  const i = Math.round(b.scrollLeft / (b.scrollWidth / b.children.length)); if (i !== S.spAt.i && b.children[i]) { S.spAt.i = i; spMark(i); haptic(); } }, { capture: true, passive: true });
/* on a split's page: what the coach thinks of it (for the split you're on), and a nudge to give reps a range */
function splitCoach(sp) {
  if (!coachOn()) return '';
  const nx = nextSplitDay(), on = nx && nx.sp.id === sp.id, sc = on ? coach().split : null;
  const flat = sp.days.some(d => !isRestDay(d) && d.exercises.some(x => !parseRange(x.reps) || parseRange(x.reps).lo === parseRange(x.reps).hi));
  let out = '';
  if (sc && sc.status !== 'none') out += `<button class="co-band rv" data-act="co-fit">${pill(SPLIT_ST[sc.status])}<span>${esc(sc.reasons[0] || '')}</span>${ICON.coach}</button>`;
  if (flat) out += `<p class="co-tip rv">Tip: give reps a range, like 8–12. The coach keeps the weight until every set reaches the top, then adds weight.</p>`;
  return out;
}
/* split days: exercises can be linked like session sets (superset, giant set, or one exercise's sets as a drop set) */
function dayGroups(d) {
  const map = new Map(); d.exercises.forEach((x, j) => { if (x.g) { if (!map.has(x.g)) map.set(x.g, []); map.get(x.g).push(j); } });
  const out = new Map(); let n = 0;
  for (const [g, js] of map) { const t = js.length >= 3 ? ['Giant set', 'GS'] : js.length === 2 ? ['Superset', 'SS'] : ['Drop set', 'DS']; out.set(g, { g, js, type: t[0], ab: t[1], letter: String.fromCharCode(65 + (n++ % 26)) }); }
  return out;
}
const spLinkType = n => n >= 3 ? 'Giant set' : n === 2 ? 'Superset' : 'Drop set';
/* a split day's exercise as planned: sets × reps, or minutes of cardio */
const planText = x => x.kind === 'c' ? `${x.min || 30} min` : `${x.sets} × ${esc(x.reps)}`;
const cardioDay = d => d.exercises.length > 0 && d.exercises.every(x => x.kind === 'c');
function dayCard(d, i, ro, days = [d]) {
  const rest = isRestDay(d), groups = dayGroups(d), lk = !ro && S.spLink && S.spLink.day === i ? S.spLink : null;
  const lab = dayLabel(days, i), two = isSecond(days, i);
  const head = ro
    ? `<div class="day-h"><span class="day-n">${lab}</span><span class="day-type" style="display:flex;align-items:center">${esc(d.type || (rest ? 'Rest' : 'Training'))}</span></div>`
    : `<div class="day-h"><span class="day-n">${lab}</span><input class="day-type" data-f="dtype" data-day="${i}" value="${esc(d.type)}" maxlength="40" placeholder="Session type" aria-label="${lab} session type">${rest ? '' : `<button class="iconbtn" data-act="start-day" data-sp="${S.arg}" data-day="${i}" aria-label="Start ${lab} as a session" title="Start this day">${ICON.play}</button>`}<button class="iconbtn" data-act="day-menu" data-day="${i}" aria-label="Options for ${lab}">${ICON.dots}</button></div>
      ${d.type ? '' : `<div class="types">${DAY_TYPES.map(t => `<button class="chip${d.type === t ? ' on' : ''}" data-act="dtype-pick" data-day="${i}" data-t="${esc(t)}">${t}</button>`).join('')}</div>`}`;
  if (rest) return `<div class="day rest${ro ? ' ro rv' : ''}" data-did="${d.id}">${head}<p class="muted" style="font-size:13px">Rest day. Recovery is part of the plan.</p>${ro ? '' : `<div class="day-f"><button class="btn line sm" data-act="day-train" data-day="${i}">${roll('Make it a training day')}</button></div>`}</div>`;
  const rows = d.exercises.map((x, j) => {
    const e = !ro && x.exId && exOf(x.exId), name = e ? e.name : x.name, muscle = e ? e.muscle : x.muscle, gr = x.g && groups.get(x.g);
    const tag = gr ? `<span class="gtag">${gr.ab}·${gr.letter}</span> ` : '';
    /* cardio: minutes planned, across the sets and reps columns */
    if (x.kind === 'c') return ro ? `<div class="dex"><div class="nm"><b>${esc(name)}</b><small>Cardio</small></div><span class="ro dex-min">${x.min || 30} min</span><span></span></div>`
      : `<div class="dex" data-ro="${x.id}"><div class="nm">${lk ? '' : '<span class="grip" data-grip aria-hidden="true" title="Drag to reorder"></span>'}<b>${esc(name)}</b><small>Cardio</small></div>
        <label class="dex-min"><input data-f="dmin" data-day="${i}" data-x="${j}" inputmode="numeric" value="${x.min || 30}" aria-label="Minutes of ${esc(name)}"><span class="lbl">min</span></label>
        <button class="iconbtn" data-act="dex-menu" data-day="${i}" data-x="${j}" aria-label="Options for ${esc(name)}">${ICON.dots}</button></div>`;
    return ro ? `<div class="dex${gr ? ' linked' : ''}"><div class="nm"><b>${esc(name)}</b><small>${tag}${esc(muscle)}</small></div><span class="ro">${x.sets}</span><span class="ro">${esc(x.reps)}</span><span></span></div>`
      : `<div class="dex${gr ? ' linked' : ''}${lk && lk.sel.has(j) ? ' sel' : ''}" data-ro="${x.id}"${lk ? ` data-act="sp-link-pick" data-x="${j}" role="button" tabindex="0"` : ''}><div class="nm">${lk ? '' : '<span class="grip" data-grip aria-hidden="true" title="Drag to reorder"></span>'}<b>${esc(name)}</b><small>${tag}${esc(muscle)}</small></div>
        <input data-f="dsets" data-day="${i}" data-x="${j}" inputmode="numeric" value="${x.sets}" aria-label="Sets for ${esc(name)}">
        <input data-f="dreps" data-day="${i}" data-x="${j}" value="${esc(x.reps)}" maxlength="12" aria-label="Reps for ${esc(name)}">
        <button class="iconbtn" data-act="dex-menu" data-day="${i}" data-x="${j}" aria-label="Options for ${esc(name)}">${ICON.dots}</button></div>`;
  }).join('');
  const glist = [...groups.values()].map(g => `<div class="grp"><span class="gtag">${g.ab}·${g.letter}</span><span><b style="font-weight:500">${g.type}</b> <span class="muted">· ${esc(g.js.map(j => d.exercises[j].name).join(' + '))}</span></span>${ro ? '' : `<button class="gx lbl" data-act="sp-unlink" data-day="${i}" data-g="${g.g}">${roll('Unlink')}</button>`}</div>`).join('');
  const foot = ro ? '' : lk
    ? `<div class="sp-linkbar"><button class="iconbtn" data-act="sp-link-cancel" aria-label="Cancel linking">${ICON.x}</button><div class="tlink"><b>${lk.sel.size ? spLinkType(lk.sel.size) : 'Select exercises to link'}</b><span class="muted">${lk.sel.size ? (lk.sel.size === 1 ? 'all its sets run back to back' : `set 1 of each, then set 2…`) : 'tap 2+ for a superset, or 1 for a drop set'}</span></div><button class="btn sm" data-act="sp-link-do"${lk.sel.size ? '' : ' disabled'}>Link</button></div>`
    : `<div class="day-f"><button class="btn ghost sm" data-act="dex-add" data-day="${i}">${ICON.plus}Add exercise</button></div>`;
  return `<div class="day${ro ? ' ro' : ''}${lk ? ' linking' : ''}${two ? ' second' : ''}${cardioDay(d) ? ' cday' : ''}${ro ? ' rv' : ''}" data-did="${d.id}"${ro ? '' : ` data-ro-list="day:${i}"`}>${head}${cardioDay(d) ? `<p class="day-2nd lbl day-c">${ICON.pulse}Cardio day · ${d.exercises.reduce((t, x) => t + (x.min || 30), 0)} min planned</p>` : ''}${two ? `<p class="day-2nd lbl">${ICON.link}Same day as ${esc(days[i - 1].type || dayLabel(days, i - 1))} · train twice</p>` : ''}
    ${d.exercises.length ? `<div class="dex-h lbl"><span>Exercise</span>${cardioDay(d) ? '<span style="grid-column:span 2">Minutes</span>' : '<span>Sets</span><span>Reps</span>'}<span></span></div>${rows}` : `<p class="muted" style="font-size:13px">No exercises yet.</p>`}
    ${glist ? `<div class="groups">${glist}</div>` : ''}${foot}</div>`;
}
/* split invitations: shared with me and not yet answered */
const invites = () => S.shared.filter(x => x.status === 'pending');
const agoText = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? plural(Math.round(m / 60), 'hour') + ' ago' : fmtDate(t); };
function vShared() {
  const sp = S.shared.find(x => x.id === S.arg);
  if (!sp) return vMissing('This split isn’t shared with you any more.');
  /* an invitation: look it over, then accept (a copy goes into your splits) or decline */
  if (sp.status === 'pending') return `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button><span class="lbl" style="flex:1">Invitation</span></header>
  ${splitReadOnly(sp, `from @${sp.from || 'someone'} · ${agoText(sp.sharedAt)}`)}
  ${sp.message ? `<p class="inv-msg rv">“${esc(sp.message)}”</p>` : ''}
  <div class="done-bar rv inv-acts"><button class="btn line" data-act="inv-decline" data-id="${sp.id}">${roll('Decline')}</button><button class="btn" data-act="inv-accept" data-id="${sp.id}">${roll('Accept')}</button></div>`;
  return `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button><span class="lbl" style="flex:1">Shared split</span><button class="btn ghost sm" data-act="remove-shared" data-id="${sp.id}">${roll('Remove')}</button></header>
  ${splitReadOnly(sp, `from @${sp.from || 'someone'} · shared ${fmtDate(sp.sharedAt)}`)}
  <div class="done-bar rv"><button class="btn" data-act="copy-shared" data-id="${sp.id}">${roll('Save a copy to my splits')}</button></div>`;
}
/* accepting saves a copy to your splits (there has to be room for it first); declining tells the sender */
async function answerInvite(id, accept) {
  const sp = S.shared.find(x => x.id === id); if (!sp || sp.status !== 'pending') return;
  if (accept && !splitRoom()) return;
  const { error } = await sb.rpc('respond_share', { p_split: id, p_accept: accept });
  if (error) { toast(navigator.onLine ? (error.message || 'Couldn’t answer it. Try again.') : 'You’re offline. Connect and try again.'); return loadShared(); }
  sp.status = accept ? 'accepted' : 'declined';
  if (!accept) S.shared = S.shared.filter(x => x.id !== id);
  renderNav();
  if (accept) return copySplit(sp, sp.from);
  toast(`Declined. @${sp.from || 'The sender'} will see that.`);
  if (S.view === 'shared') go('splits', null, { replace: true }); else foldOut($(`#view .split-card.inv [data-id="${id}"]`)?.closest('.split-card'), () => render(false));
}
function splitReadOnly(sp, sub) {
  const tr = sp.days.filter(d => !isRestDay(d)).length;
  return `<h1 class="h1 rv" style="margin:14px 0 4px">${esc(sp.name)}</h1><p class="from rv">${esc(sub)}</p>
  ${sp.description ? `<p class="rv" style="margin-top:12px;max-width:65ch;color:var(--ink-2);white-space:pre-wrap">${esc(sp.description)}</p>` : ''}
  <div class="toolbar rv"><span class="lbl">${plural(sp.days.length, 'day')} · ${tr} training · ${sp.days.length - tr} rest</span></div>
  ${dayBar(sp.days)}<div class="days">${sp.days.map((d, i) => dayCard(d, i, true, sp.days)).join('')}</div>`;
}
function vPublic() {
  const p = S.pub && S.pub.token === S.arg ? S.pub : null;
  const signed = S.user && S.loaded && S.profile.onboarded;
  const topbar = `<header class="top rv"><div>${brand()}</div>${signed ? `<button class="btn ghost sm" data-act="nav" data-v="splits">${roll('My splits')}</button>` : `<button class="btn sm" data-act="public-signin">${roll('Sign in')}</button>`}</header>`;
  if (!p || p.loading) return topbar + `<div class="empty rv">Loading split…</div>`;
  if (p.error || !p.data) return topbar + `<div class="empty rv"><b>This link doesn’t work.</b>The owner may have turned off link sharing.</div>`;
  const sp = { ...p.data, days: cleanDays(p.data.days) };
  return topbar + splitReadOnly(sp, `by @${sp.owner_username || 'a lifter'} · updated ${fmtDate(Date.parse(sp.updated_at))}`) +
    `<div class="done-bar rv">${signed ? `<button class="btn" data-act="copy-public">${roll('Save a copy to my splits')}</button>` : `<button class="btn" data-act="public-signin">${roll('Create a free account to save it')}</button>`}</div>`;
}
async function loadPublic(token) {
  S.pub = { token, loading: true };
  if (!/^[0-9a-f-]{36}$/i.test(token)) { S.pub = { token, error: true }; return render(false); }
  const { data, error } = await sb.rpc('get_public_split', { p_token: token });
  S.pub = { token, data: data && data[0], error: !!error };
  render(false);
}
async function loadRecipients(id) {
  if (S.local) return;
  S.recipients.set(id, []);
  if (!(await flushNow('sp:' + id))) return;
  const { data, error } = await sb.rpc('split_recipients', { p_split: id });
  if (!error) { S.recipients.set(id, data || []); if (S.view === 'split' || S.view === 'splits') soft(); }
}

/* ---------- User guide ---------- */
const guideDevice = () => S.guideDev || (coarse.matches || innerWidth < 768 ? 'phone' : 'desktop');
function vGuide() {
  const dev = guideDevice(), secs = guideSections(dev, { offline: OFFLINE });
  return `<header class="s-top rv"><button class="iconbtn" data-act="back" aria-label="Back">${ICON.back}</button></header>
  <div class="guide">
    <div class="guide-hero rv"><span class="lbl">Help</span><h1 class="h1">User guide</h1><p class="lead">Everything Synergym does, in a few short steps each.</p>
      <div class="guide-dev"><span class="seg" role="group" aria-label="Show steps for"><button class="${dev === 'phone' ? 'on' : ''}" data-act="guide-dev" data-v="phone">Phone</button><button class="${dev === 'desktop' ? 'on' : ''}" data-act="guide-dev" data-v="desktop">Desktop</button></span>
      <button class="btn ghost sm" data-act="tour">${roll('Replay the tour')}</button></div></div>
    <nav class="guide-toc rv" aria-label="Topics">${secs.map(x => `<a href="#g-${x.id}" data-act="guide-jump" data-id="${x.id}"><span class="gi">${x.icon}</span>${esc(x.t)}</a>`).join('')}</nav>
    ${secs.map((x, i) => `<details class="guide-sec rv" id="g-${x.id}"${i === 0 ? ' open' : ''}><summary><span class="gi">${x.icon}</span><span class="gt"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><span class="chev" aria-hidden="true"></span></summary>
      <ol class="guide-steps">${x.steps.map(st => `<li>${st}</li>`).join('')}</ol>${x.tip ? `<p class="guide-tip"><b>Tip</b>${x.tip}</p>` : ''}</details>`).join('')}
    <p class="muted guide-foot rv">Want the maths? <button class="linkbtn" data-act="how">How the numbers work</button></p>
  </div>`;
}
function openTour() {
  const slides = tourSlides(coarse.matches || innerWidth < 768 ? 'phone' : 'desktop', { offline: OFFLINE });
  let i = 0;
  const draw = body => {
    const x = slides[i], last = i === slides.length - 1;
    body.innerHTML = `<div class="tour" aria-live="polite">${xBtn('close', 'Close the tour', ' tour-x')}<div class="tour-art" aria-hidden="true"><span>${x.icon}</span></div>
      <span class="lbl">${i + 1} of ${slides.length}</span><h3>${esc(x.t)}</h3><p>${esc(x.b)}</p>
      <div class="tour-dots" aria-hidden="true">${slides.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="btns">${last ? `<button class="btn line" id="tour-guide">Open the guide</button><button class="btn" data-act="close">Start training</button>` : `<button class="btn ghost" data-act="close">Skip</button><button class="btn" id="tour-next">Next</button>`}</div></div>`;
    body.querySelector('#tour-next')?.addEventListener('click', () => { i++; buzz(); draw(body); });
    body.querySelector('#tour-guide')?.addEventListener('click', () => { closeSheet(); go('guide'); });
  };
  openSheet('', draw);
}

/* ---------- Settings ---------- */
/* an on/off switch: its track, and the bead at rest on it (style.css, "the switch") */
const tgl = (on, attrs, name) => `<button class="toggle${on ? ' on' : ''}" ${attrs} aria-pressed="${!!on}" aria-label="${name}"><i class="tg-t"></i><i class="tg-l"></i></button>`;
function vPrefs() {
  const d = S.profile, du = d.unit === 'lb' ? 'lb' : 'kg';
  const bwShown = Math.round((du === 'lb' ? d.bw * KG_LB : d.bw) * 10) / 10;
  const row = (k, ctl, hint = '') => `<div class="srow"><span class="k">${k}${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
  const link = (k, attrs, val = '', cls = '') => `<button class="srow link${cls}" ${attrs}><span class="k">${k}</span>${val ? `<span class="v">${val}</span>` : ''}<span class="chev" aria-hidden="true"></span></button>`;
  const group = (title, body, foot = '') => `<section class="sg rv"><h2 class="sg-h">${title}</h2><div class="sg-b">${body}</div>${foot ? `<p class="sg-f">${foot}</p>` : ''}</section>`;
  const who = d.name || S.profile.username || '?';
  return pageTop('Settings') + `<h1 class="h1 rv" style="margin:10px 0 4px">Settings</h1><p class="lbl autosave rv" id="autosave">${autosaveText()}</p>
  <div class="settings">
  <section class="sg rv"><div class="sg-b me"><span class="avatar" aria-hidden="true">${esc(who.trim().charAt(0).toUpperCase())}</span><span class="me-t"><b>${esc(who)}</b><span>${OFFLINE ? '@' + esc(S.profile.username || who) + ' · saved in this app' : S.local ? 'Offline · saved on this phone' : '@' + esc(S.profile.username) + (S.user.email ? ' · ' + esc(S.user.email) : '')}</span></span></div></section>
  ${group('Profile',
    (OFFLINE ? '' : row('Name', `<input class="field" data-f="d-name" value="${esc(d.name)}" maxlength="40" aria-label="Your name">`, 'Shown in your greeting')) +
    row('Bodyweight', `<span class="unitin"><input class="field" data-f="d-bw" inputmode="decimal" value="${bwShown}" aria-label="Bodyweight"><span class="lbl">${du}</span></span>`, 'Used for bodyweight exercises'))}
  ${group('Training',
    row('Units', `<span class="seg"><button class="${du === 'kg' ? 'on' : ''}" data-act="d-set" data-k="unit" data-v="kg">kg</button><button class="${du === 'lb' ? 'on' : ''}" data-act="d-set" data-k="unit" data-v="lb">lb</button></span>`, 'Stored precisely; switch any time') +
    row('Week starts on', `<span class="seg">${[[1, 'Mon'], [0, 'Sun'], [6, 'Sat']].map(([n, t]) => `<button class="${weekStartDay() === n ? 'on' : ''}" data-act="d-week" data-v="${n}" aria-pressed="${weekStartDay() === n}">${t}</button>`).join('')}</span>`, 'For your weekly target, streaks and charts') +
    row('Weekly target', `<span class="stepper"><button data-act="d-step" data-k="target" data-d="-1" data-hold aria-label="Fewer">−</button><span>${d.target}</span><button data-act="d-step" data-k="target" data-d="1" data-hold aria-label="More">+</button></span>`, 'Sessions per week for consistency') +
    row('Rest timer', tgl(d.restOn, 'data-act="d-toggle" data-k="restOn"', 'Rest timer'), 'Starts when you log a set. Off, a button beside Log starts one') +
    row('Rest length', `<span class="stepper"><button data-act="d-step" data-k="rest" data-d="-15" data-hold aria-label="Shorter">−</button><span>${mmss(d.rest * 1000)}</span><button data-act="d-step" data-k="rest" data-d="15" data-hold aria-label="Longer">+</button></span>`) +
      row('Rest sound', tgl(d.sound, 'data-act="d-toggle" data-k="sound"', 'Rest sound'), 'Counts down the last three seconds and chimes when rest ends') +
      row('Ask about days I didn’t log', tgl(gapAsk(), 'data-act="d-gap"', 'Ask about days I didn’t log'), 'Home asks the next day: a rest day, or log what you did. Kept on this device'),
    'Your weekly target drives the consistency score and streak.')}
  ${group('Coach',
    row('Coach', tgl(coachOn(), 'data-act="coach-switch"', 'Coach'), 'Targets, today’s call, deloads, your split and goals') +
    (coachOn() ? link('Open the coach', 'data-act="nav" data-v="coach"') : ''),
    coachOn() ? 'On: the Coach card is on Home and the coach sets your targets.' : 'Off: the Coach card is hidden and sessions show plain next-set suggestions. Your goals are kept.')}
  ${group('Appearance', `<div class="srow"><span class="k">Theme</span></div><div class="sg-pad">${themePicker()}</div>` + link('Home widgets', 'data-act="edit-home"', plural(homeEntries().length, 'widget')))}
  ${group('Feel', (canHaptic() ? row('Haptics', tgl(hapticsOn(), 'data-act="d-haptics"', 'Haptics'), 'A light tap under your finger on buttons, ticks, dials and switches') : '') +
    row('Sounds', tgl(soundsOn(), 'data-act="d-sounds"', 'Sounds'), 'A soft click as you tap, and a tick for each step of a dial or switch'),
    canHaptic() ? `Kept on ${coarse.matches ? 'this phone' : 'this device'}. Haptics on iPhone need iOS 18 or later; sounds follow its silent switch.` : 'Kept on this device.')}
  ${OFFLINE ? group('On this phone',
    link('Username', 'data-act="change-username"', '@' + esc(S.profile.username || who)) +
    `<div class="srow"><span class="k">Saved in this app<small class="keep">No account. Nothing leaves this phone</small></span><span class="off-dot" aria-hidden="true"></span></div>` +
    `<button class="srow link" data-act="backup"><span class="k">Back up now<small class="keep">${backupText()}</small></span><span class="chev" aria-hidden="true"></span></button>`,
    'Uninstalling the app deletes its data. Back up now and then, and to move to a new phone, import the backup there.')
  : S.local ? group('Account',
    `<div class="srow"><span class="k">Offline<small class="keep">Everything is saved on this phone only</small></span><span class="off-dot" aria-hidden="true"></span></div>` +
    link('Go online', 'data-act="go-online"', 'Sync to an account'),
    'Going online asks you to log in or create an account, then uploads this phone’s workouts to it.')
  : group('Account',
    link('Username', 'data-act="change-username"', '@' + esc(S.profile.username)) +
    (canGoLocal() ? link('Use offline', 'data-act="go-offline"', 'Keep data on this phone') : '') +
    (standalone() ? '' : link('Install the app', 'data-act="install"')),
    'Your sessions, exercises and splits are private to your account. Others only see a split when you share it.')}
  ${group('Your data', link('Export JSON', 'data-act="export" data-f="json"') + link('Export CSV', 'data-act="export" data-f="csv"') + link('Import JSON', 'data-act="import"'))}
  ${group('Help', link('User guide', 'data-act="nav" data-v="guide"') + link('Replay the tour', 'data-act="tour"') + link('How the numbers work', 'data-act="how"'))}
  ${group('About',
    `<div class="srow"><span class="k">Version<small class="keep">Build ${esc(BUILD_ID)}</small></span><span class="v ver">v${esc(VER_NUM)}${VER_PRE ? ` <span class="badge acc">${esc(VER_PRE.replace(/[.\d]+$/, ''))}</span>` : ''}</span></div>` +
    `<a class="srow link" href="${REPO}" target="_blank" rel="noopener noreferrer"><span class="k">Source code on GitHub</span><span class="v">${esc(REPO.split('/').pop())}</span><span class="chev" aria-hidden="true"></span></a>` +
    (/Android/.test(navigator.userAgent) ? `<a class="srow link" href="${RELEASES}" target="_blank" rel="noopener noreferrer"><span class="k">Android app<small class="keep">Download the APK from GitHub</small></span><span class="chev" aria-hidden="true"></span></a>` : ''),
    `${VER_PRE ? `This is ${/alpha/.test(VER_PRE) ? 'an early alpha' : 'a beta'}: features may change and you may meet the odd bug. ` : ''}Synergym is open source. Read the code, report a problem or suggest something on GitHub.`)}
  <section class="sg rv"><div class="sg-b">${S.local ? link('Delete data on this phone', 'data-act="delete-local"', '', ' center danger') : link('Sign out', 'data-act="signout"', '', ' center') + link('Delete account', 'data-act="delete-account"', '', ' center danger')}</div></section>
  </div>`;
}
const HOW = `<div class="sh-h"><h3>How the numbers work</h3>${xBtn()}</div><div class="how">
    <p><b>Set intensity.</b> Each set’s estimated one-rep max (weight × (1 + reps ÷ 30)) as a percentage of your best estimate on that exercise up to that day. 100 means you matched or beat your best. Bodyweight exercises use your bodyweight plus any added load.</p>
    <p><b>Session intensity.</b> The average of your set intensities, weighted by load × reps, so heavy working sets count more than light ones. Easy under 60, moderate to 75, hard to 88, then max effort. It reads “calibrating” until each exercise has a couple of sessions behind it.</p>
    <p><b>One-rep max.</b> Each exercise shows your 1RM: the higher of one you set by hand and the best estimate from your sets. A completed set that beats it raises it straight away, and fixing that set brings it back.</p>
    <p><b>Records (PRs).</b> A weight PR is heavier than anything you’ve lifted on that exercise. A rep PR is more reps than you’ve ever done at that weight or heavier. Heavier and more reps than your record set is both. Each set is judged as you type it, against everything before it, earlier sets that day included; an exercise’s first session sets the baseline. For bodyweight moves the weight is the added load.</p>
    <p><b>Next-set targets.</b> From your last two sessions of the exercise. With a rep range in your split (say 8–12), keep the weight and add reps until every set reaches the top, then add about 2.5% (at least 2.5 kg or 5 lb) and go back to the bottom; fall under the range twice and it drops 5%. Without a range: if your top set went at least as well as the time before, add weight and keep the reps; if it slipped, or your later sets fell short, hold the weight. Bodyweight moves add reps.</p>
    <p><b>Coach: today’s call.</b> <i>Rest</i> after more training days in a row than your split plans (2–4 without a split, by experience), or when your split has a rest day next. <i>Go easy</i> (about 10% lighter, a set fewer) when this week’s sets are 50% above your usual week, when two main lifts have come in 5% under their recent best two sessions running, when yesterday gave today’s muscles 6+ sets, or after two weeks away.</p>
    <p><b>Coach: resting muscles.</b> A muscle is ready again the day after a few sets, two days after six or more, three after ten. It’s a rule of thumb counted from your log, not a measurement. The coach is guidance, not medical advice: if something hurts, stop.</p>
    <p><b>Coach: deloads and weeks off.</b> A lighter week about every 10 weeks for beginners, 6 for intermediates and 5 for advanced lifters, counted from your last break (6+ days off) or lighter week; sooner if half your main lifts stall (3 sessions over 10+ days without beating their best by 1%) or two keep falling. A full week off after 16 weeks without a break, or if lifts are still stuck after a recent deload. A main lift is one trained 4+ times in 6 weeks. A deload is your call, one session at a time: the coach asks when one is due, and the <b>Deload</b> switch in a session makes that session lighter (about 10% off, half the sets) and marks it Deload. Switch it on in each session you want to be one.</p>
    <p><b>Coach: your split.</b> Give a split 6 to 8 weeks. Time to change when, at the rate you actually train, a 4+ day split hits major muscles less than once a week, or when half your main lifts have stalled after 8+ weeks outside a deload. Worth a tweak after 16 weeks with fewer than half your lifts still climbing, or when it skips a major muscle.</p>
    <p><b>Coach: goals.</b> Your current max is the best estimate from your last three sessions of the lift (sets of 1–12 reps), or a one-rep max you saved in the last 6 weeks, eased off after 3+ weeks away. A realistic pace blends your own 12-week trend with typical gains for your level (about 1%, 0.5% or 0.2% a week for beginner, intermediate and advanced), at most twice the typical rate, slowing as the months go on. The likely date uses that pace; the range uses 1.5× and 0.6× of it. The plan runs 4-week blocks of three building weeks and a deload: Build (4×6 at 72.5–77.5% of your max) while the goal is over 10% away, Strength (5×3–4 at 80–85%) within 10%, Peak (heavy doubles and singles, then a test) within 3%.</p>
    <p><b>Linked sets.</b> Link two or more sets and Synergym names the structure: two exercises make a superset, three or more a giant set. On one exercise, falling weight is a drop set, the same weight a rest-pause set, anything else a pyramid. Rest starts after the last set of a group.</p>
    <p><b>Consistency.</b> Sessions per week against your weekly target, averaged over the last 8 full weeks (or since your first session). A week at or above target scores 100. The streak counts consecutive weeks on target. Rest days you mark on Home show on the heat map; on a rest day no session can be started until you undo it.</p>
    <p><b>Consistency badge.</b> Six tiers from your consistency score. I for any session; II at a score of 40; III at 60 over 3 full weeks; IV at 75 over 6; V at 85 over 8; VI for holding V ${HOLD} weeks in a row. It follows the score both ways and keeps your best tier on record. Tap the badge on Home to open Consistency, with your tier at the top.</p>
    <p><b>This week.</b> Sessions since your week started (Monday unless you change it in Settings › Training), volume (weight × reps) against last week, and the lifts whose heaviest set beats your best from the four weeks before.</p>
    <p><b>Bodyweight.</b> One entry per day, from Settings or the Bodyweight widget. The change is your latest entry minus the first one in the range you’re viewing.</p>
    <p><b>Splits.</b> Home suggests the next training day of the split you used last, skipping rest days. Pick a different day from the Up next menu and the split carries on from there. A day marked “Same day as” the day before is a second session: it comes up next only on the day you trained the first, otherwise the split moves on to the next day.</p>
    <p><b>Done for today.</b> Once you finish a session with logged sets, Home shows today as completed and the next day waits for your next visit. Starting another session that day asks first, unless your split plans it as a second session. A day holds at most two sessions.</p>
  </div><button class="btn lg wide" data-act="close" style="margin-top:16px">Done</button>`;

/* ================= sheets ================= */
let sheetGen = 0;
/* every sheet opens where the button that opened it is: the one atButton names (Discard at the foot of a session
   opens at its ⋯), or else the one just tapped. A sheet opened from inside another (a menu's item, a question's
   answer) opens where that one was (lastAt) */
let sheetAt = null, sheetPop = false, lastAt = null;
/* pop: a short menu or question, as wide as it needs to be, beside its button rather than across the screen */
const atButton = (el, open, pop = false) => { sheetAt = el; sheetPop = pop; try { return open(); } finally { sheetAt = null; sheetPop = false; } };
/* what the tap being handled was on, if it was a tap (a page's own button, or a sheet's, which stands for its own) */
function tapAt() {
  const e = window.event; if (!e || e.type !== 'click' || !(e.target instanceof Element)) return null;
  /* the path the tap took, as it was when it landed: a menu's item has already gone with its menu by the time what it
     opens asks where it was */
  const path = e.composedPath(), el = /** @type {Element | undefined} */ (path.find(n => n instanceof Element && n.matches(TAPPABLE)));
  if (!el) return null;
  return path.includes($('#sheet')) ? (lastAt && lastAt.isConnected ? lastAt : null) : el;
}
/* the sheet's corner on the button's: it hangs down from a button in the top half of the screen and stands up from
   one in the bottom half, as wide as a sheet always is and kept on the screen. Where the button leaves too little room
   to use it (a phone on its side), it slides along just enough to be a usable height: its own height, or half the
   screen and at least 320px */
function placeSheet(sh, sp, at) {
  sh.classList.remove('at', 'hang'); for (const v of ['--at-x', '--at-t', '--at-b', '--at-h']) sh.style.removeProperty(v);
  const r = at && at.isConnected ? (paintOf(at) || { r: at.getBoundingClientRect() }).r : null;
  /* a paint's box has a top and a height, not always a bottom */
  const rb = r ? r.top + r.height : 0;
  if (!r || !r.width || rb < 0 || r.top > innerHeight) return;
  sh.classList.add('at');
  /* never under the status bar or over the home bar of an iPhone (the page's padding is their size) */
  const rs = getComputedStyle(document.documentElement), top0 = 8 + (parseFloat(rs.paddingTop) || 0), bot0 = 8 + (parseFloat(rs.paddingBottom) || 0);
  /* a tab's menu stands above the dock, centred on the tab, so the dock stays in view under it */
  const w = sp.offsetWidth, tab = at.matches('#nav > .nav-i'), x = Math.max(8, Math.min(r.left + (tab ? (r.width - w) / 2 : r.width - w), innerWidth - 8 - w));
  const need = Math.min(sp.scrollHeight, Math.max(320, innerHeight / 2), innerHeight - top0 - bot0), px = v => Math.round(v) + 'px';
  sh.style.setProperty('--at-x', px(x));
  if (r.top + r.height / 2 < innerHeight / 2) { const t = Math.max(top0, Math.min(r.top, innerHeight - bot0 - need)); sh.classList.add('hang'); sh.style.setProperty('--at-t', px(t)); sh.style.setProperty('--at-h', px(innerHeight - t - bot0)); }
  else { const b = Math.max(bot0, Math.min(innerHeight - (tab ? r.top - 14 : rb), innerHeight - top0 - need)); sh.style.setProperty('--at-b', px(b)); sh.style.setProperty('--at-h', px(innerHeight - b - top0)); }
}
/* the button a sheet was opened from gets the keyboard back when it closes */
let sheetFrom = null;
/* run once when the sheet open now closes, however it closes (Done, ✕, the scrim, Escape, a swipe down) */
let sheetAfter = null;
/* a copy of the open sheet, over it: what's seen of it while it goes, with nothing in it that can be pressed or found.
   box: where it was, dim: how dark it made the page */
let sheetSwap = null, sheetH = 0;
function sheetGhost() {
  const sh = $('#sheet'), sp = $('#sheet .sp'), s0 = sh.querySelector('.scrim'), r = sp.getBoundingClientRect();
  const w = document.createElement('div'), sc = s0.cloneNode(false), c = sp.cloneNode(true);
  w.className = sh.className + ' lq-sheet'; w.style.cssText = sh.style.cssText; w.setAttribute('aria-hidden', 'true'); w.inert = true;
  husk(sc); husk(c); c.style.animation = 'none'; w.append(sc, c); document.body.append(w); c.scrollTop = sp.scrollTop;
  return { w, sc, c, box: { left: r.left, top: r.top, width: r.width, height: r.height }, dim: getComputedStyle(s0).backgroundColor, title: (sp.querySelector('h3') || {}).textContent };
}
/* the panel turns into the next one: only the old words are left of the copy, and they fade where they were */
function sheetMorph(g, at) {
  const sp = $('#sheet .sp'), sc = $('#sheet .scrim');
  g.sc.remove(); g.w.classList.add('lq-bare');
  for (const e of g.c.children) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'linear', fill: 'forwards' });
  setTimeout(() => g.w.remove(), 120);
  sc.style.animation = 'none'; const dim = getComputedStyle(sc).backgroundColor; if (dim !== g.dim) sc.animate([{ backgroundColor: g.dim }, { backgroundColor: dim }], { duration: 280, easing: 'ease-out' });
  panelMorph(sp, { was: g.box, src: g.src, from: at, body: $('#sheet-body'), fade: 0 });
}
/* what's in an open sheet changed (another split's days, a link made, a group renamed): its height follows, from the
   edge it stands on. Not while you type in it: a list that filters as you write stays put */
{ const sp = $('#sheet .sp'), body = $('#sheet-body'); let gen = 0;
  new MutationObserver(() => {
    if ($('#sheet').hidden) return; const h = sp.offsetHeight;
    if (gen !== sheetGen || !sheetH) { gen = sheetGen; sheetH = h; return; }
    if (!liquid() || document.documentElement.classList.contains('kb-open') || body.contains(document.activeElement) && document.activeElement.matches('input,textarea')) { sheetH = h; return; }
    /* part of the way through a change already: it goes on from there */
    const on = running(sp); if (on === 'pour') { sheetH = h; return; }
    const r = on && sp.getBoundingClientRect(), was = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : { height: sheetH }, fade = on ? +getComputedStyle(body).opacity : 1;
    if (on) lqStop(sp); sheetH = sp.offsetHeight; if (on || Math.abs(sheetH - was.height) > 3) panelMorph(sp, { was, body, fade });
  }).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  /* anything else that sizes it (a section unfolding, the screen turned) */
  if (window.ResizeObserver) new ResizeObserver(() => { if (!running(sp)) sheetH = sp.offsetHeight; }).observe(sp);
}
/* a sheet opens at its top, not scrolled to where the last one was left (a hidden box keeps its scroll) */
function openSheet(html, mount) { sheetGen++; sheetAfter = null; const was = $('#sheet').hidden, at = sheetAt || (was ? tapAt() : null), pop = sheetPop; sheetAt = null; sheetPop = false; if (was) { sheetFrom = document.activeElement; lastAt = at; } const sh = $('#sheet'), sp0 = $('#sheet .sp'); lqStop(sp0); const swap = sheetSwap || (!was && liquid() ? { ...sheetGhost(), src: null } : null); if (sheetSwap) { sheetSwap.taken = true; sheetSwap = null; } sp0.style.transform = sp0.style.transition = sp0.style.animation = ''; $('#sheet-body').innerHTML = html; sh.hidden = false; if (was) sp0.scrollTop = 0; document.body.style.overflow = 'hidden'; mount && mount($('#sheet-body')); fluidApply($('#sheet-body'), null);
  /* a new sheet opens where its button is, if it has one (sheetAt), and pours out of what was tapped, in its colour
     (liquid.js). One opened from inside another takes its place: the panel turns into it */
  if (was) {
    sh.classList.toggle('pop', pop);
    placeSheet(sh, sp0, at);
    /* after whatever fills it in the same moment (a day picker draws its days right after opening), before it's drawn */
    if (liquid()) { sp0.style.animation = 'none'; sp0.style.visibility = 'hidden'; const g = sheetGen;
      queueMicrotask(() => { sp0.style.visibility = ''; if (g === sheetGen && !sh.hidden) { placeSheet(sh, sp0, at); if (swap) sheetMorph(swap, at); else pour(sp0, { from: at || undefined, kids: [$('#sheet .grab'), ...$('#sheet-body').children] }); } else if (swap) swap.w.remove(); }); }
    else tint(sp0, at || undefined);
  } else if (swap) {
    /* the same one drawn again (its title is the same) has nothing to fade: only its size can change */
    const g = sheetGen, same = swap.title === (sh.querySelector('h3') || {}).textContent;
    queueMicrotask(() => { if (g !== sheetGen || sh.hidden || same) { swap.w.remove(); if (g === sheetGen && !sh.hidden) panelMorph(sp0, { was: swap.box, body: $('#sheet-body') }); } else sheetMorph(swap, null); });
  }
  const f = $('#sheet-body').querySelector('input:not([type=hidden]),button'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); }
function closeSheet() {
  /* it drains back into the button it came from and turns back into it, unless a swipe has already taken it away. The
     sheet itself goes at once; what drains is a copy with nothing in it that can be pressed or found (liquid.js) */
  { const sh = $('#sheet'), sp = $('#sheet .sp'), src = sp._lqFrom; sp._lqFrom = null; lqStop(sp);
    if (!sh.hidden && !sp.style.transform && liquid() && src) {
      /* a moment's grace: if the same tap opens the next one (a menu's item), this panel turns into it (openSheet) */
      const g = sheetSwap = { ...sheetGhost(), src };
      queueMicrotask(() => { if (sheetSwap === g) sheetSwap = null; if (!g.taken) drain(g.c, { src, scrim: g.sc, clear: true, done: () => g.w.remove() }); });
    } else if (src) unhide({ _lqFrom: src });
    undye(sp); }
  $('#sheet').hidden = true; $('#sheet').classList.remove('at', 'hang', 'pop'); $('#sheet-body').innerHTML = ''; document.body.style.overflow = ''; const sp = $('#sheet .sp'); sp.style.transform = sp.style.transition = sp.style.animation = ''; const sc = $('#sheet .scrim'); sc.style.opacity = sc.style.transition = sc.style.animation = ''; sheetH = 0;
  const after = sheetAfter; sheetAfter = null; if (after) after();
  const from = sheetFrom; sheetFrom = null; if (from && from.isConnected && from !== document.body && matchMedia('(pointer:fine)').matches) try { from.focus({ preventScroll: true }); } catch {}
  if (UPD.ready) setTimeout(updMaybe, 400); }
/* An iPhone's keyboard slides over the page without making it shorter, so a sheet pinned to the bottom ends up
   under it: type in the exercise search and the list is hidden (GitHub issue #2). While a keyboard is up (the
   visible part of the screen is clearly shorter than the page, on a touch screen), the sheet fits the visible part
   above it and its list scrolls there. */
(() => {
  const vv = window.visualViewport; if (!vv) return;
  const root = document.documentElement, touch = matchMedia('(pointer:coarse)');
  const fit = () => {
    const kb = Math.round(innerHeight - vv.height - vv.offsetTop), on = kb > 80 && touch.matches;
    root.classList.toggle('kb-open', on);
    if (on) { root.style.setProperty('--vv-top', Math.round(vv.offsetTop) + 'px'); root.style.setProperty('--vv-h', Math.round(vv.height) + 'px'); }
    else { root.style.removeProperty('--vv-top'); root.style.removeProperty('--vv-h'); }
  };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
})();
/* drag a sheet down from its top to dismiss it, like a native bottom sheet */
(() => {
  const sp = $('#sheet .sp'); let y0 = null, dy = 0, t0 = 0;
  sp.addEventListener('touchstart', e => { if (sp.scrollTop > 0 || e.touches.length > 1 || e.target.closest('input,textarea,select,.range')) return; y0 = e.touches[0].clientY; dy = 0; t0 = performance.now(); }, { passive: true });
  sp.addEventListener('touchmove', e => {
    if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0);
    if (sp.scrollTop > 0) { y0 = null; dy = 0; sp.style.transform = ''; return; }
    if (dy) lqStop(sp); sp.style.animation = 'none'; sp.style.transition = 'none'; sp.style.transform = dy ? `translateY(${dy}px)` : '';
  }, { passive: true });
  sp.addEventListener('touchend', () => {
    if (y0 == null) return; const v = dy / Math.max(1, performance.now() - t0); y0 = null;
    sp.style.transition = 'transform .32s var(--ease)';
    /* closes this sheet once it has slid away, not one opened in the meantime */
    if (dy > 120 || (dy > 40 && v > .6)) { const g = sheetGen; sp.style.transform = 'translateY(105%)'; setTimeout(() => { if (g === sheetGen) closeSheet(); }, 260); }
    else sp.style.transform = '';
  });
  /* a drag the system interrupts (a call, a notification) settles back */
  sp.addEventListener('touchcancel', () => { if (y0 == null) return; y0 = null; sp.style.transition = 'transform .32s var(--ease)'; sp.style.transform = ''; });
})();
/* A bar that stays put in a sheet (a picker's title and search, a Save or Done row) is clear while nothing is under
   it, so the pane reads as one piece; once the list runs under it, a soft edge comes up behind it (style.css). The
   sheet is marked sc-top while it's scrolled down from the top, sc-more while there's more below */
(() => {
  const sp = $('#sheet .sp'); let wait = false;
  const mark = () => { const t = sp.scrollTop > 0, m = sp.scrollTop + sp.clientHeight < sp.scrollHeight - 1;
    if (sp.classList.contains('sc-top') !== t) sp.classList.toggle('sc-top', t);
    if (sp.classList.contains('sc-more') !== m) sp.classList.toggle('sc-more', m); };
  sp.addEventListener('scroll', mark, { passive: true });
  /* what's in it changes, or it changes size (opening, the keyboard, a phone turned). While it pours open its rows
     slide up into place, which adds to how far it scrolls until they land, so it looks again once they have */
  const ro = new ResizeObserver(() => { mark(); if (wait) return;
    const run = sp.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && isFinite(a.effect?.getComputedTiming().endTime));
    if (run.length) { wait = true; Promise.allSettled(run.map(a => a.finished)).then(() => { wait = false; mark(); }); } });
  ro.observe(sp); ro.observe($('#sheet-body'));
})();
document.addEventListener('keydown', e => {
  /* the update popup keeps the keyboard: nothing behind it, and it can't be closed */
  if ($('#upd')) { if (e.key === 'Tab' || e.key === 'Escape') { e.preventDefault(); $('#upd-go')?.focus(); } else if (!(e.key === 'Enter' || e.key === ' ') || document.activeElement?.id !== 'upd-go') e.preventDefault(); e.stopImmediatePropagation(); return; }
  /* an open sheet keeps the keyboard: Tab and Shift+Tab go round its own buttons and fields, not the page behind */
  if (e.key === 'Tab' && !$('#sheet').hidden) {
    const f = [...$$('#sheet .sp button, #sheet .sp input, #sheet .sp select, #sheet .sp textarea, #sheet .sp [href], #sheet .sp [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) return e.preventDefault();
    const i = f.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    return;
  }
  if (e.key === 'Escape' && !$('#sheet').hidden) return closeSheet();
  if (e.key === 'Escape' && S.view === 'widget') return back();
  /* L opens the Logbook tab, from anywhere that isn't a text box */
  if ((e.key === 'l' || e.key === 'L') && !e.metaKey && !e.ctrlKey && !e.altKey && S.user && S.loaded && S.profile.onboarded && $('#sheet').hidden && !LB_VIEWS.has(S.view)
    && !(e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]'))) { e.preventDefault(); return go(lbMode()); }
  const el = e.target; if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute && el.getAttribute('role') === 'button' && el.dataset.act) { e.preventDefault(); el.click(); }
});
function confirmSheet(title, body, yes, fn, no = 'Cancel') {
  sheetPop = true;
  openSheet(`<div class="sh-h"><h3>${esc(title)}</h3>${xBtn()}</div><p class="muted">${esc(body)}</p><div class="btns"><button class="btn ghost" data-act="close">${esc(no)}</button><button class="btn danger" id="cf-yes">${esc(yes)}</button></div>`, r => { r.querySelector('#cf-yes').onclick = () => { closeSheet(); fn(); }; });
}
function menuSheet(title, items, note = '', cls = '') {
  sheetPop = true;
  openSheet(`<div class="sh-h"><h3>${esc(title)}</h3>${xBtn()}</div>${note ? `<p class="muted sh-note">${esc(note)}</p>` : ''}<div class="menu${cls}">${items.map((it, i) => `<button data-mi="${i}" class="${it.warn ? 'warn' : ''}">${esc(it.label)}<span class="muted" style="font-size:13px">${esc(it.hint || '')}</span></button>`).join('')}</div>`,
    r => r.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { const it = items[+b.dataset.mi]; if (!it.stay) closeSheet(); it.fn(); }));
}
function exerciseForm(title, ex, onSave, extra = '') {
  let m = ex.muscle || '', k = ex.kind || 'w';
  const used = !!ex.id && [...S.sessions.values()].some(s => s.items.some(i => i.exId === ex.id && i.sets.some(setLogged)));
  openSheet(`<div class="sh-h"><h3>${esc(title)}</h3>${xBtn()}</div><div class="form">
  <label>Name<input class="field" id="ef-n" value="${esc(ex.name || '')}" maxlength="60" autocomplete="off"></label>
  <div id="ef-mw"${k === 'c' ? ' hidden' : ''}><span class="lbl">Muscle group</span><div class="chips" id="ef-m" style="margin-top:8px">${muscles().map(x => `<button class="chip${x === m ? ' on' : ''}" data-m="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
  <div><span class="lbl">Type</span><div class="chips" id="ef-k" style="margin-top:8px"><button class="chip${k === 'w' ? ' on' : ''}" data-k="w">Weighted</button><button class="chip${k === 'bw' ? ' on' : ''}" data-k="bw">Bodyweight</button><button class="chip${k === 'c' ? ' on' : ''}" data-k="c">Cardio</button></div></div></div>
  <div class="btns">${extra}<button class="btn" id="ef-save">Save</button></div>`, r => {
    r.querySelector('#ef-m').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; m = b.dataset.m; r.querySelectorAll('#ef-m .chip').forEach(c => c.classList.toggle('on', c === b)); };
    r.querySelector('#ef-k').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return;
      /* lifting and cardio log different things, so an exercise with history keeps its side */
      if (used && (b.dataset.k === 'c') !== (ex.kind === 'c')) return toast(ex.kind === 'c' ? 'It has cardio logged, so it stays cardio. Add a new exercise instead.' : 'It has sets logged, so it can’t become cardio. Add a new exercise instead.');
      k = b.dataset.k; r.querySelectorAll('#ef-k .chip').forEach(c => c.classList.toggle('on', c === b)); r.querySelector('#ef-mw').hidden = k === 'c'; };
    r.querySelector('#ef-save').onclick = () => {
      const n = r.querySelector('#ef-n').value.trim().replace(/\s+/g, ' ');
      if (!n) return toast('Give it a name');
      if (k === 'c') m = 'Cardio';
      else if (!m || (m === 'Cardio' && !muscles().includes('Cardio'))) return toast('Pick a muscle group');
      if (S.library.some(e => e.id !== ex.id && e.name.toLowerCase() === n.toLowerCase())) return toast('You already have an exercise with that name');
      closeSheet(); onSave({ name: n.slice(0, 60), muscle: m, kind: k });
    };
    r.querySelector('#ef-del')?.addEventListener('click', () => { closeSheet(); removeExercise(ex.id); });
  });
}
function newExercise(prefill = {}, then) {
  const c = prefill.muscle === 'Cardio' && !muscles().includes('Cardio');
  exerciseForm(c ? 'Add cardio' : 'Add exercise', { name: prefill.name || '', muscle: c ? 'Cardio' : prefill.muscle || '', kind: c ? 'c' : 'w' }, v => {
    const ex = { id: uuid(), ...v, archived: false, isDefault: false };
    S.library.push(ex); queue('x:' + ex.id, 0);
    if (then) then(ex); else { render(false); toast(`${ex.name} added`); }
  });
}
function editExercise(id) {
  const ex = exOf(id); if (!ex) return;
  exerciseForm('Edit exercise', ex, v => { Object.assign(ex, v); queue('x:' + ex.id, 0); render(false); toast('Saved'); },
    `<button class="btn line" id="ef-del" style="margin-right:auto;color:var(--bad)">${ex.archived ? 'Restore to list' : 'Remove'}</button>`);
}
function removeExercise(id) {
  const ex = exOf(id); if (!ex) return;
  if (ex.archived) { ex.archived = false; queue('x:' + id, 0); render(false); return toast(`${ex.name} is back in your list`); }
  const used = [...S.sessions.values()].some(s => s.items.some(i => i.exId === id));
  if (used) confirmSheet(`Remove ${ex.name}?`, 'It has logged sets, so its history is kept. It disappears from your list and the picker; you can restore it later.', 'Remove', () => { ex.archived = true; queue('x:' + id, 0); if (S.view === 'exercise') back(); else render(false); toast('Removed from your list'); });
  else confirmSheet(`Delete ${ex.name}?`, 'It has no logged sets, so it is deleted from your list.', 'Delete', () => { S.library = S.library.filter(e => e.id !== id); queue('x:' + id, 0); if (S.view === 'exercise') back(); else render(false); toast('Deleted'); });
}

const SEARCH_ICON = '<svg class="ico q-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>';
/* exercise picker (session / split) */
function openPicker(mode, extra = {}) {
  S.pk = { mode, m: '', q: '', added: 0, ...extra };
  const title = mode === 'session' ? 'Add exercise' : mode === 'replace' || mode === 'sp-replace' ? `Replace ${esc(extra.name)}` : `Add to ${dayLabel(S.splits.get(extra.split)?.days, extra.day)}`;
  /* the title, search and muscle chips stay pinned while the list scrolls under them; the chips step aside while
     you type (a search looks through every muscle), and the keyboard's Search/Enter key takes the top match */
  openSheet(`<div class="pk-top"><div class="sh-h"><h3>${title}</h3>${xBtn()}</div>
  ${mode === 'replace' ? `<p class="muted pk-note">Keeps its place and its ${plural(extra.n, 'set')}. Hints come from the new exercise’s last time.</p>` : ''}
  ${mode === 'sp-replace' ? `<p class="muted pk-note">Keeps its place in the day${extra.cardio ? '' : `, its ${plural(extra.n, 'set')} of ${esc(extra.reps || 'its reps')}`} and any link. The coach sets its targets from the new exercise’s history.</p>` : ''}
  <div class="q-wrap">${SEARCH_ICON}<input class="search" id="pkq" type="search" placeholder="Search your exercises" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60" aria-controls="pkl">
  <button class="q-x" data-act="pk-clear" aria-label="Clear search" hidden>${ICON.x}</button></div>
  <div class="hscroll" id="pkm"></div></div><div id="pkl" class="pk-list" aria-live="polite"></div>`, r => {
    const q = r.querySelector('#pkq');
    q.addEventListener('input', () => { S.pk.q = q.value; pickerList(); });
    q.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); $('#pkl .pk')?.click(); });
    pickerList();
  });
}
/* examples for the "Other … exercise" row at the end of each muscle group in the picker */
const OTHER_EX = { Chest: 'cable press, machine fly', Back: 'chest-supported row, rack pull', Shoulders: 'landmine press, Y-raise', Biceps: 'spider curl, cable curl',
  Triceps: 'JM press, kickback', Quads: 'hack squat, sissy squat', Hamstrings: 'Nordic curl, good morning', Glutes: 'glute bridge, hip abduction', Calves: 'seated calf raise, tibialis raise',
  Core: 'Pallof press, dead bug', 'Full body': 'thruster, sled push' };
/* search: names that start with what's typed first, then a word in them, then anywhere; the matched letters marked */
const hitAt = (name, ql) => { const n = name.toLowerCase(); if (n.startsWith(ql)) return 0; const w = n.indexOf(' ' + ql); return w >= 0 ? w + 1 : n.indexOf(ql); };
const hitRank = (name, ql) => { const i = hitAt(name, ql); return i === 0 ? 0 : i > 0 && name[i - 1] === ' ' ? 1 : 2; };
function hitName(name, ql) {
  const i = ql ? hitAt(name, ql) : -1;
  return i < 0 ? esc(name) : `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + ql.length))}</mark>${esc(name.slice(i + ql.length))}`;
}
function pickerList() {
  const q = S.pk.q.trim(), ql = q.toLowerCase(), rp = S.pk.mode === 'replace' || S.pk.mode === 'sp-replace' ? S.pk : null, inDay = S.pk.mode === 'sp-replace';
  /* a replacement is the same sort as what it replaces: a lift for a lift, cardio for cardio */
  const m = rp && rp.cardio ? 'Cardio' : q ? '' : S.pk.m, fits = e => !rp || (isCardio(e) === rp.cardio && e.id !== rp.exId);
  /* Cardio sits next to All: what's in the library, then the built-in kinds not added yet */
  $('#pkm').hidden = !!(rp && rp.cardio) || !!q;
  const qx = $('#sheet-body .q-x'); if (qx) qx.hidden = !S.pk.q;
  $('#pkm').innerHTML = rp && rp.cardio ? '' : ['', ...(rp ? [] : ['Cardio']), ...muscles().filter(x => x !== 'Cardio')].map(x => `<button class="chip${m === x ? ' on' : ''}" data-act="pk-m" data-m="${esc(x)}">${esc(x || 'All')}</button>`).join('');
  const uses = id => S.A.ex.get(id)?.n || S.A.cr.ex.get(id)?.n || 0, sid0 = S.pk.mode === 'session' || S.pk.mode === 'replace' ? S.arg : null;
  const inSess = !rp ? null : inDay ? new Set((S.splits.get(rp.split)?.days[rp.day]?.exercises || []).map(x => x.exId)) : new Set(cur()?.items.map(x => x.exId));
  const lib = S.library.filter(e => !e.archived && fits(e) && (!m || (m === 'Cardio' ? isCardio(e) || e.muscle === 'Cardio' : e.muscle === m)) && (!ql || e.name.toLowerCase().includes(ql)))
    .sort((a, b) => (ql ? hitRank(a.name, ql) - hitRank(b.name, ql) : 0) || uses(b.id) - uses(a.id) || a.name.localeCompare(b.name));
  const kinds = m === 'Cardio' || (ql && (!rp || rp.cardio)) ? CARDIO.filter(c => (!ql || c.name.toLowerCase().includes(ql)) && !S.library.some(e => isCardio(e) && !e.archived && e.name.toLowerCase() === c.name.toLowerCase())) : [];
  const exact = q && S.library.some(e => e.name.toLowerCase() === ql);
  const row = e => {
    const here = inSess && inSess.has(e.id) ? (inDay ? ' · in this day' : ' · in this session') : '';
    if (isCardio(e)) { const b = lastBoutFor(e.id, sid0), du = cMeasure(e).du;
      return `<button class="pk" data-act="pk-pick" data-id="${e.id}"><span class="pk-t"><span class="n">${hitName(e.name, ql)}</span>${e.isDefault ? '' : '<span class="badge acc">Custom</span>'}<span class="sub">Cardio${here}</span></span><span class="last">${b ? `${fmtDur(b.t)}${b.d ? ` · ${fmtDist(b.d, du)} ${du}` : ''}` : ''}</span></button>`; }
    const last = lastSetsFor(e.id, sid0);
    const t = last ? last.reduce((b, st) => e1rm(loadOf(st, e), st.r) > e1rm(loadOf(b, e), b.r) ? st : b, last[0]) : null;
    return `<button class="pk" data-act="pk-pick" data-id="${e.id}"><span class="pk-t"><span class="n">${hitName(e.name, ql)}</span>${e.isDefault ? '' : '<span class="badge acc">Custom</span>'}<span class="sub">${esc(e.muscle)}${e.kind === 'bw' ? ' · bodyweight' : ''}${here}</span></span><span class="last">${t ? (e.kind === 'bw' ? (+t.w ? `+${fmtW(+t.w)}×${t.r}` : `${t.r} reps`) : `${fmtW(+t.w || 0)}×${t.r}`) : ''}</span></button>`;
  };
  let h = '';
  const addNew = q && !exact ? `<button class="pk" data-act="pk-new"><span class="pk-t"><span class="n">Add “${esc(q)}”</span><span class="sub">New exercise in your list</span></span><span class="lbl">New</span></button>` : '';
  /* replacing a lift, with nothing typed or picked: the ones for the same muscle first */
  const same = rp && !rp.cardio && !m && !q && rp.muscle ? lib.filter(e => e.muscle === rp.muscle) : [];
  if (same.length) {
    const other = lib.filter(e => e.muscle !== rp.muscle);
    h += `<span class="lbl pk-sec">Also works ${esc(rp.muscle.toLowerCase())}</span>${same.map(row).join('')}${other.length ? `<span class="lbl pk-sec">Everything else</span>${other.map(row).join('')}` : ''}`;
  } else h += lib.map(row).join('');
  h += kinds.map(c => `<button class="pk" data-act="pk-cardio" data-k="${c.key}"><span class="pk-t"><span class="n">${hitName(c.name, ql)}</span><span class="sub">Cardio</span></span><span class="lbl">Add</span></button>`).join('');
  if (m === 'Cardio' && !q) h += `<button class="pk" data-act="pk-new"><span class="pk-t"><span class="n">Other cardio…</span><span class="sub">Name your own: assault bike, hiking, a class</span></span><span class="lbl">New</span></button>`;
  /* every muscle group ends with a way to add your own to it, already filed under that group */
  else if (m && !q) h += `<button class="pk pk-other" data-act="pk-new"><span class="pk-t"><span class="n">Other ${esc(m.toLowerCase())} exercise…</span><span class="sub">${OTHER_EX[m] ? `Name your own: ${OTHER_EX[m]}` : `Name your own and it’s filed under ${esc(m)}`}</span></span><span class="lbl">New</span></button>`;
  /* while searching: how many matched, the best one marked as what Enter picks, and adding a new one last */
  if (q) { const n = lib.length + kinds.length;
    h = (n ? `<span class="lbl pk-count">${n} ${n === 1 ? 'match' : 'matches'}<span class="pk-enter"> · ↵ picks the first</span></span>` : '') + h + addNew; }
  if (!h) h = `<div class="empty">No exercises match. Type a name to add a new one.</div>`;
  $('#pkl').innerHTML = h;
  if (q) $('#pkl .pk')?.classList.add('first');
}
function picked(ex) {
  if (S.pk.mode === 'session') { closeSheet(); addExercise(ex.id); }
  else if (S.pk.mode === 'replace') {
    if (isCardio(ex) !== S.pk.cardio) return toast(S.pk.cardio ? 'Cardio swaps for cardio' : 'A lift swaps for a lift, not cardio');
    closeSheet(); replaceItem(S.pk.item, ex.id);
  }
  else if (S.pk.mode === 'sp-replace') {
    if (isCardio(ex) !== S.pk.cardio) return toast(S.pk.cardio ? 'Cardio swaps for cardio' : 'A lift swaps for a lift, not cardio');
    const sp = S.splits.get(S.pk.split), d = sp && sp.days[S.pk.day], x = d && d.exercises.find(y => y.id === S.pk.x);
    closeSheet(); if (!x) return;
    const was = { exId: x.exId, name: x.name, muscle: x.muscle, kind: x.kind };
    Object.assign(x, { exId: ex.id, name: ex.name, muscle: ex.muscle, kind: isCardio(ex) ? 'c' : ex.kind });
    touchSplit(sp, 0); render(false);
    toast(`${was.name} replaced with ${ex.name}`, { label: 'Undo', fn: () => { Object.assign(x, was); touchSplit(sp, 0); render(false); } });
  }
  else if (S.pk.mode === 'split') {
    const sp = S.splits.get(S.pk.split), d = sp && sp.days[S.pk.day]; if (!d) return closeSheet();
    if (d.exercises.length >= 30) return toast('A day holds up to 30 exercises');
    d.exercises.push(isCardio(ex) ? { id: sid(), exId: ex.id, name: ex.name, muscle: ex.muscle, kind: 'c', sets: 1, reps: '', min: 30 } : { id: sid(), exId: ex.id, name: ex.name, muscle: ex.muscle, kind: ex.kind, sets: 3, reps: '8-12' });
    queue('sp:' + sp.id); render(false); S.pk.added++; toast(`${ex.name} added to ${dayLabel(sp.days, S.pk.day)}`);
  }
}

/* ================= actions: sessions ================= */
function newSession(extra = {}) {
  const s = { id: uuid(), name: null, startedAt: Date.now(), endedAt: null, notes: '', items: [], splitId: null, splitDay: null, ...extra };
  cue('start');
  S.sessions.set(s.id, s); queue('s:' + s.id, 0); go('session', s.id);
}
function startSession(force = false) {
  const a = activeSession(); if (a) return go('session', a.id);
  if (restBlock(() => startSession(force)) || dayFull() || (!force && askSecond(() => startSession(true)))) return;
  newSession();
}
/* today is marked as a rest day: no session until it's undone. Says so, offers to undo it and carry on, returns true */
function restBlock(proceed) {
  if (!isRestToday()) return false;
  openSheet(`<div class="sh-h"><h3>Today is a rest day</h3>${xBtn()}</div>
  <div class="sec-done"><span class="dt-check rest" aria-hidden="true">${ICON.moon}</span><span><b>Rest day logged</b><span class="muted">Recovery is part of the plan.</span></span></div>
  <p class="muted" style="margin:12px 0 4px">To log a session today, undo the rest day first.</p>
  <div class="btns"><button class="btn ghost" data-act="close">Keep resting</button><button class="btn" id="rest-go">Undo rest day</button></div>`, r => {
    r.querySelector('#rest-go').onclick = () => { closeSheet(); setRestToday(false); proceed(); };
  });
  return true;
}
/* two sessions done today: that's the day's limit. Says so and returns true. */
function dayFull() {
  const done = doneToday(); if (done.length < DAY_MAX) return false;
  openSheet(`<div class="sh-h"><h3>Done for today</h3>${xBtn()}</div>
  <div class="list today-list">${done.slice().reverse().map(sessRowToday).join('')}</div>
  <p class="muted" style="margin:12px 0 4px">You’ve logged ${DAY_MAX} sessions today, the most for one day. Recover well; your next session can start tomorrow.</p>
  <div class="btns"><button class="btn" data-act="close">Got it</button></div>`);
  return true;
}
/* today's sessions in a sheet; each opens the session */
const sessRowToday = s => rowSession(s).replace('data-act="open"', 'data-act="open-today"');
/* after a finished session today, starting another is a second session: say so and ask first.
   Returns true when it asked (the start then happens only if the user confirms). */
function askSecond(proceed) {
  const done = doneToday(); if (!done.length) return false;
  const last = done[0], n = done.length + 1;
  openSheet(`<div class="sh-h"><h3>You’ve trained today</h3>${xBtn()}</div>
  <div class="sec-done"><span class="dt-check" aria-hidden="true">${ICON.check}</span><span><b>${esc(sessName(last))}</b><span class="muted">Finished at ${fmtTime(last.endedAt)}${done.length > 1 ? ` · ${plural(done.length, 'session')} today` : ''}</span></span></div>
  <p class="muted" style="margin:12px 0 4px">Starting again logs a ${ord(n)} session for today, the last one the day can hold. To plan training twice a day, mark a day in your split as “Same day as” the day before.</p>
  <div class="btns"><button class="btn ghost" data-act="close">Not now</button><button class="btn" id="sec-go">Start a ${ord(n)} session</button></div>`, r => {
    r.querySelector('#sec-go').onclick = () => { closeSheet(); proceed(); };
  });
  return true;
}
/* marks: show "up next" and "done today" (not when logging a past day) */
function dayPicker({ title, note, onPick, foot = [], marks = true }) {
  const splits = [...S.splits.values()].filter(sp => sp.days.some(d => !isRestDay(d))).sort((x, y) => y.updatedAt - x.updatedAt);
  const nx = marks ? nextSplitDay() : null; let sel = nx ? nx.sp.id : (nextSplitDay()?.sp.id || splits[0]?.id);
  const doneIds = new Set(marks ? doneToday().map(s => s.splitId + ':' + s.splitDay) : []), body = $('#sheet-body');
  const draw = () => {
    const prev = fluidCapture(body), sp = S.splits.get(sel);
    body.innerHTML = `<div class="sh-h"><h3>${esc(title)}</h3>${xBtn()}</div>
    ${sp ? `${splits.length > 1 ? `<span class="lbl">Split</span><div class="hscroll st-splits">${splits.map(x => `<button class="chip${x.id === sel ? ' on' : ''}" data-st-sp="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ``}
      <span class="lbl st-q">${splits.length > 1 ? '' : esc(sp.name) + ' · '}Which day?</span>
      <div class="st-days">${sp.days.map((d, i) => { if (isRestDay(d)) return ''; const isNext = nx && nx.sp.id === sp.id && nx.i === i, g = dayGroups(d).size, dn = doneIds.has(sp.id + ':' + i);
        return `<button class="st-day${isNext ? ' next' : ''}${dn ? ' done' : ''}" data-st-day="${i}"><span class="lbl">${dayLabel(sp.days, i)}${dn ? ` · ${ICON.check}done today` : isNext ? ' · up next' : ''}</span><b>${esc(d.type || 'Training')}</b><span class="sub">${d.exercises.length ? esc(d.exercises.slice(0, 4).map(x => x.name).join(' · ')) + (d.exercises.length > 4 ? ` +${d.exercises.length - 4}` : '') : 'No exercises yet'}${g ? ` · ${plural(g, 'linked group')}` : ''}</span></button>`; }).join('')}</div>
      ${note ? `<p class="muted st-note">${note}</p>` : ''}`
    : `<p class="muted" style="margin-bottom:var(--s0)">Plan a split and its days show up here, ready to start with sets and reps filled in.</p>`}
    ${foot.length || !sp ? `<div class="btns st-foot">${foot.map((f, k) => `<button class="btn ${f.cls || 'line'}" data-st-foot="${k}">${esc(f.label)}</button>`).join('')}${sp ? '' : '<button class="btn" id="st-plan">Plan a split</button>'}</div>` : ''}`;
    fluidApply(body, prev);
    body.querySelectorAll('[data-st-sp]').forEach(b => b.onclick = () => { const n = $$('.st-day', body).length; sel = b.dataset.stSp; buzz(); draw(); const l = $$('.st-day', body); riseIn(l.slice(n)); l.slice(0, n).forEach((d, i) => riseIn([...d.children], i * 14, 6, .3)); });
    body.querySelectorAll('[data-st-day]').forEach(b => b.onclick = () => { closeSheet(); onPick(sel, +b.dataset.stDay); });
    body.querySelectorAll('[data-st-foot]').forEach(b => b.onclick = () => { closeSheet(); foot[+b.dataset.stFoot].fn(); });
    body.querySelector('#st-plan')?.addEventListener('click', () => { closeSheet(); go('splits'); });
  };
  openSheet('', null); draw();
}
function startMenu(force = false) {
  const a = activeSession(); if (a) return go('session', a.id);
  if (restBlock(() => startMenu(force)) || dayFull()) return;
  const nx = nextSplitDay(), planned = nx && nx.second && plannedSecond(nx.sp.id, nx.i);
  if (!force && !planned && askSecond(() => startMenu(true))) return;
  const again = doneToday().length > 0;
  dayPicker({ title: again ? 'Second session today' : 'Start a session', note: 'Filled in from that day. Change anything as you go.',
    onPick: (sp, i) => startFromSplit(sp, i, true), foot: [{ label: 'Blank session', fn: () => startSession(true) }, ...(again ? [] : [{ label: 'Rest today', fn: () => setRestToday(true) }])] });
}
function nextMenu() {
  const nx = nextSplitDay();
  dayPicker({ title: 'Up next', note: 'Home and the + button use this day until you start your next session. Then your split carries on.',
    onPick: (sp, i) => { S.profile.nextDay = { sp, i, at: Date.now() }; queue('p', 200); render(false); toast(`Up next: ${S.splits.get(sp)?.days[i]?.type || dayLabel(S.splits.get(sp)?.days, i)}`); },
    foot: nx && nx.picked ? [{ label: 'Back to the split’s order', fn: () => { S.profile.nextDay = null; queue('p', 200); render(false); toast('Following your split’s order'); } }] : [] });
}
function ensureExercise(x) {
  let e = x.exId && exOf(x.exId);
  if (!e) e = S.library.find(y => y.name.toLowerCase() === x.name.toLowerCase());
  if (!e) { e = { id: uuid(), name: x.name, muscle: x.muscle, kind: x.kind, archived: false, isDefault: false }; S.library.push(e); queue('x:' + e.id, 0); }
  return e;
}
/* ================= calendar reminders =================
   A split's training days as weekly events in the phone's own calendar: it reminds before each one, and the
   event's link (/go/<split>/<day>) opens that workout here. Made on the phone as an .ics file, no server. */
const RESHARE_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/></svg>';
const CAL_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
const WD_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/* the days that are trained (not rest, not a same-day second session), in order */
const trainDays = sp => sp.days.map((d, i) => ({ d, i })).filter(({ d, i }) => !isRestDay(d) && !isSecond(sp.days, i)).map(({ d, i }) => ({ i, title: d.type || `Day ${i + 1}`, n: d.exercises.length, sets: d.exercises.reduce((x, e) => x + (+e.sets || 0), 0), names: d.exercises.map(e => exOf(e.exId)?.name || e.name).filter(Boolean) }));
/* when you usually start: the middle of your last ten sessions' start times, to the quarter hour; else 18:00 */
function usualTime() {
  const m = sorted().slice(0, 10).map(s => { const d = new Date(s.startedAt); return d.getHours() * 60 + d.getMinutes(); }).sort((a, b) => a - b);
  if (!m.length) return '18:00';
  const q = Math.round(m[m.length >> 1] / 15) * 15 % 1440;
  return `${pad(Math.floor(q / 60))}:${pad(q % 60)}`;
}
const calKey = id => 'sg-cal:' + id;
/* a time as this device writes it (18:00 or 6:00 PM), the way the time box beside it shows it */
const clock = t => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
function calSheet(spid) {
  const sp = S.splits.get(spid); if (!sp) return;
  const tr = trainDays(sp); if (!tr.length) return toast('Add a training day to this split first');
  let st = null; try { st = JSON.parse(localStorage.getItem(calKey(spid)) || 'null'); } catch {}
  const C = { wd: st?.wd?.length ? st.wd : DEFAULT_DAYS[Math.min(7, tr.length)], time: /^\d\d:\d\d$/.test(st?.time || '') ? st.time : usualTime(), alarm: [15, 30, 60].includes(st?.alarm) ? st.alarm : 30 };
  const draw = () => {
    const P = weekPlan(tr, C.wd), n = P.rows.length, body = $('#sheet-body'), was = body.querySelector('.cal-a') ? fluidCapture(body) : null;
    body.innerHTML = `<div class="sh-h"><h3>Add to your calendar</h3>${xBtn()}</div>
    <p class="muted sh-note">Your phone’s calendar reminds you before each training day, ${OFFLINE ? 'and says which workout is next.' : 'and the reminder’s link opens that workout in Synergym.'}</p>
    <div class="cal-sec"><span class="lbl" id="cal-dl">Training days</span>
      <div class="cal-days" role="group" aria-labelledby="cal-dl">${WD_SHORT.map((d, i) => `<button class="${C.wd.includes(i) ? 'on' : ''}" data-cal-wd="${i}" aria-pressed="${C.wd.includes(i)}" aria-label="${d}">${d[0]}</button>`).join('')}</div></div>
    <div class="cal-sec cal-two"><label class="cal-t"><span class="lbl">Time</span><input class="field" id="cal-time" type="time" value="${C.time}" step="900"></label>
      <span class="cal-a"><span class="lbl" id="cal-al">Remind me</span><span class="seg" role="group" aria-labelledby="cal-al">${[[15, '15 min'], [30, '30 min'], [60, '1 h']].map(([v, l]) => `<button class="${C.alarm === v ? 'on' : ''}" data-cal-al="${v}" aria-pressed="${C.alarm === v}">${l}</button>`).join('')}</span></span></div>
    <div class="cal-sec"><span class="lbl">Your week</span>
      ${n ? `<div class="cal-wk">${P.rows.map(r => `<div><b>${WD_SHORT[r.wd]}</b><span>${esc(r.day ? r.day.title : 'Training')}</span><span class="muted">${clock(C.time)}${r.day ? ` · ${plural(r.day.n, 'exercise')}` : ''}</span></div>`).join('')}</div>` : `<p class="muted cal-note">Pick the days you train.</p>`}
      ${n && !P.named ? `<p class="muted cal-note">${esc(sp.name)} has ${plural(tr.length, 'training day')}, so it rotates through the week: each reminder opens whatever is next in it.</p>` : ''}</div>
    <p class="muted cal-note">Repeats every week. If you change the split or your days, delete these events in your calendar and add them again.</p>
    <button class="btn cal-go" id="cal-add"${n ? '' : ' disabled'}>${CAL_ICON}<span>${n ? `Add ${plural(n, 'weekly event')}` : 'Add to calendar'}</span></button>`;
    if (was) fluidApply(body, was);
  };
  openSheet('', r => {
    draw();
    r.addEventListener('click', e => {
      const w = e.target.closest('[data-cal-wd]'), a = e.target.closest('[data-cal-al]');
      if (w) { const d = +w.dataset.calWd; C.wd = C.wd.includes(d) ? C.wd.filter(x => x !== d) : [...C.wd, d].sort((x, y) => x - y); buzz(6); draw(); }
      else if (a) { C.alarm = +a.dataset.calAl; draw(); }
      else if (e.target.closest('#cal-add')) calAdd(sp, tr, C);
    });
    r.addEventListener('change', e => { if (e.target.id === 'cal-time' && /^\d\d:\d\d$/.test(e.target.value)) { C.time = e.target.value; draw(); } });
  });
}
function calAdd(sp, tr, C) {
  const P = weekPlan(tr, C.wd); if (!P.rows.length) return;
  const avg = Math.round(tr.reduce((x, t) => x + t.sets, 0) / tr.length), base = site() + '/go/' + sp.id;
  const how = '\n\nOn iPhone the link opens in Safari (sign in there once), or open Synergym from your Home Screen.';
  /* the offline app has no website to link to: the event just says where to start it */
  const start = u => OFFLINE ? '\n\nStart it in Synergym Offline.' : `\n\nStart it: ${u}${how}`;
  const events = P.rows.map(r => r.day
    ? { wd: r.wd, title: `${r.day.title} · Synergym`, url: OFFLINE ? '' : `${base}/${r.day.i}`, minutes: sessionMinutes(r.day.sets), uid: `${sp.id}-${r.wd}@synergym`,
        notes: `${sp.name}: ${r.day.title}. ${r.day.names.join(', ')}.${start(`${base}/${r.day.i}`)}` }
    : { wd: r.wd, title: 'Training · Synergym', url: OFFLINE ? '' : base, minutes: sessionMinutes(avg), uid: `${sp.id}-${r.wd}@synergym`,
        notes: `${sp.name}: whatever is next in it.${start(base)}` });
  const ics = buildIcs({ events, time: C.time, alarm: C.alarm });
  try { localStorage.setItem(calKey(sp.id), JSON.stringify(C)); } catch {}
  download(`${(sp.name || 'split').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'split'}-synergym.ics`, ics, 'text/calendar;charset=utf-8');
  closeSheet(); toast(`Calendar file ready: open it to add ${plural(events.length, 'event')}`);
}
/* the link from a calendar event: the split's day, or ("/go/<split>") whatever is next in that split */
function goPending() {
  let p = null; try { p = JSON.parse(localStorage.getItem('sg-go') || 'null'); localStorage.removeItem('sg-go'); } catch {}
  if (!p || !p.to || Date.now() - p.at > 864e5) return;
  const [spid, di] = String(p.to).split('/');
  setTimeout(() => goWorkout(spid, di), 0);
}
function goWorkout(spid, di) {
  const a = activeSession(); if (a) { go('session', a.id); return toast('Your session is still going: here it is'); }
  const sp = S.splits.get(spid); if (!sp) return toast('That split isn’t in your account any more');
  const tr = trainDays(sp); if (!tr.length) return go('split', sp.id);
  let i = di === undefined || di === '' ? NaN : +di;
  if (!sp.days[i] || isRestDay(sp.days[i])) {
    /* whatever is next in this split: the day after the last one trained from it, else its first */
    const last = sorted().find(s => s.splitId === sp.id), k = last ? tr.findIndex(t => t.i > last.splitDay) : 0;
    i = tr[k >= 0 ? k : 0].i;
  }
  const before = activeSession();
  startFromSplit(sp.id, i);
  const now = activeSession(); if (now && now !== before) toast(`${sp.days[i].type || 'Workout'} started from your calendar`);
}
function startFromSplit(spid, di, force = false) {
  const a = activeSession(); if (a) { toast('Finish your current session first'); return go('session', a.id); }
  const sp = S.splits.get(spid), d = sp && sp.days[di]; if (!d) return;
  if (restBlock(() => startFromSplit(spid, di, force)) || dayFull()) return;
  if (!force && !plannedSecond(spid, di) && askSecond(() => startFromSplit(spid, di, true))) return;
  const items = splitItems(d, coachOn());
  newSession({ name: d.type || null, items, splitId: spid, splitDay: di });

}
/* a split day's exercises as session items, with the coach's targets (or last time's numbers) as hints */
function splitItems(d, withCoach) {
  const groups = dayGroups(d), gid = new Map();
  const items = d.exercises.map(x => {
    const e = ensureExercise(x);
    /* cardio: one bout, the planned minutes as its time hint */
    if (isCardio(e)) { const m = lastMetrics(e.id) || defaultMetrics(e.name), lb = lastBoutFor(e.id);
      return { id: sid(), exId: e.id, m, sets: [{ id: sid(), w: null, r: null, pw: null, pr: null, t: null, pt: (x.min || 30) * 60, d: null, pd: lb && m.includes('d') ? lb.d ?? null : null, done: false, g: null }] }; }
    const last = lastSetsFor(e.id), r0 = parseInt(String(x.reps)) || null, gr = x.g && groups.get(x.g), plan = withCoach ? planFor(e.id, { reps: x.reps, sets: x.sets }) : null;
    /* last time's tags carry over */
    const tg = lastTags(e.id);
    return { id: sid(), exId: e.id, ...(tg.length ? { tags: tg } : {}), sets: Array.from({ length: plan ? plan.sets : x.sets }, (_, i) => {
      const l = plan ? { w: plan.next.w, r: plan.next.r } : last && last[Math.min(i, last.length - 1)];
      /* superset / giant set: set i of each linked exercise forms round i; a single linked exercise links all its sets */
      let g = null; if (gr) { const key = gr.js.length > 1 ? x.g + ':' + i : x.g; if (!gid.has(key)) gid.set(key, sid()); g = gid.get(key); }
      return { id: sid(), w: null, r: null, pw: l ? l.w : null, pr: plan ? aimReps(plan, last, i) : r0 ?? (l ? l.r : null), done: false, g };
    }) };
  });
  cleanGroups({ items });
  return items;
}
function repeatSession(id, force = false) {
  const src = S.sessions.get(id); if (!src) return;
  const a = activeSession(); if (a) { toast('Finish your current session first'); return go('session', a.id); }
  if (restBlock(() => repeatSession(id, force)) || dayFull() || (!force && askSecond(() => repeatSession(id, true)))) return;
  const gm = new Map();
  newSession({ name: src.name, splitId: src.splitId, splitDay: src.splitDay,
    items: src.items.map(it => isCardio(exOf(it.exId))
      ? { id: sid(), exId: it.exId, m: itemMetrics(it).slice(), sets: it.sets.map(st => ({ id: sid(), w: null, r: null, pw: null, pr: null, t: null, pt: st.t ?? st.pt ?? null, d: null, pd: st.d ?? st.pd ?? null, done: false, g: null })) }
      : { id: sid(), exId: it.exId, ...(itemTags(it).length ? { tags: itemTags(it).slice() } : {}), sets: it.sets.map(st => { let g = null; if (st.g) { if (!gm.has(st.g)) gm.set(st.g, sid()); g = gm.get(st.g); } return { id: sid(), w: null, r: null, pw: st.w ?? st.pw ?? null, pr: st.r ?? st.pr ?? null, done: false, g }; }) }) });
  toast('Last time’s numbers are filled in as hints');
}
function addExercise(exId) {
  const s = cur(); if (!s) return;
  /* what a saved session keeps; more would be dropped the next time it loads */
  if (s.items.length >= 60) return toast('A session holds up to 60 exercises');
  const ex = exOf(exId);
  if (isCardio(ex)) {
    /* one bout, hinted with last time's time and distance, tracking what was tracked last time */
    const m = lastMetrics(exId, s.id) || defaultMetrics(ex.name), lb = lastBoutFor(exId, s.id);
    const it = { id: sid(), exId, m, sets: [{ id: sid(), w: null, r: null, pw: null, pr: null, t: null, pt: lb ? lb.t : null, d: null, pd: lb && m.includes('d') ? lb.d ?? null : null, done: false, g: null }] };
    return added(s, it);
  }
  const last = lastSetsFor(exId, s.id);
  const sets = last ? last.slice(0, 8).map(st => ({ id: sid(), w: null, r: null, pw: st.w ?? null, pr: st.r ?? null, done: false, g: null })) : [{ id: sid(), w: null, r: null, pw: null, pr: null, done: false, g: null }];
  const tg = lastTags(exId, s.id), it = { id: sid(), exId, ...(tg.length ? { tags: tg } : {}), sets }; added(s, it);
}
/* the new exercise goes to the end. In a live session it opens, unless the one in hand still has sets to do */
function added(s, it) {
  const v = liveOn(s) && lvState(s), f = v && v.set && findSet(s, v.set), busy = f && !lvOn(f.st);
  s.items.push(it); queue('s:' + s.id, 0);
  if (v && !busy) { const x = lvOpen(it); clearTimeout(lvMoveT); Object.assign(v, { item: it.id, set: x ? x.st.id : null, peek: !restingIn(s), after: null, see: true }); }
  render(false); if (v && !busy) return;
  requestAnimationFrame(() => { const el = $(`[data-item="${it.id}"]`), p = v && $('#view > .lv-pan'); if (!el) return;
    if (p && !lvBeside()) { const d = el.getBoundingClientRect().bottom - p.getBoundingClientRect().top + 10; if (d > 0) scrollBy({ top: d, behavior: reduced ? 'auto' : 'smooth' }); }
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); });
}
/* an exercise dragged to a new place: in the session's list, or in a split day's */
function moveIn(list, from, to) {
  if (list === 'items') { const s = cur(); if (!s || locked(s)) return; const [it] = s.items.splice(from, 1); s.items.splice(to, 0, it); queue('s:' + s.id, 300); render(false); return; }
  const m = /^day:(\d+)$/.exec(list), sp = m && curSplit(), d = sp && sp.days[+m[1]]; if (!d) return;
  const [x] = d.exercises.splice(from, 1); d.exercises.splice(to, 0, x); S.spLink = null; touchSplit(sp, 300); render(false);
}
function findSet(s, id) {
  for (const it of s.items) { const i = it.sets.findIndex(x => x.id === id); if (i >= 0) return { it, st: it.sets[i], i };
    /* a warm-up set: found too (for typing and ticking it), marked so nothing else treats it as a working set */
    const k = it.wu ? it.wu.findIndex(x => x.id === id) : -1; if (k >= 0) return { it, st: it.wu[k], i: k, wu: true }; }
  return null;
}
/* warm-ups that build to the first working set: about 40%, 60% and 80% of it for 8, 5 and 3 reps (two steps when
   it's light), rounded to what can be loaded. They're hints; tick each as you go. */
function addWarmups(itemId) {
  const s = cur(), it = s && s.items.find(x => x.id === itemId); if (!it || locked(s)) return;
  const next = it.sets.find(st => !st.done) || it.sets[0], top = next ? +(next.w ?? next.pw) || 0 : 0;
  if (!(top > 0)) return toast('Set a working weight first, then add warm-ups');
  const steps = top < 40 ? [[0.5, 8], [0.75, 4]] : [[0.4, 8], [0.6, 5], [0.8, 3]], seen = new Set();
  it.wu = steps.map(([p, r]) => ({ w: roundStep(top * p), r })).filter(x => x.w < top && !seen.has(x.w) && seen.add(x.w))
    .map(x => ({ id: sid(), w: null, r: null, pw: x.w, pr: x.r, done: false, g: null }));
  if (!it.wu.length) { delete it.wu; return toast('That weight is light enough to start without warm-ups'); }
  queue('s:' + s.id, 300); buzz(10); render(false);
}
function addSet(itemId) {
  const s = cur(), it = s && s.items.find(x => x.id === itemId); if (!it) return; const p = it.sets[it.sets.length - 1];
  if (it.sets.length >= 40) return toast('That’s the maximum number of sets');
  it.sets.push({ id: sid(), w: null, r: null, pw: p ? (p.w ?? p.pw) : null, pr: p ? (p.r ?? p.pr) : null, done: false, g: null });
  /* in a live session it's the set in hand, unless that's one still to do */
  if (liveOn(s)) { const v = lvState(s), f = v.set && findSet(s, v.set); clearTimeout(lvMoveT); if (!f || lvOn(f.st) || f.it !== it) v.set = it.sets.at(-1).id; Object.assign(v, { item: it.id, peek: !restingIn(s), after: null, see: true }); if (S.lastTick && findSet(s, S.lastTick)?.it !== it) S.lastTick = null; }
  queue('s:' + s.id, 300); render(false);
}
function roundStep(kg) { const st = unit() === 'lb' ? 5 : 2.5; const v = Math.max(st, Math.round(toU(kg) / st) * st); return fromU(v); }
function addDrop(setId) {
  const s = cur(), f = s && findSet(s, setId); if (!f) return; const p = f.st, w = p.w ?? p.pw;
  if (!(w > 0)) return toast('Enter a weight first, then add a drop');
  if (!p.g) p.g = sid();
  f.it.sets.splice(f.i + 1, 0, { id: sid(), w: null, r: null, pw: roundStep(w * 0.8), pr: p.r ?? p.pr ?? null, done: false, g: p.g });
  queue('s:' + s.id, 300); render(false); toast('Drop set added at 80%');
}
/* a tick shows the moment the finger lifts: the set's row is marked, its check pops and it's felt in this frame, and
   the page is drawn again (the session's numbers, the reps-in-reserve question, the rest timer) in the next one,
   once the tick is on screen. Drawing a whole session takes most of a frame on a phone, and the tick used to wait. */
function tickNow(setId, on, then) {
  const b = $(`#view .lv-b[data-set="${setId}"]`);
  if (b) { b.classList.toggle('ok', on); const f = b.querySelector('.f'), g = b.querySelector('.g'); if (!on) f.style.transform = b.querySelector('.m').style.transform = lvX(0); else if (f.style.transform === lvX(0)) f.style.transform = b.matches('.wu') ? lvX(100) : g.style.transform; }
  const c = $(`#view .chk[data-set="${setId}"]`), row = c && c.closest('.set');
  if (row) { row.classList.toggle('done', on); c.setAttribute('aria-pressed', String(on)); c.classList.add('now'); if (on && !calm()) { c.classList.add('a-pop'); glint(c); } }
  S.popAt = performance.now();
  requestAnimationFrame(() => setTimeout(() => { render(false); if (then) then(); }, 0));
}
function toggleDone(setId) {
  const s = cur(), f = s && findSet(s, setId); if (!f) return; const st = f.st, live = liveOn(s);
  /* a second tap right after a set is logged is the same tap, not the next set's */
  if (live && !lvOn(st) && performance.now() - lvState(s).at < 380) return;
  const missing = (k, say) => { buzz([12, 40, 12]); if (live) lvPick(s, f, k); else render(false); toast(say); };
  if (live && lvOn(st)) { st.done = false; lvUndone(s, f); if (S.rirAsk === st.id) S.rirAsk = null; S.rirTip = null; queue('s:' + s.id, 300); buzz(8, 'lift'); tickNow(st.id, false); return; }
  if (st.done) { st.done = false; if (S.rirAsk === st.id) S.rirAsk = null; if (S.rirTip === st.id) S.rirTip = null; queue('s:' + s.id, 300); buzz(8, 'lift'); tickNow(st.id, false); return; }
  const ex = exOf(f.it.exId);
  if (f.wu) {
    if (st.w == null && st.pw != null) st.w = st.pw;
    if (st.r == null && st.pr != null) st.r = st.pr;
    if (!(+st.r > 0)) return missing('r', 'Add reps first');
    st.done = true; S.justDone = st.id; if (live) { S.lastTick = st.id; lvLogged(s, f, false); } queue('s:' + s.id, 300); buzz(10, 'done'); tickNow(st.id, true); return;
  }
  if (isCardio(ex)) {
    /* a bout takes the time (and distance) it was hinted with; no rest timer after cardio */
    if (st.t == null && st.pt != null) st.t = st.pt;
    if (st.d == null && st.pd != null && itemMetrics(f.it).includes('d')) st.d = st.pd;
    if (!(+st.t > 0)) return missing('ct', 'Add the time first');
    st.done = true; if (live) { S.lastTick = st.id; lvLogged(s, f, false); } queue('s:' + s.id, 300); buzz(12, 'done');
    tickNow(st.id, true, () => { const evs = S.A.cr.bySet.get(st.id); if (evs && !s.endedAt) toast(`${evs.map(e => CARDIO_LABEL[e.kind]).join(' + ')} ${ex.name.toLowerCase()} yet`); });
    return;
  }
  if (st.w == null && st.pw != null) st.w = st.pw;
  if (st.r == null && st.pr != null) st.r = st.pr;
  if (!(+st.r > 0)) return missing('r', 'Add reps first');
  st.done = true; S.justDone = S.lastTick = st.id; S.rirAsk = st.id; S.rirTip = null; queue('s:' + s.id, 300); buzz(12, 'done');
  if (live) {
    /* more of its group to do: straight to it, and the rest comes when the round is done */
    const round = st.g && groupsOf(s).find(x => x.g === st.g), more = round && round.m.slice(round.m.findIndex(x => x.st === st) + 1).some(x => !lvOn(x.st));
    if (more || !S.profile.restOn) { if (more) S.rirAsk = null; if (S.rest) { S.rest = null; saveRest(); } } else setRest(s);
    lvLogged(s, f, restingIn(s));
  }
  tickNow(st.id, true, () => { if (live && st.done) { tick(); oneRmNote(s, f.it, st); } });
}
/* ---------- the rest timer ----------
   Ticking a working set starts it (Settings: on or off, and how long). It counts down in the live session's
   panel, where −15 and +15 (hold them to keep going) change it, and starting the next set ends it. The last three seconds count down out loud, and the end chimes (Settings › Rest sound).
   It's kept on this device while it runs, so reopening the app mid-rest carries on where it was. */
const REST_KEY = 'sg-rest';
function saveRest() { try { if (S.rest) localStorage.setItem(REST_KEY, JSON.stringify({ sid: S.rest.sid, end: S.rest.end, len: S.rest.len })); else localStorage.removeItem(REST_KEY); } catch { /* private mode */ } }
function restOff() { S.rest = null; saveRest(); }
function loadRest() {
  try {
    const r = JSON.parse(localStorage.getItem(REST_KEY) || 'null'), s = r && S.sessions.get(r.sid);
    if (s && !s.endedAt && r.end > Date.now() && r.len > 0) S.rest = { sid: r.sid, end: r.end, len: r.len, beeped: false };
    else localStorage.removeItem(REST_KEY);
  } catch { /* private mode, or something else kept there */ }
}
function setRest(s, sec = S.profile.rest) { S.rest = { sid: s ? s.id : cur()?.id, end: Date.now() + sec * 1000, len: sec * 1000, beeped: false }; saveRest(); }
function startRest(s, sec) { setRest(s, sec); tick(); }
/* change the rest that's running: what's left (seconds), from −15 / +15 */
function restLeft(sec) {
  const r = S.rest; if (!r) return;
  const left = Math.max(0, sec) * 1000; r.end = Date.now() + left; r.len = Math.max(r.len || 0, left);
  if (left > 0) { r.beeped = false; r.cd = null; }
  saveRest(); tick();
}
/* the end of a rest, and the three seconds before it: heard, if Rest sound is on (not felt: no phone can be sure to
   play one from a timer, so none does) */
function restCue(kind, n) {
  if (S.profile.sound) sound(kind, { force: true, n });
}
/* a set counts once it has reps; a ticked set takes the numbers it was hinted with */
const logged = s => s.items.some(it => it.sets.some(st => setLogged(st) || (st.done && (+st.pr > 0 || +st.pt > 0))));
function tidySets(s) {
  for (const it of s.items) { for (const st of it.sets) { if (st.done && st.r == null && st.pr != null) st.r = st.pr; if (st.done && st.w == null && st.pw != null) st.w = st.pw;
    if (st.done && st.t == null && st.pt != null) st.t = st.pt; if (st.done && st.d == null && st.pd != null) st.d = st.pd; } it.sets = it.sets.filter(setLogged);
    /* warm-ups ticked off stay with the session, with their numbers; the rest go */
    if (it.wu) { for (const st of it.wu) { if (st.done && st.r == null && st.pr != null) st.r = st.pr; if (st.done && st.w == null && st.pw != null) st.w = st.pw; }
      it.wu = it.wu.filter(st => st.done && +st.r > 0); if (!it.wu.length) delete it.wu; } }
  s.items = s.items.filter(it => it.sets.length); cleanGroups(s);
}
function finish() {
  const s = cur(); if (!s) return;
  /* numbers changed for a set that was never logged: it asks, so nothing done is lost */
  const left = liveOn(s) && S.lv?.sid === s.id ? [...S.lv.touch].map(id => findSet(s, id)).filter(x => x && !x.wu && !lvOn(x.st) && +(isCardio(exOf(x.it.exId)) ? lvT(x.st) : lvR(x.st)) > 0) : [];
  if (left.length) { const one = left.length === 1, x = left[0], nm = exOf(x.it.exId)?.name || 'Exercise';
    return menuSheet(one ? `Log ${isCardio(exOf(x.it.exId)) ? nm : lvName(x, true)} too?` : `Log ${left.length} more sets?`, [
      { label: one ? 'Log it and finish' : 'Log them and finish', hint: one ? lvWords(exOf(x.it.exId), x.st) : '', fn: () => { for (const y of left) for (const [a, b] of [['w', 'pw'], ['r', 'pr'], ['t', 'pt'], ['d', 'pd']]) if (y.st[a] == null && y.st[b] != null) y.st[a] = y.st[b]; for (const y of left) y.st.done = true; S.lv.touch.clear(); finish(); } },
      { label: 'Finish without it', hint: one ? '' : 'they weren’t done', fn: () => { S.lv.touch.clear(); finish(); } }], `You changed ${one ? `${nm}, ${isCardio(exOf(x.it.exId)) ? 'its time' : lvName(x, true)},` : 'their numbers'} but didn’t log ${one ? 'it' : 'them'}.`); }
  const any = logged(s);
  if (!any) return confirmSheet('Nothing logged', 'This session has no sets with reps and no cardio with a time. Delete it instead?', 'Delete session', () => delSession(s.id), 'Keep logging');
  /* as it was, for Undo finish: unticked hints and empty sets come back too */
  const was = clone(s.items), rest = isRestToday();
  tidySets(s); s.endedAt = Date.now(); restOff(); S.link = null; cue('finish');
  if (rest) { S.profile.restDays = (S.profile.restDays || []).filter(k => k !== dayKey(Date.now())); queue('p', 300); }
  queue('s:' + s.id, 0); compute();
  /* the page under the summary keeps its logging look until Done, then settles (finSettle) */
  S.fin = s.id;
  render(true); finishSheet(s, () => {
    if (activeSession()) { toast('Another session is live'); return false; }
    S.fin = null; s.items = was; s.endedAt = null;
    if (rest) { S.profile.restDays = [...(S.profile.restDays || []), dayKey(Date.now())]; queue('p', 300); }
    queue('s:' + s.id, 0); compute(); render(false); toast('Back to logging');
    return true;
  });
}
/* ---------- a finished session against last time ----------
   Lift by lift: today's top set (the heaviest weight, with its most reps) against the top set of the last session
   before this one that had the lift. Last time for the session as a whole is the last one of the same split day, or
   else of the same name. */
const prevOf = s => sorted().find(x => x.id !== s.id && x.endedAt && x.startedAt < s.startedAt && (s.splitId != null ? x.splitId === s.splitId && x.splitDay === s.splitDay : sessName(x) === sessName(s)));
function liftBefore(exId, s) {
  for (const x of sorted()) { if (x.id === s.id || !x.endedAt || x.startedAt >= s.startedAt) continue;
    const it = x.items.find(i => i.exId === exId && i.sets.some(counted)); if (it) return { s: x, sets: it.sets.filter(counted) }; }
  return null;
}
function finRows(s) {
  const prs = new Map(bestPerSession(S.A.rec.events.filter(e => e.sid === s.id)).map(e => [e.exId, e])), out = [];
  for (const it of s.items) { const ex = exOf(it.exId); if (!ex || isCardio(ex)) continue;
    const lb = liftBefore(it.exId, s), c = liftChange(it.sets.filter(counted), lb && lb.sets); if (!c) continue;
    out.push({ ...c, it, ex, from: lb && lb.s, pr: prs.get(it.exId) }); }
  return out;
}
const topTxt = (t, ex) => ex.kind === 'bw' && !t.w ? `${t.r} reps` : `${ex.kind === 'bw' ? '+' : ''}${fmtW(t.w)} × ${t.r}`;
function chgChip(c) {
  if (c.kind === 'new') return '<span class="fin-ch">First time</span>';
  if (c.kind === 'same') return '<span class="fin-ch">Same</span>';
  const v = c.dw != null ? `${fmtW(Math.abs(c.dw))} ${unit()}` : plural(Math.abs(c.dr), 'rep');
  return `<span class="fin-ch ${c.kind}">${c.kind === 'up' ? '↑' : '↓'} ${v}</span>`;
}
/* what's next, shown for the newest finished session: the split day after it */
function upNext(s) {
  if (sorted().find(x => x.endedAt)?.id !== s.id) return null;
  const nx = nextSplitDay(); if (!nx) return null;
  const day = dayLabel(nx.sp.days, nx.i);
  return { type: nx.sp.days[nx.i].type || day, day, split: nx.sp.name };
}
/* the targets for the next time of this session's lifts (the coach's, or the next-set suggestion with it off) */
function nextTargets(s) {
  const out = [];
  for (const it of s.items) { const ex = exOf(it.exId); if (!ex || isCardio(ex) || out.length >= 6) continue;
    const x = dayPlan(s, it.exId), p = planFor(it.exId, { reps: x ? x.reps : null, sets: x ? x.sets : it.sets.length || 3 });
    if (p && p.next && p.next.r > 0) out.push({ ex, n: p.next, why: p.why }); }
  return out;
}
/* what the targets are: lighter ones say why (a deload, due or on, or an easy day), so 80×4 after 90×5 isn't a puzzle */
function tgLabel(tg) {
  if (!coachOn()) return 'aim for';
  const easy = tg.some(x => x.why === 'deload' || x.why === 'easy');
  return !easy ? 'the coach’s targets' : tg.some(x => x.why === 'deload') || coach().deload.due ? 'deload targets' : 'lighter targets';
}
/* After Finish: a small check pops in by the title, the session's intensity counts up as its gauge fills, then lift by lift
   today's top set against last time's with its records, and what's next with the targets for next time. Done
   glides the sheet away and the page under it settles into the finished session. */
function finishSheet(s, undo) {
  const a = S.A.sess.get(s.id); if (!a) return;
  const min = Math.max(1, Math.round((s.endedAt - s.startedAt) / 6e4)), name = esc(sessName(s)), prev = prevOf(s);
  const rows = finRows(s), nx = upNext(s), tg = nextTargets(s), D = x => `--d:${Math.min(x, 1.25).toFixed(2)}s`;
  const tiles = a.sets ? [[fmtVol(a.vol), 'volume'], [a.sets, a.sets === 1 ? 'set' : 'sets'], [min, min === 1 ? 'minute' : 'minutes'], [a.prs.length, a.prs.length === 1 ? 'record' : 'records']]
    : [[fmtMin(a.ct), 'cardio'], [a.ex, a.ex === 1 ? 'exercise' : 'exercises'], [min, min === 1 ? 'minute' : 'minutes']];
  const cmp = prev ? `Against last ${esc(sessName(prev))} · ${fmtDate(prev.startedAt)}` : rows.some(r => r.kind !== 'new') ? 'Against last time' : 'Top sets';
  let t = .82 + rows.length * .08;
  const html = `<div class="fin${calm() ? '' : ' fin-anim'}">
    <div class="fin-h"><div class="fin-in" style="${D(.15)}"><span class="lbl">${DAYS[new Date(s.startedAt).getDay()].slice(0, 3)} · ${fmtDate(s.startedAt)} · ${!a.int && a.ct ? 'Cardio' : tier(a.int)}</span>
      <h3 class="fin-t"><svg class="fin-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M7.2 12.4l3.2 3.2 6.4-6.6"/></svg>${name}, <span>done.</span></h3></div>${xBtn('fin-done', 'Done')}</div>
    ${a.sets ? `<div class="fin-int fin-in" style="${D(.3)}"><span class="n count" data-to="${Math.round(a.int)}" data-dec="0">${Math.round(a.int)}</span>${meterHTML(a.int).replace(' id="smeter"', '')}</div>` : ''}
    <div class="ts-kv fin-kv${tiles.length === 3 ? ' three' : ''}">${tiles.map(([v, l], i) => `<div class="fin-in" style="${D(.5 + i * .07)}"><b>${v}</b><span class="lbl">${l}</span></div>`).join('')}</div>
    ${rows.length ? `<span class="lbl fin-sub fin-in" style="${D(.75)}">${cmp}</span><div class="fin-rows">${rows.map((r, i) => `<div class="fin-row fin-in" style="${D(.82 + i * .08)}">
      <span class="nm"><b><span class="tx">${esc(r.ex.name)}</span>${r.pr ? `<span class="fin-pr" title="${PR_LABEL[r.pr.kind]}">PR</span>` : ''}</b>${r.was ? `<small>was ${topTxt(r.was, r.ex)}${!prev || r.from.id !== prev.id ? ` · ${fmtDate(r.from.startedAt)}` : ''}</small>` : ''}</span>
      <span class="set">${topTxt(r.top, r.ex)}</span>${chgChip(r)}</div>`).join('')}</div>` : ''}
    ${nx || tg.length ? `<div class="fin-next fin-in" style="${D(t += .1)}">
      ${nx ? `<div class="up"><b>${esc(nx.type)}</b><span>Up next · ${esc(nx.day)} · ${esc(nx.split)}</span></div>` : ''}
      ${tg.length ? `<div><span class="lbl">${name} next time · ${tgLabel(tg)}</span><div class="fin-tg">${tg.map(x => `<span>${esc(x.ex.name)} <b>${topTxt(x.n, x.ex)}</b></span>`).join('')}</div></div>` : ''}</div>` : ''}
    <div class="btns sheet-foot" style="${D(t + .1)}"><button class="btn line" id="fs-undo">${roll('Undo finish')}</button><button class="btn" data-act="fin-done">${roll('Done')}</button></div></div>`;
  openSheet(html, r => {
    sheetAfter = finSettle;
    if (S.fin === s.id && S.view === 'session' && S.arg === s.id) $('#view').classList.add('fin-pre');
    r.querySelector('#fs-undo').onclick = () => { sheetAfter = null; closeSheet(); if (undo() === false) finSettle(); };
    if (!calm()) setTimeout(() => { const n = r.querySelector('.fin-int'); if (n && n.isConnected) countUp(n); }, 320);
  });
}
/* Done: the sheet glides down as the page scrolls to the top, and the session settles into its finished look */
function finDone() {
  const g = sheetGen, sp = $('#sheet .sp'), sc = $('#sheet .scrim');
  if (calm() || $('#sheet').hidden) return closeSheet();
  sp.style.animation = 'none'; sp.style.transition = 'transform .44s cubic-bezier(.4,0,.6,1)'; sp.style.transform = 'translateY(110%)';
  sc.style.transition = 'opacity .44s'; sc.style.opacity = '0';
  if (scrollY > 0) scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(finSettle, 160);
  setTimeout(() => { if (g === sheetGen) closeSheet(); }, 450);
}
/* the page under the summary had kept its logging look (#view.fin-pre); now its ticks shrink, the footers fold
   away, the summary card opens and each lift shows its top set */
let finT = 0;
function finSettle() {
  if (!S.fin) return; S.fin = null;
  const v = $('#view'); if (!v.classList.contains('fin-pre')) return;
  if (calm()) return v.classList.remove('fin-pre');
  v.classList.add('fin-go'); void v.offsetWidth; v.classList.remove('fin-pre');
  clearTimeout(finT); finT = setTimeout(() => v.classList.remove('fin-go'), 1500);
}
/* a finished session's card over its lifts: how it went on last time, and what's next */
function finCard(s) {
  const rows = finRows(s), ln = upLine(rows, !!s.deload), nx = upNext(s); if (!ln && !nx) return '';
  const prev = prevOf(s), a = S.A.sess.get(s.id), n = a ? a.prs.length : 0, min = Math.max(1, Math.round((s.endedAt - s.startedAt) / 6e4));
  return `<section class="fin-sum rv"><div><div class="fin-card">
    ${ln ? `<span class="lbl">${prev ? `Against last ${esc(sessName(prev))} · ${fmtDate(prev.startedAt)}` : 'Against last time'}</span>
    <div class="fin-line"><span class="fin-ch${ln.up ? ' up' : ''}">${ln.text}</span>${n ? `<span><b>${n}</b> ${n === 1 ? 'record' : 'records'}</span>` : ''}<span><b>${min}</b> min</span></div>` : ''}
    ${nx ? `<div class="fin-line fin-nx"><span class="lbl">Up next</span><b>${esc(nx.type)}</b><span class="muted">${esc(nx.day)}</span></div>` : ''}</div></div></section>`;
}
/* under a finished lift's name: its top set, and how it went on last time */
function finTop(it, s) {
  const ex = exOf(it.exId); if (!ex || isCardio(ex)) return '';
  const lb = liftBefore(it.exId, s), c = liftChange(it.sets.filter(counted), lb && lb.sets); if (!c) return '';
  return `<span class="fin-top" style="--i:${s.items.indexOf(it)}"><span class="lbl">Top</span><b>${topTxt(c.top, ex)}</b>${chgChip(c)}</span>`;
}
/* Deleting a session: from its ⋯ menu, the Discard button of a live one, or a row in History or the Logbook
   (swipe it left on a phone, the bin beside it on a computer). It always asks first. */
/* Edit on a History or Logbook row: the session opens already being edited, as Edit does in the Logbook, with the
   same Save choices (as today's session, or update this one). A live session just opens. */
function editFromRow(id) {
  const s = S.sessions.get(id); if (!s) return;
  if (!s.endedAt) return go('session', id);
  if (S.edit && S.edit.id !== id) endEdit();
  S.lbCtx = id;
  if (!S.edit) S.edit = { id, orig: clone(s), dirty: false };
  buzz(); go('session', id);
}
function askDelete(id) {
  const s = S.sessions.get(id); if (!s) return;
  if (!s.endedAt) return confirmSheet('Discard this session?', `Everything logged in it is deleted. It can’t be undone.`, 'Discard', () => delSession(id), 'Keep logging');
  const saved = S.edit && S.edit.id === id && S.edit.orig ? S.edit.orig : s;
  confirmSheet('Delete session?', `${sessName(saved)} on ${fmtDate(saved.startedAt)} and everything logged in it are deleted. Records and estimates are worked out again. It can’t be undone.`, 'Delete', () => delSession(id));
}
function delSession(id) {
  const s = S.sessions.get(id); if (!s) return;
  /* while it's being edited, what was saved is what goes */
  const saved = S.edit && S.edit.id === id ? S.edit.orig : s, here = S.view === 'session' && S.arg === id;
  cue('discard');
  if (S.edit && S.edit.id === id) S.edit = null;
  if (S.lbCtx === id) S.lbCtx = null;
  S.sessions.delete(id); queue('s:' + id, 0); if (!s.endedAt) { restOff(); S.link = null; }
  /* from the session itself, back to where it was opened from; from a list, the list without it, after its row
     has folded away */
  const redraw = () => { if (S.view === 'logbook') lbRefresh(); else render(false); };
  const row = !here && $(`.rsw[data-sw="${id}"]`);
  if (here) back();
  else if (row && !reduced) { row.style.height = row.offsetHeight + 'px'; void row.offsetHeight; row.classList.add('gone'); row.style.height = '0px'; setTimeout(redraw, 420); }
  else redraw();
  /* a 1RM set by hand that came from it goes back to the best estimate (Undo takes that back) */
  const orm = applyOneRm(saved && saved.endedAt ? ormChanges(saved, { items: [] }) : []);
  toast((s.endedAt ? 'Session deleted' : 'Session discarded') + orm.note, orm.undone ? undefined : { label: 'Keep 1RM', fn: () => { orm.undo(); render(false); } });
}

/* ---------- editing a finished session ----------
   A finished session reads as it was logged. Edit unlocks it as a draft: nothing is saved while it changes (see
   queue), and records light up as you type. Save keeps it as today's session (a copy dated now; the original stays
   as it was) or updates the original. Discard, or leaving the page, puts it back as it was, with an Undo.
   A day you didn't log starts the same way, as a new draft (orig null) that Save simply keeps. */
const editing = s => !!(s && S.edit && S.edit.id === s.id);
const locked = s => !!(s && s.endedAt && !editing(s));
function startEdit() {
  const s = cur(); if (!s || !s.endedAt || S.edit) return;
  S.edit = { id: s.id, orig: clone(s), dirty: false }; buzz(); render(false);
}
/* puts the session back as it was (a new one goes away); a draft with changes can be brought back from the toast */
function endEdit() {
  const e = S.edit; S.edit = null; if (!e) return;
  const draft = S.sessions.get(e.id); if (!draft) return;
  const ctx = S.lbCtx === e.id;
  if (e.orig) S.sessions.set(e.id, e.orig); else S.sessions.delete(e.id);
  EDITS++; DATA_REV++;
  if (e.dirty) toast(e.orig ? 'Changes discarded' : 'Draft discarded', { label: 'Undo', fn: () => {
    if (S.edit || (e.orig ? S.sessions.get(e.id) !== e.orig : S.sessions.has(e.id))) return;
    S.sessions.set(e.id, draft); S.edit = e; EDITS++; DATA_REV++; if (ctx) S.lbCtx = e.id;
    if (S.view === 'session' && S.arg === e.id) render(false); else go('session', e.id);
  } });
}
/* Discard: a new draft has nothing to go back to, so the page goes back too */
function discardEdit() { const fresh = S.edit && !S.edit.orig; cue('discard'); endEdit(); if (fresh) back(); else render(false); }
/* a tap on something a finished session keeps locked points at Edit, or, opened outside the Logbook, at ⋯ › Change */
function nudgeEdit() {
  const b = $('#view .s-edit'); if (!b) return lbHint();
  b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
  buzz(6); toast('Tap Edit to change this session');
}
function lbHint() {
  const m = $('#view [data-act="sess-menu"]'); if (m) { m.classList.remove('nudge'); void m.offsetWidth; m.classList.add('nudge'); }
  buzz(6); toast('Tap Edit to change this session');
}
const recNote = a => a && a.prs.length ? ` · ${a.prs.length} record${a.prs.length > 1 ? 's' : ''}` : '';
function saveEditSheet() {
  const e = S.edit, s = e && S.sessions.get(e.id); if (!s) return;
  if (!logged(s)) return toast('Log at least one set with reps first');
  if (!e.orig) return saveEdit('day');
  /* nothing changed, or the session is today's anyway: no question, it just saves */
  if (!e.dirty || dayKey(e.orig.startedAt) === dayKey(Date.now())) return saveEdit('update');
  /* an older one: save the changes to it (the usual), or log them as a new session today */
  const w = sessWhen(e.orig.startedAt), d = fmtDate(e.orig.startedAt);
  openSheet(`<div class="sh-h"><h3>Save changes</h3>${xBtn()}</div>
  <div class="save-opts">
    <button class="opt on" data-act="edit-save-update"><b>Update ${w}</b><span class="muted">Saves your changes to ${w} (${d}), the one you opened.</span></button>
    <button class="opt" data-act="edit-save-new"><b>Log it as a new session today</b><span class="muted">Today gets a new session with these sets. ${w[0].toUpperCase() + w.slice(1)} stays as it was.</span></button>
  </div>`);
}
/* a past session as people say it: yesterday’s session, Tuesday’s session, the 25 Nov session */
function sessWhen(t) {
  const dt = new Date(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), wd = DAYS[dt.getDay()];
  return n === 1 ? 'yesterday’s session' : n > 1 && n < 7 ? `${wd[0]}${wd.slice(1).toLowerCase()}’s session` : `the ${dt.getDate()} ${MONTHS[dt.getMonth()].slice(0, 3)} session`;
}
/* how: 'update' the original, save as a 'new' session today, or keep a missed 'day' as it is */
function saveEdit(how) {
  const e = S.edit, s = e && S.sessions.get(e.id); if (!s) return;
  if (how === 'new' && (restBlock(() => saveEdit('new')) || dayFull())) return;
  tidySets(s); S.edit = null;
  if (how === 'update' || how === 'day') {
    if (how === 'update' && !e.dirty) { render(false); return toast('No changes to save'); }
    /* a day logged again: the session it replaces goes now, and Undo brings it back */
    const old = how === 'day' && e.swap ? S.sessions.get(e.swap) : null;
    if (old) { S.sessions.delete(old.id); queue('s:' + old.id, 0); }
    queue('s:' + s.id, 0); compute(); render(false); buzz(12);
    const orm = applyOneRm(ormChanges(old || e.orig, s));
    return toast(`${how === 'day' ? `${old ? 'Relogged' : 'Logged'} for ${fmtDate(s.startedAt)}` : 'Updated'}${recNote(S.A.sess.get(s.id))}${orm.note}`, { label: 'Undo', fn: () => {
      if (S.edit && S.edit.id === e.id) S.edit = null;
      orm.undo(); if (old) { S.sessions.set(old.id, old); queue('s:' + old.id, 0); }
      if (e.orig) { S.sessions.set(e.id, clone(e.orig)); queue('s:' + e.id, 0); render(false); }
      else { S.sessions.delete(e.id); queue('s:' + e.id, 0); if (S.view === 'session' && S.arg === e.id) back(); else render(false); }
    } });
  }
  /* the copy ends now and lasts as long as the original did (from midnight at the earliest); fresh ids throughout,
     linked sets keep their groups */
  const now = Date.now(), len = Math.max(60000, (s.endedAt || now) - s.startedAt), gm = new Map();
  const gid = g => g ? gm.get(g) || gm.set(g, sid()).get(g) : null;
  const copy = { ...s, id: uuid(), startedAt: Math.max(new Date(now).setHours(0, 0, 0, 0), now - len), endedAt: now,
    items: s.items.map(it => ({ ...it, id: sid(), sets: it.sets.map(st => ({ ...st, id: sid(), g: gid(st.g) })) })) };
  S.sessions.set(e.id, e.orig); S.sessions.set(copy.id, copy);
  queue('s:' + copy.id, 0); compute(); buzz(12);
  if (S.lbCtx === e.id) S.lbCtx = copy.id;
  go('session', copy.id, { replace: true });
  const orm = applyOneRm(ormChanges(null, copy));
  toast(`Saved as today’s session${recNote(S.A.sess.get(copy.id))}${orm.note}`, { label: 'Undo', fn: () => {
    if (S.edit && S.edit.id === copy.id) S.edit = null;
    orm.undo();
    S.sessions.delete(copy.id); queue('s:' + copy.id, 0);
    if (S.view === 'session' && S.arg === copy.id) { if (S.lbCtx === copy.id) S.lbCtx = e.id; go('session', e.id, { replace: true }); } else render(false);
  } });
}

/* ---------- a 1RM set by hand, after an edit or a delete ----------
   Your 1RM follows your sets by itself (the higher of the one you set and your best estimate). One set by hand only
   changes when it came from the session that changed: then it goes back to your best estimate, and the session's
   Undo takes that back too. A corrected set that beats it shows as a new 1RM. */
function ormChanges(before, after) {
  const top = (s, k) => { let b = 0; if (s) { const ex = exOf(k); for (const it of s.items) if (it.exId === k) for (const st of it.sets) if (+st.r > 0 && !(st.id && suspects().has(st.id))) b = Math.max(b, e1rm(loadOf(st, ex), +st.r)); } return roundW(b); };
  const out = [];
  for (const k of new Set([...(before ? before.items : []), ...after.items].map(it => it.exId))) {
    const sv = savedOrm(k), now = top(after, k), was = top(before, k);
    if (sv && was > 0 && Math.abs(was - sv.kg) < 0.01 && now < was) out.push({ k, up: false, to: roundW(prevBestE1rm(k)), prev: sv });
    else if (now > Math.max(sv?.kg || 0, roundW(prevBestE1rm(k, after.id))) + 1e-6 && now > was + 1e-6) out.push({ k, up: true, to: now });
  }
  return out;
}
/* applies them; returns { undo, note } where note goes on the end of the message that follows the save */
function applyOneRm(changes) {
  const downs = changes.filter(c => !c.up), u = unit();
  for (const c of downs) setSavedOrm(c.k, 0);
  const one = changes.length === 1 && changes[0];
  const note = !changes.length ? '' : one ? (one.up ? ` · new 1RM ${fmtW(one.to)} ${u} on ${exName(one.k)}` : ` · ${exName(one.k)} 1RM back to ${one.to > 0 ? `${fmtW(one.to)} ${u}` : 'its estimate'}`) : ' · 1RMs updated';
  return { note, undone: !downs.length, undo() { for (const c of downs) setSavedOrm(c.k, c.prev.kg, c.prev.at); } };
}

/* ---------- the Logbook ----------
   The Logbook tab (History's old place) is the one place to log or change a past day. Its Calendar is a month,
   filled in like the Consistency heat map; tap a day to see its sessions (they open ready to Edit), log a session
   for it from your split or empty, or mark it a rest day. Its List (vHistory) is every session; those open ready
   to Edit too, as do sessions opened anywhere else (Home, an exercise's page): every finished session has Edit. */
const dayStart = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const sessOn = k => [...S.sessions.values()].filter(s => s.endedAt && dayKey(s.startedAt) === k).sort((a, b) => a.startedAt - b.startedAt);
const monthOf = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
function setRestDay(k, on) {
  const cur_ = (S.profile.restDays || []).filter(d => d !== k);
  S.profile.restDays = on ? [...cur_, k].slice(-400) : cur_; queue('p', 200); buzz();
}
const dayName = t => { const n = DAYS[new Date(t).getDay()]; return n[0] + n.slice(1).toLowerCase(); };
const lbState = () => S.lb || (S.lb = { m: monthOf(Date.now()), k: dayKey(Date.now()) });
/* ---------- Go to month: one sheet for the Logbook's Calendar and List and the Consistency map ----------
   A year of months, with a dot on each you trained in; the arrows change the year. A tap on a month picks it and
   closes the sheet; the button below goes back to now (or, for a filter, any time). Months after this one, and
   years before your first session, can't be picked. */
const MON3 = m => MONTHS[m].slice(0, 3);
const monYear = t => { const d = new Date(t); return `${MON3(d.getMonth())} ${d.getFullYear()}`; };
function monthSheet({ title = 'Go to month', cur = null, reset = 'Today', onPick }) {
  const now = monthOf(Date.now()), list = sorted(), first = list.length ? monthOf(list[list.length - 1].startedAt) : now;
  const trained = new Set(list.filter(s => s.items.length).map(s => monthOf(s.startedAt)));
  const y0 = new Date(first).getFullYear(), y1 = new Date(now).getFullYear();
  let y = new Date(cur ?? now).getFullYear();
  const grid = () => Array.from({ length: 12 }, (_, m) => { const t = new Date(y, m, 1).getTime(), off = t > now || t < first;
    return `<button class="mp-m${t === cur ? ' on' : ''}${trained.has(t) ? ' has' : ''}" data-mp="${t}"${off ? ' disabled' : ''} aria-label="${MONTHS[m]} ${y}${trained.has(t) ? ', trained' : ''}"${t === cur ? ' aria-pressed="true"' : ''}><span>${MON3(m)}</span><i aria-hidden="true"></i></button>`; }).join('');
  const head = () => `<button class="iconbtn mp-prev" data-mpy="-1" aria-label="Previous year"${y > y0 ? '' : ' disabled'}>${ICON.down}</button><b aria-live="polite">${y}</b><button class="iconbtn mp-next" data-mpy="1" aria-label="Next year"${y < y1 ? '' : ' disabled'}>${ICON.down}</button>`;
  openSheet(`<div class="sh-h"><h3>${title}</h3>${xBtn()}</div><div class="mp-y">${head()}</div><div class="mp-g">${grid()}</div>
    <div class="btns mp-btns"><button class="btn line" data-mp="">${reset}</button></div>`, r => {
    r.addEventListener('click', e => {
      const yb = e.target.closest('[data-mpy]');
      if (yb && !yb.disabled) { y += +yb.dataset.mpy; r.querySelector('.mp-y').innerHTML = head(); r.querySelector('.mp-g').innerHTML = grid(); buzz(6); return; }
      const b = e.target.closest('[data-mp]'); if (!b || b.disabled) return;
      buzz(); closeSheet(); onPick(b.dataset.mp ? +b.dataset.mp : null);
    });
  });
}
/* today, over the calendar; and how a day gets logged, until you've done it once on this device */
const HELD = 'sg-held', held = () => { try { return !!localStorage.getItem(HELD); } catch { return false; } };
const lbToday = () => { const d = new Date(); return `<div class="lb-now"><div><span class="lbl">${dayName(d)}</span><b>${d.getDate()} ${MONTHS[d.getMonth()]}</b></div>${held() ? '' : `<span class="lbl lb-tip">${coarse.matches ? 'Hold' : 'Right-click'} a day to log it</span>`}</div>`; };
function vLogbook() {
  const L = lbState();
  return pageTop('Logbook', `<span class="lbl">${plural(S.sessions.size, 'session')}</span>`) + `<div class="wfull lb">
    ${lbHead('logbook')}${lbToday()}
    <div class="lb-wrap"><section class="card lb-cal" id="lb-cal">${lbMonth(L)}</section>
      <div class="lb-side"><section class="lb-day" id="lb-day" aria-live="polite">${lbDay(L.k)}</section><section class="lb-sum" id="lb-sum">${lbSum(L)}</section></div></div></div>`;
}
/* on a computer each day of the calendar shows what was trained, as a calendar app's month does: the session and
   its volume (or its cardio time), two at most; a phone shows only the shade (style.css hides these there) */
function lbChips(k) {
  const list = sessOn(k), out = list.slice(0, 2).map(s => { const a = S.A?.sess.get(s.id), sub = a ? (a.sets ? fmtVol(a.vol) : a.ct ? fmtMin(a.ct) : '') : '';
    return `<span class="lb-ev${s.deload ? ' dl' : ''}" aria-hidden="true">${esc(sessName(s))}${sub || s.deload ? `<small>${[s.deload ? 'Deload' : '', sub].filter(Boolean).join(' · ')}</small>` : ''}</span>`; });
  if (list.length > 2) out.push(`<span class="lb-ev more" aria-hidden="true">+${list.length - 2} more</span>`);
  return out.join('');
}
/* beside the calendar on a computer: the month in numbers. A phone goes without */
function lbSum(L) {
  const m0 = new Date(L.m), end = nextMonth(L.m), list = sorted().filter(s => s.endedAt && s.startedAt >= L.m && s.startedAt < end), vol = list.reduce((n, s) => n + volOf(s), 0), ct = list.reduce((n, s) => n + (S.A.sess.get(s.id)?.ct || 0), 0), n = list.reduce((k, s) => k + bestsOf(s.id).length, 0);
  const st = (v, l) => `<div><b>${String(v).replace(/ (.*)$/, '<small> $1</small>')}</b><span>${l}</span></div>`;
  return `<h2>${MONTHS[m0.getMonth()]}</h2>${list.length ? `<div class="lb-st">${st(list.length, list.length === 1 ? 'session' : 'sessions')}${vol || !ct ? st(fmtVol(vol), 'lifted') : st(fmtMin(ct), 'cardio')}${st(n, n === 1 ? 'new best' : 'new bests')}</div>` : '<p class="muted">Nothing logged.</p>'}`;
}
function lbMonth(L) {
  const m0 = new Date(L.m), y = m0.getFullYear(), mo = m0.getMonth(), days = new Date(y, mo + 1, 0).getDate(), now = Date.now(), tk = dayKey(now);
  const di = dayIntensity(), rd = new Set(S.profile.restDays || []), w0 = weekStartDay(), lead = (m0.getDay() - w0 + 7) % 7;
  let n = 0, rest = 0, cells = '';
  for (let i = 0; i < lead; i++) cells += '<i class="lb-pad"></i>';
  for (let d = 1; d <= days; d++) {
    const dt = new Date(y, mo, d), k = dayKey(dt), fut = dt.getTime() > now, v = di.get(k), on = sessOn(k), cnt = on.length, dl = on.some(s => s.deload);
    n += cnt; if (rd.has(k)) rest++;
    const c = fut ? 'fut' : v != null ? (v >= 85 ? 'l4' : v >= 72 ? 'l3' : v >= 55 ? 'l2' : 'l1') : cnt ? 'l1' : rd.has(k) ? 'rd' : '';
    cells += `<button class="lb-d ${c}${dl ? ' dl' : ''}${k === tk ? ' today' : ''}${k === L.k ? ' sel' : ''}" data-act="lb-pick" data-long data-k="${k}"${fut ? ' disabled' : ''}${cnt ? '' : ' aria-haspopup="dialog"'} aria-label="${dayName(dt)} ${d} ${MONTHS[mo]}${cnt ? ', ' + plural(cnt, 'session') + (dl ? ', deload' : '') : rd.has(k) ? ', rest day' : ''}"${k === L.k ? ' aria-pressed="true"' : ''}><span>${d}</span>${cnt > 1 ? '<i class="lb-two"></i>' : ''}${cnt ? lbChips(k) : ''}</button>`;
  }
  const head = Array.from({ length: 7 }, (_, i) => DAYS[(w0 + i) % 7].slice(0, 1)).map(x => `<span class="lbl">${x}</span>`).join('');
  const first = sorted().length ? monthOf(sorted()[sorted().length - 1].startedAt) : L.m, canBack = L.m > Math.min(first, monthOf(now) - 1), canFwd = L.m < monthOf(now);
  return `<div class="lb-mh"><button class="iconbtn lb-prev" data-act="lb-m" data-d="-1" aria-label="Previous month"${canBack ? '' : ' disabled'}>${ICON.down}</button>
    <div class="lb-mt"><button class="lb-jump" data-act="lb-jump" aria-haspopup="dialog" aria-label="${MONTHS[mo]} ${y}. Go to another month">${MONTHS[mo]} ${y}${ICON.down}</button><span class="lbl">${plural(n, 'session')}${rest ? ` · ${plural(rest, 'rest day')}` : ''}</span></div>
    <button class="iconbtn lb-next" data-act="lb-m" data-d="1" aria-label="Next month"${canFwd ? '' : ' disabled'}>${ICON.down}</button></div>
  <div class="lb-wk">${head}</div><div class="lb-grid">${cells}</div>${LB_KEY}`;
}
/* what the calendar's marks mean, in the heat map's words: shade is effort, stripes are rest, the ring is today */
const LB_KEY = `<div class="lb-key" aria-hidden="true"><span class="lb-scale"><span class="lbl">Less</span>${[1, 2, 3, 4].map(i => `<i class="lb-sw l${i}"></i>`).join('')}<span class="lbl">More intense</span></span><span class="lbl"><i class="rd-key"></i>Rest</span><span class="lbl"><i class="dl-key"></i>Deload</span><span class="lbl"><i class="td-key"></i>Today</span></div>`;
/* the day you tapped: its sessions, under the calendar. A day without one has nothing to show */
function lbDay(k) {
  const list = [...S.sessions.values()].filter(s => dayKey(s.startedAt) === k).sort((a, b) => a.startedAt - b.startedAt);
  return list.length ? `<div class="lw-b">${list.map(s => rowDel(s, 'lb-open')).join('')}</div>` : '';
}
/* a day held (or right-clicked; a day with nothing on it, tapped): log it or call it a rest day. One that's logged is
   logged again: the new session takes the old one's place when it's saved, and rest takes it off, once you've said so */
const lbDate = k => { const d = new Date(dayStart(k)); return `${dayName(d)} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
function lbMenu(k) {
  const list = sessOn(k), live = [...S.sessions.values()].some(s => !s.endedAt && dayKey(s.startedAt) === k), rest = (S.profile.restDays || []).includes(k), n = list.length;
  lbPick(k);
  const big = (act, ic, t, on, more = '') => `<button class="${on ? 'on' : ''}" data-act="${act}" data-k="${k}"${more}>${ic}<b>${t}</b></button>`;
  const re = n ? list.map((s, i) => big('lb-relog', ICON.pen, n > 1 ? `Relog ${esc(sessName(s))}` : 'Relog session', !i, ` data-id="${s.id}"`)) : [big('lb-log', ICON.plus, 'Log a session', true)];
  const off = live ? '' : n ? `data-act="lb-rerest" data-k="${k}"` : `data-act="lb-rest" data-k="${k}" data-on="${rest ? 0 : 1}"`, offT = n ? 'Relog as rest' : rest ? 'Undo rest day' : 'Rest day';
  if (off && n < 2) re.push(`<button ${off}>${ICON.moon}<b>${offT}</b></button>`);
  sheetPop = true;
  openSheet(`<div class="sh-h"><div class="lb-mhd"><h3>${lbDate(k)}</h3><span class="lbl">${n ? list.map(s => `${esc(sessName(s))}, ${sessSum(S.A.sess.get(s.id) || { sets: 0, vol: 0 })}`).join('<br>') : live ? 'A session is going' : rest ? 'Rest day' : 'Nothing logged'}</span></div>${xBtn()}</div>
    <div class="lb-do${re.length < 2 ? ' one' : ''}">${re.join('')}</div>${n === 1 && n < DAY_MAX ? `<button class="lb-add" data-act="lb-log" data-k="${k}">Add a second session</button>` : ''}${off && n > 1 ? `<button class="lb-add" ${off}>${offT}</button>` : ''}`);
}
function lbReRest(k) {
  const list = sessOn(k); if (!list.length) return;
  confirmSheet('Make it a rest day?', `${lbDate(k)} loses ${list.map(s => `${sessName(s)} (${sessSum(S.A.sess.get(s.id) || { sets: 0, vol: 0 })})`).join(' and ')}. You can undo it right after.`, 'Make it rest', () => {
    const orm = applyOneRm(list.flatMap(s => ormChanges(s, { items: [] })));
    for (const s of list) { S.sessions.delete(s.id); queue('s:' + s.id, 0); }
    setRestDay(k, true); compute(); lbRefresh();
    toast(`Marked as a rest day${orm.note}`, { label: 'Undo', fn: () => { orm.undo(); for (const s of list) { S.sessions.set(s.id, s); queue('s:' + s.id, 0); } setRestDay(k, false); compute(); if (S.view === 'logbook') lbRefresh(); else render(false); } });
  });
}
function lbRefresh() { const L = lbState(), c = $('#lb-cal'), p = $('#lb-day'), m = $('#lb-sum'); if (c) { c.innerHTML = lbMonth(L); wireLogbook(); } if (p) p.innerHTML = lbDay(L.k); if (m) m.innerHTML = lbSum(L); }
/* another month: the grid slides out one way and the new month in from the other */
function lbMove(d) {
  const L = lbState(), m = new Date(L.m); m.setMonth(m.getMonth() + d); const t = m.getTime();
  if (t > monthOf(Date.now())) return;
  const cal = $('#lb-cal'); if (!cal) return;
  L.m = t; buzz(6);
  cal.innerHTML = lbMonth(L); wireLogbook();
  const sum = $('#lb-sum'); if (sum) sum.innerHTML = lbSum(L);
  const g = cal.querySelector('.lb-grid'); if (!reduced) g.classList.add(d > 0 ? 'in-r' : 'in-l');
}
/* straight to a month, picked from Go to month: it slides in from the side it lies on */
function lbJump(t) {
  const L = lbState(); if (t === L.m) return;
  const d = t > L.m ? 1 : -1, cal = $('#lb-cal'); L.m = t; if (!cal) return;
  cal.innerHTML = lbMonth(L); wireLogbook();
  const sum = $('#lb-sum'); if (sum) sum.innerHTML = lbSum(L);
  const g = cal.querySelector('.lb-grid'); if (!reduced) g.classList.add(d > 0 ? 'in-r' : 'in-l');
}
function lbPick(k) {
  const L = lbState(); if (L.k === k) return; L.k = k; buzz(6);
  for (const b of $$('#lb-cal .lb-d')) { const on = b.dataset.k === k; b.classList.toggle('sel', on); if (on) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); }
  const p = $('#lb-day'); if (!p) return; p.innerHTML = lbDay(k);
  if (!reduced) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }
}
/* the month follows a sideways swipe on the calendar, then springs to the next month or back */
function wireLogbook() {
  const g = $('#lb-cal .lb-grid'); if (!g || g._sw) return; g._sw = 1;
  let st = null;
  g.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; st = { x: e.clientX, y: e.clientY, t: performance.now(), on: false }; });
  g.addEventListener('pointermove', e => {
    if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; st.on = true; g.style.transition = 'none'; }
    const L = lbState(), atEnd = dx < 0 && L.m >= monthOf(Date.now());
    g.style.transform = `translateX(${(atEnd ? dx * .25 : dx * .9).toFixed(1)}px)`; g.style.opacity = String(1 - Math.min(.5, Math.abs(dx) / g.clientWidth));
  });
  const end = () => {
    if (!st) return; const s0 = st; st = null; if (!s0.on) return;
    const dx = parseFloat(g.style.transform.slice(11)) || 0, fast = Math.abs(dx) / (performance.now() - s0.t) > .5;
    g.style.transition = 'transform .3s var(--ease),opacity .3s'; g.style.transform = ''; g.style.opacity = '';
    if (Math.abs(dx) > g.clientWidth * .22 || (fast && Math.abs(dx) > 30)) lbMove(dx < 0 ? 1 : -1);
  };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  /* a swipe isn't a tap on the day under it */
  g.addEventListener('click', e => { if (g.style.transform) e.stopPropagation(); }, true);
}
function logPastDay(k, swap = null) {
  const old = swap && S.sessions.get(swap);
  dayPicker({ title: `${old ? 'Relog' : 'Log'} ${dayName(dayStart(k))} ${fmtDate(dayStart(k))}`, marks: false,
    note: old ? `The session is filled in from that day. When you save, it takes the place of ${esc(sessName(old))}.` : 'The session is filled in from that day. Change anything, then Save.',
    onPick: (sp, i) => backfill(k, { sp, i }, swap), foot: [{ label: 'Blank session', fn: () => backfill(k, null, swap) }] });
}
/* a new finished session on day k, at the time you usually train (after that day's other session, if any),
   kept inside the day and never in the future, opened as a draft */
function backfill(k, pick, swap = null) {
  const t0 = dayStart(k), list = sessOn(k).filter(s => s.id !== swap), old = swap && S.sessions.get(swap), ref = sorted()[0];
  let st = old ? old.startedAt : t0 + (ref ? ref.startedAt - dayStart(dayKey(ref.startedAt)) : 18 * 36e5);
  if (list.length) st = Math.max(st, list[list.length - 1].endedAt + 30 * 6e4);
  const end = Math.min(t0 + 864e5 - 6e4, Date.now());
  st = Math.max(t0, Math.min(st, end - 36e5));
  const sp = pick && S.splits.get(pick.sp), d = sp && sp.days[pick.i];
  const s = { id: uuid(), name: d ? d.type || null : null, startedAt: st, endedAt: Math.min(st + 36e5, end), notes: '', items: d ? splitItems(d, false) : [], splitId: d ? sp.id : null, splitDay: d ? pick.i : null };
  if (S.edit) endEdit();
  S.sessions.set(s.id, s); S.edit = { id: s.id, orig: null, dirty: false, ...(old ? { swap } : {}) }; EDITS++; DATA_REV++;
  S.lbCtx = s.id; go('session', s.id);
  toast(d ? 'Tick the sets you did, or type what you lifted' : 'Add the exercises you did');
}
function editDate() {
  const s = cur(); if (!s) return; const d = new Date(s.startedAt);
  const v = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  openSheet(`<div class="sh-h"><h3>Session date</h3>${xBtn()}</div><div class="form">
  <label>Date and time<input class="field" type="datetime-local" id="ed-start" value="${v}"></label>
  <p class="muted" style="font-size:13px">Use this to back-date a session you forgot to log live.</p></div><div class="btns"><button class="btn" id="ed-save">Save</button></div>`, r => {
    r.querySelector('#ed-save').onclick = () => { const t = new Date(r.querySelector('#ed-start').value).getTime(); if (!isFinite(t)) return toast('Pick a valid date');
      const len = s.endedAt ? s.endedAt - s.startedAt : 0; s.startedAt = t; if (s.endedAt) s.endedAt = t + Math.max(60000, len);
      queue('s:' + s.id, 0); closeSheet(); render(false); toast('Updated'); };
  });
}
/* fill the suggested target into the sets you haven't done yet (working sets only, so warm-ups stay as they were) */
function useSuggestion(itemId) {
  const s = cur(), it = s && s.items.find(x => x.id === itemId); if (!it) return;
  const g = suggestFor(s, it); if (!g) return;
  const open = it.sets.filter(st => !st.done && st.w == null);
  const last = lastSetsFor(it.exId, s.id);
  for (const st of suggSets(it, g)) { st.pw = g.next.w; st.pr = aimReps(g, last, it.sets.indexOf(st)); }
  for (let i = 0, add = Math.max(open.length ? 0 : 1, g.sets - it.sets.length); i < add; i++) it.sets.push({ id: sid(), w: null, r: null, pw: g.next.w, pr: aimReps(g, last, it.sets.length), done: false, g: null });
  queue('s:' + s.id, 300); render(false); buzz(); toast(`Target set: ${exOf(it.exId)?.kind === 'bw' && !g.next.w ? g.next.r + ' reps' : fmtW(g.next.w) + ' ' + unit() + ' × ' + g.next.r}`);
}
/* plate calculator: per-side plates for a target weight, with the bar remembered per unit on this device */
const PLATE_TONE = ['#D7263D', '#1F6FEB', '#E8B90E', '#2E9D50', '#F2F2F2', '#2A2A2A', '#B8B8B8'];
function barbellSVG(side, plates) {
  const H = 110, cx = 160, sleeve = 118, h = p => [1, .92, .8, .68, .52, .42, .34][plates.indexOf(p)] * H, w = p => [11, 10, 9, 8, 6, 5, 4][plates.indexOf(p)];
  let x = cx + 34, l = '', r = '';
  for (const p of side) { const pw = w(p), ph = h(p), y = (130 - ph) / 2, c = PLATE_TONE[plates.indexOf(p)];
    r += `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="2" fill="${c}" class="pl"/>`; l += `<rect x="${2 * cx - x - pw}" y="${y}" width="${pw}" height="${ph}" rx="2" fill="${c}" class="pl"/>`; x += pw + 1.5; }
  return `<svg class="barbell" viewBox="0 0 320 130" aria-hidden="true"><rect class="bar" x="${cx - 120}" y="61" width="240" height="8" rx="3"/><rect class="bar" x="${cx - sleeve}" y="57" width="${sleeve - 34}" height="16" rx="3"/><rect class="bar" x="${cx + 34}" y="57" width="${sleeve - 34}" height="16" rx="3"/><rect class="bar collar" x="${cx - 36}" y="52" width="4" height="26" rx="1"/><rect class="bar collar" x="${cx + 32}" y="52" width="4" height="26" rx="1"/>${l}${r}</svg>`;
}
function plateSheet(kg) {
  const u = unit(), key = 'sg-bar-' + u; let bar = BARS[u][0]; try { const v = localStorage.getItem(key), b = +v; if (v !== null && v !== '' && BARS[u].includes(b)) bar = b; } catch {}
  const start = kg > 0 ? Math.round(toU(kg) * 100) / 100 : '';
  openSheet(`<div class="sh-h"><h3>Plate calculator</h3>${xBtn()}</div>
  <div class="pl-in"><label>Target<span class="unitin"><input class="field" id="pl-w" inputmode="decimal" value="${start}" placeholder="0" aria-label="Target weight"><span class="lbl">${u}</span></span></label>
  <div><span class="lbl">Bar</span><span class="seg" role="group" aria-label="Bar weight">${BARS[u].map(b => `<button class="${b === bar ? 'on' : ''}" data-bar="${b}">${b ? b + ' ' + u : 'None'}</button>`).join('')}</span></div></div>
  <div id="pl-out" aria-live="polite"></div>`, root => {
    const inp = root.querySelector('#pl-w'), out = root.querySelector('#pl-out');
    const draw = () => {
      const t = parseFloat(String(inp.value).replace(',', '.')), r = platesFor(t, bar, PLATES[u]);
      if (!(t > 0)) { out.innerHTML = `<p class="muted pl-note">Enter a weight to see the plates.</p>`; return; }
      if (r.under) { out.innerHTML = barbellSVG([], PLATES[u]) + `<p class="muted pl-note">That’s lighter than the ${bar} ${u} bar.</p>`; return; }
      out.innerHTML = barbellSVG(r.side, PLATES[u]) + `<div class="pl-res"><div><span class="lbl">Each side</span><b>${r.side.length ? sideText(r.side) : 'Just the bar'}</b></div><div><span class="lbl">On the bar</span><b>${r.loaded} ${u}</b></div></div>`
        + (r.left > 0 ? `<p class="muted pl-note">${r.left} ${u} can’t be loaded with standard plates, so this is the closest under it.</p>` : '');
    };
    inp.addEventListener('input', draw);
    root.querySelectorAll('[data-bar]').forEach(b => b.onclick = () => { bar = +b.dataset.bar; try { localStorage.setItem(key, bar); } catch {} root.querySelectorAll('[data-bar]').forEach(x => x.classList.toggle('on', x === b)); buzz(); draw(); });
    draw();
  });
}
function setMenu(setId) {
  const s = cur(), f = s && findSet(s, setId); if (!f) return; const st = f.st;
  const w = st.w ?? st.pw, ex = exOf(f.it.exId);
  const plates = ex && ex.kind !== 'bw' ? [{ label: 'Plate calculator', hint: w > 0 ? `${fmtW(w)} ${unit()}` : '', fn: () => plateSheet(w) }] : [];
  if (f.wu) {
    if (locked(s)) return plates.length ? plateSheet(w) : nudgeEdit();
    const drop = list => { f.it.wu = list; if (!f.it.wu.length) delete f.it.wu; queue('s:' + s.id, 300); render(false); };
    return menuSheet(`${ex?.name || 'Exercise'} · warm-up ${f.i + 1}`, [...plates, { label: 'Delete this warm-up', warn: true, fn: () => removeSet(st.id) },
      { label: 'Delete all warm-ups', warn: true, fn: () => drop([]) }]);
  }
  if (locked(s)) return S.lbCtx === s.id ? menuSheet(`${ex?.name || 'Set'} · set ${f.i + 1}`, [...plates, { label: 'Edit session', hint: 'to change this set', fn: startEdit }]) : plates.length ? plateSheet(w) : nudgeEdit();
  const items = [...plates, ...(isCardio(ex) ? [] : [{ label: 'Superset with…', hint: 'a set of another exercise', fn: () => supersetSheet(setId) }]),
    { label: 'Add drop set after this', hint: '80% weight', fn: () => addDrop(setId) },
    { label: 'Duplicate set', fn: () => { const c = { ...clone(st), id: sid(), done: false, g: null }; delete c.rir; if (liveOn(s)) for (const [a, b] of [['w', 'pw'], ['r', 'pr'], ['t', 'pt'], ['d', 'pd']]) if (c[a] != null) { c[b] = c[a]; c[a] = null; } f.it.sets.splice(f.i + 1, 0, c); queue('s:' + s.id, 300); render(false); } }];
  if (st.done && !isCardio(ex)) items.push({ label: 'Reps left (RIR)', hint: st.rir != null ? rirText(st.rir) : 'how many more you had', fn: () => { S.rirAsk = st.id; S.rirTip = null; render(false); } });
  if (st.g) items.push({ label: 'Unlink from group', fn: () => { st.g = null; cleanGroups(s); queue('s:' + s.id, 300); render(false); } });
  items.push({ label: 'Delete set', warn: true, fn: () => foldOut($(`#view [data-set="${st.id}"]`)?.closest('.set,.lv-s'), () => removeSet(st.id)) });
  menuSheet(`${exOf(f.it.exId)?.name || 'Set'} · set ${f.i + 1}`, items);
}
/* a set goes at once (from its menu, or swiped left) and the message brings it back where it was, its group with it */
function removeSet(setId) {
  const s = cur(), f = s && findSet(s, setId); if (!f || locked(s)) return;
  const { it, st, wu } = f, list = wu ? it.wu : it.sets, k = list.indexOf(st), gs = new Map(); if (k < 0) return;
  /* the only set of an exercise takes the exercise with it */
  if (liveOn(s) && !wu && list.length === 1) return lvDrop(it.id);
  for (const x of s.items) for (const y of x.sets) if (y.g) gs.set(y.id, y.g);
  list.splice(k, 1); if (wu && !list.length) delete it.wu;
  if (S.rirAsk === setId) S.rirAsk = null;
  /* the set in hand went: the one now in its place, or the exercise's next */
  if (liveOn(s) && S.lv?.set === setId) { const n = !wu && list.slice(k).find(x => !lvOn(x)) || lvOpen(it)?.st; if (n) S.lv.set = n.id; else S.lv.set = null, S.lv.peek = false, S.lv.item = undefined; S.lv.see = true; }
  cleanGroups(s); queue('s:' + s.id, 300); buzz(10); render(false);
  toast(wu ? 'Warm-up deleted' : `Set ${k + 1} deleted`, { label: 'Undo', fn: () => {
    const s2 = S.sessions.get(s.id), it2 = s2 && s2.items.find(x => x.id === it.id); if (!it2 || locked(s2)) return;
    const l2 = wu ? (it2.wu = it2.wu || []) : it2.sets; if (l2.some(x => x.id === st.id)) return;
    l2.splice(Math.min(k, l2.length), 0, st);
    for (const x of s2.items) for (const y of x.sets) if (!y.g && gs.has(y.id)) y.g = gs.get(y.id);
    cleanGroups(s2); queue('s:' + s2.id, 300); render(false);
  } });
}
/* Superset with…: the session's other exercises, each with its sets as chips; tapping one links it with this set.
   A set that's already in a group brings this one into it (three exercises make a giant set). + New set adds a
   set to that exercise, hinted like the last one, and links it. */
function supersetSheet(setId) {
  const s = cur(), f = s && findSet(s, setId); if (!f) return;
  const others = s.items.filter(it => it !== f.it && !isCardio(exOf(it.exId)));
  if (!others.length) return toast('Add another exercise to this session first, then superset with it');
  const gm = new Map(); for (const g of groupsOf(s)) for (const x of g.m) gm.set(x.st.id, g);
  const num = v => v == null ? null : v;
  const chip = (st, i) => { const g = gm.get(st.id), w = num(st.w ?? st.pw), r = num(st.r ?? st.pr);
    return `<button class="ss-set${g ? ' in' : ''}" data-ss="${st.id}" aria-label="Set ${i + 1}${g ? `, in ${g.type.toLowerCase()} ${g.letter}` : ''}"><b>Set ${i + 1}</b><span>${w != null || r != null ? `${fmtW(+w || 0)}×${r ?? '–'}` : 'empty'}</span>${g ? `<i class="gtag">${g.ab}·${g.letter}</i>` : ''}</button>`; };
  openSheet(`<div class="sh-h"><h3>Superset with…</h3>${xBtn()}</div>
  <p class="muted ss-note"><b>${esc(exOf(f.it.exId)?.name || 'This exercise')} · set ${f.i + 1}</b> pairs with the set you tap.</p>
  <div class="ss-list">${others.map(it => `<div class="ss-ex"><span class="lbl">${esc(exOf(it.exId)?.name || 'Exercise')}</span><div class="ss-sets">${it.sets.map(chip).join('')}<button class="ss-set ss-new" data-ss-new="${it.id}"${it.sets.length >= 40 ? ' disabled' : ''}><b>+ New set</b><span>and link it</span></button></div></div>`).join('')}</div>`, r => {
    r.querySelector('.ss-list').onclick = e => {
      const b = e.target.closest('[data-ss],[data-ss-new]'); if (!b) return;
      const s2 = cur(), a = s2 && findSet(s2, setId); if (!a) return closeSheet();
      let t;
      if (b.dataset.ssNew) { const it = s2.items.find(x => x.id === b.dataset.ssNew); if (!it) return; const p = it.sets[it.sets.length - 1];
        t = { id: sid(), w: null, r: null, pw: p ? (p.w ?? p.pw) : null, pr: p ? (p.r ?? p.pr) : null, done: false, g: null }; it.sets.push(t); }
      else t = findSet(s2, b.dataset.ss)?.st;
      if (!t) return;
      closeSheet(); linkSets(s2, a.st, t);
    };
  });
}
function linkSets(s, a, b) {
  /* join the chosen set's group if it has one, else this set's, else a new pair; whatever is left alone unlinks */
  const g = b.g || a.g || sid(); a.g = g; b.g = g; cleanGroups(s);
  queue('s:' + s.id, 300); render(false); buzz(12);
  const grp = groupsOf(s).find(x => x.g === g);
  if (grp) toast(`${grp.type} ${grp.letter}: ${[...new Set(grp.m.map(x => `${exOf(x.it.exId)?.name || 'Exercise'} ${x.si + 1}`))].join(' + ')}`);
}
function itemMenu(itemId) {
  const s = cur(); if (!s) return; const i = s.items.findIndex(x => x.id === itemId); if (i < 0) return; const it = s.items[i];
  if (locked(s)) return menuSheet(exOf(it.exId)?.name || 'Exercise', [{ label: 'Exercise history', fn: () => go('exercise', it.exId) }, ...(S.lbCtx === s.id ? [{ label: 'Edit session', hint: 'to change this exercise', fn: startEdit }] : [])]);
  const mv = d => { const j = i + d; if (j < 0 || j >= s.items.length) return; [s.items[i], s.items[j]] = [s.items[j], s.items[i]]; queue('s:' + s.id, 300); render(false); };
  const items = []; if (i > 0) items.push({ label: 'Move up', fn: () => mv(-1) }); if (i < s.items.length - 1) items.push({ label: 'Move down', fn: () => mv(1) });
  const ex = exOf(it.exId);
  if (liveOn(s)) { const f = S.lv?.set && findSet(s, S.lv.set), x = f && f.it === it ? f : null, w = it.sets.map(lvW).find(y => +y > 0);
    items.unshift({ label: 'Add a set', fn: () => addSet(it.id) }, ...(x ? [{ label: `${lvName(x) === 'It' ? 'This bout' : lvName(x)}…`, hint: isCardio(ex) ? 'duplicate, delete' : x.wu ? 'plates, delete' : 'superset, drop, delete', fn: () => setMenu(x.st.id) }] : []),
      ...(ex && ex.kind === 'w' ? [...(it.wu || it.sets.some(lvOn) ? [] : [{ label: 'Warm-up sets', hint: '40, 60 and 80%', fn: () => addWarmups(it.id) }]), { label: 'Plates', hint: w ? `${fmtW(+w)} ${unit()}` : 'calculator', fn: () => plateSheet(x ? lvW(x.st) : w) }] : [])); }
  if (ex) items.push({ label: 'Tags', hint: itemTags(it).join(', ') || tagHint(ex), fn: () => tagsSheet(ex.id, it.id) }, { label: 'Setup note', hint: ex.note || 'seat, grip, stance', fn: () => noteSheet(ex.id) });
  items.push({ label: 'Replace exercise', hint: 'same spot, same sets', fn: () => openPicker('replace', { item: it.id, exId: it.exId, name: ex?.name || 'exercise', muscle: ex?.muscle || '', cardio: isCardio(ex), n: it.sets.length }) });
  items.push({ label: 'Exercise history', fn: () => go('exercise', it.exId) });
  if (liveOn(s)) items.push({ label: 'Remove from session', warn: true, fn: () => foldOut($(`#view .lv-i[data-item="${it.id}"]`), () => lvDrop(it.id)) });
  else items.push({ label: 'Remove from session', warn: true, fn: () => { const rm = () => foldOut($(`#view .ex[data-item="${it.id}"]`), () => { const k = s.items.indexOf(it); if (k >= 0) s.items.splice(k, 1); cleanGroups(s); queue('s:' + s.id, 0); render(false); });
    if (it.sets.some(setLogged)) confirmSheet('Remove exercise?', 'What you logged for it in this session will be deleted.', 'Remove', rm); else rm(); } });
  menuSheet(exOf(it.exId)?.name || 'Exercise', items, '', liveOn(s) ? ' two' : '');
}
/* Replace an exercise in a session with another, in the same place. With nothing logged it swaps straight away;
   with sets logged it asks: they stay with the old exercise and the new one takes the rest (the machine was taken),
   or they all move to the new one (they were logged under the wrong exercise). */
function replaceItem(itemId, exId) {
  const s = cur(), it = s && s.items.find(x => x.id === itemId), ex = exOf(exId); if (!it || !ex || locked(s)) return;
  const old = exOf(it.exId)?.name || 'Exercise', n = it.sets.length, done = it.sets.filter(setLogged).length, rest = n - done;
  if (!done) return swapItem(s, it, ex, false);
  const them = done === 1 ? 'it' : 'them';
  menuSheet(`${plural(done, 'set')} ${done === 1 ? 'is' : 'are'} logged`, [
    ...(rest ? [{ label: `Swap the rest for ${ex.name}`, hint: `the ${done} done stay${done === 1 ? 's' : ''} as ${old}; ${ex.name} gets the other ${rest}`, fn: () => swapItem(s, it, ex, true) }] : []),
    { label: n === 1 ? `Move it to ${ex.name}` : `Move all ${n} to ${ex.name}`, hint: `I logged ${them} under the wrong exercise`, fn: () => swapItem(s, it, ex, false) }
  ], `${done === n ? `Every set of ${old} is done` : `You did ${done} of ${n} sets of ${old}`}. What should happen to ${them}?`);
}
/* hints for a set of the new exercise: its own last time's numbers, as when it's added, so they agree with its Try line.
   With no history the reps hint stays and the weight goes: weights don't carry from one exercise to another. */
function swapHints(s, ex) {
  if (isCardio(ex)) { const lb = lastBoutFor(ex.id, s.id); return () => lb ? { pt: lb.t ?? null, pd: lb.d ?? null } : null; }
  const last = lastSetsFor(ex.id, s.id);
  return i => { const l = last && last[Math.min(i, last.length - 1)]; return l ? { pw: l.w ?? null, pr: l.r ?? null } : null; };
}
/* split: true keeps the logged sets with the old exercise and moves the rest into a new card just below */
function swapItem(s, it, ex, split) {
  const before = clone(s.items), was = exOf(it.exId)?.name || 'Exercise', hint = swapHints(s, ex), c = isCardio(ex);
  let to = it;
  if (split) {
    const keep = it.sets.filter(setLogged), move = it.sets.filter(st => !setLogged(st));
    /* a drop chain is one exercise's: a set leaving the rest of its chain leaves the chain (a superset round stays linked) */
    for (const st of move) if (st.g && keep.some(k => k.g === st.g) && !s.items.some(o => o !== it && o.sets.some(k => k.g === st.g))) st.g = null;
    it.sets = keep; to = { id: sid(), exId: ex.id, sets: move };
    if (lastTags(ex.id, s.id).length) to.tags = lastTags(ex.id, s.id);
    s.items.splice(s.items.indexOf(it) + 1, 0, to);
  } else { to.exId = ex.id; const tg = lastTags(ex.id, s.id); if (tg.length) to.tags = tg; else delete to.tags; if (!to.sets.some(setLogged)) delete to.wu; }
  /* cardio tracks what was tracked last time; sets that moved with their numbers keep what shows them */
  if (c && !to.sets.some(setLogged)) to.m = lastMetrics(ex.id, s.id) || defaultMetrics(ex.name);
  /* sets not logged yet take the new exercise's hints; a weight typed for the old one goes */
  to.sets.forEach((st, i) => {
    if (setLogged(st)) return; const h = hint(i);
    if (c) { st.d = null; if (h) { st.pt = h.pt; st.pd = to.m?.includes('d') ? h.pd : null; } }
    else { st.w = null; st.pw = h ? h.pw : null; if (h) st.pr = h.pr; }
  });
  cleanGroups(s); queue('s:' + s.id, 0); render(false); buzz(10);
  requestAnimationFrame(() => { const el = $(`[data-item="${to.id}"]`); if (!el) return; el.classList.add('swapped');
    if (split) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); });
  toast(split ? `${ex.name} takes the other ${plural(to.sets.length, 'set')}` : `${was} swapped for ${ex.name}`, { label: 'Undo', fn: () => {
    const s2 = S.sessions.get(s.id); if (!s2) return; s2.items = before; queue('s:' + s2.id, 0); if (cur() === s2) render(false); } });
}
function sessMenu() {
  const s = cur(); if (!s) return;
  /* Link sets and Deload are asked for once in a while, so they live here and not on the page */
  const more = [
    ...(s.items.some(it => !isCardio(exOf(it.exId))) ? [{ label: 'Link sets', hint: 'superset, giant set or drop set', fn: () => ACT['link-toggle']() }] : []),
    { label: s.deload ? 'Back to full targets' : 'Make it a deload', hint: s.deload ? 'end this session’s deload' : 'about 10% lighter, half the sets', fn: () => ACT['deload-tog']({ dataset: { id: s.id } }) }];
  if (editing(s)) return menuSheet(sessName(s), [{ label: 'Save', fn: saveEditSheet }, ...more, { label: 'Change date and time', fn: editDate }, { label: S.edit.orig ? 'Discard changes' : 'Discard this session', warn: true, fn: discardEdit }, ...(S.edit.orig ? [{ label: 'Delete session', warn: true, stay: true, fn: () => askDelete(s.id) }] : [])]);
  menuSheet(sessName(s), [
    ...(s.endedAt ? [{ label: 'Edit session', hint: 'then save as today’s, or update this one', fn: startEdit }] : [{ label: 'Session note', hint: s.notes || 'how it felt', fn: sessNote }, ...more, { label: restingIn(s) ? 'Cancel the rest' : 'Start a rest', hint: mmss(S.profile.rest * 1000).replace(/^0/, ''), fn: () => restingIn(s) ? ACT['rest-cancel']() : ACT['rest-fab']() }]),
    { label: 'Change date', hint: s.endedAt ? '' : `started ${fmtTime(s.startedAt)}`, fn: editDate },
    ...(s.endedAt ? [{ label: 'Repeat this session', fn: () => repeatSession(s.id) }, { label: 'Reopen as live', hint: 'resume logging', fn: () => { if (activeSession()) return toast('Another session is live'); s.endedAt = null; queue('s:' + s.id, 0); render(false); } }] : []),
    { label: s.endedAt ? 'Delete session' : 'Discard session', warn: true, stay: true, fn: () => askDelete(s.id) }
  ]);
}

/* ================= actions: splits ================= */
/* at most SPLIT_MAX splits. Returns true when there's room; otherwise shows the limit with a way to delete one */
function splitRoom() {
  if (S.splits.size < SPLIT_MAX) return true;
  const list = [...S.splits.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  openSheet(`<div class="sh-h"><h3>${SPLIT_MAX} splits is the limit</h3>${xBtn()}</div>
  <p class="muted" style="margin-bottom:12px">Delete one to make room for a new split. Sessions you logged with it stay in your history, under its name.</p>
  <div class="list sp-full">${list.map(sp => `<div class="row"><span class="row-m"><span class="t">${esc(sp.name)}</span><span class="sub">${plural(sp.days.length, 'day')} · ${plural(S.A.splitUse.get(sp.id) || 0, 'session')} logged</span></span><button class="btn line sm" data-act="split-del" data-id="${sp.id}">Delete</button></div>`).join('')}</div>`);
  return false;
}
/* sessions keep pointing at a deleted split; its name and days are kept so history still reads right */
function deleteSplit(id, after) {
  const sp = S.splits.get(id); if (!sp) return;
  if ([...S.sessions.values()].some(x => x.splitId === id)) {
    S.profile.splitArchive = { ...(S.profile.splitArchive || {}), [id]: { name: sp.name, at: Date.now(), days: sp.days.map(d => ({ type: d.type, rest: !!d.rest, same: !!d.same })) } };
    queue('p', 200);
  }
  if (S.profile.nextDay && S.profile.nextDay.sp === id) { S.profile.nextDay = null; queue('p', 200); }
  if (S.profile.mainSplit === id) { S.profile.mainSplit = null; queue('p', 200); }
  S.splits.delete(id); queue('sp:' + id, 0); compute(); toast('Split deleted');
  if (after) after(); else foldOut($$('#view .split-card').find(e => idIn(e) === id), () => render(false));
}
/* a split, or the record of a deleted one */
const splitOf = id => (id && (S.splits.get(id) || (S.profile.splitArchive?.[id] && { id, ...S.profile.splitArchive[id], deleted: true }))) || null;
function newSplit() {
  if (!splitRoom()) return;
  const sp = { id: uuid(), name: 'My split', description: '', days: ['Push', 'Pull', 'Legs'].map(t => ({ id: sid(), type: t, rest: false, exercises: [] })), shareToken: null, copiedFrom: null, updatedAt: Date.now() };
  S.splits.set(sp.id, sp); queue('sp:' + sp.id, 0); go('split', sp.id);
  setTimeout(() => { const n = $('.sp-name'); if (n) { n.focus(); n.select(); } }, 400);
}
const curSplit = () => S.splits.get(S.arg);
function touchSplit(sp, delay = 800) {
  /* "same day as the day before" only holds between two training days; drop it when a move or a rest day breaks the pair */
  sp.days.forEach((d, i) => { if (d.same && !isSecond(sp.days, i)) d.same = false; });
  sp.updatedAt = Date.now(); queue('sp:' + sp.id, delay);
}
/* reorder split days; sessions logged from this split keep pointing at the same day */
function moveDay(i, dir) {
  const sp = curSplit(), j = i + dir; if (!sp || j < 0 || j >= sp.days.length) return;
  const before = new Map($$('.day[data-did]').map(el => [el.dataset.did, el.getBoundingClientRect().top]));
  [sp.days[i], sp.days[j]] = [sp.days[j], sp.days[i]];
  for (const s of S.sessions.values()) if (s.splitId === sp.id && (s.splitDay === i || s.splitDay === j)) { s.splitDay = s.splitDay === i ? j : i; queue('s:' + s.id, 1500); }
  /* a day picked as up next moves with it */
  const pk = S.profile.nextDay; if (pk && pk.sp === sp.id && (pk.i === i || pk.i === j)) { S.profile.nextDay = { ...pk, i: pk.i === i ? j : i }; queue('p', 400); }
  if (S.spAt) S.spAt.i = j;
  S.spLink = null; touchSplit(sp, 400); render(false);
  for (const el of $$('.day[data-did]')) { const y = before.get(el.dataset.did); if (y == null) continue; const dy = y - el.getBoundingClientRect().top; if (!dy || reduced) continue;
    el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; requestAnimationFrame(() => { el.style.transition = 'transform .55s var(--spring)'; el.style.transform = ''; }); }
}
function dupSplit(id) {
  const sp = S.splits.get(id); if (!sp || !splitRoom()) return;
  const c = { ...clone(sp), id: uuid(), name: (sp.name + ' copy').slice(0, 60), shareToken: null, copiedFrom: null, updatedAt: Date.now() };
  S.splits.set(c.id, c); queue('sp:' + c.id, 0); go('split', c.id); toast('Duplicated. Edit away.');
}
function templateSheet(tid) {
  const t = TEMPLATES.find(x => x.id === tid); if (!t) return;
  openSheet(`<div class="sh-h"><h3>${esc(t.name)}</h3>${xBtn()}</div>
    <p class="muted" style="font-size:.88rem;margin:0">${esc(t.desc)} It becomes yours to rename, reorder and edit.</p>
    ${dayCards(tplDays(t))}
    <div class="sheet-foot tpl-foot"><button class="btn lg" id="tpl-use">Use this split</button></div>`, r => {
    swFit(r.querySelector('.sw'));
    r.querySelector('#tpl-use').onclick = () => { closeSheet(); if (!splitRoom()) return; const sp = splitFromTemplate(t); go('split', sp.id); toast('Template added. Make it yours.'); };
  });
}
/* switch splits: Home, the + button and the Coach follow this one from now on, whatever else you train in between */
function mainSplit(id) {
  const sp = S.splits.get(id), i = sp ? sp.days.findIndex(d => !isRestDay(d)) : -1; if (i < 0) return toast('Give it a training day first');
  S.profile.mainSplit = id; S.profile.nextDay = sorted().some(s => s.splitId === id) ? { sp: id, i, at: Date.now() } : null;
  queue('p', 200); S.toTop = S.view === 'splits'; render(false); toast(`${sp.name} is your split now`);
}
function splitMenu(id) {
  const sp = S.splits.get(id); if (!sp) return;
  menuSheet(sp.name, [
    ...(trainDays(sp).length && nextSplitDay()?.sp.id !== id ? [{ label: 'Switch to this split', fn: () => mainSplit(id) }] : []),
    ...(S.view === 'split' ? [] : [{ label: 'Edit split', fn: () => go('split', id) }, ...(OFFLINE ? [] : [{ label: 'Share', fn: () => shareSheet(id) }]), ...(trainDays(sp).length ? [{ label: 'Add to calendar', fn: () => calSheet(id) }] : [])]),
    { label: 'Duplicate', fn: () => dupSplit(id) },
    { label: 'Delete split', warn: true, fn: () => confirmSheet('Delete split?', 'This deletes the plan and stops sharing it. Sessions you logged from it are kept, under its name.', 'Delete', () => deleteSplit(id, S.view === 'splits' ? null : () => go('splits', null, { replace: true }))) }
  ]);
}
/* a day's own menu: where it stands in the week, what kind of day it is, and linking its sets */
function dayMenu(i) {
  const sp = curSplit(), d = sp && sp.days[i]; if (!d) return;
  const days = sp.days, rest = isRestDay(d), act = (k, x = {}) => () => ACT[k]({ dataset: { day: i, ...x } });
  menuSheet(`${dayLabel(days, i)}${d.type ? ` · ${d.type}` : ''}`, [
    ...(!rest && d.exercises.length ? [{ label: 'Link sets', hint: 'superset, giant set or drop set', fn: act('sp-link') }] : []),
    ...(!rest && i > 0 && !isRestDay(days[i - 1]) && !isSecond(days, i - 1) ? [isSecond(days, i) ? { label: 'Make it its own day', fn: act('day-same') } : { label: `Same day as ${dayLabel(days, i - 1).replace(/ · .*$/, '')}`, hint: 'train twice that day', fn: act('day-same') }] : []),
    ...(i > 0 ? [{ label: 'Move earlier', fn: act('day-move', { d: -1 }) }] : []),
    ...(i < days.length - 1 ? [{ label: 'Move later', fn: act('day-move', { d: 1 }) }] : []),
    rest ? { label: 'Make it a training day', fn: act('day-train') } : { label: 'Make it a rest day', fn: act('day-rest') }
  ]);
}
/* when a superset loses a member and one exercise is left, unlink it rather than turn it into a drop set */
function tidySplitGroups(d, g, before) { if (!g || before < 2) return; const left = d.exercises.filter(x => x.g === g); if (left.length === 1) left[0].g = null; }
function dexMenu(di, xi) {
  const sp = curSplit(), d = sp && sp.days[di], x = d && d.exercises[xi]; if (!x) return;
  const mv = k => { const j = xi + k; if (j < 0 || j >= d.exercises.length) return; [d.exercises[xi], d.exercises[j]] = [d.exercises[j], d.exercises[xi]]; touchSplit(sp, 300); render(false); };
  const items = [{ label: 'Replace exercise', hint: x.kind === 'c' ? 'same spot, same minutes' : 'same spot, sets and reps', fn: () => openPicker('sp-replace', { split: sp.id, day: di, x: x.id, exId: x.exId, name: x.name, muscle: x.muscle, cardio: x.kind === 'c', n: x.sets, reps: x.reps }) }];
  if (xi > 0) items.push({ label: 'Move up', fn: () => mv(-1) });
  if (xi < d.exercises.length - 1) items.push({ label: 'Move down', fn: () => mv(1) });
  for (let k = 0; k < sp.days.length; k++) if (k !== di && !isRestDay(sp.days[k])) items.push({ label: `Copy to day ${k + 1}`, hint: sp.days[k].type, fn: () => { sp.days[k].exercises.push({ ...clone(x), id: sid() }); touchSplit(sp, 300); render(false); toast(`Copied to day ${k + 1}`); } });
  const g0 = x.g, n0 = g0 ? d.exercises.filter(y => y.g === g0).length : 0;
  if (x.g) items.push({ label: 'Unlink', hint: 'Take it out of its linked group', fn: () => { x.g = null; tidySplitGroups(d, g0, n0); touchSplit(sp, 300); render(false); } });
  items.push({ label: 'Remove from this day', warn: true, fn: () => { d.exercises.splice(xi, 1); tidySplitGroups(d, g0, n0); touchSplit(sp, 300); render(false); } });
  menuSheet(x.name, items);
}
async function shareSheet(id) {
  if (OFFLINE) return;
  if (S.local) return toast('Go online to share splits. Settings › Go online.');
  const sp = S.splits.get(id); if (!sp) return;
  const draw = () => {
    const rec = S.recipients.get(id) || [], link = sp.shareToken ? `${site()}/s/${sp.shareToken}` : '';
    $('#sheet-body').innerHTML = `<div class="sh-h"><h3>Share ${esc(sp.name)}</h3>${xBtn()}</div>
    <div class="form">
      <div><span class="lbl">Send to a Synergym user</span>
      <form id="sh-form" class="sh-inv" style="margin-top:8px"><div class="share-row"><input class="field" id="sh-u" placeholder="@username" autocapitalize="none" spellcheck="false" maxlength="21" autocomplete="off"><button class="btn" type="submit">Share</button></div>
      <input class="field" id="sh-msg" placeholder="Add a message (optional)" maxlength="140" autocomplete="off" aria-label="Message (optional)"></form>
      <p class="muted" style="font-size:12px;margin-top:6px">They get an invitation under Splits and can accept it (a copy is added to their splits) or decline. You’ll see their answer here.</p></div>
      ${rec.length ? `<div><span class="lbl">Shared with</span><div class="people" style="margin-top:8px">${rec.map(r => { const st = r.status || 'pending';
        return `<span class="person">@${esc(r.username)}<span class="stt ${st}">${st === 'pending' ? 'waiting' : st}</span>${st === 'declined' ? `<button data-reshare="${esc(r.username)}" aria-label="Invite ${esc(r.username)} again">${RESHARE_ICON}</button>` : ''}<button data-unshare="${esc(r.username)}" aria-label="${st === 'declined' ? `Remove ${esc(r.username)}` : `Stop sharing with ${esc(r.username)}`}">${ICON.x}</button></span>`; }).join('')}</div></div>` : ''}
      <div><span class="lbl">Anyone with the link</span>
      ${link ? `<div class="share-row" style="margin-top:8px"><input class="field" id="sh-link" value="${esc(link)}" readonly><button class="btn" id="sh-copy">Copy</button></div>
        <div class="btns" style="justify-content:flex-start;margin-top:8px">${navigator.share ? '<button class="btn ghost sm" id="sh-native">Share via…</button>' : ''}<button class="btn line sm" id="sh-off" style="color:var(--bad)">Turn off link</button></div>`
        : `<p class="muted" style="font-size:12px;margin:6px 0 8px">Creates a read-only page anyone can open, even without an account.</p><button class="btn ghost sm" id="sh-on">Create link</button>`}</div>
    </div>`;
    const r = $('#sheet-body');
    r.querySelector('#sh-form').onsubmit = async e => {
      e.preventDefault(); const u = r.querySelector('#sh-u').value.trim(), msg = r.querySelector('#sh-msg').value.trim(); if (!u) return;
      if (!(await flushNow('sp:' + id))) return toast('Couldn’t save the split first. Check your connection.');
      const { data, error } = await sb.rpc('share_split', { p_split: id, p_username: u, p_message: msg || null });
      if (error) return toast(error.message || 'Couldn’t share');
      toast(`Invitation sent to @${data}`); await loadRecipients(id); draw();
    };
    r.querySelectorAll('[data-reshare]').forEach(b => b.onclick = async () => { const { data, error } = await sb.rpc('share_split', { p_split: id, p_username: b.dataset.reshare, p_message: null }); if (error) return toast(error.message || 'Couldn’t share'); toast(`Invitation sent to @${data} again`); await loadRecipients(id); draw(); });
    r.querySelectorAll('[data-unshare]').forEach(b => b.onclick = async () => { const { error } = await sb.rpc('unshare_split', { p_split: id, p_username: b.dataset.unshare }); if (error) return toast('Couldn’t update sharing'); await loadRecipients(id); draw(); });
    r.querySelector('#sh-on')?.addEventListener('click', async () => { sp.shareToken = uuid(); touchSplit(sp, 0); await flushNow('sp:' + id); draw(); soft(); });
    r.querySelector('#sh-off')?.addEventListener('click', async () => { sp.shareToken = null; touchSplit(sp, 0); await flushNow('sp:' + id); draw(); soft(); toast('Link turned off'); });
    r.querySelector('#sh-copy')?.addEventListener('click', async () => { const i = r.querySelector('#sh-link'); try { await navigator.clipboard.writeText(i.value); toast('Link copied'); } catch { i.select(); } });
    r.querySelector('#sh-native')?.addEventListener('click', () => navigator.share({ title: sp.name, text: `My training split: ${sp.name}`, url: link }).catch(() => {}));
  };
  openSheet('', null); draw();
  if (!S.recipients.has(id)) { await loadRecipients(id); if (!$('#sheet').hidden) draw(); }
}
function copySplit(src, from) {
  if (!splitRoom()) return;
  const days = cleanDays(src.days).map(d => ({ ...d, id: sid(), exercises: d.exercises.map(x => { const e = ensureExercise({ ...x, exId: null }); if (e.archived) { e.archived = false; queue('x:' + e.id, 0); } return { ...x, id: sid(), exId: e.id, name: e.name, muscle: e.muscle, kind: e.kind }; }) }));
  const sp = { id: uuid(), name: String(src.name || 'Shared split').slice(0, 60), description: String(src.description || '').slice(0, 1000), days, shareToken: null, copiedFrom: from ? ('@' + from).slice(0, 40) : null, updatedAt: Date.now() };
  S.splits.set(sp.id, sp); queue('sp:' + sp.id, 0); go('split', sp.id, { replace: S.view === 'public' }); toast('Saved to your splits. Exercises you didn’t have were added to your list.');
}

/* ================= export / import ================= */
/* in the bundled Android app the WebView can't download: the file goes through the share sheet instead */
function download(name, data, type) {
  if (bundled()) return nativeSave(name, data, type.replace(/;.*$/, '')).then(r => r !== false, () => { toast('Couldn’t save the file. Try again.'); return false; });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function exportData(fmt) {
  /* local dates and times: the day you trained, as your clock showed it (toISOString would give UTC) */
  const local = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }, stamp = local(Date.now());
  if (fmt === 'csv') {
    /* one row per set, oldest first: the session (its split and day, whether it was a deload, how long it took), the
       set (warm-ups as W1, W2…, reps in reserve, its record if it set one) and, for cardio, time, distance (km, or mi
       with lb), heart rate, calories and effort. A session's notes go on its first row */
    const du = unit() === 'lb' ? 'mi' : 'km', dist = m => m > 0 ? fmtDist(m, du) : '';
    const rows = [csvHead(unit(), du)];
    for (const s of [...sorted()].reverse()) {
      const gm = new Map(); for (const g of groupsOf(s)) for (const x of g.m) gm.set(x.st.id, g.type);
      const sp = splitOf(s.splitId);
      const base = [`${local(s.startedAt)} ${fmtTime(s.startedAt).replace('.', ':')}`, sessName(s), sp ? sp.name : '',
        sp && s.splitDay != null ? dayLabel(sp.days, s.splitDay) : '', s.deload ? 'yes' : 'no', s.endedAt ? Math.round((s.endedAt - s.startedAt) / 6e4) : ''];
      let noted = false; const note = () => { if (noted) return ''; noted = true; return s.notes || ''; };
      for (const it of s.items) {
        const ex = exOf(it.exId), tags = itemTags(it).join('; '), who = [ex?.name || '', isCardio(ex) ? 'Cardio' : ex?.muscle || ''];
        (it.wu || []).forEach((st, i) => { if (+st.r > 0) rows.push([...base, ...who, 'warm-up', 'W' + (i + 1), fmtW(+st.w || 0), st.r, '', '', '', '', '', '', '', '', '', '', tags, note()]); });
        it.sets.forEach((st, i) => {
          if (isCardio(ex)) { if (+st.t > 0) rows.push([...base, ...who, 'cardio', i + 1, '', '', '', '', st.e ? effortInt(st.e) : '', '', '', Math.round(st.t / 6) / 10, dist(st.d), st.hr ?? '', st.kc ?? '', st.e ?? '', tags, note()]); return; }
          if (!(+st.r > 0)) return;
          const pr = S.A.rec.bySet.get(st.id);
          rows.push([...base, ...who, 'working', i + 1, fmtW(+st.w || 0), st.r, st.rir == null ? '' : st.rir >= 4 ? '4+' : st.rir, fmtW(e1rm(loadOf(st, ex), st.r)),
            Math.round(S.A.set.get(st.id) || 0), pr ? PR_LABEL[pr.kind] : '', gm.get(st.id) || '', '', '', '', '', '', tags, note()]);
        });
      }
    }
    return download(`synergym-${stamp}.csv`, csvText(rows), 'text/csv');
  }
  /* the full backup: everything Import restores (see src/lib/exporter.js) */
  return download(`synergym-${stamp}.json`, JSON.stringify(backupJSON({ profile: S.profile, library: S.library, sessions: sorted(), splits: [...S.splits.values()] }), null, 1), 'application/json');
}
$('#imp').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 20e6) return toast('That file is too large');
  let d = null; try { d = parseImport(JSON.parse(await f.text()), S.profile.bw); } catch {}
  if (!d) return toast('That file isn’t a valid Synergym export');
  if (d.error) return openSheet(`<div class="sh-h"><h3>Can’t import this file</h3>${xBtn()}</div><p class="muted">${esc(d.error)}</p><div class="btns"><button class="btn" data-act="close">OK</button></div>`);
  const now = [plural(S.sessions.size, 'session'), plural(S.library.length, 'exercise'), plural(S.splits.size, 'split')];
  const incoming = [plural(d.sessions.length, 'session'), plural(d.library.length, 'exercise'), plural(d.splits.length, 'split')];
  openSheet(`<div class="sh-h"><h3>Replace all your data?</h3>${xBtn()}</div>
  <div class="imp-warn"><b>This overwrites everything ${S.local ? 'on this phone' : 'in your account'}.</b> Your current ${now.join(', ')} will be permanently deleted and replaced by the file. This can’t be undone.</div>
  <p class="muted" style="margin-top:12px">The file${d.exportedAt ? ` from ${esc(fmtDate(d.exportedAt))}` : ''} has ${incoming.join(', ')}. Your username and login stay the same. Splits you had shared by link stop working.</p>
  <div class="btns" style="flex-wrap:wrap"><button class="btn line" id="imp-backup" style="margin-right:auto">Export current data first</button><button class="btn ghost" data-act="close">Cancel</button><button class="btn danger" id="imp-go">Replace my data</button></div>`, r => {
    r.querySelector('#imp-backup').onclick = () => { exportData('json'); toast('Saved a copy of your current data'); };
    r.querySelector('#imp-go').onclick = async ev => {
      const btn = ev.currentTarget; btn.disabled = true; btn.textContent = 'Replacing…';
      flushAll(); for (const end = Date.now() + 8000; (OB.pending.size || OB.inflight.size) && Date.now() < end;) await sleep(150);
      if (OB.pending.size || OB.inflight.size) { btn.disabled = false; btn.textContent = 'Replace my data'; return toast('Some changes are still saving. Connect and try again.'); }
      if (S.local) {
        /* offline: replace what's on the phone, and remember every change so going online uploads it */
        const keys = [...S.sessions.keys()].map(k => 's:' + k).concat(S.library.map(e => 'x:' + e.id), [...S.splits.keys()].map(k => 'sp:' + k), d.sessions.map(x => 's:' + x.id), d.library.map(x => 'x:' + x.id), d.splits.map(x => 'sp:' + x.id), ['p']);
        /* the phone keeps its username; in Synergym Offline that is also the name in the greeting */
        const prof = d.profile ? { ...d.profile, username: S.profile.username, onboarded: true, name: OFFLINE ? S.profile.username || S.profile.name : d.profile.name || S.profile.name } : S.profile;
        try { await ldb.replaceAll({ profile: clone(prof), exercises: clone(d.library), sessions: clone(d.sessions), splits: clone(d.splits), dirty: [...new Set([...LDIRTY, ...keys])] }); }
        catch { btn.disabled = false; btn.textContent = 'Replace my data'; return toast('Import failed. Nothing was changed.'); }
        closeSheet(); await loadLocal(); if (S.profile.theme) applyTheme(S.profile.theme);
        render(false); return toast(`Imported ${incoming.join(', ')}`);
      }
      const payload = { library: d.library.map(exToDb), sessions: d.sessions.map(sessToDb), splits: d.splits.map(splitToDb), profile: d.profile ? (({ onboarded, ...rest }) => rest)(profToDb(d.profile)) : null };
      const { error } = await sb.rpc('import_replace', { p: payload });
      if (error) { console.error(error); btn.disabled = false; btn.textContent = 'Replace my data'; return toast('Import failed. Nothing was changed.'); }
      closeSheet();
      try { await loadAll(); } catch (er) { console.error(er); }
      if (S.profile.theme) applyTheme(S.profile.theme);
      render(false); toast(`Imported ${incoming.join(', ')}`);
    };
  });
});

/* ================= account ================= */
async function signOut() {
  if (S.local) return toast('You’re using Synergym offline. Go online in Settings to use an account.');
  flushAll(); const t0 = Date.now();
  while ((OB.pending.size || OB.inflight.size) && Date.now() - t0 < 5000) await sleep(150);
  if (OB.pending.size && !confirmLeave) { confirmLeave = true; return toast('Some changes haven’t saved yet. They’ll sync when you sign back in. Tap Sign out again to leave.'); }
  confirmLeave = false;
  await sb.auth.signOut();
}
let confirmLeave = false;
function deleteAccount() {
  if (S.local) return deleteLocalSheet();
  openSheet(`<div class="sh-h"><h3>Delete your account?</h3>${xBtn()}</div>
  <p class="muted">This permanently deletes your sessions, exercises, splits and shares. Export your data first if you want a copy. Type DELETE to confirm.</p>
  <div class="form" style="margin-top:14px"><input class="field" id="del-c" autocomplete="off" placeholder="DELETE"></div>
  <div class="btns"><button class="btn danger" id="del-go">Delete account</button></div>`, r => {
    r.querySelector('#del-go').onclick = async () => {
      if (r.querySelector('#del-c').value.trim() !== 'DELETE') return toast('Type DELETE to confirm');
      const { error } = await sb.rpc('delete_account'); if (error) return toast('Couldn’t delete the account. Try again.');
      OB.pending.clear(); persistOutbox(); closeSheet(); await sb.auth.signOut(); toast('Account deleted');
    };
  });
}
/* Synergym Offline: the username is the one name the app knows you by (it is also the greeting's), kept on the phone */
const UNAME_HINT = '3 to 20 letters, numbers and underscores. You can change it later in Settings.';
const unameIssue = v => !v ? 'Pick a username to start.' : /^[A-Za-z0-9_]{3,20}$/.test(v) ? '' : 'Use 3 to 20 letters, numbers or underscores, with no spaces.';
function localUsername() {
  openSheet(`<div class="sh-h"><h3>Change username</h3>${xBtn()}</div>
  <div class="form"><label>Username<input class="field" id="un" value="${esc(S.profile.username || S.profile.name || '')}" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20"></label><p class="muted" style="font-size:12px">3 to 20 letters, numbers and underscores. It’s the name in your greeting too.</p></div>
  <div class="btns"><button class="btn" id="un-save">Save</button></div>`, r => {
    r.querySelector('#un-save').onclick = () => {
      const v = r.querySelector('#un').value.trim(), bad = unameIssue(v); if (bad) return toast(bad);
      S.profile.username = v; S.profile.name = v; queue('p', 0); closeSheet(); render(false); toast('Username saved');
    };
  });
}
/* Back up now: the full JSON export, and the day it was last saved (kept on this phone, not in the data) */
const BACKUP_KEY = 'sg-backup-at';
const lastBackup = () => { try { return +localStorage.getItem(BACKUP_KEY) || 0; } catch { return 0; } };
const backupWhen = t => { if (!t) return 'never'; const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : fmtDate(t); };
const backupText = () => `Last backup: ${backupWhen(lastBackup())}. Saves a file you can keep anywhere`;
async function backupNow() {
  if ((await exportData('json')) === false) return;
  try { localStorage.setItem(BACKUP_KEY, String(Date.now())); } catch {}
  render(false);
}
function changeUsername(intro = false) {
  if (OFFLINE) return localUsername();
  if (S.local) return toast('Go online to pick a username');
  openSheet(`<div class="sh-h"><h3>${intro ? 'Pick a username' : 'Change username'}</h3>${xBtn()}</div>${intro ? '<p class="muted" style="margin-bottom:12px">You’re online. A username lets other lifters share splits with you. You can do this later in Settings.</p>' : ''}
  <div class="form"><label>New username<input class="field" id="un" value="${esc(S.profile.username)}" autocapitalize="none" spellcheck="false" maxlength="20"></label><p class="muted" style="font-size:12px">Splits already shared with you stay. People will need the new name to share with you.</p></div>
  <div class="btns"><button class="btn" id="un-save">Save</button></div>`, r => {
    r.querySelector('#un-save').onclick = async () => { if (await setUsername(r.querySelector('#un').value)) { closeSheet(); render(false); toast('Username updated'); } };
  });
}

/* what a tab opens: the Logbook on Calendar or List, whichever was used last */
const tabView = el => el.dataset.v === 'history' ? lbMode() : el.dataset.v;
/* a tab held down (phone): what you most likely want from it, a step sooner, the likeliest line last, nearest the thumb
   (holdmenu.js) */
const hmLine = (name, { icon = '', left = '', right = '', hint = '' } = {}) => `${left || (icon ? `<span class="hm-g">${icon}</span>` : '')}<span class="hm-t">${esc(name)}</span>${right}${hint ? `<small>${esc(hint)}</small>` : ''}`;
function tabItems(el) {
  const v = el.dataset.v, a = activeSession(), out = [], add = (name, o, fn) => out.push({ html: hmLine(name, o), fn, main: o.main });
  if (v === 'today') {
    const nx = nextSplitDay(), rest = isRestToday(), y = dayStart(dayKey(dayStart(dayKey(Date.now())) - 36e5));
    add('Edit widgets', { icon: ICON.blank }, () => editHome());
    if (!a) add(rest ? 'Undo rest day' : 'Rest today', { icon: ICON.moon }, () => setRestToday(!rest));
    if (!sessOn(dayKey(y)).length) add('Log yesterday', { icon: ICON.pen, hint: dayName(y) }, () => logPastDay(dayKey(y)));
    if (a) add('Resume session', { icon: ICON.play, hint: a.name, main: true }, () => go('session', a.id));
    else if (nx && !rest) add(`Start ${nx.sp.days[nx.i].type || dayLabel(nx.sp.days, nx.i)}`, { icon: ICON.play, hint: nx.sp.name, main: true }, () => startFromSplit(nx.sp.id, nx.i));
  } else if (v === 'splits') {
    const nx = nextSplitDay();
    if (S.splits.size < SPLIT_MAX) add('New split', { icon: ICON.plus }, () => ACT['new-split'](el));
    /* its days as dots, the one up next drawn long */
    for (const sp of [...S.splits.values()].sort((p, q) => (nx && q.id === nx.sp.id) - (nx && p.id === nx.sp.id) || q.updatedAt - p.updatedAt).slice(0, 4).reverse())
      add(sp.name, { right: `<span class="hm-pips" role="img" aria-label="${plural(sp.days.length, 'day')}">${sp.days.slice(0, 8).map((_, i) => `<i class="${nx && nx.sp.id === sp.id && nx.i === i ? 'up' : ''}"></i>`).join('')}</span>` }, () => go('split', sp.id));
  } else if (v === 'exercises') {
    const seen = new Set();
    for (const s of sorted()) { for (const it of s.items) if (exOf(it.exId) && it.sets.some(setLogged)) seen.add(it.exId); if (seen.size > 2) break; }
    add('New exercise', { icon: ICON.plus }, () => newExercise());
    add('Search', { icon: SEARCH_ICON.replace(' q-ico', '') }, () => { if (S.view !== 'exercises') go('exercises'); scrollTo(0, 0); $('#view [data-f="exq"]')?.focus({ preventScroll: true }); });
    for (const id of [...seen].slice(0, 3).reverse()) { const x = exOf(id), e = S.A.ex.get(id), orm = isCardio(x) ? 0 : oneRmOf(id);
      add(x.name, { right: orm ? W.spark(e.pts.slice(-8).map(q => q.v)) : '', hint: orm ? fmtW(roundW(orm)) : '' }, () => go('exercise', id)); }
  } else if (v === 'history') {
    const cal = lbMode() === 'logbook';
    add(cal ? 'List' : 'Calendar', { icon: cal ? ICON.hist : ICON.today }, () => go(cal ? 'history' : 'logbook'));
    for (const s of sorted().filter(s => s.endedAt).slice(0, 3).reverse()) { const d = new Date(s.startedAt);
      add(s.name || 'Session', { left: `<span class="hm-day">${dayName(s.startedAt).slice(0, 3)}<b>${d.getDate()}</b></span>`, right: W.meter(S.A.sess.get(s.id)?.int || 0) }, () => { S.lbCtx = s.id; go('session', s.id); }); }
  } else {
    const other = unit() === 'kg' ? 'lb' : 'kg', cur = THEMES.find(t => t.id === hmTheme.like(themePref()));
    add('Export a backup', { icon: ICON.share }, () => exportData('json'));
    add('All themes', { icon: ICON.sun, hint: String(THEMES.length) }, () => openThemes(el));
    add('Units', { icon: ICON.plate, hint: unit() }, () => { ACT['d-set']({ dataset: { k: 'unit', v: other } }); toast(`Weights are in ${other} now`); });
    const ids = ['light', 'dark', 'lotus', 'nord', 'kanagawa']; if (!ids.includes(cur.id)) { ids.pop(); ids.unshift(cur.id); }
    out.push({ themes: ids.map(id => THEMES.find(t => t.id === id)) });
  }
  return out;
}
/* trying a theme on from the dock: the app wears it while the finger is on it, and it is saved where the finger lifts */
const hmTheme = {
  now: themePref, like: id => id === 'auto' ? (isDark() ? 'dark' : 'light') : id,
  wear: id => { const h = document.documentElement; h.classList.add('th-now'); applyTheme(id); void h.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => h.classList.remove('th-now'))); },
  keep: id => { S.profile.theme = id; queue('p', 300); cue('theme'); render(false); }
};

/* ================= event wiring ================= */
const ACT = {
  /* the Logbook tab opens on Calendar or List, whichever was used last */
  /* the tab you're already on, tapped again: back to the top of its page, smoothly; at the top already, it stays (the
     page used to come in all over again) */
  nav: el => { const tab = el.classList.contains('nav-i'), on = tab && el.classList.contains('on');
    if (on && scrollY > 0) return scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (on && tabView(el) === S.view) return; go(tab ? tabView(el) : el.dataset.v); },
  'lb-mode': el => { const v = el.dataset.v; if (S.view !== v) { buzz(6); go(v, null, { replace: true }); } },
  'goal-new': el => goalSheet(el.dataset.id || null),
  'coach-switch': () => { S.profile.coachOn = !coachOn(); queue('p', 0); render(false); toast(coachOn() ? 'Coach on. Its card is back on Home.' : 'Coach off. Switch it back on in Settings any time.'); },
  'coach-close': () => back(),
  /* the Coach's popups */
  'co-see': () => { const nx = nextSplitDay(); if (nx) openSheet(coachTargets(coach(), nx, xBtn())); },
  'co-goal': el => goalPop(el.dataset.id),
  'co-rest': restPop,
  'co-light': lightPop,
  'co-fit': fitPop,
  'goal-hit': el => { const id = el.dataset.id; closeSheet(); goalHit(id); },
  /* a day's square on the heat map: that day, in the Logbook */
  'lb-day': el => { const t = +el.dataset.t; if (!(t > 0)) return; S.lb = { m: monthOf(t), k: dayKey(t) }; go('logbook'); },
  'next-day': () => nextMenu(),
  'ts-split': el => go('split', el.dataset.id),
  'goal-menu': el => goalMenu(el.dataset.id),
  'auth-mode': el => { S.authMode = el.dataset.m; S.authMsg = null; S.authSwap = true; render(false); },
  signout: signOut,
  'retry-load': () => OFFLINE && !readMode() ? startOfflineNew() : S.local ? startLocal() : startApp(),
  tour: () => openTour(),
  'guide-dev': el => { S.guideDev = el.dataset.v; render(false); },
  'guide-jump': el => { const d = $('#g-' + el.dataset.id); if (!d) return; d.open = true; d.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); },
  'go-local-new': () => startOfflineNew(),
  'go-offline': () => goOfflineSheet(),
  'go-online': () => goOnline(),
  'backup': () => backupNow(),
  'sync-cancel': () => { S.syncFlow = false; S.authMsg = null; try { sb.auth.stopAutoRefresh(); } catch {} render(true); },
  'leave-local': () => confirmSheet('Use an account instead?', 'This removes the offline profile on this phone. You can create an account or log in next.', 'Continue', () => leaveLocal()),
  'delete-local': () => deleteLocalSheet(),
  start: el => startSession(!!el && el.dataset.force === '1'),
  'start-menu': el => atButton(el, () => startMenu()),
  'tier-at': el => tierAt(+el.dataset.t),
  'hf-open': () => { if (!S.hf.open) { S.hf.open = true; hfRefresh(); } },
  'hf-toggle': () => { S.hf.open = !S.hf.open; hfRefresh(); },
  'hf-pick': el => hfSheet(el.dataset.k),
  'hf-clear': () => { S.hf = { ...HF0(), open: true }; hfRefresh(); },
  'open-today': el => { closeSheet(); go('session', el.dataset.id); },
  'start-day': el => startFromSplit(el.dataset.sp, +el.dataset.day),
  'cal-split': el => calSheet(el.dataset.id),
  resume: el => go('session', el.dataset.id || activeSession()?.id),
  /* the Logbook's List is the Logbook: a session opened from it can be changed, as from its Calendar */
  open: el => { if (S.view === 'history') S.lbCtx = el.dataset.id; go('session', el.dataset.id); },
  'wk-day': el => { S.lbCtx = el.dataset.s; go('session', el.dataset.s); },
  back,
  repeat: el => repeatSession(el.dataset.id),
  'day-same': el => { const sp = curSplit(), i = +el.dataset.day, d = sp && sp.days[i]; if (!d || i === 0) return; d.same = !d.same; touchSplit(sp, 300); render(false); toast(d.same ? `Now the ${dayLabel(sp.days, i).replace(/^Day \d+ · /, '')} of ${dayLabel(sp.days, i - 1).replace(/ · .*$/, '')}` : 'Now its own day'); },
  'add-ex': el => { if (!S.link) atButton(el, () => openPicker('session')); },
  'new-ex': () => newExercise({ name: S.exq.trim() }),
  'edit-ex': el => editExercise(el.dataset.id),
  'edit-orm': el => editOneRm(el.dataset.id),
  'edit-muscles': editMuscles,
  'open-ex': el => { if (!S.link) go('exercise', el.dataset.id); },
  'exm': el => pickMuscle(el.dataset.m),
  'map': (el, e) => { const m = bodyAt(el, e.clientX, e.clientY); if (m || S.exm) pickMuscle(m === S.exm ? '' : m || ''); },
  'toggle-arch': () => { S.showArchived = !S.showArchived; flowIn($('#view'), () => { $('#exlist').innerHTML = exList(); }); },
  'lib-menu': () => menuSheet('Exercise list', [
    { label: 'Edit muscle groups', hint: 'add, rename, remove', fn: editMuscles },
    { label: 'Restore default list', hint: 'adds back removed defaults', fn: async () => { if (S.local) return restoreDefaultsLocal(); const { data, error } = await sb.rpc('restore_default_exercises'); if (error) return toast('Couldn’t restore. Try again.'); await reloadLibrary(); toast(data ? `Restored ${plural(data, 'exercise')}` : 'Your default list is complete'); } },
    { label: S.showArchived ? 'Hide removed exercises' : 'Show removed exercises', fn: () => { S.showArchived = !S.showArchived; render(false); } }
  ]),
  'pk-m': el => { S.pk.m = el.dataset.m; pickerList(); },
  'pk-clear': () => { const q = $('#pkq'); q.value = S.pk.q = ''; pickerList(); q.focus(); },
  'pk-pick': el => picked(exOf(el.dataset.id)),
  'pk-cardio': el => { const ex = ensureCardio(el.dataset.k); if (ex) picked(ex); },
  'c-m': el => cardioMetric(el.dataset.item, el.dataset.k),
  /* effort: tap a step; tapping the one set clears it */
  'c-eff': el => { const s = cur(), x = s && findSet(s, el.dataset.set); if (!x) return; const v = +el.dataset.v; x.st.e = x.st.e === v ? null : v; queue('s:' + s.id, 300); buzz(8); render(false); },
  'pk-new': () => { const q = S.pk.q.trim(), pk = { ...S.pk }; closeSheet(); newExercise({ name: q, muscle: pk.m || (pk.mode === 'replace' || pk.mode === 'sp-replace' ? (pk.cardio ? 'Cardio' : pk.muscle) : '') }, ex => { S.pk = pk; picked(ex); if (pk.mode === 'split') openPicker('split', { split: pk.split, day: pk.day }); }); },
  'add-set': el => addSet(el.dataset.item),
  /* the live session: an exercise opened, a set taken into the panel, on to the next one, the panel lowered or raised,
     a number stepped, its note */
  'lv-open': el => { if (LG?.settling()) return; buzz(6); lvOpenItem(el.dataset.item); },
  'lv-set': el => { const s = cur(), f = s && findSet(s, el.dataset.set); if (f) { buzz(6); lvPick(s, f); } },
  'lv-next': () => { const s = cur(), v = S.lv; if (!liveOn(s) || !v || performance.now() - v.at < 380) return; const rest = restingIn(s); v.at = 0; if (v.peek && rest) { v.peek = false; v.see = true; const n = lvNext(s); v.item = n ? n.it.id : null; v.set = n ? n.st.id : null; return render(false); }
    if (rest) { S.rest = null; saveRest(); } S.rirAsk = null; Object.assign(v, { peek: false, after: null }); lvGo(s); },
  'lv-low': () => { if (S.lv) { S.lv.low = !S.lv.low; S.lv.see = !S.lv.low; buzz(6); render(false); } },
  'lv-adj': el => lvAdj(el),
  'sess-note': () => sessNote(),
  'add-drop': el => addDrop(el.dataset.set),
  done: el => toggleDone(el.dataset.set),
  'h-more': () => { hShown += H_PAGE; drawHList(); },
  'set-menu': el => setMenu(el.dataset.set),
  'add-wu': el => addWarmups(el.dataset.item),
  'sus-keep': el => { const s = cur(), f = s && findSet(s, el.dataset.set); if (!f || locked(s)) return; f.st.ok = true; queue('s:' + s.id, 300); buzz(8); render(false); toast('Kept as it is'); },
  'sus-fix': el => { const s = cur(), f = s && findSet(s, el.dataset.set); if (!f || locked(s)) return; const k = el.dataset.k === 'w' ? 'w' : 'r', was = f.st[k], v = +el.dataset.v;
    f.st[k] = v; queue('s:' + s.id, 300); buzz(8); render(false);
    toast(`Changed to ${k === 'r' ? `${v} reps` : `${fmtW(v)} ${unit()}`}`, { label: 'Undo', fn: () => { const g = findSet(cur(), f.st.id); if (!g) return; g.st[k] = was; queue('s:' + cur().id, 300); render(false); } }); },
  'sus-edit': () => { const s = cur(); if (!s || !locked(s)) return; startEdit(); },
  'sus-open': el => editFromRow(el.dataset.id),
  rir: el => { const s = cur(), f = s && findSet(s, el.dataset.set); if (!f || f.wu || locked(s)) return; const v = +el.dataset.v;
    f.st.rir = f.st.rir === v ? null : v; if (f.st.rir == null) delete f.st.rir; S.rirAsk = null; S.rirTip = f.st.rir != null ? f.st.id : null; queue('s:' + s.id, 300); buzz(8); render(false); },
  'rir-skip': () => { S.rirAsk = null; render(false); },
  'tags': el => tagsSheet(el.dataset.id, el.dataset.item || null, { add: el.dataset.add || null }),
  'ex-note': el => noteSheet(el.dataset.id),
  'ex-lb': el => { const v = el.dataset.v; S.exLabel = S.exLabel && S.exLabel.id === el.dataset.id && sameName(S.exLabel.v, v) ? null : { id: el.dataset.id, v }; render(false); },
  'sugg-use': el => useSuggestion(el.dataset.item),
  plates: el => { const s = cur(), it = s && s.items.find(x => x.id === el.dataset.item); const st = it && [...it.sets].reverse().find(x => (x.w ?? x.pw) > 0); plateSheet(st ? st.w ?? st.pw : (el.dataset.w ? +el.dataset.w : null)); },
  'bw-del': el => { S.profile.bwLog = unlogBw(S.profile.bwLog, el.dataset.d); const l = S.profile.bwLog; if (l.length) S.profile.bw = l[l.length - 1].kg; queue('p', 300); render(false); },
  'item-menu': el => itemMenu(el.dataset.item),
  /* the session's menu drops from its ⋯; asking to discard from it turns the same panel into the question */
  'sess-menu': el => atButton(el, sessMenu, true),
  'row-del': el => { SW && SW.close(false); askDelete(el.dataset.id); },
  'row-edit': el => { SW && SW.close(false); editFromRow(el.dataset.id); },
  'sess-edit': startEdit,
  'edit-save': saveEditSheet,
  'edit-save-update': () => { closeSheet(); saveEdit('update'); },
  'edit-save-new': () => { closeSheet(); saveEdit('new'); },
  'edit-discard': discardEdit,
  'lb-m': el => lbMove(+el.dataset.d),
  'lb-jump': () => { const L = lbState(); monthSheet({ cur: L.m, onPick: t => lbJump(t ?? monthOf(Date.now())) }); },
  'hf-month': () => { const f = S.hf, m = hfMonth(f); monthSheet({ cur: m, reset: 'Any time', onPick: t => { Object.assign(f, t ? { from: t, to: nextMonth(t), range: null } : { from: null, to: null, range: null }); hfRefresh(); } }); },
  'c-end': () => monthSheet({ title: 'Show weeks ending in', cur: S.cEnd, reset: 'Now', onPick: t => { S.cEnd = t && t !== monthOf(Date.now()) ? t : null; render(false); } }),
  'lb-pick': el => { const k = el.dataset.k; if ([...S.sessions.values()].some(s => dayKey(s.startedAt) === k)) lbPick(k); else lbMenu(k); },
  'lb-open': el => { S.lbCtx = el.dataset.id; go('session', el.dataset.id); },
  'lb-log': el => logPastDay(el.dataset.k),
  'lb-relog': el => logPastDay(el.dataset.k, el.dataset.id),
  'lb-rerest': el => lbReRest(el.dataset.k),
  'lb-rest': el => { const k = el.dataset.k, on = el.dataset.on === '1'; closeSheet(); setRestDay(k, on); lbRefresh(); toast(on ? 'Marked as a rest day' : 'Rest day removed'); },
  finish,
  'link-toggle': () => { S.link = new Set(); render(false); toast('Tap the sets you want to link'); },
  'link-cancel': () => { S.link = null; render(false); },
  'link-pick': el => { const id = el.dataset.set; S.link.has(id) ? S.link.delete(id) : S.link.add(id); render(false); },
  'link-do': () => { const s = cur(); if (!s || !S.link || S.link.size < 2) return; const g = sid(); for (const it of s.items) for (const st of it.sets) if (S.link.has(st.id)) st.g = g; cleanGroups(s);
    const t = previewGroup(s, [...S.link]).type; S.link = null; queue('s:' + s.id, 0); render(false); toast(t + ' linked'); },
  unlink: el => { const s = cur(); if (!s) return; for (const it of s.items) for (const st of it.sets) if (st.g === el.dataset.g) st.g = null; queue('s:' + s.id, 300); render(false); },
  /* −15 and +15 in the panel (hold to keep going): down to nothing, which ends the rest, up to 10 minutes */
  'rest-add': (el, e) => {
    const r = S.rest; if (!r) return false;
    const d = +el.dataset.d, left = Math.max(0, (r.end - Date.now()) / 1000), n = Math.min(600, Math.max(0, left + d));
    if (n === left) { buzz([12, 40, 12]); return false; }
    buzz(e ? 8 : 6); restLeft(n); return n > 0 && n < 600;
  },
  /* the rest stops there and then, and the next set is in hand */
  'rest-cancel': () => { const s = cur(), v = S.lv; closeRestPick(); if (!S.rest) return; restOff(); S.rirAsk = null; buzz(8, 'off'); if (!liveOn(s) || !v) return render(false); v.at = 0; Object.assign(v, { peek: false, after: null }); lvGo(s); },
  /* the theme popup: every theme with its colours, the one in use in view */
  'th-pop': el => openThemes(el),
  'thx-close': () => closeThemes(),
  /* a deload is per session: the switch makes this session one (lighter targets, and marked), or back */
  'deload-tog': el => { const s = S.sessions.get(el.dataset.id); if (!s) return; if (s.deload) delete s.deload; else s.deload = true;
    queue('s:' + s.id, 0); buzz(); render(false); toast(s.deload ? 'Deload session: targets about 10% lighter, half the sets' : 'Back to full targets'); },
  'band-dismiss': el => { BAND_OFF.add(el.dataset.id); render(false); },
  /* the timer button in the panel (held: openRestPick): it starts a rest, or shows the one that's running */
  'rest-fab': el => {
    if (RP) return closeRestPick();
    const s = cur(), v = S.lv; if (!liveOn(s)) return;
    if (!restingIn(s)) { const a = S.lastTick && findSet(s, S.lastTick); startRest(s); if (a && a.it.sets.at(-1) !== a.st) v.after = null; }
    if (v) { v.peek = false; v.see = true; } buzz(10); render(false);
  },
  'rest-len': el => { if (RP) return closeRestPick(); openRestPick(el); },
  'rest-pick': el => { const s = cur(); closeRestPick(); if (!s || s.endedAt) return; startRest(s, +el.dataset.s); if (S.lv) S.lv.peek = false; render(false); $('.lv-ring')?.focus({ preventScroll: true }); },
  'new-split': () => splitRoom() && menuSheet('New split', [{ label: 'Blank split', hint: '3 empty days', fn: newSplit }, ...TEMPLATES.map(t => ({ label: t.name, hint: plural(t.days, 'day') + ' a week', fn: () => { const sp = splitFromTemplate(t); go('split', sp.id); toast('Template added. Make it yours.'); } }))]),
  'open-split': el => go('split', el.dataset.id),
  'sw-dot': el => { buzz(6); swGo(el.parentElement.previousElementSibling, +el.dataset.k); },
  'sn-edit': el => { const id = el.dataset.sp, i = +el.dataset.day; S.spAt = { id, i }; go('split', id); requestAnimationFrame(() => { if (S.view === 'split') spGo(i, false); }); },
  'sn-next': el => { const id = el.dataset.sp, i = +el.dataset.day; S.profile.nextDay = { sp: id, i, at: Date.now() }; queue('p', 200); render(false); toast(`Up next: ${S.splits.get(id)?.days[i]?.type || dayLabel(S.splits.get(id)?.days, i)}`); },
  'sn-usual': () => { S.profile.nextDay = null; queue('p', 200); render(false); toast('Following your split’s order'); },
  'sn-main': el => mainSplit(el.dataset.id),
  'tpl-use': el => { const t = TEMPLATES.find(x => x.id === el.dataset.id); if (!t || !splitRoom()) return; const sp = splitFromTemplate(t); go('split', sp.id); toast('Template added. Make it yours.'); },
  'open-shared': el => go('shared', el.dataset.id),
  'split-menu': el => splitMenu(el.dataset.id),
  'share-split': el => shareSheet(el.dataset.id),
  'days-step': el => { const sp = curSplit(); if (!sp) return; const d = +el.dataset.d;
    if (d > 0) { if (sp.days.length >= 14) return toast('A split can have up to 14 days'); sp.days.push({ id: sid(), type: '', rest: false, exercises: [] }); touchSplit(sp, 300); render(false); spGo(sp.days.length - 1); }
    else { if (sp.days.length <= 1) return; const last = sp.days[sp.days.length - 1]; const rm = () => { sp.days.pop(); touchSplit(sp, 300); render(false); };
      if (last.exercises.length) confirmSheet(`Remove ${dayLabel(sp.days, sp.days.length - 1)}?`, `Its ${plural(last.exercises.length, 'exercise')} will be removed from the plan.`, 'Remove day', rm); else rm(); } },
  'dtype-pick': el => { const sp = curSplit(), d = sp && sp.days[+el.dataset.day]; if (!d) return; d.type = el.dataset.t; d.rest = el.dataset.t === 'Rest'; touchSplit(sp, 300); render(false); },
  'day-rest': el => { const sp = curSplit(), d = sp && sp.days[+el.dataset.day]; if (!d) return; d.rest = true; if (!d.type || DAY_TYPES.includes(d.type)) d.type = 'Rest'; touchSplit(sp, 300); render(false); },
  'sp-day': el => { buzz(6); spGo(+el.dataset.day); },
  'day-menu': el => dayMenu(+el.dataset.day),
  'day-train': el => { const sp = curSplit(), d = sp && sp.days[+el.dataset.day]; if (!d) return; d.rest = false; if (/^rest$/i.test(d.type)) d.type = ''; touchSplit(sp, 300); render(false); },
  'dex-add': el => openPicker('split', { split: S.arg, day: +el.dataset.day }),
  'sp-link': el => { S.spLink = { day: +el.dataset.day, sel: new Set() }; render(false); },
  'sp-link-cancel': () => { S.spLink = null; render(false); },
  'day-move': el => moveDay(+el.dataset.day, +el.dataset.d),
  'sp-link-pick': el => { const L = S.spLink; if (!L) return; const j = +el.dataset.x; L.sel.has(j) ? L.sel.delete(j) : L.sel.add(j); buzz(6); render(false); },
  'sp-link-do': () => { const sp = curSplit(), L = S.spLink, d = sp && L && sp.days[L.day]; if (!d || !L.sel.size) return; const g = sid(), t = spLinkType(L.sel.size);
    const old = new Map(); for (const j of L.sel) { const og = d.exercises[j]?.g; if (og && !old.has(og)) old.set(og, d.exercises.filter(y => y.g === og).length); }
    for (const j of L.sel) if (d.exercises[j]) d.exercises[j].g = g;
    for (const [og, n] of old) tidySplitGroups(d, og, n);
    S.spLink = null; touchSplit(sp, 300); render(false); toast(t + ' linked'); },
  'sp-unlink': el => { const sp = curSplit(), d = sp && sp.days[+el.dataset.day]; if (!d) return; for (const x of d.exercises) if (x.g === el.dataset.g) x.g = null; touchSplit(sp, 300); render(false); toast('Unlinked'); },
  'split-del': el => { const sp = S.splits.get(el.dataset.id); if (sp) confirmSheet(`Delete ${sp.name}?`, 'The plan is deleted and stops being shared. Sessions you logged with it stay in your history, under its name.', 'Delete', () => deleteSplit(sp.id, () => { closeSheet(); render(false); })); },
  'tpl-view': el => templateSheet(el.dataset.id),
  'dex-menu': el => dexMenu(+el.dataset.day, +el.dataset.x),
  'copy-shared': el => { const sp = S.shared.find(x => x.id === el.dataset.id); if (sp) copySplit(sp, sp.from); },
  'inv-accept': el => answerInvite(el.dataset.id, true),
  'inv-decline': el => { const sp = S.shared.find(x => x.id === el.dataset.id); if (!sp) return;
    confirmSheet(`Decline ${sp.name}?`, `It goes from your Splits, and @${sp.from || 'the sender'} sees that you declined. They can send it again.`, 'Decline', () => answerInvite(sp.id, false)); },
  'remove-shared': el => confirmSheet('Remove shared split?', 'It disappears from your list. The owner keeps it.', 'Remove', async () => {
    const { error } = await sb.from('split_shares').delete().eq('split_id', el.dataset.id).eq('to_user', S.user.id);
    if (error) return toast('Couldn’t remove it. Try again.'); S.shared = S.shared.filter(x => x.id !== el.dataset.id); go('splits', null, { replace: true }); }),
  'copy-public': () => { if (S.pub?.data) copySplit(S.pub.data, S.pub.data.owner_username); },
  'public-signin': () => { try { localStorage.setItem('sg-open-split', S.arg); } catch {} S.authMode = 'signup'; go('today', null, { replace: true }); },
  unit: el => { S.profile.unit = el.dataset.u; queue('p'); render(false); },
  'change-username': changeUsername,
  'delete-account': deleteAccount,
  export: el => exportData(el.dataset.f),
  import: () => $('#imp').click(),
  close: closeSheet,
  'fin-done': finDone,
  'w-open': el => { S.homeRestore = { y: scrollY }; go('widget', el.dataset.id); },
  'w-opt': el => { const v = el.dataset.v; WOPT[el.dataset.id] = /^\d+$/.test(v) ? +v : v; try { localStorage.setItem('sg-wopt', JSON.stringify(WOPT)); } catch {} render(false); },
  'w-close': () => back(),
  'rest-today': () => setRestToday(true),
  'gap-pick': el => { S.gapSel = el.dataset.k; buzz(6); const g = $('#gap'), open = gapDays(); if (g && open.length) { g.outerHTML = gapHTML(open); $(`#gap [data-k="${S.gapSel}"].lb-d`)?.focus(); } },
  'gap-rest': el => gapRest([el.dataset.k]),
  'gap-all': () => { const open = gapDays(); if (open.length) gapRest(open); },
  'gap-log': el => logPastDay(el.dataset.k),
  'gap-x': () => { try { localStorage.setItem(GAP_X, dayKey(Date.now())); } catch { /* storage off */ } buzz(6); render(false); },
  'd-gap': () => { const on = !gapAsk(); try { localStorage.setItem(GAP_ASK, on ? '1' : '0'); } catch { /* storage off */ } render(false); },
  'w-size': el => { const list = homeEntries(), e = list.find(x => x.id === el.dataset.id); if (!e) return; e.size = el.dataset.v; saveEntries(list); buzz(); render(false); },
  'edit-home': () => editHome(),
  how: () => openSheet(HOW),
  install: async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null; if (r && r.outcome === 'accepted') toast('Synergym is on your home screen'); return; }
    /* no prompt from the browser: the steps for this device */
    const h = installHow(navigator.userAgent, { platform: navigator.platform, touch: navigator.maxTouchPoints });
    openSheet(`<div class="sh-h"><h3>${h.title}</h3>${xBtn()}</div><ol class="ins-steps" data-how="${h.key}">${h.steps.map(t => `<li><span>${t}</span></li>`).join('')}</ol>${h.note ? `<p class="ins-note">${h.note}</p>` : ''}<button class="btn lg wide" data-act="close">Got it</button>`);
  },
  'theme-flip': flipTheme,
  'd-theme': (el, e) => pickTheme(el, e, t => { S.profile.theme = t; queue('p', 300); }),
  'd-haptics': () => { setHaptics(!hapticsOn()); render(false); haptic(soundLag()); },
  /* turned on, it says so with its own click (the tap that turned it on was still quiet) */
  'd-sounds': () => { const on = !soundsOn(); setSounds(on); render(false); if (on) sound('on'); },
  'd-set': el => { S.profile[el.dataset.k] = el.dataset.v; queue('p', 300); render(false); },
  'd-week': el => { S.profile.weekStart = +el.dataset.v; setWeekStart(S.profile.weekStart); queue('p', 300); render(false); },
  /* a stepper: felt at each step (held down, it repeats: ui/hold.js); at the end of its range it bumps and stops */
  'd-step': (el, e) => {
    const k = el.dataset.k, d = +el.dataset.d, p = S.profile, was = p[k];
    const n = k === 'target' ? Math.min(7, Math.max(1, p.target + d)) : Math.min(600, Math.max(15, p.rest + d));
    if (n === was) { buzz([12, 40, 12]); nudgeX(`.stepper:has([data-act="d-step"][data-k="${k}"])`, d); return false; }
    p[k] = n; buzz(e ? 8 : 6); queue('p', 600); render(false); return true;
  },
  'd-toggle': el => { const k = el.dataset.k; S.profile[k] = !S.profile[k]; queue('p', 300); render(false); },
  resend: async () => { if (!S.pendingEmail) return; const { error } = await sb.auth.resend({ type: 'signup', email: S.pendingEmail, options: { emailRedirectTo: site() } }); S.authMsg = error ? { text: authErr(error), err: true } : { text: 'Sent again. It can take a minute to arrive.', err: false }; render(false); },
  'ob-unit': el => { S.ob.unit = S.profile.unit = el.dataset.u; render(false); },
  'ob-pick': el => { const k = el.dataset.k, v = el.dataset.v; S.ob[k] = k === 'days' ? +v : v; S.authMsg = null; buzz(); render(false); },
  'ob-theme': (el, e) => pickTheme(el, e, t => { S.ob.theme = t; }),
  'ob-back': () => { S.ob.step = Math.max(2, S.ob.step - 1); S.authMsg = null; render(true); },
  'ob-next': () => {
    const o = S.ob, bad = t => { S.authMsg = { text: t, err: true }; render(false); };
    if (o.step === 3) { if (!(o.bw >= 30 && o.bw <= 300)) return bad('Enter your bodyweight so bodyweight exercises are scored correctly.'); if (!o.exp) return bad('Pick your experience level.'); }
    if (o.step === 4) { if (!o.goal) return bad('Pick a goal.'); o.tpl = o.tpl || recommendTemplate(o.days, o.exp).id; }
    if (o.step === 5 && !o.tpl) return bad('Pick a split, or choose to build your own.');
    S.authMsg = null; o.step = Math.min(OB_N, o.step + 1); render(true);
  },
  'ob-finish': async el => {
    const o = S.ob, p = S.profile; el.disabled = true;
    const th = o.theme || themePref();
    Object.assign(p, { unit: o.unit, bw: o.bw, bwLog: logBw(p.bwLog, o.bw), exp: o.exp, goal: o.goal, target: o.days, theme: th === 'auto' ? null : th, onboarded: true });
    const { error } = S.local ? (queue('p', 0), { error: null }) : await sb.from('profiles').update(profToDb(p)).eq('id', S.user.id);
    if (error) { p.onboarded = false; el.disabled = false; S.authMsg = { text: 'Couldn’t finish setup. Check your connection and try again.', err: true }; return render(false); }
    if (o.tpl && o.tpl !== 'none') splitFromTemplate(TEMPLATES.find(t => t.id === o.tpl));
    S.authMsg = null; const t = pendingPublic();
    if (t) go('public', t, { replace: true }); else { go('today', null, { replace: true }); setTimeout(() => openTour(), 700); }
    toast(`Welcome to Synergym${p.name ? ', ' + p.name : ''}`);
  }
};
/* app feel: every tap is heard (ui/sound.js; Settings › Sounds) and felt (ui/haptics.js; Settings › Haptics) as one
   thing, as the finger lifts: each moment has a sound of its own, and every tap is felt as the same one tick, the
   one an iPhone can play, on every phone (on Android it waits for the sound to reach the ear, so the two land
   together: soundLag). A dial or switch is heard at each step as it's slid, a round number deeper, and the end of a
   range bumps. buzz(ms) is how the rest of the app asks: up to 6 ms is a step's tick, up to 9 a tap, 10 or more a
   firm click, and a pattern (an array) a bump, each its own sound. One tap is heard once: what its own handler asks
   for while the tap is being handled is already covered (FELT), unless the tap is one that says for itself how it
   should sound (OWN_FEEL: ticking a set, a stepper at the end of its range). */
const coarse = matchMedia('(pointer:coarse)');
const feelKind = ms => Array.isArray(ms) ? 'bump' : ms <= 6 ? 'tick' : ms < 10 ? 'tap' : 'firm';
let FELT = null;
function buzz(ms = 8, kind) {
  if (FELT && window.event === FELT) return;
  const k = kind || feelKind(ms); haptic(soundLag()); sound(k);
}
const OWN_FEEL = new Set(['done', 'd-step', 'rest-add']);
/* the big moments have a sound of their own (ui/sound.js: start, finish, discard, theme), felt as the tap's tick; when
   a tap brought one on, it takes the place of the tap's click */
function cue(kind) {
  if (FELT && window.event === FELT) hush();
  haptic(soundLag()); sound(kind);
}
const TAPPABLE = 'button, a[href], [data-act], [role="button"], [role="switch"], summary';
/* listens after the slides (switches, dials, steppers held down), so the click a slide ends with, which they
   swallow, isn't felt as a tap */
function feelTaps() {
  document.addEventListener('click', e => {
    if (!e.isTrusted || !(e.target instanceof Element)) return;
    const el = e.target.closest(TAPPABLE); if (!el || el.disabled || el.closest('head')) return;
    if (el.dataset.act && OWN_FEEL.has(el.dataset.act)) return;
    /* a switch says which way it went */
    const kind = el.classList.contains('toggle') ? (el.classList.contains('on') ? 'off' : 'on') : 'tap';
    haptic(soundLag()); sound(kind);
    FELT = e;
  }, true);
}
/* ---------- the full-screen theme picker ----------
   It grows out of the button that opened it to fill the screen, and shrinks back into it on closing. A pick changes
   the whole app's colours at once, in the frame of the tap (nothing eases over from the old theme: pickTheme), with a
   sound of its own, and the picker stays open to try another. */
var thx = null, HM; /* var: route() can ask before this line has run */
function openThemes(from) {
  if (thx) return;
  const act = from && from.dataset.pick || 'd-theme';
  thx = document.createElement('div');
  thx.className = 'thx'; thx.setAttribute('role', 'dialog'); thx.setAttribute('aria-modal', 'true'); thx.setAttribute('aria-label', 'Themes');
  thx.innerHTML = `<div class="thx-in"><div class="thx-top"><div><p class="lbl">Appearance</p><h1 class="h1">Themes</h1></div>${xBtn('thx-close', 'Close themes')}</div>${themeCards(act)}<p class="thx-f muted">Your theme is saved to your account and follows you to other devices.</p></div>`;
  thx._from = from || null;
  /* measured before anything moves; the current theme is scrolled into view in the picker only, not the page under it */
  const frames = thxFrames(from);
  document.body.appendChild(thx); document.documentElement.classList.add('thx-open');
  const on = thx.querySelector('.thx-c.on'); if (on) thx.scrollTop = Math.max(0, on.offsetTop - (innerHeight - on.offsetHeight) / 2);
  if (liquid() && from) pour(thx, { from });
  else { if (from) tint(thx, from); const k = thx.animate(frames, thxTiming(.5)); k.onfinish = () => { if (thx) thx.style.clipPath = 'none'; }; }
  thx.querySelector('.thx-in').animate([{ opacity: 0, transform: 'translateY(18px) scale(.985)' }, { opacity: 1, transform: 'none' }], thxTiming(.45, liquid() && from ? .3 : .06));
  setTimeout(() => thx && thx.querySelector('.xbtn')?.focus({ preventScroll: true }), 60);
}
function closeThemes() {
  if (!thx || thx._closing) return;
  /* it lets go at once (thx is free for a quick reopen) and is taken away when it has shrunk */
  const el = thx, from = el._from && el._from.isConnected ? el._from : $('#view .th-cur'); el._closing = true; el.classList.add('closing'); el.style.pointerEvents = 'none'; thx = null;
  for (const c of $$('.thx-c', el)) c.removeAttribute('data-act');
  el.querySelector('.thx-in').animate([{ opacity: 1 }, { opacity: 0 }], thxTiming(.26));
  const done = () => { el.remove(); if (!thx) { document.documentElement.classList.remove('thx-open'); if (from) from.focus({ preventScroll: true }); } };
  if (liquid() && from && el._lqFrom) { drain(el, { done }); return; }
  const k = el.animate(thxFrames(from).reverse(), thxTiming(.42));
  k.onfinish = done; k.oncancel = done;
}
/* from the opening button's box to the whole screen; with less motion it only fades */
function thxFrames(from) {
  if (calm() || !from || !from.getBoundingClientRect) return [{ opacity: 0 }, { opacity: 1 }];
  const r = from.getBoundingClientRect(), W = innerWidth, H = innerHeight, rad = parseFloat(getComputedStyle(from).borderTopLeftRadius) || 16;
  return [{ clipPath: `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round ${rad}px)`, opacity: .6 }, { clipPath: `inset(0px 0px 0px 0px round 0px)`, opacity: 1 }];
}
const thxTiming = (s, delay = 0) => ({ duration: calm() ? 180 : s * 1000, delay: calm() ? 0 : delay * 1000, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
/* a pick is instant: the new colours are on everything (the page behind the picker included) in the same frame, with
   nothing easing over from the old ones; then the tick moves, and then is what the pick saves */
function pickTheme(el, e, then) {
  const t = el.dataset.t; if (t === themePref()) return;
  const h = document.documentElement; h.classList.add('th-now'); cue('theme');
  applyTheme(t); then(t); render(false); if (thx) markTheme(thx);
  /* two frames on, once the new colours are on screen, things ease again */
  void h.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => h.classList.remove('th-now')));
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && thx) { e.stopPropagation(); closeThemes(); } }, true);
/* what changes a session; on a finished one these wait for Edit */
const LOCKED_ACTS = new Set(['add-ex', 'add-set', 'add-drop', 'done', 'sugg-use', 'link-toggle', 'link-pick', 'link-do', 'unlink', 'c-m', 'c-eff']);
/* what's typed in a session: a set's weight and reps, a cardio bout's time, distance, heart rate and calories */
const SET_FIELDS = new Set(['w', 'r', 'ct', 'cd', 'chr', 'ckc']);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (S.view === 'session' && locked(cur()) && (e.target.closest('#view [readonly]') || (el && LOCKED_ACTS.has(el.dataset.act)))) { e.preventDefault(); return nudgeEdit(); }
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return; e.preventDefault();
  const oops = err => { console.error(err); reportError(err && err.message || String(err), err && err.stack); toast('Something went wrong. Try that again.'); };
  try { const r = fn(el, e); if (r && r.catch) r.catch(oops); } catch (err) { oops(err); }
});
document.addEventListener('input', e => {
  const el = e.target, f = el.dataset && el.dataset.f; if (!f) return; const s = cur();
  if (S.view === 'session' && locked(s) && (SET_FIELDS.has(f) || f === 'sname' || f === 'notes')) return;
  switch (f) {
    case 'w': case 'r': { if (!s) return; const x = findSet(s, el.dataset.set); if (!x) return; const raw = el.value.trim().replace(',', '.');
      const n = f === 'w' ? parseFloat(raw) : parseInt(raw, 10), v = raw === '' || !isFinite(n) ? null : f === 'w' ? Math.min(2000, Math.max(0, fromU(n))) : Math.min(999, Math.max(0, n));
      if (liveOn(s) && !lvOn(x.st)) lvHintTo(s, x, f, v); else x.st[f] = v;
      if (liveOn(s)) { el.style.cssText = lvFit(el.value || '0'); lvPatch(); }
      queue('s:' + s.id); liveSoon(); break; }
    case 'ct': case 'cd': case 'chr': case 'ckc': { if (!s) return; const x = findSet(s, el.dataset.set); if (!x) return; const raw = el.value.trim();
      if (f === 'ct' || f === 'cd') { const v = f === 'ct' ? parseTime(raw) : parseDist(raw, cMeasure(exOf(x.it.exId) || { name: '' }).du);
        if (liveOn(s) && !lvOn(x.st)) lvHintTo(s, x, f, v); else x.st[f === 'ct' ? 't' : 'd'] = v;
        if (liveOn(s)) { el.style.cssText = lvFit(el.value || '0'); lvPatch(); } }
      else { const k = f === 'chr' ? 'hr' : 'kc', v = parseInt(raw, 10); x.st[k] = raw === '' || !isFinite(v) ? null : Math.min(k === 'hr' ? 250 : 20000, Math.max(0, v)); }
      queue('s:' + s.id); liveSoon(); break; }
    case 'sname': if (s) { s.name = el.value.trim() ? el.value.slice(0, 80) : null; queue('s:' + s.id, 900); } break;
    case 'notes': if (s) { s.notes = el.value.slice(0, 4000); queue('s:' + s.id, 1200); } break;
    case 'q': S.q = el.value; drawHList(); break;
    case 'exq': S.exq = el.value; $('#exlist').innerHTML = exList(); break;
    case 'd-bw': { const v = parseFloat(el.value.replace(',', '.')), kg = unit() === 'lb' ? v / KG_LB : v; const ok = isFinite(kg) && kg >= 30 && kg <= 300; el.classList.toggle('bad', !ok && el.value.trim() !== ''); if (ok) { S.profile.bw = kg; S.profile.bwLog = logBw(S.profile.bwLog, kg); queue('p', 900); } break; }
    case 'pw': { const v = el.value; let sc = 0; if (v.length >= 8) sc++; if (v.length >= 12) sc++; if (/[a-z]/.test(v) && /[A-Z]/.test(v)) sc++; if (/\d/.test(v)) sc++; if (/[^A-Za-z0-9]/.test(v)) sc++;
      const m = $('#pwm'), t = $('#pwt'); if (m) { m.style.width = (sc * 20) + '%'; m.style.background = sc <= 1 ? 'var(--bad)' : sc <= 3 ? 'var(--accent)' : 'var(--good)'; }
      const need = [!/[A-Z]/.test(v) && 'a capital', !/[a-z]/.test(v) && 'a lowercase letter', !/\d/.test(v) && 'a number'].filter(Boolean);
      if (t) t.textContent = !v ? PW_HINT : v.length < 8 ? `${8 - v.length} more character${8 - v.length === 1 ? '' : 's'}` : need.length ? `Add ${need.join(' and ')}` : ['Weak', 'Weak', 'Okay', 'Good', 'Strong', 'Very strong'][sc];
      break; }
    case 'obbw': { const v = parseFloat(el.value.replace(',', '.')); S.ob.bw = isFinite(v) && v > 0 ? (S.ob.unit === 'lb' ? v / KG_LB : v) : null; break; }
    case 'd-name': { const v = el.value.trim().slice(0, 40); if (v) { S.profile.name = v; queue('p', 900); } break; }
    case 'restr': S.profile.rest = +el.value; $('#restv').textContent = 'rest ' + mmss(S.profile.rest * 1000); queue('p', 900); break;
    case 'spname': { if (/\n/.test(el.value)) el.value = el.value.replace(/\s*\n\s*/g, ' '); grow(el); const sp = curSplit(); if (sp) { sp.name = el.value.slice(0, 60) || 'Untitled split'; touchSplit(sp); } break; }
    case 'spdesc': { const sp = curSplit(); if (sp) { sp.description = el.value.slice(0, 1000); touchSplit(sp, 1200); } break; }
    case 'dtype': { const sp = curSplit(), d = sp && sp.days[+el.dataset.day]; if (d) { d.type = el.value.slice(0, 40); d.rest = /^rest$/i.test(d.type.trim()); touchSplit(sp); } break; }
    case 'dsets': { const sp = curSplit(), x = sp && sp.days[+el.dataset.day]?.exercises[+el.dataset.x]; const v = parseInt(el.value, 10); if (x && v > 0) { x.sets = Math.min(20, v); touchSplit(sp); } break; }
    case 'dmin': { const sp = curSplit(), x = sp && sp.days[+el.dataset.day]?.exercises[+el.dataset.x]; const v = parseInt(el.value, 10); if (x && v > 0) { x.min = Math.min(600, v); touchSplit(sp); } break; }
    case 'dreps': { const sp = curSplit(), x = sp && sp.days[+el.dataset.day]?.exercises[+el.dataset.x]; if (x) { x.reps = el.value.trim().slice(0, 12) || '8-12'; touchSplit(sp); } break; }
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; const el = e.target; if (!(el.dataset && SET_FIELDS.has(el.dataset.f))) return;
  e.preventDefault(); const all = $$([...SET_FIELDS].map(f => `#view [data-f="${f}"]`).join(',')); const i = all.indexOf(el); if (all[i + 1]) all[i + 1].focus(); else el.blur();
});

/* ================= rest timer / wake lock / motion ================= */
function tick() {
  const now = Date.now(); miniRest();
  const nd = $('[data-now="t"]'); if (nd) { const t = fmtTime(now); if (nd.textContent !== t) nd.textContent = t; }
  const s = cur(), pan = S.view === 'session' && liveOn(s) && $('#view > .lv-pan'); if (!pan) return;
  const on = restingIn(s), r = S.rest;
  if (on) {
    const left = r.end - now;
    /* the last three seconds, once each; then the "Go" shows for a moment and the next set comes up, unless the rest was
       made longer or a new one started in the meantime */
    const sec = Math.ceil(left / 1000);
    if (left > 0 && sec <= 3 && r.cd !== sec) { r.cd = sec; restCue('count', sec); }
    if (left <= 0 && !r.beeped) {
      /* back in the app long after it ended (a phone in a pocket): it just clears, without a late chime */
      r.beeped = true; if (left > -5000) restCue('go');
      setTimeout(() => { if (S.rest === r && r.beeped) { restOff(); tick(); } }, 2200);
    }
    const t = lvTime(left), k = Math.ceil(Math.max(0, left) / r.len * LV_TK);
    for (const e of $$('[data-rt]', pan)) if (e.textContent !== t) e.textContent = t;
    $$('.lv-ring rect', pan).forEach((x, i) => { if (x.classList.contains('on') !== i < k) x.classList.toggle('on', i < k); });
  }
  /* it started or ended: the panel turns to it, or on to the next set, but never under a finger or a number being typed */
  if (pan.dataset.r !== String(on)) { const first = pan.dataset.r == null; if (!first && lvBusy()) return void setTimeout(tick, 400); pan.dataset.r = on; if (!first) { if (!on && S.lv && !S.lv.peek) { S.rirAsk = null; return lvGo(s); } render(false); } }
}
setInterval(() => { if (S.rest || $('[data-now="t"]')) tick(); }, 1000);
let wl = null;
async function wake(on) { try { if (on && !wl && navigator.wakeLock && document.visibilityState === 'visible') { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } else if (!on && wl) { await wl.release(); wl = null; } } catch { wl = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.view === 'session' && cur() && !cur().endedAt) wake(true); });
let mq = null;
addEventListener('pointermove', e => {
  if (reduced || e.pointerType !== 'mouse') return; mq = e;
  requestAnimationFrame(() => { if (!mq) return; const p = mq; mq = null; for (const b of $$('.magnet')) { const r = b.getBoundingClientRect(), dx = p.clientX - (r.left + r.width / 2), dy = p.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy); b.style.transform = d < 130 ? `translate(${dx * .28}px,${dy * .28}px) scale(1.06)` : ''; } });
}, { passive: true });

/* phones: once the page scrolls, the sticky header shows the page title (native large-title pattern) */
let scT = 0;
addEventListener('scroll', () => { if (scT) return; scT = requestAnimationFrame(() => { scT = 0; document.body.classList.toggle('scrolled', scrollY > 56); }); }, { passive: true });
/* installed: a Home Screen app, or either Android app (the bundled one, or the one that wraps this site) */
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || bundled() || inTwa();
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

/* one device at a time: the newest sign-in owns the account. It records its session id on the profile and
   revokes every other session; any other device notices within a minute (or when it comes back to the
   foreground), saves what it still has queued, and signs itself out */
const DEV = { sid: null, t: 0, busy: false };
const jwtSid = s => { try { return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).session_id || null; } catch { return null; } };
async function claimDevice() {
  if (!sb || !S.user || S.local || !DEV.sid) return;
  const { error } = await sb.from('profiles').update({ active_session: DEV.sid }).eq('id', S.user.id);
  if (error) return console.error('Device claim failed', error);
  S.profile.activeSession = DEV.sid;
  sb.auth.signOut({ scope: 'others' }).catch(() => {});
}
async function checkDevice(known) {
  if (!sb || !S.user || S.local || S.syncing || !S.loaded || !DEV.sid || DEV.busy || S.recover) return;
  let a = known;
  if (a === undefined) {
    if (Date.now() - DEV.t < 20000) return; DEV.t = Date.now();
    const { data, error } = await sb.from('profiles').select('active_session').eq('id', S.user.id).maybeSingle();
    if (error || !data) return; a = data.active_session;
  }
  if (!a) return claimDevice();
  if (a !== DEV.sid) leaveDevice();
}
async function leaveDevice() {
  DEV.busy = true;
  flushAll();
  for (const end = Date.now() + 3000; (OB.pending.size || OB.inflight.size) && Date.now() < end;) await sleep(100);
  S.kickMsg = 'You were logged out here because your account was opened on another device.';
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  DEV.busy = false;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDevice(); });
addEventListener('focus', () => checkDevice());
setInterval(() => { if (document.visibilityState === 'visible') checkDevice(); }, 60000);

/* ---------- updates ----------
   When a new version is out (the published page loads a different build than the one running), a popup in the
   middle of the screen asks to update, and the app waits behind it until you do. It never interrupts a session:
   while one is live or being edited, a sheet is open, or you're typing, it waits, and comes up once you're done.
   version.json (built with each release) gives its version and what's new; without it the popup still works.
   Update now saves anything waiting to upload first, and waits for a connection if there isn't one.
   Checked on opening, on coming back to the app, and every 10 minutes. */
let updT = 0;
const UPD = { ready: false, info: null };
async function checkUpdate() {
  if (OFFLINE) return;
  if (UPD.ready) return updMaybe();
  if (Date.now() - updT < 60000) return; updT = Date.now();
  if (bundled()) return checkApk();
  try {
    const mine = document.querySelector('script[type="module"][src*="/assets/index-"]')?.getAttribute('src'); if (!mine) return;
    const html = await (await fetch('/', { cache: 'no-store' })).text(), next = (html.match(/\/assets\/index-[^"']+\.js/) || [])[0];
    if (!next || next === mine) return;
    try {
      const r = await fetch('/version.json', { cache: 'no-store' }), j = r.ok ? await r.json() : null;
      if (j && typeof j.version === 'string') UPD.info = { version: j.version.slice(0, 24), notes: (Array.isArray(j.notes) ? j.notes : []).filter(x => typeof x === 'string' && x).slice(0, 3).map(x => x.slice(0, 80)) };
    } catch {}
    UPD.ready = true; updMaybe();
  } catch {}
}
/* the bundled Android app: the live site's version.json says whether a newer APK is out */
async function checkApk() {
  try {
    const j = await (await fetch(LIVE_VERSION, { cache: 'no-store' })).json();
    if (!j || typeof j.version !== 'string' || !newer(j.version, VERSION)) return;
    UPD.info = { version: j.version.slice(0, 24), notes: (Array.isArray(j.notes) ? j.notes : []).filter(x => typeof x === 'string' && x).slice(0, 3).map(x => x.slice(0, 80)), apk: true };
    UPD.ready = true; updMaybe();
  } catch {}
}
const LIVE_VERSION = site() + '/version.json';
/* doing something that an update shouldn't cut into */
const updBusy = () => !!activeSession() || !!S.edit || !$('#sheet').hidden || isTyping() || !!S.syncing;
function updMaybe() { if (UPD.ready && !$('#upd') && !updBusy()) updShow(); }
const bare = v => String(v || '').replace(/-.*$/, '');
function updShow() {
  const i = UPD.info;
  document.body.insertAdjacentHTML('beforeend', `<div class="upd" id="upd" role="alertdialog" aria-modal="true" aria-labelledby="upd-t" aria-describedby="upd-d"><div class="upd-scrim"></div>
    <div class="upd-box"><span class="upd-ic" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></span><h2 id="upd-t">Update ready</h2>${i ? `<span class="upd-v">Version ${esc(bare(i.version))} · was ${esc(bare(VERSION))}</span>` : ''}
    <p id="upd-d">${i && i.apk ? 'Download the new app and open it to install. Everything you’ve logged is saved first.' : 'It takes a second. Everything you’ve logged is saved first.'}</p>
    ${i && i.notes.length ? `<ul class="upd-new">${i.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <button class="btn lg" id="upd-go">${i && i.apk ? 'Download update' : 'Update now'}</button><small>Synergym needs the latest version to keep your log in sync.</small></div></div>`);
  const b = $('#upd-go');
  const go = i && i.apk ? 'Download update' : 'Update now';
  const idle = () => { if (!b.dataset.busy) { b.disabled = !navigator.onLine; b.textContent = navigator.onLine ? go : 'Waiting for connection…'; } };
  idle(); addEventListener('online', idle); addEventListener('offline', idle);
  b.onclick = async () => {
    if (!navigator.onLine) return idle();
    b.dataset.busy = '1'; b.disabled = true; b.textContent = 'Saving…'; flushAll();
    const t0 = Date.now(); while ((OB.pending.size || OB.inflight.size) && Date.now() - t0 < 5000) await sleep(150);
    if (i && i.apk) { delete b.dataset.busy; idle(); location.href = `${RELEASES.replace(/latest$/, '')}download/v${bare(i.version)}/Synergym-Local-${bare(i.version)}.apk`; return; }
    b.textContent = 'Updating…'; location.reload();
  };
  buzz(10); setTimeout(() => b.focus({ preventScroll: true }), 50);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
addEventListener('focus', checkUpdate);
setInterval(checkUpdate, 10 * 60 * 1000);
/* and soon after opening */
setTimeout(checkUpdate, 8000);
/* waiting for a session or a sheet to end: look again every few seconds */
setInterval(() => { if (UPD.ready) updMaybe(); }, 4000);

/* ================= offline mode (mobile home-screen app) =================
   An offline account keeps everything in IndexedDB on the phone and never talks to the server.
   - New users can start offline from the login screen, with no account.
   - Online users can switch to offline in Settings; their data is copied to the phone.
   - Going online (Settings) logs in or creates an account, merges this phone's data into it (lib/sync.js)
     and uploads it. The phone's copy is only cleared once the upload has finished, so a dropped connection
     or a closed app mid-way leaves everything on the phone and the next attempt picks up again.
   The mode lives in localStorage ('sg-mode') so it is known before anything loads. */
const MODE_KEY = 'sg-mode';
const readMode = () => { try { const m = JSON.parse(localStorage.getItem(MODE_KEY) || 'null'); return m && (m.mode === 'local' || m.mode === 'syncing') ? m : null; } catch { return null; } };
const writeMode = m => { try { m ? localStorage.setItem(MODE_KEY, JSON.stringify(m)) : localStorage.removeItem(MODE_KEY); } catch {} };
/* only where data on the device is safe from the browser clearing it: an installed app on a phone */
const canGoLocal = () => standalone() && coarse.matches;
const LOCAL_USER = { id: 'local', email: null, local: true };
/* keys changed on the phone since it went offline: these are what going online uploads */
const LDIRTY = new Set();
const SYNC_FAILED = [];

async function runLocal(key) {
  const [t, id] = splitKey(key);
  try {
    if (t === 's') { const x = savedSess(id); x ? await ldb.put('sessions', clone(x)) : await ldb.del('sessions', id); }
    else if (t === 'x') { const x = S.library.find(e => e.id === id); x ? await ldb.put('exercises', clone(x)) : await ldb.del('exercises', id); }
    else if (t === 'sp') { const x = S.splits.get(id); x ? await ldb.put('splits', clone(x)) : await ldb.del('splits', id); }
    else if (t === 'p') await ldb.kvSet('profile', clone(S.profile));
    else return { error: null };
    if (!LDIRTY.has(key)) { LDIRTY.add(key); await ldb.kvSet('dirty', [...LDIRTY]); }
    return { error: null };
  } catch (e) { return { error: { message: (e && e.message) || 'Couldn’t save on this phone', code: 'LOCAL' } }; }
}
async function loadLocal() {
  const d = await ldb.loadAllLocal();
  S.profile = { ...DEFAULT_PROFILE, ...(d.profile || {}) };
  S.library = d.exercises.filter(e => e && e.id && e.name).map(e => ({ id: e.id, name: String(e.name).slice(0, 60), muscle: e.muscle || 'Full body', kind: cleanKind(e.kind), archived: !!e.archived, isDefault: !!e.isDefault, oneRm: num(e.oneRm), oneRmAt: num(e.oneRmAt) }));
  S.sessions = new Map(d.sessions.map(cleanSession).filter(Boolean).map(x => [x.id, x])); S.edit = null;
  S.splits = new Map(d.splits.filter(x => x && x.id).map(x => [x.id, { ...x, days: cleanDays(x.days) }]));
  S.shared = []; S.lastFetch = Date.now();
  LDIRTY.clear(); for (const k of d.dirty) LDIRTY.add(k);
}
/* what both kinds of start do once the data is in memory */
/* a new Home card reaches people who chose their own cards too: it is put after "This week" once, and a "~id"
   marker remembers that, so a card they remove stays removed. Only on the server's own data (or this phone's, when
   signed out): the copy kept for an instant start may be older, and saving the profile from it would undo newer
   changes made elsewhere. */
const NEW_WIDGETS = [['month', 'week']];
function offerNewWidgets() {
  const raw = S.profile.widgets; if (!Array.isArray(raw)) return;
  let out = [...raw], changed = false;
  for (const [id, after] of NEW_WIDGETS) {
    if (out.includes('~' + id)) continue;
    if (!out.some(r => String(r).split(':')[0] === id)) { const k = out.findIndex(r => String(r).split(':')[0] === after); out.splice(k >= 0 ? k + 1 : Math.min(2, out.length), 0, id + ':' + (WIDGETS[id].size || 'm')); }
    out.push('~' + id); changed = true;
  }
  if (changed) { S.profile.widgets = out.slice(0, 20); queue('p', 2000); }
  return changed;
}
/* settings that act outside the data (the theme, the day a week starts): set when data arrives, again when the
   server's copy replaces the one kept on this device, which may be older */
function applyProfile() { if (S.profile.theme) applyTheme(S.profile.theme); setWeekStart(S.profile.weekStart); }
function afterLoad() {
  S.loaded = true; flushAll();
  if (!S.rest) loadRest();
  applyProfile();
  const p = S.profile;
  S.ob = { step: (S.local ? p.name : p.username) ? 3 : 2, name: p.name, username: p.username || '', unit: p.unit, bw: p.bw, exp: p.exp, goal: p.goal, days: p.target || 3, tpl: null, theme: themePref() };
}
async function startLocal() {
  clearTimeout(snapT); clearSnaps();
  S.local = true; S.user = LOCAL_USER; S.authReady = true; S.loaded = false; S.loadError = null; S.syncFlow = false;
  try { sb && sb.auth.stopAutoRefresh(); } catch {}
  render(false);
  try { await loadLocal(); }
  catch (e) { console.error(e); S.loadError = 'Couldn’t open the data on this phone. Close the app fully and open it again.'; return render(true); }
  restoreOutbox(); afterLoad(); offerNewWidgets();
  route(true);
}
/* ask the browser to keep this phone's data, without waiting: Firefox asks the person first, and the answer can take a long time */
function keepData() { try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch {} }
/* a brand-new offline account: the starter exercise list, then onboarding */
async function startOfflineNew() {
  if (!OFFLINE && !canGoLocal()) return toast('Offline use needs the app on your Home Screen');
  if (!(await ldb.localSupported())) {
    if (!OFFLINE) return toast('This phone won’t let the app keep data. Create an account instead.');
    Object.assign(S, { local: true, user: LOCAL_USER, authReady: true, loadError: 'This phone won’t let the app keep data, so Synergym Offline can’t start. Check that the phone has free space, then try again.' });
    return render(true);
  }
  keepData();
  const exercises = DEFAULT_EXERCISES.map(([name, muscle, kind]) => ({ id: uuid(), name, muscle, kind, archived: false, isDefault: true, oneRm: null, oneRmAt: null }));
  try { await ldb.replaceAll({ profile: { ...DEFAULT_PROFILE, theme: themePref() === 'auto' ? null : themePref() }, exercises, sessions: [], splits: [], dirty: [] }); }
  catch {
    if (!OFFLINE) return toast('Couldn’t set up storage on this phone. Try again.');
    Object.assign(S, { local: true, user: LOCAL_USER, authReady: true, loadError: 'Couldn’t set up storage on this phone. Try again.' });
    return render(true);
  }
  writeMode({ mode: 'local', linked: null, since: Date.now() });
  S.authMsg = null; await startLocal(); buzz();
}
/* online → offline: copy everything to the phone; anything not yet uploaded goes with it */
function goOfflineSheet() {
  if (!canGoLocal()) return toast('Offline use is for the app on your phone’s Home Screen');
  openSheet(`<div class="sh-h"><h3>Use Synergym offline?</h3>${xBtn()}</div>
  <div class="off-pts"><p><b>Everything stays on this phone.</b> Your sessions, exercises, splits and settings are copied here, and new workouts are saved here only.</p>
  <p><b>Nothing syncs until you go online.</b> Then you log in, and this phone’s changes are uploaded to your account.</p>
  <p><b>Some things wait for online:</b> sharing splits and changing your username.</p></div>
  <div class="btns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="off-go">Go offline</button></div>`, r => {
    r.querySelector('#off-go').onclick = async ev => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Copying…';
      if (!(await ldb.localSupported())) { b.disabled = false; b.textContent = 'Go offline'; return toast('This phone won’t let the app keep data, so offline use isn’t available.'); }
      keepData();
      flushAll(); for (const end = Date.now() + 6000; (OB.pending.size || OB.inflight.size) && navigator.onLine && Date.now() < end;) await sleep(150);
      const carry = [...OB.pending, ...OB.inflight], linked = { id: S.user.id, email: S.user.email || null }, oldKey = obKey();
      try { await ldb.replaceAll({ profile: clone(S.profile), exercises: clone(S.library), sessions: clone([...S.sessions.values()]), splits: clone([...S.splits.values()]), dirty: carry }); }
      catch { b.disabled = false; b.textContent = 'Go offline'; return toast('Couldn’t copy your data to this phone. Nothing changed.'); }
      for (const t of OB.timers.values()) clearTimeout(t); OB.timers.clear(); OB.pending.clear(); OB.failing = false;
      try { localStorage.removeItem(oldKey); } catch {}
      writeMode({ mode: 'local', linked, since: Date.now() });
      LDIRTY.clear(); for (const k of carry) LDIRTY.add(k);
      S.local = true; S.user = LOCAL_USER; try { sb.auth.stopAutoRefresh(); } catch {}
      closeSheet(); render(false); syncUI(); buzz(); toast('You’re offline. Everything is saved on this phone.');
    };
  });
}
/* offline → online: log in or register (or reuse the session this phone still has), then merge and upload */
async function goOnline() {
  if (!navigator.onLine) return toast('You’re not connected. Connect to the internet, then try again.');
  await drainOutbox(5000);
  const m = readMode() || {};
  if (m.linked && sb) {
    try {
      const { data } = await sb.auth.getSession();
      if (data.session && data.session.user.id === m.linked.id) {
        const r = await sb.auth.refreshSession();
        if (!r.error && r.data.session) return syncUp(r.data.session.user);
      }
    } catch {}
  }
  S.syncFlow = true; S.authMode = m.linked ? 'signin' : 'signup'; S.authEmail = m.linked?.email || ''; S.authMsg = null;
  try { sb.auth.startAutoRefresh(); } catch {}
  render(true); scrollTo(0, 0);
}
async function drainOutbox(ms) { flushAll(); for (const end = Date.now() + ms; (OB.pending.size || OB.inflight.size) && Date.now() < end;) await sleep(100); return !OB.pending.size && !OB.inflight.size; }
function syncSheet(text) {
  if ($('#sheet').hidden || !$('#sync-t')) openSheet(`<div class="sync-box"><div class="sync-ring" aria-hidden="true"></div><h3>Going online</h3><p class="muted" id="sync-t"></p></div>`);
  const t = $('#sync-t'); if (t) t.textContent = text;
}
async function syncUp(u) {
  if (S.syncing) return; S.syncing = true; S.syncFlow = false;
  const m = readMode() || { mode: 'local', linked: null };
  const fresh = !m.linked || m.linked.id !== u.id;
  writeMode({ ...m, mode: 'syncing', target: u.id });
  syncSheet('Saving what’s on this phone…');
  try {
    if (!S.loaded || !S.local) { S.local = true; S.user = LOCAL_USER; await loadLocal(); }
    if (!(await drainOutbox(8000))) throw new Error('local-writes');
    const local = { profile: clone(S.profile), library: clone(S.library), sessions: clone([...S.sessions.values()]), splits: clone([...S.splits.values()]), dirty: new Set(LDIRTY) };
    /* from here every save goes to the account */
    S.local = false; S.user = u; DEV.sid = null;
    try { const { data } = await sb.auth.getSession(); if (data.session) DEV.sid = jwtSid(data.session); } catch {}
    syncSheet('Checking your account…');
    let pr = await sb.from('profiles').select('*').eq('id', u.id).maybeSingle(); if (pr.error) throw pr.error;
    if (!pr.data) { pr = await sb.from('profiles').insert({ id: u.id }).select().single(); if (pr.error) throw pr.error; await sb.rpc('restore_default_exercises'); }
    const serverLib = (await fetchAll(() => sb.from('exercises').select('*').order('name'))).map(exFromDb);
    const plan = planSync(local, serverLib, { fresh });
    const sv = await sb.from('splits').select('id'); if (sv.error) throw sv.error;
    const have = new Set((sv.data || []).map(x => x.id)), adding = plan.splits.filter(x => !have.has(x.id)).length;
    if (have.size + adding > SPLIT_MAX) throw Object.assign(new Error('split-limit'), { user: `Your account has ${plural(have.size, 'split')} and this phone has ${adding} more. Synergym keeps up to ${SPLIT_MAX}: delete some on this phone, then go online again. Everything is still on this phone.` });
    const server = profFromDb(pr.data);
    S.library = plan.library; S.sessions = new Map(plan.sessions.map(x => [x.id, x])); S.edit = null; S.splits = new Map(plan.splits.map(x => [x.id, x]));
    S.profile = { ...plan.profile, username: server.username, activeSession: server.activeSession, onboarded: plan.profile.onboarded || server.onboarded };
    const n = plan.upload.size;
    SYNC_FAILED.length = 0;
    for (const k of plan.upload) { OB.pending.add(k); }
    persistOutbox(); flushAll();
    /* give up (keeping everything on the phone) if a record is rejected, the connection drops, or the server
       keeps failing for 15 seconds */
    let failSince = 0;
    for (const end = Date.now() + 180000; OB.pending.size || OB.inflight.size;) {
      syncSheet(`Uploading ${Math.max(0, n - OB.pending.size - OB.inflight.size)} of ${n}…`);
      if (SYNC_FAILED.length) throw new Error('Rejected: ' + SYNC_FAILED.join(', '));
      if (OB.failing) { failSince = failSince || Date.now(); if (!navigator.onLine || Date.now() - failSince > 15000) throw new Error('upload'); } else failSince = 0;
      if (Date.now() > end) throw new Error('timeout');
      await sleep(250);
    }
    if (SYNC_FAILED.length) throw new Error('Rejected: ' + SYNC_FAILED.join(', '));
    syncSheet('Almost done…');
    await loadAll();
    await ldb.clearLocal(); writeMode(null); LDIRTY.clear();
    S.loaded = true; S.syncing = false; claimDevice();
    closeSheet(); go('today', null, { replace: true });
    const ns = [...plan.upload].filter(k => k.startsWith('s:')).length;
    toast(ns ? `You’re online. ${plural(ns, 'session')} synced.` : 'You’re online. Everything is in sync.');
    if (!S.profile.username) setTimeout(() => changeUsername(true), 900);
  } catch (e) {
    console.error(e); reportError('Go online failed: ' + (e && e.message), e && e.stack);
    for (const t of OB.timers.values()) clearTimeout(t); OB.timers.clear(); OB.pending.clear(); OB.failing = false;
    try { if (S.user && !S.user.local) localStorage.removeItem('sg-outbox-' + S.user.id); } catch {}
    writeMode({ ...m, mode: 'local' });
    S.syncing = false; closeSheet();
    await startLocal();
    toast(e && e.user || 'Couldn’t finish going online. Everything is still on this phone. Try again with a steady connection.');
  } finally { S.syncing = false; }
}
/* restore missing starter exercises on the phone */
function restoreDefaultsLocal() {
  let n = 0;
  for (const [name, muscle, kind] of DEFAULT_EXERCISES) {
    const e = S.library.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!e) { const x = { id: uuid(), name, muscle, kind, archived: false, isDefault: true, oneRm: null, oneRmAt: null }; S.library.push(x); queue('x:' + x.id, 0); n++; }
    else if (e.archived && e.isDefault) { e.archived = false; queue('x:' + e.id, 0); n++; }
  }
  render(false); toast(n ? `Restored ${plural(n, 'exercise')}` : 'Your default list is complete');
}
function deleteLocalSheet() {
  openSheet(`<div class="sh-h"><h3>Delete the data on this phone?</h3>${xBtn()}</div>
  <p class="muted">This permanently deletes every session, exercise, split and setting stored on this phone. ${readMode()?.linked ? 'Your online account keeps what it had before you went offline.' : OFFLINE ? 'Nothing else has a copy, except a backup you saved.' : 'You have no online account, so nothing else has a copy.'} Export first if you want one. Type DELETE to confirm.</p>
  <div class="form" style="margin-top:14px"><input class="field" id="del-c" autocomplete="off" placeholder="DELETE"></div>
  <div class="btns">${OFFLINE ? '<button class="btn line" data-act="backup" style="margin-right:auto">Back up first</button>' : '<button class="btn line" data-act="export" data-f="json" style="margin-right:auto">Export first</button>'}<button class="btn danger" id="del-go">Delete</button></div>`, r => {
    r.querySelector('#del-go').onclick = async () => {
      if (r.querySelector('#del-c').value.trim() !== 'DELETE') return toast('Type DELETE to confirm');
      await leaveLocal(); toast('Deleted from this phone');
    };
  });
}
/* forget the offline account and go back to the login screen */
async function leaveLocal() {
  for (const t of OB.timers.values()) clearTimeout(t); OB.timers.clear(); OB.pending.clear(); OB.failing = false;
  try { localStorage.removeItem('sg-outbox-local'); } catch {}
  try { await ldb.clearLocal(); } catch {}
  writeMode(null); LDIRTY.clear(); closeSheet();
  resetState(); S.local = false; S.syncFlow = false; S.authMode = 'signin'; S.authMsg = null;
  if (OFFLINE) { S.view = 'today'; S.arg = null; try { history.replaceState(history.state, '', '/'); } catch {} return startOfflineNew(); }
  try { sb && sb.auth.startAutoRefresh(); } catch {}
  go('today', null, { replace: true });
}

/* the installed phone app behaves like a native one: the screen never zooms (pinch, double tap, or the
   automatic zoom when a text box gets focus) and the layout always fits the screen's width. A normal browser
   tab keeps zoom, which people may need to read. */
function lockAppZoom() {
  if (!standalone() || !coarse.matches) return;
  document.documentElement.classList.add('app-mode');
  const m = document.querySelector('meta[name="viewport"]');
  if (m) m.content = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  /* iOS ignores user-scalable for pinches; its gesture events can still be cancelled */
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
}

/* ================= boot ================= */
function resetState() {
  Object.assign(S, { user: null, loaded: false, loadError: null, profile: { ...DEFAULT_PROFILE }, library: [], sessions: new Map(), splits: new Map(), shared: [], recipients: new Map(), rest: null, link: null, q: '', hf: HF0(), exq: '', exm: '' });
  OB.pending.clear(); OB.inflight.clear(); for (const t of OB.timers.values()) clearTimeout(t); OB.timers.clear(); OB.failing = false;
}
async function startApp() {
  S.loaded = false; S.loadError = null; render(false);
  const uid = S.user.id, snap = !S.claim && await readSnap(uid);
  if (!S.user || S.user.id !== uid || S.local) return;
  if (snap) {
    /* open from the copy on this device straight away; the server's data follows */
    applySnap(snap); restoreOutbox(); afterLoad();
    const t = S.profile.onboarded && pendingPublic();
    if (t) go('public', t, { replace: true }); else route(true);
    const was = dataNow();
    try { await loadAll(); }
    catch (e) { console.warn(e); if (S.user && S.user.id === uid) toast(navigator.onLine ? 'Couldn’t refresh. Showing what’s saved on this phone.' : 'Offline · showing what’s saved on this phone'); return; }
    if (!S.user || S.user.id !== uid) return;
    checkDevice(S.profile.activeSession);
    const offered = offerNewWidgets();
    if (offered || !sameData(dataNow(), was)) { applyProfile(); snapSoon(500); soft(); }
    loadShared();
    return;
  }
  restoreOutbox();
  try { await loadAll(); }
  catch (e) { console.error(e); S.loadError = navigator.onLine ? (e.message || 'The server didn’t respond.') : 'You’re offline. Connect and try again.'; return render(true); }
  afterLoad(); offerNewWidgets(); snapSoon(500); loadShared();
  if (S.claim) { S.claim = false; claimDevice(); } else checkDevice(S.profile.activeSession);
  const t = S.profile.onboarded && pendingPublic();
  if (t) return go('public', t, { replace: true });
  route(true);
}
function boot() {
  setSplashHooks({ render, playEnter }); setOpeningHooks({ enter: () => playEnter($('#view')) }); mountTierDefs();
  initGlass(); initPace(); initLens({ calm }); initBadgeRest(); initFringe({ calm });
  /* the service worker lets the app open without a connection */
  /* (not in the bundled Android app: its files are already on the phone, and a new version comes as a new APK) */
  nativeBoot();
  if ('serviceWorker' in navigator && import.meta.env.PROD && !bundled()) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(r => { if (r && r.active) r.active.postMessage('refresh-shell'); }).catch(() => {}));
  /* reminders were removed in 0.1.7: a phone that had signed up for them stops listening */
  navigator.serviceWorker?.getRegistration?.().then(r => r && r.pushManager && r.pushManager.getSubscription()).then(sub => sub && sub.unsubscribe()).catch(() => {});
  document.body.insertAdjacentHTML('beforeend', '<div id="net" role="status" hidden></div>');
  markDark();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { markDark(); if (themePref() === 'auto') render(false); });
  history.replaceState({ d: 0 }, '', location.pathname + location.search + location.hash);
  lockAppZoom();
  /* pulling past the top or bottom stretches the page and springs back, as on iOS */
  HE = homeEditor();
  SW = swipeRows({ enabled: () => coarse.matches && S.loaded && $('#sheet').hidden, buzz, reduced });
  swipeSets({ enabled: () => S.view === 'session' && $('#sheet').hidden && !S.link && !locked(cur()), onDone: toggleDone, onDelete: (id, row) => foldOut(row, () => removeSet(id)), buzz, reduced });
  LG = liveGestures({ enabled: () => S.view === 'session' && $('#sheet').hidden && liveOn(cur()), buzz, calm, x: lvX,
    log: id => { lvLearnt(); toggleDone(id); }, del: id => { lvLearnt(); removeSet(id); }, all: lvAll, drop: lvDrop, move: (a, b) => moveIn('items', a, b), menu: setMenu, low: () => ACT['lv-low'](), canPull: () => !lvWide.matches, fold: foldOut, redraw: () => render(false) });
  pullAway({ canPull: e => coarse.matches && S.view === 'session' && $('#sheet').hidden && scrollY <= 0 && !!e.target.closest('.s-top,.s-meta,.s-now,.lv-meta') && !e.target.closest('button,input') && !cur()?.endedAt,
    text: 'Minimise', buzz, run: () => go('today') });
  HM = holdMenu($('#nav'), { items: tabItems, theme: hmTheme, buzz, calm });
  dockDrag($('#nav'), { enabled: () => onPhone() && S.loaded && $('#sheet').hidden, menu: HM,
    onPick: (el, again) => go(tabView(el), null, { replace: again }),
    /* sliding turns the page under the finger, one step back however many tabs it passes; not where that would stutter */
    onSlide: calm() ? null : (el, first) => go(tabView(el), null, { replace: !first }), buzz, calm, changing: () => vtNow });
  liquidInit({ isCalm: calm });
  /* every switch can be slid along too, and an on/off one dragged across */
  segDrag({ buzz });
  switchDrag({ buzz });
  chartScrub({ buzz });
  /* weight and reps: slide them to dial them (tap still types) */
  ND = numberDial({ enabled: () => S.view === 'session' && $('#sheet').hidden && !S.link, unit, reduced, distStep: el => { const s = cur(), f = s && findSet(s, el.dataset.set); return f ? LV_STEP.cd(exOf(f.it.exId)) : .1; },
    click: (ev, dir) => { haptic(soundLag()); sound({ step: 'dial', mid: 'dialMid', major: 'dialMajor', stop: 'dialStop' }[ev], { dir }); } });
  /* steppers repeat while held */
  holdRepeat({ run: el => { const fn = ACT[el.dataset.act]; if (!fn) return false; try { return fn(el, null) !== false; } catch (err) { console.error(err); return false; } } });
  /* held: the rest button offers a length (before feelTaps, so the click a hold ends with isn't felt as a tap) */
  longPress({ run: el => { if (el.dataset.act === 'rest-fab') return openRestPick(el);
    if (el.dataset.act === 'lb-pick') { buzz(10); try { localStorage.setItem(HELD, '1'); } catch { /* storage off: the tip just stays */ } $('.lb-tip')?.remove(); return lbMenu(el.dataset.k); }
    if (el.classList.contains('exrow')) { buzz(10); return ACT['edit-ex'](el); }
    const x = el.closest('.ex[data-item]'); if (x && !S.link) { buzz(10); itemMenu(x.dataset.item); } } });
  /* every tap is felt and heard (after the slides above, which swallow the click a slide ends with) */
  feelTaps();
  prepareSound({ awake: () => !!S.rest });
  reorderDrag({ onMove: moveIn, enabled: () => !S.link && !S.spLink, buzz, reduced });
  if (coarse.matches) rubberBand($('#view'), { ios: isIOS(), reduced, held: () => HE.busy() });
  const mode = readMode();
  if (mode && mode.mode === 'local') startLocal(); else if (OFFLINE) startOfflineNew(); else route(true);
  if (mode && mode.mode === 'syncing') S.pendingSync = mode;
  if (!sb) return;
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') { S.recover = true; S.authMsg = null; render(false); }
    const u = session?.user || null;
    if (session) DEV.sid = jwtSid(session);
    setTimeout(() => {
      /* offline: the account is ignored, except when going online (or finishing an interrupted go-online) */
      if (S.pendingSync) {
        const m = S.pendingSync; S.pendingSync = null;
        if (u && u.id === m.target) { S.authReady = true; S.local = true; S.user = LOCAL_USER; syncUp(u); }
        else { writeMode({ ...m, mode: 'local' }); startLocal().then(() => toast('Log in again in Settings › Go online to finish syncing.')); }
        return;
      }
      if (S.local || S.syncing) { if (S.syncFlow && u && event === 'SIGNED_IN') syncUp(u); return; }
      /* the splash plays for a sign-in from the login page, not when a reload restores the session */
      const first = !S.authReady; S.authReady = true;
      if (u && (!S.user || S.user.id !== u.id)) { const fresh = event === 'SIGNED_IN' && !first; if (fresh) splashIn(); resetState(); S.user = u; S.claim = fresh; startApp(); }
      else if (u) { S.user = u; }
      else if (!u && S.user) { clearTimeout(snapT); clearSnaps(); resetState(); S.recover = false; S.authMode = 'signin'; S.authMsg = S.kickMsg ? { text: S.kickMsg, err: false } : null; S.kickMsg = null; go('today', null, { replace: true }); }
      else render(first);
    }, 0);
  });
}
/* the app's files loaded: theme.js can stop retrying them */
try { sessionStorage.removeItem('sg-retry'); } catch {}
boot();
