/* Feel (0.5.3): weight and reps you can dial, switches you can drag, steppers you can hold, the rest knob, a set tick
   that shows before anything else, and the sounds. Gestures are real touches (through the browser's own input), so
   the page's scrolling gets its say, as on a phone. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const touch = async page => {
  const cdp = await page.context().newCDPSession(page);
  const at = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return {
    down: (x, y) => at('touchStart', [{ x, y }]),
    move: (x, y) => at('touchMove', [{ x, y }]),
    up: () => at('touchEnd', []),
    /* slide from (x, y) by (dx, dy) at a steady pace, then rest a moment before letting go (no flick) */
    async slide(x, y, dx, dy = 0, steps = 12) {
      await at('touchStart', [{ x, y }]);
      for (let i = 1; i <= steps; i++) { await at('touchMove', [{ x: x + dx * i / steps, y: y + dy * i / steps }]); await page.waitForTimeout(16); }
      await page.waitForTimeout(150);
      await at('touchEnd', []);
    }
  };
};
const mid = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const startBench = async page => {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.ex .sugg');
  /* the new exercise has finished scrolling into view */
  await page.waitForTimeout(1200);
};
const live = fake => fake.sessions.find(s => !s.ended_at);

test('weight and reps: slide sideways to dial, tap to type; it saves, has no top, and reps stop at one', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  const t = await touch(page);
  const w = page.locator('.ex .set:not(.wu) input[data-f="w"]').first(), r = page.locator('.ex .set:not(.wu) input[data-f="r"]').first();
  await w.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await expect(w).toHaveValue(''); await expect(w).toHaveAttribute('placeholder', '80');

  /* left is more: once it's clearly sideways (8 px), 15 px a step of 2.5 kg from there, starting at the number it
     suggests. The ruler shows while dialling, and the field is not opened for typing */
  let [x, y] = await mid(w);
  await t.down(x, y);
  await t.move(x - 10, y); await page.waitForTimeout(16);
  await expect(w).toHaveValue('80');
  for (let i = 1; i <= 7; i++) { await t.move(x - 10 - i * 15 - (i === 7 ? 2 : 0), y); await page.waitForTimeout(16); }
  await expect(page.locator('.dial-tape.on')).toBeVisible();
  await expect(page.locator('.dial-tape .dt-v')).toHaveText('97.5 kg');
  await expect(w).toHaveValue('97.5');
  await page.waitForTimeout(150); await t.up();
  await expect(page.locator('.dial-tape.on')).toHaveCount(0);
  expect(await w.evaluate(el => document.activeElement === el)).toBe(false);
  await expect.poll(() => live(fake)?.items[0].sets[0].w).toBe(97.5);

  /* up and down is the page's scroll: the number stays */
  [x, y] = await mid(w);
  await t.slide(x, y, 3, -60);
  await page.waitForTimeout(300);
  await expect(w).toHaveValue('97.5');

  /* a tap still types */
  [x, y] = await mid(w);
  await w.tap();
  expect(await w.evaluate(el => document.activeElement === el)).toBe(true);
  await page.evaluate(() => document.activeElement.blur());

  /* no top: a typed 500 dials on up */
  await w.fill('500'); await page.evaluate(() => document.activeElement.blur());
  [x, y] = await mid(w);
  await t.slide(x, y, -8 - 4 * 15 - 2, 0, 10);
  await expect(w).toHaveValue('510');
  await expect.poll(() => live(fake)?.items[0].sets[0].w).toBe(510);

  /* reps: right is fewer, 22 px a rep, and one is the bottom, however far it goes */
  await r.fill('3'); await page.evaluate(() => document.activeElement.blur());
  [x, y] = await mid(r);
  await t.slide(x, y, 150, 0, 15);
  await expect(r).toHaveValue('1');
  await expect.poll(() => live(fake)?.items[0].sets[0].r).toBe(1);
});

