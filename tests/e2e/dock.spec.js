/* The floating dock (phone): no bar, its icons over a band where the page fades, one capsule under the tab you're on.
   Press, slide and hold are src/ui/dockdrag.js, its sums in tests/unit/dock.test.js; things that move fast carry a touch of motion blur that leaves nothing behind. */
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
  /* it reaches from the foot of the screen to above the dock, under the dock, and never takes a tap */
  expect(v.bottom).toBeLessThanOrEqual(0.5); expect(v.top).toBeLessThan(v.navTop - 20); expect(v.z).toBeLessThan(v.nz); expect(v.pe).toBe('none');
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

test('phone: changing tab, the dock, its band and the session bar are no part of what moves, so their glass stays on', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A');
  await page.locator('[data-act="start-menu"]:visible').first().click(); await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.goBack(); await expect(page.locator('#nav > .mini')).toBeVisible(); await page.waitForTimeout(700);
  /* a slow change, to look at it on its way */
  await page.addStyleTag({ content: '#view:is(.pg-in,.pg-out){animation-duration:3s!important}' });
  await page.click('#nav [data-v="exercises"]');
  await expect(page.locator('#view')).toHaveClass(/\bpg-in\b/);
  const mid = await page.evaluate(() => {
    const moving = document.getAnimations().map(a => /** @type {KeyframeEffect} */ (a.effect)), bar = document.querySelector('#nav > .mini'), off = [];
    /* what would cut the frost off from the page behind it, on the bar or anything it is in */
    for (let e = bar; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.opacity !== '1' || c.filter !== 'none' || c.mixBlendMode !== 'normal' || c.clipPath !== 'none' || !/^(none|root)$/.test(c.viewTransitionName) || (e !== bar && c.backdropFilter !== 'none') || /opacity|filter/.test(c.willChange)) off.push(e.id || e.className); }
    return { page: moving.some(f => f?.target?.id === 'view'), pictures: moving.some(f => /view-transition/.test(f?.pseudoElement || '')), veil: document.querySelector('.dock-veil').getAnimations().length, nav: document.querySelector('#nav').getAnimations().length, off,
      frost: getComputedStyle(bar, '::before').backdropFilter };
  });
  expect(mid).toMatchObject({ page: true, pictures: false, veil: 0, nav: 0, off: [] }); expect(mid.frost).toMatch(/blur/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-veil')).backgroundImage)).toMatch(/^linear-gradient\(.* 70%\)$/);
});

test('phone: back on a tab, the glass has the colours beside it from the first moment', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A');
  await page.locator('[data-act="start-menu"]:visible').first().click(); await page.click('[data-st-foot="0"]'); await page.waitForSelector('.s-top');
  await page.goBack(); await expect(page.locator('#nav > .mini')).toBeVisible(); await page.waitForTimeout(1200);
  const rim = () => page.evaluate(() => { const g = /** @type {HTMLElement} */ (document.querySelector('#nav > .mini > .gl.on')); return g ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => g.style.getPropertyValue('--e' + i)).join(' ') : ''; });
  const was = await rim(); expect(was).toMatch(/0\.\d+\)/);
  await page.click('#nav [data-v="splits"]'); await page.waitForTimeout(900);
  const first = page.evaluate(() => new Promise(r => { const v = document.getElementById('view'), look = () => { if (v.dataset.page !== 'today') return requestAnimationFrame(look);
    const g = /** @type {HTMLElement} */ (document.querySelector('#nav > .mini > .gl.on')); r([0, 1, 2, 3, 4, 5, 6, 7].map(i => g.style.getPropertyValue('--e' + i)).join(' ')); }; look(); }));
  await page.click('#nav [data-v="today"]'); expect(await first).toBe(was);
  await page.waitForTimeout(900); expect(await rim()).toBe(was);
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
        if (pe && /view-transition/.test(pe)) out.add('picture');
        if (t && t.id === 'view' && kf.some(k => 'opacity' in k)) out.add(blur ? 'page-blur' : 'page-fade');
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

