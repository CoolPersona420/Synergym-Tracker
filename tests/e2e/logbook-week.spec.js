/* The Logbook's page: this week as a brighter card with its days as a chart, the weeks before it on softer blocks, and the
   calendar's held day, which logs it, logs it again or makes it a rest day. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { openLogbook, pickDay } from './logbook.js';

/* sessions placed by week and weekday (Monday 0), so a run on any day has the same picture; nothing in the future */
const monday = w => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 7 * w); return d; };
function weeks() {
  const base = benchHistory(), ex = base.exercises[0];
  const s = (w, day, name, kg, reps = 8) => { const t = monday(w); t.setDate(t.getDate() + day); t.setHours(0, 5);
    return { id: crypto.randomUUID(), name, started_at: t.toISOString(), ended_at: new Date(+t + 6e4).toISOString(), items: [{ id: `i${w}${day}`, exId: ex.id, sets: [1, 2, 3].map(n => ({ id: `s${w}${day}${n}`, w: kg, r: reps, d: true })) }], notes: '', updated_at: t.toISOString() }; };
  return { base, s };
}
/* a real finger on a phone: letting go ends in a tap on whatever is under it by then, which must not close the popup */
const hold = async (page, info, cell) => {
  if (info.project.name === 'desktop') return cell.click({ button: 'right' });
  /* not while the page is still sliding in */
  await cell.scrollIntoViewIfNeeded(); await page.waitForFunction(() => !document.getElementById('opening') && !document.documentElement.classList.contains('vt'));
  const b = await cell.boundingBox(), cdp = await page.context().newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]); await page.waitForTimeout(600); await touch('touchEnd', []); await page.waitForTimeout(500);
  await expect(page.locator('#sheet')).toBeVisible();
};
const row = (fake, id) => fake.sessions.find(x => x.id === id);

test('this week stands out: its days as bars, filled to last week, over its own sessions', async ({ page }) => {
  test.skip(Date.now() - +monday(0) < 10 * 6e4, 'the week is minutes old');
  const { base, s } = weeks(), now = s(0, 0, 'Push', 50), was = s(-1, 0, 'Push', 100), later = s(-1, 6, 'Legs', 100);
  await login(page, new FakeSupabase({ exercises: base.exercises, sessions: [now, was, later] }), 'A');
  await page.goto('/history');
  const card = page.locator('#hlist .lw.now');
  await expect(card.locator('h2')).toHaveText('This week');
  await expect(card.locator('.lw-h')).toContainText('1 of 3 sessions');
  await expect(card.locator('.lw-d')).toHaveCount(7);
  /* half of what it was: a bar half full, and the words say how much less */
  const bar = card.locator('button.lw-d');
  await expect(bar).toHaveCount(1);
  await expect(bar).toHaveAttribute('aria-label', /^Push, Monday, 1\.2 t, 50% less than last week$/);
  expect(await bar.locator('.lw-f i').evaluate(e => e.style.height)).toBe('50%');
  await expect(card.locator('.lw-t')).toContainText('1.2 t less than last week');
  /* what last Sunday held waits as Sunday's target, unless today is Sunday past it */
  await expect(card.locator('.lw-d').last().locator('.lw-f')).toHaveCount(1);
  await expect(card.locator('.lw-d').last().locator('.lw-f i')).toHaveCount(0);
  await expect(card.locator('.lw-d.now small')).toHaveText('Today');
  /* brighter than the weeks before, in every theme's own colours */
  const bg = async l => l.evaluate(e => getComputedStyle(e).backgroundColor);
  expect(await bg(card)).not.toBe(await bg(page.locator('#hlist .lw-b').first()));
  /* its own sessions are in the card, once; a day of the chart opens its session */
  await expect(page.locator(`#hlist .row[data-id="${now.id}"]`)).toHaveCount(1);
  await expect(card.locator(`.row[data-id="${now.id}"] .sb`)).toBeVisible();
  await bar.click();
  await expect(page).toHaveURL(new RegExp(now.id));
  /* searching shows results only */
  await page.goto('/history'); await expect(card).toBeVisible();
  await page.locator('.hsearch input').fill('push'); if (await page.locator('#sheet').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('.hf-n')).toHaveText('2 sessions found');
  await expect(page.locator('.lw-c')).toHaveCount(0);
});

