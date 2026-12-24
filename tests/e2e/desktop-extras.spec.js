/* The Logbook from a computer's sidebar, the L key and the Consistency map; and a year of Consistency on a phone in
   two rows. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

test('on a computer the Logbook is in the sidebar and on the L key, and a day on the Consistency map opens it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sidebar and mouse');
  const data = benchHistory(), last = data.sessions[0];
  await login(page, new FakeSupabase(data), 'A');
  /* one Logbook item, where History was */
  const item = page.locator('#nav .nav-i[data-v="history"]');
  await expect(item).toBeVisible();
  await expect(item).toContainText('Logbook');
  await expect(page.locator('#nav .nav-i:visible', { hasText: 'History' })).toHaveCount(0);
  await item.click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(item).toHaveClass(/\bon\b/);
  /* L, from anywhere that isn't a text box, opens the tab */
  await page.goto('/exercises'); await page.waitForTimeout(600);
  await page.keyboard.press('l');
  await expect(page).toHaveURL(/\/history$/);
  await page.goto('/exercises'); await page.locator('#view input').first().fill('l');
  await expect(page).toHaveURL(/\/exercises$/);
  /* the day of the last session, from its square: the Calendar, on that day (once the map is drawn: a slower
     machine is still loading when the page first answers) */
  await page.goto('/w/consistency');
  await page.waitForSelector('.heat i[data-act="lb-day"]');
  const t = await page.evaluate(iso => { const d = new Date(iso); d.setHours(12); return [...document.querySelectorAll('.heat i[data-act="lb-day"]')].find(e => new Date(+e.dataset.t).toDateString() === d.toDateString())?.dataset.t; }, last.started_at);
  expect(t).toBeTruthy();
  await page.locator(`.heat i[data-t="${t}"]`).click();
  await expect(page).toHaveURL(/\/logbook$/);
  await expect(page.locator('#lb-day')).toContainText('Push');
});

test('a phone’s dock has the Logbook in History’s place, and five tabs', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone dock');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await expect(page.locator('#nav .nav-i[data-v="history"]')).toHaveAttribute('aria-label', 'Logbook');
  await expect(page.locator('#nav .nav-i:visible')).toHaveCount(5);
});

test('a year of Consistency on a phone is two rows of half a year, each day twice the size', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone layout');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/w/consistency'); await page.waitForTimeout(900);
  const one = await page.locator('.heat i').first().boundingBox();
  await page.locator('[data-act="w-opt"][data-v="52"]').click();
  await expect(page.locator('.heat-rows .heat')).toHaveCount(2);
  expect(await page.locator('.heat-rows .heat').first().locator('i').count()).toBe(26 * 7);
  await expect(page.locator('.heat-rows .lbl').last()).toContainText('now');
  const big = await page.locator('.heat-rows .heat i').first().boundingBox();
  expect(big.width).toBeGreaterThan(8);
  expect(big.width).toBeLessThan(one.width);
});

test('the Logbook on a computer: each day shows what was trained, and the month is summed up beside it', async ({ page }, info) => {
  const data = benchHistory(), last = data.sessions[0], phone = info.project.name === 'phone';
  await login(page, new FakeSupabase(data), 'A');
  await page.goto('/logbook'); await page.waitForTimeout(1200);
  const k = await page.evaluate(iso => { const d = new Date(iso); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }, last.started_at);
  if (!(await page.locator(`.lb-d[data-k="${k}"]`).count())) await page.click('.lb-prev');
  const chip = page.locator(`.lb-d[data-k="${k}"] .lb-ev`);
  if (phone) {
    /* a phone keeps its compact days and no summary */
    await expect(chip).toBeHidden(); await expect(page.locator('#lb-sum')).toBeHidden(); return;
  }
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Push');
  /* its volume: kg below 1,000, tonnes from there */
  await expect(chip).toContainText(/\d( kg| t)/);
  const sum = page.locator('#lb-sum');
  await expect(sum).toBeVisible();
  await expect(sum.locator('h2')).toHaveText(new RegExp(`^${(await page.locator('.lb-jump').innerText()).trim().split(' ')[0]}$`));
  await expect(sum).toContainText(/session/);
  /* the summary follows the month on show */
  const before = await sum.innerText();
  await page.click('.lb-prev');
  await expect.poll(() => sum.innerText()).not.toBe(before);
});
