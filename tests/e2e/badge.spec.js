// @ts-check
/* The consistency badge (src/lib/tier.js, src/ui/badge.js) on Home, the Consistency tile and its page, and
   the sheet that marks a change of tier; and Home's greeting line, made from the user's own numbers (src/lib/greeting.js) */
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

test('the badge shows the tier on Home, and opens Consistency with the tier first', async ({ page }) => {
  /* ten weeks on target: score 100 over 8 weeks, Tier V */
  await login(page, new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } }), 'A');
  const hb = page.locator('.hero-tier');
  await expect(hb).toHaveAttribute('aria-label', /Tier V\b/);
  await expect(hb.locator('svg.badge-art')).toHaveClass(/\bt5\b/);
  await expect(page.locator('[data-w="consistency"] .wi-k')).toContainText('Tier V');
  /* straight to the page, with no panel in between: the emblem, where it stands, what the next takes, all six, how it works */
  await hb.click();
  await expect(page).toHaveURL(/\/w\/consistency$/);
  await expect(page.locator('#sheet')).toBeHidden();
  const card = page.locator('.tier-card');
  await expect(card).toBeInViewport();
  expect(await card.evaluate(el => el === el.parentElement.firstElementChild)).toBe(true);
  await expect(card.locator('.tp-n')).toHaveText('Tier V');
  await expect(card.locator('.tp-s')).toContainText('Score 100 over 8 weeks');
  await expect(card.locator('.tp-s')).toContainText(/Tier VI in \d+ weeks on target/);
  await expect(card.locator('.tp-lad button')).toHaveCount(6);
  await expect(card.locator('.tp-lad button.ahead')).toHaveCount(1);
  await expect(card.locator('.tp-lad [aria-pressed="true"]')).toHaveAttribute('aria-label', 'Tier V, yours');
  await expect(card.locator('.tier-how li')).toHaveCount(3);
  await expect(card.locator('.tier-how')).toContainText('3 sessions a week');
  /* tiers are numbers, never named or called a rank */
  await expect(card).not.toContainText(/rank/i);
  /* the emblem comes together, then stays alive; the six under it are still */
  await expect(card.locator('.tp-big .medal.t5')).toHaveCount(1);
  await expect(card.locator('.tp-big .medal.t5.live')).toHaveCount(1, { timeout: 6000 });
  await expect(card.locator('.tp-lad .live')).toHaveCount(0);
  /* and back to Home */
  await page.locator('[data-act="w-close"]').click();
  await expect(hb).toBeVisible();
});

test('on Consistency an arrow stands over your tier, and only yours; the others can be looked at, and change nothing', async ({ page }) => {
  const fake = new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } });
  await login(page, fake, 'A');
  await page.locator('.hero-tier').click();
  const card = page.locator('.tier-card'), arrow = i => card.locator('.tp-lad button').nth(i).evaluate(el => getComputedStyle(el, '::before').content !== 'none');
  const arrows = async () => { const r = []; for (let i = 0; i < 6; i++) if (await arrow(i)) r.push(i); return r; };
  await expect(card.locator('.tp-lad .mine')).toHaveAttribute('data-t', '4');
  expect(await arrows()).toEqual([4]);
  /* the arrow stands clear over the emblem, inside the card */
  const [a, c] = await card.evaluate(el => { const b = el.querySelector('.mine').getBoundingClientRect(), s = el.querySelector('.tp-s').getBoundingClientRect(); return [b.top - s.bottom, el.getBoundingClientRect().right - b.right]; });
  expect(a).toBeGreaterThan(10); expect(c).toBeGreaterThan(0);
  await expect(card.locator('.tp-play')).toHaveCount(0);
  await card.locator('.tp-lad [data-t="5"]').click();
  await expect(card.locator('.tp-n')).toHaveText('Tier VI');
  await expect(card.locator('.tp-s')).toContainText('to earn it');
  expect(await arrows()).toEqual([4]);
  await card.locator('.tp-lad [data-t="2"]').click();
  await expect(card.locator('.tp-n')).toHaveText('Tier III');
  await expect(card.locator('.tp-s')).toContainText('past this one');
  /* the page drawn again (another range) keeps the one looked at, whole at once */
  await page.locator('.wf-opts [data-act="w-opt"]:not(.on)').first().click();
  await expect(card.locator('.tp-n')).toHaveText('Tier III');
  await expect(card.locator('.tp-big .medal.t3.live')).toHaveCount(1);
  const kept = await page.evaluate(() => localStorage.getItem('sg-open'));
  expect(kept).toMatch(/^4\|/);
  expect(await arrows()).toEqual([4]);
  /* opened again, it's back on yours */
  await page.locator('[data-act="w-close"]').click();
  await expect(page.locator('.hero-tier svg.badge-art')).toHaveClass(/\bt5\b/);
  await page.locator('.hero-tier').click();
  await expect(card.locator('.tp-n')).toHaveText('Tier V');
  expect(await page.evaluate(() => localStorage.getItem('sg-open'))).toBe(kept);
});

test('missed weeks bring the badge down, and the best tier stays on record', async ({ page }) => {
  /* ten weeks on target, then the last three missed: score 62.5, III. Cut at the start of the week three weeks back,
     not by age, so it holds on any day of the week (by age, that week's Friday was still in on a Saturday) */
  const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const sessions = history(13).filter(s => Date.parse(s.started_at) < +mon - 22.5 * 864e5);
  await login(page, new FakeSupabase({ exercises: [ex], sessions, profile: { display_name: 'Alex' } }), 'A');
  await page.goto('/w/consistency');
  const card = page.locator('.tier-card');
  await expect(card.locator('.tp-n')).toHaveText('Tier III');
  await expect(card).toContainText('Best: Tier V');
});

