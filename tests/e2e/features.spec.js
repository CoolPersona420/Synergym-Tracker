import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const phoneOnly = info => test.skip(info.project.name !== 'phone', 'phone only');

test('online onboarding: six steps, theme choice saved, then the tour', async ({ page }) => {
  const fake = new FakeSupabase({ profile: { onboarded: false, username: null, display_name: null } });
  await fake.attach(page, 'A');
  await page.goto('/');
  await page.fill('#f-auth [name=email]', fake.email); await page.fill('#f-auth [name=password]', fake.password);
  await page.click('#f-auth button[type=submit]');
  await page.waitForSelector('#f-ob2');
  await expect(page.locator('.ob-head .lbl')).toContainText('Step 2 of 6');
  await page.fill('#f-ob2 [name=name]', 'Robin'); await page.fill('#f-ob2 [name=username]', 'robin_lifts');
  await page.click('#f-ob2 button[type=submit]');
  await page.click('[data-act="ob-pick"][data-k="exp"][data-v="intermediate"]'); await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-pick"][data-k="goal"][data-v="muscle"]'); await page.click('[data-act="ob-pick"][data-k="days"][data-v="4"]'); await page.click('[data-act="ob-next"]');
  await expect(page.locator('.opt.on')).toContainText('Upper / Lower');
  await page.click('[data-act="ob-next"]');
  await expect(page.locator('.ob-head .lbl')).toContainText('Step 6 of 6');
  await page.click('[data-act="th-pop"]'); await page.click('[data-act="ob-theme"][data-t="volt"]'); await page.click('[data-act="thx-close"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'volt');
  await page.click('[data-act="ob-finish"]');
  await expect(page.locator('.tour')).toBeVisible();
  await expect.poll(() => fake.profiles[0].theme).toBe('volt');
  expect(fake.profiles[0].onboarded).toBe(true);
  expect(fake.profiles[0].weekly_target).toBe(4);
  await page.locator('#sheet-body [data-act="close"]', { hasText: 'Skip' }).click();
});

test('the user guide opens from Settings and switches between phone and desktop', async ({ page }) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings');
  await page.locator('[data-act="nav"][data-v="guide"]').click();
  await expect(page).toHaveURL(/\/guide$/);
  await page.waitForSelector('.guide-sec');
  expect(await page.locator('.guide-sec').count()).toBeGreaterThanOrEqual(8);
  await page.click('[data-act="guide-dev"][data-v="desktop"]');
  await expect(page.locator('#g-around')).toContainText('sidebar');
  await page.click('[data-act="guide-dev"][data-v="phone"]');
  await expect(page.locator('#g-around')).toContainText('dock');
  await page.click('[data-act="guide-jump"][data-id="plates"]');
  await expect(page.locator('#g-plates')).toHaveAttribute('open', '');
  await page.click('[data-act="tour"]');
  await expect(page.locator('.tour')).toBeVisible();
});

