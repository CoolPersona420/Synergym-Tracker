/* Bars that stay put inside a sheet (the picker's title, search and chips; Muscle groups' Save row; the Tags sheet's
   Done row). Painted solid on a pane you could see through, each was a slab of another colour, with a strip of the
   pane beside it and the list a different shade, so one panel read as three. Now a pane with such a bar is solid with
   its glass in the rim, the bar is clear while nothing is under it, and once the list runs under it a soft edge in the
   pane's own colour comes up behind it. The bars reach the pane's edges, so nothing scrolls by in a gap beside them,
   and a sheet opens at its top. Phone and desktop. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

/* a capable device, whatever machine the tests run on: Lite (solid everything) is for slow ones */
const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});
const X = (name, muscle) => ({ id: crypto.randomUUID(), name, muscle, kind: 'w' });
const NAMES = [['Bench Press', 'Chest'], ['Incline Press', 'Chest'], ['Dumbbell Fly', 'Chest'], ['Cable Crossover', 'Chest'], ['Barbell Row', 'Back'],
  ['Lat Pulldown', 'Back'], ['Seated Row', 'Back'], ['Pull-up', 'Back'], ['Overhead Press', 'Shoulders'], ['Lateral Raise', 'Shoulders'], ['Rear Delt Fly', 'Shoulders'],
  ['Squat', 'Quads'], ['Leg Press', 'Quads'], ['Romanian Deadlift', 'Hamstrings'], ['Leg Curl', 'Hamstrings'], ['Calf Raise', 'Calves'], ['Barbell Curl', 'Biceps'],
  ['Hammer Curl', 'Biceps'], ['Skull Crusher', 'Triceps'], ['Cable Pushdown', 'Triceps'], ['Dips', 'Triceps']];
/* a live session with Bench Press in it, and a library long enough that the picker scrolls */
async function setup(page) {
  await capable(page);
  const ex = NAMES.map(([n, m]) => X(n, m));
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 20 * 6e4).toISOString(), ended_at: null,
    items: [{ id: 'B1', exId: ex[0].id, sets: [{ id: 'b0', w: 80, r: 8, done: true }] }] };
  await login(page, new FakeSupabase({ defaults: [], exercises: ex, sessions: [live] }), 'A');
  await page.goto('/session/' + live.id);
  /* its one set is done, so it stands closed: open it */
  await page.locator('.lv-i[data-item="B1"] .lv-t').click();
  await expect(page.locator('.lv-i[data-item="B1"] h2')).toHaveText('Bench Press');
  await page.waitForTimeout(700);
}
const sp = page => page.locator('#sheet .sp');
/* opened and landed: nothing finite still moving in it */
const settled = page => expect.poll(() => sp(page).evaluate(e => e.getAnimations({ subtree: true })
  .filter(a => a.playState === 'running' && isFinite(a.effect.getComputedTiming().endTime)).length)).toBe(0);
const openReplace = async page => {
  await page.click('[data-act="item-menu"][data-item="B1"]');
  await page.locator('#sheet .menu button', { hasText: 'Replace exercise' }).click();
  await expect(page.locator('#sheet h3')).toHaveText('Replace Bench Press');
  await settled(page);
};
const scrollTo = (page, y) => sp(page).evaluate((e, y) => { e.scrollTop = y === 'end' ? e.scrollHeight : y; }, y);
/* the pane, a bar in it, and the edge behind that bar */
const state = (page, bar) => page.evaluate(sel => {
  const p = document.querySelector('#sheet .sp'), b = document.querySelector(sel), pc = getComputedStyle(p), bc = getComputedStyle(b), ec = getComputedStyle(b, '::before');
  const r = p.getBoundingClientRect(), q = b.getBoundingClientRect();
  return { pane: pc.backgroundColor, blur: pc.backdropFilter || pc.webkitBackdropFilter || 'none', bar: bc.backgroundColor, edge: +ec.opacity, edgeBg: ec.backgroundColor,
    top: q.top - r.top, bottom: r.bottom - q.bottom, left: q.left - r.left, right: r.right - q.right, wide: p.scrollWidth - p.clientWidth };
}, bar);

