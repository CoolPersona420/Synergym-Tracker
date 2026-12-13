/* The installed app on an iPhone draws edge to edge: under the status bar and the notch at the top, and over the home
   bar at the foot. Nothing you read or press may sit there, upright or sideways (an iPhone turns the installed app
   whatever the manifest says). The browser is told the iPhone's insets, so env(safe-area-inset-*) is what a phone
   gives. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const app = async (browser, width, height, insets) => {
  const ctx = await browser.newContext({ viewport: { width, height }, screen: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage();
  await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 0, left: 0, right: 0, ...insets } });
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  return page;
};
/* what you can read or press, and where it is */
const things = (page, sel) => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => {
  const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) return false;
  for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; }
  return e.matches('button,a,input,svg') || (!e.children.length && e.textContent.trim());
}).map(e => { const r = e.getBoundingClientRect(); return { what: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30), top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }), sel);

test('upright: nothing under the status bar or the home bar, on Home, in a panel and in a session', async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone', 'an iPhone');
  const page = await app(browser, 393, 852, { top: 59, bottom: 34 });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => { const d = document.createElement('i'); d.style.paddingTop = 'env(safe-area-inset-top)'; document.body.append(d); const v = getComputedStyle(d).paddingTop; d.remove(); return v; })).toBe('59px');
  /* at the top of the page, everything starts below the status bar; the dock ends above the home bar */
  for (const t of await things(page, '#view *')) expect(t.top, t.what).toBeGreaterThanOrEqual(58);
  for (const t of await things(page, '#nav *')) expect(t.bottom, t.what).toBeLessThanOrEqual(852 - 34);
  /* a panel from the foot keeps its buttons above the home bar */
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await expect(page.locator('#sheet [data-st-foot="0"]')).toBeVisible(); await page.waitForTimeout(700);
  for (const t of await things(page, '#sheet .sp *')) expect(t.bottom, t.what).toBeLessThanOrEqual(852 - 34);
  /* the session bar too */
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top'); await page.waitForTimeout(800);
  for (const t of await things(page, '#view *')) expect(t.top, t.what).toBeGreaterThanOrEqual(58);
  for (const t of await things(page, '.transport *, .rest-fab')) expect(t.bottom, t.what).toBeLessThanOrEqual(852 - 34);
});

test('sideways: the greeting stays phone-sized and the dock keeps clear of the notch', async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone', 'an iPhone');
  const page = await app(browser, 852, 393, { left: 59, right: 59, bottom: 21 });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  const g = await page.locator('.hero .display').evaluate(e => ({ size: parseFloat(getComputedStyle(e).fontSize), bottom: e.getBoundingClientRect().bottom }));
  const nav = await page.locator('#nav').boundingBox();
  expect(g.size).toBeLessThanOrEqual(37.6);
  /* what comes after the greeting shows above the dock */
  expect(g.bottom).toBeLessThan(nav.y - 60);
  for (const t of await things(page, '#nav *')) { expect(t.left, t.what).toBeGreaterThanOrEqual(59); expect(t.right, t.what).toBeLessThanOrEqual(852 - 59); expect(t.bottom, t.what).toBeLessThanOrEqual(393 - 21); }
});

test('upright: scrolled to the end of every tab, nothing you can read or press is under the blur behind the dock', async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone', 'an iPhone');
  const page = await app(browser, 402, 874, { top: 62, bottom: 34 });
  await page.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  for (const v of ['today', 'splits', 'exercises', 'history', 'prefs']) {
    await page.click(`#nav .nav-i[data-v="${v}"]`); await page.waitForTimeout(900);
    for (let k = 0; k < 5; k++) { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(200); }
    await page.waitForTimeout(500);
    /* the band reaches from the foot of the screen to well above the dock; at the end of the page everything ends above it */
    const band = await page.locator('#app > .dock-veil').evaluate(el => el.getBoundingClientRect().top);
    expect(band, v).toBeLessThan(874 - 140);
    for (const t of await things(page, '#view *')) expect(t.bottom, `${v}: ${t.what}`).toBeLessThanOrEqual(band);
  }
  /* the blur's layers run past the screen's sides on an iPhone (Safari's engine), so their own soft edges are never on
     screen; in Chrome, which mirrors the page into a blur that runs off screen, they stop at the sides */
  const layers = await page.evaluate(() => [...document.querySelectorAll('.dock-veil > i')].map(i => { const r = i.getBoundingClientRect(); return [r.left, r.right]; }));
  for (const [l, r] of layers) { expect(l).toBe(0); expect(r).toBe(402); }
  const ios = await page.evaluate(() => { const out = []; const walk = rules => { for (const r of rules) { if (r.conditionText && /-webkit-touch-callout/.test(r.conditionText)) out.push(r.cssText); if (r.cssRules) walk(r.cssRules); } };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { /* another origin */ } } return out.join(' '); });
  expect(ios).toMatch(/\.dock-veil > i\s*\{\s*inset: 0px -2rem;?\s*\}/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(402);
});
