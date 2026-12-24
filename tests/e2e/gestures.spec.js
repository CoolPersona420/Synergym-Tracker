/* The gestures of 0.9: swipe a set, hold a name, pull a session down into the bar above the dock, slide along a chart,
   swipe a split's days. Each has a button that does the same, checked by the other tests. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const at = n => new Date(Date.now() - n * 864e5).toISOString();
const past = (n, w) => ({ id: crypto.randomUUID(), name: 'Push', started_at: at(n), ended_at: at(n - .04), items: [{ id: 'p' + n, exId: bench.id, sets: [1, 2, 3].map(k => ({ id: `p${n}${k}`, w, r: 8, done: true })) }] });
function setup({ open = true } = {}) {
  const ex = (e, i) => ({ id: 'e' + i, exId: e.id, name: e.name, muscle: e.muscle, kind: 'w', sets: 3, reps: '8' });
  const split = { id: crypto.randomUUID(), name: 'Push Pull', days: [{ id: 'd1', type: 'Push', rest: false, exercises: [ex(bench, 1)] }, { id: 'd2', type: 'Pull', rest: false, exercises: [ex(row, 2)] }, { id: 'd3', type: 'Rest', rest: true, exercises: [] }] };
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 20 * 6e4).toISOString(), ended_at: null,
    items: [{ id: 'L1', exId: bench.id, sets: [1, 2, 3].map(k => ({ id: 'q' + k, w: 80, r: 8, done: false })) }, { id: 'L2', exId: row.id, sets: [1, 2, 3].map(k => ({ id: 'r' + k, w: 60, r: 8, done: false })) }] };
  const fake = new FakeSupabase({ defaults: [], exercises: [bench, row], splits: [split], sessions: [past(16, 72.5), past(9, 75), past(2, 77.5), ...(open ? [live] : [])] });
  return { fake, live, split, saved: () => fake.sessions.find(s => s.id === live.id) };
}
/* one finger down at (x, y), moved by (dx, dy) in steps, then lifted */
async function drag(page, x, y, dx, dy, { hold = 0, up = true } = {}) {
  const cdp = await page.context().newCDPSession(page), t = (type, a, b) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: b }] });
  await t('touchStart', x, y);
  for (let i = 1; i <= 10; i++) { await t('touchMove', x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(16); }
  if (hold) await page.waitForTimeout(hold);
  if (up) { await t('touchEnd'); return null; }
  return () => t('touchEnd');
}
/* (a page that has just loaded may redraw under it: it looks again) */
const mid = async loc => { let b; await expect(async () => { await loc.scrollIntoViewIfNeeded({ timeout: 1000 }); b = await loc.boundingBox(); expect(b).toBeTruthy(); }).toPass({ timeout: 8000 }); return [b.x + b.width / 2, b.y + b.height / 2]; };
const phoneOnly = info => test.skip(info.project.name !== 'phone', 'a finger');

test('swipe a set right to tick it, again to untick it; a short swipe or a scroll changes nothing', async ({ page }, info) => {
  phoneOnly(info);
  const { fake, live, saved } = setup(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id); await page.waitForTimeout(1200);
  const set = page.locator('[data-item="L1"] .set').first(), no = set.locator('.sno');
  let [x, y] = await mid(no);
  await drag(page, x, y, 45, 0, { hold: 200 });
  await page.waitForTimeout(400);
  await expect(set).not.toHaveClass(/\bdone\b/);
  await drag(page, x, y, 6, 60);
  await page.waitForTimeout(400);
  await expect(set).not.toHaveClass(/\bdone\b/);
  [x, y] = await mid(no);
  const lift = await drag(page, x, y, 130, 0, { up: false });
  /* past the point it says what letting go will do */
  await expect(set).toHaveClass(/\bgo\b/);
  await expect(set).toHaveAttribute('data-r', 'Done');
  await lift();
  await expect(set).toHaveClass(/\bdone\b/);
  await expect(page.locator('.tsum.rest')).toBeVisible();
  await expect.poll(() => saved().items[0].sets[0].done).toBe(true);
  await page.waitForTimeout(500);
  await expect(set).not.toHaveClass(/\bsw\b/);
  [x, y] = await mid(no);
  await drag(page, x, y, 130, 0);
  await expect(set).not.toHaveClass(/\bdone\b/);
});

