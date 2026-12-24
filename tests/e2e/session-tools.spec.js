/* Session tools: the summary after Finish (with Undo, and Done settling the finished session), dragging exercises into a new order, exercise notes,
   and warm-up sets that never count toward records, intensity or volume. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';
import { bar, bars, card, exMenu, go, logSet, names, openEx, setMenu } from './live.js';

const X = (name, muscle) => ({ id: crypto.randomUUID(), name, muscle, kind: 'w' });
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const done = (k, w, r, n = 3) => Array.from({ length: n }, (_, i) => ({ id: `${k}${i}`, w, r, done: true }));
const hint = (k, w, r, n = 3) => Array.from({ length: n }, (_, i) => ({ id: `${k}${i}`, w: null, r: null, pw: w, pr: r, done: false }));

/* a live Push session (Bench Press 2 of 3 done at 80×8, Overhead Press, Incline Dumbbell Press); last Push was 77.5×8 */
async function setup(page, { benchDone = 2, split = false } = {}) {
  const bench = X('Bench Press', 'Chest'), ohp = X('Overhead Press', 'Shoulders'), inc = X('Incline Dumbbell Press', 'Chest');
  const sp = { id: crypto.randomUUID(), name: 'PPL', days: [{ id: 'd1', type: 'Push', exercises: [bench, ohp, inc].map((e, k) => ({ id: 'e' + k, exId: e.id, name: e.name, muscle: e.muscle, kind: 'w', sets: 3, reps: '8' })) }, { id: 'd2', type: 'Pull', exercises: [] }] };
  const benchSets = [0, 1, 2].map(i => i < benchDone ? { id: 'q' + i, w: 80, r: 8, pw: 77.5, pr: 8, done: true } : { id: 'q' + i, w: null, r: null, pw: 77.5, pr: 8, done: false });
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 50 * 6e4).toISOString(), ended_at: null, split_id: split ? sp.id : null, split_day: split ? 0 : null,
    items: [{ id: 'L1', exId: bench.id, sets: benchSets }, { id: 'L2', exId: ohp.id, sets: hint('o', 47.5, 8) }, { id: 'L3', exId: inc.id, sets: hint('n', 26, 10) }] };
  const fake = new FakeSupabase({ defaults: [], exercises: [bench, ohp, inc], splits: [sp], sessions: [live,
    { id: crypto.randomUUID(), name: 'Push', started_at: day(3), ended_at: day(2.96), split_id: split ? sp.id : null, split_day: split ? 0 : null,
      items: [{ id: 'a1', exId: bench.id, sets: done('a1', 77.5, 8) }, { id: 'a2', exId: ohp.id, sets: done('a2', 47.5, 8) }] }] });
  await login(page, fake, 'A');
  await page.goto('/session/' + live.id);
  await expect(page.locator('.lv-ch h2')).toHaveText('Bench Press');
  await page.waitForTimeout(1000); /* the page has settled in */
  return { fake, live, sp, ex: { bench, ohp, inc }, saved: () => fake.sessions.find(s => s.id === live.id) };
}
/* press the grip (or hold the exercise itself), move like a finger would, wait at the screen's edge while the page
   scrolls along, let go */
async function dragTo(page, grip, target, held = 0) {
  /* in the middle of the screen, clear of the header that sticks to the top */
  await grip.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(150);
  const b = await grip.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(held);
  const t = typeof target === 'number' ? { x, y: y + target } : target;
  for (let i = 1; i <= 15; i++) { await page.mouse.move(x + (t.x - x) * i / 15, y + (t.y - y) * i / 15); await page.waitForTimeout(25); }
  if (t.hold) await page.waitForTimeout(t.hold);
  await page.mouse.up(); await page.waitForTimeout(500);
}
test('Finish shows how it went: intensity, the tiles, each lift against last time with its record; Undo finish goes back to logging', async ({ page }) => {
  const { saved } = await setup(page);
  await page.click('[data-act="finish"]');
  await expect(page.locator('#sheet h3')).toHaveText('Push, done.');
  await expect(page.locator('#sheet .fin-int .n')).toHaveText(/^\d+$/);
  await expect(page.locator('#sheet .ts-kv')).toContainText('sets');
  await expect(page.locator('#sheet .ts-kv')).toContainText('2'); /* sets */
  /* only Bench Press was logged: today's top set against last time's, a record, and how far it went up */
  const row = page.locator('#sheet .fin-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Bench Press');
  await expect(row.locator('.fin-pr')).toHaveText('PR');
  await expect(row.locator('.set')).toHaveText('80 × 8');
  await expect(row).toContainText('was 77.5 × 8');
  await expect(row.locator('.fin-ch')).toHaveText('↑ 2.5 kg');
  await expect.poll(() => saved().ended_at).toBeTruthy();
  /* the unticked hints were tidied away on finishing… */
  expect(saved().items.map(i => i.sets.length)).toEqual([2]);
  /* …and Undo finish brings them all back, live */
  await page.locator('#sheet #fs-undo').click();
  await expect(page.locator('#toast')).toContainText('Back to logging');
  await expect(page.locator('[data-act="finish"]')).toBeVisible();
  await expect(page.locator('#view')).not.toHaveClass(/fin-pre/);
  await expect.poll(() => saved().ended_at).toBeNull();
  expect(saved().items.map(i => i.sets.length)).toEqual([3, 3, 3]);
});

