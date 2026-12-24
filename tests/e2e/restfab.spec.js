/* The rest button (0.5.3; in the bar since 0.7.1): a round button in the session bar, just before Finish. A tap starts
   a rest of the usual length if none runs, whether or not ticking a set starts one, and pours out the rest card (the
   dial, the next set, −15/+15 and Skip); ✕, a tap elsewhere, Escape or a scroll put it back. Held, it offers a length
   for this rest. It belongs to a live session only, and stays with the bar while you scroll. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const touch = async page => {
  const cdp = await page.context().newCDPSession(page);
  const at = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return { down: (x, y) => at('touchStart', [{ x, y }]), up: () => at('touchEnd', []) };
};
const mid = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const startBench = async page => {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.ex .sugg');
  await page.waitForTimeout(1200);
};
const kept = page => page.evaluate(() => JSON.parse(localStorage.getItem('sg-rest') || 'null'));
const fab = page => page.locator('.rest-fab');
const pick = page => page.locator('.rest-pick');
const card = page => page.locator('.rest-card');
/* the liquid has settled: no pour or wobble still running on it */
const settled = loc => expect.poll(() => loc.evaluate(e => e.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length)).toBe(0);

test('a tap starts a rest of the usual length, even with ticking a set set not to, and shows it in the card; Skip stops it', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  Object.assign(fake.profiles[0], { rest_enabled: false, rest_seconds: 120 });
  await login(page, fake, 'A');
  await startBench(page);
  await expect(fab(page)).toBeVisible();
  await expect(fab(page)).toHaveAttribute('aria-label', 'Start a rest');
  /* the switch is off: ticking a set starts nothing */
  await page.locator('.ex .set:not(.wu) [data-act="done"]').first().click();
  await page.waitForTimeout(400);
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  /* the button does: the usual two minutes, lit, kept on the device like any rest, and the card pours out with it */
  await fab(page).click();
  await expect(page.locator('.tsum.rest')).toContainText(/02:00|01:59/);
  await expect(fab(page)).toHaveClass(/\bon\b/);
  await expect(fab(page)).toHaveAttribute('aria-label', 'Show the rest');
  expect(await kept(page)).toMatchObject({ len: 120000 });
  await expect(page.locator('#trest')).toBeVisible();
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('.rc-t')).toHaveText(/^(2:00|1:5\d)$/);
  /* the dial has only just begun: one or two of its marks are lit */
  const lit = await card(page).locator('.tk.on').count(); expect(lit).toBeGreaterThan(0); expect(lit).toBeLessThan(5);
  /* Skip in the card: stopped, and the card goes back into the button */
  await card(page).locator('[data-act="rest-skip"]').click();
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  await expect(card(page)).toHaveCount(0);
  await expect(fab(page)).not.toHaveClass(/\bon\b/);
  await expect(fab(page)).toHaveAttribute('aria-label', 'Start a rest');
  await expect(page.locator('#toast')).toContainText('Rest skipped');
  expect(await kept(page)).toBeNull();
  /* a rest that started from a tick lights it too, and skipping it from the bar puts it out */
  await page.goto('/settings'); await page.waitForTimeout(600);
  await page.locator('[data-act="d-toggle"][data-k="restOn"]').click();
  await page.goBack(); await page.waitForSelector('.s-top'); await page.waitForTimeout(600);
  await page.locator('.ex .set:not(.wu) [data-act="done"]').nth(1).click();
  await expect(page.locator('.tsum.rest')).toBeVisible();
  await expect(fab(page)).toHaveClass(/\bon\b/);
  await page.locator('.tsum.rest').click();
  await expect(fab(page)).not.toHaveClass(/\bon\b/);
});

test('held, it offers how long; letting go is not a tap, and the length picked is this rest\'s', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  const t = await touch(page);
  let [x, y] = await mid(fab(page));
  await t.down(x, y); await page.waitForTimeout(700);
  /* it opens while the finger is still down */
  await expect(pick(page)).toBeVisible();
  await t.up(); await page.waitForTimeout(300);
  await expect(pick(page)).toBeVisible();
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  await expect(pick(page).locator('.rp-h')).toHaveText(/rest for/i);
  const chips = pick(page).locator('[data-act="rest-pick"]');
  await expect(chips).toHaveText(['1:00', '1:30', '2:00', '2:30', '3:00', '5:00']);
  /* the usual length is the one marked */
  await expect(pick(page).locator('.chip.on')).toHaveText('1:30');
  /* above the button, inside the screen, as wide as the bar, once it has poured out and stopped wobbling */
  await settled(pick(page));
  const g = await page.evaluate(() => { const p = document.querySelector('.rest-pick').getBoundingClientRect(), f = document.querySelector('.rest-fab').getBoundingClientRect(), b = document.querySelector('.transport').getBoundingClientRect();
    return { above: p.bottom <= f.top, left: Math.round(p.left - b.left), width: Math.round(p.width - b.width), inside: p.left >= 0 && p.right <= innerWidth && p.top >= 0 }; });
  expect(g).toEqual({ above: true, left: 0, width: 0, inside: true });
  [x, y] = await mid(chips.filter({ hasText: '3:00' }));
  await t.down(x, y); await t.up();
  await expect(pick(page)).toHaveCount(0);
  await expect(page.locator('.tsum.rest')).toContainText(/03:00|02:59/);
  expect(await kept(page)).toMatchObject({ len: 180000 });
  /* only this rest: the usual length is as it was */
  expect(fake.profiles[0].rest_seconds).toBe(90);

  /* held while resting: it offers to change this one, and shows its length; a tap elsewhere closes it, changing nothing */
  [x, y] = await mid(fab(page));
  await t.down(x, y); await page.waitForTimeout(700); await t.up();
  await expect(pick(page).locator('.rp-h')).toHaveText(/make this rest/i);
  await expect(pick(page).locator('.chip.on')).toHaveText('3:00');
  [x, y] = await mid(page.locator('.s-meta span').first());
  await t.down(x, y); await t.up();
  await expect(pick(page)).toHaveCount(0);
  await expect(page.locator('.tsum.rest')).toBeVisible();
  expect(await kept(page)).toMatchObject({ len: 180000 });

  /* a finger that moves off (a scroll) is not a hold */
  [x, y] = await mid(fab(page));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 30 }] });
  await page.waitForTimeout(700);
  await expect(pick(page)).toHaveCount(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.tsum.rest')).toBeVisible();
});