/* where the capsule is, against the middle of a tab */
const off = (page, v) => page.evaluate(v => { const m = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; return Math.abs(m(document.querySelector('.dock-c s')) - m(document.querySelector(`#nav [data-v="${v}"]`))); }, v);
const at = async (page, v) => { const b = await page.locator(`#nav [data-v="${v}"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

test('phone: the capsule stands under the tab you\'re on, on every tab, and goes with the finger', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  for (const v of ['history', 'prefs', 'splits', 'today']) { await page.click(`#nav [data-v="${v}"]`); await expect.poll(() => off(page, v), { message: v }).toBeLessThan(1.5); }
  /* on a page that belongs to a tab it stays under it */
  await page.click('#nav [data-v="exercises"]'); await page.locator('[data-act="open-ex"]').first().click(); await expect(page).toHaveURL(/\/exercises\//);
  await expect.poll(() => off(page, 'exercises')).toBeLessThan(1.5);
  const [x, y] = await at(page, 'exercises'), [x2] = await at(page, 'today');
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x2, y, { steps: 10 });
  await expect.poll(() => off(page, 'today')).toBeLessThan(4);
  await page.mouse.up(); await expect(page).toHaveURL(/\/$/); await expect.poll(() => off(page, 'today')).toBeLessThan(1.5);
});

test('phone: sliding from Settings, the tabs hold their places under the finger and the + waits; then they close up', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.click('#nav [data-v="prefs"]'); await expect(page.locator('body')).toHaveClass(/on-prefs/); await page.waitForTimeout(1300);
  const [x, y] = await at(page, 'prefs'), [x2] = await at(page, 'history');
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x2, y, { steps: 8 });
  await expect(page).toHaveURL(/\/(history|logbook)$/); await page.waitForTimeout(900);
  const swollen = await at(page, 'prefs');
  expect(Math.abs(swollen[0] - x)).toBeLessThan(15);
  expect(await page.locator('.nav-train').evaluate(e => +getComputedStyle(e).opacity)).toBe(0);
  await page.mouse.up();
  await expect.poll(async () => x - (await at(page, 'prefs'))[0]).toBeGreaterThan(50);
  await expect.poll(() => page.locator('.nav-train').evaluate(e => +getComputedStyle(e).opacity)).toBe(1);
});

test('phone: press a tab for its name; hold it for a menu of its latest above the dock, and slide onto a line to pick it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A');
  const [x, y] = await at(page, 'history');
  await page.mouse.move(x, y); await page.mouse.down();
  await expect(page.locator('#nav')).toHaveClass(/named/); await expect(page.locator('#nav .nav-tip')).toHaveText('Logbook');
  /* held on, the glass under the tab opens into its menu: the calendar, then the latest sessions with their day, the
     newest nearest the finger. It stands over the dock, not on it */
  const rows = page.locator('#hold.on .hm-list:not([aria-hidden="true"]) .hm-row'); await expect(rows).toHaveCount(4);
  await expect(page.locator('#nav')).not.toHaveClass(/named/); await expect(page.locator('#nav')).toHaveClass(/held/);
  await expect(rows.first()).toContainText('Calendar'); await expect(rows.last()).toContainText('Push');
  await page.waitForTimeout(600);
  const top = await rows.first().boundingBox(), low = await rows.last().boundingBox(), nav = await page.locator('#nav').boundingBox();
  expect(low.y + low.height).toBeLessThan(nav.y); expect(top.x).toBeGreaterThanOrEqual(8); expect(top.y).toBeGreaterThan(40);
  /* the finger is still down: the line under it lights up, and letting go picks it */
  await page.mouse.move(top.x + 40, top.y + top.height / 2, { steps: 6 });
  await expect(rows.first()).toHaveClass(/hot/); await page.mouse.up();
  await expect(page.locator('#hold')).toBeHidden(); await expect(page).toHaveURL(/\/logbook$/);
  /* let go without moving and it stays open, and the tab itself doesn't open; a tap picks */
  const [hx] = await at(page, 'exercises'); await page.mouse.move(hx, y); await page.mouse.down(); await expect(rows.last()).toContainText('Bench Press'); await page.mouse.up();
  await page.waitForTimeout(500); await expect(rows.last()).toBeVisible(); await expect(page).toHaveURL(/\/logbook$/);
  await rows.last().click(); await expect(page).toHaveURL(/\/exercises\//);
});

