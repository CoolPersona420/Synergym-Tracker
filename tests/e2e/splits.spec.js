/* The Splits page: the split you're on as a card a day, the next one in black; making a day next; and switching to
   another split, which stays yours whatever you train in between. */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login } from './fake-supabase.js';

const uuid = () => crypto.randomUUID(), DAY = 864e5;
const X = (name, muscle) => ({ id: uuid(), name, muscle, kind: 'w' });
const bench = X('Bench Press', 'Chest'), row = X('Barbell Row', 'Back'), squat = X('Back Squat', 'Quads'), curl = X('Cable Curl', 'Biceps');
const day = (type, ex) => ({ id: uuid(), type, exercises: ex.map(([e, sets = 3]) => ({ id: uuid(), exId: e.id, name: e.name, muscle: e.muscle, kind: 'w', sets, reps: '8-12' })) });
const rest = () => ({ id: uuid(), type: 'Rest', rest: true, exercises: [] });
const sess = (ago, sp, i, name = 'Push') => { const t = Date.now() - ago * DAY; return { id: uuid(), name, started_at: new Date(t).toISOString(), ended_at: new Date(t + 36e5).toISOString(), split_id: sp, split_day: i, items: [{ id: uuid(), exId: bench.id, sets: [{ id: uuid(), w: 80, r: 8, done: true }] }] }; };
function data(extra = []) {
  const A = { id: uuid(), name: 'Push Pull Legs', days: [day('Push', [[bench, 4]]), day('Pull', [[row, 4], [curl]]), day('Legs', [[squat, 5]]), rest()] };
  const B = { id: uuid(), name: 'Upper Lower', days: [day('Upper A', [[bench], [row]]), day('Lower A', [[squat]]), rest(), day('Upper B', [[row]]), day('Lower B', [[squat]]), rest(), rest()] };
  return { A, B, fake: new FakeSupabase({ defaults: [], exercises: [bench, row, squat, curl], splits: [A, B], sessions: [sess(10, A.id, 1), sess(2, A.id, 0), ...extra.map(f => f(A, B))] }) };
}
const open = async (page, fake) => { await login(page, fake, 'A'); await page.goto('/splits'); await page.waitForSelector('.sw-d'); await page.waitForTimeout(900); };
const cards = page => page.locator('.sw-d'), nextCard = page => page.locator('.sw-d.nx'), name = page => page.locator('.sn h3');
const dot = page => page.locator('.sw-dots button').evaluateAll(b => b.findIndex(x => x.hasAttribute('data-on')));
async function swipe(page, x, y, dx) {
  const c = await page.context().newCDPSession(page), T = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await T('touchStart', x); for (let i = 1; i <= 12; i++) { await T('touchMove', x + dx * i / 12); await page.waitForTimeout(12); } await T('touchEnd');
}
/* a card's old look, fading over the new one for a moment */
const faded = page => expect(page.locator('.sw-was')).toHaveCount(0);
const left = (page, k) => cards(page).nth(k).evaluate(c => Math.round(c.getBoundingClientRect().left));

