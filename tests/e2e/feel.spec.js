/* Feel (0.5.3): weight and reps you can dial, switches you can drag, steppers you can hold, the rest timer, a set tick
   that shows before anything else, and the sounds. Gestures are real touches (through the browser's own input), so
   the page's scrolling gets its say, as on a phone. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { bars, go, logSet, num, restLeft, startWith } from './live.js';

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
const startBench = page => startWith(page);
const live = fake => fake.sessions.find(s => !s.ended_at);

test('weight and reps: slide sideways to dial, tap to type; it saves, has no top, and reps stop at one', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  /* the levels sounds set as they start (ui/sound.js LEVEL): the dial's own, a lens ring's, and not the slides' tick */
  await page.addInitScript(() => {
    window.__au = [];
    const set = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (v, t) { window.__au.push(+(+v).toFixed(2)); return set.call(this, v, t); };
  });
  const DIAL = .45, MID = .42, MAJOR = .92, STOP = .94, TICK = .38, FIRM = .47;
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  const t = await touch(page);
  const w = num(page, 'w'), r = num(page, 'r'), box = f => page.locator('.lv-n', { has: page.locator(`input[data-f="${f}"]`) });
  await expect(w).toHaveValue('80');

  /* right is more: once it's clearly sideways (8 px), 16 px a step of 2.5 kg from there, starting at the number it
     suggests. The ruler under it goes along, and the field is not opened for typing */
  await page.evaluate(() => { window.__au = []; });
  let [x, y] = await mid(box('w'));
  await t.down(x, y);
  await t.move(x + 10, y); await page.waitForTimeout(16);
  await expect(w).toHaveValue('80');
  for (let i = 1; i <= 7; i++) { await t.move(x + 10 + i * 16 + (i === 7 ? 3 : 0), y); await page.waitForTimeout(16); }
  await expect(w).toHaveValue('97.5');
  expect(await box('w').locator('.rk').evaluate(e => e.style.transform)).not.toBe('');
  await expect(bars(page).first()).toContainText('97.5 kg × 8');
  /* heard as a lens ring: a click a step, deeper at 85 and 95, a thock at 90; never the slides' tick */
  const au = await page.evaluate(() => window.__au.splice(0));
  expect(au.filter(v => v === DIAL).length).toBeGreaterThanOrEqual(3);
  expect(au).toContain(MID); expect(au).toContain(MAJOR);
  expect(au).not.toContain(TICK); expect(au).not.toContain(FIRM);
  await page.waitForTimeout(150); await t.up();
  await expect.poll(() => box('w').locator('.rk').evaluate(e => e.style.transform)).toBe('');
  expect(await w.evaluate(el => document.activeElement === el)).toBe(false);
  /* it's the set's plan until it's logged, and the sets after it follow */
  await expect.poll(() => live(fake)?.items[0].sets.map(s => [s.w, s.pw])).toEqual([[null, 97.5], [null, 97.5], [null, 97.5]]);

  /* a tap still types */
  await w.tap();
  expect(await w.evaluate(el => document.activeElement === el)).toBe(true);
  await page.evaluate(() => document.activeElement.blur());

  /* no top: a typed 500 dials on up */
  await w.fill('500'); await page.evaluate(() => document.activeElement.blur());
  [x, y] = await mid(box('w'));
  await t.slide(x, y, 8 + 4 * 16 + 2, 0, 10);
  await expect(w).toHaveValue('510');
  await expect.poll(() => live(fake)?.items[0].sets[0].pw).toBe(510);

  /* reps: left is fewer, and one is the bottom, however far it goes */
  await r.fill('3'); await page.evaluate(() => document.activeElement.blur());
  [x, y] = await mid(box('r'));
  await page.evaluate(() => { window.__au = []; });
  await t.slide(x, y, -120, 0, 15);
  await expect(r).toHaveValue('1');
  /* pushed past one: the ring's stop, once */
  expect((await page.evaluate(() => window.__au)).filter(v => v === STOP)).toHaveLength(1);
  await expect.poll(() => live(fake)?.items[0].sets[0].pr).toBe(1);
});

test('the table of a session being edited dials too: right is more, with a ruler over the row', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const h = benchHistory(); await login(page, new FakeSupabase(h), 'A');
  await page.goto('/session/' + h.sessions[0].id);
  await page.click('[data-act="sess-menu"]'); await page.locator('#sheet .menu button', { hasText: 'Edit session' }).click();
  await expect(page.locator('.ed-bar')).toBeVisible(); await page.waitForTimeout(700);
  const w = page.locator('.ex .set input[data-f="w"]').first(), t = await touch(page); await w.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const was = +(await w.inputValue());
  let [x, y] = await mid(w);
  await t.down(x, y); await t.move(x + 10, y); await page.waitForTimeout(16);
  for (let i = 1; i <= 4; i++) { await t.move(x + 10 + i * 15 + (i === 4 ? 2 : 0), y); await page.waitForTimeout(16); }
  await expect(page.locator('.dial-tape.on')).toBeVisible();
  await expect(page.locator('.dial-tape .dt-v')).toHaveText(`${was + 10} kg`);
  await page.waitForTimeout(150); await t.up();
  await expect(w).toHaveValue(String(was + 10));
  await expect(page.locator('.dial-tape.on')).toHaveCount(0);
  /* up and down is the page's scroll: the number stays */
  [x, y] = await mid(w); await t.slide(x, y, 3, -60); await page.waitForTimeout(300);
  await expect(w).toHaveValue(String(was + 10));
});

