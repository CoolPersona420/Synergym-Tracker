/* Deleting a session: from its ⋯ menu anywhere, the Discard button of a live one, or a row in History or the
   Logbook (swiped left on a phone, the bin beside it on a computer). It always asks first. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
import { openLogbook, pickDay } from './logbook.js';

const row = (fake, id) => fake.sessions.find(s => s.id === id);
const confirm = page => page.locator('#sheet #cf-yes');

test('a recorded session opened from History deletes from its ⋯ menu, after asking; Cancel keeps it', async ({ page }) => {
  const data = benchHistory(), fake = new FakeSupabase(data), last = data.sessions[0];
  await login(page, fake, 'A');
  await page.goto('/history');
  await page.locator(`[data-act="open"][data-id="${last.id}"]`).click();
  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet button', { hasText: 'Delete session' }).click();
  await expect(page.locator('#sheet h3')).toHaveText('Delete session?');
  await page.locator('#sheet button', { hasText: 'Cancel' }).click();
  await expect(page.locator('#sheet')).toBeHidden();
  expect(row(fake, last.id)).toBeTruthy();
  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet button', { hasText: 'Delete session' }).click();
  await confirm(page).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.locator('#toast')).toContainText('Session deleted');
  await expect(page.locator(`#hlist [data-id="${last.id}"]`)).toHaveCount(0);
  await expect.poll(() => row(fake, last.id)).toBeUndefined();
});

test('a live session has a Discard button that asks first', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.locator('[data-st-foot]', { hasText: 'Empty session' }).click();
  await expect(page).toHaveURL(/\/session\//);
  const id = page.url().split('/').pop();
  await expect.poll(() => row(fake, id)).toBeTruthy();
  await page.click('[data-act="sess-del"]');
  await expect(page.locator('#sheet h3')).toHaveText('Discard this session?');
  await confirm(page).click();
  await expect(page).not.toHaveURL(/\/session\//);
  await expect(page.locator('#toast')).toContainText('Session discarded');
  await expect.poll(() => row(fake, id)).toBeUndefined();
});

test('phone: the session ⋯ menu opens from the ⋯ button, over its place and as wide as it needs; Discard asks right there, and so does the Discard link at the foot', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone layout');
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.locator('[data-st-foot]', { hasText: 'Empty session' }).click();
  await expect(page).toHaveURL(/\/session\//);
  const id = page.url().split('/').pop();
  const dots = page.locator('#view [data-act="sess-menu"]');
  /* where the panel is against the ⋯ button, once it has settled */
  const where = async () => {
    await expect(page.locator('#sheet')).toBeVisible(); await page.waitForTimeout(700);
    return page.evaluate(() => {
      const d = document.querySelector('#view [data-act="sess-menu"]').getBoundingClientRect(), sh = document.querySelector('#sheet'), p = sh.querySelector('.sp').getBoundingClientRect();
      return { cls: [...sh.classList].filter(c => ['at', 'pop', 'hang'].includes(c)).sort(), right: Math.round(p.right - d.right),
        covers: p.left <= d.left && p.right >= d.right - 2 && p.top <= d.top + 2 && p.bottom >= d.bottom, width: Math.round(p.width), W: innerWidth, top: Math.round(p.top) };
    });
  };
  await dots.click();
  const menu = await where();
  expect(menu.cls).toEqual(['at', 'hang', 'pop']);
  /* over the button's place, lined up with its right edge, and much narrower than the screen */
  expect(menu.covers).toBe(true); expect(menu.right).toBeGreaterThanOrEqual(-2); expect(menu.right).toBeLessThan(24);
  expect(menu.width).toBeLessThanOrEqual(300); expect(menu.width).toBeLessThan(menu.W - 60);
  await page.locator('#sheet [data-mi]', { hasText: 'Discard session' }).click();
  await expect(page.locator('#sheet h3')).toHaveText('Discard this session?');
  /* the question takes the menu's place, at the button, and its answers stack full width: Discard on top */
  const ask = await where();
  expect(ask.cls).toEqual(['at', 'hang', 'pop']);
  expect(Math.abs(ask.top - menu.top)).toBeLessThanOrEqual(2); expect(Math.abs(ask.width - menu.width)).toBeLessThanOrEqual(2);
  const [yes, no] = await Promise.all([confirm(page).boundingBox(), page.locator('#sheet .btns [data-act="close"]').boundingBox()]);
  expect(yes.y).toBeLessThan(no.y); expect(Math.round(yes.width)).toBe(Math.round(no.width)); expect(yes.width).toBeGreaterThan(menu.width - 64);
  await page.locator('#sheet .btns [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  expect(row(fake, id)).toBeTruthy();
  /* the Discard link at the foot of the page asks at the ⋯ button too, while that is on screen */
  await page.click('[data-act="sess-del"]');
  await expect(page.locator('#sheet h3')).toHaveText('Discard this session?');
  const foot = await where();
  expect(foot.cls).toEqual(['at', 'hang', 'pop']); expect(Math.abs(foot.top - menu.top)).toBeLessThanOrEqual(2);
  await confirm(page).click();
  await expect(page.locator('#toast')).toContainText('Session discarded');
  await expect.poll(() => row(fake, id)).toBeUndefined();
});