test('phone: a floating icon dock, no bar behind it, with the session button beside it; on Settings the tabs spread into its place', async ({ page }, info) => {
  phoneOnly(info);
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.waitForTimeout(700);
  const geo = () => page.evaluate(() => { const n = document.querySelector('#nav'), r = n.getBoundingClientRect(), f = n.querySelector('.nav-train .ring').getBoundingClientRect(), on = n.querySelector('.nav-i.on'), idle = n.querySelector('.nav-i:not(.on)');
    const tabs = [...n.querySelectorAll('.nav-i')].filter(b => b.offsetWidth).map(b => b.getBoundingClientRect()), last = tabs[tabs.length - 1], cs = getComputedStyle(n);
    return { left: r.left, bottom: innerHeight - r.bottom, fabLeft: f.left, fabMid: f.top + f.height / 2, mid: r.top + r.height / 2,
      onInk: getComputedStyle(on).color, idleInk: getComputedStyle(idle).color, onStroke: parseFloat(getComputedStyle(on.querySelector('svg')).strokeWidth), idleStroke: parseFloat(getComputedStyle(idle.querySelector('svg')).strokeWidth), lastRight: last.right, lastMid: last.left + last.width / 2,
      bg: cs.backgroundColor, img: cs.backgroundImage, bf: cs.backdropFilter, before: getComputedStyle(n, '::before').content, label: getComputedStyle(n.querySelector('.nav-i .roll')).width }; });
  const home = await geo();
  /* no bar: nothing is drawn behind the icons; centred as a group, floating; the button just right of them, level with them; names hidden */
  expect(home.bg).toBe('rgba(0, 0, 0, 0)'); expect(home.img).toBe('none'); expect(home.bf).toBe('none'); expect(home.before).toBe('none');
  await expect(page.locator('#nav .nav-end')).toHaveCount(0);
  expect(home.left).toBeGreaterThan(10); expect(home.bottom).toBeGreaterThanOrEqual(10);
  expect(home.fabLeft).toBeGreaterThan(home.lastRight - 1); expect(Math.abs(home.fabMid - home.mid)).toBeLessThan(2);
  /* no dot or circle marks the tab you're on: its icon does, darker and bolder than the rest */
  await expect(page.locator('#nav .nav-glow')).toHaveCount(0);
  expect(home.onInk).not.toBe(home.idleInk); expect(home.onStroke).toBeGreaterThan(home.idleStroke);
  expect(home.label).toBe('1px');
  await page.locator('.nav-train').evaluate(el => { el.dataset.mark = 'same'; });
  /* the tabs are the same buttons on every page, so they can glide apart */
  await page.locator('#nav [data-v="history"]').evaluate(el => { el.dataset.mark = 'kept'; });
  await page.click('#nav [data-act="nav"][data-v="prefs"]');
  const mid = await page.waitForFunction(() => { const o = +getComputedStyle(document.querySelector('.nav-train')).opacity; return o > 0 && o < 1 ? o : null; }, null, { timeout: 2000 }).then(h => h.jsonValue(), () => null);
  await page.waitForTimeout(1300);
  const after = await page.locator('.nav-train').evaluate(el => ({ mark: el.dataset.mark, op: getComputedStyle(el).opacity, vis: getComputedStyle(el).visibility }));
  expect(after.mark).toBe('same');
  expect(await page.locator('#nav [data-v="history"]').getAttribute('data-mark')).toBe('kept');
  expect(after.op).toBe('0'); expect(after.vis).toBe('hidden');
  expect(mid).not.toBeNull();
  /* on Settings the left edge stays and the tabs spread into the +'s place */
  const prefs = await geo();
  expect(Math.abs(prefs.left - home.left)).toBeLessThan(1); expect(prefs.lastMid - home.lastMid).toBeGreaterThan(40);
  await page.click('#nav [data-act="nav"][data-v="today"]');
  await page.waitForTimeout(1100);
  expect(await page.locator('.nav-train').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
  expect((await geo()).left).toBeGreaterThan(10);
});

test('phone: Home widgets are all the same size and, scrolled all the way up, fill the screen down to the blur behind the dock', async ({ page }, info) => {
  phoneOnly(info);
  const fake = new FakeSupabase({ ...benchHistory(), profile: { widgets: ['week:s', 'intensity:l', 'recent:m', 'bw:s'] } });
  await login(page, fake, 'A');
  await page.waitForTimeout(800);
  /* the page snaps to the top or to the cards, and the greeting scrolls away whole, without fading */
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toMatch(/^y( proximity)?$/);
  expect(await page.locator('.hero .display').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const cards = [...document.querySelectorAll('#dash > .w')].map(c => ({ width: c.offsetWidth, height: c.offsetHeight })); const edit = document.querySelector('#view .home-edit').getBoundingClientRect(), nav = document.querySelector('#nav').getBoundingClientRect(); return { w: cards.map(c => Math.round(c.width)), h: cards.map(c => Math.round(c.height)), top: Math.round(document.querySelector('#dash > .w').getBoundingClientRect().top), gap: Math.round(Math.min(nav.top, document.querySelector('#nav .nav-train').getBoundingClientRect().top, document.querySelector('#app > .dock-veil').getBoundingClientRect().top) - edit.bottom) }; });
  expect(new Set(r.w).size).toBe(1);
  expect(new Set(r.h).size).toBe(1);
  expect(r.h[0]).toBeGreaterThanOrEqual(240);
  /* a card from just under the top of the screen (the status bar, on a phone that has one)... */
  expect(r.top).toBeGreaterThanOrEqual(8);
  expect(r.top).toBeLessThan(24);
  /* ...down to the band behind the dock where the page blurs (it reaches above the dock and its new-session button), and
     not into it: Edit home ends sharp, just above it */
  expect(r.gap).toBeLessThan(60);
  expect(r.gap).toBeGreaterThanOrEqual(0);
  /* only Home snaps */
  await page.locator('#nav .nav-i[data-v="history"]').click(); await expect(page.locator('.h1')).toHaveText(/Logbook/i);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe('none');
});

