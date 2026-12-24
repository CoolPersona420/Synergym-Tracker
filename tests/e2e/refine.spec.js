/* The 0.7.1 refinements: the rest button in the session bar (over nothing on the page), a quiet tag line with Plates
   on the add row, recent sets grouped by weight, an exercise's totals in one card, lifts never logged without a dash,
   and text boxes without a resize grip. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';
import { exMenu, startWith } from './live.js';

const history = () => {
  const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
  const day = n => new Date(Date.now() - n * 864e5).toISOString();
  const sets = (n, ws) => ws.map(([w, r], k) => ({ id: `s${n}${k}`, w, r, done: true }));
  const sess = (n, ws) => ({ id: crypto.randomUUID(), name: 'Push', started_at: day(n), ended_at: day(n - 0.04), items: [{ id: 'i' + n, exId: ex.id, sets: sets(n, ws) }] });
  const fresh = { id: crypto.randomUUID(), name: 'Pec Deck', muscle: 'Chest', kind: 'w' };
  return { exercises: [ex, fresh], sessions: [sess(3, [[80, 8], [80, 7], [82.5, 5]]), sess(10, [[77.5, 8], [77.5, 8]])] };
};
const startBench = page => startWith(page);

test('with the rest timer off, its button sits beside Log, clear of it and as tall', async ({ page }) => {
  await login(page, new FakeSupabase({ ...history(), profile: { rest_enabled: false } }), 'A');
  await startBench(page);
  const g = await page.evaluate(() => { const [p, b, go] = ['.lv-pan', '.rest-fab', '.lv-go'].map(q => document.querySelector(q).getBoundingClientRect());
    return { inside: b.left >= p.left && b.bottom <= p.bottom, clear: b.right < go.left, level: Math.abs(b.top - go.top) < 1.5 && Math.abs(b.bottom - go.bottom) < 1.5 }; });
  expect(g).toEqual({ inside: true, clear: true, level: true });
  /* and the session's note, from its ⋯, has no resize grip */
  await page.click('[data-act="sess-menu"]'); await page.locator('#sheet .menu button', { hasText: 'Session note' }).click();
  expect(await page.locator('#sheet textarea').evaluate(t => getComputedStyle(t).resize)).toBe('none');
  await page.fill('#sheet textarea', 'Slept badly'); await page.click('#sn-ok');
  await expect(page.locator('.lv-note')).toContainText('Slept badly');
});

test('on a phone, an exercise card is its name and its sets: Tags, Setup note and Plates are in its ⋯ menu', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone-width card');
  await login(page, new FakeSupabase(history()), 'A');
  await startBench(page);
  await expect(page.locator('.lv-c .tline')).toHaveCount(0);
  await exMenu(page);
  for (const label of ['Plates', 'Tags']) await expect(page.locator('#sheet .menu button', { hasText: label })).toBeVisible();
  await expect(page.locator('#sheet .menu button', { hasText: 'Setup note' })).toBeVisible();
});

test('an exercise page: recent sets by weight, totals on one line; a lift never logged says so in the list', async ({ page }) => {
  await login(page, new FakeSupabase(history()), 'A');
  await page.goto('/exercises'); await page.waitForSelector('.exrow');
  const bench = page.locator('.exrow', { has: page.locator('.n', { hasText: /^Bench Press$/ }) });
  await expect(bench.locator('.sub')).toHaveText(/^2 sessions · \d/);
  await expect(bench.locator('.v')).toContainText('e1RM');
  /* one never logged: says so, with no number or dash beside it */
  const fresh = page.locator('.exrow', { has: page.locator('.sub', { hasText: 'not logged yet' }) }).first();
  await expect(fresh.locator('.sub')).toHaveText(/^(Not logged yet|Bodyweight · not logged yet)$/);
  await expect(fresh.locator('.v')).toHaveCount(0);
  await expect(fresh).not.toContainText('—');
  await bench.click();
  await page.waitForSelector('.hist-s');
  await expect(page.locator('.hist-s .sl')).toHaveText(['80 × 8, 7 · 82.5 × 5', '77.5 × 8, 8']);
  /* the totals are one line under the records, not a card of their own */
  await expect(page.locator('.kv-card')).toHaveCount(0);
  await expect(page.locator('.rec-n')).toContainText('2 sessions');
});
