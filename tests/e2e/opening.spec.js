/* Opening the app (src/ui/opening.js): on a phone, the emblem of the tier you've earned comes together and lands as Home's
   badge. In full the first time in a day, a short one after that; a tap skips it; never with Reduce Motion or on a
   computer. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';

const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
/* ten weeks on target: Tier V */
function strong() {
  const out = [], mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let w = 1; w <= 10; w++) for (let k = 0; k < 3; k++) {
    const t = new Date(mon); t.setDate(t.getDate() - 7 * w + k * 2);
    out.push({ id: crypto.randomUUID(), name: 'Push', started_at: t.toISOString(), ended_at: new Date(+t + 3e6).toISOString(), items: [{ id: `i${w}${k}`, exId: ex.id, sets: [{ id: `s${w}${k}`, w: 80, r: 8, done: true }] }] });
  }
  return new FakeSupabase({ exercises: [ex], sessions: out, profile: { display_name: 'Alex' } });
}
/* what the opening looked like in this load, noted as it was put up: its classes and whether it named the tier */
const watch = page => page.addInitScript(() => {
  window.__op = null;
  new MutationObserver(() => { const o = document.getElementById('opening'); if (o && !window.__op && o.querySelector('.medal')) window.__op = { cls: o.className, medal: o.querySelector('.medal').className, tier: o.querySelector('.op-tier')?.textContent || '', parts: [...o.children].map(e => e.className).join() }; }).observe(document, { childList: true, subtree: true });
});
const seen = page => page.evaluate(() => window.__op);
const gone = page => expect(page.locator('#opening')).toHaveCount(0, { timeout: 8000 });

test('phone: your tier’s opening in full once a day, then the short one; both leave Home whole', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await watch(page);
  await login(page, strong(), 'A'); await gone(page);
  await expect(page.locator('.hero-tier')).toBeVisible();
  /* the next day */
  await page.evaluate(() => localStorage.setItem('sg-open', '4|the day before'));
  await page.reload(); await expect.poll(() => seen(page)).not.toBeNull();
  expect(await seen(page)).toEqual({ cls: 'lit t5', medal: 'medal t5', tier: 'Tier V', parts: 'op-bg,op-x op-fly,op-word,op-tier' });
  await gone(page);
  await expect(page.locator('.hero-tier svg.badge-art')).toBeVisible();
  expect(await page.locator('.hero-tier svg.badge-art').evaluate(e => getComputedStyle(e).opacity)).toBe('1');
  await expect.poll(() => page.locator('#nav .nav-train .ring').evaluate(e => getComputedStyle(e).opacity + getComputedStyle(e).transform)).toBe('1none');
  /* later the same day */
  await page.reload(); await expect.poll(() => seen(page)).not.toBeNull();
  expect((await seen(page)).cls).not.toContain('lit');
  await gone(page);
  await page.locator('#nav [data-v="history"]').click(); await expect(page).toHaveURL(/\/history$/);
});

test('phone: a tap skips it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await login(page, strong(), 'A'); await gone(page); await expect(page.locator('.hero-tier')).toBeVisible();
  const time = async tap => {
    await page.evaluate(() => localStorage.setItem('sg-open', '4|the day before')); await page.reload();
    await page.waitForFunction(() => document.querySelector('#opening .medal') && document.querySelector('.hero-tier'));
    const t = Date.now(); if (tap) await page.touchscreen.tap(200, 700); await gone(page); return Date.now() - t;
  };
  const whole = await time(false), cut = await time(true);
  expect(cut).toBeLessThan(whole);
  await expect(page.locator('#sheet')).toBeHidden(); await expect(page).toHaveURL(/\/$/);
});

test('no opening with Reduce Motion, nor on a computer', async ({ page }, info) => {
  if (info.project.name === 'phone') await page.emulateMedia({ reducedMotion: 'reduce' });
  await watch(page);
  await login(page, strong(), 'A'); await expect(page.locator('.hero-tier')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('sg-open', '4|the day before'));
  await page.reload(); await expect(page.locator('.hero-tier')).toBeVisible();
  expect(await seen(page)).toBeNull();
  await expect(page.locator('#opening:visible')).toHaveCount(0);
});

test('phone: signed out, it is only the wolf, and the sign-in form follows', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phones only');
  await watch(page);
  await page.route(/\.supabase\.co\//, r => r.abort());
  await page.goto('/'); await expect.poll(() => seen(page)).not.toBeNull();
  expect((await seen(page)).tier).toBe('');
  await gone(page); await expect(page.locator('#f-auth')).toBeVisible();
});
