/* Haptics (ui/haptics.js): every tap felt as the same one tick on every phone, with a switch in Settings, kept on this
   device. Android vibrates; iPhone flips a hidden switch control with the tap's own click, which Safari answers with
   its own system tap. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { bars, go, logSet, restLeft } from './live.js';

/* counts what would be felt: vibrations, and taps of a hidden switch */
const COUNT = () => {
  window.__hx = { vib: 0, sw: 0 };
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__hx.vib++; return true; } });
  const click = HTMLElement.prototype.click;
  HTMLElement.prototype.click = function () { if (this.tagName === 'LABEL' && this.querySelector('input[switch]')) window.__hx.sw++; return click.call(this); };
};
const felt = page => page.evaluate(() => window.__hx.vib + window.__hx.sw);

test('Android: key taps vibrate, and the Haptics switch in Settings turns it off and on, on this device', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only: a computer has nothing to feel');
  await page.addInitScript(COUNT);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  const sw = page.locator('[data-act="d-haptics"]');
  await expect(sw).toHaveAttribute('aria-pressed', 'true');
  const n0 = await felt(page);
  await page.click('[data-act="d-step"][data-k="target"][data-d="1"]');
  await expect.poll(() => felt(page)).toBeGreaterThan(n0);
  /* off: nothing more is felt, and it stays off after a reload */
  await sw.click();
  await expect(sw).toHaveAttribute('aria-pressed', 'false');
  const n1 = await felt(page);
  await page.click('[data-act="d-step"][data-k="target"][data-d="-1"]');
  await page.waitForTimeout(300);
  expect(await felt(page)).toBe(n1);
  expect(await page.evaluate(() => localStorage.getItem('sg-haptics'))).toBe('0');
  await page.reload();
  await expect(page.locator('[data-act="d-haptics"]')).toHaveAttribute('aria-pressed', 'false');
  /* on again, with a tap to say so */
  await page.click('[data-act="d-haptics"]');
  await expect(page.locator('[data-act="d-haptics"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => felt(page)).toBeGreaterThan(0);
});

test('Android: every tap is felt as the same one tick, once, as an iPhone feels it; nothing from a timer', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only: a computer has nothing to feel');
  await page.addInitScript(() => {
    window.__pat = [];
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__pat.push(Array.isArray(p) ? p : [p]); return true; } });
  });
  /* what was felt since last asked, each with the wait for its sound taken off the front (Android holds the tick
     until the sound reaches the ear, so the two land together) */
  const since = () => page.evaluate(() => window.__pat.splice(0)).then(a => a.map(p => (p[0] === 0 ? p.slice(2) : p)));
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  const snd = page.locator('[data-act="d-sounds"]');
  await since();
  /* a switch off and on, and a stepper: one tick each */
  await snd.click(); expect(await since()).toEqual([[10]]);
  await snd.click(); expect(await since()).toEqual([[10]]);
  await page.click('[data-act="d-step"][data-k="target"][data-d="1"]'); expect(await since()).toEqual([[10]]);
  /* a finger's tap, not a mouse's: the same */
  await page.tap('[data-act="d-step"][data-k="target"][data-d="-1"]'); expect(await since()).toEqual([[10]]);
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.locator('[data-act="add-ex"]').first().click();
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.lv-c .sugg'); await page.waitForTimeout(1200);
  await since();
  /* a set logged, opened and taken back: the same tick each time */
  await go(page).click(); expect(await since()).toEqual([[10]]);
  await bars(page).first().click(); expect(await since()).toEqual([[10]]);
  await page.locator('.lv-pan .lv-pill').click(); expect(await since()).toEqual([[10]]);
  /* the rest's lengths opening: its tap's tick, and nothing when its liquid lands after */
  await logSet(page, 0); await page.waitForTimeout(500); await since();
  await page.click('.lv-ring'); await page.waitForSelector('.rest-pick');
  await page.waitForTimeout(800);
  expect(await since()).toEqual([[10]]);
});

test('Android: the end of a rest is heard, not felt, as on an iPhone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only: a computer has nothing to feel');
  await page.addInitScript(() => {
    window.__pat = [];
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { window.__pat.push(p); return true; } });
  });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  const less = page.locator('[data-act="d-step"][data-k="rest"][data-d="-15"]');
  for (let i = 0; i < 8; i++) await less.click();
  await expect(page.locator('.stepper:has([data-k="rest"]) span')).toContainText('15');
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.locator('[data-act="add-ex"]').first().click();
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.lv-c .sugg'); await page.waitForTimeout(1200);
  await logSet(page, 0);
  await expect(restLeft(page)).toBeVisible();
  await page.evaluate(() => { window.__pat = []; });
  /* the countdown and the end: nothing felt */
  await expect(restLeft(page)).toHaveText('Go', { timeout: 20000 });
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__pat)).toEqual([]);
});

/* Safari on iOS 26.5+, as far as the vibration library can tell: no navigator.vibrate, the switch control, and a
   label clicked from a script that doesn't pass a trusted click on (newer Chromium does the same, 141 doesn't yet, so
   it is played here). A tick is the hidden switch being flipped by the tap's own click, which shows as an input event
   from the library's relay. */
const IPHONE = () => {
  delete Navigator.prototype.vibrate;
  const sup = CSS.supports.bind(CSS);
  CSS.supports = (a, b) => (b === undefined ? /-webkit-touch-callout/.test(a) : a === '-webkit-touch-callout') || (b === undefined ? sup(a) : sup(a, b));
  Object.defineProperty(HTMLInputElement.prototype, 'switch', { configurable: true, get() { return this.hasAttribute('switch'); } });
  HTMLLabelElement.prototype.click = function () { this.control?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); };
  window.__hx = { ticks: 0, clicks: 0 };
  addEventListener('input', e => { if (e.target && e.target.localName === 'vibration-relay') window.__hx.ticks++; }, true);
};
test('iPhone (iOS 26.5+): a tap that draws the page again still ticks once, the page sees it once, and nothing is left behind', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await page.addInitScript(IPHONE);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings'); await page.waitForTimeout(600);
  await page.evaluate(() => document.addEventListener('click', () => window.__hx.clicks++));
  const tap = async loc => { await loc.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); const b = await loc.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(800); };
  const hx = () => page.evaluate(() => ({ ...window.__hx, left: document.querySelectorAll('vibration-relay').length }));
  /* a tab in the dock: the page changes under the tap */
  await tap(page.locator('.nav-i').nth(1));
  expect(await hx()).toEqual({ ticks: 1, clicks: 1, left: 0 });
  /* the Haptics switch, back in Settings: Settings is drawn again in the tap's own click (and turns haptics off) */
  await page.goto('/settings'); await page.waitForTimeout(600);
  await page.evaluate(() => { window.__hx = { ticks: 0, clicks: 0 }; document.addEventListener('click', () => window.__hx.clicks++); });
  await tap(page.locator('[data-act="d-haptics"]'));
  await expect(page.locator('[data-act="d-haptics"]')).toHaveAttribute('aria-pressed', 'false');
  expect(await hx()).toEqual({ ticks: 1, clicks: 1, left: 0 });
  /* off: a tap is felt no more */
  await tap(page.locator('.nav-i').nth(1));
  expect((await hx()).ticks).toBe(1);
});

test('a computer shows no Haptics setting', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  await expect(page.locator('.sg-h', { hasText: 'Appearance' })).toBeVisible();
  await expect(page.locator('[data-act="d-haptics"]')).toHaveCount(0);
});
