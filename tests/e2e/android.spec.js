/* Synergym on Android. The bundled app (Capacitor) runs the same page from https://localhost with window.Capacitor
   set; the app that wraps the site opens it with an android-app:// referrer. Both are installed apps, so neither
   offers "Install the app"; the bundled one gets new versions as an APK from the GitHub release. */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const LIVE = 'https://synergym-tracker-log.vercel.app';
const asBundled = page => page.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' }; });
const check = page => page.evaluate(() => dispatchEvent(new Event('focus')));

test('the bundled app doesn’t offer to install itself or register a service worker', async ({ page }) => {
  await asBundled(page);
  await new FakeSupabase().attach(page, 'A');
  await page.goto('/');
  await expect(page.locator('#f-auth')).toBeVisible();
  await expect(page.locator('.auth-inst')).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test('on a touch phone the bundled app offers offline use, as an installed app does', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'offline use is for phones');
  await asBundled(page);
  await new FakeSupabase().attach(page, 'A');
  await page.goto('/');
  await expect(page.locator('[data-act="go-local-new"]')).toHaveText('Use offline without an account');
  await page.click('[data-act="go-local-new"]');
  await expect(page.locator('#f-ob2 [name=name]')).toBeVisible();
});

test('the bundled app asks for the next APK when the live site has a newer version', async ({ page }) => {
  await asBundled(page);
  await page.route(`${LIVE}/version.json`, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ version: '9.9.9-alpha', notes: ['Haptics', 'Full-screen themes', 'Go to month'] }) }));
  let asked = null;
  await page.route('https://github.com/**', r => { asked = r.request().url(); return r.fulfill({ status: 200, contentType: 'text/plain', body: 'apk' }); });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await check(page);
  const pop = page.locator('#upd');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.upd-v')).toHaveText(/Version 9\.9\.9 · was \d+\.\d+\.\d+/);
  await expect(pop.locator('#upd-d')).toContainText('Download the new app');
  await expect(pop.locator('.upd-new li')).toHaveText(['Haptics', 'Full-screen themes', 'Go to month']);
  await expect(page.locator('#upd-go')).toHaveText('Download update');
  await page.click('#upd-go');
  await expect.poll(() => asked).toBe('https://github.com/CoolPersona420/Synergym-Tracker/releases/download/v9.9.9/Synergym-Local-9.9.9.apk');
});

test('the bundled app stays quiet when it is the newest version', async ({ page }) => {
  await asBundled(page);
  let looked = 0;
  await page.route(`${LIVE}/version.json`, r => { looked++; return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ version: '0.0.1-alpha', notes: [] }) }); });
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await check(page);
  await expect.poll(() => looked).toBeGreaterThan(0);
  await page.waitForTimeout(1000);
  await expect(page.locator('#upd')).toHaveCount(0);
});

test('opened from the Android app that wraps the site, there’s no install button', async ({ page }) => {
  /* Chrome gives the app's first page this referrer; later pages in the visit don't have it */
  await page.addInitScript(() => { if (location.pathname === '/') Object.defineProperty(document, 'referrer', { get: () => 'android-app://app.synergym/' }); });
  await new FakeSupabase().attach(page, 'A');
  await page.goto('/');
  await expect(page.locator('#f-auth')).toBeVisible();
  await expect(page.locator('.auth-inst')).toHaveCount(0);
  /* still known after moving around the app */
  await page.goto('/settings');
  await expect(page.locator('#f-auth')).toBeVisible();
  await expect(page.locator('.auth-inst')).toHaveCount(0);
});

test('the site publishes the Android app link and lets the bundled app read its version', async ({ request }) => {
  const a = await request.get('/.well-known/assetlinks.json');
  expect(a.ok()).toBe(true);
  const j = await a.json();
  expect(j[0].target.package_name).toBe('app.synergym');
  expect(j[0].target.sha256_cert_fingerprints[0]).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

test.describe('on an Android phone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' });
  test('Settings › About links to the Android app’s download', async ({ page }) => {
    await login(page, new FakeSupabase(benchHistory()), 'A');
    await page.goto('/settings');
    const a = page.locator('a.srow', { hasText: 'Android app' });
    await expect(a).toHaveAttribute('href', 'https://github.com/CoolPersona420/Synergym-Tracker/releases/latest');
  });
});

test('on a computer, Settings has no Android link', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the phone project is an Android phone');
  await login(page, new FakeSupabase(benchHistory()), 'A');
  await page.goto('/settings');
  await expect(page.locator('a.srow', { hasText: 'Source code on GitHub' })).toBeVisible();
  await expect(page.locator('a.srow', { hasText: 'Android app' })).toHaveCount(0);
});
