/* The catch-up: opened after days with nothing logged, Home asks about them. The greeting names them, and under
   it the last seven days are drawn as the Logbook's calendar draws them with the open days outlined, and each can be
   made a rest day or logged; ✕ puts it away until tomorrow, and Settings can turn it off. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const ex = e => ({ id: crypto.randomUUID().slice(0, 8), exId: e.id, name: e.name, muscle: e.muscle, kind: e.kind, sets: 3, reps: '8' });
/* noon n days ago, and that day's key as the app writes it (2026-12-5) */
const noon = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const key = n => { const d = noon(n); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const WEEKDAY = n => noon(n).toLocaleDateString('en-GB', { weekday: 'long' });
const done = n => {
  const t = noon(n).getTime() + 6 * 36e5;
  return { id: crypto.randomUUID(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 3600e3).toISOString(),
    items: [{ id: 'i' + n, exId: bench.id, sets: [1, 2].map(k => ({ id: `s${n}${k}`, w: 80, r: 8, done: true })) }] };
};
/* trained four days ago (the first session), nothing since: three open days */
const setup = ({ sessions = [done(4)], restDays = [] } = {}) => new FakeSupabase({
  catchup: true, exercises: [bench, row], profile: { rest_days: restDays },
  splits: [{ id: crypto.randomUUID(), name: 'Push Pull', days: [{ id: 'd1', type: 'Push', rest: false, exercises: [ex(bench)] }, { id: 'd2', type: 'Pull', rest: false, exercises: [ex(row)] }] }],
  sessions,
});
const greeting = page => page.locator('#view .hero h1');

test('after days with nothing logged, Home names them and outlines each; Rest day marks one, Undo takes it back', async ({ page }) => {
  const fake = setup();
  await login(page, fake, 'A');
  await expect(greeting(page)).toContainText(/3\s*days\s*blank/i);
  const open = page.locator('#gap .lb-d.open');
  await expect(open).toHaveCount(3);
  /* the oldest is picked first, and the buttons name it */
  await expect(open.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#gap .gap-q')).toContainText(`${WEEKDAY(3)} `);
  await expect(page.locator('#gap [data-act="gap-log"]')).toHaveText(`Log ${WEEKDAY(3)}`);
  /* the strip is the last seven days, today last, and the trained day is shaded */
  await expect(page.locator('#gap .lb-grid > *')).toHaveCount(7);
  await expect(page.locator('#gap .lb-grid > *').last()).toHaveClass(/\btoday\b/);
  await expect(page.locator('#gap .lb-d.l1, #gap .lb-d.l2, #gap .lb-d.l3, #gap .lb-d.l4')).toHaveCount(1);

  await page.locator('#gap [data-act="gap-rest"]').click();
  await expect.poll(() => fake.profiles[0].rest_days || []).toContain(key(3));
  await expect(open).toHaveCount(2);
  await expect(page.locator('#gap .lb-d.rd')).toHaveCount(1);
  await expect(greeting(page)).toContainText(/2\s*days\s*blank/i);
  await expect(page.locator('#toast')).toContainText(`${WEEKDAY(3)} is a rest day`);
  await page.locator('#toast .toast-act').click();
  await expect.poll(() => fake.profiles[0].rest_days || []).not.toContain(key(3));
  await expect(open).toHaveCount(3);
});

test('a tap picks another day; All rest marks every open day and Home is itself again', async ({ page }) => {
  const fake = setup();
  await login(page, fake, 'A');
  await page.locator('#gap .lb-d.open').last().click();
  await expect(page.locator('#gap .lb-d.open').last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#gap [data-act="gap-log"]')).toHaveText(`Log ${WEEKDAY(1)}`);
  await page.locator('#gap [data-act="gap-all"]').click();
  await expect(page.locator('#gap')).toHaveCount(0);
  await expect.poll(() => [...(fake.profiles[0].rest_days || [])].sort()).toEqual([key(3), key(2), key(1)].sort());
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await expect(page.locator('#toast')).toContainText('3 days marked as rest');
  await expect(greeting(page)).not.toContainText(/blank/i);
});

test('Log opens the Logbook’s Log a session for that day, and the session is dated that day', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.locator('#gap .lb-d.open').last().click();
  await page.locator('#gap [data-act="gap-log"]').click();
  const d = noon(1), dd = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(2)}`;
  await expect(page.locator('#sheet-body h3')).toHaveText(`Log ${WEEKDAY(1)} ${dd}`);
  await page.locator('#sheet-body [data-st-foot="0"]').click();
  await expect(page).toHaveURL(/\/session\//);
  await expect(page.locator('.s-meta > span').first()).toContainText(dd);
});

test('✕ puts it away until tomorrow; the Settings switch turns it off on this device', async ({ page }) => {
  await login(page, setup(), 'A');
  await page.locator('#gap [data-act="gap-x"]').click();
  await expect(page.locator('#gap')).toHaveCount(0);
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await expect(page.locator('#gap')).toHaveCount(0);
  /* the next day it asks again */
  await page.evaluate(k => localStorage.setItem('sg-gap-x', k), key(1));
  await page.reload();
  await expect(page.locator('#gap')).toBeVisible();
  /* off in Settings: no more questions */
  await page.goto('/settings');
  const sw = page.getByRole('button', { name: 'Ask about days I didn’t log' });
  await expect(sw).toHaveAttribute('aria-pressed', 'true');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/');
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await expect(page.locator('#gap')).toHaveCount(0);
});

test('no question when every day is logged or rested, or once today is trained or rested', async ({ browser }) => {
  const today = () => { const t = Date.now() - 2 * 36e5; return { id: crypto.randomUUID(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 3600e3).toISOString(), items: [{ id: 'it', exId: bench.id, sets: [{ id: 'st', w: 80, r: 8, done: true }] }] }; };
  /* every day logged or rested since the first session six days ago */
  let page = await browser.newPage();
  await login(page, setup({ sessions: [done(6), done(5), done(3), done(1)], restDays: [key(4), key(2)] }), 'A');
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await expect(page.locator('#gap')).toHaveCount(0);
  await page.close();
  /* trained today: Home shows today, the blank days wait for tomorrow */
  page = await browser.newPage();
  await login(page, setup({ sessions: [done(4), today()] }), 'A');
  await expect(greeting(page)).toContainText(/Push is done/i);
  await expect(page.locator('#gap')).toHaveCount(0);
  await expect(greeting(page)).not.toContainText(/blank/i);
  await page.close();
  /* rested today: the same */
  page = await browser.newPage();
  await login(page, setup({ restDays: [key(0)] }), 'A');
  await expect(greeting(page)).toContainText(/Rest day/i);
  await expect(page.locator('#gap')).toHaveCount(0);
  await page.close();
});

test('a first session yesterday asks about nothing before it; a live session keeps Home on the session', async ({ browser }) => {
  let page = await browser.newPage();
  await login(page, setup({ sessions: [done(1)] }), 'A');
  await expect(page.locator('#dash .wcell').first()).toBeVisible();
  await expect(page.locator('#gap')).toHaveCount(0);
  await page.close();
  page = await browser.newPage();
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 6e5).toISOString(), ended_at: null, items: [{ id: 'l1', exId: bench.id, sets: [{ id: 'l1s', w: null, r: null, done: false }] }] };
  await login(page, setup({ sessions: [done(4), live] }), 'A');
  await expect(page.locator('#gap')).toHaveCount(0); expect(await page.locator('#nav .mini, #nav .nav-train.live').count()).toBeGreaterThan(0);
  await expect(page.locator('#gap')).toHaveCount(0);
  await page.close();
});
