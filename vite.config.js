import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { highlights } from './src/lib/whatsnew.js';
import { WOLF_BODY_D, WOLF_EYES_D, WOLF_NOSE_D } from './src/ui/wolfmark.js';

/* the app's version comes from package.json, so the app, error reports and releases always agree */
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/* version.json, published with each build: the version and what's new in it (from RELEASE_NOTES.md), for the
   update popup an older copy of the app shows when this one is out */
const versionFile = () => ({
  name: 'version-json',
  generateBundle() {
    let notes = []; try { notes = highlights(readFileSync(new URL('./RELEASE_NOTES.md', import.meta.url), 'utf8'), version); } catch { /* no notes: version only */ }
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, notes }) });
  }
});

/* the phone splash is part of the page, so the wolf is on screen from the first frame instead of a blank page while
   the app's script loads (public/theme.js shows it on phones; ui/splash.js takes it over) */
const quickSplash = () => ({
  name: 'quick-splash',
  transformIndexHtml: html => html.replace('<!--qsplash-->', `<div id="qsplash" class="pre" aria-hidden="true"><div class="qs-in"><svg class="wolf wolf-t" viewBox="44 40 312 330"><path class="w-body" d="${WOLF_BODY_D}" stroke-width="16" stroke-linejoin="miter"/><path class="w-eyes" d="${WOLF_EYES_D}"/><path class="w-nose" d="${WOLF_NOSE_D}"/></svg><span class="wordmark">SYNERGYM</span></div></div>`)
});

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [versionFile(), quickSplash()]
});
