/* Liquid motion (src/ui/liquid.js): a panel pours out of the button tapped and is that button's colour while it's
   open (the red + opens a red Start, the black + a black Add exercise), its text the button's text colour. A
   see-through button, or one the colour of the paper, opens paper. Start a session and Add exercise open at their
   button, with no handle to pull; put away, a panel drains back into its button, following it if the page has moved,
   and the button shows again only once it has. Every panel is solid, so nothing of the page shows through; its header
   that stays put is clear, and once the list runs under it the edge behind it is the panel's own colour. Phone only,
   like the floating sheets. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'phone', 'phone only'); });

/* a capable device, whatever machine the tests run on: the motion is off on a lite one */
const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});
const sp = page => page.locator('#sheet .sp');
/* poured out and settled */
const settled = page => expect.poll(() => sp(page).evaluate(e => e.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
/* a colour as "r,g,b" and its opacity, whether the browser writes it rgb(), rgba() or color(srgb …) */
const RGB = `c => { const n = (c.match(/[\\d.]+/g) || []).map(Number), srgb = c.startsWith('color(');
  const [r, g, b] = n.slice(0, 3).map(v => Math.round(srgb ? v * 255 : v)), a = n.length > 3 ? n[3] : (c === 'transparent' ? 0 : 1);
  return { rgb: [r, g, b].join(','), a }; }`;
/* the colour a button is painted, as liquid.js reads it: the first part of it that is opaque */
const paint = loc => loc.evaluate((el, f) => { const rgb = eval(f);
  for (const e of [el, ...el.querySelectorAll('*')]) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a >= .9) return c.rgb; } return null; }, RGB);
const look = page => sp(page).evaluate((e, f) => { const rgb = eval(f), cs = getComputedStyle(e), c = rgb(cs.backgroundColor);
  return { dyed: e.classList.contains('lq-dye'), bg: c.a === 1 ? c.rgb : `${c.rgb} at ${c.a}`, blur: cs.backdropFilter || cs.webkitBackdropFilter || 'none' }; }, RGB);
/* how well the panel's text reads on it (WCAG contrast) */
const legible = page => sp(page).evaluate((e, f) => { const rgb = eval(f), cs = getComputedStyle(e);
  const lum = s => { const [r, g, b] = s.split(',').map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const [x, y] = [lum(rgb(cs.color).rgb), lum(rgb(cs.backgroundColor).rgb)].sort((p, q) => q - p); return (x + .05) / (y + .05); }, RGB);
const inkOf = loc => loc.evaluate((e, f) => eval(f)(getComputedStyle(e).color).rgb, RGB);
/* the theme's paper (--bg), as the panel would paint it */
const paper = page => page.evaluate(f => { const d = document.createElement('div'); d.style.background = 'var(--bg)'; document.body.append(d);
  const c = eval(f)(getComputedStyle(d).backgroundColor).rgb; d.remove(); return c; }, RGB);
const bgOf = loc => loc.evaluate((e, f) => eval(f)(getComputedStyle(e).backgroundColor).rgb, RGB);
const traces = page => page.evaluate(() => ({ hidden: document.querySelectorAll('.lq-hide').length, copies: document.querySelectorAll('.lq-sheet,.rp-ghost').length }));
const startEmpty = async page => {
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top'); await page.waitForTimeout(900);
};

test('Start a session opens at its + in its colour (red in Mono), solid and readable, with no handle; the ✕ drains it back', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  const plus = page.locator('[data-act="start-menu"]:visible').first();
  const colour = await paint(plus);
  expect(colour).not.toBe(await paper(page));
  await plus.click();
  await settled(page);
  await expect(page.locator('#sheet')).toHaveClass(/\bat\b/);
  expect(await look(page)).toEqual({ dyed: true, bg: colour, blur: 'none' });
  expect(await legible(page)).toBeGreaterThanOrEqual(4.5);
  await expect(page.locator('#sheet .grab')).toBeHidden();
  /* the + it came out of is hidden while it's out */
  expect((await traces(page)).hidden).toBe(1);
  await page.locator('#sheet .xbtn').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect.poll(() => traces(page)).toEqual({ hidden: 0, copies: 0 });
  /* back to its own colours once it's put away */
  await expect(sp(page)).not.toHaveClass(/\blq-dye\b/);
});