test('quick splash on phones only', async ({ page }, info) => {
  await page.route(/\.supabase\.co\//, r => r.abort());
  await page.goto('/');
  if (info.project.name === 'phone') {
    await expect(page.locator('#qsplash')).toHaveCount(1);
    await expect(page.locator('#qsplash')).toHaveCount(0, { timeout: 4000 });
  } else {
    await page.waitForTimeout(400);
    await expect(page.locator('#qsplash')).toHaveCount(0);
  }
  await expect(page.locator('#f-auth')).toBeVisible();
});

test('Settings › About shows the version from package.json, marked as alpha', async ({ page }) => {
  const { readFileSync } = await import('node:fs');
  const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.goto('/settings');
  const row = page.locator('.srow', { hasText: 'Version' });
  await expect(row.locator('.ver')).toContainText('v' + version.split('-')[0]);
  if (version.includes('alpha')) { await expect(row.locator('.badge')).toHaveText('alpha'); await expect(page.locator('.sg', { hasText: 'Source code on GitHub' })).toContainText('early alpha'); }
  await expect(row).toContainText('Build ');
});

test('widget sizes are offered on wider screens only', async ({ page }, info) => {
  const fake = new FakeSupabase(benchHistory());
  await login(page, fake, 'A');
  await page.click('[data-act="edit-home"]');
  await page.waitForSelector('.wrow');
  const phone = info.project.name === 'phone';
  await expect(page.locator('.wrow .wsz')).toHaveCount(phone ? 0 : 6);
  await page.keyboard.press('Escape');
  await page.goto('/w/week');
  await expect(page.locator('.wf-size')).toHaveCount(phone ? 0 : 1);
});

test('on a lite device (no blur) the band behind the phone dock is painted in the page colour, solid at the foot', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await login(page, new FakeSupabase({ ...benchHistory(), profile: { theme: 'nord' } }), 'A');
  await page.evaluate(() => document.documentElement.classList.add('lite'));
  const v = await page.evaluate(() => { const el = document.querySelector('.dock-veil'); return { image: getComputedStyle(el).backgroundImage, layers: [...el.children].map(i => getComputedStyle(i).display) }; });
  expect(v.image).toContain('linear-gradient');
  expect(v.image).toContain('rgb(46, 52, 64) 80%');
  expect(v.layers).toEqual(['none', 'none', 'none', 'none']);
});

