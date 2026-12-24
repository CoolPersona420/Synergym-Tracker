/* The rest in a live session's panel: it comes up by itself after a set (Settings: on or off, and how long), or from
   the timer button beside Log. Its ring counts down; tapped, or held, it offers another length for this rest. The rest
   ends by itself, or with Start. It belongs to a live session only. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { bars, go, logSet, pan, restLeft, startWith } from './live.js';

const touch = async page => {
  const cdp = await page.context().newCDPSession(page);
  const at = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return { down: (x, y) => at('touchStart', [{ x, y }]), move: (x, y) => at('touchMove', [{ x, y }]), up: () => at('touchEnd', []) };
};
const mid = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const kept = page => page.evaluate(() => JSON.parse(localStorage.getItem('sg-rest') || 'null'));
const fab = page => page.locator('.rest-fab'), ring = page => page.locator('.lv-ring'), picker = page => page.locator('.rest-pick');
/* the liquid has settled: no pour or wobble still running on it */
const settled = loc => expect.poll(() => loc.evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length)).toBe(0);
const start = async (page, profile) => { const fake = new FakeSupabase({ ...benchHistory(), profile }); await login(page, fake, 'A'); await startWith(page); return fake; };

test('with the timer off in Settings a tap still starts a rest of the usual length; Start ends it', async ({ page }) => {
  await start(page, { rest_enabled: false, rest_seconds: 120 });
  await expect(fab(page)).toHaveAttribute('aria-label', 'Start a rest');
  /* the switch is off: logging a set starts nothing */
  await logSet(page, 0); await page.waitForTimeout(400);
  await expect(ring(page)).toHaveCount(0); expect(await kept(page)).toBeNull();
  /* the button does: the usual two minutes, kept on the device like any rest */
  await fab(page).click();
  await expect(restLeft(page)).toHaveText(/^(2:00|1:5\d)$/);
  expect(await kept(page)).toMatchObject({ len: 120000 });
  /* the ring has only just begun: nearly all its marks are lit, and they go out as it runs */
  const lit = () => ring(page).locator('rect.on').count(); expect(await lit()).toBeGreaterThan(44);
  await expect.poll(lit, { timeout: 8000 }).toBeLessThan(47);
  await expect(go(page)).toHaveText('Start set 2'); await go(page).click();
  await expect(ring(page)).toHaveCount(0); expect(await kept(page)).toBeNull();
  await expect(go(page)).toHaveText('Log set 2');
});

test('looking at another set while resting: the time left stands beside it, and a tap goes back to the same rest', async ({ page }) => {
  await start(page); await logSet(page, 0); await expect(restLeft(page)).toHaveText(/^1:(30|29)$/); const rest = await kept(page);
  await bars(page).nth(2).click();
  await expect(fab(page)).toHaveAttribute('aria-label', 'Show the rest');
  await expect(fab(page)).toHaveText(/^1:\d\d$/); await expect(go(page)).toHaveText('Log set 3');
  await fab(page).click();
  await expect(ring(page)).toBeVisible(); expect(await kept(page)).toEqual(rest);
  /* −15 and +15 change this rest */
  await page.locator('[data-act="rest-add"][data-d="15"]').click();
  await expect.poll(async () => Math.round(((await kept(page)).end - rest.end) / 1000)).toBe(15);
});