test('Add exercise stands on its + in the bar, one solid colour; its header is clear until the list runs under it', async ({ page }) => {
  await capable(page);
  const data = benchHistory();
  for (const n of ['Incline Press', 'Dumbbell Fly', 'Cable Crossover', 'Barbell Row', 'Lat Pulldown', 'Seated Row', 'Overhead Press', 'Lateral Raise', 'Squat', 'Leg Press', 'Leg Curl', 'Barbell Curl', 'Dips'])
    data.exercises.push({ id: crypto.randomUUID(), name: n, muscle: 'Chest', kind: 'w' });
  await login(page, new FakeSupabase(data), 'A');
  await startEmpty(page);
  const plus = page.locator('[data-act="add-ex"]');
  await plus.click();
  await settled(page);
  const colour = await paint(plus);
  await expect(page.locator('#sheet')).toHaveClass(/\bat\b/);
  await expect(page.locator('#sheet')).not.toHaveClass(/\bhang\b/);
  /* its foot at the +'s, or 8px clear of the screen's, under the thumb that opened it */
  const at = await plus.boundingBox(), box = await sp(page).boundingBox(), vh = page.viewportSize().height;
  expect(Math.abs(box.y + box.height - Math.min(at.y + at.height, vh - 8))).toBeLessThanOrEqual(2);
  expect(await look(page)).toEqual({ dyed: true, bg: colour, blur: 'none' });
  expect(await legible(page)).toBeGreaterThanOrEqual(4.5);
  /* the header that stays put over the list has no colour of its own, so there's no strip above it or step below it */
  const edge = () => page.locator('.pk-top').evaluate((e, f) => { const c = getComputedStyle(e, '::before'); return { on: +c.opacity, bg: eval(f)(c.backgroundColor).rgb }; }, RGB);
  expect(await page.locator('.pk-top').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  expect((await edge()).on).toBe(0);
  /* the list runs under it: an edge comes up behind it in the panel's colour */
  await sp(page).evaluate(e => { e.scrollTop = 120; });
  await expect.poll(async () => (await edge()).on).toBe(1);
  expect((await edge()).bg).toBe(colour);
  await sp(page).evaluate(e => { e.scrollTop = 0; });
  await expect(page.locator('#sheet .grab')).toBeHidden();
  /* it's put away with a ✕, the right way up */
  expect(await page.locator('#sheet .xbtn path').first().getAttribute('d')).toBe('M6 6l12 12M18 6L6 18');
  expect(await page.locator('#sheet .xbtn .ico').evaluate(e => getComputedStyle(e).rotate)).toBe('none');
});

test('picking an exercise: the panel drains into the button it came from, now Log, and only then does Log show', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startEmpty(page);
  await page.locator('[data-act="add-ex"]').click();
  await settled(page);
  /* every frame from the pick until the liquid has landed */
  await page.evaluate(() => { const out = window.__lq = []; const t0 = performance.now();
    const f = () => { const go = document.querySelector('.lv-pan .lv-go'), c = document.querySelector('.lq-sheet .sp');
      out.push({ copy: !!c, shown: !!go && !go.classList.contains('lq-hide') });
      if (performance.now() - t0 < 1600) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await expect(page.locator('.lv-i')).toHaveCount(1);
  await page.waitForTimeout(1700);
  const frames = await page.evaluate(() => window.__lq);
  expect(frames.some(f => f.copy)).toBe(true);
  /* never the liquid and the button at once: that was two buttons */
  expect(frames.filter(f => f.copy && f.shown)).toEqual([]);
  expect(frames.at(-1)).toEqual({ copy: false, shown: true });
  await expect(page.locator('.lv-pan .lv-go')).toContainText('Log set 1');
  expect(await traces(page)).toEqual({ hidden: 0, copies: 0 });
});

test('a glass button and one the colour of a card open paper, with readable buttons; Reduce motion keeps a coloured one’s colour', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await startEmpty(page);
  /* the session's ⋯ is see-through: its menu is frosted, thick enough that nothing behind it reads through */
  await page.click('[data-act="sess-menu"]');
  await settled(page);
  const menu = await look(page);
  expect(menu.dyed).toBe(false); expect(menu.blur).toContain('blur(');
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  await page.waitForTimeout(800);
  /* Finish is the colour of a card: with nothing logged it asks on paper, not on a panel a shade off the page, and its
     Delete reads against its own colour */
  await page.locator('[data-act="finish"]').click();
  await settled(page);
  expect((await look(page)).dyed).toBe(false);
  const del = page.locator('#sheet .btn.danger'), lum = c => { const [r, g, b] = c.split(',').map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const [hi, lo] = [lum(await inkOf(del)), lum(await bgOf(del))].sort((p, q) => q - p);
  expect((hi + .05) / (lo + .05)).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  /* with Reduce motion nothing pours, but the panel is still its button's colour */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const plus = page.locator('[data-act="add-ex"]'), colour = await paint(plus);
  await plus.click();
  await expect(sp(page)).toBeVisible();
  expect((await look(page)).bg).toBe(colour);
  await page.locator('#sheet .xbtn').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(sp(page)).not.toHaveClass(/\blq-dye\b/);
});

/* a button the colour of the paper (the current-theme card in Settings) opens paper, not a panel a shade off the page */
test('a paper-coloured button opens paper', async ({ page }) => {
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.click('#nav [data-v="prefs"]');
  const card = page.locator('[data-act="th-pop"]').first();
  /* it is painted, in a shade of the paper */
  expect(await paint(card)).not.toBeNull();
  await card.click();
  const thx = page.locator('.thx');
  await expect(thx).toBeVisible();
  await expect.poll(() => thx.evaluate(e => e.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  await expect(thx).not.toHaveClass(/\blq-dye\b/);
});

/* Safari (every browser on an iPhone) says 4 cores for anything under 8 and never how much memory there is: that
   iPhone still gets the motion. Safari works out a panel's shape on the page's own thread but can move it on
   another, so a busy moment pulls the two apart; the panel moves by --lq-x/--lq-y, worked out with its shape, and
   switches slide by left. Safari frosts a whole box whatever its shape, so a glass panel frosts once it has landed. */
const iphone = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'vendor', { get: () => 'Apple Computer, Inc.' });
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => undefined });
});
const caught = (page, find) => page.evaluate(find => new Promise(r => {
  const t0 = performance.now(), pick = new Function('return ' + find)();
  const step = () => { const as = pick(); if (as.length) return r(as.map(a => ({ mv: !!(a.effect.target && a.effect.target.classList.contains('lq-mv')),
    props: [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(p => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)) })));
    if (performance.now() - t0 < 3000) requestAnimationFrame(step); else r([]); };
  step();
}), find.toString());

