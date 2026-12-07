// @ts-check
/* Synergym Electro, the titles' own face: served with the app (so it works offline and without Google Fonts), and
   the brush stroke that paints the name in when Home opens, on Home only */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);
const style = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);

test('titles are set in Synergym Electro, served by the app itself', async ({ page }) => {
  /* without Google Fonts the face still loads: it is the app's own file */
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const font = page.waitForResponse(r => r.url().endsWith('/fonts/SynergymElectro.woff2'));
  await login(page, new FakeSupabase(), 'A');
  expect((await font).status()).toBe(200);
  await tab(page, 'history').click();
  await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  expect(await style(page, '.h1', 'fontFamily')).toMatch(/^"?Synergym Electro"?,/);
  /* one weight, never a faked bold */
  expect(await style(page, '.h1', 'fontSynthesisWeight')).toBe('none');
  expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('40px "Synergym Electro"'); })).toBe(true);
});

test('Home paints the name in with a brush when it opens, and only on Home', async ({ page }) => {
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  const name = '.hero .display .g-name';
  await expect(page.locator(name)).toHaveText(/Alex/i);
  expect(await style(page, '.hero .display .g-name', 'fontFamily')).toMatch(/^"?Synergym Electro"?,/);
  /* the app opened on Home: the stroke plays */
  expect(await style(page, name, 'animationName')).toBe('g-brush');
  /* other pages' titles stay still */
  await tab(page, 'history').click();
  await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  expect(await style(page, '.h1', 'animationName')).not.toContain('brush');
  /* back to Home: it plays again, and ends with the whole name painted, the brush gone past it */
  await tab(page, 'today').click();
  await expect(page.locator(name)).toBeVisible();
  expect(await style(page, name, 'animationName')).toBe('g-brush');
  await page.locator(name).evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  expect(await style(page, name, 'maskPosition')).toMatch(/^0(%|px) 0(%|px)$/);
  expect(await style(page, name, 'filter')).toBe('none');
});

test('with Reduce Motion the name is shown as it is, no brush', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  const name = '.hero .display .g-name';
  await expect(page.locator(name)).toHaveText(/Alex/i);
  expect(await style(page, name, 'animationName')).toBe('none');
  expect(await style(page, name, 'maskImage')).toBe('none');
});
