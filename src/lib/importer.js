import { uuid } from './util.js';
import { num, cleanSession, cleanDays, cleanKind } from './sanitize.js';
import { DEFAULT_PROFILE, profFromDb, profToDb, cleanArchive } from './profile.js';

export const SPLIT_MAX = 6;

/* import replaces everything: the file is read and checked here, a warning shows what will be lost, and the
   swap happens in one database transaction (import_replace), so a failure leaves the current data untouched.
   Every row gets a fresh id so a file from another account can't collide with existing rows */
export function parseImport(d, fallbackBw = 75) {
  if (!d || typeof d !== 'object' || (d.app && d.app !== 'Synergym')) return null;
  const lib = Array.isArray(d.library) ? d.library : [], ss = Array.isArray(d.sessions) ? d.sessions : [], sps = Array.isArray(d.splits) ? d.splits : [];
  if (!lib.length && !ss.length && !sps.length) return null;
  const exId = new Map(), byName = new Map(), library = [];
  for (const x of lib.slice(0, 2000)) {
    if (!x || typeof x !== 'object') continue;
    const name = String(x.name || '').trim().slice(0, 60); if (!name) continue;
    let e = byName.get(name.toLowerCase());
    if (!e) {
      e = { id: uuid(), name, muscle: String(x.muscle || 'Full body').trim().slice(0, 30) || 'Full body', kind: cleanKind(x.kind), archived: !!x.archived, isDefault: !!x.isDefault, note: typeof x.note === 'string' ? x.note.trim().slice(0, 200) : '', oneRm: num(x.oneRm) > 0 && num(x.oneRm) < 2000 ? num(x.oneRm) : null, oneRmAt: num(x.oneRmAt) };
      byName.set(name.toLowerCase(), e); library.push(e);
    }
    exId.set(String(x.id), e.id);
  }
  const spId = new Map(), splits = [];
  /* an account keeps at most SPLIT_MAX splits */
  if (sps.filter(x => x && typeof x === 'object').length > SPLIT_MAX) return { error: `This file has ${sps.length} splits. Synergym keeps up to ${SPLIT_MAX}; delete some in the app that made it, export again, then import.` };
  for (const x of sps.slice(0, 200)) {
    if (!x || typeof x !== 'object') continue;
    const id = uuid(); spId.set(String(x.id), id);
    const days = cleanDays(x.days); for (const dd of days) for (const e of dd.exercises) e.exId = e.exId ? exId.get(String(e.exId)) || null : null;
    splits.push({ id, name: String(x.name || '').trim().slice(0, 60) || 'Untitled split', description: String(x.description || '').slice(0, 1000), days, shareToken: null, copiedFrom: x.copiedFrom ? String(x.copiedFrom).slice(0, 40) : null });
  }
  /* deleted splits that sessions still point at come along too, under new ids */
  const archive = {};
  for (const [old, v] of Object.entries(cleanArchive(d.profile && d.profile.splitArchive))) if (!spId.has(old)) { const id = uuid(); spId.set(old, id); archive[id] = v; }
  const sessions = [];
  for (const raw of ss.slice(0, 20000)) {
    const s = cleanSession(raw); if (!s) continue;
    s.id = uuid(); s.splitId = s.splitId ? spId.get(String(s.splitId)) || null : null; if (!s.splitId) s.splitDay = null;
    s.items = s.items.filter(it => exId.has(String(it.exId))).map(it => ({ ...it, exId: exId.get(String(it.exId)) }));
    if (!s.endedAt) s.endedAt = s.startedAt + 3600000;
    sessions.push(s);
  }
  const p = d.profile && typeof d.profile === 'object' ? { ...DEFAULT_PROFILE, ...profFromDb(profToDb({ ...DEFAULT_PROFILE, ...d.profile, bw: num(d.profile.bw) || fallbackBw })) } : null;
  if (p && p.nextDay) { const sp = spId.get(String(p.nextDay.sp)); p.nextDay = sp && !archive[sp] ? { ...p.nextDay, sp } : null; }
  if (p && p.mainSplit) { const sp = spId.get(String(p.mainSplit)); p.mainSplit = sp && !archive[sp] ? sp : null; }
  if (p) p.splitArchive = archive;
  /* goals follow their exercises to the new ids; a goal for an exercise not in the file is dropped */
  if (p) p.liftGoals = p.liftGoals.filter(g => exId.has(g.exId)).map(g => ({ ...g, exId: exId.get(g.exId) }));
  if (p && Array.isArray(p.widgets)) p.widgets = p.widgets.filter(w => typeof w === 'string');
  return { library, sessions, splits, profile: p, exportedAt: Date.parse(d.exportedAt) || null };
}
