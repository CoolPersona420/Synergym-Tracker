// @ts-check
/* changing page never empties the screen: the old page stays solid underneath while the new one comes in over it, and
   the new page's parts only rise, they don't start invisible (two fades at once made a blink on every tab change) */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);

/* what the page looks like on the first frame of the change: the old page's animation, and the new page's first part */
const firstFrame = page => page.evaluate(() => new Promise(res => {
  const look = () => {
    const vt = document.getAnimations().filter(a => /** @type {KeyframeEffect} */ (a.effect)?.pseudoElement?.startsWith('::view-transition'));
    if (!vt.length) return requestAnimationFrame(look);
    const old = vt.find(a => /** @type {KeyframeEffect} */ (a.effect).pseudoElement === '::view-transition-old(root)');
    const kf = old ? /** @type {KeyframeEffect} */ (old.effect).getKeyframes() : [];
    const view = /** @type {HTMLElement} */ (document.getElementById('view')), rv = view.querySelector('.rv');
    const cs = rv && getComputedStyle(rv);
    res({
      nav: document.documentElement.dataset.nav,
      oldName: old && /** @type {CSSAnimation} */ (old).animationName,
      oldFades: kf.some(k => 'opacity' in k && Number(k.opacity) < 1),
      vtIn: view.classList.contains('vt-in'),
      rise: cs && cs.animationName,
      opacity: cs && Number(cs.opacity),
    });
  };
  look();
}));

test('a tab change never empties the screen', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await expect(page.locator('#view.enter')).toBeVisible();
  for (const [to, nav] of [['history', 'tab-fwd'], ['today', 'tab-back']]) {
    const f = firstFrame(page);
    await tab(page, to).click();
    const r = await f;
    expect(r.nav).toBe(nav);
    expect(r.oldName).toMatch(/^tab-out-/);
    /* the old page doesn't fade out under the new one */
    expect(r.oldFades).toBe(false);
    /* the new page's parts rise in at full strength */
    expect(r.vtIn).toBe(true);
    expect(r.rise).toMatch(/^rise-in/);
    expect(r.opacity).toBe(1);
    await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  }
});

test('without a view transition, the parts still fade in as before', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  /* the app opened on Home after the splash: no transition ran, so Home's parts fade and rise */
  const v = page.locator('#view');
  await expect(v).toHaveClass(/\benter\b/);
  await expect(v).not.toHaveClass(/\bvt-in\b/);
  expect(await page.locator('#view .rv').first().evaluate(el => getComputedStyle(el).animationName)).toMatch(/^rise\b/);
});
