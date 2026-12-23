import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupJSON, csvCell, csvText, csvHead, EXPORT_VERSION } from '../../src/lib/exporter.js';
import { parseImport } from '../../src/lib/importer.js';
import { DEFAULT_PROFILE } from '../../src/lib/profile.js';

/* an account using every kind of stored data the app has: when a feature adds data, add it here too */
function account() {
  const squat = { id: 'x1', name: 'Back Squat', muscle: 'Quads', kind: 'w', archived: false, isDefault: false, note: 'Belt, low bar', oneRm: 150, oneRmAt: 1700000000000 };
  const run = { id: 'x2', name: 'Run', muscle: 'Cardio', kind: 'c', archived: false, isDefault: false, note: '', oneRm: null, oneRmAt: null };
  const split = { id: 'sp1', name: 'Push / Pull / Legs', description: 'Three days', days: [{ id: 'd1', type: 'Legs', rest: false, same: false,
    exercises: [{ id: 'e1', exId: 'x1', name: 'Back Squat', muscle: 'Quads', kind: 'w', sets: 4, reps: '5-8', g: null }] }], shareToken: null, copiedFrom: null };
  const t0 = Date.UTC(2026, 10, 20, 8);
  const sessions = [
    { id: 's1', name: 'Legs', startedAt: t0, endedAt: t0 + 3480000, notes: 'Felt strong, "deep" reps', splitId: 'sp1', splitDay: 0, deload: true,
      items: [{ id: 'i1', exId: 'x1', tags: ['belt', 'paused'],
        wu: [{ id: 'w1', w: 60, r: 5, done: true }],
        sets: [{ id: 'a1', w: 120, r: 8, done: true, rir: 2 }, { id: 'a2', w: 122.5, r: 8, done: true, rir: 4, g: 'g1' }] },
      { id: 'i2', exId: 'x2', m: ['t', 'd'], sets: [{ id: 'c1', t: 1800, d: 5000, e: 6, done: true }] }] },
    { id: 's2', name: 'Push', startedAt: t0 + 2 * 864e5, endedAt: null, notes: '', splitId: null, splitDay: null, items: [] }];
  const profile = { ...DEFAULT_PROFILE, name: 'Alex', username: 'alex', unit: 'kg', bw: 82, weekStart: 0, coachOn: false, theme: 'kanagawa', target: 4,
    restDays: ['2026-11-21'], liftGoals: [{ id: 'g1', exId: 'x1', kg: 160, by: null, at: t0, from: 150 }], bwLog: [{ t: t0, kg: 82 }],
    nextDay: { sp: 'sp1', i: 0, at: t0 }, mainSplit: 'sp1', onboarded: true, activeSession: 'device-123' };
  return { profile, library: [squat, run], sessions, splits: [split] };
}

test('a JSON backup carries a summary, its version, and leaves out what only this device knows', () => {
  const b = backupJSON(account(), Date.UTC(2026, 10, 29));
  assert.equal(b.app, 'Synergym'); assert.equal(b.version, EXPORT_VERSION);
  assert.deepEqual(b.summary, { sessions: 2, sets: 4, exercises: 2, splits: 1, unit: 'kg', from: '2026-11-20T08:00:00.000Z', to: '2026-11-22T08:00:00.000Z' });
  assert.equal('activeSession' in b.profile, false); assert.equal('onboarded' in b.profile, false);
  assert.equal(b.profile.name, 'Alex');
});

test('a JSON backup imports back with everything in it', () => {
  const d = parseImport(JSON.parse(JSON.stringify(backupJSON(account()))));
  assert.ok(d && !d.error);
  const ex = d.library.find(x => x.name === 'Back Squat');
  assert.equal(ex.note, 'Belt, low bar'); assert.equal(ex.oneRm, 150);
  const s = d.sessions.find(x => x.name === 'Legs');
  assert.equal(s.deload, true); assert.equal(s.notes, 'Felt strong, "deep" reps');
  assert.equal(s.splitId, d.splits[0].id); assert.equal(s.splitDay, 0);
  const it = s.items.find(x => x.exId === ex.id);
  assert.deepEqual(it.tags, ['belt', 'paused']);
  assert.equal(it.wu.length, 1); assert.equal(it.wu[0].w, 60);
  assert.deepEqual(it.sets.map(x => x.rir), [2, 4]);
  const cardio = s.items.find(x => x.exId !== ex.id);
  assert.equal(cardio.sets[0].t, 1800); assert.equal(cardio.sets[0].d, 5000); assert.equal(cardio.sets[0].e, 6);
  assert.equal(d.profile.weekStart, 0); assert.equal(d.profile.coachOn, false); assert.equal(d.profile.theme, 'kanagawa');
  assert.deepEqual(d.profile.restDays, ['2026-11-21']);
  assert.equal(d.profile.liftGoals.length, 1); assert.equal(d.profile.liftGoals[0].exId, ex.id);
  assert.equal(d.profile.nextDay.sp, d.splits[0].id); assert.equal(d.profile.mainSplit, d.splits[0].id);
  /* the live session comes back finished an hour after it started */
  assert.ok(d.sessions.find(x => x.name === 'Push').endedAt > 0);
});

test('a backup from before the summary (version 3) still imports', () => {
  const old = backupJSON(account()); delete old.summary;
  const d = parseImport({ ...old, version: 3 });
  assert.ok(d && !d.error); assert.equal(d.sessions.length, 2);
});

test('CSV cells are quoted when needed and never read as formulas', () => {
  assert.equal(csvCell('Bench Press'), 'Bench Press');
  assert.equal(csvCell('Felt strong, "deep" reps'), '"Felt strong, ""deep"" reps"');
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell('-5'), "'-5");
  assert.equal(csvCell(null), '');
  assert.equal(csvText([['a', 'b'], [1, 'x\ny']]), 'a,b\n1,"x\ny"');
});

test('the CSV columns name their units', () => {
  const h = csvHead('lb', 'mi');
  assert.ok(h.includes('weight_lb') && h.includes('e1rm_lb') && h.includes('distance_mi'));
  for (const c of ['split', 'day', 'deload', 'session_min', 'set_type', 'rir', 'pr', 'notes']) assert.ok(h.includes(c), c);
});
