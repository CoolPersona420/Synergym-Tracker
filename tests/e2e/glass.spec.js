/* The lit look: the page has a light on it, and cards are clear panes over it in the theme's own colour, with light on
   their rim, a reflection inside and a soft shadow; the + button keeps its gloss. (The phone dock has no bar: its icons float.) */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const rgb = c => { const n = c.match(/[\d.]+/g).map(Number), v = c.startsWith('color(') ? n.map((x, i) => i < 3 ? x * 255 : x) : n; return v.length < 4 ? [...v, 1] : v; };
const look = page => page.evaluate(() => {
  const card = [...document.querySelectorAll('#dash .wg')].find(c => c.offsetWidth > 0), cs = getComputedStyle(card);
  /* the theme's own surface colour, read through a probe */
  const p = document.createElement('i'); p.style.background = 'var(--surface)'; document.body.append(p);
  const surface = getComputedStyle(p).backgroundColor; p.remove();
  const ring = getComputedStyle(document.querySelector('.nav-train .ring'));
  /* the Start colour: the theme's solid, or its standout colour where it has one */
  p.style.background = 'var(--ring)'; document.body.append(p);
  const solid = getComputedStyle(p).backgroundColor; p.remove();
  return { bg: cs.backgroundColor, refl: getComputedStyle(card, '::before').content === 'none' ? 'none' : getComputedStyle(card, '::before').backgroundImage, surface, img: cs.backgroundImage, shadow: cs.boxShadow, border: cs.borderTopStyle + ' ' + cs.borderTopWidth, ring: ring.boxShadow,
    ringBg: ring.backgroundColor, solid, pill: getComputedStyle(document.querySelector('.nav'), '::before').content };
});

for (const theme of ['volt', 'auto']) {
  test(`${theme}: cards are clear panes in the theme's colour, with light on the rim, a reflection and a soft shadow; asked for less transparency, they are solid`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await login(page, new FakeSupabase({ ...benchHistory(), profile: theme === 'auto' ? {} : { theme } }), 'A');
    const l = await look(page);
    const [c, s] = [l.bg, l.surface].map(rgb);
    c.slice(0, 3).forEach((v, i) => expect(Math.abs(v - s[i])).toBeLessThan(2));
    expect(c[3]).toBeGreaterThan(.4); expect(c[3]).toBeLessThan(.9);
    expect(l.shadow).toMatch(/inset/); expect(l.shadow.split(/,(?![^(]*\))/).some(x => !/inset/.test(x))).toBe(true);
    expect(l.refl).toContain('gradient');
    /* the + keeps its colour, with a gloss on top */
    expect(l.ringBg).toBe(l.solid);
    expect(l.ring).toContain('inset');
    if (info.project.name === 'phone') expect(l.pill).toBe('none');
    /* solid and still for whoever asks for less transparency */
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
    const s2 = await look(page); expect(s2.bg).toBe(s2.surface); expect(s2.img).toBe('none'); expect(s2.refl).toBe('none');
  });
}
