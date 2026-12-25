/* The live session: one exercise open, a bar for each set, and the panel at the thumb. Its slides are tested with a
   real finger (phone), its buttons on both. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const dips = { id: crypto.randomUUID(), name: 'Dips', muscle: 'Chest', kind: 'bw' };
const run = { id: crypto.randomUUID(), name: 'Running', muscle: 'Cardio', kind: 'c' };
const at = n => new Date(Date.now() - n * 864e5).toISOString();
const past = (n, w, r = 8) => ({ id: crypto.randomUUID(), name: 'Push', started_at: at(n), ended_at: at(n - .04), items: [{ id: 'p' + n, exId: bench.id, sets: [1, 2, 3].map(k => ({ id: `p${n}${k}`, w, r, done: true })) }] });
const sets = (k, n, pw, pr) => Array.from({ length: n }, (_, i) => ({ id: k + (i + 1), w: null, r: null, pw, pr, done: false }));
function setup({ items, profile = {} } = {}) {
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 6e5).toISOString(), ended_at: null,
    items: items || [{ id: 'L1', exId: bench.id, sets: sets('q', 3, 80, 8) }, { id: 'L2', exId: row.id, sets: sets('r', 2, 60, 10) }, { id: 'L3', exId: dips.id, sets: sets('d', 2, null, 12) }] };
  const fake = new FakeSupabase({ defaults: [], exercises: [bench, row, dips, run], sessions: [past(9, 80, 7), past(2, 80), live], profile });
  return { fake, live, saved: () => fake.sessions.find(s => s.id === live.id) };
}
async function open(page, o) { const x = setup(o); await login(page, x.fake, 'A'); await page.goto('/session/' + x.live.id); await expect(page.locator('.lv-pan')).toBeVisible(); await page.waitForTimeout(900); return x; }
const bar = (page, id) => page.locator(`.lv-b[data-set="${id}"]`), go = page => page.locator('.lv-pan .lv-go'), num = (page, f) => page.locator(`.lv-pan input[data-f="${f}"]`), tile = (page, id) => page.locator(`.lv-i[data-item="${id}"]`);
async function drag(page, loc, dx, dy, { at: [fx, fy] = [.5, .5], hold = 0, before = 0, up = true, step = 16 } = {}) {
  const b = await loc.boundingBox(), x = b.x + b.width * fx, y = b.y + b.height * fy;
  const cdp = await page.context().newCDPSession(page), t = (type, a, c) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: c }] });
  await t('touchStart', x, y); if (before) await page.waitForTimeout(before);
  for (let i = 1; i <= 10; i++) { await t('touchMove', x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(step); }
  if (hold) await page.waitForTimeout(hold);
  if (up) return t('touchEnd'); return () => t('touchEnd');
}
const phoneOnly = info => test.skip(info.project.name !== 'phone', 'a finger');

test('one exercise is open; Log makes the shown numbers the set’s, starts the rest and asks what was left', async ({ page }) => {
  const { saved } = await open(page);
  await expect(page.locator('.lv-c')).toHaveCount(1);
  await expect(page.locator('.lv-ch h2')).toHaveText('Bench Press');
  await expect(tile(page, 'L2')).toContainText('2 sets · 60 kg');
  await expect(page.locator('.lv-pt h2')).toHaveText('Set 1 of 3');
  await expect(page.locator('#lv-v')).toHaveText('Same as last time');
  await expect(bar(page, 'q1')).toContainText('Last 80 × 8');
  /* nothing counts before it's logged: a changed number is only a plan */
  await page.locator('.lv-pan [data-k="r"][data-d="1"]').click();
  await expect(num(page, 'r')).toHaveValue('9');
  await expect(page.locator('#lv-v')).toHaveText('A new record');
  await expect.poll(() => saved().items[0].sets[0].pr).toBe(9);
  expect(saved().items[0].sets[0].r).toBeNull();
  /* the sets after it that had the same number come along */
  await expect(bar(page, 'q3')).toContainText('80 kg × 9');
  await go(page).click();
  await expect(bar(page, 'q1')).toHaveClass(/\bok\b/);
  await expect(bar(page, 'q1')).toContainText('Record');
  await expect(page.locator('.lv-ring [data-rt]')).toHaveText(/^1:(29|30)$/);
  await expect(page.locator('#lv-cnt')).toHaveText('1 of 7 sets');
  await page.locator('.lv-rir [data-v="2"]').click();
  await expect(page.locator('.lv-ends')).toHaveText('Right on target');
  await expect(bar(page, 'q1')).toContainText('2 left');
  await expect.poll(() => { const s = saved().items[0].sets[0]; return [s.w, s.r, s.done, s.rir]; }).toEqual([80, 9, true, 2]);
  await expect(go(page)).toHaveText('Start set 2');
  await go(page).click();
  await expect(page.locator('.lv-pt h2')).toHaveText('Set 2 of 3');
});

