/* Synergym Offline, the third Android app: the same page with window.SYNERGYM_OFFLINE set by its own index.html
   (android/offline.mjs). No account and no sign-in: a username, and everything stays in the app. It never goes
   online: no Supabase, no update check, no analytics. */
import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

/* the flag, as the APK's index.html sets it; every request off this host is blocked and counted. The test build's
   index.html still links Google Fonts (the APK's doesn't: tests/unit/offline.test.js), so those aren't counted. */
async function asOffline(page) {
  await page.addInitScript(() => { window.SYNERGYM_OFFLINE = true; });
  const outside = [];
  await page.context().route(u => u.hostname !== 'localhost' && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), r => { outside.push(r.request().url()); return r.abort(); });
  await page.context().route(u => /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), r => r.abort());
  const local = [];
  page.on('request', r => { const u = new URL(r.url()); if (u.hostname === 'localhost' && /^\/(_vercel|version\.json)/.test(u.pathname)) local.push(u.pathname); });
  return { outside, local };
}
async function onboard(page, name = 'heavy_alex') {
  await page.goto('/');
  await page.fill('#f-ob2 [name=name]', name);
  await page.click('#f-ob2 button[type=submit]');
  await page.click('[data-act="ob-pick"][data-k="exp"][data-v="beginner"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-pick"][data-k="goal"][data-v="strength"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-finish"]');
  await expect(page.locator('.tour')).toBeVisible();
  await page.locator('#sheet-body [data-act="close"]').first().click();
  await expect(page.locator('#nav')).toBeVisible();
}
const group = (page, t) => page.locator('.sg').filter({ has: page.locator('.sg-h, h2, .lbl', { hasText: t }) });
/* the username as the phone has stored it. The screen changes the moment Save is tapped and the store a moment later,
   so a test that reloads waits for this first: a reload while the write is still going cancels it. */
const storedUsername = page => page.evaluate(() => new Promise(res => {
  const q = indexedDB.open('synergym');
  q.onsuccess = () => { const db = q.result, g = db.transaction('kv').objectStore('kv').get('profile'); g.onsuccess = () => { db.close(); res(g.result?.username ?? null); }; g.onerror = () => { db.close(); res(null); }; };
  q.onerror = () => res(null);
}));

test('it opens on a username: no sign-in, no account, and it never goes online', async ({ page }) => {
  const net = await asOffline(page);
  await page.goto('/');
  await expect(page.locator('#f-auth')).toHaveCount(0);
  await expect(page.locator('.ob-head')).toContainText('Step 1 of 5');
  await expect(page.locator('.ob-head h1')).toHaveText(/Pick a username/i);
  await expect(page.locator('#f-ob2 [name=name]')).toHaveAttribute('autocapitalize', 'none');
  await expect(page.locator('[data-act="leave-local"], [data-act="signout"]')).toHaveCount(0);
  for (const bad of ['', 'al', 'heavy alex', 'alex!']) {
    await page.fill('#f-ob2 [name=name]', bad);
    await page.click('#f-ob2 button[type=submit]');
    await expect(page.locator('#f-ob2')).toContainText(bad ? 'Use 3 to 20 letters, numbers or underscores' : 'Pick a username to start');
  }
  await page.fill('#f-ob2 [name=name]', 'heavy_alex');
  await page.click('#f-ob2 button[type=submit]');
  await expect(page.locator('.ob-head')).toContainText('Step 2 of 5');
  await page.click('[data-act="ob-pick"][data-k="exp"][data-v="beginner"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-pick"][data-k="goal"][data-v="strength"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-next"]');
  await page.click('[data-act="ob-finish"]');
  /* the tour has one more card: where the data lives */
  await expect(page.locator('.tour')).toBeVisible();
  const cards = [];
  for (;;) {
    cards.push(await page.locator('.tour h3').textContent());
    if (!(await page.locator('#tour-next').count())) break;
    await page.click('#tour-next');
  }
  expect(cards).toContain('Yours, on this phone');
  await page.locator('#sheet-body [data-act="close"]').first().click();
  await expect(page.locator('#view')).toContainText('heavy_alex');
  /* a reload opens the log, not the username again */
  await page.reload();
  await expect(page.locator('#nav')).toBeVisible();
  await expect(page.locator('#f-ob2')).toHaveCount(0);
  await page.evaluate(() => dispatchEvent(new Event('focus')));
  await page.waitForTimeout(1500);
  expect(net.outside).toEqual([]);
  expect(net.local).toEqual([]);
});

