/* What Export writes.
   - JSON: a full backup that Import restores (src/lib/importer.js and import_replace): the profile, the exercise
     library, every session and every split, as the app holds them, with a short summary at the top. Fields that only
     describe this device (which device holds the account, whether setup was finished) are left out.
   - CSV: one row per set for a spreadsheet; the rows themselves are built in main.js, which knows the records and
     intensity, and turned into text here.
   When a feature adds or changes stored data, this, the importer and tests/unit/export.test.js change with it. */

export const EXPORT_VERSION = 4;
const DEVICE_ONLY = new Set(['activeSession', 'onboarded']);

const logged = st => +st.r > 0 || +st.t > 0;

export function backupJSON({ profile = {}, library = [], sessions = [], splits = [] }, now = Date.now()) {
  let sets = 0, from = Infinity, to = -Infinity;
  for (const s of sessions) {
    for (const it of s.items || []) sets += (it.sets || []).filter(logged).length + (it.wu || []).filter(logged).length;
    if (s.startedAt) { from = Math.min(from, s.startedAt); to = Math.max(to, s.startedAt); }
  }
  const iso = t => Number.isFinite(t) ? new Date(t).toISOString() : null;
  return {
    app: 'Synergym', version: EXPORT_VERSION, exportedAt: new Date(now).toISOString(),
    summary: { sessions: sessions.length, sets, exercises: library.length, splits: splits.length, unit: profile.unit || 'kg', from: iso(from), to: iso(to) },
    profile: Object.fromEntries(Object.entries(profile).filter(([k]) => !DEVICE_ONLY.has(k))),
    library, sessions, splits
  };
}

/* a spreadsheet cell: quoted when it holds a comma, quote or line break, and never read as a formula (a cell that
   starts with = + - or @ gets a leading apostrophe) */
export function csvCell(c) {
  let v = String(c ?? '');
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
export const csvText = rows => rows.map(r => r.map(csvCell).join(',')).join('\n');

/* the CSV's columns, in order; weight and distance carry the units they are in */
export const csvHead = (unit, du) => ['date', 'session', 'split', 'day', 'deload', 'session_min', 'exercise', 'muscle', 'set_type', 'set',
  'weight_' + unit, 'reps', 'rir', 'e1rm_' + unit, 'intensity', 'pr', 'group', 'time_min', 'distance_' + du, 'avg_hr', 'kcal', 'effort', 'tags', 'notes'];