test('the last set of an exercise closes it and opens the next; the last of all says so, with Finish', async ({ page }) => {
  await open(page);
  const log = async t => { await expect(go(page)).toHaveText(t); await go(page).click(); await page.waitForTimeout(420); };
  await log('Log set 1'); await log('Start set 2'); await log('Log set 2'); await log('Start set 3'); await log('Log set 3');
  await expect(go(page)).toHaveText('Start Barbell Row');
  await expect(tile(page, 'L2')).toHaveClass(/\bopen\b/, { timeout: 3000 });
  await expect(tile(page, 'L1').locator('.lv-t')).toHaveClass(/\bdone\b/);
  await expect(tile(page, 'L1')).toContainText('3 sets done');
  await log('Start Barbell Row'); await log('Log set 1'); await log('Start set 2'); await log('Log set 2'); await log('Start Dips');
  await expect(num(page, 'w')).toHaveValue('');
  await expect(num(page, 'r')).toHaveValue('12');
  await log('Log set 1'); await log('Start set 2'); await log('Log set 2'); await log('Wrap up');
  await expect(page.locator('.lv-end b')).toHaveText('All 7 sets done');
  await expect(page.locator('.lv-c')).toHaveCount(0);
  await log('Finish');
  await expect(page.locator('.lv-pan')).toHaveCount(0);
});

test('a logged set can be opened, changed and taken back; the panel says how to get back', async ({ page }) => {
  const { saved } = await open(page);
  await go(page).click(); await expect(go(page)).toHaveText('Start set 2'); await page.waitForTimeout(420); await go(page).click();
  await bar(page, 'q1').click();
  await expect(page.locator('.lv-pt h2')).toHaveText('Edit set 1');
  await page.locator('.lv-pan [data-k="w"][data-d="1"]').click();
  await expect.poll(() => saved().items[0].sets[0].w).toBe(82.5);
  await expect(bar(page, 'q2')).toContainText('80 kg × 8');
  await expect(go(page)).toHaveText('Back to set 2');
  await go(page).click(); await expect(page.locator('.lv-pt h2')).toHaveText('Set 2 of 3');
  await bar(page, 'q1').click(); await page.locator('.lv-pan .lv-pill').click();
  await expect(bar(page, 'q1')).not.toHaveClass(/\bok\b/);
  await expect(page.locator('.lv-pt h2')).toHaveText('Set 1 of 3');
  await expect(num(page, 'w')).toHaveValue('82.5');
  await expect.poll(() => { const s = saved().items[0].sets[0]; return [s.w, s.pw, s.done]; }).toEqual([null, 82.5, false]);
});

