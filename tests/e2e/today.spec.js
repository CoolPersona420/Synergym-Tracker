/* Done for today, second sessions, and twice-a-day split days. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const ex = (e, sets = 3) => ({ id: crypto.randomUUID().slice(0, 8), exId: e.id, name: e.name, muscle: e.muscle, kind: e.kind, sets, reps: '8' });
const day = (type, exs, more = {}) => ({ id: crypto.randomUUID().slice(0, 8), type, rest: false, exercises: exs, ...more });

/* a finished session earlier today (or `daysAgo` days back), logged against a split day */
function sessionOn(splitId, splitDay, daysAgo = 0) {
  const now = Date.now(), midnight = new Date().setHours(0, 0, 0, 0);
  const start = daysAgo ? now - daysAgo * 864e5 : now - Math.min(3600e3, (now - midnight) / 2);
  const end = start + (daysAgo ? 3600e3 : (now - start) / 2);
  return { id: crypto.randomUUID(), name: 'Push', started_at: new Date(start).toISOString(), ended_at: new Date(end).toISOString(), split_id: splitId, split_day: splitDay,
    items: [{ id: 'i1', exId: bench.id, sets: [1, 2, 3].map(k => ({ id: 's' + k, w: 80, r: 8, done: true })) }] };
}
function setup({ twice = false, daysAgo = 0, two = false } = {}) {
  const spId = crypto.randomUUID();
  const days = twice
    ? [day('Push', [ex(bench)]), day('Push', [ex(bench, 2)], { same: true }), day('Pull', [ex(row)]), day('Rest', [], { rest: true })]
    : [day('Push', [ex(bench)]), day('Pull', [ex(row)])];
  return new FakeSupabase({ exercises: [bench, row], splits: [{ id: spId, name: twice ? 'Twice a day' : 'Push Pull', days }], sessions: [sessionOn(spId, 0, daysAgo), ...(two ? [{ ...sessionOn(spId, 1, daysAgo), id: crypto.randomUUID(), name: 'Pull' }] : [])] });
}
const startButton = page => page.locator('#nav .nav-train');
/* a split day's own menu (its ⋯) */
const dayMenu = async (page, card, label) => { await card.locator('[data-act="day-menu"]').click(); await page.locator('#sheet .menu button', { hasText: label }).click(); await expect(page.locator('#sheet')).toBeHidden(); };
const noDayMenu = async (page, card, label) => { await card.locator('[data-act="day-menu"]').click(); await expect(page.locator('#sheet .menu button').first()).toBeVisible(); await expect(page.locator('#sheet .menu button', { hasText: label })).toHaveCount(0); await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden(); };

/* the panel behind the date on Home: today's plan, then today's summary */
const openToday = async page => { await page.locator('.ts-open').click(); await expect(page.locator('#tsheet')).toHaveClass(/is-open/); return page.locator('#tsheet'); };
const closeToday = async page => { await page.locator('#tsheet .tsh-x').click(); await expect(page.locator('#tsheet')).toBeHidden(); };

test('after training today, the day’s panel sums it up with the next day waiting', async ({ page }) => {
  const fake = setup();
  await login(page, fake, 'A');
  const sum = await openToday(page);
  await expect(sum.locator('#tsh-title')).toHaveText('Today’s summary');
  await expect(sum.locator('.ts-kv')).toContainText('1session');
  await expect(sum.locator('.ts-kv')).toContainText('3sets');
  await expect(sum.locator('.ts-next')).toContainText('Next time');
  await expect(sum.locator('.ts-next')).toContainText('Pull');
  await expect(sum.locator('[data-to="rest"], [data-to="start"]')).toHaveCount(0);
});

