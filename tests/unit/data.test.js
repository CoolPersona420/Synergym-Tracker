import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSession, cleanDays } from '../../src/lib/sanitize.js';
import { parseImport } from '../../src/lib/importer.js';
import { profFromDb, profToDb, DEFAULT_PROFILE } from '../../src/lib/profile.js';
import { isNoise, redactPath } from '../../src/lib/telemetry.js';

test('sessions are cleaned: bad sets dropped, numbers forced, limits applied', () => {
  const s = cleanSession({ id: 'a', startedAt: 1000, items: [{ exId: 'x', sets: [{ id: 's', w: '80', r: '8.4' }, null, { w: -5, r: 3 }] }, { sets: [] }], notes: 7 });
  assert.equal(s.items.length, 1);
  assert.deepEqual(s.items[0].sets.map(x => [x.w, x.r]), [[80, 8], [0, 3]]);
  assert.equal(s.notes, '');
  assert.equal(cleanSession(null), null);
});

test('split days are capped and defaulted', () => {
  const d = cleanDays([{ type: 'Push', exercises: [{ name: 'Bench', sets: 99, reps: 8 }] }]);
  assert.equal(d[0].exercises[0].sets, 20);
  assert.equal(d[0].exercises[0].reps, '8');
  assert.deepEqual(cleanDays('nope'), []);
});

test('profile round-trips through its database row, bodyweight log included', () => {
  const p = { ...DEFAULT_PROFILE, unit: 'lb', bw: 81.234, bwLog: [{ d: '2026-10-20', kg: 81.2 }], widgets: ['week:m'] };
  const back = profFromDb(profToDb(p));
  assert.equal(back.unit, 'lb'); assert.equal(back.bw, 81.23);
  assert.deepEqual(back.bwLog, [{ d: '2026-10-20', kg: 81.2 }]);
  assert.deepEqual(back.widgets, ['week:m']);
  assert.equal(profToDb({ ...DEFAULT_PROFILE }).bw_log, null);
});

test('the split you switched to is kept beside the day picked as up next, with or without one', () => {
  const day = { sp: 'a', i: 2, at: 9 }, of = p => profToDb({ ...DEFAULT_PROFILE, ...p }).next_day, back = p => { const b = profFromDb(profToDb({ ...DEFAULT_PROFILE, ...p })); return [b.nextDay, b.mainSplit]; };
  assert.equal(of({}), null); assert.deepEqual(of({ mainSplit: 'm' }), { main: 'm' }); assert.deepEqual(of({ nextDay: day }), day);
  assert.deepEqual(back({}), [null, null]); assert.deepEqual(back({ mainSplit: 'm' }), [null, 'm']);
  assert.deepEqual(back({ nextDay: day }), [day, null]); assert.deepEqual(back({ nextDay: day, mainSplit: 'm' }), [day, 'm']);
  assert.equal(profFromDb({ next_day: { main: 7 } }).mainSplit, null);
});

test('an export parses with fresh ids and every reference remapped', () => {
  const file = {
    app: 'Synergym', version: 3, exportedAt: '2026-10-01T10:00:00Z',
    profile: { unit: 'kg', bw: 80, nextDay: { sp: 'sp1', i: 1, at: 5 }, mainSplit: 'sp1' },
    library: [{ id: 'e1', name: 'Bench Press', muscle: 'Chest', kind: 'w' }, { id: 'e2', name: 'bench press', muscle: 'Chest' }, { id: 'e3', name: 'Pull-up', kind: 'bw' }],
    sessions: [{ id: 's1', startedAt: 1000, items: [{ id: 'i', exId: 'e2', sets: [{ id: 'a', w: 80, r: 8 }] }, { id: 'j', exId: 'gone', sets: [] }], splitId: 'sp1', splitDay: 1 }],
    splits: [{ id: 'sp1', name: 'PPL', days: [{ type: 'Push', exercises: [{ exId: 'e1', name: 'Bench Press', sets: 3, reps: '8' }] }] }]
  };
  const d = parseImport(file);
  assert.equal(d.library.length, 2, 'duplicate names merge');
  const bench = d.library.find(e => e.name === 'Bench Press');
  assert.notEqual(bench.id, 'e1');
  assert.equal(d.sessions[0].items.length, 1, 'items for unknown exercises are dropped');
  assert.equal(d.sessions[0].items[0].exId, bench.id);
  assert.equal(d.sessions[0].splitId, d.splits[0].id);
  assert.equal(d.splits[0].days[0].exercises[0].exId, bench.id);
  assert.equal(d.profile.nextDay.sp, d.splits[0].id); assert.equal(d.profile.mainSplit, d.splits[0].id);
  assert.ok(d.sessions[0].endedAt > d.sessions[0].startedAt);
});