test('nothing logged: no badge on Home, and the page says how to start', async ({ page }) => {
  await login(page, new FakeSupabase({ profile: { display_name: 'Alex' } }), 'A');
  await expect(page.locator('.hero')).toBeVisible();
  await expect(page.locator('.hero-tier')).toHaveCount(0);
  await page.goto('/w/consistency');
  await expect(page.locator('.tier-card')).toContainText('No tier yet');
  /* the note and the tiers are there before the first session too, none of them reached */
  await expect(page.locator('.tier-card .tier-how')).toBeVisible();
  await expect(page.locator('.tier-card .tp-lad button.ahead')).toHaveCount(6);
  await expect(page.locator('.tier-card .tp-lad .mine')).toHaveCount(0);
});

test('a new tier is marked once, the old badge turning into the new; a drop is marked too, quietly', async ({ page }) => {
  const fake = new FakeSupabase({ exercises: [ex], sessions: history(10), profile: { display_name: 'Alex' } });
  const seen = () => page.evaluate(uid => localStorage.getItem('sg-tier:' + uid), fake.uid);
  /* last seen here at Tier III */
  await page.addInitScript(uid => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sg-tier:' + uid, '2'); sessionStorage.setItem('seeded', '1'); } }, fake.uid);
  await login(page, fake, 'A');
  const sheet = page.locator('#sheet .tier-up');
  await expect(sheet).toBeVisible({ timeout: 8000 });
  await expect(sheet.locator('.tu-t')).toHaveText(/Tier V/i);
  await expect(sheet.locator('.tu-t .sr')).toHaveText(/Up to/);
  /* the old emblem gives way (as it was) and the new one comes together */
  await expect(sheet.locator('.md-was')).toHaveCount(1);
  await expect(sheet.locator('.medal.t5')).toHaveCount(1);
  await expect(sheet.locator('.md-was')).toHaveCount(0, { timeout: 5000 });
  await expect.poll(() => sheet.locator('.md-wolf').first().evaluate(el => +getComputedStyle(el).opacity)).toBe(1);
  await sheet.locator('[data-act="close"]').last().click();
  await expect(sheet).toBeHidden();
  expect(await seen()).toBe('4');
  /* once only */
  await openHome(page); await page.waitForTimeout(1200);
  await expect(page.locator('#sheet .tier-up')).toHaveCount(0);
  /* down: from VI to V, with no fuss */
  await page.evaluate(uid => localStorage.setItem('sg-tier:' + uid, '5'), fake.uid);
  await openHome(page);
  await expect(sheet).toBeVisible({ timeout: 8000 });
  await expect(sheet).toHaveClass(/\bdown\b/);
  await expect(sheet.locator('.tu-t .sr')).toHaveText(/Down to/);
  await expect(sheet.locator('.tu-s')).toHaveText('Down from Tier VI. It comes back the way it came.');
  await expect(sheet.locator('button.solid')).toHaveText('Back to it');
  await sheet.locator('[data-act="close"]').last().click();
  await expect(sheet).toBeHidden();
  expect(await seen()).toBe('4');
  await openHome(page); await page.waitForTimeout(1200);
  await expect(page.locator('#sheet .tier-up')).toHaveCount(0);
});

test('on a first look the tier is only remembered; with Reduce Motion the new badge is shown still', async ({ page }) => {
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
  /* no old badge; the new one whole, eyes open, nothing moving */
  await expect(sheet.locator('.md-was')).toHaveCount(0);
  await expect(sheet.locator('.medal.t5')).toHaveCount(1);
  const still = l => l.evaluate(el => [el, ...el.querySelectorAll('*')].filter(e => e.getAnimations().length).length);
  expect(await still(sheet.locator('.tp-big'))).toBe(0);
  for (const sel of ['.md-wolf', '.md-eyes']) expect(await sheet.locator(sel).first().evaluate(el => getComputedStyle(el).opacity), sel).toBe('1');
  /* nor does the one on Consistency */
  await sheet.locator('[data-act="close"]').last().click(); await expect(page.locator('#sheet')).toBeHidden();
  await page.locator('.hero-tier').click();
  await expect(page.locator('.tier-card .medal.t5')).toHaveCount(1);
  expect(await still(page.locator('.tier-card .tp-big'))).toBe(0);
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

test('the badge on Home rests while the page scrolls and while it is out of sight, then goes on', async ({ page }) => {
  await page.addInitScript(() => { for (const k of ['hardwareConcurrency', 'deviceMemory']) Object.defineProperty(navigator, k, { get: () => 8 }); });
  await login(page, new FakeSupabase({ exercises: [ex], sessions: history(40), profile: { display_name: 'Alex' } }), 'A');
  await expect(page.locator('.hero-tier svg.badge-art.t6.live')).toBeVisible();
  const states = () => page.evaluate(() => [...new Set(document.querySelector('#view .badge-art.live').getAnimations({ subtree: true }).filter(a => a.animationName).map(a => a.playState))].join());
  await expect.poll(states).toBe('running');
  await page.setViewportSize({ width: 390, height: 500 });
  await page.evaluate(() => scrollTo(0, 400)); await expect.poll(states).toBe('paused');
  await page.waitForTimeout(400); expect(await states(), 'still out of sight').toBe('paused');
  await page.evaluate(() => scrollTo(0, 0)); await expect.poll(states).toBe('running');
});
