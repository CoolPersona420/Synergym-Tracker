/* Synergym Offline's front page (android/offline.mjs): the flag before any script, the fonts from inside the app,
   and nothing loaded from another host. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { offlineIndex } from '../../android/offline.mjs';

test('the offline index.html sets the flag first and loads nothing from another host', async () => {
  const html = await readFile('index.html', 'utf8');
  const out = offlineIndex(html), FLAG = '<script>window.SYNERGYM_OFFLINE = true</script>';
  assert.ok(out.indexOf(FLAG) > 0 && out.indexOf(FLAG) < out.indexOf('<script src='), 'the flag comes before every other script');
  assert.doesNotMatch(out, /(src|href)="(https?:)?\/\//);
  /* the rest of the page is untouched */
  assert.equal(out.replace(FLAG + '\n', ''), html);
});

test('a page that loads from another host stops the build instead of shipping one that goes online', () => {
  assert.throws(() => offlineIndex('<meta charset="utf-8">\n<link rel="stylesheet" href="https://example.com/x.css">'), /another host: href="https:\/\/example\.com/);
});

test('every font is a file of the app: the page, the styles and the security policy name no other host', async () => {
  const [html, css, sw, vercel] = await Promise.all(['index.html', 'src/style.css', 'public/sw.js', 'vercel.json'].map(f => readFile(f, 'utf8')));
  const files = [...css.matchAll(/src:url\((\/fonts\/[^)]+)\)/g)].map(m => m[1]);
  assert.equal(files.length, 4);
  for (const f of files) { await access('public' + f); assert.ok(html.includes(`rel="preload" href="${f}"`), f); }
  for (const t of [html, css, sw, vercel]) assert.doesNotMatch(t, /fonts\.(googleapis|gstatic)\.com/);
});
