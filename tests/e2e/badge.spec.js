// @ts-check
/* The consistency badge (src/lib/tier.js, src/ui/badge.js) on Home, the Consistency tile and its page; the sheet
   that marks a new tier; and Home's greeting line, made from the user's own numbers (src/lib/greeting.js) */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const tab = (page, v) => page.locator(`#nav .nav-i[data-v="${v}"]`);
const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
/* `weeks` full weeks at `per` sessions a week, ending last week */
function history(weeks, per = 3) {
  const out = [], mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let w = 1; w <= weeks; w++) for (let k = 0; k < per; k++) {
    const t = new Date(mon); t.setDate(t.getDate() - 7 * w + k * 2);
    out.push({ id: crypto.randomUUID(), name: 'Push', started_at: t.toISOString(), ended_at: new Date(+t + 3e6).toISOString(), items: [{ id: `i${w}${k}`, exId: ex.id, sets: [{ id: `s${w}${k}`, w: 80, r: 8, done: true }] }] });
  }
  return out;
}
const openHome = async page => { await tab(page, 'history').click(); await expect(page.locator('.h1')).toHaveText(/Logbook/i); await tab(page, 'today').click(); await expect(page.locator('.hero')).toBeVisible(); };

test('the badge shows the tier on Home, the Consistency tile and its page', async ({ page }) => {
  /* ten weeks on target: score 100 over 8 weeks, Tier V */
  await login(page, new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } }), 'A');
  const hb = page.locator('.hero-tier');
  await expect(hb).toHaveAttribute('aria-label', /Tier V\b/);
  await expect(hb.locator('svg.badge-art')).toHaveClass(/\bt5\b/);
  await expect(hb.locator('.bd-seal')).toHaveCount(1);
  await expect(page.locator('[data-w="consistency"] .badge-art')).toHaveCount(1);
  /* the badge opens Consistency, where the tier, what's next and all six tiers are shown */
  await hb.click();
  await expect(page).toHaveURL(/\/w\/consistency$/);
  const card = page.locator('.tier-card');
  await expect(card.locator('.tier-n')).toHaveText(/Tier V$/i);
  await expect(card.locator('.tier-s').first()).toContainText('Score 100 over 8 weeks');
  await expect(card.locator('.tier-x')).toContainText(/Tier VI in \d+ weeks on target/);
  await expect(card.locator('.tier-list li')).toHaveCount(6);
  await expect(card.locator('.tier-list li.now')).toContainText('Tier V');
  await expect(card.locator('.tier-list li.ahead')).toHaveCount(1);
  await expect(card.locator('.tier-art svg')).toHaveAttribute('aria-label', 'Consistency badge: Tier V');
});

test('missed weeks bring the badge down, and the best tier stays on record', async ({ page }) => {
  /* ten weeks on target, then the last three missed: score 62.5, III */
  const sessions = history(13).filter(s => Date.now() - Date.parse(s.started_at) > 22 * 864e5);
  await login(page, new FakeSupabase({ exercises: [ex], sessions, profile: { display_name: 'Alex' } }), 'A');
  await page.goto('/w/consistency');
  const card = page.locator('.tier-card');
  await expect(card.locator('.tier-n')).toHaveText(/Tier III$/i);
  await expect(card).toContainText('Best: Tier V');
  await expect(card.locator('.tier-list li .badge:not(.acc)')).toHaveText('best');
});

test('nothing logged: no badge on Home, and the page says how to start', async ({ page }) => {
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  await expect(page.locator('.hero')).toBeVisible();
  await expect(page.locator('.hero-tier')).toHaveCount(0);
  await page.goto('/w/consistency');
  await expect(page.locator('.tier-card')).toContainText('No tier yet');
});

