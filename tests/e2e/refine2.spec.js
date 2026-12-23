/* The 0.7.2 refinements: a new session's top waits for its first set (a dash, no empty chart), the live heading on one
   line with a dot, "Blank session" in place of "Empty", a calmer Logbook row, and rest days as dots in a split. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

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

test('a new session shows a dash until its first set is logged, and on a computer a chart from the third; the heading is one line with a live dot', async ({ page }, info) => {
  await login(page, setup(), 'A');
  /* the day up next: the + button offers the days */
  await page.locator('#nav .nav-train').click(); await page.locator('#sheet-body button', { hasText: 'Pull' }).first().click();
  await page.waitForSelector('.s-top');
  await expect(page.locator('#sint .n')).toHaveText('–');
  await expect(page.locator('#stier')).toHaveText('No sets yet');
  await expect(page.locator('#wave')).toBeHidden();
  /* the heading: which day and split, a dot for live (and the word, for screen readers); the bar has the start time */
  const meta = page.locator('.s-meta > span').first();
  await expect(meta).toHaveText(/^Day 2 · Push Pull · live$/);
  await expect(meta.locator('.live-d')).toBeVisible();
  await expect(meta.locator('.sr')).toHaveText(' · live');
  const lines = await meta.evaluate(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || '16')));
  expect(lines).toBeLessThanOrEqual(1);
  /* the first tick brings the number; the chart waits for three sets, when it has something to show (a phone leaves
     its room to the split's name) */
  await page.locator('.ex .set input[data-f="w"]').first().fill('60');
  await page.locator('.ex .set input[data-f="r"]').first().fill('8');
  await page.locator('.items [data-act="done"]').first().click();
  await expect(page.locator('#sint .n')).toHaveText(/^\d+$/);
  await expect(page.locator('#wave')).toBeHidden();
  await expect(page.locator('#stier')).not.toContainText('Fills in');
  for (const k of [1, 2]) {
    await page.locator('.ex .set input[data-f="w"]').nth(k).fill('60');
    await page.locator('.ex .set input[data-f="r"]').nth(k).fill('8');
    await page.locator('.items [data-act="done"]').nth(k).click();
  }
  if (info.project.name === 'desktop') await expect(page.locator('#wave')).toBeVisible(); else await expect(page.locator('#wave')).toBeHidden();
  for (const k of [1, 2]) await page.locator('.ex .set input[data-f="r"]').nth(k).fill('');
  /* with the reps cleared there is nothing to score again: a dash, not a zero */
  await page.locator('.ex .set input[data-f="r"]').first().fill('');
  await expect(page.locator('#sint .n')).toHaveText('–');
  await expect(page.locator('#wave')).toBeHidden();
});

test('the + button offers the day that is next first; a blank session is in the same sheet, and called that', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.locator('#nav .nav-train').click();
  await expect(page.locator('.st-day.next')).toContainText('Pull');
  await expect(page.locator('[data-st-foot="0"]')).toHaveText('Blank session');
});

test('Logbook rows: the score in the body face at the title size, its tag a small word with no pill', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.goto('/history');
  const r = await page.locator('.row .row-r').first().evaluate(e => {
    const d = getComputedStyle(e.querySelector('.d')), c = getComputedStyle(e.querySelector('.ichip')), t = getComputedStyle(e.closest('.row').querySelector('.t'));
    return { sameFace: d.fontFamily === t.fontFamily, size: parseFloat(d.fontSize) <= parseFloat(t.fontSize) * 1.25, pill: c.backgroundColor, pad: c.paddingLeft };
  });
  expect(r).toEqual({ sameFace: true, size: true, pill: 'rgba(0, 0, 0, 0)', pad: '0px' });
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
