#!/usr/bin/env node
/* Synergym Offline: the web files that make the offline flavor of android/bundled different from Synergym Local.
   Run from the repo root after `npx vite build && npx cap sync android`. It writes
   android/bundled/app/src/offline/assets/public/, which Android lays over the shared web files for that flavor only:
   - index.html, with window.SYNERGYM_OFFLINE set before any script runs and no link to any other host;
   - fonts/offline/: the Latin files of the Google Fonts the app uses, with their licences (all SIL OFL 1.1),
     fetched here at build time so the app has the same type and never needs the internet.
   The app without the flag is Synergym Local, unchanged. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OUT = 'android/bundled/app/src/offline/assets/public';
const FONTS = '/fonts/offline';
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const SUBSETS = new Set(['latin', 'latin-ext']);
const GOOGLE = /<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)">/;

/* the front page for the offline app: the flag first, local fonts, nothing from another host */
export function offlineIndex(html) {
  const out = html
    .replace(/<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"( crossorigin)?>\n?/g, '')
    .replace(GOOGLE, `<link rel="stylesheet" href="${FONTS}/fonts.css">`)
    .replace(/<meta charset="utf-8">\n?/, m => `${m}<script>window.SYNERGYM_OFFLINE = true</script>\n`);
  if (!out.includes('window.SYNERGYM_OFFLINE = true')) throw new Error('offline.mjs: no <meta charset> to put the flag after');
  if (!out.includes(`${FONTS}/fonts.css`)) throw new Error('offline.mjs: the Google Fonts link was not found');
  const ext = out.match(/(?:src|href)="(?:https?:)?\/\/[^"]+"/);
  if (ext) throw new Error(`offline.mjs: index.html still loads from another host: ${ext[0]}`);
  return out;
}

/* Google's stylesheet, cut to the Latin @font-face blocks, each pointing at a file of ours */
export function latinFaces(css) {
  const faces = [], files = new Map();
  for (const [, subset, block] of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)) {
    if (!SUBSETS.has(subset)) continue;
    const url = block.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/)?.[1];
    if (!url) continue;
    const name = url.split('/').slice(-3).join('-');
    files.set(name, url);
    faces.push(`/* ${subset} */\n${block.replace(url, `${FONTS}/${name}`)}`);
  }
  return { css: faces.join('\n'), files };
}

const get = async (url, as = 'text') => {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(`offline.mjs: ${r.status} for ${url}`);
  return as === 'bytes' ? new Uint8Array(await r.arrayBuffer()) : r.text();
};

async function main() {
  const html = await readFile('dist/index.html', 'utf8');
  const href = html.match(GOOGLE)?.[1].replaceAll('&amp;', '&');
  if (!href) throw new Error('offline.mjs: the Google Fonts link was not found in dist/index.html');
  const { css, files } = latinFaces(await get(href));
  if (!files.size) throw new Error('offline.mjs: no Latin fonts in Google’s stylesheet');
  const families = [...new Set([...css.matchAll(/font-family: '([^']+)'/g)].map(m => m[1]))];
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT + FONTS, { recursive: true });
  for (const [name, url] of files) await writeFile(`${OUT}${FONTS}/${name}`, await get(url, 'bytes'));
  await writeFile(`${OUT}${FONTS}/fonts.css`, css + '\n');
  const lic = [];
  for (const f of families) lic.push(`==== ${f} ====\n\n${await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${f.toLowerCase().replace(/\s+/g, '')}/OFL.txt`)}`);
  await writeFile(`${OUT}${FONTS}/LICENSES.txt`, `The fonts in this folder are subsets of these fonts, each under the SIL Open Font License 1.1.\n\n${lic.join('\n\n')}`);
  await writeFile(`${OUT}/index.html`, offlineIndex(html));
  console.log(`Synergym Offline: ${OUT}/index.html, ${files.size} font files (${families.join(', ')})`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch(e => { console.error(e.message || e); process.exit(1); });