test('slide a set right to log it and right again to take it back; a short slide or a scroll does nothing', async ({ page }, info) => {
  phoneOnly(info); const { saved } = await open(page), b = bar(page, 'q2');
  await drag(page, b, 90, 0, { at: [.2, .5], hold: 120 }); await page.waitForTimeout(450);
  await expect(b).not.toHaveClass(/\bok\b/);
  await drag(page, b, 10, 70); await page.waitForTimeout(300);
  await expect(b).not.toHaveClass(/\bok\b/);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
  await drag(page, b, 200, 0, { at: [.2, .5], hold: 60 });
  await expect(b).toHaveClass(/\bok\b/);
  await expect.poll(() => saved().items[0].sets[1].done).toBe(true);
  await page.waitForTimeout(700);
  await drag(page, b, 200, 0, { at: [.2, .5], hold: 60 });
  await expect(b).not.toHaveClass(/\bok\b/);
  await expect.poll(() => saved().items[0].sets[1].done).toBe(false);
  /* the line that says how they slide has been learnt */
  await expect(page.locator('.lv-tip')).toHaveCount(0);
});

test('slide a set left to delete it, an exercise left to take it out; Undo brings each back', async ({ page }, info) => {
  phoneOnly(info); const { saved } = await open(page);
  await drag(page, bar(page, 'q2'), -170, 0, { at: [.8, .5], hold: 60 });
  await expect(page.locator('#toast')).toContainText('Set 2 deleted');
  await expect(bar(page, 'q2')).toHaveCount(0);
  await page.locator('#toast button').click();
  await expect(bar(page, 'q2')).toBeVisible(); await page.waitForTimeout(500);
  await drag(page, tile(page, 'L2').locator('.lv-t'), -170, 0, { at: [.8, .5], hold: 60 });
  await expect(page.locator('#toast')).toContainText('Barbell Row removed');
  await expect(tile(page, 'L2')).toHaveCount(0);
  await expect.poll(() => saved().items.length).toBe(2);
  await page.locator('#toast button').click();
  await expect(tile(page, 'L2')).toBeVisible();
  await expect.poll(() => saved().items.map(i => i.id)).toEqual(['L1', 'L2', 'L3']);
});

test('slide a closed exercise right to log all its sets; Undo takes them back', async ({ page }, info) => {
  phoneOnly(info); const { saved } = await open(page);
  const end = await drag(page, tile(page, 'L2').locator('.lv-t'), 220, 0, { at: [.2, .5], hold: 60, up: false });
  await expect(tile(page, 'L2')).toContainText('Log all sets'); await end();
  await expect(tile(page, 'L2').locator('.lv-t')).toHaveClass(/\bdone\b/);
  await expect(page.locator('#toast')).toContainText('2 sets logged');
  await expect.poll(() => saved().items[1].sets.map(s => [s.w, s.r, s.done])).toEqual([[60, 10, true], [60, 10, true]]);
  await expect(page.locator('.lv-pt h2')).toHaveText('Set 1 of 3');
  await page.locator('#toast button').click();
  await expect(tile(page, 'L2')).toContainText('2 sets · 60 kg');
});

test('slide a number: right is more, a step at a time, and the sets after it follow', async ({ page }, info) => {
  phoneOnly(info); await open(page);
  await drag(page, page.locator('.lv-n').first(), 40, 0, { hold: 200 }); await page.waitForTimeout(400);
  await expect(num(page, 'w')).toHaveValue('85');
  await expect(bar(page, 'q3')).toContainText('85 kg × 8');
  await drag(page, page.locator('.lv-n').nth(1), -40, 0, { hold: 200 }); await page.waitForTimeout(400);
  await expect(num(page, 'r')).toHaveValue('6');
  await expect(page.locator('#lv-v')).toHaveText('A new record');
  /* a slide never opens the keyboard */
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
});

test('hold an exercise and move it; hold a set for its menu', async ({ page }, info) => {
  phoneOnly(info); const { saved } = await open(page);
  await drag(page, tile(page, 'L3').locator('.lv-t'), 0, -70, { before: 520, hold: 150 });
  await expect.poll(() => saved().items.map(i => i.id)).toEqual(['L1', 'L3', 'L2']);
  await page.waitForTimeout(500);
  await expect(page.locator('.lv-ch h2')).toHaveText('Bench Press');
  await drag(page, bar(page, 'q1'), 0, 0, { before: 520 });
  await expect(page.locator('#sheet')).toContainText('Delete set');
});