test('the summary compares with the last time this split day was done, and says what’s next with the targets', async ({ page }) => {
  await setup(page, { split: true });
  await page.click('[data-act="finish"]');
  await expect(page.locator('#sheet .fin-sub').first()).toContainText('Against last Push');
  await expect(page.locator('#sheet .fin-next .up')).toContainText('Pull');
  await expect(page.locator('#sheet .fin-next .up')).toContainText('Up next · Day 2 · PPL');
  await expect(page.locator('#sheet .fin-next')).toContainText('Push next time · the coach’s targets');
  await expect(page.locator('#sheet .fin-tg')).toContainText('Bench Press');
  /* Escape closes it too, and the page settles all the same */
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#view')).not.toHaveClass(/fin-pre/);
  await expect(page.locator('#view .fin-sum')).toContainText('Up next');
});

test('Done glides the summary away and the session settles into its finished look', async ({ page }) => {
  const { live, fake } = await setup(page, { split: true });
  await page.click('[data-act="finish"]');
  await expect(page.locator('#sheet h3')).toHaveText('Push, done.');
  /* under the summary the page keeps its logging look until Done */
  await expect(page.locator('#view')).toHaveClass(/fin-pre/);
  await page.locator('#sheet .fin .btns [data-act="fin-done"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#view')).not.toHaveClass(/fin-pre/);
  /* a card on how it went and what's next, each lift's top set, small ticks, and no footers or bar */
  const card = page.locator('#view .fin-sum');
  await expect(card).toContainText('Against last Push');
  await expect(card).toContainText('↑ on 1 lift');
  await expect(card.locator('.fin-nx')).toContainText('Pull');
  await expect(page.locator('[data-item="L1"] .fin-top')).toContainText('80 × 8');
  await expect(page.locator('[data-item="L1"] .fin-top .fin-ch')).toHaveText('↑ 2.5 kg');
  await expect(page.locator('[data-item="L1"] .ex-f')).toBeHidden();
  await expect(page.locator('.transport')).toHaveCount(0);
  await expect.poll(() => page.locator('[data-item="L1"] .set.done .chk').first().evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(30);
  /* the session before it has nothing earlier to compare and isn't the newest: no card, and its lifts are firsts */
  const old = fake.sessions.find(x => x.id !== live.id);
  await page.goto('/session/' + old.id);
  await expect(page.locator('[data-item="a1"] .fin-top .fin-ch')).toHaveText('First time');
  await expect(page.locator('#view .fin-sum')).toHaveCount(0);
});

