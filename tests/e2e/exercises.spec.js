/* The Exercises page: the figure shaded by the last seven days' sets, a muscle picked on it, and each lift's line. */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login } from './fake-supabase.js';

const uuid = () => crypto.randomUUID();
const DAY = 864e5, B = uuid(), C = uuid(), Q = uuid(), M = uuid();
const lib = () => [{ id: B, name: 'Bench Press', muscle: 'Chest', kind: 'w' }, { id: C, name: 'Barbell Curl', muscle: 'Biceps', kind: 'w' }, { id: Q, name: 'Back Squat', muscle: 'Quads', kind: 'w' }, { id: M, name: 'Cossack Squat', muscle: 'Mobility', kind: 'w' }];
const sess = (ago, rows) => { const t = Date.now() - ago * DAY; return { id: uuid(), name: 'Push', started_at: new Date(t).toISOString(), ended_at: new Date(t + 36e5).toISOString(),
  items: rows.map(([exId, w, n]) => ({ id: uuid(), exId, sets: Array.from({ length: n }, () => ({ id: uuid(), w, r: 5 })) })) }; };
const data = (sessions = [sess(40, [[B, 100, 3]]), sess(9, [[B, 102.5, 3], [Q, 140, 4]]), sess(1, [[B, 105, 4], [C, 40, 6]])]) => ({ profile: { display_name: 'Pat' }, exercises: lib(), splits: [], sessions });
const part = (page, p) => page.locator(`.bm-f path[data-p="${p}"]`).first();
const tapOn = async (page, p, fx, off = 0) => { const b = await part(page, p).boundingBox(); await page.mouse.click(b.x + b.width * fx + off, b.y + b.height / 2); };
async function open(page, d) { await login(page, new FakeSupabase(d), 'A'); await page.goto('/exercises'); await page.waitForSelector('.exrow'); await page.waitForTimeout(1100); }

test('the figure is as dark as the week’s sets, and each lift shows its line and what it gained', async ({ page }) => {
  await open(page, data());
  await expect(page.locator('.bm-n')).toHaveText(/10\s*sets/);
  const k = p => part(page, p).evaluate(e => e.style.getPropertyValue('--k'));
  expect([await k('chest'), await k('biceps'), await k('quadriceps')]).toEqual(['49%', '62%', '']);
  const row = n => page.locator('.exrow', { hasText: n });
  await expect(row('Bench Press').locator('.wi-sp')).toHaveCount(1);
  await expect(row('Bench Press').locator('.v small')).toHaveText('up ↑ 5.8 kg in 30 days');
  await expect(row('Back Squat').locator('.v small')).toHaveText('e1RM');
  await expect(row('Cossack Squat').locator('.sub')).toHaveText('Not logged yet');
});

test('a tap on a muscle shows its lifts and numbers; near a thin one is near enough; again lets go', async ({ page }) => {
  await open(page, data());
  const on = page.locator('#exm .chip.on');
  await tapOn(page, 'chest', .25);
  await expect(on).toHaveText('Chest'); await expect(page.locator('.exrow')).toHaveCount(1); await expect(page.locator('.exrow.wide .wi-ln')).toHaveCount(1);
  await expect(page.locator('.bm-s')).toContainText('Trained yesterday'); await expect(page.locator('.bm-s')).toContainText('↑ 5.8 kg');
  await expect(part(page, 'chest')).toHaveClass('on'); await expect(page.locator('.bm-w i')).toHaveCount(8);
  await tapOn(page, 'chest', .25); await expect(on).toHaveText('All'); await expect(page.locator('.exrow')).toHaveCount(4);
  /* the left biceps' outer edge, three pixels off it */
  await tapOn(page, 'biceps', 0, -3); await expect(on).toHaveText('Biceps');
  /* the filter row does the same, and brings the figure along */
  await page.locator('#exm .chip', { hasText: 'Quads' }).click(); await expect(part(page, 'quadriceps')).toHaveClass('on'); await expect(part(page, 'biceps')).not.toHaveClass('on');
  /* a group of your own has no place on the figure, and still filters */
  await page.locator('#exm .chip', { hasText: 'All' }).click(); await expect(page.locator('.bm-f.sel')).toHaveCount(0);
});

test('phone: a chart behind the dock doesn’t darken its glass', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the dock is on phones');
  const L = Array.from({ length: 5 }, (_, i) => ({ id: uuid(), name: `Press ${i + 1}`, muscle: 'Chest', kind: 'w' }));
  await open(page, { ...data(), exercises: L, sessions: [50, 40, 30, 20, 10, 1].map((d, i) => sess(d, L.map(e => [e.id, i % 2 ? 100 : 80, 3]))) });
  await tapOn(page, 'chest', .25); await expect(page.locator('.exrow.wide')).toHaveCount(5);
  for (const y of [0, 60, 120]) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(700);
    const dark = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('#nav .dock-c s > .gl.on')); return [0, 1, 2, 3, 4, 5, 6, 7].map(i => s.getPropertyValue('--e' + i)).filter(c => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a > 0 && Math.max(r, g, b) < 60; }); });
    expect(dark, `scrolled ${y}px`).toEqual([]); }
});

test('a new account: the figure is plain and says what it is for', async ({ page }) => {
  await open(page, data([]));
  await expect(page.locator('.bm-s')).toContainText('Yours to fill in'); await expect(page.locator('.bm-f path[style]')).toHaveCount(0);
  await tapOn(page, 'chest', .25); await expect(page.locator('.bm-s')).toContainText('Not trained yet'); await expect(page.locator('.exrow')).toHaveCount(1);
});

test('nothing runs over the edge or under the figure at any width', async ({ page }) => {
  await open(page, data());
  for (const w of [320, 390, 640, 820, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(150);
    for (const m of ['All', 'Chest']) {
      await page.locator('#exm .chip', { hasText: m }).first().evaluate(e => e.click());
      const r = await page.evaluate(() => { const f = document.querySelector('.bm-f').getBoundingClientRect(), c = document.querySelector('.bm').getBoundingClientRect(); return { side: document.documentElement.scrollWidth - innerWidth, over: [...document.querySelectorAll('.bm-s *')].filter(e => e.getBoundingClientRect().right > f.left + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible' && e.clientWidth).map(e => e.className || e.tagName), out: f.right > c.right || f.bottom > c.bottom }; });
      expect(r, `${m} at ${w}px`).toEqual({ side: expect.any(Number), over: [], out: false }); expect(r.side).toBeLessThanOrEqual(0);
    }
  }
});
