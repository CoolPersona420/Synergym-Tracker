// @ts-check
/* changing page is a morph fade: the page you leave goes in a blink, then the new one fades up into place (down, going
   back), so the two are never seen at once. It is the page itself that moves, as one piece: its parts are there at full
   strength and don't rise on their own, and the dock is no part of it (dock.spec.js). */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);

/* the change frame by frame: which page is drawn, what moves it and for how long; and its first part once the new one is in */
const change = page => page.evaluate(() => new Promise(res => {
  const v = /** @type {HTMLElement} */ (document.getElementById('view')), was = v.innerHTML.length + location.pathname, out = [], in_ = [], t0 = performance.now(); const wide = new Set(); let part = null, pictures = 0;
  const look = () => {
    wide.add(innerWidth); pictures += document.getAnimations().filter(a => /view-transition/.test(/** @type {KeyframeEffect} */ (a.effect)?.pseudoElement || '')).length;
    const a = v.getAnimations().map(x => ({ n: /** @type {CSSAnimation} */ (x).animationName, ms: Number(x.effect?.getComputedTiming().duration), fades: /** @type {KeyframeEffect} */ (x.effect).getKeyframes().some(k => 'opacity' in k && Number(k.opacity) < 1) }));
    if (v.classList.contains('pg-out')) out.push(...a);
    if (v.classList.contains('pg-in')) { in_.push(...a); const rv = v.querySelector('.rv'), c = rv && getComputedStyle(rv); part = part || (c && { rise: c.animationName, opacity: Number(c.opacity) }); }
    if (in_.length && !v.classList.contains('pg-in') || performance.now() - t0 > 4000) return res({ was, nav: document.documentElement.dataset.nav, out: [...new Set(out.map(x => x.n))], outMs: Math.max(0, ...out.map(x => x.ms)), outFades: out.every(x => x.fades), in: [...new Set(in_.map(x => x.n))].sort(), part, pictures, wide: wide.size });
    requestAnimationFrame(look);
  };
  look();
}));

const morphFade = (r, move, out = 'mf-out') => {
  expect(r.out).toEqual([out]); expect(r.outFades).toBe(true); expect(r.outMs).toBeLessThanOrEqual(80);
  expect(r.in).toEqual([move, 'mf-in'].sort());
  /* the page moves as one piece: its parts are there at full strength and don't rise on their own */
  expect(r.part.rise).toMatch(/^none\b/); expect(r.part.opacity).toBe(1);
  /* and it is the page, not a picture of the screen with the dock in it */
  expect(r.pictures).toBe(0);
  /* coming in from the side never makes the screen wider: a phone would zoom out to fit, and the dock with it */
  expect(r.wide).toBe(1);
};

test('a tab change is a morph fade from the tab’s side of the dock: the old page goes in a blink, the new one comes in, never both at once', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  await expect(page.locator('#view.enter')).toBeVisible();
  for (const [to, nav, inn, out] of [['history', 'tab-fwd', 'mf-from-r', 'mf-out-l'], ['today', 'tab-back', 'mf-from-l', 'mf-out-r']]) {
    const f = change(page);
    await tab(page, to).click();
    const r = await f;
    expect(r.nav).toBe(nav);
    morphFade(r, inn, out);
  }
  /* on curves an iPhone's graphics chip can run by itself, so it stays smooth while the phone saves power (style.css) */
  expect(await page.evaluate(() => ['--mf-open', '--mf-close', '--mf-page', '--mf-pop'].filter(k => !/^cubic-bezier/.test(getComputedStyle(document.documentElement).getPropertyValue(k).trim())))).toEqual([]);
});

test('a page opened from a list fades up into place, and going back it settles down into place', async ({ page }) => {
  await login(page, new FakeSupabase({ exercises: [{ id: 'e-bench', name: 'Bench Press', muscle: 'Chest', kind: 'w' }] }), 'A');
  await tab(page, 'exercises').click();
  await expect(page.locator('#view')).toHaveAttribute('data-page', 'exercises'); await expect(page.locator('#view')).not.toHaveClass(/\bpg-(in|out)\b/);
  const f = change(page);
  await page.locator('.exrow[data-act="open-ex"]').first().click();
  const r = await f;
  expect(r.nav).toBe('fwd');
  morphFade(r, 'mf-rise');
  const g = change(page);
  await page.goBack();
  const b = await g;
  expect(b.nav).toBe('back');
  morphFade(b, 'mf-drop');
});

test('quick taps from tab to tab: the last one is the page you get, and nothing is left half faded', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A'); await page.waitForTimeout(600);
  await page.evaluate(async () => { for (const v of ['splits', 'exercises', 'history', 'prefs', 'today', 'exercises']) { /** @type {HTMLElement} */ (document.querySelector(`#nav .nav-i[data-v="${v}"]`)).click(); await new Promise(r => setTimeout(r, 35)); } });
  const v = page.locator('#view'); await expect(v).toHaveAttribute('data-page', 'exercises'); await expect(page).toHaveURL(/\/exercises$/);
  await expect(v).not.toHaveClass(/\bpg-(in|out)\b/); await expect(v).toHaveCSS('opacity', '1'); await expect(v).toHaveCSS('pointer-events', 'auto');
  await expect(tab(page, 'exercises')).toHaveClass(/\bon\b/);
});

test('with no page change to play, the parts fade in one after another', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  /* the app opened on Home after the splash: no page left, so Home's parts fade and rise */
  const v = page.locator('#view');
  await expect(v).toHaveClass(/\benter\b/);
  await expect(v).not.toHaveClass(/\bpg-one\b/);
  expect(await page.locator('#view .rv').first().evaluate(el => getComputedStyle(el).animationName)).toMatch(/^rise\b/);
});
