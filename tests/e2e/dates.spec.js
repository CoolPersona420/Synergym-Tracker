/* Go to month: one sheet that picks a month, for the Logbook's Calendar (its month name), its List (One
   month, in the Date filter) and the Consistency map (Ending). */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* a session every third day for 120 days */
function data() {
  const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' }, now = new Date();
  const sessions = Array.from({ length: 40 }, (_, i) => { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1 - i * 3, 12);
    return { id: crypto.randomUUID(), name: 'Push', started_at: t.toISOString(), ended_at: new Date(+t + 3600e3).toISOString(), items: [{ id: 'i' + i, exId: ex.id, sets: [{ id: 's' + i, w: 80, r: 8, done: true }] }] }; });
  return { exercises: [ex], sessions, defaults: [] };
}
/* last month, and how many sessions fell in it */
function lastMonth(d) {
  const n = new Date(), m = new Date(n.getFullYear(), n.getMonth() - 1, 1), e = new Date(n.getFullYear(), n.getMonth(), 1);
  return { m, count: d.sessions.filter(s => { const t = new Date(s.started_at); return t >= m && t < e; }).length };
}
const sheet = page => page.locator('#sheet');
const month = (page, m) => sheet(page).locator(`.mp-m[aria-label^="${LONG[m.getMonth()]} ${m.getFullYear()}"]`);
/* in January, last month is in last year: go back a year first */
async function pick(page, m) {
  if (m.getFullYear() < new Date().getFullYear()) await sheet(page).locator('.mp-prev').click();
  await month(page, m).click();
}

test('Calendar: the month name opens Go to month; a month you trained in has a dot, the future can’t be picked, and Today comes back', async ({ page }) => {
  const d = data(), { m } = lastMonth(d);
  await login(page, new FakeSupabase(d), 'A');
  await page.goto('/logbook');
  const now = new Date();
  await expect(page.locator('.lb-jump')).toContainText(`${LONG[now.getMonth()]} ${now.getFullYear()}`);
  await page.click('[data-act="lb-jump"]');
  await expect(sheet(page).locator('h3')).toHaveText('Go to month');
  await expect(sheet(page).locator('.mp-y b')).toHaveText(String(now.getFullYear()));
  await expect(sheet(page).locator('.mp-m.on')).toHaveText(MON[now.getMonth()]);
  if (now.getMonth() < 11) await expect(sheet(page).locator('.mp-m').nth(now.getMonth() + 1)).toBeDisabled();
  /* no year after this one */
  await expect(sheet(page).locator('.mp-next')).toBeDisabled();
  if (m.getFullYear() < now.getFullYear()) await sheet(page).locator('.mp-prev').click();
  await expect(month(page, m)).toHaveClass(/(^| )has( |$)/);
  await month(page, m).click();
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator('.lb-jump')).toContainText(`${LONG[m.getMonth()]} ${m.getFullYear()}`);
  await page.click('[data-act="lb-jump"]');
  await sheet(page).locator('[data-mp=""]').click();
  await expect(page.locator('.lb-jump')).toContainText(`${LONG[now.getMonth()]} ${now.getFullYear()}`);
});

/* the List's filters › Date › One month */
async function oneMonth(page) {
  if (!await page.locator('.hf-c[data-k="date"]').isVisible()) await page.click('[data-act="hf-toggle"]');
  await page.click('.hf-c[data-k="date"]');
  await sheet(page).locator('[data-act="hf-month"]').click();
}

test('List: Date › One month narrows the list to one month, shown as its Date filter; Any time clears it', async ({ page }) => {
  const d = data(), { m, count } = lastMonth(d);
  await login(page, new FakeSupabase(d), 'A');
  await page.goto('/history');
  await oneMonth(page);
  await expect(sheet(page).locator('[data-mp=""]')).toHaveText('Any time');
  await pick(page, m);
  await expect(page.locator('.hf-c[data-k="date"]')).toHaveClass(/(^| )on( |$)/);
  await expect(page.locator('.hf-c[data-k="date"]')).toContainText(`${MON[m.getMonth()]} ${m.getFullYear()}`);
  await expect(page.locator('.hf-n')).toHaveText(`${count} sessions found`);
  await expect(page.locator('#hlist .month h2', { hasText: MON[m.getMonth()] }).first()).toBeVisible();
  /* the month picked shows as picked when the sheet opens again; Any time clears it */
  await oneMonth(page);
  await expect(month(page, m)).toHaveClass(/(^| )on( |$)/);
  await sheet(page).locator('[data-mp=""]').click();
  await expect(page.locator('.hf-c[data-k="date"]')).not.toHaveClass(/(^| )on( |$)/);
  await expect(page.locator('.hf-n')).toHaveCount(0);
});

test('Consistency: Ending shows the weeks up to a month you pick, counted for that time, with the score and streak marked as now', async ({ page }) => {
  const d = data(), { m } = lastMonth(d);
  await login(page, new FakeSupabase(d), 'A');
  await page.goto('/w/consistency');
  const end = page.locator('[data-act="c-end"]');
  await expect(end).toContainText('Ending now');
  await expect(page.locator('.wf-kv')).toContainText('This week');
  await end.click();
  await expect(sheet(page).locator('h3')).toHaveText('Show weeks ending in');
  await pick(page, m);
  await expect(end).toContainText(`Ending ${MON[m.getMonth()]} ${m.getFullYear()}`);
  await expect(end).toHaveClass(/(^| )on( |$)/);
  const kv = page.locator('.wf-kv');
  for (const k of ['Weeks on target', 'Sessions', 'Rest days', 'Best streak in it', 'Score · now', 'Streak · now']) await expect(kv).toContainText(k);
  await expect(page.locator('.wf-note')).toContainText(`ending ${LONG[m.getMonth()]} ${m.getFullYear()}`);
  /* the map ends in that month: today isn't on it */
  await expect(page.locator('.heat i.today')).toHaveCount(0);
  /* Now goes back, and so does leaving */
  await end.click(); await sheet(page).locator('[data-mp=""]').click();
  await expect(end).toContainText('Ending now');
  await end.click(); await pick(page, m);
  await page.goto('/');
  await page.goto('/w/consistency');
  await expect(page.locator('[data-act="c-end"]')).toContainText('Ending now');
});