test('a set tick shows the moment it is tapped; the rest of the page follows a frame later', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startBench(page);
  const now = await page.evaluate(() => {
    const b = document.querySelector('.ex .set:not(.wu) [data-act="done"]'); b.click();
    return { done: b.closest('.set').classList.contains('done'), pressed: b.getAttribute('aria-pressed'), rest: !!document.querySelector('.tsum.rest') };
  });
  expect(now).toEqual({ done: true, pressed: 'true', rest: false });
  await expect(page.locator('.tsum.rest')).toBeVisible();
  await expect(page.locator('.ex .set:not(.wu)').first()).toHaveClass(/done/);
});

test('the rest timer: it survives a reload, the knob turns it, held at zero it waits for the finger, and skip ends it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await page.locator('.ex .set:not(.wu) [data-act="done"]').first().click();
  const bar = page.locator('.tsum.rest');
  await expect(bar).toBeVisible();
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('sg-rest')))).toMatchObject({ len: 90000 });

  /* the app closed and opened mid-rest: it carries on */
  await page.reload();
  await expect(page.locator('.tsum.rest')).toBeVisible();
  await expect(page.locator('.tsum.rest')).toContainText(/01:2\d|01:30/);

  /* tap the time: the knob, at what's left */
  await page.locator('.tsum.rest').click();
  const k = page.locator('#sheet .knob');
  await expect(k).toBeVisible();
  const v0 = +(await k.getAttribute('aria-valuenow'));
  expect(v0).toBeGreaterThan(70); expect(v0).toBeLessThanOrEqual(90);
  /* a click is 15 seconds, and the bar follows */
  await k.focus(); await page.keyboard.press('ArrowRight');
  await expect.poll(async () => +(await k.getAttribute('aria-valuenow'))).toBeGreaterThan(v0 + 10);
  await expect(page.locator('.tsum.rest')).toContainText(/01:[34]\d/);

  /* turned down to nothing and held there: no "go" yet, the sheet stays; let go and the rest ends */
  await page.waitForTimeout(400);
  const t = await touch(page), b = await k.boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, R = b.width * .38;
  await t.down(cx, cy - R);
  for (let i = 1; i <= 24; i++) { const a = -Math.PI * .75 * i / 24; await t.move(cx + R * Math.sin(a), cy - R * Math.cos(a)); await page.waitForTimeout(16); }
  await expect(k).toHaveAttribute('aria-valuenow', '0');
  await page.waitForTimeout(2600);
  await expect(page.locator('#sheet')).toBeVisible();
  await t.up();
  await expect(page.locator('#sheet')).toBeHidden({ timeout: 5000 });
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();

  /* the next set: skip it from the sheet */
  await page.locator('.ex .set:not(.wu) [data-act="done"]').nth(1).click();
  await expect(page.locator('.tsum.rest')).toBeVisible();
  await page.locator('.tsum.rest').click();
  await page.click('[data-act="rest-skip"]');
  await expect(page.locator('.tsum.rest')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();
});

test('hold −15 / +15 and the Settings steppers to keep going; let go and it stops', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await page.locator('.ex .set:not(.wu) [data-act="done"]').first().click();
  await expect(page.locator('.tsum.rest')).toBeVisible();
  const t = await touch(page);
  /* about 1.5 s on +15: it repeats, quicker as it goes (well over one step), and the release adds nothing more */
  let [x, y] = await mid(page.locator('[data-act="rest-add"][data-d="15"]'));
  await t.down(x, y); await page.waitForTimeout(1500); await t.up();
  const left = async () => { const [m, s] = (await page.locator('.tsum.rest').textContent()).match(/(\d+):(\d+)/).slice(1); return +m * 60 + +s; };
  const a = await left();
  expect(a).toBeGreaterThan(90 + 45);
  await page.waitForTimeout(1200);
  expect(await left()).toBeLessThanOrEqual(a);

  await page.goto('/settings'); await page.waitForTimeout(800);
  const plus = page.locator('[data-act="d-step"][data-k="target"][data-d="1"]');
  await plus.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  [x, y] = await mid(plus);
  await t.down(x, y); await page.waitForTimeout(1300); await t.up();
  await expect.poll(() => fake.profiles[0].weekly_target).toBeGreaterThanOrEqual(6);
  /* a plain tap is one step */
  const n = fake.profiles[0].weekly_target;
  await page.locator('[data-act="d-step"][data-k="target"][data-d="-1"]').click();
  await expect.poll(() => fake.profiles[0].weekly_target).toBe(n - 1);
});