test('Ocean is retired: it is gone from the theme picker, and someone who had it chosen gets Auto', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('sg-theme', 'ocean'); } catch {} });
  await login(page, new FakeSupabase({ ...benchHistory(), profile: { theme: 'ocean' } }), 'A');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
  expect(await page.evaluate(() => { try { return localStorage.getItem('sg-theme'); } catch { return 'x'; } })).toBeNull();
  await page.goto('/settings');
  await page.click('[data-act="th-pop"]');
  await expect(page.locator('[data-act="d-theme"][data-t="ocean"]')).toHaveCount(0);
  await expect(page.locator('[data-act="d-theme"]')).toHaveCount(19);
  await expect(page.locator('[data-act="d-theme"][data-t="auto"]')).toHaveAttribute('aria-selected', 'true');
});

test('a theme applies at once: in the very task of the tap every colour is already the new theme\'s, with no reveal and nothing easing over', async ({ page }) => {
  await page.addInitScript(() => {
    window.__vt = 0;
    if (document.startViewTransition) { const vt = document.startViewTransition.bind(document); document.startViewTransition = f => { window.__vt++; return vt(f); }; }
  });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings'); await page.waitForTimeout(600);
  await page.click('[data-act="th-pop"]'); await page.waitForTimeout(900);
  /* the colours of the page's layer and of everything drawn (picker included), in one go */
  const paint = () => page.evaluate(() => {
    const out = [getComputedStyle(document.documentElement, '::after').backgroundColor];
    for (const el of [...document.querySelectorAll('body *')].slice(0, 600)) { const c = getComputedStyle(el); out.push(c.color, c.backgroundColor, c.borderTopColor); }
    return out;
  });
  for (const t of ['nord', 'wada-ivory', 'dracula']) {
    const was = await paint();
    const now = await page.evaluate(t => {
      document.querySelector(`[data-act="d-theme"][data-t="${t}"]`).click();
      const out = [getComputedStyle(document.documentElement, '::after').backgroundColor];
      for (const el of [...document.querySelectorAll('body *')].slice(0, 600)) { const c = getComputedStyle(el); out.push(c.color, c.backgroundColor, c.borderTopColor); }
      return { out, theme: document.documentElement.dataset.theme, on: document.querySelector(`.thx-c[data-t="${t}"]`).getAttribute('aria-selected') };
    }, t);
    expect(now.theme).toBe(t);
    expect(now.on).toBe('true');
    expect(now.out[0]).not.toBe(was[0]);
    await page.waitForTimeout(700);
    const settled = await paint();
    expect(now.out[0], t).toBe(settled[0]);
    /* every colour is where it ends up (a stray few that animate on their own, like a spinner, aside) */
    const off = now.out.filter((c, i) => c !== settled[i]).length;
    expect(off, t).toBeLessThanOrEqual(2);
    await expect(page.locator('html')).not.toHaveClass(/th-now/);
  }
  expect(await page.evaluate(() => window.__vt)).toBe(0);
});

test('every theme paints its page background on one fixed layer, so the safe areas and scroll bounce match it', async ({ page }) => {
  await login(page, new FakeSupabase(benchHistory()), 'A');
  const themes = ['light', 'dark', 'solarized-light', 'solarized-dark', 'gruvbox-light', 'gruvbox-dark', 'nord', 'dracula', 'sage', 'volt', 'wada-indigo', 'wada-ivory', 'wada-tyrian', 'wada-glaucous', 'wada-naples', 'wada-olive', 'kanagawa', 'lotus'];
  for (const t of themes) {
    const r = await page.evaluate(t => {
      document.documentElement.setAttribute('data-theme', t);
      const html = getComputedStyle(document.documentElement), layer = getComputedStyle(document.documentElement, '::after'), body = getComputedStyle(document.body);
      return { bodyColor: body.backgroundColor, bodyImage: body.backgroundImage, pos: layer.position, z: layer.zIndex, color: layer.backgroundColor, image: layer.backgroundImage, canvas: html.backgroundColor };
    }, t);
    expect(r.bodyColor, t).toBe('rgba(0, 0, 0, 0)');
    expect(r.bodyImage, t).toBe('none');
    expect(r.pos, t).toBe('fixed');
    expect(r.z, t).toBe('-1');
    expect(r.color, t).toBe(r.canvas);
    expect(r.image, t).toBe('none');
  }
});