test('swipe a set left to delete it; Undo brings it back', async ({ page }, info) => {
  phoneOnly(info);
  const { fake, live, saved } = setup(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id); await page.waitForTimeout(1200);
  const sets = page.locator('[data-item="L1"] .set');
  const b = await sets.nth(1).boundingBox();
  await drag(page, b.x + b.width - 90, b.y + b.height / 2, -150, 0);
  await expect(sets).toHaveCount(2);
  await expect(page.locator('#toast')).toContainText('Set deleted');
  await expect.poll(() => saved().items[0].sets.length).toBe(2);
  await page.locator('#toast button', { hasText: 'Undo' }).click();
  await expect(sets).toHaveCount(3);
  await expect.poll(() => saved().items[0].sets.map(s => s.id)).toEqual(['q1', 'q2', 'q3']);
});

test('hold an exercise\'s name for its menu; a tap opens its page', async ({ page }) => {
  const { fake, live } = setup(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id); await page.waitForTimeout(1200);
  const [x, y] = await mid(page.locator('[data-item="L2"] h3'));
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up();
  await expect(page.locator('#sheet h3')).toContainText('Barbell Row');
  await expect(page.locator('#sheet .menu button', { hasText: 'Setup note' })).toBeVisible();
  await expect(page).toHaveURL(/\/session\//);
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden(); await page.waitForTimeout(500);
  await page.locator('[data-item="L2"] h3').click();
  await expect(page).toHaveURL(new RegExp('/exercises/' + row.id));
});

test('pull a session down by its heading to put it away; the bar above the dock says what is next and brings it back', async ({ page }, info) => {
  phoneOnly(info);
  const { fake, live } = setup(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id); await page.waitForTimeout(1200);
  await page.locator('[data-item="L1"] [data-act="done"]').first().click();
  let [x, y] = await mid(page.locator('.s-meta'));
  /* not far enough: it stays */
  await drag(page, x, y, 0, 50); await page.waitForTimeout(400);
  await expect(page).toHaveURL(/\/session\//);
  await drag(page, x, y, 0, 150);
  await expect(page).toHaveURL(/\/$/);
  const mini = page.locator('.mini');
  await expect(mini).toContainText('Bench Press');
  await expect(mini).toContainText(/set 2 · 80 kg × 8/i);
  await expect(mini.locator('.mn-r')).toHaveText(/^0?[01]:\d\d$/);
  /* it is clear of the dock, and nothing holds an animation on it: that would cut its glass off from the page it blurs */
  await page.waitForTimeout(700);
  const m = await mini.boundingBox(), nav = await page.locator('#nav').boundingBox();
  expect(m.y + m.height).toBeLessThan(nav.y);
  expect(await mini.evaluate(e => e.getAnimations().length)).toBe(0);
  /* sliding along the dock puts a tab's name there, so it steps out of the way */
  [x, y] = await mid(page.locator('#nav [data-v="splits"]'));
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + i * 5, y);
  await expect.poll(() => mini.evaluate(e => +getComputedStyle(e).opacity)).toBe(0);
  await page.mouse.up();
  await expect.poll(() => mini.evaluate(e => +getComputedStyle(e).opacity)).toBe(1);
  await mini.click();
  await expect(page).toHaveURL(new RegExp('/session/' + live.id));
  await expect(mini).toHaveCount(0);
});

test('slide along a lift\'s chart to read each session', async ({ page }, info) => {
  const { fake } = setup({ open: false }); await login(page, fake, 'A');
  await page.goto('/exercises/' + bench.id); await page.waitForTimeout(1200);
  const chart = page.locator('.tr').first(), box = await chart.locator('.tr-b').boundingBox(), y = box.y + box.height / 2, tip = chart.locator('.tr-t');
  const P = JSON.parse(await chart.getAttribute('data-p')); expect(P).toHaveLength(3);
  if (info.project.name === 'phone') {
    const lift = await drag(page, box.x + 4, y, box.width / 2, 0, { up: false });
    await expect(chart).toHaveClass(/\bon\b/);
    await expect(tip).toHaveText(P[1][2]);
    await lift();
  } else {
    await page.mouse.move(box.x + 4, y); await expect(tip).toHaveText(P[0][2]);
    await page.mouse.move(box.x + box.width - 4, y); await expect(tip).toHaveText(P[2][2]);
    /* the label stays inside the chart */
    const t = await tip.boundingBox(); expect(t.x + t.width).toBeLessThanOrEqual(box.x + box.width + 1);
    await page.mouse.move(2, 2);
  }
  await expect(chart).not.toHaveClass(/\bon\b/);
});

test('a split\'s days are a swipe apart, with tabs that say which and jump to any', async ({ page }, info) => {
  phoneOnly(info);
  const { fake, split } = setup({ open: false }); await login(page, fake, 'A');
  await page.goto('/splits/' + split.id); await page.waitForTimeout(1200);
  const tabs = page.locator('.daybar.tabs button'), days = page.locator('.sp-days > .day');
  const on = () => tabs.evaluateAll(bs => bs.findIndex(b => b.getAttribute('aria-current') === 'true'));
  const left = i => days.nth(i).evaluate(d => Math.round(d.getBoundingClientRect().left - d.parentElement.getBoundingClientRect().left));
  await expect(tabs).toHaveCount(3); expect(await on()).toBe(0);
  const w = await days.first().evaluate(d => d.getBoundingClientRect().width);
  const b = await days.first().boundingBox();
  await drag(page, b.x + b.width - 30, b.y + 20, -w * .7, 0);
  await expect.poll(on).toBe(1);
  await expect.poll(() => left(1)).toBeLessThan(24);
  await tabs.nth(0).click();
  await expect.poll(on).toBe(0); await expect.poll(() => left(0)).toBeLessThan(24);
  /* an edit keeps you on the day you're on */
  await tabs.nth(1).click(); await expect.poll(on).toBe(1); await page.waitForTimeout(700);
  await days.nth(1).locator('[data-act="day-menu"]').click();
  await page.locator('#sheet .menu button', { hasText: 'rest day' }).click();
  await expect(days.nth(1)).toContainText(/rest/i);
  expect(await on()).toBe(1);
  /* the page itself never scrolls sideways */
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width);
});