test('rows have their sets as bars and name what they beat; no lines, and nothing wider than the screen', async ({ page }) => {
  const { base, s } = weeks(), old = s(-3, 1, 'Push', 80), pr = s(-2, 1, 'Push', 90);
  await login(page, new FakeSupabase({ exercises: base.exercises, sessions: [pr, old] }), 'A');
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/history');
  const r = page.locator(`#hlist .row[data-id="${pr.id}"]`);
  await expect(r.locator('.rw-pr')).toContainText('90×8');
  await expect(r.locator('.sb .pr')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const lines = () => page.evaluate(() => [...document.querySelectorAll('#hlist *, .lb-wrap *, .lb-now')].filter(e => { const c = getComputedStyle(e), w = k => parseFloat(c[`border${k}Width`]) > 0 && c[`border${k}Style`] !== 'none'; return (w('Top') || w('Bottom')) && !(w('Left') && w('Right')); }).map(e => e.className));
  expect(await lines()).toEqual([]);
  await page.goto('/logbook'); await expect(page.locator('#lb-cal')).toBeVisible();
  /* the month's arrows both fit in the card */
  const cal = await page.locator('#lb-cal').boundingBox(), next = await page.locator('.lb-next').boundingBox();
  expect(next.x + next.width).toBeLessThanOrEqual(cal.x + cal.width - 8);
  expect(await lines()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the calendar has today at the top, and holding a day logs it or makes it a rest day', async ({ page }, info) => {
  const data = benchHistory(), fake = new FakeSupabase(data);
  await login(page, fake, 'A'); await openLogbook(page);
  await expect(page.locator('.lb-now b')).toHaveText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }));
  await expect(page.locator('#lb-day')).toBeEmpty();
  /* how it's done is said until it's been done once */
  await expect(page.locator('.lb-tip')).toHaveText(/a day to log it$/);
  /* held: the popup, and letting go isn't also a tap */
  const t = Date.now() - 864e5 * 5, k = await page.evaluate(t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, t), cell = page.locator(`.lb-d[data-k="${k}"]`);
  if (!(await cell.count())) await page.click('.lb-prev');
  await hold(page, info, cell);
  const box = page.locator('#sheet .lb-do');
  await expect(box.locator('button')).toHaveText(['Log a session', 'Rest day']);
  await expect(page.locator('.lb-tip')).toHaveCount(0);
  for (const b of await box.locator('button').all()) await expect.poll(async () => (await b.boundingBox()).height).toBeGreaterThan(60);
  await box.locator('button', { hasText: 'Rest day' }).click();
  await expect(cell).toHaveClass(/rd/);
  /* a rest day stands in its row like any other */
  const top = l => l.evaluate(e => e.offsetTop), beside = page.locator('.lb-d.rd + .lb-d, .lb-d:has(+ .lb-d.rd)').filter({ hasNot: page.locator('.none') });
  expect(await cell.evaluate(e => getComputedStyle(e).marginTop)).toBe('0px'); expect((await Promise.all((await beside.all()).map(top))).includes(await top(cell))).toBe(true);
  await expect(page.locator('#sheet')).toBeHidden();
  await hold(page, info, cell);
  await expect(box.locator('button')).toHaveText(['Log a session', 'Undo rest day']);
  await box.locator('button', { hasText: 'Undo' }).click();
  await expect(cell).not.toHaveClass(/rd/);
});

test('a logged day held is logged again: the new session takes the old one’s place on Save, and Undo brings it back', async ({ page }, info) => {
  const data = benchHistory(), last = data.sessions[0], fake = new FakeSupabase(data), n = data.sessions.length;
  await login(page, fake, 'A'); await openLogbook(page);
  const k = await pickDay(page, Date.parse(last.started_at)), cell = page.locator(`.lb-d[data-k="${k}"]`);
  await expect(page.locator(`#lb-day .row[data-id="${last.id}"]`)).toBeVisible();
  await hold(page, info, cell);
  await expect(page.locator('#sheet .lb-do button')).toHaveText(['Relog session', 'Relog as rest']);
  await expect(page.locator('#sheet .lb-add')).toHaveText('Add a second session');
  await page.click('[data-act="lb-relog"]');
  await expect(page.locator('#sheet h3')).toContainText('Relog');
  await page.locator('#sheet button', { hasText: 'Blank session' }).click();
  await page.click('[data-act="add-ex"]'); await page.locator(`[data-act="pk-pick"][data-id="${data.exercises[0].id}"]`).click();
  await page.locator('#view [data-act="done"]').first().click();
  /* nothing is lost before it's saved */
  expect(row(fake, last.id)).toBeTruthy();
  await page.click('[data-act="edit-save"]');
  await expect(page.locator('#toast')).toContainText('Relogged for');
  await expect.poll(() => [!!row(fake, last.id), fake.sessions.length]).toEqual([false, n]);
  const made = fake.sessions.find(x => !data.sessions.some(y => y.id === x.id));
  expect(new Date(made.started_at).toDateString()).toBe(new Date(last.started_at).toDateString());
  await page.locator('#toast button').click();
  await expect.poll(() => [!!row(fake, last.id), !!row(fake, made.id), fake.sessions.length]).toEqual([true, false, n]);
});

test('leaving a relog without saving keeps the day as it was', async ({ page }, info) => {
  const data = benchHistory(), last = data.sessions[0], fake = new FakeSupabase(data);
  await login(page, fake, 'A'); await openLogbook(page);
  const k = await pickDay(page, Date.parse(last.started_at));
  await hold(page, info, page.locator(`.lb-d[data-k="${k}"]`));
  await page.click('[data-act="lb-relog"]'); await page.locator('#sheet button', { hasText: 'Blank session' }).click();
  await page.click('[data-act="edit-discard"]');
  await expect(page).toHaveURL(/\/logbook$/);
  await expect(page.locator(`#lb-day .row[data-id="${last.id}"]`)).toBeVisible();
  await page.waitForTimeout(500); expect(fake.sessions.length).toBe(data.sessions.length);
});

test('relogging as rest asks first, and Undo puts the session back', async ({ page }, info) => {
  const data = benchHistory(), last = data.sessions[0], fake = new FakeSupabase(data);
  await login(page, fake, 'A'); await openLogbook(page);
  const k = await pickDay(page, Date.parse(last.started_at)), cell = page.locator(`.lb-d[data-k="${k}"]`);
  await hold(page, info, cell);
  await page.click('[data-act="lb-rerest"]');
  await expect(page.locator('#sheet')).toContainText('Make it a rest day?');
  await expect(page.locator('#sheet')).toContainText('Push');
  expect(row(fake, last.id)).toBeTruthy();
  await page.click('#cf-yes');
  await expect(cell).toHaveClass(/rd/);
  await expect.poll(() => !!row(fake, last.id)).toBe(false);
  await page.locator('#toast button').click();
  await expect(cell).toHaveClass(/l[1-4]/);
  await expect.poll(() => !!row(fake, last.id)).toBe(true);
  await expect(page.locator(`#lb-day .row[data-id="${last.id}"]`)).toBeVisible();
});
