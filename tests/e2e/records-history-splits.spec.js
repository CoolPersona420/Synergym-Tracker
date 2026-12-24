/* Live PRs, History filters, the six-split limit, and today's summary. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { bars, logSet, num, pick } from './live.js';

const day = n => new Date(Date.now() - n * 864e5).toISOString();

test('a record is said as it is dialled in, and stays on the set once logged', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.locator('#nav .nav-train').click();
  await page.locator('#sheet-body [data-st-foot]', { hasText: 'Blank session' }).click();
  await page.locator('[data-act="add-ex"]').first().click();
  await page.locator('#sheet-body .pk', { hasText: 'Bench Press' }).click();
  await expect(page.locator('.lv-ch h2')).toHaveText('Bench Press');
  const says = page.locator('#lv-v');
  await expect(says).toHaveText('Same as last time');
  await num(page, 'w').fill('82.5'); await num(page, 'r').fill('5');
  await expect(says).toHaveText('A new record'); await expect(says).toHaveClass(/\bup\b/);
  await num(page, 'w').fill('80');
  await expect(says).toHaveText('3 reps less than last time'); await expect(says).not.toHaveClass(/\bup\b/);
  await logSet(page, 0, { w: 80, r: 10 });
  await expect(bars(page).first()).toContainText('Record');
  await expect(page.locator('#lv-int')).toContainText('1 record');
  /* the next set is held against that one: the same again is no record */
  await pick(page, 1); await num(page, 'w').fill('80'); await num(page, 'r').fill('10');
  await expect(says).toHaveText('Beats last time by 2 reps');
  await logSet(page, 1);
  await expect(bars(page).nth(1)).toContainText('+2 reps'); await expect(bars(page).nth(1)).not.toContainText('Record');
});

test('an exercise page shows its records', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/exercises/' + fake.exercises[0].id);
  const recs = page.locator('.recs');
  await expect(recs).toContainText('Heaviest');
  await expect(recs).toContainText('80 × 8');
  await expect(recs).toContainText('Best reps by weight');
});

test('History filters: tap search for filters; date, exercise, muscle and PR combine', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
  fake.exercises.push({ ...row, user_id: fake.uid, archived: false, is_default: true });
  fake.sessions.push({ id: crypto.randomUUID(), user_id: fake.uid, name: 'Pull', notes: '', started_at: day(40), ended_at: day(39.96), split_id: null, split_day: null, items: [{ id: 'r1', exId: row.id, sets: [{ id: 'rs1', w: 60, r: 10, done: true }] }] });
  await login(page, fake, 'A');
  await page.goto('/history');
  await expect(page.locator('#hlist .row')).toHaveCount(3);
  await expect(page.locator('.hf')).toHaveCount(0);
  await page.locator('.search[data-f="q"]').click();
  await expect(page.locator('.hf')).toBeVisible();

  await page.locator('[data-act="hf-pick"][data-k="pr"]').click();
  await page.locator('#sheet-body .hf-o', { hasText: 'Weight PRs' }).click();
  await expect(page.locator('#hlist .row')).toHaveCount(1);
  await expect(page.locator('.hf-n')).toHaveText('1 session found');

  await page.locator('[data-act="hf-clear"]').click();
  await page.locator('[data-act="hf-pick"][data-k="ex"]').click();
  await page.fill('#hf-q', 'row');
  await page.locator('#sheet-body .hf-o', { hasText: 'Barbell Row' }).click();
  await expect(page.locator('#hlist .row')).toHaveCount(1);
  await expect(page.locator('[data-k="ex"]')).toContainText('Barbell Row');

  /* Barbell Row was 40 days ago: last 30 days leaves nothing */
  await page.locator('[data-act="hf-pick"][data-k="date"]').click();
  await page.locator('#sheet-body [data-hfd="30"]').click();
  await expect(page.locator('#hlist')).toContainText('No sessions match.');

  await page.locator('[data-act="hf-clear"]').click();
  await page.locator('[data-act="hf-pick"][data-k="muscle"]').click();
  await page.locator('#sheet-body .hf-o', { hasText: 'Chest' }).click();
  await expect(page.locator('#hlist .row')).toHaveCount(2);

  /* a custom range */
  await page.locator('[data-act="hf-clear"]').click();
  await page.locator('[data-act="hf-pick"][data-k="date"]').click();
  const iso = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  await page.fill('#hf-from', iso(12)); await page.fill('#hf-to', iso(1));
  await page.click('#hf-apply');
  await expect(page.locator('#hlist .row')).toHaveCount(2);
});

function sixSplits(fake) {
  const ids = [];
  for (let i = 1; i <= 6; i++) { const id = crypto.randomUUID(); ids.push(id); fake.splits.push({ id, user_id: fake.uid, name: 'Plan ' + i, description: '', days: [{ id: 'd' + i, type: 'Push', rest: false, exercises: [] }], share_token: null, copied_from: null, updated_at: new Date(Date.now() - i * 1000).toISOString() }); }
  return ids;
}

