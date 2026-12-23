/* Home's widgets, arranged like a phone's home screen (src/ui/homeedit.js): hold one to edit, drag it to move it, pull its
   corner to size it, take it off with the minus, add from the shelf. Home always keeps at least one. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const cell = (page, id) => page.locator(`#dash [data-w="${id}"]`);
const open = async (page, widgets = ['week:m', 'intensity:s', 'month:s', 'recent:m', '~month']) => {
  const fake = new FakeSupabase({ ...benchHistory(), profile: { widgets } });
  await login(page, fake, 'A'); await expect(page.locator('#opening')).toHaveCount(0, { timeout: 8000 }); await page.waitForTimeout(900);
  return { fake, saved: () => (fake.profiles[0].widgets || []).filter(w => !w.startsWith('~')) };
};
const mid = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const editing = page => page.locator('body.home-ed');

test('hold a widget to edit, keep holding and drag it: the others make room and the order is kept', async ({ page }) => {
  const { saved } = await open(page);
  const [x, y] = await mid(cell(page, 'intensity')), [x2, y2] = await mid(cell(page, 'month'));
  await page.mouse.move(x, y); await page.mouse.down(); await expect(editing(page)).toHaveCount(1);
  await expect(page.locator('.wlift')).toHaveCount(1);
  await page.mouse.move(x2, y2, { steps: 12 }); await page.waitForTimeout(150); await page.mouse.up();
  await expect(page.locator('.wlift')).toHaveCount(0);
  await expect.poll(saved).toEqual(['week:m', 'month:s', 'intensity:s', 'recent:m']);
  /* nothing opened, and Done ends it */
  await expect(page).toHaveURL(/\/$/);
  await page.locator('.wbar-done').click(); await expect(editing(page)).toHaveCount(0);
  await cell(page, 'month').click(); await expect(page).toHaveURL(/\/w\/month$/);
});

test('pull a widget’s corner to size it, or tap the corner to step through the sizes', async ({ page }) => {
  const { saved } = await open(page);
  await page.click('[data-act="edit-home"]'); await expect(editing(page)).toHaveCount(1); await page.waitForTimeout(300);
  const c = cell(page, 'intensity'), b = await c.boundingBox(), [x, y] = await mid(c.locator('.wrz'));
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + b.width, y + b.height, { steps: 14 }); await page.waitForTimeout(400); await page.mouse.up();
  await expect(c).toHaveClass(/wz-l/); await expect.poll(() => saved().find(w => w.startsWith('intensity'))).toBe('intensity:l');
  await page.waitForTimeout(500);
  const l = await c.boundingBox(); expect(l.width).toBeGreaterThan(b.width * 1.8); expect(l.height).toBeGreaterThan(b.height * 1.8);
  await c.locator('.wrz').click(); await expect(c).toHaveClass(/wz-s/);
  await expect.poll(() => saved().find(w => w.startsWith('intensity'))).toBe('intensity:s');
});

test('the minus takes a widget off, the shelf brings it back, and the last one has no minus', async ({ page }) => {
  const { saved } = await open(page, ['week:m', 'month:s', '~month']);
  await page.click('[data-act="edit-home"]'); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Remove This month' }).click();
  await expect(cell(page, 'month')).toHaveCount(0); await expect.poll(saved).toEqual(['week:m']);
  /* at least one, always */
  await expect(page.locator('#dash .wcell')).toHaveCount(1);
  await expect(cell(page, 'week').locator('.wrm')).toBeHidden();
  await page.locator('.wbar-add').click(); await page.locator('.wshelf [data-add="month"]').click();
  await expect(cell(page, 'month')).toHaveCount(1); await expect.poll(() => saved().length).toBe(2);
  await expect(cell(page, 'week').locator('.wrm')).toBeVisible();
  await page.locator('.wbar-done').click();
  await page.reload(); await expect(page.locator('#dash .wcell')).toHaveCount(2);
});

test('an account whose list is empty still has widgets on Home', async ({ page }) => {
  await open(page, ['~month']);
  expect(await page.locator('#dash .wcell').count()).toBeGreaterThan(0);
});

test('on a phone, scrolling over the widgets is only a scroll: nothing lifts and nothing opens', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a finger');
  await open(page, ['week:l', 'intensity:l', 'recent:l', '~month']);
  const cdp = await page.context().newCDPSession(page), T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 200, y }] : [] });
  await T('touchStart', 600); for (let i = 1; i <= 12; i++) { await T('touchMove', 600 - i * 25); await page.waitForTimeout(16); } await page.waitForTimeout(600); await T('touchEnd');
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await expect(editing(page)).toHaveCount(0); await expect(page).toHaveURL(/\/$/);
});