test('held, the button offers how long; letting go is not a tap, and the length picked is this rest\'s', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = await start(page, { rest_enabled: false });
  const t = await touch(page); let [x, y] = await mid(fab(page));
  await t.down(x, y); await page.waitForTimeout(700);
  /* it opens while the finger is still down */
  await expect(picker(page)).toBeVisible();
  await t.up(); await page.waitForTimeout(300);
  await expect(picker(page)).toBeVisible(); await expect(ring(page)).toHaveCount(0);
  await expect(picker(page).locator('.rp-h')).toHaveText(/rest for/i);
  const chips = picker(page).locator('[data-act="rest-pick"]');
  await expect(chips).toHaveText(['1:00', '1:30', '2:00', '2:30', '3:00', '5:00']);
  /* the usual length is the one marked */
  await expect(picker(page).locator('.chip.on')).toHaveText('1:30');
  /* above the button, on the screen and within the panel's width, once it has poured out and stopped wobbling */
  await settled(picker(page));
  const g = await page.evaluate(() => { const [p, f, b] = ['.rest-pick', '.rest-fab', '.lv-pan'].map(q => document.querySelector(q).getBoundingClientRect());
    return { above: p.bottom <= f.top, within: p.left >= b.left && p.right <= b.right && p.top >= 0 }; });
  expect(g).toEqual({ above: true, within: true });
  [x, y] = await mid(chips.filter({ hasText: '3:00' }));
  await t.down(x, y); await t.up();
  await expect(picker(page)).toHaveCount(0);
  await expect(restLeft(page)).toHaveText(/^(3:00|2:59)$/);
  expect(await kept(page)).toMatchObject({ len: 180000 });
  /* only this rest: the usual length is as it was */
  expect(fake.profiles[0].rest_seconds).toBe(90);

  /* the ring, tapped: it offers to change this one, and shows its length; a tap elsewhere closes it, changing nothing */
  await page.waitForTimeout(400); [x, y] = await mid(ring(page));
  await t.down(x, y); await t.up();
  await expect(picker(page).locator('.rp-h')).toHaveText(/make this rest/i);
  await expect(picker(page).locator('.chip.on')).toHaveText('3:00');
  [x, y] = await mid(page.locator('#lv-cnt'));
  await t.down(x, y); await t.up();
  await expect(picker(page)).toHaveCount(0);
  await expect(ring(page)).toBeVisible(); expect(await kept(page)).toMatchObject({ len: 180000 });
});

test('a finger that moves off the button is not a hold', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  await start(page, { rest_enabled: false });
  const t = await touch(page), [x, y] = await mid(fab(page));
  await t.down(x, y); await t.move(x, y - 30); await page.waitForTimeout(700);
  await expect(picker(page)).toHaveCount(0);
  await t.up(); await expect(ring(page)).toHaveCount(0);
});

test('on a computer, a right-click offers the lengths; Escape closes them and Tab and Enter pick one', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'a mouse and keyboard');
  await start(page, { rest_enabled: false });
  await fab(page).click({ button: 'right' });
  await expect(picker(page)).toBeVisible();
  await expect(picker(page).locator('.chip.on')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker(page)).toHaveCount(0);
  await expect(fab(page)).toBeFocused(); await expect(ring(page)).toHaveCount(0);
  await fab(page).click({ button: 'right' });
  await page.keyboard.press('Tab');
  await expect(picker(page).locator('[data-s="120"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(picker(page)).toHaveCount(0);
  await expect(restLeft(page)).toHaveText(/^(2:00|1:59)$/);
  await expect(ring(page)).toBeFocused();
  /* and Enter on the ring is a tap: its lengths; Escape puts them back, the rest still running */
  await page.keyboard.press('Enter');
  await expect(picker(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(picker(page)).toHaveCount(0); await expect(ring(page)).toBeFocused();
});

test('only a live session has it: not while linking sets, nor once finished', async ({ page }) => {
  await start(page); await logSet(page, 0); await expect(ring(page)).toBeVisible();
  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet .menu button', { hasText: 'Link sets' }).click();
  await expect(page.locator('[data-act="link-cancel"]')).toBeVisible();
  await expect(pan(page)).toHaveCount(0);
  await page.locator('[data-act="link-cancel"]').click();
  await expect(ring(page)).toBeVisible();
  await page.click('[data-act="finish"]');
  await expect(page.locator('#sheet .fin-row')).toHaveCount(1);
  await expect(pan(page)).toHaveCount(0); await expect(picker(page)).toHaveCount(0); expect(await kept(page)).toBeNull();
});
