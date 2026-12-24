/* The 0.7.2 refinements: a new session's top waits for its first set (a dash, no empty chart), the live heading on one
   line with a dot, "Blank session" in place of "Empty", a calmer Logbook row, and rest days as dots in a split. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';
import { bars, go, logSet } from './live.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const ex = e => ({ id: crypto.randomUUID().slice(0, 8), exId: e.id, name: e.name, muscle: e.muscle, kind: e.kind, sets: 3, reps: '8' });
const day = (type, exs, more = {}) => ({ id: crypto.randomUUID().slice(0, 8), type, rest: false, exercises: exs, ...more });
function setup() {
  const spId = crypto.randomUUID(), t = Date.now() - 3 * 864e5;
  return new FakeSupabase({
    exercises: [bench, row],
    splits: [{ id: spId, name: 'Push Pull', days: [day('Push', [ex(bench)]), day('Pull', [ex(row)]), day('Rest', [], { rest: true })] }],
    sessions: [{ id: crypto.randomUUID(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 3600e3).toISOString(), split_id: spId, split_day: 0,
      items: [{ id: 'i1', exId: bench.id, sets: [1, 2, 3].map(k => ({ id: 's' + k, w: 80, r: 8, done: true })) }] }],
  });
}

test('a new session says how hard it is only once a set is logged, and stops when that is taken back', async ({ page }) => {
  await login(page, setup(), 'A');
  /* the day up next: the + button offers the days */
  await page.locator('#nav .nav-train').click(); await page.locator('#sheet-body button', { hasText: 'Pull' }).first().click();
  await page.waitForSelector('.s-top');
  await expect(page.locator('.s-name')).toHaveValue('Pull');
  await expect(page.locator('#lv-cnt')).toHaveText('0 of 3 sets');
  await expect(page.locator('#lv-int')).toBeEmpty();
  await logSet(page, 0, { w: 60, r: 8 });
  await expect(page.locator('#lv-int b')).toHaveText(/^\d+$/);
  /* taken back there is nothing to score again: nothing said, not a zero */
  await bars(page).first().click(); await page.locator('.lv-pan .lv-pill').click();
  await expect(bars(page).first()).not.toHaveClass(/\bok\b/);
  await expect(page.locator('#lv-int')).toBeEmpty();
  await expect(go(page)).toHaveText('Log set 1');
});

test('the + button offers the day that is next first; a blank session is in the same sheet, and called that', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.locator('#nav .nav-train').click();
  await expect(page.locator('.st-day.next')).toContainText('Pull');
  await expect(page.locator('[data-st-foot="0"]')).toHaveText('Blank session');
});

test('Logbook rows: the day at the left, a bar for each set at the right, no score and no pill', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.goto('/history');
  const r = page.locator('#hlist .row').first();
  await expect(r.locator('.rw-d b')).toHaveText(String(new Date(Date.now() - 3 * 864e5).getDate()));
  await expect(r.locator('.sb > *').first()).toBeVisible();
  await expect(r.locator('.ichip')).toHaveCount(0);
});

test('a split\'s rest days are small dots, its training days stay labelled chips', async ({ page }) => {
  /* the split you're on is cards; the others show their week as a row */
  const fake = setup(); fake.splits.push({ ...fake.splits[0], id: crypto.randomUUID(), name: 'Another' });
  await login(page, fake, 'A');
  await page.goto('/splits');
  const bar = page.locator('.split-card .daybar').first();
  const rest = bar.locator('span.rest');
  await expect(rest).toHaveCount(1);
  /* measured once the page has settled in (it can draw again as the data arrives): a round dot, under a third of a
     training day's width */
  await expect.poll(() => bar.evaluate(b => { const r = b.querySelector('span.rest').getBoundingClientRect(), o = b.querySelector('span.on').getBoundingClientRect();
    return o.width > 20 && Math.abs(r.width - r.height) < 1 && r.width > 4 && r.width < o.width / 3; })).toBe(true);
  /* its name is still there for screen readers and the tooltip */
  await expect(rest).toHaveAttribute('title', /Rest/);
});