test('deleting the session a 1RM set by hand came from takes it back to the estimate, with Keep 1RM', async ({ page }) => {
  const data = benchHistory(), ex = data.exercises[0], last = data.sessions[0];
  Object.assign(ex, { one_rm: 101.5, one_rm_at: last.ended_at });
  const fake = new FakeSupabase(data);
  await login(page, fake, 'A');
  await page.goto('/history');
  await page.locator(`[data-act="open"][data-id="${last.id}"]`).click();
  await page.click('[data-act="sess-menu"]');
  await page.locator('#sheet button', { hasText: 'Delete session' }).click();
  await confirm(page).click();
  await expect(page.locator('#toast')).toContainText('Session deleted · Bench Press 1RM back to');
  await expect.poll(() => fake.exercises.find(e => e.id === ex.id).one_rm).toBe(null);
  await page.locator('#toast .toast-act', { hasText: 'Keep 1RM' }).click();
  await expect.poll(() => fake.exercises.find(e => e.id === ex.id).one_rm).toBe(101.5);
});

test('on a computer, a History row shows a bin while hovered; it asks, then the row goes', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'hover is for a mouse');
  const data = benchHistory(), fake = new FakeSupabase(data), last = data.sessions[0];
  await login(page, fake, 'A');
  await page.goto('/history');
  const wrap = page.locator(`#hlist .rsw[data-sw="${last.id}"]`), acts = wrap.locator('.rsw-acts'), bin = wrap.locator('.rsw-del');
  await expect(acts).toHaveCSS('opacity', '0');
  await wrap.hover();
  await expect(acts).toHaveCSS('opacity', '1');
  await expect(wrap.locator('.rsw-edit')).toBeVisible();
  await bin.click();
  await expect(page.locator('#sheet h3')).toHaveText('Delete session?');
  await confirm(page).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(wrap).toHaveCount(0);
  await expect.poll(() => row(fake, last.id)).toBeUndefined();
});

/* a finger on a row: down, across in steps, up */
const swipeRow = (page, sel, dx) => page.evaluate(async ([sel, dx]) => {
  const el = document.querySelector(sel), b = el.getBoundingClientRect(), x0 = b.right - 40, y = b.top + b.height / 2;
  const t = x => new Touch({ identifier: 3, target: el, clientX: x, clientY: y, pageX: x, pageY: y });
  const fire = (type, x) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t(x)], changedTouches: [t(x)] }));
  fire('touchstart', x0);
  for (let i = 1; i <= 10; i++) { fire('touchmove', x0 + dx * i / 10); await new Promise(r => setTimeout(r, 16)); }
  fire('touchend', x0 + dx);
}, [sel, dx]);

