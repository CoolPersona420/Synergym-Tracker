/* Glass that answers to what is really there, and a session that shows how it's going:
   - every switch's glass lifts into a lens over its own words as it crosses, and sets down leaving nothing behind;
   - so does the dock's capsule, over the icons it passes;
   - floating glass takes the colours on its rim from the page as it is drawn beside, on and under it (glass.js);
   - a set beside the same one last time: its bar runs past that one's when it beats it, and says by how much;
   - a session leads with its sets: its name, one line, then the first exercise. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login } from './fake-supabase.js';
import { bar, bars, logSet, pan } from './live.js';

const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});
const DAY = 864e5, bench = { id: '00000000-0000-4000-8000-0000000000e1', name: 'Bench Press', muscle: 'Chest', kind: 'w' };
const set = (id, w, r, done = true) => ({ id, w, r, pw: null, pr: null, done, g: null });
/* a best of 100 × 10 weeks ago, 80 × 8 three times last time; today's sets have their numbers and aren't logged */
const NOW = '00000000-0000-4000-8000-00000000000a', LAST = '00000000-0000-4000-8000-00000000000b', ago = ms => new Date(Date.now() - ms).toISOString();
const lifting = today => new FakeSupabase({ exercises: [bench], profile: { rest_enabled: false, active_session: NOW }, sessions: [
  { id: '00000000-0000-4000-8000-00000000000c', name: 'Push', started_at: ago(30 * DAY), ended_at: ago(30 * DAY - 36e5), items: [{ id: 'i-best', exId: bench.id, sets: [set('b1', 100, 10)] }] },
  { id: LAST, name: 'Push', started_at: ago(4 * DAY), ended_at: ago(4 * DAY - 36e5), items: [{ id: 'i-last', exId: bench.id, sets: [set('l1', 80, 8), set('l2', 80, 8), set('l3', 80, 8)] }] },
  { id: NOW, name: 'Push', started_at: ago(6e5), ended_at: null, items: [{ id: 'i-now', exId: bench.id, sets: today.map(([w, r], i) => set('n' + i, w, r, false)) }] }
] });

/* a lens watched from its first frame to its last */
const watchLens = (page, sel) => page.evaluate(sel => new Promise(res => {
  const t0 = performance.now(), out = [];
  const f = () => { const l = document.querySelector(sel + ' > .lens');
    if (l) out.push({ x: new DOMMatrix(l.style.transform).e, up: +l.style.getPropertyValue('--l'), words: l.textContent });
    if ((out.length && !l) || performance.now() - t0 > 3000) return res(out); requestAnimationFrame(f); };
  f();
}), sel);

test('a segmented control’s glass lifts into a lens over the words it crosses, and sets down on the one picked', async ({ page }) => {
  await capable(page); await login(page, lifting([[80, 8]]), 'A');
  await page.goto('/settings'); await expect(page.locator('.seg.pill').first()).toBeVisible();
  const seen = watchLens(page, '.seg'), seg = page.locator('.seg.pill').first();
  await seg.locator('button:not(.on)').last().click();
  const f = await seen;
  expect(f.length).toBeGreaterThan(5);
  expect(Math.max(...f.map(k => k.up))).toBeGreaterThan(.4);
  expect(f[0].words).toContain((await seg.locator('button').first().textContent()) || '');
  await expect(page.locator('.lens')).toHaveCount(0);
  /* the pill is where the lens set down */
  const [pill, on] = await seg.evaluate(s => [parseFloat(s.style.getPropertyValue('--x')), s.querySelector('button.on').offsetLeft]);
  expect(Math.abs(pill - on)).toBeLessThan(1);
});