test('hold an exercise and drag it to a new place; the order is saved', async ({ page }) => {
  const { saved, ex } = await setup(page);
  /* up to the top of the screen, waiting there while the page scrolls up to the first exercise */
  const g = page.locator('[data-item="L3"] .lv-t'), box = await g.boundingBox();
  await dragTo(page, g, { x: box.x + 40, y: 4, hold: 2000 }, 480);
  await expect.poll(() => names(page)).toEqual(['Incline Dumbbell Press', 'Bench Press', 'Overhead Press']);
  await expect.poll(() => saved().items.map(i => i.exId)).toEqual([ex.inc.id, ex.bench.id, ex.ohp.id]);
  /* a short wiggle leaves it where it was, and isn't a tap on its name */
  await dragTo(page, page.locator('.lv-ch h2'), 12, 480);
  expect(await names(page)).toEqual(['Incline Dumbbell Press', 'Bench Press', 'Overhead Press']);
  await expect(page).toHaveURL(/\/session\//);
});

test('drag an exercise within a split day', async ({ page }) => {
  const { fake, sp } = await setup(page);
  await page.goto('/splits/' + sp.id);
  const rows = page.locator('.day[data-did="d1"] .dex .nm b');
  await expect(rows).toHaveCount(3); await page.waitForTimeout(1200);
  await expect(rows).toHaveText(['Bench Press', 'Overhead Press', 'Incline Dumbbell Press']);
  await dragTo(page, page.locator('.day[data-did="d1"] .dex').first().locator('.grip'), 260);
  await expect(rows).toHaveText(['Overhead Press', 'Incline Dumbbell Press', 'Bench Press']);
  await expect.poll(() => fake.splits.find(x => x.id === sp.id).days[0].exercises.map(e => e.name)).toEqual(['Overhead Press', 'Incline Dumbbell Press', 'Bench Press']);
});

test('a setup note stays with the exercise: added from its menu, shown in every session and on its page', async ({ page }) => {
  const { fake, ex } = await setup(page);
  await openEx(page, 'Overhead Press'); await exMenu(page, 'Setup note');
  await expect(page.locator('#sheet h3')).toHaveText('Overhead Press setup');
  await page.fill('#nt-v', 'Seat 4, elbows under the bar');
  await page.click('#nt-save');
  await expect(card(page).locator('.ex-note')).toContainText('Seat 4, elbows under the bar');
  await expect.poll(() => fake.exercises.find(e => e.id === ex.ohp.id).note).toBe('Seat 4, elbows under the bar');
  await page.goto('/exercises/' + ex.ohp.id);
  await expect(page.locator('.ex-pnote .ex-note')).toContainText('Seat 4');
  await page.locator('.ex-pnote .ex-note').click();
  await page.click('#nt-del');
  await expect(page.locator('.ex-pnote .ex-note-add')).toBeVisible();
  await expect.poll(() => fake.exercises.find(e => e.id === ex.ohp.id).note).toBeNull();
});

test('warm-ups build to the working weight and never count toward records, intensity or volume', async ({ page }) => {
  const { saved } = await setup(page);
  await openEx(page, 'Overhead Press');
  await expect(page.locator('#lv-int b')).toHaveText('100');
  const nums = () => page.evaluate(() => [document.querySelector('#lv-cnt').textContent, document.querySelector('#lv-int').textContent]), was = await nums(), wu = card(page).locator('.lv-b.wu');
  await exMenu(page, 'Warm-up sets');
  /* 40%, 60% and 80% of 47.5 kg, rounded to 2.5 kg */
  await expect(wu.locator('.a')).toHaveText([/^20 kg × \d+$/, /^27\.5 kg × \d+$/, /^37\.5 kg × \d+$/]);
  await exMenu(page); await expect(page.locator('#sheet .menu')).not.toContainText('Warm-up sets');
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  /* the first of them is in hand; logging it counts it as done, but the session's numbers don't move */
  await openEx(page, 'Overhead Press'); await wu.first().click();
  await expect(page.locator('.lv-pt h2')).toHaveText('Warm-up 1 of 3');
  await expect(page.locator('#lv-v')).toHaveText('Doesn’t count');
  await go(page).click();
  await expect(wu.first()).toHaveClass(/\bok\b/);
  expect(await nums()).toEqual(was);
  await expect.poll(() => saved().items[1].wu?.length).toBe(3);
  /* finishing keeps the warm-up that was done, apart from the working sets */
  await page.click('[data-act="finish"]');
  await expect.poll(() => saved().ended_at).toBeTruthy();
  const it = saved().items.find(i => i.id === 'L2');
  expect(it ? it.wu : null).toBeFalsy(); /* no working sets were done for it, so it isn't kept */
});

test('warm-ups are saved with an exercise that has working sets, and can be deleted from their menu', async ({ page }) => {
  const { saved } = await setup(page, { benchDone: 0 });
  const wu = card(page).locator('.lv-b.wu');
  await exMenu(page, 'Warm-up sets');
  await expect(wu).toHaveCount(3);
  await wu.nth(2).click({ button: 'right' });
  await page.locator('#sheet .menu button', { hasText: 'Delete this warm-up' }).click();
  await expect(wu).toHaveCount(2);
  await wu.first().click(); await go(page).click(); await expect(wu.first()).toHaveClass(/\bok\b/);
  /* a working set done: warm-ups are over, and no longer offered */
  await logSet(page, 0);
  await expect(page.locator('.lv-ring')).toBeVisible();
  await page.click('[data-act="finish"]');
  await expect.poll(() => saved().ended_at).toBeTruthy();
  const it = saved().items.find(i => i.id === 'L1');
  expect(it.wu).toEqual([expect.objectContaining({ w: 30, r: 8, done: true })]);
  expect(it.sets).toHaveLength(1);
});

test('reps in reserve: after a set is logged, an optional tap says how many reps were left; it shows on the set', async ({ page }) => {
  const { saved } = await setup(page, { benchDone: 0 });
  await logSet(page, 0);
  const ask = page.locator('.lv-pan .lv-rir'), menuAsk = async k => { await setMenu(page, k); await page.locator('#sheet .menu button', { hasText: 'Reps left (RIR)' }).click(); };
  await expect(page.locator('.lv-rr')).toContainText('Reps left in you?');
  await ask.locator('[data-v="2"]').click();
  await expect(ask.locator('[data-v="2"]')).toHaveClass(/\bon\b/);
  await expect(bars(page).first()).toContainText('2 left');
  await expect.poll(() => saved().items[0].sets[0].rir).toBe(2);
  /* ignoring it is fine: the next set's rest asks about that one */
  await logSet(page, 1); await expect(ask.locator('.on')).toHaveCount(0);
  await expect(bars(page).nth(1)).not.toContainText('left');
  /* a set's menu asks again, under it, and tapping the same answer clears it */
  await menuAsk(0);
  const under = card(page).locator('.lv-s').first().locator('.rir');
  await expect(under).toContainText('How many more could you do?');
  await under.locator('[data-v="2"]').click();
  await expect(under).toHaveCount(0);
  await expect(bars(page).first()).not.toContainText('left');
  await expect.poll(() => 'rir' in saved().items[0].sets[0]).toBe(false);
  /* 4 means 4 or more */
  await menuAsk(0); await under.locator('[data-v="4"]').click();
  await expect(bars(page).first()).toContainText('4+ left');
  await expect(bar(page, 'q0')).toHaveClass(/\bok\b/);
});
