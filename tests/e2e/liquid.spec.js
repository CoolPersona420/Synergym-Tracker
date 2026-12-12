/* Liquid motion (src/ui/liquid.js): a panel pours out of the button tapped and is that button's colour while it's
   open. Start a session and Add exercise open at their button, with no handle to pull; put away, a panel drains back
   into its button, following it if the page has moved, and the button shows again only once it has. A coloured panel
   is solid like its button, so its sticky header, the strip above it and the list below are one colour and nothing of
   the page shows through; a glass button's panel stays glass. Phone only, like the floating sheets. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'phone', 'phone only'); });

/* a capable device, whatever machine the tests run on: the motion is off on a lite one */
const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});
const sp = page => page.locator('#sheet .sp');
/* poured out and settled */
const settled = page => expect.poll(() => sp(page).evaluate(e => e.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
/* a colour as "r,g,b" and its opacity, whether the browser writes it rgb(), rgba() or color(srgb …) */
const RGB = `c => { const n = (c.match(/[\\d.]+/g) || []).map(Number), srgb = c.startsWith('color(');
  const [r, g, b] = n.slice(0, 3).map(v => Math.round(srgb ? v * 255 : v)), a = n.length > 3 ? n[3] : (c === 'transparent' ? 0 : 1);
  return { rgb: [r, g, b].join(','), a }; }`;
/* the colour a button is painted, as liquid.js reads it: the first part of it that is opaque */
const paint = loc => loc.evaluate((el, f) => { const rgb = eval(f);
  for (const e of [el, ...el.querySelectorAll('*')]) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a >= .9) return c.rgb; } return null; }, RGB);
const look = page => sp(page).evaluate((e, f) => { const rgb = eval(f), cs = getComputedStyle(e), c = rgb(cs.backgroundColor);
  return { dyed: e.classList.contains('lq-dye'), bg: c.a === 1 ? c.rgb : `${c.rgb} at ${c.a}`, blur: cs.backdropFilter || cs.webkitBackdropFilter || 'none' }; }, RGB);
const bgOf = loc => loc.evaluate((e, f) => eval(f)(getComputedStyle(e).backgroundColor).rgb, RGB);
const inkOf = loc => loc.evaluate((e, f) => eval(f)(getComputedStyle(e).color).rgb, RGB);
const traces = page => page.evaluate(() => ({ hidden: document.querySelectorAll('.lq-hide').length, copies: document.querySelectorAll('.lq-sheet,.rp-ghost').length }));
const startEmpty = async page => {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top'); await page.waitForTimeout(900);
};

test('Start a session opens at its + in its colour, solid, with no handle; the ⌄ drains it back and the + shows again', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  const plus = page.locator('[data-act="start-menu"]:visible').first();
  const colour = await paint(plus);
  await plus.click();
  await settled(page);
  await expect(page.locator('#sheet')).toHaveClass(/\bat\b/);
  expect(await look(page)).toEqual({ dyed: true, bg: colour, blur: 'none' });
  await expect(page.locator('#sheet .grab')).toBeHidden();
  /* the + it came out of is hidden while it's out */
  expect((await traces(page)).hidden).toBe(1);
  await page.locator('#sheet .xbtn').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect.poll(() => traces(page)).toEqual({ hidden: 0, copies: 0 });
  await expect(sp(page)).not.toHaveClass(/\blq-dye\b/);
});

test('Add exercise hangs from its +, one solid colour from the top edge through its header to the list', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startEmpty(page);
  const plus = page.locator('[data-act="add-ex"]');
  const colour = await paint(plus), at = await plus.boundingBox();
  await plus.click();
  await settled(page);
  await expect(page.locator('#sheet')).toHaveClass(/\bat\b.*\bhang\b|\bhang\b.*\bat\b/);
  const box = await sp(page).boundingBox();
  expect(Math.abs(box.y - at.y)).toBeLessThanOrEqual(2);
  expect(await look(page)).toEqual({ dyed: true, bg: colour, blur: 'none' });
  /* the header that stays put over the list is the panel's own colour, so there's no strip above it or step below it */
  expect(await bgOf(page.locator('.pk-top'))).toBe(colour);
  await expect(page.locator('#sheet .grab')).toBeHidden();
  /* its ⌄ points up, back into the + above it */
  expect(await page.locator('#sheet .xbtn .ico').evaluate(e => getComputedStyle(e).rotate)).toBe('180deg');
});

test('picking an exercise: the panel drains into the + wherever the page puts it, and only then does the + show', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startEmpty(page);
  await page.locator('[data-act="add-ex"]').click();
  await settled(page);
  /* every frame from the pick until the liquid has landed */
  await page.evaluate(() => { const out = window.__lq = []; const t0 = performance.now();
    const f = () => { const fabs = [...document.querySelectorAll('[data-act="add-ex"]')].filter(b => b.offsetParent);
      out.push({ copy: !!document.querySelector('.lq-sheet'), shown: fabs.filter(b => !b.classList.contains('lq-hide') && !b.querySelector('.lq-hide')).length });
      if (performance.now() - t0 < 1600) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await expect(page.locator('.ex')).toHaveCount(1);
  await page.waitForTimeout(1700);
  const frames = await page.evaluate(() => window.__lq);
  expect(frames.some(f => f.copy)).toBe(true);
  /* never the liquid and the + at once: that was two + buttons */
  expect(frames.filter(f => f.copy && f.shown)).toEqual([]);
  expect(frames.at(-1)).toEqual({ copy: false, shown: 1 });
  expect(await traces(page)).toEqual({ hidden: 0, copies: 0 });
});

test('a glass button\'s panel stays glass; a red one keeps its buttons readable; Reduce motion keeps the colour', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startEmpty(page);
  /* the session's ⋯ is glass: its panel is the frosted pane it always was */
  await page.click('[data-act="sess-menu"]');
  await settled(page);
  const g = await look(page);
  expect(g.dyed).toBe(false); expect(g.blur).toContain('blur(');
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  await page.waitForTimeout(800);
  /* Finish with nothing logged: a red panel, its Delete button the panel's text colour with red letters */
  const fin = page.locator('[data-act="finish"]'), red = await paint(fin);
  await fin.click();
  await settled(page);
  expect((await look(page)).bg).toBe(red);
  const del = page.locator('#sheet .btn.danger');
  expect(await inkOf(del)).toBe(red); expect(await bgOf(del)).not.toBe(red);
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  /* with Reduce motion nothing pours, but the panel is still its button's colour */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const plus = page.locator('[data-act="add-ex"]'), colour = await paint(plus);
  await plus.click();
  await expect(sp(page)).toBeVisible();
  expect((await look(page)).bg).toBe(colour);
  await page.locator('#sheet .xbtn').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(sp(page)).not.toHaveClass(/\blq-dye\b/);
});