test('the picker\'s header is clear on a solid pane until the list runs under it, then an edge in the pane\'s colour', async ({ page }) => {
  await setup(page);
  await openReplace(page);
  let s = await state(page, '.pk-top');
  /* one solid pane, with nothing behind it to frost */
  expect(s.pane).toMatch(/^rgb\(\d+, \d+, \d+\)$/); expect(s.blur).toBe('none');
  /* the header has no colour of its own, and nothing is under it yet */
  expect(s.bar).toBe('rgba(0, 0, 0, 0)'); expect(s.edge).toBe(0);
  /* it reaches the pane's sides, and nothing scrolls sideways */
  expect(Math.abs(s.left)).toBeLessThanOrEqual(1); expect(Math.abs(s.right)).toBeLessThanOrEqual(1); expect(s.wide).toBeLessThanOrEqual(0);
  await scrollTo(page, 200);
  await expect(sp(page)).toHaveClass(/\bsc-top\b/);
  await expect.poll(async () => (await state(page, '.pk-top')).edge).toBe(1);
  s = await state(page, '.pk-top');
  /* the edge is the pane's own colour, and the header sits right at the pane's top: no strip above it */
  expect(s.edgeBg).toBe(s.pane);
  expect(Math.abs(s.top)).toBeLessThanOrEqual(1);
  await scrollTo(page, 0);
  await expect.poll(async () => (await state(page, '.pk-top')).edge).toBe(0);
});

test('Muscle groups\' Save row reaches the pane\'s bottom edge, with an edge behind it only while there\'s more below', async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: page.viewportSize().width, height: 560 });
  await page.goto('/exercises');
  await page.click('[data-act="lib-menu"]');
  await page.locator('#sheet-body [data-mi]', { hasText: 'Edit muscle groups' }).click();
  await expect(page.locator('#mg-save')).toBeVisible();
  await settled(page);
  await expect(sp(page)).toHaveClass(/\bsc-more\b/);
  await expect.poll(async () => (await state(page, '.sheet-foot')).edge).toBe(1);
  let s = await state(page, '.sheet-foot');
  expect(s.bar).toBe('rgba(0, 0, 0, 0)'); expect(s.edgeBg).toBe(s.pane);
  /* no gap under it for the list to show through */
  expect(Math.abs(s.bottom)).toBeLessThanOrEqual(1);
  await scrollTo(page, 'end');
  await expect(sp(page)).not.toHaveClass(/\bsc-more\b/);
  await expect.poll(async () => (await state(page, '.sheet-foot')).edge).toBe(0);
  s = await state(page, '.sheet-foot');
  expect(Math.abs(s.bottom)).toBeLessThanOrEqual(1);
});

test('the Tags sheet\'s Done row is the same, once it has opened', async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: page.viewportSize().width, height: 430 });
  await page.click('[data-act="item-menu"][data-item="B1"]');
  await page.locator('#sheet .menu button', { hasText: 'Tags' }).click();
  await expect(page.locator('[data-act="tg-close"]')).toBeVisible();
  await settled(page);
  /* its rows slide into place as it opens; once they have, the edge still knows there's more below */
  await expect(sp(page)).toHaveClass(/\bsc-more\b/);
  await expect.poll(async () => (await state(page, '.tg-foot')).edge).toBe(1);
  let s = await state(page, '.tg-foot');
  expect(s.edgeBg).toBe(s.pane); expect(Math.abs(s.bottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(s.left)).toBeLessThanOrEqual(1); expect(Math.abs(s.right)).toBeLessThanOrEqual(1);
  await scrollTo(page, 'end');
  await expect(sp(page)).not.toHaveClass(/\bsc-more\b/);
  await expect.poll(async () => (await state(page, '.tg-foot')).edge).toBe(0);
  s = await state(page, '.tg-foot');
  expect(Math.abs(s.bottom)).toBeLessThanOrEqual(1);
});

test('a sheet opens at its top, not scrolled to where the last one was left', async ({ page }) => {
  await setup(page);
  /* short enough that Tags scrolls too; it opens from the exercise's menu */
  await page.setViewportSize({ width: page.viewportSize().width, height: 430 });
  await openReplace(page);
  await scrollTo(page, 300);
  await expect.poll(() => sp(page).evaluate(e => e.scrollTop)).toBeGreaterThan(100);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await page.click('[data-act="item-menu"][data-item="B1"]');
  await page.locator('#sheet .menu button', { hasText: 'Tags' }).click();
  await expect(page.locator('[data-act="tg-close"]')).toBeVisible();
  expect(await sp(page).evaluate(e => e.scrollHeight - e.clientHeight)).toBeGreaterThan(0);
  expect(await sp(page).evaluate(e => e.scrollTop)).toBe(0);
  await expect(sp(page)).not.toHaveClass(/\bsc-top\b/);
});

test('a menu, with no bar in it, is frosted glass, thick enough that nothing behind it reads', async ({ page }) => {
  await setup(page);
  await page.click('[data-act="item-menu"][data-item="B1"]');
  await settled(page);
  const s = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('#sheet .sp')); return { bg: c.backgroundColor, blur: c.backdropFilter || c.webkitBackdropFilter }; });
  expect(s.blur).toContain('blur('); expect(+(s.bg.match(/[\d.]+(?=\)$)/) || [1])[0]).toBeGreaterThan(.7);
});
