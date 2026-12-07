// @ts-check
/* changing tab never empties the screen or ghosts one page over the other: the new page slides in whole over the old
   one, which stays solid underneath, and moves as one piece (a crossfade, with the parts fading in too, made a blink on
   every tab change) */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);

/* what the page looks like on the first frame of the change: the old page's animation, and the new page's first part */
const firstFrame = page => page.evaluate(() => new Promise(res => {
  const look = () => {
    const vt = document.getAnimations().filter(a => /** @type {KeyframeEffect} */ (a.effect)?.pseudoElement?.startsWith('::view-transition'));
    if (!vt.length) return requestAnimationFrame(look);
    const pick = n => vt.find(a => /** @type {KeyframeEffect} */ (a.effect).pseudoElement === `::view-transition-${n}(root)`);
    const fades = a => !!a && /** @type {KeyframeEffect} */ (a.effect).getKeyframes().some(k => 'opacity' in k && Number(k.opacity) < 1);
    const old = pick('old'), neu = pick('new');
    const view = /** @type {HTMLElement} */ (document.getElementById('view')), rv = view.querySelector('.rv');
    const cs = rv && getComputedStyle(rv);
    res({
      nav: document.documentElement.dataset.nav,
      oldName: old && /** @type {CSSAnimation} */ (old).animationName,
      oldFades: fades(old),
      newName: neu && /** @type {CSSAnimation} */ (neu).animationName,
      newFades: fades(neu),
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
    /* on a phone the old page eases back as the new one comes over it; beside the sidebar it holds still (it is what
       the sidebar sits on) and the new page slides over the content column only */
    const wide = await page.evaluate(() => matchMedia('(min-width:60rem)').matches);
    if (wide) expect(r.oldName).toBeFalsy(); else expect(r.oldName).toMatch(/^tab-out-/);
    expect(r.newName).toMatch(wide ? /^tab-in-[lr]-wide$/ : /^tab-in-[lr]$/);
    /* neither page fades: the new one slides in solid over the old one, which stays solid underneath */
    expect(r.oldFades).toBe(false);
    expect(r.newFades).toBe(false);
    /* the page moves as one piece: its parts are there at full strength and don't rise on their own */
    expect(r.vtIn).toBe(true);
    expect(r.rise).toMatch(/^none\b/);
    expect(r.opacity).toBe(1);
    await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  }
});

test('a page opened from a list still rises in, its parts with it', async ({ page }) => {
  await login(page, new FakeSupabase({ exercises: [{ id: 'e-bench', name: 'Bench Press', muscle: 'Chest', kind: 'w' }] }), 'A');
  test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'no view transitions in this browser');
  await tab(page, 'exercises').click();
  await page.waitForFunction(() => !document.documentElement.classList.contains('vt'));
  const f = firstFrame(page);
  await page.locator('.exrow [data-act="open-ex"]').first().click();
  const r = await f;
  /* going in is upward, and the parts rise the same way, at full strength */
  expect(r.nav).toBe('fwd');
  expect(r.oldFades).toBe(false);
  expect(r.rise).toMatch(/^rise-in\b/);
  expect(r.opacity).toBe(1);
});

test('without a view transition, the parts still fade in as before', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  /* the app opened on Home after the splash: no transition ran, so Home's parts fade and rise */
  const v = page.locator('#view');
  await expect(v).toHaveClass(/\benter\b/);
  await expect(v).not.toHaveClass(/\bvt-in\b/);
  expect(await page.locator('#view .rv').first().evaluate(el => getComputedStyle(el).animationName)).toMatch(/^rise\b/);
});