test('a card a day, the next one in black and on screen, with its lifts and no Start', async ({ page }, info) => {
  const { fake } = data(); await open(page, fake);
  await expect(name(page)).toHaveText('Push Pull Legs'); await expect(page.locator('.sn .sn-s').first()).toHaveText('Week 2 on this split');
  await expect(cards(page)).toHaveCount(3); await expect(nextCard(page)).toHaveCount(1);
  await expect(nextCard(page).locator('.sw-h')).toContainText('Pull'); await expect(nextCard(page).locator('.sw-h')).toContainText('Next');
  await expect(nextCard(page).locator('.sn-x')).toHaveText([/Barbell Row\s*4 × 8–12/, /Cable Curl\s*3 × 8–12/]);
  await expect(cards(page).first().locator('.sw-h svg')).toHaveCount(1); await expect(cards(page).nth(2).locator('.sw-w')).toContainText('Then a rest day');
  await expect(page.locator('.sn')).not.toContainText('Start');
  if (info.project.name === 'phone') { expect(await left(page, 1)).toBeLessThan(20); expect(await dot(page)).toBe(1); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  /* what the whole split trains, and what it leaves out */
  await expect(page.locator('.sn-r summary')).toContainText('All 3 days: 16 sets'); await expect(page.locator('.sn-r summary')).toContainText('Nothing yet for Shoulders, Triceps, Hamstrings and 3 more');
  await page.locator('.sn-r summary').click(); await expect(page.locator('.sn-r .bm-t > span').first()).toHaveText(/Quads\s*5/);
});

test('a swipe or a dot shows another day; Make next puts it up next, Usual order takes it back', async ({ page }, info) => {
  const { fake } = data(); await open(page, fake);
  if (info.project.name === 'phone') {
    await page.locator('.sw-dots button').nth(2).click(); await expect.poll(() => dot(page)).toBe(2); await expect.poll(() => page.locator('.sw').evaluate(w => Math.round(w.scrollWidth - w.clientWidth - w.scrollLeft))).toBeLessThan(3);
    /* a finger straight after the dot: two cards back, one at a time */
    await page.evaluate(() => scrollTo(0, 0));
    for (const k of [1, 0]) { const b = await page.locator('.sw').boundingBox(); await swipe(page, 80, b.y + 60, 230); await expect.poll(() => dot(page)).toBe(k); await expect.poll(() => left(page, k)).toBeLessThan(20); }
  }
  await cards(page).nth(2).getByText('Make next').click(); await faded(page);
  await expect(nextCard(page).locator('.sw-h')).toContainText('Legs'); await expect.poll(() => fake.profiles[0].next_day?.i).toBe(2);
  await nextCard(page).getByText('Usual order').click(); await faded(page);
  await expect(nextCard(page).locator('.sw-h')).toContainText('Pull'); await expect(page.getByText('Usual order')).toHaveCount(0);
});

test('a day opens at itself on the split’s own page, from its card or Edit', async ({ page }) => {
  const { A, fake } = data(); await open(page, fake);
  await nextCard(page).locator('.sw-o').click();
  await expect(page).toHaveURL(new RegExp('/splits/' + A.id)); await expect(page.locator('.daybar.tabs button').nth(1)).toHaveAttribute('aria-current', 'true');
});

test('switching splits puts it on top and keeps it, also after a blank session or a day from the old one', async ({ page }) => {
  const { A, B, fake } = data(); await open(page, fake);
  await page.locator('.split-card', { hasText: 'Upper Lower' }).locator('.sc-use').click();
  await expect(name(page)).toHaveText('Upper Lower'); await expect(nextCard(page).locator('.sw-h')).toContainText('Upper A');
  await expect(page.locator('#toast')).toContainText('Upper Lower is your split now');
  await expect.poll(() => fake.profiles[0].next_day).toEqual({ main: B.id });
  /* later: a blank session, then a day of the old split. Before, either one brought the old split back */
  const blank = sess(0.2, null, null, 'Blank'), other = sess(0.1, A.id, 2, 'Legs'); fake.sessions.push(blank, other);
  await page.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('synergym'); q.onsuccess = q.onerror = q.onblocked = r; }));
  await page.reload(); await page.waitForSelector('.sw-d');
  await expect(name(page)).toHaveText('Upper Lower'); await expect(nextCard(page).locator('.sw-h')).toContainText('Upper A');
  await page.goto('/history'); await expect(page.locator('#view')).toContainText('Blank'); await expect(page.locator('#view')).toContainText('Legs'); await page.goto('/splits'); await page.waitForSelector('.sw-d');
  /* and it can go back from the other one's menu, starting at its first day */
  await page.locator('.split-card', { hasText: 'Push Pull Legs' }).locator('.sc-more').click(); await page.locator('#sheet .menu button', { hasText: 'Switch to this split' }).click();
  await expect(name(page)).toHaveText('Push Pull Legs'); await expect(nextCard(page).locator('.sw-h')).toContainText('Push');
  await expect.poll(() => fake.profiles[0].next_day?.main).toBe(A.id);
});

test('deleting the split you switched to falls back to the one you last trained', async ({ page }) => {
  const { fake } = data(); await open(page, fake);
  await page.locator('.sc-use').click(); await expect(name(page)).toHaveText('Upper Lower');
  await page.locator('.sn .sc-more').click(); await page.locator('#sheet .menu button.warn').click(); await page.locator('#sheet button', { hasText: /^Delete$/ }).click();
  await expect(name(page)).toHaveText('Push Pull Legs'); await expect.poll(() => fake.profiles[0].next_day).toBe(null);
});

