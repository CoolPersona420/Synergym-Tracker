/* The app installed on an iPhone has no swipe back (taken out in 0.7.1): a swipe in from the left edge does nothing,
   and the back arrow at the top is the way back. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
/* a finger: down at (x, y), then moved in steps `ms` apart, then lifted (or held, to look mid-swipe) */
const down = (page, x, y = 420) => page.evaluate(([x, y]) => {
  const el = document.elementFromPoint(x, y) || document.body, t = (x, y) => new Touch({ identifier: 7, target: el, clientX: x, clientY: y, pageX: x, pageY: y });
  window.__f = { el, t, x, y, fire: (type, x, y) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t(x, y)], changedTouches: [t(x, y)] })) };
  window.__f.fire('touchstart', x, y);
}, [x, y]);
const moveTo = (page, x, y = 420, steps = 8, ms = 16) => page.evaluate(async ([x, y, steps, ms]) => {
  const f = window.__f;
  for (let i = 1; i <= steps; i++) { f.fire('touchmove', f.x + (x - f.x) * i / steps, f.y + (y - f.y) * i / steps); await new Promise(r => setTimeout(r, ms)); }
  f.x = x; f.y = y;
}, [x, y, steps, ms]);
const up = page => page.evaluate(() => window.__f.fire('touchend', window.__f.x, window.__f.y));
const swipe = async (page, x0, x1, opts = {}) => { await down(page, x0, opts.y); await moveTo(page, x1, opts.y1 ?? opts.y, opts.steps, opts.ms); await up(page); };

test.describe('installed on an iPhone', () => {
  test.use({ userAgent: IPHONE, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'one phone run is enough');
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  });

  test('a swipe in from the left edge does nothing: the page stays, nothing moves, and Back still goes back', async ({ page }) => {
    const fake = new FakeSupabase(benchHistory());
    await login(page, fake, 'A');
    await page.locator('[data-w="coach"] .co-wc').click();
    await expect(page).toHaveURL(/\/coach$/);
    await page.waitForTimeout(700);
    await down(page, 4);
    await moveTo(page, 160);
    /* no pill, and the page doesn't follow the finger */
    await expect(page.locator('#eb-hint')).toHaveCount(0);
    expect(await page.locator('#view > *').first().evaluate(el => el.style.translate)).toBe('');
    await up(page);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/coach$/);
    /* a flick too */
    await swipe(page, 2, 300, { steps: 3, ms: 8 });
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/coach$/);
    await page.locator('.co-top [data-act="coach-close"]').click();
    await expect(page).toHaveURL(/\/$/);
  });
});