test('phone: every tab has a menu, and a right-click or the menu key opens it too', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  const want = { today: /Rest today/, splits: /New split/, exercises: /Bench Press/, history: /Calendar/, prefs: /All themes/ };
  for (const [v, re] of Object.entries(want)) {
    await page.locator(`#nav [data-v="${v}"]`).click({ button: 'right' });
    await expect(page.locator('#hold.on'), v).toContainText(re);
    /* the keyboard is on its line nearest the dock; the arrows move, Escape closes */
    await expect(page.locator('#hold :focus')).toHaveCount(1);
    await page.keyboard.press('ArrowUp'); await expect(page.locator('#hold :focus')).toHaveCount(1);
    await page.keyboard.press('Escape'); await expect(page.locator('#hold')).toBeHidden();
  }
  await page.locator('#nav [data-v="prefs"]').click({ button: 'right' });
  await page.waitForTimeout(500); await page.locator('#hold .hm-row', { hasText: 'All themes' }).click(); await expect(page.locator('.thx')).toBeVisible();
});

test('phone: sliding along the dock with a menu open brings up the next tab’s menu, and letting go off it closes it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A'); await page.waitForTimeout(700);
  const [x, y] = await at(page, 'history'), [x2] = await at(page, 'exercises'), menu = page.locator('#hold.on');
  await page.mouse.move(x, y); await page.mouse.down(); await expect(menu).toContainText('Calendar');
  await page.mouse.move(x2, y, { steps: 6 }); await expect(menu.locator('.hm-row', { hasText: 'New exercise' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.mouse.move(200, 120, { steps: 6 }); await page.mouse.up();
  await expect(page.locator('#hold')).toBeHidden(); await expect(page).toHaveURL(/\/$/);
});

test('phone: a theme is tried on from Settings’ menu while the finger is on it, and kept only where it lifts', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  const fake = many(); await login(page, fake, 'A'); await page.waitForTimeout(700);
  const worn = () => page.evaluate(() => document.documentElement.dataset.theme || ''), was = await worn();
  const [x, y] = await at(page, 'prefs'), dot = page.locator('#hold.on .sw [data-t="nord"]');
  await page.mouse.move(x, y); await page.mouse.down(); await expect(dot).toBeVisible(); await page.waitForTimeout(500);
  const b = await dot.boundingBox(), over = () => page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await over(); await expect.poll(worn).toBe('nord');
  /* off it, the old one is back; nothing was saved */
  await page.mouse.move(200, 100, { steps: 6 }); await expect.poll(worn).toBe(was);
  expect(fake.profiles[0].theme || 'auto').not.toBe('nord');
  await over(); await page.mouse.up();
  await expect.poll(() => fake.profiles[0].theme).toBe('nord'); expect(await worn()).toBe('nord');
});

test('phone: on a lite device a slide turns the page only when you let go', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await page.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  const [x, y] = await at(page, 'today'), [x2] = await at(page, 'splits');
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x2, y, { steps: 5 }); await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/$/); await page.mouse.up(); await expect(page).toHaveURL(/\/splits$/);
});

