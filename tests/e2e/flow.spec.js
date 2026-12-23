/* Everything flows: a popup opened from inside another is the same panel changing shape, its height follows what's in it,
   and a page drawn again glides instead of jumping. Afterwards nothing of the motion is left behind. */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login } from './fake-supabase.js';

const uuid = () => crypto.randomUUID(), DAY = 864e5;
const X = (name, muscle) => ({ id: uuid(), name, muscle, kind: 'w' });
const L = [X('Bench Press', 'Chest'), X('Barbell Row', 'Back'), X('Back Squat', 'Quads')];
const day = (type, i) => ({ id: uuid(), type, exercises: [{ id: uuid(), exId: L[i].id, name: L[i].name, muscle: L[i].muscle, kind: 'w', sets: 3, reps: '8-12' }] });
const rest = () => ({ id: uuid(), type: 'Rest', rest: true, exercises: [] });
function data() {
  const A = { id: uuid(), name: 'Push Pull Legs', days: [day('Push', 0), day('Pull', 1), day('Legs', 2), rest()] }, B = { id: uuid(), name: 'One Day', days: [day('Full', 0), rest()] };
  const t = Date.now() - 2 * DAY;
  return new FakeSupabase({ defaults: [], exercises: L, splits: [A, B], sessions: [{ id: uuid(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 36e5).toISOString(), split_id: A.id, split_day: 0, items: [{ id: uuid(), exId: L[0].id, sets: [{ id: uuid(), w: 60, r: 8, done: true }] }] }] });
}
const open = async (page, url = '/splits') => { await login(page, data(), 'A'); if (url !== '/') await page.goto(url); await page.waitForSelector(url === '/' ? '#nav' : '.sw-d'); await page.waitForTimeout(900); };
/* the panel, frame by frame, from a press on: its height, how many copies of it are on the page, whether it's hidden */
const film = (page, press, ms = 900) => page.evaluate(([press, ms]) => new Promise(done => {
  const sp = document.querySelector('#sheet .sp'), out = [], t0 = performance.now();
  [...document.querySelectorAll(press[0])].find(e => !press[1] || e.textContent.includes(press[1])).click();
  const f = () => { const r = sp.getBoundingClientRect(); out.push({ h: r.height, w: r.width, n: document.querySelectorAll('.lq-sheet').length, hid: document.querySelector('#sheet').hidden }); performance.now() - t0 < ms ? requestAnimationFrame(f) : done(out); };
  requestAnimationFrame(f);
}), [press, ms]);
const clean = page => page.evaluate(() => { const sp = document.querySelector('#sheet .sp'), b = document.querySelector('#sheet-body');
  return { copies: document.querySelectorAll('.lq-sheet').length, left: sp.style.overflow + b.style.width, moving: [sp, b].flatMap(e => e.getAnimations()).length, hiddenBtn: document.querySelectorAll('.lq-hide').length }; });

test('a menu’s next step is the same panel changing shape, and closing it gives the button back', async ({ page }) => {
  await open(page); await page.locator('.sn .sc-more').click(); await page.waitForTimeout(700);
  const from = (await page.locator('#sheet .sp').boundingBox()).height, f = await film(page, ['#sheet .menu button', 'Delete split']), to = f.at(-1).h;
  expect(Math.abs(from - to)).toBeGreaterThan(8);
  expect(f.every(x => !x.hid)).toBe(true); expect(f[0].h).toBeGreaterThan(Math.min(from, to) - 2);
  const lo = Math.min(from, to) - 12, hi = Math.max(from, to) + 12; expect(f.every(x => x.h > lo && x.h < hi)).toBe(true);
  expect(new Set(f.map(x => Math.round(x.h))).size).toBeGreaterThan(3);
  await expect(page.locator('#sheet h3')).toHaveText('Delete split?'); expect(await clean(page)).toMatchObject({ copies: 0, left: '', moving: 0 });
  await page.locator('#sheet button', { hasText: 'Cancel' }).click(); await expect(page.locator('#sheet')).toBeHidden(); await page.waitForTimeout(900);
  expect(await clean(page)).toMatchObject({ copies: 0, left: '', hiddenBtn: 0 }); await expect(page.locator('.sn .sc-more')).toBeVisible();
});

test('the start popup’s height follows the split picked in it, from where it stands', async ({ page }) => {
  await open(page, '/'); await page.locator('#nav .nav-train').click(); await page.waitForTimeout(800);
  const a = await page.locator('#sheet .sp').boundingBox(), f = await film(page, ['#sheet .chip', 'One Day']), b = await page.locator('#sheet .sp').boundingBox();
  expect(a.height - b.height).toBeGreaterThan(40); 
  /* one edge, or its middle, keeps still: the bottom on a phone, the top where it hangs from a button */
  expect(Math.min(Math.abs(a.y - b.y), Math.abs(a.y + a.height - b.y - b.height), Math.abs(a.y + a.height / 2 - b.y - b.height / 2))).toBeLessThan(2);
  expect(f.filter(x => x.h < a.height - 4 && x.h > b.height + 4).length).toBeGreaterThan(1);
  await expect(page.locator('#sheet .st-day')).toHaveCount(1); expect(await clean(page)).toMatchObject({ copies: 0, left: '', moving: 0 });
});

