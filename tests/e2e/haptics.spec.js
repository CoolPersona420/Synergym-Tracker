/* Haptics (ui/haptics.js): a light tap on key taps, with a switch in Settings, kept on this device. Android vibrates;
   iPhone flips a hidden switch control, which Safari answers with its own system tap. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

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

test.describe('iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  test('a tap flips a hidden switch, which leaves nothing behind and is not taken for a tap on the page', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phones only');
    await page.addInitScript(COUNT);
    await login(page, new FakeSupabase(benchHistory()), 'A');
    await page.goto('/settings');
    await page.evaluate(() => { window.__clicks = 0; document.addEventListener('click', () => window.__clicks++); });
    await page.click('[data-act="d-step"][data-k="target"][data-d="1"]');
    await expect.poll(() => page.evaluate(() => window.__hx.sw)).toBe(1);
    expect(await page.evaluate(() => window.__hx.vib)).toBe(0);
    /* only the real tap reached the page */
    expect(await page.evaluate(() => window.__clicks)).toBe(1);
    await expect(page.locator('input[switch]')).toHaveCount(0);
  });
});

test('a computer shows no Haptics setting', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  await expect(page.locator('.sg-h', { hasText: 'Appearance' })).toBeVisible();
  await expect(page.locator('[data-act="d-haptics"]')).toHaveCount(0);
});
