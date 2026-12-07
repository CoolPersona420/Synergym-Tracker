/* Synergym on Android. There are three apps, all in each GitHub release:
   - Synergym: a Trusted Web Activity, Chrome showing the live site full screen. To the page it is the website, so
     nothing here changes for it beyond knowing not to offer an install.
   - Synergym Local: the app's files bundled in the APK (Capacitor), served from https://localhost. Links it hands out
     must point at the live site, files are saved through Android's share sheet (the WebView can't download), and
     updates come as a new APK instead of a page reload.
   - Synergym Offline: the same bundled app with no account at all. Everything is kept in the app on the phone, and
     the APK has no internet permission, so Android itself keeps it off the network (android/offline.mjs). */
export const LIVE = 'https://synergym-tracker-log.vercel.app';
export const RELEASES = 'https://github.com/CoolPersona420/Synergym-Tracker/releases/latest';

/* running inside the bundled APK: decided once, by the bridge the app injects before the page loads */
let native;
export function bundled() {
  if (native === undefined && globalThis.Capacitor) native = !!globalThis.Capacitor.isNativePlatform?.();
  return !!native;
}

/* Synergym Offline: its own copy of index.html sets the flag before any script runs (android/offline.mjs) */
const OFFLINE_APP = globalThis.SYNERGYM_OFFLINE === true;
export const offlineApp = () => OFFLINE_APP;

/* opened from the Android app that wraps the site: its first page has an android-app:// referrer, kept for the visit */
export function inTwa() {
  try {
    if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('sg-twa', '1');
    return sessionStorage.getItem('sg-twa') === '1';
  } catch { return false; }
}

/* the address links and emails should use: the live site when the page itself is on localhost in the APK */
export const site = (origin = globalThis.location?.origin) => bundled() ? LIVE : origin;

/* a is newer than b ("0.3.10-alpha" > "0.3.9-alpha"); only the numbers count */
export function newer(a, b) {
  const n = v => String(v || '').replace(/-.*$/, '').split('.').map(x => parseInt(x, 10) || 0);
  const x = n(a), y = n(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/* save a file from the bundled app: write it to the app's cache, then open the share sheet to put it somewhere.
   True once it went somewhere; false when the share sheet was closed without choosing. */
export async function nativeSave(name, data, type) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try { await Share.share({ title: name, files: [uri], dialogTitle: type === 'text/calendar' ? 'Add to calendar' : 'Save or send' }); return true; }
  catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; return false; }
}

/* set up the bundled app: the WebView has no Web Share, so the app's Share button uses the native sheet; and the
   status bar's icons follow the app's theme (light icons on a dark theme), not the phone's */
export function nativeBoot() {
  if (!bundled()) return;
  if (!navigator.share) try { navigator.share = d => import('@capacitor/share').then(({ Share }) => Share.share({ title: d.title, text: d.text, url: d.url })).then(() => {}); } catch {}
  let last = null;
  const bars = () => {
    const dark = document.documentElement.classList.contains('is-dark'); if (dark === last) return; last = dark;
    import('@capacitor/core').then(({ SystemBars }) => SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT' })).catch(() => {});
  };
  bars(); new MutationObserver(bars).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