test('lift goals: cleaned, one per exercise, round-trip the database row, and follow their exercise on import', () => {
  const g = [{ id: 'a', exId: 'sq', kg: 150, by: 0, at: 5, from: 120 }, { exId: 'sq', kg: 160 }, { exId: 'bp', kg: -1 }, { exId: 'dl', kg: '200' }, null];
  const clean = profFromDb(profToDb({ ...DEFAULT_PROFILE, liftGoals: g })).liftGoals;
  assert.deepEqual(clean.map(x => [x.exId, x.kg, x.by, x.from]), [['sq', 150, null, 120], ['dl', 200, null, null]]);
  assert.equal(profToDb({ ...DEFAULT_PROFILE, liftGoals: [] }).lift_goals, null);
  /* the coach is on unless switched off */
  assert.equal(profFromDb({}).coachOn, true);
  assert.equal(profFromDb(profToDb({ ...DEFAULT_PROFILE, coachOn: false })).coachOn, false);
  const d = parseImport({ app: 'Synergym', library: [{ id: 'old-sq', name: 'Back Squat', kind: 'w' }], sessions: [], splits: [],
    profile: { liftGoals: [{ id: 'g', exId: 'old-sq', kg: 150, at: 1 }, { id: 'h', exId: 'gone', kg: 100, at: 1 }] } });
  assert.equal(d.profile.liftGoals.length, 1);
  assert.equal(d.profile.liftGoals[0].exId, d.library[0].id);
});

test('files that are not exports are rejected', () => {
  assert.equal(parseImport(null), null);
  assert.equal(parseImport({ app: 'Other', sessions: [{}] }), null);
  assert.equal(parseImport({ app: 'Synergym', library: [], sessions: [], splits: [] }), null);
});

test('error noise is ignored and ids are redacted from paths', () => {
  assert.equal(isNoise('Script error.'), true);
  assert.equal(isNoise('x', 'at chrome-extension://abc/x.js'), true);
  assert.equal(isNoise('TypeError: x is undefined', 'at main.js'), false);
  assert.equal(redactPath('/s/2f1c6d5e-1b2a-4c3d-9e8f-0a1b2c3d4e5f'), '/s/:id');
  assert.equal(redactPath('/today'), '/today');
});

test('the browser prefix is stripped and repeats are reported once', () => {
  const sent = [], listeners = {};
  globalThis.addEventListener = (t, f) => { listeners[t] = f; };
  globalThis.location = { pathname: '/s/2f1c6d5e-1b2a-4c3d-9e8f-0a1b2c3d4e5f' };
  return import('../../src/lib/telemetry.js').then(({ trackErrors }) => {
    const report = trackErrors(e => sent.push(e), { max: 2 });
    listeners.error({ message: 'Uncaught TypeError: x is not a function', error: { stack: 'at a (main.js:1:1)' } });
    listeners.error({ message: 'Uncaught TypeError: x is not a function', error: { stack: 'at b (main.js:9:9)' } });
    report('second'); report('third');
    assert.deepEqual(sent.map(e => e.message), ['TypeError: x is not a function', 'second']);
    assert.equal(sent[0].path, '/s/:id');
  });
});

test('the week can start on Monday, Sunday or Saturday', async () => {
  const { weekStart, shiftWeek, setWeekStart } = await import('../../src/lib/util.js');
  const wed = new Date(2026, 9, 28, 15).getTime(), day = t => new Date(t).getDay();
  assert.equal(day(weekStart(wed)), 1, 'Monday by default');
  setWeekStart(0); assert.equal(day(weekStart(wed)), 0); assert.equal(new Date(weekStart(wed)).getDate(), 25);
  /* Sunday itself starts its own week */
  assert.equal(weekStart(new Date(2026, 10, 1, 9).getTime()), new Date(2026, 10, 1).getTime());
  setWeekStart(6); assert.equal(new Date(weekStart(wed)).getDate(), 24); assert.equal(day(shiftWeek(wed, 1)), 6);
  setWeekStart('nonsense'); assert.equal(day(weekStart(wed)), 1);
  assert.equal(profFromDb({}).weekStart, 1);
  assert.equal(profFromDb({ week_start: 0 }).weekStart, 0);
  assert.equal(profFromDb({ week_start: 3 }).weekStart, 1);
  assert.equal(profToDb({ ...DEFAULT_PROFILE, weekStart: 6 }).week_start, 6);
});

