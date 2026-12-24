/* Liquid Glass (src/ui/glass.js, style.css "Liquid Glass"): in Chromium the floating glass bends what is behind it,
   each with a map drawn for its size; elsewhere it is frosted; on a lite device it is solid. Its colours come from
   the theme. Small panes that open over the page (menus, a chart's read-out) are frosted. Phone only: the floating
   sheets are the phone's, and so is the band behind the dock, whose icons float over it with one capsule of glass. */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login } from './fake-supabase.js';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'phone', 'phone only'); });

/* a capable device, whatever machine the tests run on */
const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});
function account(theme = null) {
  const ex = { id: crypto.randomUUID(), name: 'Back Squat', muscle: 'Quads', kind: 'w' };
  const live = { id: crypto.randomUUID(), name: 'Legs', started_at: new Date(Date.now() - 30 * 6e4).toISOString(), ended_at: null,
    items: [{ id: 'i1', exId: ex.id, sets: [{ id: 's1', w: 100, r: 8, done: true }] }] };
  return { live, fake: new FakeSupabase({ defaults: [], exercises: [ex], sessions: [live], profile: { display_name: 'Alex', theme } }) };
}
const look = (page, sel, pseudo = null) => page.evaluate(([s, p]) => {
  const c = getComputedStyle(document.querySelector(s), p);
  return { bg: c.backgroundColor, bf: c.backdropFilter || c.webkitBackdropFilter || 'none' };
}, [sel, pseudo]);

test('in Chromium the session bar and the toast are glass that bends at the rim, each with its own map; the dock floats over a band where the page fades', async ({ page }) => {
  await capable(page);
  const { live, fake } = account(); await login(page, fake, 'A');
  await expect(page.locator('html')).toHaveClass(/\brefract\b/);
  /* the dock has no pane, only its capsule, which costs no blur; behind it the page fades into its colour, with none either */
  expect((await look(page, '#nav > .dock-c s')).bf).toBe('none');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).backdropFilter)).toBe('none');
  /* at rest the dock carries no page-transition name */
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#nav')).viewTransitionName)).toBe('none');
  await page.goto('/session/' + live.id);
  /* a bar stands at the foot while sets are being linked (and while a session is edited) */
  await page.click('[data-act="sess-menu"]'); await page.locator('#sheet .menu button', { hasText: 'Link sets' }).click();
  await expect(page.locator('#view .transport')).toBeVisible();
  await expect(page.locator('#lg-defs filter#lg-tr')).toHaveCount(1);
  expect((await look(page, '#view .transport', '::before')).bf).toContain('url(');
  /* the glass is see-through, but never so clear the text on it is hard to read */
  const a = +((await look(page, '#view .transport', '::before')).bg.match(/[\d.]+\)$/) || ['1'])[0].replace(')', '');
  expect(a).toBeGreaterThan(.55); expect(a).toBeLessThan(1);
  await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Set logged'; t.classList.add('show'); });
  await expect(page.locator('#lg-defs filter#lg-to')).toHaveCount(1);
});

test('the glass, and the band behind the dock, take their colour from the theme', async ({ page }) => {
  await capable(page);
  const { fake } = account('nord'); await login(page, fake, 'A');
  await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Set logged'; t.classList.add('show'); });
  /* Nord's surface, #3B4252, at about half strength */
  expect((await look(page, '#toast', '::before')).bg).toMatch(/^(rgba\(59, 66, 82, 0\.\d+\)|color\(srgb 0\.23\d* 0\.25\d* 0\.32\d* \/ 0\.\d+\))$/);
  /* the band fades into Nord's page colour, #2E3440 */
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).backgroundImage)).toMatch(/color\(srgb 0\.18\d* 0\.20\d* 0\.25\d* \/ 0\.8\) 40%, rgb\(46, 52, 64\) 70%/);
});

test('sheets are a floating pane of solid paper on a phone; a menu is frosted glass, thick enough to read on', async ({ page }) => {
  await capable(page);
  const { live, fake } = account(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id);
  await page.click('[data-act="sess-menu"]');
  const sp = page.locator('#sheet .sp'); await expect(sp).toBeVisible();
  const alpha = v => +(v.match(/[\d.]+(?=\)$)/) || [1])[0], menu = await look(page, '#sheet .sp');
  expect(menu.bf).toContain('blur('); expect(alpha(menu.bg)).toBeGreaterThan(.7); expect(alpha(menu.bg)).toBeLessThan(1);
  await page.click('#sheet .xbtn'); await expect(page.locator('#sheet')).toBeHidden();
  await page.locator('[data-act="add-ex"]').first().click(); await expect(sp).toBeVisible(); await page.waitForTimeout(700);
  const pane = await look(page, '#sheet .sp');
  expect(pane.bf).toBe('none'); expect(pane.bg).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  const b = await sp.boundingBox(), vw = page.viewportSize().width;
  expect(b.x).toBeGreaterThanOrEqual(7); expect(b.x + b.width).toBeLessThanOrEqual(vw - 7);
});

test('on iPhone the same glass is frosted, without the bending', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage(); await capable(page);
  const { fake } = account(); await login(page, fake, 'A');
  await expect(page.locator('html')).not.toHaveClass(/\brefract\b/);
  await expect(page.locator('#lg-defs')).toHaveCount(0);
  /* Safari frosts a backdrop-filter's whole box whatever clip-path cuts it to, so there the session bar's glass is its
     own box, not a larger clipped one; the band behind the dock is the same fade as anywhere */
  const g = await look(page, '.dock-veil');
  expect(g.bf).toBe('none');
  const tr = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('#toast'), '::before'); return [c.clipPath, c.top]; });
  expect(tr).toEqual(['none', '0px']);
  await ctx.close();
});

test('on a lite device the glass is solid: no blur, no bending', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); });
  const { live, fake } = account(); await login(page, fake, 'A');
  await expect(page.locator('html')).toHaveClass(/\blite\b/);
  await expect(page.locator('html')).not.toHaveClass(/\brefract\b/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).backdropFilter)).toBe('none');
  await page.goto('/session/' + live.id);
  await page.click('[data-act="sess-menu"]');
  expect((await look(page, '#sheet .sp')).bf).toBe('none');
});
