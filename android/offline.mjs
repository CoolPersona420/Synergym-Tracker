#!/usr/bin/env node
/* Synergym Offline: the web files that make the offline flavor of android/bundled different from Synergym Local.
   Run from the repo root after `npx vite build && npx cap sync android`. It writes
   android/bundled/app/src/offline/assets/public/index.html, which Android lays over the shared one for that flavor only:
   the same page with window.SYNERGYM_OFFLINE set before any script runs. The fonts are the app's own files, already
   inside, so nothing is loaded from another host. The app without the flag is Synergym Local, unchanged. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OUT = 'android/bundled/app/src/offline/assets/public';

/* the front page for the offline app: the flag first, nothing from another host */
export function offlineIndex(html) {
  const out = html.replace(/<meta charset="utf-8">\n?/, m => `${m}<script>window.SYNERGYM_OFFLINE = true</script>\n`);
  if (!out.includes('window.SYNERGYM_OFFLINE = true')) throw new Error('offline.mjs: no <meta charset> to put the flag after');
  const ext = out.match(/(?:src|href)="(?:https?:)?\/\/[^"]+"/);
  if (ext) throw new Error(`offline.mjs: index.html loads from another host: ${ext[0]}`);
  return out;
}

async function main() {
  const html = offlineIndex(await readFile('dist/index.html', 'utf8'));
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await writeFile(`${OUT}/index.html`, html);
  console.log(`Synergym Offline: ${OUT}/index.html`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch(e => { console.error(e.message || e); process.exit(1); });