test('every switch in the app has the lens: Logbook’s, Coach’s tabs, an on/off switch, the login’s', async ({ page }) => {
  await capable(page);
  const tapped = async (sel, at) => {
    await expect(page.locator(sel).first()).toBeVisible(); await page.waitForTimeout(500);
    const seen = watchLens(page, sel); await page.evaluate(([s, a]) => { const c = document.querySelector(s); (a ? c.querySelector(a) : c).click(); }, [sel, at]);
    const f = await seen; expect(f.length, sel).toBeGreaterThan(5); expect(Math.max(...f.map(k => k.up)), sel).toBeGreaterThan(.3);
    await expect(page.locator('.lens')).toHaveCount(0);
  };
  const fake = lifting([[80, 8]]); await fake.attach(page, 'A'); await page.goto('/'); await tapped('.auth-tabs', 'button:not(.on)');
  await login(page, fake, 'A');
  /* a switch drawn afresh wears its glass at once: its words don't fade over from the plain switch's colours */
  await page.goto('/history'); await page.evaluate(() => { window.__c = []; new MutationObserver(() => { const b = document.querySelector('.lb-mode [data-v="logbook"].on'); if (b && window.__c.length < 6) requestAnimationFrame(() => window.__c.push(b.getAnimations().filter(a => a.transitionProperty === 'color').length)); }).observe(document.querySelector('#view'), { childList: true, subtree: true }); });
  await tapped('.lb-mode', 'button:not(.on)'); expect(await page.evaluate(() => window.__c.reduce((a, b) => a + b, 0))).toBe(0); await expect(page).toHaveURL(/logbook/);
  await tapped('.lb-mode', 'button:not(.on)'); await expect(page).toHaveURL(/history/);
  await page.goto('/settings'); await tapped('.toggle');
});

/* the dock's capsule, frame by frame: whether it is up, and how far each icon that shows in the glass is from where the
   real one would be seen through it (enlarged about the glass's middle, so standing still on the page) */
const watchDock = (page, ms = 900) => page.evaluate(ms => new Promise((res, rej) => {
  const nav = document.querySelector('#nav'), t0 = performance.now(), out = [], mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.width]; };
  const f = () => { try {
    const [c] = mid(nav.querySelector('.dock-c s')), disc = [...nav.querySelectorAll('.dz-r')].pop(), off = [];
    if (nav.classList.contains('dk-lens')) [...nav.querySelectorAll('.nav-i')].filter(b => b.offsetWidth).forEach((b, i) => { const [x, w] = mid(b.querySelector('svg')), [cx, cw] = mid(disc.querySelectorAll('.dz-i > b')[i]); if (Math.abs(x - c) < 45) off.push(Math.abs(cx - (c + (x - c) * cw / w))); });
    out.push({ up: nav.classList.contains('dk-lift'), c, off: off.length ? Math.max(...off) : null, seen: getComputedStyle(disc).opacity === '1' });
    if (performance.now() - t0 > ms) return res(out); requestAnimationFrame(f); } catch (e) { rej(e); } };
  f();
}), ms);

