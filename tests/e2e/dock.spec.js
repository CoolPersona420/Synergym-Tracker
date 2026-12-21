/* The floating dock (phone): no bar, its icons over a band where the page blurs; sliding along them swells them like a
   Mac's dock (src/ui/dockdrag.js, its sums in tests/unit/dock.test.js); things that move fast carry a touch of motion blur that leaves nothing behind. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const day = n => new Date(Date.now() - n * 864e5).toISOString();
function many() {
  const ex = { id: crypto.randomUUID(), name: 'Bench Press', muscle: 'Chest', kind: 'w' };
  const sessions = Array.from({ length: 24 }, (_, k) => ({ id: crypto.randomUUID(), name: 'Push', started_at: day(k * 2 + 1), ended_at: day(k * 2 + 0.95),
    items: [{ id: 'i' + k, exId: ex.id, sets: [1, 2, 3].map(s => ({ id: `s${k}${s}`, w: 60 + k, r: 8, done: true })) }] }));
  return new FakeSupabase({ defaults: [], exercises: [ex], sessions });
}
const scrollSteps = (page, dy, n = 8) => page.evaluate(async ([dy, n]) => {
  for (let i = 0; i < n; i++) { scrollBy(0, dy); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  return scrollY;
}, [dy, n]);
const capable = page => page.addInitScript(() => {
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
});

test('phone: behind the dock the page fades into its colour, solid at the foot of the screen, and the band stays with the dock', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A');
  await page.goto('/history');
  await expect(page.locator('.nav-i.on')).toBeVisible();
  const veil = page.locator('#app > .dock-veil');
  await expect(veil).toHaveCount(1);
  const v = await veil.evaluate(el => { const r = el.getBoundingClientRect(), n = document.querySelector('#nav').getBoundingClientRect(), c = getComputedStyle(el);
    return { top: r.top, bottom: innerHeight - r.bottom, navTop: n.top, z: +c.zIndex, nz: +getComputedStyle(document.querySelector('#nav')).zIndex, pe: c.pointerEvents,
      bf: c.backdropFilter, layers: el.children.length, image: c.backgroundImage }; });
  /* it reaches from the foot of the screen to well above the icons, under the dock, and never takes a tap */
  expect(v.bottom).toBeLessThanOrEqual(0.5); expect(v.top).toBeLessThan(v.navTop - 40); expect(v.z).toBeLessThan(v.nz); expect(v.pe).toBe('none');
  /* painted, not blurred: a fade from clear to the page colour, with nothing inside it */
  expect(v.bf).toBe('none'); expect(v.layers).toBe(0);
  expect(v.image).toMatch(/^linear-gradient\(rgba\(0, 0, 0, 0\), .* 70%\)$/);
  /* scrolling down, it stays at the foot of the screen with the dock, the whole way */
  expect(await scrollSteps(page, 40)).toBeGreaterThan(200);
  expect(await veil.evaluate(el => Math.round(innerHeight - el.getBoundingClientRect().bottom))).toBe(0);
  expect(await page.locator('#nav').evaluate(el => el.getBoundingClientRect().top)).toBe(v.navTop);
  /* in a session there is no dock, and no band */
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await expect(veil).toBeHidden();
});