test('an iPhone gets the motion: a panel moves with its shape and lands as frosted glass; switches slide by left', async ({ page }) => {
  await iphone(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await expect(page.locator('html')).toHaveClass(/\blq\b/);
  await expect(page.locator('html')).not.toHaveClass(/\blite\b/);
  await startEmpty(page);
  /* the session's ⋯ opens a panel that moves with its shape */
  const pour = caught(page, () => { const el = document.querySelector('#sheet .sp'); return el ? el.getAnimations() : []; });
  await page.click('[data-act="sess-menu"]');
  const as = await pour, props = as.flatMap(a => a.props);
  expect(as.some(a => a.mv)).toBe(true);
  expect(props).toEqual(expect.arrayContaining(['--lq-x', '--lq-y', '--lq-s', 'clipPath']));
  await settled(page);
  expect((await look(page)).blur).toContain('blur(');
  await expect(sp(page)).not.toHaveClass(/\blq-mv\b/);
  await page.keyboard.press('Escape'); await expect(page.locator('#sheet')).toBeHidden();
  /* a segmented control's pill and a switch's knob go across as a lens over what's under them (lens.js). An iPhone moves a
     transform on a thread of its own but sizes on the page's, so the two must never be left to the browser to animate:
     the lens is placed and sized together, frame by frame */
  await page.goto('/settings'); await page.waitForTimeout(900);
  const seen = sel => page.evaluate(sel => new Promise(r => { const t0 = performance.now(), out = [];
    const step = () => { const l = document.querySelector(sel + ' > .lens'); if (l) out.push({ x: new DOMMatrix(l.style.transform).e, w: parseFloat(l.style.width), up: +l.style.getPropertyValue('--l'), own: l.getAnimations().length, words: l.querySelectorAll('.lz-l').length, hid: l.getAttribute('aria-hidden') });
      if ((out.length && !l) || performance.now() - t0 > 3000) return r(out); requestAnimationFrame(step); }; step(); }), sel);
  const pill = seen('.seg'); await page.waitForTimeout(60);
  const seg = page.locator('.seg.pill:visible').first(); await seg.locator('button:not(.on)').first().click();
  const pp = await pill;
  expect(pp.length).toBeGreaterThan(5);
  expect(Math.max(...pp.map(f => f.x)) - Math.min(...pp.map(f => f.x))).toBeGreaterThan(15);
  expect(Math.max(...pp.map(f => f.up))).toBeGreaterThan(.4);
  expect(pp.every(f => f.own === 0 && f.hid === 'true')).toBe(true);
  expect(pp[0].words).toBeGreaterThan(5);
  const knob = seen('.toggle'); await page.waitForTimeout(60);
  const tg = page.locator('.toggle:visible').first(); await tg.click();
  const kp = await knob;
  expect(kp.length).toBeGreaterThan(5); expect(kp.every(f => f.own === 0)).toBe(true);
  expect(Math.max(...kp.map(f => f.x)) - Math.min(...kp.map(f => f.x))).toBeGreaterThan(12);
  /* set down, it leaves nothing behind */
  await expect(page.locator('.lens')).toHaveCount(0);
  await tg.click();
});

/* the frames of the spring a panel moves on: how big what's in it is (--lq-s) and its outline, one by one */
const springOf = (page, sel) => page.evaluate(sel => new Promise(r => {
  const t0 = performance.now();
  const step = () => {
    const el = document.querySelector(sel), a = el && el.getAnimations().find(a => a.effect.getKeyframes().some(k => '--lq-s' in k));
    if (a) return r(a.effect.getKeyframes().map(k => ({ s: parseFloat(k['--lq-s']), clip: k.clipPath })));
    if (performance.now() - t0 < 3000) requestAnimationFrame(step); else r(null);
  };
  step();
}), sel);

test('a panel grows out of its button on a spring that settles without going visibly past, and goes back into it on one with no give', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/logbook'); await page.waitForTimeout(900);
  const btn = await page.locator('[data-act="lb-jump"]').boundingBox();
  const open = springOf(page, '#sheet .sp');
  await page.click('[data-act="lb-jump"]');
  const o = await open; expect(o).not.toBeNull();
  const s = o.map(k => k.s);
  /* a frame about every 16 ms, worked out in the app, so it moves the same in every browser */
  expect(s.length).toBeGreaterThan(20);
  await settled(page);
  /* it starts at the button's size (the panel scaled down until it is the button) and grows to its own */
  const box = await sp(page).boundingBox(), k0 = Math.min(1, Math.max(.04, btn.width / box.width, btn.height / box.height));
  expect(s[0]).toBeCloseTo(k0, 2); expect(s.at(-1)).toBe(1);
  /* morph fade's spring (420 ms, bounce .06) goes past by a hair at most: nothing you can see swells and settles */
  expect(Math.max(...s)).toBeLessThanOrEqual(1.001);
  s.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(s[i] - 1e-3));
  /* then its outline lets its shadow out */
  expect(o.at(-1).clip).toMatch(/^inset\(-48px/);
  /* closed, it goes back into the button and stays there, only ever shrinking */
  const close = springOf(page, '.lq-sheet .sp');
  await page.keyboard.press('Escape');
  const c = /** @type {{s:number}[]} */ (await close).map(k => k.s);
  expect(c[0]).toBe(1); expect(Math.min(...c)).toBeCloseTo(k0, 2); expect(c.at(-1)).toBeCloseTo(k0, 2);
  c.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(c[i] + 1e-4));
  await expect(page.locator('.lq-sheet')).toHaveCount(0);
});
