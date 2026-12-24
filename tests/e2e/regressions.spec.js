import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { bars, go, num } from './live.js';
test('a reload with a profile change still waiting keeps the user set up', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings');
  await page.fill('[data-f="d-name"]', 'Renamed');
  await page.reload();
  await page.waitForSelector('#nav:not([hidden])', { state: 'attached' });
  await expect(page.locator('.ob')).toHaveCount(0);
  await expect.poll(() => fake.profiles[0].display_name).toBe('Renamed');
  expect(fake.profiles[0].onboarded).toBe(true);
});

test('a live session’s empty sets stay empty after a reload, showing last time’s numbers as hints', async ({ page }) => {
  const h = benchHistory(), fake = new FakeSupabase(h);
  await login(page, fake, 'A');
  /* repeat the last session: every set starts empty, with last time's weight and reps as hints */
  await page.goto('/session/' + h.sessions[0].id);
  await page.locator('#view [data-act="repeat"]').click();
  await expect(num(page, 'w')).toHaveValue('80');
  await expect.poll(() => fake.sessions.filter(s => !s.ended_at).length).toBe(1);
  await page.waitForTimeout(800);
  await page.reload();
  await expect(num(page, 'w')).toHaveValue('80'); await expect(num(page, 'r')).toHaveValue('8');
  const first = () => { const s = fake.sessions.find(x => !x.ended_at).items[0].sets[0]; return [s.w, s.r, s.pw, s.pr, !!s.done]; };
  expect(first()).toEqual([null, null, 80, 8, false]);
  await expect(page.locator('#lv-cnt')).toContainText('0 of');
  /* logging it takes the hints */
  await go(page).click();
  await expect(bars(page).first()).toHaveClass(/\bok\b/);
  await expect.poll(() => first().slice(0, 2)).toEqual([80, 8]);
});

test('swapping two muscle group names swaps them, without merging the groups', async ({ page }) => {
  const ex = [{ id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' }, { id: crypto.randomUUID(), name: 'Row', muscle: 'Back', kind: 'w' }];
  const fake = new FakeSupabase({ exercises: ex });
  await login(page, fake, 'A');
  await page.goto('/exercises');
  await page.click('[data-act="lib-menu"]');
  await page.locator('#sheet-body [data-mi]', { hasText: 'Edit muscle groups' }).click();
  const field = n => page.locator(`#sheet-body [data-mg]`).nth(n);
  await expect(field(0)).toBeVisible();
  const names = await page.locator('#sheet-body [data-mg]').evaluateAll(els => els.map(e => e.value));
  const ci = names.indexOf('Chest'), bi = names.indexOf('Back');
  await field(ci).fill('Back'); await field(bi).fill('Chest');
  await page.click('#mg-save');
  await expect.poll(() => fake.exercises.find(e => e.name === 'Bench Press').muscle).toBe('Back');
  await expect.poll(() => fake.exercises.find(e => e.name === 'Row').muscle).toBe('Chest');
});

/* the UI audit of 0.3.4: things that read like bugs */
test('a bodyweight lift in Add exercise shows its reps, not "0×10"', async ({ page }) => {
  const pu = { id: crypto.randomUUID(), name: 'Pull-up', muscle: 'Back', kind: 'bw' }, t = Date.now() - 2 * 864e5;
  const done = { id: crypto.randomUUID(), name: 'Pull', started_at: new Date(t).toISOString(), ended_at: new Date(t + 3600e3).toISOString(), items: [{ id: 'i1', exId: pu.id, sets: [{ id: 's1', w: null, r: 10, done: true }] }] };
  const live = { id: crypto.randomUUID(), name: 'Pull', started_at: new Date().toISOString(), ended_at: null, items: [] };
  await login(page, new FakeSupabase({ defaults: [], exercises: [pu], sessions: [live, done] }), 'A');
  await page.goto('/session/' + live.id);
  await page.click('[data-act="add-ex"]');
  await expect(page.locator('#pkl .pk', { hasText: 'Pull-up' }).locator('.last')).toHaveText('10 reps');
});

test('a split template’s days fit their chips on a phone: none is cut off mid-word', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the chips are narrowest on a phone');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/splits');
  const chips = page.locator('.tpc .daybar span');
  await expect(chips.first()).toBeVisible();
  expect(await chips.evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent))).toEqual([]);
  await expect(page.locator('.tpc .daybar span', { hasText: /^Upper$/ }).first()).toBeVisible();
});
