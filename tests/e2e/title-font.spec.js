// @ts-check
/* Synergym Title, the titles' own face (the app's own letters, heavier and wider): served with the app (so it works offline, with no font service), and
   the way Home's name comes in when Home opens: brush, neon, katana or decode, a shuffled deck (src/lib/titlefx.js),
   on Home only */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);
const style = (page, sel, prop, pseudo) => page.locator(sel).first().evaluate((el, [p, ps]) => getComputedStyle(el, ps)[p], [prop, pseudo]);
const NAME = '.hero .display .g-name';
const FX = ['brush', 'neon', 'katana', 'decode'];
/* the deck in a known order, so each animation can be checked in turn */
const deck = (page, d) => page.addInitScript(x => { try { localStorage.setItem('sg-title-fx', JSON.stringify({ deck: x, last: '' })); } catch {} }, d);
const openHome = async page => {
  await tab(page, 'history').click();
  await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  await tab(page, 'today').click();
  await expect(page.locator(NAME)).toBeVisible();
};
const settle = page => page.locator(NAME).evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));

test('titles are set in Synergym Title, served by the app itself', async ({ page }) => {
  /* every face is the app's own file: nothing is asked of a font service */
  const other = []; page.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) other.push(r.url()); });
  const font = page.waitForResponse(r => r.url().endsWith('/fonts/title-1.woff2'));
  await login(page, new FakeSupabase(), 'A');
  expect((await font).status()).toBe(200);
  await tab(page, 'history').click();
  await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  expect(await style(page, '.h1', 'fontFamily')).toMatch(/^"?Synergym Title"?,/);
  /* one weight, never a faked bold */
  expect(await style(page, '.h1', 'fontSynthesisWeight')).toBe('none');
  expect(await page.evaluate(async () => (await Promise.all(['40px "Synergym Title"', '16px "Synergym Text"', '600 40px "Synergym Figures"', '40px "Synergym Mark"'].map(f => document.fonts.load(f, 'SYNERGM 12')))).map(l => l.length))).toEqual([1, 1, 1, 1]);
  expect(await style(page, 'body', 'fontFamily')).toMatch(/^"?Synergym Text"?,/);
  expect(other).toEqual([]);
});

test('Home brings the name in four ways, one per opening, each ending on the plain name', async ({ page }) => {
  await deck(page, FX);
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  /* the letters are split for the animations; screen readers get the whole name once */
  await expect(page.locator(NAME)).toHaveText(/Alex/i);
  await expect(page.locator(`${NAME} .sr`)).toHaveText('Alex');
  await expect(page.locator(`${NAME} [aria-hidden] .gc`)).toHaveText(['A', 'l', 'e', 'x']);
  expect(await style(page, NAME, 'fontFamily')).toMatch(/^"?Synergym Title"?,/);
  const ink = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'var(--title-ink)'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; });

  /* brush: a mask sweeps across, ending with the whole name painted and no blur */
  await expect(page.locator(NAME)).toHaveAttribute('data-fx', 'brush');
  expect(await style(page, NAME, 'animationName')).toBe('g-brush');
  await settle(page);
  expect(await style(page, NAME, 'maskPosition')).toMatch(/^0(%|px) 0(%|px)$/);
  expect(await style(page, NAME, 'filter')).toBe('none');

  /* neon: letter by letter, ending lit with no glow left */
  await openHome(page);
  await expect(page.locator(NAME)).toHaveAttribute('data-fx', 'neon');
  expect(await style(page, `${NAME} .gc`, 'animationName')).toBe('g-neon');
  expect(await style(page, NAME, 'maskImage')).toBe('none');
  await settle(page);
  expect(await style(page, `${NAME} .gc`, 'opacity')).toBe('1');
  expect(await style(page, `${NAME} .gc`, 'textShadow')).toMatch(/^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px,? ?)+)$/);

  /* katana: two halves slide in and give way to the name itself, with no line left across it */
  await openHome(page);
  await expect(page.locator(NAME)).toHaveAttribute('data-fx', 'katana');
  expect(await style(page, NAME, 'animationName')).toBe('g-kat-hide');
  expect(await style(page, NAME, 'animationName', '::before')).toBe('g-kat-top');
  expect(await style(page, NAME, 'animationName', '::after')).toBe('g-kat-bot');
  await settle(page);
  expect(await style(page, NAME, 'color')).toBe(ink);
  expect(await style(page, NAME, 'opacity', '::before')).toBe('0');
  expect(await style(page, NAME, 'opacity', '::after')).toBe('0');

  /* decode: stand-in letters flicker in each place, then every letter locks in, glow gone */
  await openHome(page);
  await expect(page.locator(NAME)).toHaveAttribute('data-fx', 'decode');
  expect(await style(page, `${NAME} .gc`, 'animationName')).toBe('g-dec-lock, g-dec-glow');
  expect(await style(page, `${NAME} .gc`, 'animationName', '::before')).toMatch(/^g-dec-[012]$/);
  await settle(page);
  for (const gc of await page.locator(`${NAME} .gc`).all()) {
    expect(await gc.evaluate(el => getComputedStyle(el).color)).toBe(ink);
    expect(await gc.evaluate(el => getComputedStyle(el, '::before').content)).toMatch(/^(none|""|normal)$/);
  }

  /* other pages' titles stay still */
  await tab(page, 'history').click();
  await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  expect(await style(page, '.h1', 'animationName')).toBe('none');
});

test('each opening of Home takes the next animation: all four before any repeats, never one twice in a row', async ({ page }) => {
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  const seen = [await page.locator(NAME).getAttribute('data-fx')];
  for (let i = 0; i < 4; i++) { await openHome(page); seen.push(await page.locator(NAME).getAttribute('data-fx')); }
  expect(new Set(seen.slice(0, 4)).size).toBe(4);
  expect(seen[4]).not.toBe(seen[3]);
  /* the deck is kept, so reopening the app carries on from it */
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sg-title-fx') || 'null'));
  expect(saved.last).toBe(seen[4]);
  expect(saved.deck).toHaveLength(3);
});

test('with Reduce Motion the name is shown as it is, whichever animation is due', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await deck(page, FX);
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  for (const fx of FX) {
    if (fx !== FX[0]) await openHome(page);
    await expect(page.locator(NAME)).toHaveAttribute('data-fx', fx);
    expect(await page.locator(NAME).evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await style(page, NAME, 'maskImage')).toBe('none');
    expect(await style(page, NAME, 'content', '::before')).toMatch(/^(none|normal)$/);
    expect(await style(page, NAME, 'opacity')).toBe('1');
  }
});