test('phone: quick taps along the dock all count: a page still changing takes none of them, and none opens twice', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, new FakeSupabase(benchHistory()), 'A'); await page.waitForTimeout(700);
  const cdp = await page.context().newCDPSession(page), T = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  const p = {}; for (const v of ['today', 'splits', 'exercises', 'history']) p[v] = await at(page, v);
  const tap = async v => { await T('touchStart', p[v]); await page.waitForTimeout(30); await T('touchEnd'); };
  const n = await page.evaluate(() => history.length);
  for (const v of ['splits', 'exercises', 'history', 'exercises']) { await tap(v); await page.waitForTimeout(120); expect(new URL(page.url()).pathname).toBe('/' + v); }
  expect(await page.evaluate(() => history.length)).toBe(n + 4);
  /* a slide begun while the page changes is the dock's too, and so is a hold: its menu stays when the finger lifts */
  await tap('today'); await page.waitForTimeout(90);
  await T('touchStart', p.today); for (let i = 1; i <= 10; i++) await T('touchMove', [p.today[0] + (p.history[0] - p.today[0]) * i / 10, p.today[1]]);
  await expect(page).toHaveURL(/\/history$/); await expect(page.locator('#nav')).toHaveClass(/drag/); await T('touchEnd'); await page.waitForTimeout(800);
  await tap('splits'); await page.waitForTimeout(90); await T('touchStart', p.exercises); await expect(page.locator('#hold.on')).toContainText('Bench Press'); await T('touchEnd');
  await page.waitForTimeout(500); await expect(page.locator('#hold.on')).toBeVisible(); await expect(page).toHaveURL(/\/splits$/);
});

test('phone: with a finger, a menu held open stays when you let go, on every tab, and its line can be tapped', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A'); await page.waitForTimeout(700);
  const cdp = await page.context().newCDPSession(page), T = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  const menu = page.locator('#hold.on');
  for (const v of ['today', 'splits', 'exercises', 'prefs', 'history']) {
    await T('touchStart', await at(page, v)); await expect(menu, v).toBeVisible(); await page.waitForTimeout(400); await T('touchEnd');
    await page.waitForTimeout(600); await expect(menu, v).toBeVisible();
    if (v !== 'history') { await page.touchscreen.tap(20, 60); await expect(page.locator('#hold'), v).toBeHidden(); await page.waitForTimeout(300); }
  }
  await page.waitForTimeout(300); const b = await menu.locator('.hm-row', { hasText: 'Calendar' }).boundingBox(); await page.touchscreen.tap(b.x + 40, b.y + b.height / 2);
  await expect(page).toHaveURL(/\/logbook$/);
});

test('phone: the tab you are on is drawn solid, the others in outline, and sliding takes it along', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the phone dock');
  await capable(page);
  await login(page, many(), 'A'); await page.waitForTimeout(700);
  const solid = () => page.evaluate(() => [...document.querySelectorAll('#nav > .nav-i')].filter(b => b.offsetParent && [...b.querySelectorAll('.so')].some(p => getComputedStyle(p).fillOpacity === '1')).map(b => b.dataset.v));
  await expect.poll(solid).toEqual(['today']);
  await page.click('#nav [data-v="history"]'); await expect.poll(solid).toEqual(['history']);
  await page.waitForTimeout(900);
  const [x, y] = await at(page, 'history'), [x2] = await at(page, 'splits');
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move((x + x2) / 2, y, { steps: 6 }); await page.mouse.move(x2, y, { steps: 6 });
  /* under the glass it's the glass that shows it solid (docklens.js): the icons outside it are all in outline */
  const inGlass = () => page.evaluate(() => { const g = document.querySelector('#nav .dock-c s').getBoundingClientRect(), mid = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, disc = [...document.querySelectorAll('#nav .dz-r')].pop();
    return getComputedStyle(disc).opacity === '1' ? [...disc.querySelectorAll('.dz-i')].filter(i => mid(i) > g.left && mid(i) < g.right).map(i => i.style.getPropertyValue('--i')) : []; });
  await expect.poll(inGlass).toEqual(['1']); await expect.poll(solid).toEqual([]);
  await page.mouse.up(); await expect.poll(solid).toEqual(['splits']);
});