test('phone: the dock’s glass is a lens on its way to another tab, over icons that stand still, and sets down clean', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the dock is on phones');
  await capable(page); await login(page, new FakeSupabase({ exercises: [bench] }), 'A'); await page.waitForTimeout(800);
  const box = v => page.locator(`#nav [data-v="${v}"] svg`).boundingBox(), centre = b => b.x + b.width / 2;
  const seen = watchDock(page); await page.locator('#nav [data-v="exercises"]').tap();
  const f = await seen, on = f.filter(k => k.off != null);
  expect(f.some(k => k.up)).toBe(true); expect(on.length).toBeGreaterThan(3); expect(on.every(k => k.seen)).toBe(true);
  expect(Math.max(...on.map(k => k.off))).toBeLessThan(2.5);
  /* sharp: it is laid out as large as it gets, so nothing in it is a picture blown up, and no icon has a <mask> in it
     (Safari draws that at one pixel to the point) */
  const sharp = await page.evaluate(() => { const nav = document.querySelector('#nav'), big = parseFloat(getComputedStyle(nav.querySelector('.dock-c s')).getPropertyValue('--big'));
    const up = q => Math.max(...[...document.styleSheets].flatMap(s => { const walk = l => [...l].flatMap(r => r.cssRules && r.cssRules.length ? [r, ...walk(r.cssRules)] : [r]); return walk(s.cssRules); }).filter(r => r.selectorText && r.selectorText.endsWith(q) && r.style.scale).map(r => { const v = r.style.scale; return /var/.test(v) ? 1.17 / big : parseFloat(v); }));
    return { glass: up('.dock-c s'), icons: up('.dz-s'), masks: [...nav.querySelectorAll('.dz-i > b')].filter(b => /<mask/.test(decodeURIComponent(getComputedStyle(b).maskImage))).length, drawn: nav.querySelectorAll('.dz-i > b').length }; });
  expect(sharp.glass).toBeLessThanOrEqual(1); expect(sharp.icons).toBeLessThanOrEqual(1); expect(sharp.masks).toBe(0); expect(sharp.drawn).toBe(15);
  /* down: the plain capsule, in the middle of the tab, with nothing drawn over it */
  await expect(page.locator('#nav')).not.toHaveClass(/\bdk-lens\b/); await expect(page.locator('#nav .dz-r').last()).toHaveCSS('opacity', '0');
  expect(Math.abs(centre(await page.locator('#nav .dock-c s').boundingBox()) - centre(await box('exercises')))).toBeLessThan(1);
  /* and it stays clean: the dark icons kept in the lens don't show as colours on it (the page under it here is plain) */
  await page.waitForTimeout(900);
  const tint = await page.evaluate(() => { const g = document.querySelector('#nav .dock-c s > .gl.on'), s = g && getComputedStyle(g);
    return s ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => s.getPropertyValue('--e' + i)).filter(c => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a > 0 && Math.max(r, g, b) < 60; }) : []; });
  expect(tint).toEqual([]);
  /* under a finger too: the icons in it swell and part with the real ones */
  const a = await box('exercises'), b = await box('today'), y = a.y + a.height / 2;
  await page.mouse.move(centre(a), y); await page.mouse.down(); const slid = watchDock(page, 700);
  for (let i = 1; i <= 12; i++) await page.mouse.move(centre(a) + (centre(b) - centre(a)) * i / 12, y);
  const g = await slid; await page.mouse.up(); await expect(page).toHaveURL(/\/$/);
  expect(g[g.length - 1].up).toBe(true); expect(g[g.length - 1].off).toBeLessThan(1.5);
  await expect(page.locator('#nav')).not.toHaveClass(/\bdk-(lens|lift)\b/);
  expect(await page.evaluate(() => [...document.querySelectorAll('#nav .dz-i')].every(e => !e.style.transform))).toBe(true);
});

test('a control in a panel that draws itself again keeps its glass', async ({ page }) => {
  await capable(page); await login(page, lifting([[80, 8]]), 'A');
  await page.evaluate(() => { document.querySelector('#nav [data-v="splits"]').click(); });
  await page.locator('[data-act="tpl-view"]').first().click(); await page.locator('#tpl-use').click();
  await page.locator('[data-act="cal-split"]').click();
  const seg = page.locator('#sheet .cal-a .seg'); await expect(seg).toHaveClass(/\bpill\b/); await page.waitForTimeout(600);
  const seen = watchLens(page, '#sheet .cal-a .seg');
  await seg.locator('button', { hasText: '1 h' }).click();
  expect((await seen).length).toBeGreaterThan(5);
  await expect(page.locator('#sheet .cal-a .seg')).toHaveClass(/\bpill\b/);
  await expect(page.locator('#sheet .cal-a .seg button.on')).toHaveText('1 h');
});

test('Reduce motion: no lens, the choice just changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await capable(page); await login(page, lifting([[80, 8]]), 'A');
  await page.goto('/settings'); const seg = page.locator('.seg.pill').first(); await expect(seg).toBeVisible();
  const seen = watchLens(page, '.seg'); await seg.locator('button:not(.on)').last().click();
  expect(await seen).toHaveLength(0);
});