test('phone: a compact greeting, so the first widget starts in the top 40% of the screen, and Edit home stays clear of the Start button', async ({ browser }, info) => {
  phoneOnly(info);
  for (const [width, height] of [[412, 915], [390, 844], [375, 667]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
    await login(page, new FakeSupabase(benchHistory()), 'A');
    await page.waitForTimeout(900);
    const m = await page.evaluate(() => {
      const r = el => el.getBoundingClientRect(), q = s => document.querySelector(s);
      const fab = [r(q('.nav-train')), ...(q('.nav-train .nl') ? [r(q('.nav-train .nl'))] : [])];
      return { font: parseFloat(getComputedStyle(q('.hero .display')).fontSize), top: r(q('#dash > .w')).top, vh: innerHeight, e: r(q('.home-edit .btn')).toJSON(), f: fab.map(x => x.toJSON()) };
    });
    const at = `${width}×${height}`;
    expect(m.font, at).toBeGreaterThanOrEqual(24); expect(m.font, at).toBeLessThan(34);
    expect(m.top / m.vh, at).toBeLessThan(0.4);
    for (const f of m.f) expect(m.e.right <= f.left || f.right <= m.e.left || m.e.bottom <= f.top || f.bottom <= m.e.top, at).toBe(true);
    await page.context().close();
  }
});

test('a widget opened full screen shows the page itself, not a flat block', async ({ page }) => {
  await login(page, new FakeSupabase({ ...benchHistory(), profile: { theme: 'nord' } }), 'A');
  await page.goto('/w/week');
  await expect(page.locator('.wfull')).toBeVisible();
  expect(await page.locator('.wfull').evaluate(e => { const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage]; })).toEqual(['rgba(0, 0, 0, 0)', 'none']);
});

test('switching theme updates the dock at once: the dark marker follows the theme just chosen', async ({ page }, info) => {
  phoneOnly(info);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings'); await page.waitForTimeout(600);
  const dark = () => page.evaluate(() => document.documentElement.classList.contains('is-dark'));
  await page.click('[data-act="th-pop"]'); await page.click('[data-act="d-theme"][data-t="volt"]'); await page.click('[data-act="thx-close"]'); await expect.poll(dark).toBe(true);
  await page.click('[data-act="th-pop"]'); await page.click('[data-act="d-theme"][data-t="light"]'); await page.click('[data-act="thx-close"]'); await expect.poll(dark).toBe(false);
  await page.click('[data-act="th-pop"]'); await page.click('[data-act="d-theme"][data-t="nord"]'); await page.click('[data-act="thx-close"]'); await expect.poll(dark).toBe(true);
});