test('Log shows the moment it is tapped: the set is done in the same frame, and the rest is running right after', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startBench(page);
  const now = await page.evaluate(async () => {
    const id = document.querySelector('.lv-b.now').dataset.set, t = performance.now(); document.querySelector('.lv-go').click(); await new Promise(requestAnimationFrame);
    const done = document.querySelector(`.lv-b[data-set="${id}"]`).classList.contains('ok');
    while (!document.querySelector('.lv-ring') && performance.now() - t < 3000) await new Promise(requestAnimationFrame);
    return { done, rest: performance.now() - t };
  });
  expect(now.done).toBe(true); expect(now.rest).toBeLessThan(400);
  await expect(restLeft(page)).toHaveText(/^1:(30|29)$/);
});

test('the rest timer: it survives a reload, holding −15 runs it down to nothing and ends it, and starting the next set skips it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await logSet(page, 0);
  await expect(restLeft(page)).toBeVisible();
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('sg-rest')))).toMatchObject({ len: 90000 });

  /* the app closed and opened mid-rest: it carries on */
  await page.reload();
  await expect(restLeft(page)).toHaveText(/^1:(2\d|30)$/);

  /* hold −15: it runs down, stops at nothing, shows "Go", then the next set comes up; nothing is kept */
  const t = await touch(page), less = page.locator('[data-act="rest-add"][data-d="-15"]');
  /* the server's copy has replaced the one on the device, and the panel has settled */
  await page.waitForTimeout(1000); await expect(less).toBeVisible();
  const [x, y] = await mid(less);
  await t.down(x, y); await page.waitForTimeout(2500); await t.up();
  await expect(go(page)).toHaveText('Log set 2', { timeout: 6000 });
  expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();

  /* the next set: starting the one after it ends the rest */
  await logSet(page, 1);
  await expect(restLeft(page)).toBeVisible();
  await expect(go(page)).toHaveText('Start set 3'); await page.waitForTimeout(420); await go(page).click();
  await expect(go(page)).toHaveText('Log set 3');
  expect(await page.evaluate(() => localStorage.getItem('sg-rest'))).toBeNull();
});

test('hold −15 / +15 and the Settings steppers to keep going; let go and it stops', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger on a phone');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await startBench(page);
  await logSet(page, 0);
  await expect(restLeft(page)).toBeVisible(); await page.waitForTimeout(500);
  const t = await touch(page);
  /* about 1.5 s on +15: it repeats, quicker as it goes (well over one step), and the release adds nothing more */
  let [x, y] = await mid(page.locator('[data-act="rest-add"][data-d="15"]'));
  await t.down(x, y); await page.waitForTimeout(1500); await t.up();
  const left = async () => { const [m, s] = (await restLeft(page).textContent()).match(/(\d+):(\d+)/).slice(1); return +m * 60 + +s; };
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

/* a switch, as it's seen: where its bead is (0 far left, 1 far right), and whether it's glass (.lens) or the plain bead */
const bead = sw => sw.evaluate(t => { const l = t.querySelector('.lens'), a = t.getBoundingClientRect(), k = (l || t.querySelector('.tg-l')).getBoundingClientRect(); return { at: (k.left + k.width / 2 - a.left) / a.width, glass: !!l, h: k.height / a.height }; });
const rests = async (sw, on) => { await expect.poll(async () => { const b = await bead(sw); return !b.glass && (on ? b.at > .6 : b.at < .4); }, { timeout: 4000 }).toBe(true); };

for (const [name, media] of [['', {}], [', with less motion', { reducedMotion: 'reduce' }]]) test(`a switch's bead goes across: right when on, left when off, and is plain at rest${name}`, async ({ page }) => {
  await page.emulateMedia(media);
  await login(page, new FakeSupabase(benchHistory()), 'A'); await page.goto('/settings'); await page.waitForTimeout(800);
  const n = await page.locator('.toggle').count(); expect(n).toBeGreaterThan(3);
  for (let i = 0; i < n; i++) { const t = page.locator('.toggle').nth(i); await rests(t, await t.getAttribute('aria-pressed') === 'true'); }
  const sw = page.locator('[data-act="d-toggle"][data-k="restOn"]');
  await rests(sw, true); await sw.click(); await expect(sw).toHaveAttribute('aria-pressed', 'false'); await rests(sw, false);
  await sw.click(); await expect(sw).toHaveAttribute('aria-pressed', 'true'); await rests(sw, true);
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
  /* held: glass, taller than its track; let go: the plain bead again */
  await t.down(b.x + b.width - 14, b.y + b.height / 2); await expect.poll(async () => { const k = await bead(sw()); return k.glass && k.h > 1; }).toBe(true);
  await t.move(b.x + b.width - 22, b.y + b.height / 2); await t.up(); await rests(sw(), true);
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
  await expect(page.locator('.toggle.tg-drag')).toHaveCount(0); await rests(sw(), false);
  /* and back */
  b = await sw().boundingBox();
  await t.slide(b.x + 10, b.y + b.height / 2, 40, 0, 10);
  await expect(sw()).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => fake.profiles[0].rest_enabled).toBe(true); await rests(sw(), true);
  /* a tap still flips it */
  await sw().click();
  await expect(sw()).toHaveAttribute('aria-pressed', 'false');
});

