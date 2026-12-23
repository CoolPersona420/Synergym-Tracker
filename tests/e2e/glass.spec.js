/* The quiet look: cards are flat paper in the theme's own colour, edged by a hairline, with no sheen or shadow; glass
   is kept for what floats, and the + button keeps its gloss. (The phone dock has no bar: its icons float.) */
import { test, expect } from '@playwright/test';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';

const look = page => page.evaluate(() => {
  const card = [...document.querySelectorAll('#dash .wg')].find(c => c.offsetWidth > 0), cs = getComputedStyle(card);
  /* the theme's own surface colour, read through a probe */
  const p = document.createElement('i'); p.style.background = 'var(--surface)'; document.body.append(p);
  const surface = getComputedStyle(p).backgroundColor; p.remove();
  const ring = getComputedStyle(document.querySelector('.nav-train .ring'));
  /* the Start colour: the theme's solid, or its standout colour where it has one */
  p.style.background = 'var(--ring)'; document.body.append(p);
  const solid = getComputedStyle(p).backgroundColor; p.remove();
  return { bg: cs.backgroundColor, surface, img: cs.backgroundImage, shadow: cs.boxShadow, border: cs.borderTopStyle + ' ' + cs.borderTopWidth, ring: ring.boxShadow,
    ringBg: ring.backgroundColor, solid, pill: getComputedStyle(document.querySelector('.nav'), '::before').content };
});

for (const theme of ['volt', 'auto']) {
  test(`${theme}: cards are flat paper in the theme's colour, edged by a hairline, with no sheen or shadow`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await login(page, new FakeSupabase({ ...benchHistory(), profile: theme === 'auto' ? {} : { theme } }), 'A');
    const l = await look(page);
    expect(l.bg).toBe(l.surface);
    expect(l.img).toBe('none');
    /* its hairline is drawn inside its edge, so nothing falls outside it */
    expect(l.shadow).toMatch(/^rgb\([^)]+\) 0px 0px 0px 1px inset$/);
    /* the + keeps its colour, with a gloss on top */
    expect(l.ringBg).toBe(l.solid);
    expect(l.ring).toContain('inset');
    if (info.project.name === 'phone') expect(l.pill).toBe('none');
  });
}