test('phone: the + minimizes before the tabs spread; back, the tabs close up before the + returns', async ({ page }, info) => {
  phoneOnly(info);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  /* sample the + (scale) and how far the last tab has spread (into the +'s room) every frame across the switch, and
     what is animating: everything that moves goes by transform, which phones run smoothly even when the page is busy */
  const sample = () => page.evaluate(async () => {
    const n = document.querySelector('#nav'), f = n.querySelector('.nav-train'), last = n.querySelector('.nav-i[data-v="prefs"]'), out = [], t0 = performance.now(), props = new Set();
    const at = () => last.getBoundingClientRect().left - n.getBoundingClientRect().left, base = at() - (parseFloat(getComputedStyle(last).translate) || 0);
    await new Promise(r => { const step = () => {
      const m = new DOMMatrix(getComputedStyle(f).transform);
      out.push({ t: performance.now() - t0, s: Math.hypot(m.a, m.b), d: at() - base });
      for (const a of n.getAnimations({ subtree: true })) {
        if (a.transitionProperty || a.animationName) { props.add(a.transitionProperty || a.animationName); continue; }
        /* the tab's hop is scripted: what it animates */
        for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
      }
      if (performance.now() - t0 < 1500) requestAnimationFrame(step); else r(); }; requestAnimationFrame(step); });
    return { out, props: [...props] };
  });
  const going = page.evaluate(() => new Promise(r => setTimeout(r, 30))).then(() => page.click('#nav [data-v="prefs"]'));
  const { out, props } = await sample(); await going;
  expect(props.length).toBeGreaterThan(0);
  for (const p of props) expect(['transform', 'translate', 'opacity', 'visibility', 'color', 'scale']).toContain(p);
  /* the tabs haven't moved while the + is still more than half its size */
  for (const x of out) if (x.s > 0.5) expect(x.d).toBeLessThan(5);
  expect(out[out.length - 1].d).toBeGreaterThan(55);
  const back = page.evaluate(() => new Promise(r => setTimeout(r, 30))).then(() => page.click('#nav [data-v="today"]'));
  const ret = (await sample()).out; await back;
  /* the + only grows once the tabs have made its room again */
  for (const x of ret) if (x.s > 0.3) expect(x.d).toBeLessThan(10);
  expect(ret[ret.length - 1].s).toBeGreaterThan(0.95);
});

test('phone: slide along the dock: the icons swell like a Mac\'s dock with the name above, the tab you let go on opens; a tap still opens too', async ({ page }, info) => {
  phoneOnly(info);
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.waitForTimeout(800);
  const box = async v => page.locator(`#nav [data-v="${v}"]`).boundingBox();
  const home = await box('today'), hist = await box('history'), y = home.y + home.height / 2;
  await page.mouse.move(home.x + home.width / 2, y); await page.mouse.down();
  const steps = 12; for (let i = 1; i <= steps; i++) await page.mouse.move(home.x + home.width / 2 + (hist.x - home.x) * i / steps, y);
  /* mid-drag: the dock is in its drag state and the tab under the finger is lit */
  await expect(page.locator('#nav')).toHaveClass(/drag/);
  await expect(page.locator('#nav [data-v="history"]')).toHaveClass(/hot/);
  /* the tab under the finger swells most, its neighbours less, the far ones not at all; its name floats above it */
  await page.waitForTimeout(400);
  const ms = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#nav .nav-i')].filter(c => c.offsetWidth).map(c => [c.dataset.v, new DOMMatrix(getComputedStyle(c).transform).a])));
  expect(ms.history).toBeGreaterThan(1.6); expect(ms.exercises).toBeGreaterThan(1.1); expect(ms.exercises).toBeLessThan(ms.history); expect(ms.today).toBeCloseTo(1, 2);
  await expect(page.locator('#nav .nav-tip')).toHaveText('Logbook');
  const tip = await page.locator('#nav .nav-tip').boundingBox(), icon = await page.locator('#nav [data-v="history"] svg').boundingBox();
  expect(Math.abs(tip.x + tip.width / 2 - (icon.x + icon.width / 2))).toBeLessThan(6); expect(tip.y + tip.height).toBeLessThan(icon.y);
  /* the tab you're on stays marked until you let go */
  await expect(page.locator('#nav [data-v="today"]')).toHaveClass(/\bon\b/);
  await page.mouse.up();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.locator('#nav')).not.toHaveClass(/drag/);
  /* the swell settles back, and nothing is left on the tabs */
  await expect(page.locator('#nav')).not.toHaveClass(/\bmag\b/);
  expect(await page.evaluate(() => [...document.querySelectorAll('#nav .nav-i')].every(c => getComputedStyle(c).transform === 'none' && !c.style.getPropertyValue('--ms')))).toBe(true);
  /* a plain tap */
  await page.click('#nav [data-v="splits"]');
  await expect(page).toHaveURL(/\/splits$/);
});