test('the bar of a session being edited: its rim takes its colours from the real buttons on it, and follows them to another theme', async ({ page }, info) => {
  await capable(page); await login(page, lifting([[80, 8]]), 'A');
  await page.goto('/session/' + LAST); await page.click('[data-act="sess-menu"]'); await page.locator('#sheet .menu button', { hasText: 'Edit session' }).click();
  await expect(page.locator('.transport')).toBeVisible();
  /* the lights round the rim that are clearly lit, and the solid buttons on the bar: every light is one of theirs. On a
     phone the + is near enough to a light to be one; a computer's bar is wide, and Save's black is what reaches it */
  const near = () => page.evaluate(() => { const t = document.querySelector('.transport'), n = c => (c.match(/[\d.]+/g) || []).map(Number), rgb = c => n(c).slice(0, 3).map(Math.round).join();
    const bg = q => rgb(getComputedStyle(t.querySelector(q)).backgroundColor), own = [bg('.t-add'), bg('.tfin')], e = [...Array(8).keys()].map(i => t.querySelector('.gl.on')?.style.getPropertyValue('--e' + i) || '');
    return { own, lit: e.filter(c => n(c)[3] > .2).map(rgb) }; });
  const takes = async () => { const { own, lit } = await near(); return lit.length > 0 && lit.every(c => own.includes(c)) && (info.project.name !== 'phone' || lit.includes(own[0])); };
  await expect.poll(takes).toBe(true); const was = (await near()).own.join();
  await page.evaluate(() => { document.documentElement.dataset.theme = 'nord'; });
  await expect.poll(async () => await takes() && (await near()).own.join() !== was).toBe(true);
});

test('a set says how it compares with the same one last time, and its bar runs past it only when it beats it', async ({ page }) => {
  await capable(page); await login(page, lifting([[80, 9], [80, 7], [82.5, 6], [80, 8]]), 'A');
  await page.goto('/session/' + NOW); await expect(pan(page)).toBeVisible(); await page.waitForTimeout(900);
  /* how far across each of a bar's three fills reaches: last time, past last time, today */
  const reach = id => bar(page, id).evaluate(b => ['.g', '.m', '.f'].map(q => +(b.querySelector(q).style.transform.match(/-?[\d.]+/) || [0])[0] + 100));
  let [g, m, f] = await reach('n0'); expect(g).toBeGreaterThan(40); expect(m).toBe(0); expect(f).toBe(0);
  await logSet(page, 0); await expect(bar(page, 'n0')).toContainText('+1 rep'); await expect(bar(page, 'n0')).toHaveClass(/\bup\b/);
  [g, m, f] = await reach('n0'); expect(m).toBeGreaterThan(g); expect(f).toBeCloseTo(g, 1);
  await logSet(page, 1); await expect(bar(page, 'n1')).toContainText('−1 rep'); await expect(bar(page, 'n1')).not.toHaveClass(/\bup\b/);
  [g, m, f] = await reach('n1'); expect(m).toBe(0); expect(f).toBeLessThan(g);
  /* heavier for fewer reps isn't called better */
  await logSet(page, 2); await expect(bar(page, 'n2')).not.toHaveClass(/\bup\b/);
  /* more sets than last time: the last says so */
  await logSet(page, 3); await expect(bar(page, 'n3')).toContainText('Extra');
  /* all done, the exercise closes to one line that says how many were better */
  await expect(page.locator('.lv-t.done')).toContainText('of 4 better');
});

test('a session leads with its sets: on a phone the first one is in the top third of the screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await capable(page); await login(page, lifting([[80, 8], [80, 8], [80, 8]]), 'A');
  await page.goto('/session/' + NOW); await expect(bars(page).first()).toBeVisible();
  const [y, h] = await page.evaluate(() => { scrollTo(0, 0); return [document.querySelector('.lv-b').getBoundingClientRect().top, innerHeight]; });
  expect(y).toBeLessThan(h / 3);
  /* how hard it's going is on the line under the name, not a row of its own, and all three sets are clear of the panel */
  await logSet(page, 0); await expect(page.locator('#lv-int')).toContainText('Intensity');
  const [a, b] = await page.evaluate(() => ['#lv-cnt', '#lv-int'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.top, r.right]; }));
  expect(Math.abs(a[0] - b[0])).toBeLessThan(6); expect(b[1]).toBeLessThanOrEqual(await page.evaluate(() => innerWidth) - 8);
  /* both read at the same moment: the page may be drawn again as the server's copy comes in */
  await expect.poll(() => page.evaluate(() => { const p = document.querySelector('.lv-pan'), b = [...document.querySelectorAll('.lv-i.open .lv-b')].at(-1); return !!p && !!b && b.getBoundingClientRect().bottom < p.getBoundingClientRect().top; })).toBe(true);
});
