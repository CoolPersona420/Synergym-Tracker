// @ts-check
/* a phone that saves power draws the app 30 times a second (lib/pace.js finds out): the look stays, and what moves is only
   what the graphics chip moves by itself */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: 'e-bench', name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const data = () => new FakeSupabase({ exercises: [bench], profile: { display_name: 'Alex' }, sessions: Array.from({ length: 14 }, (_, k) => { const t = Date.now() - (2 + k * 2) * 864e5;
  return { id: crypto.randomUUID(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 3e6).toISOString(), items: [{ id: 'i' + k, exId: bench.id, sets: [{ id: 's' + k, w: 80 + k, r: 8, done: true }] }] }; }) });

/* what a phone says of itself, and a clock that gives the page every nth frame only */
const phone = (page, every) => page.addInitScript(every => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); Object.defineProperty(navigator, 'webdriver', { get: () => false });
  window.__every = every; const raf = window.requestAnimationFrame.bind(window); let n = 0;
  /* the times are worked out, not measured, so a busy test machine changes nothing */
  window.requestAnimationFrame = f => { const wait = k => raf(() => (k > 1 ? wait(k - 1) : f((n += window.__every * 1000 / 60)))); return wait(window.__every); };
}, every);
/* it looks as you touch the screen, while something moves */
const touch = async page => { for (const v of ['splits', 'today']) { await page.locator(`#nav .nav-i[data-v="${v}"]`).tap(); await page.waitForTimeout(700); } };
const eco = page => expect(async () => { await touch(page); await expect(page.locator('html')).toHaveClass(/\beco\b/, { timeout: 100 }); }).toPass({ timeout: 15000 });

test('at half speed the app notices by itself; at full speed it stays as it is', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'phone', 'phones');
  await phone(page, 2); await login(page, data(), 'A'); await eco(page);
  const ctx = await browser.newContext({ ...info.project.use, serviceWorkers: 'block' }), other = await ctx.newPage();
  await phone(other, 1); await login(other, data(), 'A'); await touch(other); await touch(other);
  await expect(other.locator('html')).not.toHaveClass(/\beco\b/); await ctx.close();
});

test('saving power, pages and panels move by transform and opacity alone, and the glass looks the same', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones');
  await phone(page, 2); await login(page, data(), 'A'); await eco(page); await page.waitForTimeout(900);
  /* everything that is animated from now on, by the properties it changes */
  await page.evaluate(() => { const seen = window['__seen'] = new Set(), skip = new Set(['offset', 'computedOffset', 'easing', 'composite']);
    const look = () => { for (const a of document.getAnimations()) { const f = /** @type {KeyframeEffect} */ (a.effect); if (f.pseudoElement?.includes('view-transition')) seen.add('picture'); if (f.target?.closest?.('#view,#sheet')) for (const k of f.getKeyframes()) for (const p in k) if (!skip.has(p)) seen.add(p); } setTimeout(look, 12); }; look(); });
  const moved = async () => { const l = await page.evaluate(() => { const l = [...window['__seen']]; window['__seen'].clear(); return l; }); return l; };
  /* none of what has to be laid out or cut to shape again for every frame */
  const cheap = l => expect(l.filter(p => /^(clipPath|backdropFilter|width|height|top|left|right|bottom|margin.*|padding.*)$/.test(p))).toEqual([]);
  /* a widget's page comes up from its card */
  await page.locator('#dash .wg').nth(1).tap(); await expect(page.locator('#view')).toHaveAttribute('data-page', /widget|coach/); await page.waitForTimeout(600);
  const grow = await moved(); expect(grow).toContain('transform'); expect(grow).not.toContain('picture'); cheap(grow);
  await page.goBack(); await expect(page.locator('#view')).toHaveAttribute('data-page', 'today'); await page.waitForTimeout(600); await moved();
  /* a panel */
  await page.locator('#nav .nav-train').tap(); await expect(page.locator('#sheet .sp')).toBeVisible(); await page.waitForTimeout(700); cheap(await moved());
  await page.locator('#sheet [data-act="close"]').first().tap(); await expect(page.locator('#sheet')).toBeHidden(); cheap(await moved());
  /* the dock is still glass, with its reflections and its lens; and with nothing going on, nothing runs */
  await page.waitForTimeout(900);
  await expect(page.locator('html')).toHaveClass(/\blens-on\b/); await expect(page.locator('#nav .nav-train .ring > .gl.on, #nav .dock-c s > .gl.on').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero-tier .live [class$="-eyes"]').first()).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => /** @type {CSSAnimation} */ (a).animationName || 'other'))).toEqual([]);
});

test('back at full speed, everything is on again', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones');
  await phone(page, 2); await login(page, data(), 'A'); await eco(page);
  await page.evaluate(() => { window['__every'] = 1; }); await page.waitForTimeout(6100);
  await expect(async () => { await touch(page); await expect(page.locator('html')).not.toHaveClass(/\beco\b/, { timeout: 100 }); }).toPass({ timeout: 15000 });
});

test('saving power, a section takes its size at once and what is under it slides there', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones');
  await phone(page, 2); await login(page, data(), 'A'); await eco(page);
  await page.locator('#nav .nav-i[data-v="prefs"]').tap(); await page.locator('#view [data-act="nav"][data-v="guide"]').first().tap(); await expect(page.locator('#view')).toHaveAttribute('data-page', 'guide'); await page.waitForTimeout(700);
  const sec = page.locator('#view .guide-sec').nth(1), top = () => page.locator('#view .guide-sec').nth(2).evaluate(e => Math.round(e.getBoundingClientRect().top + scrollY));
  /* (further down the page they come in as they are scrolled to) */
  await sec.locator('summary').scrollIntoViewIfNeeded(); await page.waitForTimeout(900); const before = await top(); await sec.locator('summary').tap();
  expect(await sec.evaluate(d => d.getAnimations({ subtree: true }).flatMap(a => /** @type {KeyframeEffect} */ (a.effect).getKeyframes().flatMap(k => Object.keys(k))).includes('height'))).toBe(false);
  await page.waitForTimeout(600); expect(await sec.evaluate((/** @type {HTMLDetailsElement} */ d) => d.open)).toBe(true); expect(await top()).toBeGreaterThan(before + 40);
  await sec.locator('summary').tap(); await expect.poll(() => sec.evaluate((/** @type {HTMLDetailsElement} */ d) => d.open)).toBe(false); await page.waitForTimeout(400); expect(await top()).toBe(before);
});