test('on a phone, swiping a row left shows Delete; a short swipe springs back, and a tap elsewhere closes it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'swiping is for a finger');
  const data = benchHistory(), fake = new FakeSupabase(data), [last, prev] = data.sessions;
  await login(page, fake, 'A');
  await page.goto('/history');
  await page.waitForFunction(() => !document.getElementById('splash') && !document.getElementById('qsplash'));
  const wrap = page.locator(`#hlist .rsw[data-sw="${last.id}"]`);
  await swipeRow(page, `#hlist .rsw[data-sw="${last.id}"] .row`, -30);
  await expect(wrap).not.toHaveClass(/sw-open/);
  await swipeRow(page, `#hlist .rsw[data-sw="${last.id}"] .row`, -140);
  await expect(wrap).toHaveClass(/sw-open/);
  await expect(page).toHaveURL(/\/history$/);
  await wrap.locator('.rsw-del').click();
  await expect(page.locator('#sheet h3')).toHaveText('Delete session?');
  await confirm(page).click();
  await expect(wrap).toHaveCount(0);
  await expect.poll(() => row(fake, last.id)).toBeUndefined();
  expect(row(fake, prev.id)).toBeTruthy();
});

test('a day in the Logbook deletes its session from the row, and stays on the Logbook', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one run is enough');
  const data = benchHistory(), fake = new FakeSupabase(data), last = data.sessions[0];
  await login(page, fake, 'A');
  await openLogbook(page);
  await pickDay(page, Date.parse(last.started_at));
  const wrap = page.locator(`#lb-day .rsw[data-sw="${last.id}"]`);
  await wrap.hover();
  await wrap.locator('.rsw-del').click();
  await confirm(page).click();
  await expect(page).toHaveURL(/\/logbook$/);
  await expect(page.locator('#lb-day')).toContainText('Nothing logged on this day');
  await expect.poll(() => row(fake, last.id)).toBeUndefined();
});

test('on a phone, the swiped row also has Edit: the session opens being edited, and Save updates it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'swiping is for a finger');
  const data = benchHistory(), fake = new FakeSupabase(data), last = data.sessions[0];
  await login(page, fake, 'A');
  await page.goto('/history');
  await page.waitForFunction(() => !document.getElementById('splash') && !document.getElementById('qsplash'));
  const wrap = page.locator(`#hlist .rsw[data-sw="${last.id}"]`);
  await swipeRow(page, `#hlist .rsw[data-sw="${last.id}"] .row`, -170);
  await expect(wrap).toHaveClass(/sw-open/);
  await wrap.locator('.rsw-edit').click();
  await expect(page).toHaveURL(new RegExp('/session/' + last.id));
  await expect(page.locator('.s-meta')).toContainText('editing');
  const w = page.locator('[data-f="w"][data-set="s31"]');
  await expect(w).not.toHaveAttribute('readonly', '');
  await w.fill('85');
  await page.click('[data-act="edit-save"]');
  await page.locator('#sheet button', { hasText: /^Update/ }).click();
  await expect.poll(() => row(fake, last.id).items[0].sets[0].w).toBe(85);
});

test('on a computer, the pencil beside a hovered row opens the session being edited', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'hover is for a mouse');
  const data = benchHistory(), fake = new FakeSupabase(data), last = data.sessions[0];
  await login(page, fake, 'A');
  await page.goto('/history');
  const wrap = page.locator(`#hlist .rsw[data-sw="${last.id}"]`);
  await wrap.hover();
  await wrap.locator('.rsw-edit').click();
  await expect(page).toHaveURL(new RegExp('/session/' + last.id));
  await expect(page.locator('[data-act="edit-save"]')).toBeVisible();
  /* leaving without changes keeps it as it was */
  await page.click('[data-act="edit-discard"]');
  await expect(page.locator('.s-meta')).toContainText('completed');
  expect(row(fake, last.id).items[0].sets[0].w).toBe(80);
});
