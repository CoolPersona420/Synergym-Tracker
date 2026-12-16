/* The 0.7.1 refinements: the rest button in the session bar (over nothing on the page), a quiet tag line with Plates
   on the add row, recent sets grouped by weight, an exercise's totals in one card, lifts never logged without a dash,
   and text boxes without a resize grip. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const history = () => {
  const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
  const day = n => new Date(Date.now() - n * 864e5).toISOString();
  const sets = (n, ws) => ws.map(([w, r], k) => ({ id: `s${n}${k}`, w, r, done: true }));
  const sess = (n, ws) => ({ id: crypto.randomUUID(), name: 'Push', started_at: day(n), ended_at: day(n - 0.04), items: [{ id: 'i' + n, exId: ex.id, sets: sets(n, ws) }] });
  const fresh = { id: crypto.randomUUID(), name: 'Pec Deck', muscle: 'Chest', kind: 'w' };
  return { exercises: [ex, fresh], sessions: [sess(3, [[80, 8], [80, 7], [82.5, 5]]), sess(10, [[77.5, 8], [77.5, 8]])] };
};
const startBench = async page => {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.ex .sugg');
  await page.waitForTimeout(1200);
};

test('the rest button sits in the bar before Finish, over nothing on the page; its card covers the bar', async ({ page }) => {
  await login(page, new FakeSupabase(history()), 'A');
  await startBench(page);
  const g = await page.evaluate(() => {
    const bar = document.querySelector('.transport'), b = document.querySelector('.rest-fab'), fin = bar.querySelector('.tfin');
    const r = b.getBoundingClientRect(), br = bar.getBoundingClientRect(), fr = fin.getBoundingClientRect();
    return { inBar: b.parentElement === bar, beforeFinish: b.nextElementSibling === fin, inside: r.top >= br.top && r.bottom <= br.bottom && r.left >= br.left && r.right <= fr.left };
  });
  expect(g).toEqual({ inBar: true, beforeFinish: true, inside: true });
  /* the card, once poured out, lies over the bar edge to edge */
  await page.locator('.rest-fab').click();
  const card = page.locator('.rest-card');
  await expect(card).toBeVisible();
  await expect(card).not.toHaveClass(/\bflow\b/);
  const edges = await page.evaluate(() => { const c = document.querySelector('.rest-card').getBoundingClientRect(), b = document.querySelector('.transport').getBoundingClientRect();
    return [c.left - b.left, c.right - b.right, c.bottom - b.bottom].map(v => Math.round(v)); });
  expect(edges).toEqual([0, 0, 0]);
  /* and the session's notes box has no resize grip */
  await page.locator('[data-act="rest-min"]').click();
  expect(await page.locator('textarea.notes').evaluate(t => getComputedStyle(t).resize)).toBe('none');
});

test('on a phone, an exercise card has Tag and Note as plain words, and Plates on the add row', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone-width card');
  await login(page, new FakeSupabase(history()), 'A');
  await startBench(page);
  const card = page.locator('article.ex').first();
  await expect(card.locator('.tline.empty')).toHaveText('Tag');
  await expect(card.locator('.tline.empty')).toHaveAttribute('aria-label', /^Tag it: /);
  await expect(card.locator('.tl-note')).toHaveText('Note');
  expect(await card.locator('.tline.empty').evaluate(e => getComputedStyle(e).borderTopStyle)).toBe('none');
  const tops = await card.locator('.ex-f .btn').evaluateAll(bs => bs.map(b => Math.round(b.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await expect(card.locator('.ex-f [data-act="plates"]')).toBeVisible();
});

test('an exercise page: recent sets by weight, totals in one card; a lift never logged says so in the list', async ({ page }) => {
  await login(page, new FakeSupabase(history()), 'A');
  await page.goto('/exercises'); await page.waitForSelector('.exrow');
  const bench = page.locator('.exrow', { has: page.locator('.n', { hasText: /^Bench Press$/ }) });
  await expect(bench.locator('.sub')).toHaveText(/^Weighted · 2 sessions · last /);
  await expect(bench.locator('.v')).toContainText('e1RM');
  /* one never logged: says so, with no number or dash beside it */
  const fresh = page.locator('.exrow', { has: page.locator('.sub', { hasText: 'not logged yet' }) }).first();
  await expect(fresh.locator('.sub')).toHaveText(/^(Weighted|Bodyweight|Cardio) · not logged yet$/);
  await expect(fresh.locator('.v')).toHaveCount(0);
  await expect(fresh).not.toContainText('—');
  await bench.locator('[data-act="open-ex"]').click();
  await page.waitForSelector('.hist-s');
  await expect(page.locator('.hist-s .sl')).toHaveText(['80 × 8, 7 · 82.5 × 5', '77.5 × 8, 8']);
  /* the totals: one card of four cells, the numbers not boxed again inside */
  const kv = page.locator('.kv-card');
  await expect(kv.locator(':scope > div')).toHaveCount(4);
  expect(await kv.locator('.term').first().evaluate(t => getComputedStyle(t).borderTopWidth)).toBe('0px');
  await expect(kv.locator('.term.date')).toHaveCount(1);
});
