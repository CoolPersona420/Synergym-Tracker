/* Synergym Offline's front page (android/offline.mjs): the flag before any script, the fonts from inside the app,
   and nothing loaded from another host. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { offlineIndex, latinFaces } from '../../android/offline.mjs';

test('the offline index.html sets the flag first and loads nothing from another host', async () => {
  const html = await readFile('index.html', 'utf8');
  const out = offlineIndex(html);
  const flag = out.indexOf('<script>window.SYNERGYM_OFFLINE = true</script>');
  assert.ok(flag > 0 && flag < out.indexOf('<script src='), 'the flag comes before every other script');
  assert.ok(out.includes('<link rel="stylesheet" href="/fonts/offline/fonts.css">'));
  assert.doesNotMatch(out, /(src|href)="(https?:)?\/\//);
  assert.doesNotMatch(out, /fonts\.(googleapis|gstatic)\.com/);
  /* the rest of the page is untouched */
  assert.equal(out.replace(/<script>window\.SYNERGYM_OFFLINE = true<\/script>\n/, '').split('\n').filter(l => !/fonts/.test(l)).join('\n'),
    html.split('\n').filter(l => !/fonts/.test(l)).join('\n'));
});

test('a page whose fonts link changed stops the build instead of shipping one that goes online', () => {
  assert.throws(() => offlineIndex('<meta charset="utf-8">\n<link rel="stylesheet" href="https://example.com/x.css">'), /Google Fonts link was not found/);
});

test('only the Latin fonts are kept, each pointing at a file in the app', () => {
  const face = (sub, url) => `/* ${sub} */\n@font-face {\n  font-family: 'Teko';\n  font-weight: 500;\n  src: url(${url}) format('woff2');\n}\n`;
  const css = face('cyrillic', 'https://fonts.gstatic.com/s/teko/v23/C.woff2') + face('latin-ext', 'https://fonts.gstatic.com/s/teko/v23/E.woff2') +
    face('latin', 'https://fonts.gstatic.com/s/teko/v23/L.woff2') + face('[12]', 'https://fonts.gstatic.com/s/zen/v19/J.woff2');
  const { css: out, files } = latinFaces(css);
  assert.deepEqual([...files], [['teko-v23-E.woff2', 'https://fonts.gstatic.com/s/teko/v23/E.woff2'], ['teko-v23-L.woff2', 'https://fonts.gstatic.com/s/teko/v23/L.woff2']]);
  assert.match(out, /url\(\/fonts\/offline\/teko-v23-L\.woff2\)/);
  assert.doesNotMatch(out, /gstatic|cyrillic|\[12\]/);
});