test('six splits is the limit: new split asks to delete one; past sessions keep the split name', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  const ids = sixSplits(fake);
  fake.sessions[0].split_id = ids[5]; fake.sessions[0].split_day = 0;
  await login(page, fake, 'A');
  await page.goto('/splits');
  await expect(page.locator('.gh').first()).toContainText('6 of 6');
  await page.locator('[data-act="new-split"]').first().click();
  await expect(page.locator('#sheet-body h3')).toHaveText('6 splits is the limit');
  await expect(page.locator('#sheet-body .sp-full .row')).toHaveCount(6);
  await page.locator('#sheet-body .sp-full .row', { hasText: 'Plan 6' }).locator('[data-act="split-del"]').click();
  await page.locator('#sheet-body .btn', { hasText: 'Delete' }).last().click();
  await expect.poll(() => fake.splits.length).toBe(5);
  await expect.poll(() => fake.profiles[0].split_archive && fake.profiles[0].split_archive[ids[5]]?.name).toBe('Plan 6');
  await expect(page.locator('.gh').first()).toContainText('5 of 6');
  /* now there's room */
  await page.locator('[data-act="new-split"]').first().click();
  await expect(page.locator('#sheet-body h3')).toHaveText('New split');
  await page.locator('#sheet-body [data-act="close"]').first().click();

  /* history still names the deleted split, and can filter by it */
  await page.goto('/session/' + fake.sessions[0].id);
  await expect(page.locator('.s-meta')).toContainText('Plan 6');
  await page.goto('/history');
  await page.locator('[data-act="hf-toggle"]').click();
  await page.locator('[data-act="hf-pick"][data-k="split"]').click();
  const opt = page.locator('#sheet-body .hf-o', { hasText: 'Plan 6' });
  await expect(opt).toContainText('deleted split');
  await opt.click();
  await expect(page.locator('#hlist .row')).toHaveCount(1);
});

test('duplicating at the limit is blocked too', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  sixSplits(fake);
  await login(page, fake, 'A');
  await page.goto('/splits');
  await page.locator('[data-act="split-menu"]').first().click();
  await page.locator('#sheet .menu button', { hasText: 'Duplicate' }).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('6 splits is the limit');
  expect(fake.splits).toHaveLength(6);
});

test('importing a file with more than six splits is refused before anything changes', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings');
  const splits = Array.from({ length: 7 }, (_, i) => ({ id: 'p' + i, name: 'Plan ' + i, days: [{ type: 'Push', exercises: [] }] }));
  await page.setInputFiles('#imp', { name: 'big.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'Synergym', library: [{ id: 'e', name: 'Squat', muscle: 'Legs' }], sessions: [], splits })) });
  await expect(page.locator('#sheet-body h3')).toHaveText('Can’t import this file');
  await expect(page.locator('#sheet-body')).toContainText('up to 6');
  expect(fake.log).not.toContain('A import_replace');
});

/* one finger on the screen, moved in steps; returns a function that lifts it */
async function swipe(page, x, y0, y1, steps = 10) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let k = 1; k <= steps; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * k / steps }] });
  return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('the date on Home is only the date: no panel opens from it or from pulling Home down', async ({ page }, info) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await expect(page.locator('.hero .eyebrow')).toBeVisible();
  await expect(page.locator('.hero button.eyebrow')).toHaveCount(0);
  if (info.project.name !== 'phone') return;
  await page.waitForTimeout(1200);
  const lift = await swipe(page, 200, 240, 420, 12);
  /* the page stretches, as every page does */
  await expect(page.locator('#pull-hint')).not.toHaveClass(/show/);
  await lift();
  await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
});

test('the Coach’s targets can take a different day next; + follows it', async ({ page }, info) => {
  const fake = new FakeSupabase(benchHistory()), ex = fake.exercises[0];
  const day = (id, type) => ({ id, type, rest: false, exercises: [{ id: 'x' + id, exId: ex.id, name: 'Bench Press', muscle: 'Chest', kind: 'w', sets: 3, reps: '5' }] });
  fake.splits.push({ id: crypto.randomUUID(), user_id: fake.uid, name: 'Upper', description: '', days: [day('u1', 'Push'), day('u2', 'Pull')], created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  await login(page, fake, 'A');
  await page.goto('/coach');
  await expect(page.locator('.co-say')).toContainText('Train push');
  if (info.project.name === 'phone') await page.locator('[data-act="co-see"]').click();
  await page.locator('[data-act="next-day"]').click();
  await page.locator('#sheet .st-day', { hasText: 'Pull' }).click();
  await expect(page.locator('.co-say')).toContainText('Train pull');
  await expect.poll(() => fake.profiles[0].next_day?.i).toBe(1);
  await page.goto('/');
  await page.locator('#nav .nav-train').click();
  await expect(page.locator('.st-day.next')).toContainText('Pull');
});