test('switches drag across: past half way it flips and saves; short of it, or up and down, nothing changes', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings'); await page.waitForTimeout(800);
  const sw = () => page.locator('[data-act="d-toggle"][data-k="restOn"]');
  await sw().scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await expect(sw()).toHaveAttribute('aria-pressed', 'true');
  const t = await touch(page);
  let b = await sw().boundingBox();
  /* a few pixels: it springs back */
  await t.slide(b.x + b.width - 10, b.y + b.height / 2, -10, 0, 5);
  await page.waitForTimeout(400);
  await expect(sw()).toHaveAttribute('aria-pressed', 'true');
  /* up and down: a scroll */
  await t.slide(b.x + b.width - 10, b.y + b.height / 2, 0, -40, 6);
  await page.waitForTimeout(400);
  await expect(sw()).toHaveAttribute('aria-pressed', 'true');
  /* across: off, and saved */
  b = await sw().boundingBox();
  await t.slide(b.x + b.width - 10, b.y + b.height / 2, -40, 0, 10);
  await expect(sw()).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => fake.profiles[0].rest_enabled).toBe(false);
  await expect(page.locator('.toggle.tg-drag')).toHaveCount(0);
  /* and back */
  b = await sw().boundingBox();
  await t.slide(b.x + 10, b.y + b.height / 2, 40, 0, 10);
  await expect(sw()).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => fake.profiles[0].rest_enabled).toBe(true);
  /* a tap still flips it */
  await sw().click();
  await expect(sw()).toHaveAttribute('aria-pressed', 'false');
});

test('Settings: Rest length is a knob, and Sounds is a switch kept on this device', async ({ page }) => {
  await page.addInitScript(() => {
    window.__snd = 0;
    const start = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (...a) { window.__snd++; return start.apply(this, a); };
  });
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings'); await page.waitForTimeout(800);
  await expect(page.locator('[data-act="rest-len"]')).toContainText('01:30');
  await page.click('[data-act="rest-len"]');
  const k = page.locator('#sheet .knob');
  await expect(k).toHaveAttribute('aria-valuenow', '90');
  await k.focus();
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await expect(k).toHaveAttribute('aria-valuenow', '120');
  /* 15 seconds is the shortest */
  await page.keyboard.press('Home');
  await expect(k).toHaveAttribute('aria-valuenow', '15');
  await page.keyboard.press('ArrowLeft');
  await expect(k).toHaveAttribute('aria-valuenow', '15');
  await page.keyboard.press('PageUp');
  await expect(k).toHaveAttribute('aria-valuenow', '75');
  await page.locator('#sheet [data-act="close"]').last().click();
  await expect(page.locator('[data-act="rest-len"]')).toContainText('01:15');
  await expect.poll(() => fake.profiles[0].rest_seconds).toBe(75);

  /* Sounds: on by default, and a tap makes one */
  const snd = page.locator('[data-act="d-sounds"]');
  await snd.scrollIntoViewIfNeeded();
  await expect(snd).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-act="d-step"][data-k="target"][data-d="1"]').click();
  await expect.poll(() => page.evaluate(() => window.__snd)).toBeGreaterThan(0);
  /* off: taps are quiet, and it stays off after a reload */
  await snd.click();
  await expect(snd).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => localStorage.getItem('sg-sounds'))).toBe('0');
  const n = await page.evaluate(() => window.__snd);
  await page.locator('[data-act="d-step"][data-k="target"][data-d="-1"]').click();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__snd)).toBe(n);
  await page.reload();
  await expect(page.locator('[data-act="d-sounds"]')).toHaveAttribute('aria-pressed', 'false');
  await page.click('[data-act="d-sounds"]');
  await expect(page.locator('[data-act="d-sounds"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('sg-sounds'))).toBeNull();
});