test('a new account gets one split picked for it, to use as it is', async ({ page }) => {
  await login(page, new FakeSupabase({}), 'A'); await page.goto('/splits'); await page.waitForSelector('.sw-d');
  await expect(page.locator('.sn')).toContainText('A good first split for you'); const n = await name(page).textContent();
  await expect(page.locator('.sn .sw-a')).toHaveCount(0); expect(await page.locator('.tpc').count()).toBeGreaterThan(3); await expect(page.locator('.tpc', { has: page.locator('b', { hasText: n }) }).filter({ hasText: new RegExp('^' + n.replace(/[/+×]/g, '.') + '$') })).toHaveCount(0);
  await page.locator('[data-act="tpl-use"]').click(); await expect(page).toHaveURL(/\/splits\/[0-9a-f-]{36}/); await expect(page.locator('.sp-name')).toHaveValue(n);
});

test('a template opens as the same cards, with its button in reach however short the screen', async ({ page }) => {
  const { fake } = data(); await page.setViewportSize({ width: 360, height: 600 }); await open(page, fake);
  await page.locator('.tpc', { hasText: 'Full Body ×3' }).click(); const c = page.locator('#sheet .sw-d'); await expect(c).toHaveCount(3);
  await expect(c.first()).toContainText('Then a rest day'); await expect(page.locator('#tpl-use')).toBeInViewport({ ratio: 1 });
  await page.locator('#sheet .sw-dots button').nth(1).click(); await expect(page.locator('#sheet .sw-dots button').nth(1)).toHaveAttribute('aria-current', 'true');
  await expect.poll(async () => Math.round((await c.nth(1).boundingBox()).x)).toBeLessThan(40);
  /* the page's own cards behind it stay on the next day */
  expect(await page.locator('#view .sw-dots button').evaluateAll(b => b.findIndex(x => x.hasAttribute('data-on')))).toBe(1);
  await page.locator('#tpl-use').click(); await expect(page.locator('.sp-name')).toHaveValue('Full Body ×3');
});

test('on a tablet the dots point at the next day, also when the cards can’t scroll that far', async ({ page }) => {
  const { A, fake } = data(); fake.splits[0].days = [...A.days.slice(0, 3), day('Upper', [[bench]]), rest()]; fake.sessions.push(sess(1, A.id, 1));
  await page.setViewportSize({ width: 820, height: 1180 }); await open(page, fake);
  await expect(nextCard(page).locator('.sw-h')).toContainText('Legs'); expect(await page.locator('.sw-dots button').evaluateAll(b => b.findIndex(x => x.hasAttribute('data-on')))).toBe(2);
});

test('six days with long names fit at any width, and nothing is divided by a line', async ({ page }) => {
  const S = { id: uuid(), name: 'A long name for a split that goes on', days: ['Chest and shoulders', 'Hamstrings', 'Conditioning', 'Upper', 'Lower', 'Weak points'].map(n => day(n, [[bench], [row], [squat], [curl], [bench], [row], [squat], [curl], [row]])).concat(rest()) };
  const T = { ...S, id: uuid(), name: 'Another', days: S.days.map(d => ({ ...d, id: uuid() })) };
  await open(page, new FakeSupabase({ defaults: [], exercises: [bench, row, squat, curl], splits: [S, T], sessions: [sess(2, S.id, 0)] }));
  await expect(cards(page).first().locator('.sn-x')).toHaveCount(7); await expect(cards(page).first().locator('.sn-x').last()).toHaveText('3 more');
  for (const w of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'width ' + w).toBe(true);
    expect(await page.locator('.split-card .daybar span:not(.rest), .tpc .daybar span:not(.rest), .sw-a .btn').evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), 'cut at ' + w).toEqual([]);
  }
  expect(await page.locator('.gh,.tpc,.sn-r,.sw-o,.sw-l,.sn-x').evaluateAll(es => es.filter(e => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth); }).length)).toBe(0);
  /* nor in the calendar popup's week */
  await page.locator('.sn .sc-more').click(); await page.locator('#sheet .menu button', { hasText: 'Add to calendar' }).click(); await expect(page.locator('.cal-wk > div').first()).toBeVisible();
  expect(await page.locator('.cal-wk, .cal-wk > div').evaluateAll(es => es.filter(e => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth); }).length)).toBe(0);
});