test('pull the panel down to lower it, and up again; it still logs', async ({ page }, info) => {
  phoneOnly(info); await open(page); const pan = page.locator('.lv-pan'), h = async () => Math.round((await pan.boundingBox()).height);
  await drag(page, page.locator('.lv-pt'), 0, 90);
  await expect(pan).toHaveClass(/\blow\b/); await page.waitForTimeout(450); expect(await h()).toBe(92);
  await expect(pan).toContainText('80 kg × 8');
  await go(page).click(); await expect(pan).toContainText('Rest');
  await drag(page, page.locator('.lv-grab'), 0, -60);
  await expect(pan).not.toHaveClass(/\blow\b/); await expect(page.locator('.lv-ring')).toBeVisible();
});

test('typed numbers: a set takes them, and an unlogged change is asked about before finishing', async ({ page }) => {
  const { saved } = await open(page);
  await go(page).click(); await expect(go(page)).toHaveText('Start set 2'); await page.waitForTimeout(420); await go(page).click();
  await num(page, 'w').fill('77.5'); await num(page, 'r').fill('9'); await num(page, 'r').press('Enter');
  await expect(bar(page, 'q2')).toContainText('77.5 kg × 9');
  await page.locator('.s-top [data-act="finish"]').click();
  await expect(page.locator('#sheet')).toContainText('Log set 2 too?');
  await page.locator('#sheet button', { hasText: 'Log it and finish' }).click();
  await expect(page.locator('.lv-pan')).toHaveCount(0);
  await expect.poll(() => saved().ended_at).toBeTruthy();
  expect(saved().items[0].sets.filter(s => s.done).map(s => [s.w, s.r])).toEqual([[80, 8], [77.5, 9]]);
});

test('Cancel stops the rest: the ring goes, the next set comes up, nothing is kept and nothing chimes; the ⋯ menu does the same', async ({ page }) => {
  await open(page);
  await go(page).click();
  const cancel = page.locator('[data-act="rest-cancel"]'); await expect(cancel).toBeVisible();
  /* easy to hit, in line with −15 s and +15 s, and none of the three cut off */
  const b = await page.locator('.lv-adj button').evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return { y: r.top, w: r.width, h: r.height, fits: e.scrollWidth <= e.clientWidth + 1 }; }));
  expect(b).toHaveLength(3); for (const x of b) { expect(x.y).toBeCloseTo(b[0].y, 0); expect(x.h).toBeGreaterThanOrEqual(36); expect(x.w).toBeGreaterThan(50); expect(x.fits).toBe(true); }
  await page.waitForTimeout(450); await cancel.click();
  await expect(go(page)).toHaveText('Log set 2'); await expect(page.locator('.lv-ring')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();
  await page.waitForTimeout(500); await go(page).click(); await expect(cancel).toBeVisible();
  await page.click('[data-act="sess-menu"]'); await page.locator('#sheet [data-mi]', { hasText: 'Cancel the rest' }).click();
  await expect(cancel).toHaveCount(0); expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();
});

test('with the rest timer off, the next set comes straight up and the question sits under the one just done', async ({ page }) => {
  await open(page, { profile: { rest_enabled: false }, items: [{ id: 'L1', exId: bench.id, sets: sets('q', 2, 80, 8) }, { id: 'L2', exId: row.id, sets: sets('r', 2, 60, 10) }] });
  await go(page).click();
  await expect(bar(page, 'q1')).toHaveClass(/\bok\b/);
  await expect(page.locator('.lv-pt h2')).toHaveText('Set 2 of 2');
  await page.locator('.lv-s[data-set="q1"] .rir [data-v="1"]').click();
  await expect(bar(page, 'q1')).toContainText('1 left');
  /* the timer is a tap away */
  await page.locator('.lv-pan .rest-fab').click(); await expect(page.locator('.lv-ring [data-rt]')).toHaveText(/^1:(29|30)$/);
  await go(page).click(); await expect(go(page)).toHaveText('Log set 2'); await go(page).click();
  /* an exercise's last set is asked about in the panel, and nothing hurries you on */
  await expect(page.locator('.lv-rir')).toBeVisible(); await expect(page.locator('.lv-pan .lv-pill')).toHaveText('+ Set');
  await expect(go(page)).toHaveText('Start Barbell Row');
});