test('Settings: Rest length steps by 15 seconds between 15 s and 10 minutes, and Sounds is a switch kept on this device', async ({ page }) => {
  await page.addInitScript(() => {
    window.__snd = 0;
    const start = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (...a) { window.__snd++; return start.apply(this, a); };
  });
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings'); await page.waitForTimeout(800);
  const len = page.locator('.stepper:has([data-k="rest"]) span');
  const step = d => page.locator(`[data-act="d-step"][data-k="rest"][data-d="${d}"]`);
  await expect(len).toHaveText('01:30');
  await step(15).click(); await step(15).click();
  await expect(len).toHaveText('02:00');
  await expect.poll(() => fake.profiles[0].rest_seconds).toBe(120);
  /* 15 seconds is the shortest: one more is a bump, not a change */
  for (let i = 0; i < 8; i++) await step(-15).click();
  await expect(len).toHaveText('00:15');
  await expect.poll(() => fake.profiles[0].rest_seconds).toBe(15);
  await expect(page.locator('#sheet .knob')).toHaveCount(0);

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

test('the big moments sound like themselves: starting, finishing and discarding a session, and a new theme, each in place of the tap', async ({ page }) => {
  test.setTimeout(60000);
  /* every value a sound sets (its notes among them), and a tap taken back: its own bus faded to nothing */
  await page.addInitScript(() => {
    window.__au = [];
    const set = AudioParam.prototype.setValueAtTime, fade = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setValueAtTime = function (v, t) { window.__au.push(+(+v).toFixed(2)); return set.call(this, v, t); };
    AudioParam.prototype.setTargetAtTime = function (v, t, c) { if (v === 0) window.__au.push('hush'); return fade.call(this, v, t, c); };
  });
  /* the level each one is known by (ui/sound.js LEVEL: its bus is set to it as it starts, and nothing else a sound
     sets comes near it): the tap, the start, the finish, the discard and the theme */
  const TAP = .44, START = .57, FINISH = 1.17, DISCARD = .78, THEME = .64, ALL = [START, FINISH, DISCARD, THEME];
  const heard = async act => {
    await page.evaluate(() => { window.__au = []; }); await act(); await page.waitForTimeout(200);
    return page.evaluate(() => window.__au);
  };
  /* the tap first, taken back at once, then the moment's own sound and no other */
  const only = (a, kind) => {
    expect(a).toContain(kind);
    for (const k of ALL) if (k !== kind) expect(a).not.toContain(k);
    expect(a.indexOf(TAP)).toBeLessThan(a.indexOf('hush'));
    expect(a.indexOf('hush')).toBeLessThan(a.indexOf(kind));
  };
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');

  /* opening the day picker is a tap; starting is its own */
  expect(await heard(() => page.locator('[data-act="start-menu"]:visible').first().click())).toContain(TAP);
  only(await heard(() => page.click('[data-st-foot="0"]')), START);
  await page.waitForSelector('.s-top');
  await page.locator('[data-act="add-ex"]').first().click();
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await page.waitForSelector('.lv-c .sugg'); await page.waitForTimeout(1200);
  await logSet(page, 0);
  only(await heard(() => page.click('[data-act="finish"]')), FINISH);
  await page.click('#sheet [data-act="fin-done"]'); await expect(page.locator('#sheet')).toBeHidden();

  /* a second session, then discarded from its ⋯ menu */
  await page.goto('/'); await expect(page.locator('.nav-train')).toBeInViewport(); await page.waitForTimeout(600);
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('#sheet #sec-go');
  only(await heard(() => page.click('[data-st-foot="0"]')), START);
  await page.waitForSelector('.s-top');
  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet [data-mi]', { hasText: 'Discard session' }).click();
  only(await heard(() => page.click('#sheet #cf-yes')), DISCARD);
  await expect.poll(() => !!live(fake)).toBe(false);

  /* a new theme */
  await page.click('#nav [data-v="prefs"]');
  await page.locator('[data-act="th-pop"]').first().click();
  only(await heard(() => page.locator('[data-act="d-theme"][data-t="nord"]').click()), THEME);

  /* with Sounds off, none of them plays */
  await page.evaluate(() => localStorage.setItem('sg-sounds', '0'));
  const quiet = await heard(() => page.locator('[data-act="d-theme"][data-t="auto"]').click());
  for (const k of [TAP, ...ALL]) expect(quiet).not.toContain(k);
});
