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
    return { at: sh.classList.contains('at'), hang: sh.classList.contains('hang'), pop: sh.classList.contains('pop'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, vh: innerHeight };
  });
};
const close = async page => { await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden(); };
/* a page has finished coming in, its parts risen into place */
const still = async page => { await page.waitForFunction(() => !document.documentElement.classList.contains('vt')); await page.waitForTimeout(900); };
/* tap a button and keep its box as it was when the tap landed (a click may scroll the page to reach it) */
const tap = async (page, loc) => {
  await page.evaluate(() => document.addEventListener('click', e => {
    const b = /** @type {Element} */ (e.target).closest('button, [data-act]'), r = b && b.getBoundingClientRect();
    /** @type {any} */ (window).__tap = r && { x: r.left, y: r.top, width: r.width, height: r.height };
  }, { capture: true, once: true }));
  await loc.click();
  return /** @type {{x:number,y:number,width:number,height:number}} */ (await page.evaluate(() => /** @type {any} */ (window).__tap));
};

test('a panel opens at the button that opened it: down from one near the top, up from one near the bottom', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  /* Go to month, at the top of the Logbook's calendar: the panel's top is the button's, and it spans the button */
  await page.goto('/logbook');
  await still(page);
  const b = await tap(page, page.locator('[data-act="lb-jump"]'));
  const p = await panel(page);
  expect(p.at && p.hang).toBe(true);
  expect(Math.abs(p.top - b.y)).toBeLessThanOrEqual(2);
  expect(p.left).toBeLessThanOrEqual(b.x + 1);
  expect(p.right).toBeGreaterThanOrEqual(b.x + b.width - 1);
  await close(page);
  /* Delete account, at the foot of Settings: the panel stands on it, its foot at the button's */
  await page.goto('/settings');
  await still(page);
  const del = page.locator('[data-act="delete-account"]');
  await del.evaluate(el => el.scrollIntoView({ block: 'end' }));
  await page.waitForTimeout(300);
  const d = await tap(page, del);
  expect(d.y + d.height / 2).toBeGreaterThan(p.vh / 2);
  const q = await panel(page);
  expect(q.at).toBe(true);
  expect(q.hang).toBe(false);
  /* kept 8px clear of the screen's foot */
  expect(Math.abs(q.bottom - Math.min(d.y + d.height, q.vh - 8))).toBeLessThanOrEqual(2);
  await close(page);
});

test('a question or a short menu opens compact, beside its button, and one opened from a panel opens where that panel was', async ({ page }) => {
  const hist = benchHistory(), ex = hist.exercises[0];
  await login(page, new FakeSupabase({ ...hist, splits: [{ id: crypto.randomUUID(), name: 'Upper Lower', days: [{ id: 'd1', type: 'Upper body', exercises: [{ id: 'x1', exId: ex.id, name: ex.name, muscle: ex.muscle, kind: 'w', sets: 3, reps: '8-12' }] }, { id: 'd2', type: 'Rest' }] }] }), 'A');
  /* a split's ⋯: its menu is compact, at the ⋯ */
  await page.locator('#nav .nav-i[data-v="splits"]').click();
  await page.locator('.sc-main[data-act="open-split"]').first().click();
  await still(page);
  const b = await tap(page, page.locator('[data-act="split-menu"]'));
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
/* the card and the page are one thing on the move (named morph for a view transition): what is named, caught as it runs */
const morphing = page => page.evaluate(() => new Promise(r => {
  const t0 = performance.now();
  const step = () => {
    const on = document.getAnimations().some(a => a.effect && a.effect.pseudoElement === '::view-transition-group(morph)');
    if (on) return r([...document.querySelectorAll('*')].filter(e => e.style.viewTransitionName === 'morph').map(e => e.id || e.className));
    if (performance.now() - t0 < 3000) requestAnimationFrame(step); else r(null);
  };
  step();
}));
const named = page => page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.style.viewTransitionName).length);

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
  /* tapped anywhere in it, it grows from the whole card: the card becomes the page (one shape on the move, not one
     fading over the other) */
  const h1 = morphing(page);
  await card.locator('.co-wc').click();
  await expect(page).toHaveURL(/\/coach$/);
  expect(await h1).toEqual(['view']);
  await settled(page);
  expect(await named(page)).toBe(0);
  const g = await grown(page);
  expect(g.nav).toBe('grow');
  for (const [k, v] of [['t', r.y], ['l', r.x], ['r', r.x + r.width], ['b', r.y + r.height]]) expect(Math.abs(g[k] - v), k).toBeLessThanOrEqual(2);
  /* its close button goes back, into the card where it is now */
  const h2 = morphing(page);
  await page.locator('.co-top [data-act="coach-close"]').click();
  await expect(page).toHaveURL(/\/$/);
  expect((await h2) || []).toHaveLength(1);
  await settled(page);
  expect(await named(page)).toBe(0);
  const s = await grown(page), r2 = /** @type {{x:number,y:number,width:number,height:number}} */ (await card.boundingBox());
  expect(s.nav).toBe('shrink');
  for (const [k, v] of [['t', r2.y], ['l', r2.x], ['r', r2.x + r2.width], ['b', r2.y + r2.height]]) expect(Math.abs(s[k] - v), k).toBeLessThanOrEqual(3);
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
