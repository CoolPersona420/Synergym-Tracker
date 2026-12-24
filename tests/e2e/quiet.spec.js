/* The quiet look (0.8.0): one display face for titles and big numbers, everything else in the body face in sentence
   case (no spaced-out capitals on labels, buttons or pills); no ornaments (no dot after a number, no triangle
   before a row); panels are solid paper and menus frosted, so nothing behind them can be read; nothing drifts behind the page; and
   the toast sits above the dock, clear of the buttons at the top. Phone and desktop. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

/* every element on the page turned to capitals by CSS */
const caps = page => page.evaluate(() => [...document.querySelectorAll('#view *, #nav *, #sheet *')]
  .filter(e => e.offsetParent && e.textContent.trim() && getComputedStyle(e).textTransform === 'uppercase')
  .map(e => e.className || e.tagName));

test('no capitals on Home, the Logbook, an exercise, Settings or a live session; buttons are sentence case', async ({ page }) => {
  const data = benchHistory();
  await login(page, new FakeSupabase(data), 'A');
  for (const v of ['today', 'history', 'exercises', 'prefs']) {
    await page.locator(`#nav [data-v="${v}"]`).first().click();
    await page.waitForTimeout(700);
    expect(await caps(page), v).toEqual([]);
  }
  await page.goto('/session/' + data.sessions[0].id);
  await expect(page.locator('.s-top')).toBeVisible();
  expect(await caps(page)).toEqual([]);
  const btn = await page.locator('#view .btn').first().evaluate(e => getComputedStyle(e).textTransform);
  expect(btn).toBe('none');
});

test('no ornaments: no dot after the intensity or the 1RM, no triangle before a row', async ({ page }) => {
  const data = benchHistory();
  await login(page, new FakeSupabase(data), 'A');
  await page.goto('/session/' + data.sessions[0].id);
  await expect(page.locator('#sint')).toBeVisible();
  await expect(page.locator('.bignum .dot')).toHaveCount(0);
  await page.goto('/history');
  await expect(page.locator('#view .row').first()).toBeVisible();
  await expect(page.locator('.tri')).toHaveCount(0);
});

test('nothing drifts behind the page, and a menu is frosted, never clear', async ({ page }, info) => {
  const data = benchHistory();
  await login(page, new FakeSupabase(data), 'A');
  const amb = await page.evaluate(() => { const c = getComputedStyle(document.body, '::before'); return { content: c.content, anim: c.animationName }; });
  expect(amb.anim).toBe('none');
  test.skip(info.project.name !== 'phone', 'the floating sheets are the phone\'s');
  await page.goto('/session/' + data.sessions[0].id);
  await page.click('[data-act="sess-menu"]');
  const sp = page.locator('#sheet .sp'); await expect(sp).toBeVisible();
  await expect.poll(() => sp.evaluate(e => e.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  const s = await sp.evaluate(e => { const c = getComputedStyle(e); return { bg: c.backgroundColor, bf: c.backdropFilter || c.webkitBackdropFilter || 'none' }; });
  expect(s.bf).toContain('blur('); expect(+(s.bg.match(/[\d.]+(?=\)$)/) || [1])[0]).toBeGreaterThan(.7);
});

test('the toast stays clear of the live session’s panel and of the buttons at the top', async ({ page }, info) => {
  const ex = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
  const live = { id: crypto.randomUUID(), name: 'Pull', started_at: new Date(Date.now() - 6e5).toISOString(), ended_at: null,
    items: [{ id: 'L1', exId: ex.id, sets: [{ id: 'q0', w: null, r: null, pw: 70, pr: 8, done: false }] }] };
  await login(page, new FakeSupabase({ defaults: [], exercises: [ex], sessions: [live] }), 'A');
  await page.goto('/session/' + live.id);
  await expect(page.locator('.lv-pan')).toBeVisible();
  await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Set logged'; t.classList.add('show'); });
  await page.waitForTimeout(700);
  const t = await page.locator('#toast').boundingBox(), top = await page.locator('.s-top').boundingBox();
  const bar = await page.locator('.lv-pan').boundingBox();
  expect(t.y).toBeGreaterThan(top.y + top.height);
  /* over it on a phone; on a computer the panel stands beside the list, and the message is clear of it too */
  if (info.project.name === 'phone') expect(t.y + t.height).toBeLessThanOrEqual(bar.y);
  else expect(t.y >= bar.y + bar.height || t.x + t.width <= bar.x || t.x >= bar.x + bar.width).toBe(true);
});
