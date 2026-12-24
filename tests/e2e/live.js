/* A live session as the tests use it (main.js, vLive): one exercise is open with a bar for each of its sets, the others
   are a line each, and the panel at the foot holds the set in hand. */
import { expect } from '@playwright/test';
export const pan = page => page.locator('.lv-pan');
export const go = page => page.locator('.lv-pan .lv-go');
export const num = (page, f) => page.locator(`.lv-pan input[data-f="${f}"]`);
export const card = page => page.locator('.lv-i.open');
export const bars = page => page.locator('.lv-i.open .lv-b:not(.wu)');
export const bar = (page, id) => page.locator(`.lv-b[data-set="${id}"]`);
export const tile = (page, name) => page.locator('.lv-i', { hasText: name });
export const restLeft = page => page.locator('.lv-ring [data-rt]');
export const names = page => page.locator('.lv-i').evaluateAll(els => els.map(e => e.querySelector('.lv-ch h2, .lv-t b').textContent));
/* a blank session with one exercise in it, once it has settled */
export async function startWith(page, exercise = 'Bench Press') {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.locator('[data-act="add-ex"]').first().click();
  await page.locator('[data-act="pk-pick"]', { hasText: exercise }).first().click();
  await expect(page.locator('.lv-ch h2')).toContainText(exercise);
  await page.waitForTimeout(900);
}
export async function openEx(page, name) {
  const t = tile(page, name); if (!/\bopen\b/.test(await t.getAttribute('class'))) await t.locator('.lv-t').click();
  await expect(t).toHaveClass(/\bopen\b/);
}
/* set n (from 0) of the open exercise in the panel */
export async function pick(page, n = 0) { await bars(page).nth(n).click(); await expect(bars(page).nth(n)).toHaveClass(/\bnow\b/); }
export async function logSet(page, n = 0, { w, r } = {}) {
  await pick(page, n);
  if (w != null) await num(page, 'w').fill(String(w)); if (r != null) await num(page, 'r').fill(String(r));
  const id = await go(page).getAttribute('data-set');
  await page.waitForTimeout(400); /* a tap this soon after the last one would be the same tap */
  await go(page).click(); await expect(bar(page, id)).toHaveClass(/\bok\b/); return id;
}
/* a set's menu: a right-click, as holding it does */
export const setMenu = (page, n = 0) => bars(page).nth(n).click({ button: 'right' });
export async function exMenu(page, label) { await page.click('.lv-i.open [data-act="item-menu"]'); if (label) await page.locator('#sheet .menu button', { hasText: label }).click(); }