test('phone: changing tab, the band behind the dock stays put the whole way', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A');
  await page.goto('/history');
  await expect(page.locator('.nav-i.on')).toBeVisible();
  await page.waitForTimeout(600);
  /* a slow change, to look at it halfway */
  await page.addStyleTag({ content: 'html[data-nav]::view-transition-old(root),html[data-nav]::view-transition-new(root){animation-duration:4s!important}' });
  await page.click('#nav [data-v="exercises"]');
  await expect(page.locator('html')).toHaveClass(/\bvt\b/);
  await page.waitForTimeout(400);
  /* while the page is a picture, the band is lifted out of it and held where it is: it neither moves nor fades */
  const mid = await page.evaluate(() => {
    const veil = document.querySelector('.dock-veil'), r = veil.getBoundingClientRect(), H = document.documentElement, g = getComputedStyle(H, '::view-transition-group(veil)');
    return { name: getComputedStyle(veil).viewTransitionName, still: g.animationName === 'none' && getComputedStyle(H, '::view-transition-new(veil)').animationName === 'none',
      old: getComputedStyle(H, '::view-transition-old(veil)').display, size: [Math.round(parseFloat(g.width)), Math.round(parseFloat(g.height))], box: [Math.round(r.width), Math.round(r.height)] };
  });
  expect(mid.name).toBe('veil'); expect(mid.still).toBe(true); expect(mid.old).toBe('none');
  expect(mid.size).toEqual(mid.box);
  /* once it has changed, nothing is lifted out any more, and the band is the same fade */
  await expect(page.locator('html')).not.toHaveClass(/\bvt\b/, { timeout: 8000 });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).viewTransitionName)).toBe('none');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).backgroundImage)).toMatch(/^linear-gradient\(.* 70%\)$/);
});

test('phone: changing tab, the icon hops; the page fades up with no blur, a sheet pours from its button, and nothing is left blurred', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  /* what animates while the tab changes */
  const seen = page.evaluate(() => new Promise(r => {
    const out = new Set(), t0 = performance.now();
    const step = () => {
      for (const a of document.getAnimations()) {
        const t = a.effect && a.effect.target, pe = a.effect && a.effect.pseudoElement;
        const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        const blur = kf.some(k => /blur/.test(k.filter || ''));
        if (pe && /view-transition-new\(root\)/.test(pe)) out.add(blur ? 'page-blur' : 'page-fade');
        if (t && t.tagName === 'svg' && t.closest('.nav-i[data-v="history"]') && kf.some(k => k.translate && k.translate !== '0 0' && k.translate !== '0px 0px')) out.add('hop');
      }
      if (performance.now() - t0 < 900) requestAnimationFrame(step); else r([...out]);
    };
    requestAnimationFrame(step);
  }));
  await page.waitForTimeout(30);
  await page.click('#nav [data-v="history"]');
  expect((await seen).sort()).toEqual(['hop', 'page-fade']);
  await expect(page).toHaveURL(/\/history$/);
  await page.waitForTimeout(700);
  /* no dot: the new tab is marked by its icon alone, and nothing on the dock is left blurred */
  await expect(page.locator('#nav .nav-glow')).toHaveCount(0);
  await expect(page.locator('#nav .nav-i.on')).toHaveAttribute('data-v', 'history');
  expect(await page.evaluate(() => [...document.querySelectorAll('#nav .nav-i, #nav .nav-i svg')].every(e => getComputedStyle(e).filter === 'none' || !/blur/.test(getComputedStyle(e).filter)))).toBe(true);
  /* a sheet pours out of its button (a clip that grows from the button) and settles with no filter or clip left on
     it (a filter would keep anything glassy inside it from seeing through) */
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  const sp = page.locator('#sheet .sp'); await expect(sp).toBeVisible();
  await page.waitForTimeout(40);
  const kf = await sp.evaluate(el => el.getAnimations().flatMap(a => a.effect.getKeyframes()).map(k => (k.filter || '') + ' ' + (k.clipPath || '')).join(' '));
  expect(kf).toMatch(/inset\(/);
  await expect.poll(() => sp.evaluate(el => getComputedStyle(el).filter)).toBe('none');
  await expect.poll(() => sp.evaluate(el => getComputedStyle(el).clipPath)).toBe('none');
});