test('on a computer, a right-click offers the lengths; Escape closes them and Tab and Enter pick one', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'a mouse and keyboard');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await fab(page).click({ button: 'right' });
  await expect(pick(page)).toBeVisible();
  await expect(pick(page).locator('.chip.on')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pick(page)).toHaveCount(0);
  await expect(fab(page)).toBeFocused();
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  await fab(page).click({ button: 'right' });
  await page.keyboard.press('Tab');
  await expect(pick(page).locator('[data-s="120"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pick(page)).toHaveCount(0);
  await expect(page.locator('.tsum.rest')).toContainText(/02:00|01:59/);
  await expect(fab(page)).toBeFocused();
  /* and Enter on the button itself is a tap: it shows the rest card; Escape puts it back, the rest still running */
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(fab(page)).toBeFocused();
  await expect(page.locator('.tsum.rest')).toBeVisible();
});

test('the rest card: a tap while resting shows the same rest; ✕, a tap elsewhere, Escape and a scroll put it back', async ({ page }, info) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  /* a session long enough to scroll */
  for (let i = 0; i < 8; i++) await page.locator('.ex [data-act="add-set"]').first().click();
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  await fab(page).click();
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toHaveAttribute('role', 'dialog');
  const rest = await kept(page);
  /* ✕ draws it back; the rest goes on */
  const min = card(page).locator('[data-act="rest-min"]');
  await expect(min).toHaveAttribute('aria-label', 'Minimise the rest timer');
  expect(await min.locator('path').first().getAttribute('d')).toBe('M6 6l12 12M18 6L6 18');
  await min.click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator('.tsum.rest')).toBeVisible();
  /* a tap while resting shows the same rest, not a new one */
  await page.waitForTimeout(1100);
  await fab(page).click();
  await expect(card(page)).toBeVisible();
  expect(await kept(page)).toEqual(rest);
  /* −15 and +15 change this rest (once it has poured out: the card drops .flow) */
  await expect(card(page)).not.toHaveClass(/\bflow\b/);
  await card(page).locator('[data-act="rest-add"][data-d="15"]').click();
  await expect.poll(async () => Math.round(((await kept(page)).end - rest.end) / 1000)).toBe(15);
  /* the dial's face runs on, unseen, under the three buttons: none of it takes their taps */
  expect(await card(page).locator('.rc-btns button').evaluateAll(bs => bs.every(b => { const r = b.getBoundingClientRect(); return [.12, .5, .88].every(x => [.12, .5, .88].every(y => b.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)) || (y !== .5 && x !== .5))); }))).toBe(true);
  /* a tap elsewhere */
  await page.locator('.s-meta span').first().click();
  await expect(card(page)).toHaveCount(0);
  /* Escape */
  await fab(page).click(); await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(fab(page)).toBeFocused();
  /* a scroll */
  if (info.project.name === 'phone') {
    await fab(page).click(); await expect(card(page)).toBeVisible();
    await page.evaluate(() => scrollBy(0, 120));
    await expect(card(page)).toHaveCount(0);
  }
  await expect(page.locator('.tsum.rest')).toBeVisible();
});

test('it stays with the bar while scrolling, and only a live session has it: not while linking sets, nor once finished', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the floating bar is a phone thing');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  /* a session long enough to scroll */
  for (let i = 0; i < 8; i++) await page.locator('.ex [data-act="add-set"]').first().click();
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
  const where = () => page.evaluate(() => [document.querySelector('.rest-fab'), document.querySelector('.transport')].map(el => Math.round(el.getBoundingClientRect().top)));
  const at = await where();
  const moved = await page.evaluate(async () => {
    const y = scrollY;
    for (let i = 0; i < 8; i++) { scrollBy(0, 40); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
    return scrollY - y;
  });
  /* the page scrolled under them; the button and the bar stayed where they were, on screen */
  expect(moved).toBeGreaterThan(100);
  expect(await where()).toEqual(at);
  await page.waitForTimeout(450);
  expect(await where()).toEqual(at);
  await expect(page.locator('body')).not.toHaveClass(/dock-away/);
  expect(await fab(page).evaluate(el => el.getBoundingClientRect().bottom < innerHeight)).toBe(true);

  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet .menu button', { hasText: 'Link sets' }).click();
  await expect(page.locator('[data-act="link-cancel"]')).toBeVisible();
  await expect(fab(page)).toHaveCount(0);
  await page.locator('[data-act="link-cancel"]').click();
  await expect(fab(page)).toBeVisible();

  await page.locator('.ex .set:not(.wu) [data-act="done"]').first().click();
  await page.click('[data-act="finish"]');
  await expect(page.locator('#sheet .fin-row')).toHaveCount(1);
  await expect(fab(page)).toHaveCount(0);
  await expect(pick(page)).toHaveCount(0);
});
