/* The revamp: on a phone the dock stays put while you scroll a page (it used to step aside; it no longer does);
   tapping the tab you're on glides back to the top; buttons leave a drop of ink where you press. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const day = n => new Date(Date.now() - n * 864e5).toISOString();
function many() {
  const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
  const sessions = Array.from({ length: 24 }, (_, k) => ({ id: crypto.randomUUID(), name: 'Push', started_at: day(k * 2 + 1), ended_at: day(k * 2 + 0.95),
    items: [{ id: 'i' + k, exId: ex.id, sets: [1, 2, 3].map(s => ({ id: `s${k}${s}`, w: 60 + k, r: 8, done: true })) }] }));
  return new FakeSupabase({ defaults: [], exercises: [ex], sessions });
}
/* scroll in small steps, a frame apart, the way a finger does */
const scrollSteps = (page, dy, n = 8) => page.evaluate(async ([dy, n]) => {
  for (let i = 0; i < n; i++) { scrollBy(0, dy); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  return scrollY;
}, [dy, n]);
/* where a bar sits on screen, and whether it can be pressed */
const spot = loc => loc.evaluate(el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), shown: r.bottom <= innerHeight + 1 && cs.pointerEvents !== 'none' && cs.translate === 'none' }; });

test('phone: the dock stays put while scrolling down and back up', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the floating dock is a phone thing');
  await login(page, many(), 'A');
  await page.goto('/history');
  const nav = page.locator('.nav');
  await expect(page.locator('.nav-i.on')).toBeInViewport();
  await page.waitForTimeout(600);
  const at = await spot(nav);
  expect(at.shown).toBe(true);
  /* mid-scroll, every step of the way down, it hasn't moved */
  expect(await scrollSteps(page, 40)).toBeGreaterThan(200);
  expect(await spot(nav)).toEqual(at);
  await page.waitForTimeout(500);
  expect(await spot(nav)).toEqual(at);
  await scrollSteps(page, -30, 3);
  expect(await spot(nav)).toEqual(at);
  await expect(page.locator('body')).not.toHaveClass(/dock-away/);
  await expect(page.locator('.nav-i.on')).toBeInViewport();
});

test('tapping the tab you are on glides back to the top of its page', async ({ page }) => {
  await login(page, many(), 'A');
  await page.goto('/history');
  await page.evaluate(() => scrollTo(0, 900));
  const url = page.url();
  await page.locator('.nav-i.on').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect(page.url()).toBe(url);
});

test('a button lights up where it is touched, and the light follows and fades', async ({ page }) => {
  await new FakeSupabase().attach(page, 'A');
  await page.goto('/');
  const b = page.locator('#f-auth button[type=submit]');
  await expect(b).toBeVisible();
  /* hover waits for the login box to finish arriving */
  await b.hover({ position: { x: 12, y: 10 } });
  await page.mouse.down();
  await expect(b).toHaveClass(/\blit\b/);
  const x = () => b.evaluate(el => parseFloat(el.style.getPropertyValue('--mx')));
  expect(Math.abs(await x() - 12)).toBeLessThan(2);
  /* (the button has shrunk a little under the press, so its left edge has moved in) */
  const r = await b.boundingBox(); await page.mouse.move(r.x + 60, r.y + 12);
  expect(Math.abs(await x() - 60)).toBeLessThan(6);
  await page.mouse.up();
  await expect(b).not.toHaveClass(/\blit\b/, { timeout: 3000 });
});

/* a live session long enough to scroll: six exercises, the first with one set left to tick */
function liveSession() {
  const ex = ['Bench Press', 'Overhead Press', 'Incline Dumbbell Press', 'Tricep Pushdown', 'Lateral Raise', 'Dip'].map(name => ({ id: crypto.randomUUID(), name, muscle: 'Chest', kind: 'w' }));
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - (24 * 60 + 51) * 1000).toISOString(), ended_at: null,
    items: ex.map((e, j) => ({ id: 'L' + j, exId: e.id, sets: [1, 2, 3].map(s => ({ id: `l${j}${s}`, w: j < 2 ? 60 : null, r: j < 2 ? 8 : null, done: j < 2 && !(j === 0 && s === 3) })) })) };
  return { fake: new FakeSupabase({ defaults: [], exercises: ex, sessions: [live] }), live };
}

test('the session bar shows when the session started over its sets and volume, Finish solid and the + in the standout colour, and the rest counting down with no line under it', async ({ page }) => {
  const { fake, live } = liveSession();
  await login(page, fake, 'A');
  await page.goto('/session/' + live.id);
  const bar = page.locator('.transport');
  /* the minute the seeded session started, read in the page's time zone (worked out from now again it can tick over
     to the next minute and fail by one) */
  const started = await page.evaluate(at => { const d = new Date(at); return [d.getHours(), d.getMinutes()]; }, live.started_at);
  await expect(bar.locator('.tsum .tl')).toContainText(/started \d{1,2}[.:]\d{2}/i);
  await expect(bar.locator('.tsum .tl time')).toContainText(String(started[1]).padStart(2, '0'));
  await expect(bar.locator('.tsum .tv')).toContainText('6 sets');
  const [add, ring] = await page.evaluate(() => { const p = document.createElement('i'); p.style.background = 'var(--ring)'; document.body.append(p); const r = getComputedStyle(p).backgroundColor; p.remove(); return [getComputedStyle(document.querySelector('.transport .t-add')).backgroundColor, r]; });
  expect(add).toBe(ring);
  /* Finish is solid ink, its small square the +'s colour, or the words' where the two would be the same */
  for (const th of ['light', 'dracula']) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, th); await page.waitForTimeout(400);
    const [bg, sq] = await page.evaluate(() => ['.tfin', '.tfin i'].map(s => getComputedStyle(document.querySelector(s)).backgroundColor));
    expect(sq, th).not.toBe(bg);
  }
  /* tick the last set: the rest timer starts and counts down in the bar; the countdown is the only progress shown,
     with no line along the bar */
  await page.locator('article.ex').first().locator('.chk').nth(2).click();
  await expect(bar.locator('.tsum.rest')).toBeVisible();
  const left = () => bar.locator('.tsum.rest').evaluate(el => { const [m, s] = el.textContent.replace(/[^\d:]/g, '').split(':').map(Number); return m * 60 + s; });
  const a = await left();
  await expect.poll(left, { timeout: 4000 }).toBeLessThan(a);
  await expect(bar.locator('.tprog')).toHaveCount(0);
  expect(await bar.evaluate(b => [...b.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 4 && r.width > 100; }).length)).toBe(0);
});