test('phone: on a lite device the band is the same fade, and nothing in the app moves with motion blur', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await page.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); });
  await login(page, new FakeSupabase({ ...benchHistory(), profile: { theme: 'nord' } }), 'A');
  await expect(page.locator('html')).toHaveClass(/\blite\b/);
  const v = await page.evaluate(() => { const el = document.querySelector('.dock-veil'), c = getComputedStyle(el);
    /* every @keyframes in the app, nested ones too; the brush title is a paint stroke, not motion */
    const walk = rules => [...rules].flatMap(r => r.cssRules && !(r instanceof CSSKeyframesRule) ? walk(r.cssRules) : [r]);
    const kf = [...document.styleSheets].flatMap(sh => { try { return walk(sh.cssRules); } catch { return []; } }).filter(r => r instanceof CSSKeyframesRule);
    return { image: c.backgroundImage, layers: el.children.length, n: kf.length, blurs: kf.filter(r => r.name !== 'g-brush' && /blur\(/.test(r.cssText)).map(r => r.name) }; });
  /* Nord's page colour, solid at the foot */
  expect(v.image).toContain('rgb(46, 52, 64) 70%');
  expect(v.layers).toBe(0);
  expect(v.n).toBeGreaterThan(10);
  expect(v.blurs).toEqual([]);
});

test('phone: in every theme the dock reads without its dot, and so do the dial\'s ruler and the rest time', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  test.setTimeout(90000);
  /* reduced motion: a theme applies at once, with no reveal to wait for */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.click('#nav [data-v="prefs"]');
  await page.locator('[data-act="th-pop"]').first().click();
  const ids = await page.locator('[data-act="d-theme"][data-t]').evaluateAll(els => els.map(e => e.dataset.t).filter(t => t !== 'auto'));
  expect(ids.length).toBeGreaterThanOrEqual(18);
  /* the colours as drawn: any CSS colour through a canvas, then contrast as WCAG counts it. The name tag, the ruler and
     the rest time are measured on stand-ins with their classes, so nothing has to be open */
  const measure = () => page.evaluate(() => {
    const x = document.createElement('canvas').getContext('2d');
    const rgb = c => { x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
    const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const cr = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + .05) / (q + .05); };
    const nav = document.querySelector('#nav'), root = getComputedStyle(document.documentElement), bg = root.getPropertyValue('--bg'), surface = root.getPropertyValue('--surface');
    const probe = (html, at) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; at.append(el); return el; };
    const tip = probe('<span class="nav-tip">Tab</span>', nav), tape = probe('<div class="dial-tape"><i class="dt-m"></i></div>', document.body), rest = probe('<span class="tsum rest">01:30</span>', document.body);
    const c = el => getComputedStyle(el), on = c(nav.querySelector('.nav-i.on')).color, idle = c(nav.querySelector('.nav-i:not(.on)')).color;
    const out = { idle: cr(idle, bg), on: cr(on, bg), apart: cr(on, idle), tip: cr(c(tip).color, c(tip).backgroundColor),
      ruler: cr(c(tape).color, c(tape).backgroundColor), rulerNumbers: cr(c(tape.firstChild).color, c(tape).backgroundColor), rest: cr(c(rest).color, surface) };
    tip.remove(); tape.remove(); rest.remove();
    return out;
  });
  for (const id of ids) {
    await page.locator(`[data-act="d-theme"][data-t="${id}"]`).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe(id);
    const m = await measure(), at = `${id}: ${JSON.stringify(m)}`;
    /* the icons stand clear of the band (3:1, as for any graphic); the tab you're on stands apart from the rest */
    expect(m.idle, at).toBeGreaterThanOrEqual(3); expect(m.on, at).toBeGreaterThanOrEqual(4.5); expect(m.apart, at).toBeGreaterThanOrEqual(2.2);
    /* the name above the finger, the ruler's numbers, and the rest time (big and bold: 3:1) */
    expect(m.tip, at).toBeGreaterThanOrEqual(4.5); expect(m.ruler, at).toBeGreaterThanOrEqual(4.5); expect(m.rulerNumbers, at).toBeGreaterThanOrEqual(4.5);
    expect(m.rest, at).toBeGreaterThanOrEqual(3);
  }
});
