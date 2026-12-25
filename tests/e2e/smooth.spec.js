/* A page drawn again changes only what changed (src/ui/patch.js): what you didn't touch stays put, stays the same
   element, and plays nothing. */
import crypto from 'node:crypto';
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const bench = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
const at = n => new Date(Date.now() - n * 864e5).toISOString();
const past = n => ({ id: crypto.randomUUID(), name: 'Push', started_at: at(n), ended_at: at(n - .04), items: [{ id: 'p' + n, exId: bench.id, sets: [1, 2, 3].map(k => ({ id: `p${n}${k}`, w: 80, r: 8, done: true })) }] });
const sets = (k, n, pw, pr) => Array.from({ length: n }, (_, i) => ({ id: k + (i + 1), w: null, r: null, pw, pr, done: false }));
const db = (more = []) => new FakeSupabase({ defaults: [], exercises: [bench, row], sessions: [past(9), past(6), past(2), ...more] });

/* does something, and says what moved while it did, but for the things in `but`: every control's place, frame by frame,
   and every glide played on it or on a part of it (a pill is a control's ::before) */
const watch = (page, sel, but) => page.evaluate(([sel, but]) => new Promise(done => {
  const tap = document.querySelector(sel), mine = e => e === tap || tap.contains(e) || e.contains(tap) || (but && e.closest(but));
  const all = [...document.querySelectorAll('#view button, #view .seg, #view .tgl, #view .stepper, #view input')].filter(e => !mine(e) && e.getClientRects().length), was = all.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; });
  const moved = new Set(), t0 = performance.now(), name = e => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.className;
  tap.click();
  const look = () => {
    all.forEach((e, i) => { if (!e.isConnected) return moved.add('gone: ' + name(e)); const r = e.getBoundingClientRect(); if (Math.abs(r.left - was[i][0]) + Math.abs(r.top - was[i][1]) + Math.abs(r.width - was[i][2]) > .6) moved.add('moved: ' + name(e)); });
    for (const a of document.getAnimations()) { const e = a.effect?.target; if (e && e.closest('#view') && !mine(e) && /transform|width|left|translate|scale/.test(a.transitionProperty || '')) moved.add(`${a.transitionProperty}${a.effect.pseudoElement || ''}: ${name(e)}`); }
    performance.now() - t0 < 600 ? requestAnimationFrame(look) : done([...moved]);
  };
  requestAnimationFrame(look);
}), [sel, but]);

test('Settings: flipping a switch, stepping a number or picking a side moves nothing else on the page', async ({ page }) => {
  await login(page, db(), 'A');
  await page.goto('/settings'); await expect(page.locator('.sg-h').first()).toBeVisible(); await page.waitForTimeout(1300);
  await page.evaluate(() => { for (const e of document.querySelectorAll('#view *')) e._was = true; });
  expect(await watch(page, '[data-act="d-toggle"][data-k="sound"]')).toEqual([]);
  expect(await watch(page, '[data-act="d-sounds"]')).toEqual([]);
  expect(await watch(page, '[data-act="d-step"][data-k="target"][data-d="1"]', '.stepper')).toEqual([]);
  expect(await watch(page, '[data-act="d-step"][data-k="rest"][data-d="15"]', '.stepper')).toEqual([]);
  /* all the same elements as before */
  expect(await page.evaluate(() => [...document.querySelectorAll('#view button, #view .seg')].filter(e => !e._was).length)).toBe(0);
  /* and it says what's true: a fresh visit shows the same page */
  const says = () => page.evaluate(() => [...document.querySelectorAll('#view .tgl, #view .stepper span, #view .seg .on')].map(e => e.getAttribute('aria-pressed') ?? e.textContent));
  const now = await says(); await page.waitForTimeout(500); await page.reload(); await expect(page.locator('.sg-h').first()).toBeVisible();
  await expect.poll(says).toEqual(now);
});

test('the tab you are on, tapped at the top of its page, does nothing', async ({ page }) => {
  await login(page, db(), 'A');
  const tab = page.locator('#nav [data-v="splits"]').first(); await tab.click(); await expect(page).toHaveURL(/\/splits$/); await page.waitForTimeout(2600);
  const depth = await page.evaluate(() => { for (const e of document.querySelectorAll('#view *')) e._was = true; return history.length; });
  await tab.click(); await page.waitForTimeout(120);
  expect(await page.evaluate(() => [[...document.querySelectorAll('#view *')].filter(e => !e._was).length, document.getAnimations().filter(a => a.playState === 'running' && a.animationName?.startsWith('rise')).length, history.length])).toEqual([0, 0, depth]);
});

test('logging a set leaves the other sets and exercises as they are', async ({ page }) => {
  const live = { id: crypto.randomUUID(), name: 'Push', started_at: new Date(Date.now() - 6e5).toISOString(), ended_at: null, items: [{ id: 'L1', exId: bench.id, sets: sets('q', 3, 80, 8) }, { id: 'L2', exId: row.id, sets: sets('r', 2, 60, 10) }] };
  await login(page, db([live]), 'A'); await page.goto('/session/' + live.id); await expect(page.locator('.lv-pan')).toBeVisible(); await page.waitForTimeout(1300);
  await page.evaluate(() => { for (const e of document.querySelectorAll('.lv-b, .lv-i, .lv-c, .lv-pan')) e._was = true; });
  await page.locator('.lv-pan .lv-go').click(); await expect(page.locator('[data-act="rest-cancel"]')).toBeVisible();
  await expect(page.locator('.lv-b[data-set="q1"]')).toHaveClass(/\bdone\b|\bok\b|\bon\b/);
  expect(await page.evaluate(() => [...document.querySelectorAll('.lv-b, .lv-i, .lv-c, .lv-pan')].filter(e => !e._was).length)).toBe(0);
});

test('a finger’s tick survives the page being drawn again under it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await login(page, db(), 'A'); await page.goto('/settings'); await page.waitForTimeout(900);
  /* the label the vibration library slips under a finger, in the button being tapped, stays until it takes it out itself */
  expect(await page.evaluate(() => { const b = document.querySelector('[data-act="d-toggle"][data-k="sound"]'), l = document.createElement('vibration-relay'); b.append(l); b.click(); const r = l.isConnected && l.parentNode === b; l.remove(); return r; })).toBe(true);
});