test('phone: in a session the bar stays put while scrolling down and back up', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the floating session bar is a phone thing');
  const { fake, live } = liveSession();
  await login(page, fake, 'A');
  await page.goto('/session/' + live.id);
  const bar = page.locator('.transport');
  await expect(bar.locator('.tfin')).toBeVisible();
  await page.waitForTimeout(600);
  const at = await spot(bar);
  expect(at.shown).toBe(true);
  await scrollSteps(page, 40);
  expect(await spot(bar)).toEqual(at);
  await page.waitForTimeout(500);
  expect(await spot(bar)).toEqual(at);
  await scrollSteps(page, -10, 2);
  expect(await spot(bar)).toEqual(at);
  await expect(bar.locator('.tfin')).toBeInViewport();
});

test('every dock stays put while scrolling, at every size: phone, phone sideways, tablet, computer', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'it sets each size itself, so once is enough');
  const nav = page.locator('.nav');
  await login(page, many(), 'A');
  for (const [width, height] of [[390, 844], [932, 430], [820, 1180], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/history');
    await expect(page.locator('.nav-i.on')).toBeInViewport();
    await page.waitForTimeout(600);
    const at = await spot(nav);
    expect(await scrollSteps(page, 40), `${width}×${height} scrolls`).toBeGreaterThan(150);
    expect(await spot(nav), `${width}×${height} mid-scroll`).toEqual(at);
    await page.waitForTimeout(500);
    expect(await spot(nav), `${width}×${height} after`).toEqual(at);
    await expect(page.locator('.nav-i.on')).toBeInViewport();
  }
});

test('the session bar stays put while scrolling, held sideways and on a tablet too', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'it sets each size itself, so once is enough');
  const { fake, live } = liveSession();
  await login(page, fake, 'A');
  for (const [width, height] of [[932, 430], [820, 1180]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/session/' + live.id);
    const bar = page.locator('.transport');
    await expect(bar.locator('.tfin')).toBeInViewport();
    await page.waitForTimeout(600);
    const at = await spot(bar);
    expect(await scrollSteps(page, 40), `${width}×${height} session scrolls`).toBeGreaterThan(100);
    expect(await spot(bar), `${width}×${height} session bar`).toEqual(at);
    await expect(bar.locator('.tfin')).toBeInViewport();
  }
});

test('themes open full screen: every theme as a preview in its family; a pick applies it and stays open; closing goes back', async ({ page }) => {
  await login(page, new FakeSupabase(), 'A');
  await page.goto('/settings');
  const btn = page.locator('.th-cur');
  await expect(btn).toContainText('Auto');
  await expect(btn.locator('.th-sw i')).toHaveCount(4);
  await btn.click();
  const pick = page.locator('.thx:not(.closing)');
  await expect(pick).toBeVisible();
  /* it covers the whole screen, once it has sprung out of its button */
  await expect.poll(() => pick.evaluate(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left), Math.round(r.width) === innerWidth, Math.round(r.height) === innerHeight]; })).toEqual([0, 0, true, true]);
  await expect(pick.locator('h1')).toHaveText('Themes');
  await expect(pick.locator('.thx-c')).toHaveCount(19);
  await expect(pick.locator('.thx-h')).toHaveText(['Mono', 'Classic', 'Sanzo Wada', 'Hokusai']);
  await expect(pick.locator('.thx-c[data-t="auto"]')).toHaveAttribute('aria-selected', 'true');
  await pick.locator('.thx-c[data-t="kanagawa"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'kanagawa');
  /* still open, with the tick moved, so another can be tried */
  await expect(pick.locator('.thx-c[data-t="kanagawa"]')).toHaveAttribute('aria-selected', 'true');
  await expect(pick.locator('.thx-c[data-t="auto"]')).toHaveAttribute('aria-selected', 'false');
  await pick.locator('[data-act="thx-close"]').click();
  await expect(page.locator('.thx:not(.closing)')).toHaveCount(0);
  await expect(page.locator('.th-cur')).toContainText('Great Wave');
  /* Escape closes it too, and leaving the page does */
  await page.locator('.th-cur').click();
  await expect(page.locator('.thx:not(.closing)')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.thx:not(.closing)')).toHaveCount(0);
  await page.locator('.th-cur').click();
  await page.goBack();
  await expect(page.locator('.thx:not(.closing)')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'kanagawa');
});
