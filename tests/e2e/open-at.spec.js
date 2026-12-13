// @ts-check
/* everything opens where its button is: a panel hangs down from a button near the top of the screen and stands up on
   one near the bottom, a question or a short menu is compact beside it, and a full-screen view (the Coach, a widget)
   grows out of the card it was opened from and shrinks back into it */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

/* the panel's box and how it was placed, once it has poured out */
const panel = async page => {
  await expect(page.locator('#sheet')).toBeVisible();
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const sh = /** @type {HTMLElement} */ (document.getElementById('sheet')), r = /** @type {HTMLElement} */ (sh.querySelector('.sp')).getBoundingClientRect();
    return { at: sh.classList.contains('at'), hang: sh.classList.contains('hang'), pop: sh.classList.contains('pop'), top: r.top, bottom: r.bottom, right: r.right, w: r.width, vh: innerHeight };
  });
};
const close = async page => { await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden(); };

test('a panel opens at the button that opened it: down from one near the top, up from one near the bottom', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  /* Go to month, at the top of the Logbook: the panel's top and right edge are the button's */
  await page.goto('/history');
  const mon = page.locator('[data-act="hf-month"]');
  const b = /** @type {{x:number,y:number,width:number,height:number}} */ (await mon.boundingBox());
  await mon.click();
  const p = await panel(page);
  expect(p.at && p.hang).toBe(true);
  expect(Math.abs(p.top - b.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(p.right - (b.x + b.width))).toBeLessThanOrEqual(2);
  await close(page);
  /* Delete account, at the foot of Settings: the panel stands on it, its foot at the button's */
  await page.goto('/prefs');
  const del = page.locator('[data-act="delete-account"]');
  await del.evaluate(el => el.scrollIntoView({ block: 'end' }));
  await page.waitForTimeout(300);
  const d = /** @type {{x:number,y:number,width:number,height:number}} */ (await del.boundingBox());
  expect(d.y + d.height / 2).toBeGreaterThan(p.vh / 2);
  await del.click();
  const q = await panel(page);
  expect(q.at).toBe(true);
  expect(q.hang).toBe(false);
  expect(Math.abs(q.bottom - (d.y + d.height))).toBeLessThanOrEqual(2);
  await close(page);
});

test('a question or a short menu opens compact, beside its button, and one opened from a panel opens where that panel was', async ({ page }) => {
  const hist = benchHistory(), ex = hist.exercises[0];
  await login(page, new FakeSupabase({ ...hist, splits: [{ id: crypto.randomUUID(), name: 'Upper Lower', days: [{ id: 'd1', type: 'Upper body', exercises: [{ id: 'x1', exId: ex.id, name: ex.name, muscle: ex.muscle, kind: 'w', sets: 3, reps: '8-12' }] }, { id: 'd2', type: 'Rest' }] }] }), 'A');
  /* a split's ⋯: its menu is compact, at the ⋯ */
  await page.locator('#nav .nav-i[data-v="splits"]').click();
  await page.locator('.sc-main[data-act="open-split"]').first().click();
  const dots = page.locator('[data-act="split-menu"]');
  const b = /** @type {{x:number,y:number,width:number,height:number}} */ (await dots.boundingBox());
  await dots.click();
  const m = await panel(page);
  expect([m.at, m.hang, m.pop]).toEqual([true, true, true]);
  expect(m.w).toBeLessThanOrEqual(300);
  expect(Math.abs(m.top - b.y)).toBeLessThanOrEqual(2);
  /* Delete split in it asks first, in the same place */
  await page.locator('#sheet .menu button.warn').first().click();
  const c = await panel(page);
  expect([c.at, c.hang, c.pop]).toEqual([true, true, true]);
  expect(Math.abs(c.top - m.top)).toBeLessThanOrEqual(2);
  await close(page);
});

/* the --g-* box the change grows from or shrinks into, and the change it made */
const grown = page => page.evaluate(() => {
  const h = getComputedStyle(document.documentElement), n = k => parseFloat(h.getPropertyValue(k));
  return { nav: document.documentElement.dataset.nav, t: n('--g-t'), r: innerWidth - n('--g-r'), b: innerHeight - n('--g-b'), l: n('--g-l') };
});
const settled = page => page.waitForFunction(() => !document.documentElement.classList.contains('vt'));

test('the Coach grows out of its card on Home, and shrinks back into it on the way back', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'full screen on a phone; a page in the sidebar on a computer');
  const hist = benchHistory(), ex = hist.exercises[0];
  const x = i => ({ id: 'x' + i, exId: ex.id, name: ex.name, muscle: ex.muscle, kind: 'w', sets: 3, reps: '8-12' });
  await login(page, new FakeSupabase({ ...hist, splits: [{ id: crypto.randomUUID(), name: 'Upper Lower', days: [{ id: 'd1', type: 'Upper body', exercises: [x(1)] }, { id: 'd2', type: 'Rest' }] }] }), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await settled(page);
  const card = page.locator('[data-w="coach"]');
  await card.scrollIntoViewIfNeeded();
  const r = /** @type {{x:number,y:number,width:number,height:number}} */ (await card.boundingBox());
  /* tapped anywhere in it, it grows from the whole card */
  await card.locator('.co-wc').click();
  await expect(page).toHaveURL(/\/coach$/);
  await settled(page);
  const g = await grown(page);
  expect(g.nav).toBe('grow');
  for (const [k, v] of [['t', r.y], ['l', r.x], ['r', r.x + r.width], ['b', r.y + r.height]]) expect(Math.abs(g[k] - v), k).toBeLessThanOrEqual(2);
  /* its close button goes back, into the card where it is now */
  await page.locator('.co-top [data-act="coach-close"]').click();
  await expect(page).toHaveURL(/\/$/);
  await settled(page);
  const s = await grown(page), r2 = /** @type {{x:number,y:number,width:number,height:number}} */ (await card.boundingBox());
  expect(s.nav).toBe('shrink');
  for (const [k, v] of [['t', r2.y], ['l', r2.x], ['r', r2.x + r2.width], ['b', r2.y + r2.height]]) expect(Math.abs(s[k] - v), k).toBeLessThanOrEqual(2);
});

test('opened straight from a link, a full-screen view rises in as any page does, with nothing to grow from', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'full screen on a phone');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await settled(page);
  /* the dock's own button is not a card: the page rises as before */
  await page.evaluate(() => history.pushState({ d: 1 }, '', '/coach'));
  await page.evaluate(() => dispatchEvent(new PopStateEvent('popstate', { state: { d: 1 } })));
  await expect(page.locator('.co-top')).toBeVisible();
  await settled(page);
  expect((await grown(page)).nav).toBe('fwd');
  await page.locator('.co-top [data-act="coach-close"]').click();
  await expect(page).toHaveURL(/\/$/);
  await settled(page);
  expect((await grown(page)).nav).toBe('back');
});