test('Settings: the username, Back up now, and nothing about accounts', async ({ page }) => {
  const net = await asOffline(page);
  await onboard(page);
  await page.goto('/settings');
  const g = group(page, 'On this phone');
  await expect(g).toBeVisible();
  await expect(g.locator('[data-act="change-username"]')).toContainText('@heavy_alex');
  await expect(g.locator('[data-act="backup"]')).toContainText('Last backup: never');
  for (const act of ['signout', 'delete-account', 'go-online', 'go-offline', 'install']) await expect(page.locator(`[data-act="${act}"]`)).toHaveCount(0);
  await expect(page.locator('[data-f="d-name"]')).toHaveCount(0);
  await expect(page.locator('[data-act="delete-local"]')).toBeVisible();
  /* Back up now saves the full backup and remembers when */
  const dl = page.waitForEvent('download');
  await g.locator('[data-act="backup"]').click();
  const file = await dl;
  expect(file.suggestedFilename()).toMatch(/^synergym-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(data.profile.username).toBe('heavy_alex');
  expect(data.splits.length).toBeGreaterThan(0);
  await expect(group(page, 'On this phone').locator('[data-act="backup"]')).toContainText('Last backup: today');
  /* a new username, checked like the first */
  await page.click('[data-act="change-username"]');
  await page.fill('#un', 'no spaces');
  await page.locator('#sheet-body button', { hasText: 'Save' }).click();
  await expect(page.locator('#toast')).toContainText('Use 3 to 20 letters');
  await page.fill('#un', 'alex_lifts');
  await page.locator('#sheet-body button', { hasText: 'Save' }).click();
  await expect(page.locator('[data-act="change-username"]')).toContainText('@alex_lifts');
  await expect.poll(() => storedUsername(page)).toBe('alex_lifts');
  await page.reload();
  await expect(page.locator('[data-act="change-username"]')).toContainText('@alex_lifts');
  expect(net.outside).toEqual([]);
});

test('no sharing, a calendar without links, and a guide about this phone', async ({ page }) => {
  await asOffline(page);
  await onboard(page);
  await page.goto('/splits');
  await expect(page.locator('[data-act="open-split"]').first()).toBeVisible();
  await expect(page.locator('[data-act="share-split"]')).toHaveCount(0);
  await page.locator('[data-act="open-split"]').first().click();
  await expect(page.locator('[data-act="cal-split"]')).toBeVisible();
  await expect(page.locator('[data-act="share-split"]')).toHaveCount(0);
  await page.goto('/guide');
  const sec = page.locator('#g-offline');
  await expect(sec).toContainText('On this phone');
  await expect(sec).toContainText('Back up now');
  await expect(page.locator('.guide')).not.toContainText('@username');
  await expect(page.locator('.guide')).not.toContainText('Go online');
  await expect(page.locator('#g-install')).toContainText('New versions');
});

test('deleting the data starts again at the username', async ({ page }) => {
  await asOffline(page);
  await onboard(page);
  await page.goto('/settings');
  await page.click('[data-act="delete-local"]');
  await expect(page.locator('#sheet-body')).toContainText('except a backup you saved');
  await expect(page.locator('#sheet-body [data-act="backup"]')).toHaveText('Back up first');
  await page.fill('#del-c', 'DELETE');
  await page.click('#del-go');
  await expect(page.locator('#f-ob2 [name=name]')).toBeVisible();
  await expect(page.locator('#f-ob2 [name=name]')).toHaveValue('');
  await page.reload();
  await expect(page.locator('#f-ob2 [name=name]')).toBeVisible();
});

test('it starts while the browser is still asking to keep the data (Firefox asks the person first)', async ({ page }) => {
  await asOffline(page);
  /* persist() as Firefox has it while its question is on screen: no answer yet */
  await page.addInitScript(() => { if (navigator.storage) navigator.storage.persist = () => new Promise(() => {}); });
  await page.goto('/');
  await expect(page.locator('.ob-head')).toContainText('Step 1 of 5');
  await expect(page.locator('#f-ob2 [name=name]')).toBeVisible();
});
