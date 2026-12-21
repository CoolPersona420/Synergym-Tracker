/* The 0.7.4 refinements: + Log beside a Logbook day's date (clear of the dock), the 1RM change kept in one piece, the
   set-by-set strip labelled and grouped by exercise, the finish summary's wording, and full names in the split editor. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';
import { openLogbook, pickDay } from './logbook.js';

const X = (name, muscle) => ({ id: crypto.randomUUID(), name, muscle, kind: 'w' });
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
function setup() {
  const bench = X('Bench Press', 'Chest'), inc = X('Incline Dumbbell Press With A Long Pause', 'Chest');
  const sp = { id: crypto.randomUUID(), name: 'PPL', days: [{ id: 'd1', type: 'Push', exercises: [bench, inc].map((e, k) => ({ id: 'e' + k, exId: e.id, name: e.name, muscle: e.muscle, kind: 'w', sets: 3, reps: '8' })) }, { id: 'd2', type: 'Pull', exercises: [] }] };
  const past = { id: crypto.randomUUID(), name: 'Push', started_at: ago(3), ended_at: ago(2.96), split_id: sp.id, split_day: 0,
    items: [{ id: 'a1', exId: bench.id, sets: [1, 2, 3].map(k => ({ id: 'a1' + k, w: 80, r: 8, done: true })) }] };
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 20e3).toISOString(), ended_at: null, split_id: sp.id, split_day: 0,
    items: [{ id: 'L1', exId: bench.id, sets: [{ id: 'q1', w: 100, r: 8, done: true }, { id: 'q2', w: null, r: null, done: false }, { id: 'q3', w: null, r: null, done: false }] },
      { id: 'L2', exId: inc.id, sets: [{ id: 'n1', w: null, r: null, done: false }, { id: 'n2', w: null, r: null, done: false }] }] };
  return { fake: new FakeSupabase({ defaults: [], exercises: [bench, inc], splits: [sp], sessions: [past, live] }), past, live, inc };
}

test('a live session: the strip is labelled and grouped, sets to do are dots; a set over your 1RM shows as one change', async ({ page }) => {
  const { fake, live } = setup();
  await login(page, fake, 'A');
  await page.goto('/session/' + live.id);
  await expect(page.locator('#wave .lbl')).toHaveText('Set by set · 2 exercises');
  await expect(page.locator('#wave rect.wb')).toHaveCount(1);
  await expect(page.locator('#wave rect.tk')).toHaveCount(4);
  /* 100×8 beats the estimate from 80×8: the old and the new value, together, on one line */
  const orm = page.locator('[data-orm="L1"] .nw');
  await expect(orm).toHaveText(/^est\. 1RM [\d.]+ → [\d.]+ kg ↑$/);
  expect(await orm.evaluate(e => new Set([...e.getClientRects()].map(r => Math.round(r.top))).size)).toBe(1);
  /* a session under a minute says "1 minute"; the targets are named for this day, next time */
  await page.click('[data-act="finish"]');
  const kv = page.locator('#sheet .fin-kv');
  await expect(kv).toContainText('minute');
  await expect(kv).not.toContainText('minutes');
  await expect(page.locator('#sheet .fin-next')).toContainText(/Push next time · (the coach’s|deload|lighter) targets/);
});

test('a finished session’s strip shows only the sets done; a Logbook day with a session offers + Log beside its date', async ({ page }) => {
  const { fake, past } = setup();
  await login(page, fake, 'A');
  await openLogbook(page);
  await pickDay(page, Date.parse(past.started_at));
  const log = page.locator('.lb-dh [data-act="lb-log"]');
  await expect(log).toHaveText('Log');
  await expect(page.locator('.lb-acts [data-act="lb-log"]')).toHaveCount(0);
  /* clear of the dock */
  const b = await log.boundingBox(), nav = await page.locator('#nav').boundingBox();
  if (nav && nav.y > b.y) expect(b.y + b.height).toBeLessThanOrEqual(nav.y);
  /* an empty day keeps its big buttons */
  await pickDay(page, Date.now() - 864e5);
  await expect(page.locator('.lb-dh [data-act="lb-log"]')).toHaveCount(0);
  await expect(page.locator('.lb-acts [data-act="lb-log"]')).toHaveText('Log a session');
  /* the session itself: only the sets done, labelled */
  await pickDay(page, Date.parse(past.started_at));
  await page.locator(`#lb-day [data-act="lb-open"][data-id="${past.id}"]`).click();
  await expect(page.locator('#wave .lbl')).toHaveText('Set by set · 1 exercise');
  await expect(page.locator('#wave rect.wb')).toHaveCount(3);
  await expect(page.locator('#wave rect.tk')).toHaveCount(0);
});

test('the split editor shows a long exercise name in full', async ({ page }) => {
  const { fake, inc } = setup();
  await login(page, fake, 'A');
  await page.goto('/splits');
  await page.locator('[data-act="open-split"]').first().click();
  const nm = page.locator('.dex .nm b', { hasText: inc.name });
  await expect(nm).toBeVisible();
  expect(await nm.evaluate(e => getComputedStyle(e).textOverflow !== 'ellipsis' && e.scrollWidth <= e.clientWidth + 1)).toBe(true);
});