test('pressed again before it has settled, it goes on from there and nothing is left over', async ({ page }) => {
  await open(page, '/'); await page.locator('#nav .nav-train').click(); await page.waitForTimeout(120);
  await page.evaluate(async () => { const chip = t => [...document.querySelectorAll('#sheet .chip')].find(c => c.textContent.includes(t)), w = ms => new Promise(r => setTimeout(r, ms));
    for (const t of ['One Day', 'Push Pull', 'One Day', 'Push Pull', 'One Day']) { chip(t).click(); await w(60); } });
  await expect(page.locator('#sheet .st-day')).toHaveCount(1); await page.waitForTimeout(800); expect(await clean(page)).toMatchObject({ copies: 0, left: '', moving: 0 });
  await page.locator('#sheet [data-act="close"]').first().click(); await page.waitForTimeout(900);
  await page.goto('/splits'); await page.waitForSelector('.sw-d'); await page.waitForTimeout(700);
  await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); document.querySelector('.sn .sc-more').click(); await w(50); [...document.querySelectorAll('#sheet .menu button')].find(b => b.textContent.includes('Delete')).click(); await w(50); [...document.querySelectorAll('#sheet button')].find(b => b.textContent.trim() === 'Cancel').click(); });
  await expect(page.locator('#sheet')).toBeHidden(); await page.waitForTimeout(900); expect(await clean(page)).toMatchObject({ copies: 0, left: '', hiddenBtn: 0 });
  await page.locator('.sn .sc-more').click(); await expect(page.locator('#sheet .menu')).toBeVisible();
});

test('the next day’s black passes from one card to the other, and a deleted split folds away', async ({ page }) => {
  await open(page);
  const nx = await page.evaluate(() => new Promise(done => { const out = [], t0 = performance.now(); document.querySelectorAll('.sw-d')[2].querySelector('[data-act="sn-next"]').click();
    const f = () => { const g = [...document.querySelectorAll('.sw-was')]; out.push([g.length, g[0] ? +getComputedStyle(g[0]).opacity : 0]); performance.now() - t0 < 700 ? requestAnimationFrame(f) : done(out); }; requestAnimationFrame(f); }));
  expect(nx.some(x => x[0] === 2 && x[1] > .02 && x[1] < .98)).toBe(true); expect(nx.at(-1)).toEqual([0, 0]);
  await expect(page.locator('.sw-d.nx .sw-h')).toContainText('Legs');
  const [bg, ink] = await page.locator('.sw-d.nx').evaluate(e => { const p = document.createElement('i'); e.append(p); const g = v => { p.style.color = v; return getComputedStyle(p).color; }, r = [g(getComputedStyle(e).backgroundColor), g('var(--solid)'), getComputedStyle(e).color, g('var(--solid-ink)')]; p.remove(); return [[r[0], r[1]], [r[2], r[3]]]; });
  const rgb = c => { const n = c.match(/[\d.]+/g).map(Number); return (c.startsWith('color(') ? n.slice(0, 3).map(x => x * 255) : n.slice(0, 3)).map(Math.round); };
  expect(rgb(bg[0])).toEqual(rgb(bg[1])); expect(rgb(ink[0])).toEqual(rgb(ink[1]));
  await page.locator('.split-card .sc-more').click(); await page.locator('#sheet .menu button.warn').click();
  const h = await page.evaluate(() => new Promise(done => { const out = [], t0 = performance.now(); document.querySelector('#cf-yes').click(); const f = () => { const e = document.querySelector('.split-card'); if (e) out.push(e.offsetHeight); performance.now() - t0 < 700 ? requestAnimationFrame(f) : done(out); }; requestAnimationFrame(f); }));
  expect(Math.min(...h)).toBeLessThan(Math.max(...h) * .8); await expect(page.locator('.split-card')).toHaveCount(0); await expect(page.locator('.sn h3')).toHaveText('Push Pull Legs');
});

test('Reduce motion: the same steps, with nothing moving', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page);
  await page.locator('.sn .sc-more').click(); await page.waitForTimeout(300);
  const f = await film(page, ['#sheet .menu button', 'Delete split'], 400); expect(f.every(x => x.n === 0)).toBe(true); expect(new Set(f.map(x => Math.round(x.h))).size).toBe(1);
  await page.locator('#sheet button', { hasText: 'Cancel' }).click(); await expect(page.locator('#sheet')).toBeHidden();
  await page.locator('.sw-d').nth(2).locator('[data-act="sn-next"]').evaluate(b => b.click()); expect(await page.locator('.sw-was').count()).toBe(0); await expect(page.locator('.sw-d.nx .sw-h')).toContainText('Legs');
});