test('a new tier is marked once, with the badge drawing itself; a first look or a lost tier is not', async ({ page }) => {
  const fake = new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } });
  /* last seen here at Tier III */
  await page.addInitScript(uid => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sg-tier:' + uid, '2'); sessionStorage.setItem('seeded', '1'); } }, fake.uid);
  await login(page, fake, 'A');
  const sheet = page.locator('#sheet .tier-up');
  await expect(sheet).toBeVisible({ timeout: 8000 });
  await expect(sheet.locator('.tu-t')).toHaveText(/Tier V/i);
  await expect(sheet.locator('svg.badge-art.draw')).toHaveCount(1);
  expect(await sheet.locator('.bd-draw').evaluate(el => getComputedStyle(el).animationName)).toBe('bd-draw');
  await sheet.locator('[data-act="close"]').last().click();
  await expect(sheet).toBeHidden();
  expect(await page.evaluate(uid => localStorage.getItem('sg-tier:' + uid), fake.uid)).toBe('4');
  /* once only */
  await openHome(page); await page.waitForTimeout(1200);
  await expect(page.locator('#sheet .tier-up')).toHaveCount(0);
  /* a tier lost is remembered quietly */
  await page.evaluate(uid => localStorage.setItem('sg-tier:' + uid, '5'), fake.uid);
  await openHome(page); await page.waitForTimeout(1200);
  await expect(page.locator('#sheet .tier-up')).toHaveCount(0);
  expect(await page.evaluate(uid => localStorage.getItem('sg-tier:' + uid), fake.uid)).toBe('4');
});

test('on a first look the tier is only remembered; with Reduce Motion the badge is drawn whole', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const fake = new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } });
  await login(page, fake, 'A');
  await expect(page.locator('.hero-tier')).toBeVisible(); await page.waitForTimeout(1500);
  await expect(page.locator('#sheet .tier-up')).toHaveCount(0);
  expect(await page.evaluate(uid => localStorage.getItem('sg-tier:' + uid), fake.uid)).toBe('4');
  await page.evaluate(uid => localStorage.setItem('sg-tier:' + uid, '3'), fake.uid);
  await openHome(page);
  const sheet = page.locator('#sheet .tier-up');
  await expect(sheet).toBeVisible({ timeout: 8000 });
  expect(await sheet.locator('.bd-draw').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  expect(await sheet.locator('.bd-draw').evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/);
});

test('Home’s second line is made for you, fits one line, and changes as Home opens', async ({ page }) => {
  const split = { id: crypto.randomUUID(), name: 'Push only', days: [{ id: 'd0', type: 'Push', rest: false, same: false, exercises: [{ id: 'e0', exId: ex.id, name: 'Bench Press', muscle: 'Chest', kind: 'w', sets: 3, reps: '6-8' }] }] };
  const sessions = history(4).map(s => ({ ...s, split_id: split.id, split_day: 0 }));
  await login(page, new FakeSupabase({ exercises: [ex], sessions, splits: [split], profile: { display_name: 'Alex', goal: 'strength', experience: 'beginner' } }), 'A');
  const em = page.locator('.hero .display em').first(), seen = new Set();
  for (let i = 0; i < 14; i++) {
    const t = (await em.innerText()).trim();
    seen.add(t.toLowerCase());
    /* one line: every word on the same line (the words are set apart, .w, so their tops say where they sit) */
    const fit = await em.evaluate(el => { const ws = [...el.querySelectorAll('.w')]; return ws.length ? new Set(ws.map(w => Math.round(w.getBoundingClientRect().top))).size === 1 : el.getClientRects().length === 1; });
    expect(fit, `"${t}" fits one line`).toBe(true);
    await openHome(page);
  }
  expect(seen.size).toBeGreaterThan(3);
  /* never the old plain "Push today.", and some lines are the user's own: last time's set, or their place in the week */
  expect(seen.has('push today.')).toBe(false);
  expect([...seen].some(t => /beat 80×8\.|session \d of 3\.|chase the pr\.|add a little more\.|form first\.|learn it\. own it\./.test(t))).toBe(true);
});