test('cardio: time and distance in the panel, the pace as its verdict', async ({ page }) => {
  const { saved } = await open(page, { items: [{ id: 'C1', exId: run.id, m: ['d', 'e'], sets: [{ id: 'c1', t: null, d: null, done: false }] }, { id: 'L2', exId: row.id, sets: sets('r', 1, 60, 10) }] });
  await expect(page.locator('.lv-pt h2')).toHaveText('Running');
  await go(page).click();
  await expect(page.locator('#toast')).toContainText('Add the time first');
  await num(page, 'ct').fill('30'); await num(page, 'cd').fill('5');
  await expect(page.locator('#lv-v')).toHaveText('6:00 /km');
  await expect(bar(page, 'c1')).toContainText('30:00 · 5 km');
  await go(page).click();
  await expect(bar(page, 'c1')).toHaveClass(/\bok\b/);
  await expect.poll(() => { const s = saved().items[0].sets[0]; return [s.t, s.d, s.done]; }).toEqual([1800, 5000, true]);
  await expect(tile(page, 'L2')).toHaveClass(/\bopen\b/, { timeout: 3000 });
});

test('a split day never fills in fewer reps than that set got last time; Use puts the same back', async ({ page }) => {
  const reps = [7, 6, 6, 5], old = n => ({ id: crypto.randomUUID(), name: 'Push', started_at: at(n), ended_at: at(n - .04), items: [{ id: 'o' + n, exId: bench.id, sets: reps.map((r, k) => ({ id: `o${n}${k}`, w: 90, r, done: true })) }] });
  const split = { id: crypto.randomUUID(), name: 'Mine', updated_at: at(1), days: [{ type: 'Push', exercises: [{ exId: bench.id, name: 'Bench Press', kind: 'w', muscle: 'Chest', sets: 4, reps: '5–8' }] }] };
  const fake = new FakeSupabase({ defaults: [], exercises: [bench], sessions: [old(9), old(4)], splits: [split] });
  await login(page, fake, 'A');
  await page.locator('#nav .nav-train').click(); await page.locator('#sheet .st-day').first().click(); await page.waitForURL(/session/);
  /* the target is one rep more than the weakest set, for every set but the one that already did more */
  await expect(page.locator('.sugg b')).toHaveText('90×6');
  const said = () => page.locator('.lv-i.open .lv-b .a').allTextContents();
  await expect.poll(said).toEqual(['90 kg × 7', '90 kg × 6', '90 kg × 6', '90 kg × 6']);
  await expect(page.locator('.lv-pan')).toContainText('Same as last time');
  await expect(page.locator('[data-act="sugg-use"]')).toHaveCount(0);
  /* lighter than the target, and Use offers the way back; heavier, and there's nothing to go back to */
  await page.locator('.lv-pan [data-k="w"][data-d="-1"]').click(); await go(page).click();
  await page.locator('[data-act="sugg-use"]').click();
  await expect.poll(said).toEqual(['87.5 kg × 7', '90 kg × 6', '90 kg × 6', '90 kg × 6']);
  await page.waitForTimeout(400); await go(page).click(); await page.locator('.lv-pan [data-k="w"][data-d="1"]').click(); await page.waitForTimeout(400); await go(page).click();
  await expect.poll(said).toEqual(['87.5 kg × 7', '92.5 kg × 6', '92.5 kg × 6', '92.5 kg × 6']);
  await expect(page.locator('[data-act="sugg-use"]')).toHaveCount(0);
});
