/* The Android apps: version order for the bundled app's update check, and the address links point at. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newer, site, LIVE } from '../../src/lib/native.js';

test('newer compares versions by number, ignoring the alpha label', () => {
  assert.equal(newer('0.3.7-alpha', '0.3.6-alpha'), true);
  assert.equal(newer('0.3.10-alpha', '0.3.9-alpha'), true);
  assert.equal(newer('0.4.0', '0.3.99-alpha'), true);
  assert.equal(newer('1.0.0', '0.9.9'), true);
  assert.equal(newer('0.3.6-alpha', '0.3.6-alpha'), false);
  assert.equal(newer('0.3.6-beta', '0.3.6-alpha'), false);
  assert.equal(newer('0.3.5-alpha', '0.3.6-alpha'), false);
  assert.equal(newer('', '0.3.6'), false);
  assert.equal(newer('junk', '0.3.6'), false);
});

test('links use this page’s address, or the live site inside the bundled app', () => {
  assert.equal(site('https://example.test'), 'https://example.test');
  globalThis.Capacitor = { isNativePlatform: () => true };
  try { assert.equal(site('https://localhost'), LIVE); } finally { delete globalThis.Capacitor; }
  assert.equal(LIVE, 'https://synergym-tracker-log.vercel.app');
});