test('starting again the same day asks first; Not now logs nothing', async ({ page }) => {
  const fake = setup();
  await login(page, fake, 'A');
  await startButton(page).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('You’ve trained today');
  await expect(page.locator('#sheet-body')).toContainText('Start a 2nd session');
  await page.locator('#sheet-body .btns [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  expect(fake.sessions).toHaveLength(1);

  /* confirming opens the day picker, with today's day marked as done */
  await startButton(page).click();
  await page.click('#sec-go');
  await expect(page.locator('#sheet-body h3')).toHaveText('Second session today');
  await expect(page.locator('.st-day.done')).toContainText('done today');
  await page.locator('.st-day', { hasText: 'Pull' }).click();
  await expect(page).toHaveURL(/\/session\//);
  await expect.poll(() => fake.sessions.length).toBe(2);
});

test('after the question, a second session can be a blank one', async ({ page }) => {
  const fake = setup();
  await login(page, fake, 'A');
  await startButton(page).click();
  await page.click('#sec-go');
  await expect(page.locator('#sheet-body h3')).toHaveText('Second session today');
  await page.locator('#sheet-body [data-st-foot]', { hasText: 'Blank session' }).click();
  await expect(page).toHaveURL(/\/session\//);
  await expect.poll(() => fake.sessions.length).toBe(2);
});

test('a planned second session is up next on the same day and starts without asking', async ({ page }) => {
  const fake = setup({ twice: true });
  await login(page, fake, 'A');
  const plan = await openToday(page);
  await expect(plan.locator('.ts-next')).toContainText('Later today');
  await expect(plan.locator('.ts-day')).toContainText('Day 1 · 2nd session');
  await expect(plan.locator('[data-to="start"]')).toBeVisible();
  await closeToday(page);
  await startButton(page).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('Second session today');
  const planned = page.locator('.st-day.next');
  await expect(planned).toContainText('Day 1 · 2nd session');
  await planned.click();
  await expect(page).toHaveURL(/\/session\//);
  await expect.poll(() => fake.sessions.length).toBe(2);
  await expect.poll(() => fake.sessions.find(s => !s.ended_at)?.split_day).toBe(1);
});

test('a second session not done that day is skipped: the split moves on to the next day', async ({ page }) => {
  const fake = setup({ twice: true, daysAgo: 1 });
  await login(page, fake, 'A');
  const plan = await openToday(page);
  await expect(plan.locator('.ts-day')).toContainText('Pull');
  await expect(plan.locator('.ts-day')).toContainText('Day 2');
  await expect(plan).not.toContainText('2nd session');
  await closeToday(page);
  /* not trained today, so starting doesn't ask */
  await startButton(page).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('Start a session');
});

test('the split editor marks a day as a second session on the same day, and back', async ({ page }) => {
  const fake = setup({ twice: true, daysAgo: 1 });
  await login(page, fake, 'A');
  await page.goto('/splits/' + fake.splits[0].id);
  const cards = page.locator('.days > .day');
  await expect(cards.nth(1).locator('.day-n')).toHaveText('Day 1 · 2nd session');
  await expect(cards.nth(1)).toHaveClass(/second/);
  await expect(cards.nth(2).locator('.day-n')).toHaveText('Day 2');
  await dayMenu(page, cards.nth(1), 'Make it its own day');
  await expect(cards.nth(1).locator('.day-n')).toHaveText('Day 2');
  await expect(cards.nth(2).locator('.day-n')).toHaveText('Day 3');
  await expect.poll(() => fake.splits[0].days[1].same).toBe(false);
  await dayMenu(page, cards.nth(2), 'Same day as Day 2');
  await expect(cards.nth(2).locator('.day-n')).toHaveText('Day 2 · 2nd session');
  await expect.poll(() => fake.splits[0].days[2].same).toBe(true);
  /* the first day and days after a rest day can't be a second session */
  await noDayMenu(page, cards.nth(0), 'Same day as');
});

test('moving a second session to the top makes it its own day', async ({ page }) => {
  const fake = setup({ twice: true, daysAgo: 1 });
  await login(page, fake, 'A');
  await page.goto('/splits/' + fake.splits[0].id);
  const cards = page.locator('.days > .day');
  await dayMenu(page, cards.nth(1), 'Move earlier');
  await expect(cards.nth(0).locator('.day-n')).toHaveText('Day 1');
  await expect(cards.nth(1).locator('.day-n')).toHaveText('Day 2');
  await expect.poll(() => fake.splits[0].days.some(d => d.same)).toBe(false);
});

test('two sessions today: the panel lists both, and a third can\'t start', async ({ page }) => {
  const fake = setup({ two: true });
  await login(page, fake, 'A');
  const sum = await openToday(page);
  await expect(sum.locator('.ts-kv')).toContainText('2sessions');
  await expect(sum.locator('.ts-kv')).toContainText('6sets');
  await expect(sum.locator('.list .row')).toHaveCount(2);
  await sum.locator('.list .row').filter({ hasText: 'Pull' }).first().click();
  await expect(page).toHaveURL(/\/session\//);
  await expect(page.locator('#tsheet')).toBeHidden();
  await page.goto('/');
  await startButton(page).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('Done for today');
  await expect(page.locator('#sheet-body')).toContainText('the most for one day');
  await page.locator('#sheet-body .btns [data-act="close"]').click();
  expect(fake.sessions).toHaveLength(2);
});

test('a split day can\'t be a third session of the same day', async ({ page }) => {
  const fake = setup({ twice: true, daysAgo: 1 });
  await login(page, fake, 'A');
  await page.goto('/splits/' + fake.splits[0].id);
  const cards = page.locator('.days > .day');
  await expect(cards.nth(1).locator('.day-n')).toHaveText('Day 1 · 2nd session');
  await noDayMenu(page, cards.nth(2), 'Same day as');
});

test('on a rest day no session can be started until the rest day is undone', async ({ page }) => {
  const fake = setup({ daysAgo: 1 });
  await login(page, fake, 'A');
  await (await openToday(page)).locator('[data-to="rest"]').click();
  await expect.poll(() => fake.profiles[0].rest_days?.length || 0).toBe(1);
  /* the start button turns into a moon and stars */
  await expect(startButton(page)).toHaveClass(/\brest\b/);
  await expect(startButton(page)).toHaveAttribute('aria-label', /Rest day/);
  await expect(startButton(page).locator('.nl')).toContainText('Rest day');
  await expect(page.locator('.hero h1.display')).toContainText('Rest day');
  /* the + button asks; Keep resting changes nothing */
  await startButton(page).click();
  await expect(page.locator('#sheet-body h3')).toHaveText('Today is a rest day');
  await page.locator('#sheet-body .btns [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  expect(fake.sessions).toHaveLength(1);
  /* so does starting a day from the split */
  await page.goto('/splits/' + fake.splits[0].id);
  await page.locator('[data-act="start-day"]').first().click();
  await expect(page.locator('#sheet-body h3')).toHaveText('Today is a rest day');
  await page.locator('#sheet-body .btns [data-act="close"]').click();
  /* and the today panel has no Start, only Undo */
  await page.goto('/');
  await page.locator('.ts-open').click();
  await expect(page.locator('#tsheet [data-to="start"]')).toHaveCount(0);
  await expect(page.locator('#tsheet [data-to="unrest"]')).toBeVisible();
  await page.locator('#tsheet [data-act="top-close"]').first().click({ force: true });
  await expect(page.locator('#tsheet')).toBeHidden();
  /* Undo rest day carries on to starting */
  await startButton(page).click();
  await page.click('#rest-go');
  await expect.poll(() => fake.profiles[0].rest_days?.length || 0).toBe(0);
  await expect(startButton(page)).not.toHaveClass(/\brest\b/);
  await expect(page.locator('#sheet-body h3')).toHaveText('Start a session');
  await page.locator('#sheet-body [data-st-foot]', { hasText: 'Blank session' }).click();
  await expect(page).toHaveURL(/\/session\//);
  await expect.poll(() => fake.sessions.length).toBe(2);
});

/* the greeting after training says what happened: a new PR by name, else what's next in the split */
test('after training, the greeting names what’s next in the split', async ({ page }) => {
  await login(page, setup(), 'A');
  const h = page.locator('.hero h1.display');
  await expect(h).toContainText('Push is done.');
  await expect(h).toContainText('Pull is next.');
});

test('after a session with a PR, the greeting names the lift', async ({ page }) => {
  const fake = setup();
  /* an older, lighter Bench Press: today's 80×8 is a weight PR */
  fake.sessions.push({ ...sessionOn(fake.splits[0].id, 1, 4), id: crypto.randomUUID(), items: [{ id: 'o1', exId: bench.id, sets: [{ id: 'o1s', w: 75, r: 8, done: true }] }] });
  await login(page, fake, 'A');
  await expect(page.locator('.hero h1.display')).toContainText(/New PR on\s*Bench Press\./);
});