test('the Logbook is by week, newest first, each with its sessions and volume', async ({ page }) => {
  const { fake } = setup({ open: false }); await login(page, fake, 'A');
  await page.goto('/history'); await page.waitForTimeout(600);
  const weeks = page.locator('#hlist .lw');
  const n = await page.evaluate(ds => { const wk = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }; return new Set(ds.map(d => wk(Date.parse(d)))).size; }, fake.sessions.map(s => s.started_at));
  /* this week is there from its first day, before anything's logged */
  await expect(weeks.filter({ has: page.locator('.row') })).toHaveCount(n);
  await expect(weeks.first().locator('h2')).toHaveText(/^(This|Last) week$/);
  const first = weeks.filter({ has: page.locator('.row') }).first();
  await expect(first).toContainText(/1 (session · |of \d sessions).*1\.9 t/s);
  await expect(page.locator('#hlist .row')).toHaveCount(3);
});

test('Home stays as wide as the screen on a narrow phone, whichever way the name comes in', async ({ browser }, info) => {
  phoneOnly(info);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('sg-title-fx', JSON.stringify({ deck: ['katana', 'neon', 'brush', 'decode'], last: '' })); } catch { /* storage off */ } });
  const { fake } = setup({ open: false }); await login(page, fake, 'A');
  /* the cut halves of the name slide in from past the edges: watched the whole way in */
  const widest = await page.evaluate(async () => { let w = 0; for (let k = 0; k < 24; k++) { w = Math.max(w, document.documentElement.scrollWidth, innerWidth); await new Promise(r => setTimeout(r, 50)); } return w; });
  expect(widest).toBe(320);
  await ctx.close();
});

test('a message on its way out slides over the dock without taking a tap meant for it', async ({ page }, info) => {
  phoneOnly(info);
  const { fake, live } = setup(); await login(page, fake, 'A');
  await page.goto('/session/' + live.id); await page.locator('[data-item="L1"] [data-act="done"]').first().click();
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await page.goto('/'); await expect(page.locator('#nav .nav-i[data-v="splits"]')).toBeVisible(); await page.waitForTimeout(1500);
  /* put a message up, then look under each tab all the while it leaves */
  const hit = await page.evaluate(async () => {
    const t = document.querySelector('#toast'); t.innerHTML = '<div class="tx">Set logged</div>'; t.classList.add('show'); await new Promise(r => setTimeout(r, 900));
    const r = t.getBoundingClientRect(), onIt = t.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    const out = []; let over = false; t.classList.remove('show');
    const tabs = [...document.querySelectorAll('#nav .nav-i')].map(e => e.getBoundingClientRect()).filter(b => b.width), t0 = performance.now();
    while (performance.now() - t0 < 700) {
      await new Promise(requestAnimationFrame); const q = t.getBoundingClientRect(), seen = getComputedStyle(t).visibility === 'visible';
      for (const b of tabs) { const x = b.left + b.width / 2, y = b.top + b.height / 2; if (seen && x > q.left && x < q.right && y > q.top && y < q.bottom) over = true; if (!document.elementFromPoint(x, y)?.closest('#nav')) out.push(Math.round(x)); }
    }
    return { onIt, over, out };
  });
  expect(hit.onIt, 'while it is up it takes its own taps').toBe(true);
  expect(hit.over, 'it does cross the dock').toBe(true);
  expect(hit.out).toEqual([]);
});