test('an empty set stays empty when a session is loaded, and one saved as zeros is empty again', async () => {
  const { num } = await import('../../src/lib/sanitize.js');
  assert.equal(num(null), null); assert.equal(num(''), null); assert.equal(num(undefined), null); assert.equal(num('0'), 0); assert.equal(num(2.5), 2.5); assert.equal(num('x'), null);
  const set = o => cleanSession({ id: 'a', startedAt: 1, items: [{ id: 'i', exId: 'e', sets: [{ id: 's', ...o }] }] }).items[0].sets[0];
  assert.deepEqual([set({ w: null, r: null, pw: 80, pr: 8 }).w, set({ w: null, r: null, pw: 80, pr: 8 }).r], [null, null]);
  assert.deepEqual([set({ w: 0, r: 0, pw: 80, pr: 8 }).w, set({ w: 0, r: 0, pw: 80, pr: 8 }).r], [null, null]);
  /* a done set, and a bodyweight set with reps, keep their numbers */
  assert.deepEqual([set({ w: 0, r: 12, done: true }).w, set({ w: 0, r: 12, done: true }).r], [0, 12]);
  assert.deepEqual([set({ w: 80, r: 0 }).w, set({ w: 80, r: 0 }).r], [80, null]);
});

test('warm-up sets are kept apart from the working sets, and an exercise note comes through an import', async () => {
  const { cleanSession } = await import('../../src/lib/sanitize.js');
  const s = cleanSession({ id: 's', items: [{ id: 'i', exId: 'x', sets: [{ id: 'a', w: 80, r: 5, done: true }], wu: [{ id: 'w1', w: 40, r: 8, done: true, g: 'zz' }, null, 'junk'] }] });
  assert.equal(s.items[0].sets.length, 1);
  assert.deepEqual(s.items[0].wu.map(x => [x.id, x.w, x.r, x.done, x.g]), [['w1', 40, 8, true, null]]);
  /* no warm-ups: no wu at all */
  assert.equal('wu' in cleanSession({ id: 's', items: [{ id: 'i', exId: 'x', sets: [], wu: [] }] }).items[0], false);
  const d = parseImport({ app: 'Synergym', library: [{ id: 'b', name: 'Bench Press', kind: 'w', note: '  Grip one finger out  ' }], sessions: [], splits: [] });
  assert.equal(d.library[0].note, 'Grip one finger out');
});

test('reps in reserve is kept on a set, from 0 to 4 (4 meaning 4 or more)', async () => {
  const { cleanSet } = await import('../../src/lib/sanitize.js');
  assert.equal(cleanSet({ id: 'a', w: 80, r: 5, done: true, rir: 2 }).rir, 2);
  assert.equal(cleanSet({ id: 'a', w: 80, r: 5, done: true, rir: 9 }).rir, 4);
  assert.equal('rir' in cleanSet({ id: 'a', w: 80, r: 5, done: true, rir: -1 }), false);
  assert.equal('rir' in cleanSet({ id: 'a', w: 80, r: 5, done: true }), false);
});

test('what’s new for the update popup comes from the release notes: the first bold titles of that version', async () => {
  const { highlights } = await import('../../src/lib/whatsnew.js');
  const notes = `# Notes\n\n## 0.2.0-alpha · 1 Dec\n\n**Title**\n\n- **One thing (issue #2):** a\n  more\n- **Two things:** b\n- plain line\n- **Three (issues #3, #4)** c\n- **Four:** d\n\n## 0.1.9-alpha · 1 Nov\n\n- **Old:** x\n`;
  assert.deepEqual(highlights(notes, '0.2.0-alpha'), ['One thing', 'Two things', 'Three']);
  assert.deepEqual(highlights(notes, '0.1.9-alpha'), ['Old']);
  assert.deepEqual(highlights(notes, '9.9.9'), []);
  assert.deepEqual(highlights('', '0.2.0-alpha'), []);
});

test('an item from an older version keeps no machine: tags are the only labels', () => {
  const s = cleanSession({ id: 'a', items: [{ id: 'i', exId: 'x', mc: 'b2', tags: ['Hammer'], sets: [{ id: 's', w: 20, r: 10 }] }] });
  assert.ok(!('mc' in s.items[0]));
  assert.deepEqual(s.items[0].tags, ['Hammer']);
});
test('an item keeps up to 8 labels, each once, trimmed to 20 characters', () => {
  const s = cleanSession({ id: 'a', items: [{ id: 'i', exId: 'x', tags: ['Belt', ' belt ', 'Paused', '', null, 'x'.repeat(30), ...Array.from({ length: 10 }, (_, k) => 'T' + k)], sets: [] }, { id: 'j', exId: 'y', tags: 'nope', sets: [] }] });
  assert.deepEqual(s.items[0].tags, ['Belt', 'Paused', 'x'.repeat(20), 'T0', 'T1', 'T2', 'T3', 'T4']);
  assert.ok(!('tags' in s.items[1]));
});
