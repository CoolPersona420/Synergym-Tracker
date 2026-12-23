// @ts-check
/* changing page is a morph fade: the page you leave fades out in a blink, the new one fades up into place (down,
   going back), and it shows only once the old one has all but gone, so the two are never seen at once. The page moves
   as one piece: its parts are there at full strength and don't rise on their own. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);

/* what the page looks like on the first frame of the change: the old page's animation, the new page's, and its first part */
const firstFrame = page => page.evaluate(() => new Promise(res => {
  const look = () => {
    const vt = document.getAnimations().filter(a => /** @type {KeyframeEffect} */ (a.effect)?.pseudoElement?.startsWith('::view-transition'));
    if (!vt.length) return requestAnimationFrame(look);
    const on = n => vt.filter(a => /** @type {KeyframeEffect} */ (a.effect).pseudoElement === `::view-transition-${n}(root)`);
    const kf = a => /** @type {KeyframeEffect} */ (a.effect).getKeyframes();
    const fades = a => kf(a).some(k => 'opacity' in k && Number(k.opacity) < 1);
    const dur = a => Number(a.effect.getComputedTiming().duration);
    const old = on('old')[0], neu = on('new'), show = neu.find(fades);
    /* when the new page starts to show: the last moment it is still fully clear */
    const clear = show ? Math.max(...kf(show).filter(k => Number(k.opacity) === 0).map(k => Number(k.computedOffset))) : 0;
    const view = /** @type {HTMLElement} */ (document.getElementById('view')), rv = view.querySelector('.rv');
    const cs = rv && getComputedStyle(rv);
    res({
      nav: document.documentElement.dataset.nav,
      oldName: old && /** @type {CSSAnimation} */ (old).animationName,
      oldFades: !!old && fades(old),
      oldMs: old ? dur(old) : 0,
      newNames: neu.map(a => /** @type {CSSAnimation} */ (a).animationName).sort(),
      showsAt: show ? clear * dur(show) : 0,
      vtIn: view.classList.contains('vt-in'),
      rise: cs && cs.animationName,
      opacity: cs && Number(cs.opacity),
    });
  };
  look();
}));

/* the old page fades out; the new one moves (up, or down going back) and fades in only as the old one has all but gone */
const morphFade = (r, move, out = 'mf-out') => {
  expect(r.oldName).toBe(out);
  expect(r.oldFades).toBe(true);
  expect(r.newNames).toEqual([move, 'mf-show']);
  expect(r.showsAt).toBeGreaterThanOrEqual(r.oldMs * 0.75);
  /* the page moves as one piece: its parts are there at full strength and don't rise on their own */
  expect(r.vtIn).toBe(true);
  expect(r.rise).toMatch(/^none\b/);
  expect(r.opacity).toBe(1);
};

test('a tab change is a morph fade from the tab’s side of the dock: the old page goes in a blink, the new one comes in, never both at once', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await expect(page.locator('#view.enter')).toBeVisible();
  for (const [to, nav, inn, out] of [['history', 'tab-fwd', 'mf-from-r', 'mf-out-l'], ['today', 'tab-back', 'mf-from-l', 'mf-out-r']]) {
    const f = firstFrame(page);
    await tab(page, to).click();
    const r = await f;
    expect(r.nav).toBe(nav);
    morphFade(r, inn, out);
    await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  }
});

test('a page opened from a list fades up into place, and going back it settles down into place', async ({ page }) => {
  await login(page, new FakeSupabase({ exercises: [{ id: 'e-bench', name: 'Bench Press', muscle: 'Chest', kind: 'w' }] }), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await tab(page, 'exercises').click();
  await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  const f = firstFrame(page);
  await page.locator('.exrow[data-act="open-ex"]').first().click();
  const r = await f;
  expect(r.nav).toBe('fwd');
  morphFade(r, 'mf-rise');
  await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  const g = firstFrame(page);
  await page.goBack();
  const b = await g;
  expect(b.nav).toBe('back');
  morphFade(b, 'mf-drop');
});

test('without a view transition, the parts still fade in as before', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  /* the app opened on Home after the splash: no transition ran, so Home's parts fade and rise */
  const v = page.locator('#view');
  await expect(v).toHaveClass(/\benter\b/);
  await expect(v).not.toHaveClass(/\bvt-in\b/);
  expect(await page.locator('#view .rv').first().evaluate(el => getComputedStyle(el).animationName)).toMatch(/^rise\b/);
});
