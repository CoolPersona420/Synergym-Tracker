/* The coach: today's call, targets for the next session, deloads, and lift goals. */
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { FakeSupabase, login, benchHistory } from './fake-supabase.js';
/* this week against the target of 3, as the app words it: "2 of 3", and past it "4 · target 3" */

const day = n => new Date(Date.now() - n * 864e5).toISOString();
const sets = (w, r, n = 3) => Array.from({ length: n }, (_, k) => ({ id: crypto.randomUUID().slice(0, 8) + k, w, r, done: true }));
const session = (n, items, extra = {}) => ({ id: crypto.randomUUID(), name: 'Session', started_at: day(n), ended_at: day(n - 0.04), items, ...extra });
/* a bench history and a split whose Push day asks for 8–12 reps */
function withSplit(extra = {}) {
  const h = benchHistory(), bench = h.exercises[0];
  const split = { id: crypto.randomUUID(), name: 'Push Pull', days: [{ id: 'd1', type: 'Push', exercises: [{ id: 'e1', exId: bench.id, name: 'Bench Press', muscle: 'Chest', kind: 'w', sets: 3, reps: '8-12' }] }, { id: 'd2', type: 'Pull', exercises: [] }] };
  return new FakeSupabase({ ...h, splits: [split], ...extra });
}

/* the day's targets: a popup on a phone, on the page on a computer */
const targets = async (page, info) => { if (info.project.name === 'phone') await page.locator('[data-act="co-see"]').click(); return page.locator(info.project.name === 'phone' ? '#sheet-body' : '.co-day'); };

test('Home shows the coach; its page says what to do in a sentence, with targets inside the split’s rep range', async ({ page }, info) => {
  const fake = withSplit();
  await login(page, fake, 'A');
  const card = page.locator('[data-w="coach"]');
  await expect(card).toContainText('Train');
  await card.locator('.wi-v').click();
  await expect(page).toHaveURL(/\/coach$/);
  await expect(page.locator('.co-say')).toHaveText('Train push today. Everything in it is rested, so go for one more rep on one lift.');
  if (info.project.name === 'phone') await expect(page.locator('.co-day')).toHaveCount(0);
  else { await expect(page.locator('[data-act="co-see"]')).toHaveCount(0); await expect(page.locator('.co-head h1')).toHaveText('Coach'); }
  /* last time 80×8 on every set, range 8–12: same weight, a rep more */
  const box = await targets(page, info), row = box.locator('.co-rows button', { hasText: 'Bench Press' });
  await expect(row).toContainText('80 kg × 9');
  await expect(row).toContainText('3 sets');
  await expect(row).toContainText('↑ 1 rep');
  if (info.project.name === 'phone') { await box.locator('[data-act="close"]').click(); await expect(page.locator('#sheet')).toBeHidden(); }
  /* starting the day fills those targets in as hints */
  await page.locator('.co-go [data-act="start-day"]').click();
  await page.waitForSelector('.s-top');
  await expect(page.locator('.ex .set input[data-f="w"]').first()).toHaveAttribute('placeholder', '80');
  await expect(page.locator('.ex .set input[data-f="r"]').first()).toHaveAttribute('placeholder', '9');
  await expect(page.locator('.ex .sugg')).toContainText('80×9');
  /* back on the Coach, the sentence and the button follow the open session */
  await page.goto('/coach');
  await expect(page.locator('.co-say')).toHaveText('You’re training push right now.');
  await page.locator('.co-go [data-act="resume"]').click();
  await expect(page).toHaveURL(/\/session\//);
});

test('after a run of training days the coach says rest, and one tap makes it a rest day', async ({ page }) => {
  const h = benchHistory(), ex = h.exercises[0];
  const run = [3, 2, 1].map(n => session(n, [{ id: 'i' + n, exId: ex.id, sets: sets(80, 8) }]));
  const fake = new FakeSupabase({ exercises: h.exercises, sessions: run });
  await login(page, fake, 'A');
  await page.goto('/coach');
  await expect(page.locator('.co-say')).toHaveText(/^Rest today. 3 training days in a row/);
  await page.locator('.co-go [data-act="rest-today"]').click();
  await expect(page.locator('.co-say')).toContainText('You marked it yourself');
  await expect(page.locator('.co-go [data-act="rest-today"], .co-go [data-act="start-day"]')).toHaveCount(0);
  await expect.poll(() => (fake.profiles[0].rest_days || []).length).toBe(1);
});

test('what’s still resting: the tile names it, the popup says when it’s ready, and why the call isn’t a plain yes', async ({ page }) => {
  const h = benchHistory(), bench = h.exercises[0], row = { id: crypto.randomUUID(), name: 'Barbell Row', muscle: 'Back', kind: 'w' };
  const day = (id, type, ex) => ({ id, type, exercises: [{ id: 'e' + id, exId: ex.id, name: ex.name, muscle: ex.muscle, kind: 'w', sets: 3, reps: '8-12' }] });
  const split = { id: crypto.randomUUID(), name: 'Push Pull', days: [day('d1', 'Push', bench), day('d2', 'Pull', row)] };
  const log = [session(5, [{ id: 'a', exId: row.id, sets: sets(60, 8) }]), session(1, [{ id: 'b', exId: bench.id, sets: sets(80, 8, 7) }], { split_id: split.id, split_day: 0 })];
  await login(page, new FakeSupabase({ exercises: [bench, row], sessions: log, splits: [split] }), 'A');
  await page.goto('/coach');
  /* pull is next and back is rested; chest, seven sets yesterday, has a day left */
  await expect(page.locator('.co-say')).toContainText('Train pull today. Everything in it is rested');
  const tile = page.locator('[data-act="co-rest"]');
  await expect(tile).toContainText('1 day left');
  await expect(tile).toContainText('Chest');
  await expect(tile).not.toContainText('Back');
  await tile.click();
  const pop = page.locator('#sheet-body');
  await expect(pop.locator('.co-mus div')).toHaveCount(1);
  await expect(pop.locator('.co-mus div')).toContainText('tomorrow');
  await expect(pop).toContainText('Everything else is ready');
  await expect(pop).toContainText('not medical advice');
});

/* the session's own ⋯: Make it a deload, and back */
const deloadMenu = async (page, label) => { await page.click('[data-act="sess-menu"]'); await page.locator('#sheet-body [data-mi]', { hasText: label }).click(); await expect(page.locator('#sheet')).toBeHidden(); };

test('when lifts stall a deload is due, but it is the lifter’s call, one session at a time: asked, switched on, dismissed, switched off', async ({ page }) => {
  const h = benchHistory(), bench = h.exercises[0], squat = { id: crypto.randomUUID(), name: 'Back Squat', muscle: 'Quads', kind: 'w' };
  const flat = Array.from({ length: 9 }, (_, i) => session(41 - i * 5, [{ id: 'b' + i, exId: bench.id, sets: sets(80, 5) }, { id: 's' + i, exId: squat.id, sets: sets(100, 5) }]));
  const fake = new FakeSupabase({ exercises: [bench, squat], sessions: flat });
  await login(page, fake, 'A');
  await page.goto('/coach');
  await expect(page.locator('[data-act="co-light"]')).toContainText('Due now');
  await page.locator('[data-act="co-light"]').click();
  await expect(page.locator('#sheet-body')).toContainText('2 of your 2 main lifts have stalled');
  await expect(page.locator('#sheet-body')).toContainText('choose Make it a deload');
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  /* not switched on: full targets, and the session asks */
  await expect(page.locator('.ex .sugg')).not.toContainText('deload');
  await expect(page.locator('.co-band')).toContainText('Deload due');
  await expect(page.locator('.s-meta .st-dl')).toHaveCount(0);
  await page.locator('.co-band [data-act="deload-tog"]').click();
  /* this session is a deload: lighter, fewer sets, the switch on, saved on the session */
  await expect(page.locator('.ex .sugg')).toContainText('deload');
  await expect(page.locator('.ex .sugg')).toContainText('72.5×5');
  await expect(page.locator('.co-band')).toContainText('Deload session');
  await expect(page.locator('.s-meta .st-dl')).toHaveText('Deload');
  const live = () => fake.sessions.find(x => !x.ended_at);
  await expect.poll(() => live()?.deload).toBe(true);
  /* the banner has Dismiss, not End */
  await expect(page.locator('.co-band [data-act="deload-end"]')).toHaveCount(0);
  await page.locator('.co-band [data-act="band-dismiss"]').click();
  await expect(page.locator('.co-band')).toHaveCount(0);
  await expect(page.locator('.s-meta .st-dl')).toBeVisible();
  /* the session's ⋯ turns it off again, at any time */
  await deloadMenu(page, 'Back to full targets');
  await expect(page.locator('.ex .sugg')).not.toContainText('deload');
  await expect.poll(() => live()?.deload).toBe(false);
});

test('a deload is per session: yesterday’s deload session leaves today’s full, until switched on here too', async ({ page }) => {
  const h = benchHistory(), bench = h.exercises[0];
  const yday = { ...session(1, [{ id: 'y1', exId: bench.id, sets: sets(70, 5) }]), deload: true };
  const fake = new FakeSupabase({ exercises: h.exercises, sessions: [...h.sessions, yday] });
  await login(page, fake, 'A');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Bench Press' }).click();
  await expect(page.locator('.s-meta .st-dl')).toHaveCount(0);
  await expect(page.locator('.ex .sugg')).not.toContainText('deload');
  await deloadMenu(page, 'Make it a deload');
  await expect(page.locator('.s-meta .st-dl')).toHaveText('Deload');
  await expect(page.locator('.ex .sugg')).toContainText('deload');
  await expect(page.locator('.co-band')).toContainText('Deload session');
  await expect.poll(() => fake.sessions.find(x => !x.ended_at)?.deload).toBe(true);
});

test('a squat goal: realistic date, milestones and this week’s block, which then sets the session target', async ({ page }) => {
  const squat = { id: crypto.randomUUID(), name: 'Back Squat', muscle: 'Quads', kind: 'w' };
  const climb = Array.from({ length: 10 }, (_, i) => session(35 - i * 3.5, [{ id: 'q' + i, exId: squat.id, sets: sets(100 + i, 5) }]));
  const fake = new FakeSupabase({ exercises: [squat], sessions: climb, profile: { experience: 'intermediate' } });
  await login(page, fake, 'A');
  await page.goto('/exercises/' + squat.id);
  await page.locator('.co-exg [data-act="goal-new"]').click();
  await expect(page.locator('#gl-ex')).toHaveValue(squat.id);
  await page.fill('#gl-kg', '150');
  await expect(page.locator('#gl-pre')).toContainText('likely');
  /* a deadline four weeks out is called out as unrealistic */
  const soon = new Date(Date.now() + 28 * 864e5).toISOString().slice(0, 10);
  await page.fill('#gl-by', soon);
  await page.locator('#gl-by').dispatchEvent('change');
  await expect(page.locator('#gl-pre')).toContainText('isn’t realistic');
  await page.fill('#gl-by', '');
  await page.locator('#gl-by').dispatchEvent('change');
  await page.click('#gl-save');
  await expect(page.locator('#toast')).toContainText('Goal saved');
  await expect.poll(() => fake.profiles[0].lift_goals && fake.profiles[0].lift_goals[0].kg).toBe(150);
  await expect(page.locator('.co-exg')).toContainText('150');

  /* the exercise page shows next time's target from the goal's block */
  await expect(page.locator('.co-nx')).toContainText('× 6');
  /* its plan opens right there */
  await page.locator('.co-exg [data-act="co-goal"]').click();
  await expect(page.locator('#sheet-body .co-goal')).toContainText('150 kg');
  await page.locator('#sheet-body .sh-h [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  /* on the Coach it's a tile: now, the goal, the road between them and the likely month */
  await page.goto('/coach');
  const tile = page.locator('[data-act="co-goal"]');
  await expect(tile).toContainText('/ 150 kg');
  await expect(tile.locator('em')).toHaveText(/^By [A-Z][a-z]+( \d{4})?$/);
  await expect(tile.locator('.co-road')).toHaveAttribute('aria-label', /kg now, on the way to 150 kg/);
  await tile.click();
  const g = page.locator('#sheet-body .co-goal');
  await expect(g.locator('.co-wk')).toContainText('Build block, week 1 of 4');
  await expect(g.locator('.co-wk')).toContainText('4 × 6 at');
  /* the rest folds away until asked for */
  await expect(g.locator('.co-ms')).toBeHidden();
  await g.locator('.co-more summary').click();
  await expect(g.locator('.co-ms')).toBeVisible();
  expect(await g.locator('.co-ms span').count()).toBeGreaterThanOrEqual(3);
  /* the block sets the squat's target in a session */
  await page.goto('/');
  await page.locator('[data-act="start-menu"]:visible').first().click();
  await page.click('[data-st-foot="0"]');
  await page.click('[data-act="add-ex"]');
  await page.locator('[data-act="pk-pick"]', { hasText: 'Back Squat' }).click();
  await expect(page.locator('.ex .sugg')).toContainText('goal block');
  await expect(page.locator('.ex .sugg')).toContainText('×6');
  await expect(page.locator('.co-band')).toContainText('follows your 150 kg plan');
  /* the goal survives a reload */
  await page.goto('/coach');
  await page.reload();
  await expect(page.locator('[data-act="co-goal"]')).toContainText('150 kg');
});

test('reaching a goal: “I lifted it” saves the one-rep max and closes the goal', async ({ page }) => {
  const squat = { id: crypto.randomUUID(), name: 'Back Squat', muscle: 'Quads', kind: 'w' };
  const hist = [session(6, [{ id: 'a', exId: squat.id, sets: sets(120, 3) }]), session(2, [{ id: 'b', exId: squat.id, sets: sets(125, 3) }])];
  const fake = new FakeSupabase({ exercises: [squat], sessions: hist, profile: { lift_goals: [{ id: 'g1', exId: squat.id, kg: 130, at: Date.now() - 30 * 864e5, from: 120 }] } });
  await login(page, fake, 'A');
  await page.goto('/coach');
  const tile = page.locator('[data-act="co-goal"]');
  await expect(tile).toContainText('Ready to test');
  await tile.click();
  /* the goal's menu has it at any time; once it's ready it's the popup's own button */
  await page.locator('#sheet-body [data-act="goal-menu"]').click();
  await expect(page.locator('#sheet-body [data-mi]')).toHaveCount(3);
  await page.locator('#sheet-body .sh-h [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  await tile.click();
  await page.locator('#sheet-body [data-act="goal-hit"]').click();
  await expect(page.locator('#toast')).toContainText('Goal reached');
  await expect(page.locator('[data-act="co-goal"]')).toHaveCount(0);
  /* and the tile offers the next one */
  await expect(page.locator('.co-ti[data-act="goal-new"]')).toContainText('Set one');
  await expect.poll(() => fake.exercises[0].one_rm).toBe(130);
  await expect.poll(() => fake.profiles[0].lift_goals).toBeNull();
});

test('the Coach fits one phone screen, with goals and all, and nothing pokes out at the narrowest', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone layout');
  const fake = withSplit(), bench = fake.exercises[0].id;
  fake.profiles[0].lift_goals = [{ id: 'g', exId: bench, kg: 130, at: Date.now() - 864e5, from: 90 }];
  await login(page, fake, 'A');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-w="coach"] .wi-v').click();
  await page.waitForSelector('.co-say');
  await expect(page.locator('.co-ti')).toHaveCount(4);
  expect(await page.evaluate(() => document.querySelector('.co-foot').getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => [...document.querySelectorAll('.co, .co *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className))).toEqual([]);
});

for (const both of [false, true]) test(both ? 'with both of today’s sessions done, the Coach is done for today and names tomorrow' : 'a second session planned for today is what’s next', async ({ page }) => {
  const h = benchHistory(), ex = h.exercises[0], day = (id, type, same = false) => ({ id, type, same, exercises: [{ id: 'e' + id, exId: ex.id, name: ex.name, muscle: 'Chest', kind: 'w', sets: 3, reps: '8-12' }] });
  const split = { id: crypto.randomUUID(), name: 'Twice', days: [day('d1', 'Push'), day('d2', 'Pull', true), day('d3', 'Legs')] }, min = n => new Date(Date.now() - n * 6e4);
  test.skip(min(6).getDate() !== new Date().getDate(), 'just past midnight');
  const did = (k, i) => ({ id: crypto.randomUUID(), name: split.days[i].type, started_at: min(k).toISOString(), ended_at: min(k - 1).toISOString(), split_id: split.id, split_day: i, items: [{ id: 'n' + i, exId: ex.id, sets: sets(80, 8) }] });
  await login(page, new FakeSupabase({ exercises: h.exercises, sessions: both ? [did(5, 0), did(2, 1)] : [did(5, 0)], splits: [split] }), 'A');
  await page.goto('/coach');
  await expect(page.locator('.co-say')).toHaveText(both ? /^Done for today. Tomorrow, / : 'One more today: pull, your second session.');
  if (both) await expect(page.locator('.co-go [data-act="start-day"]')).toHaveCount(0);
  else await expect(page.locator('.co-go [data-act="start-day"]')).toHaveText(/Start Pull/);
});

test('once the week’s target is met, training again is a bonus, not an order', async ({ page }) => {
  const fake = withSplit(), d = new Date(); test.skip(d.getDay() === 1, 'a week that starts today has no yesterday in it');
  fake.sessions = [session(1, [{ id: 'y', exId: fake.exercises[0].id, sets: sets(80, 8) }])].map(s => ({ ...s, user_id: fake.uid }));
  fake.profiles[0].weekly_target = 1; fake.splits[0].days[0].exercises = [];
  await login(page, fake, 'A');
  await page.goto('/coach');
  await expect(page.locator('.co-say')).toContainText('You’ve hit your 1 session this week, so it’s a bonus.');
});

test('the split shows the coach’s view of it, and a tip when reps have no range', async ({ page }) => {
  const h = benchHistory(), bench = h.exercises[0];
  const split = { id: crypto.randomUUID(), name: 'Fixed reps', days: [{ id: 'd1', type: 'Push', exercises: [{ id: 'e1', exId: bench.id, name: 'Bench Press', muscle: 'Chest', kind: 'w', sets: 3, reps: '8' }] }] };
  const fake = new FakeSupabase({ ...h, splits: [split] });
  await login(page, fake, 'A');
  await page.goto('/splits/' + split.id);
  /* one chest exercise and nothing else: worth a tweak */
  await expect(page.locator('.co-band')).toContainText('Worth a tweak');
  await expect(page.locator('.co-band')).toContainText('doesn\'t train back');
  await expect(page.locator('.co-tip')).toContainText('give reps a range');
  /* the whole reading opens where you are */
  await page.locator('.co-band').click();
  await expect(page.locator('#sheet-body .co-split')).toContainText('exercises for back');
  await expect(page).toHaveURL(/\/splits\//);
  await page.locator('#sheet-body .sh-h [data-act="close"]').click();
  await expect(page.locator('#sheet')).toBeHidden();
  /* and it's a tile on the Coach, there because there's something to act on */
  await page.goto('/coach');
  await page.locator('[data-act="co-fit"]').click();
  await page.locator('#sheet-body [data-act="ts-split"]').click();
  await expect(page).toHaveURL(/\/splits\//);
});

test('switching the coach off in Settings hides it everywhere, and on again brings the card back where it was', async ({ page }) => {
  const fake = withSplit();
  await login(page, fake, 'A');
  await expect(page.locator('[data-w="coach"]')).toBeVisible();
  await page.goto('/settings');
  const sw = page.locator('.toggle[data-act="coach-switch"]');
  await expect(sw).toHaveAttribute('aria-pressed', 'true');
  await sw.click();
  await expect(page.locator('#toast')).toContainText('Coach off');
  await expect.poll(() => fake.profiles[0].coach_on).toBe(false);
  await expect(page.locator('.toggle[data-act="coach-switch"]')).toHaveAttribute('aria-pressed', 'false');
  /* Home: no card */
  await page.goto('/');
  await expect(page.locator('[data-w="coach"]')).toHaveCount(0);
  /* the widget shelf doesn't offer it, and editing Home keeps it saved for later */
  await page.locator('[data-act="edit-home"]').click();
  await page.locator('.wbar-add').click();
  await expect(page.locator('.wshelf [data-add]').first()).toBeVisible();
  await expect(page.locator('.wshelf [data-add="coach"]')).toHaveCount(0);
  await page.locator('.wbar-add').click();
  await page.locator('[data-w="month"] .wrz').click();
  await expect.poll(() => (fake.profiles[0].widgets || []).join(',')).toMatch(/coach.*month:m/);
  await page.locator('.wbar-done').click();
  /* a session from the split: the plain rule (last 80×8 → 82.5×8), no coach note */
  await page.goto('/splits/' + fake.splits[0].id);
  await expect(page.locator('.co-band, .co-tip')).toHaveCount(0);
  await page.locator('[data-act="start-day"]').first().click();
  await page.waitForSelector('.s-top');
  await expect(page.locator('.ex .sugg')).toContainText('82.5×8');
  await expect(page.locator('.co-band')).toHaveCount(0);
  /* the Coach page says it's off and can switch it back on */
  await page.goto('/coach');
  await expect(page.locator('.co-offc')).toContainText('Coach is off');
  await page.locator('.co-offc [data-act="coach-switch"]').click();
  await expect.poll(() => fake.profiles[0].coach_on).toBe(true);
  await expect(page.locator('.co-say')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#dash > [data-w]').nth(1)).toHaveAttribute('data-w', 'coach');
});

test('on a phone the Coach opens full screen, with a close button that goes back', async ({ page }, info) => {
  const fake = withSplit();
  await login(page, fake, 'A');
  await page.locator('[data-w="coach"] .wi-v').click();
  await expect(page).toHaveURL(/\/coach$/);
  const close = page.locator('.co-top [data-act="coach-close"]');
  if (info.project.name === 'phone') {
    await expect(close).toBeVisible();
    /* full screen: the dock steps aside, as for a widget's full view */
    await expect(page.locator('#nav')).toBeHidden();
    await close.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('#nav')).toBeVisible();
  } else {
    /* on a computer it's a page in the sidebar */
    await expect(close).toBeHidden();
    await expect(page.locator('#nav')).toBeVisible();
  }
});

test('the Coach widget on Home: the call, then the first lift and the goal; anywhere on it opens the Coach', async ({ page }) => {
  const fake = withSplit();
  fake.profiles[0].lift_goals = [{ id: 'g', exId: fake.exercises[0].id, kg: 110, at: Date.now() - 864e5, from: 90 }];
  await login(page, fake, 'A');
  const card = page.locator('[data-w="coach"]');
  await expect(card).toContainText('Train');
  /* the 110 kg goal puts bench in its Strength block: 4 reps at 80% of about 101 kg */
  await expect(card.locator('.wi-rw', { hasText: 'Bench Press' }).first()).toContainText('80 × 4');
  await page.locator('[data-act="edit-home"]').click();
  await card.locator('.wrz').click();
  await expect(card).toHaveClass(/wz-l/);
  await page.locator('.wbar-done').click(); await page.waitForTimeout(400);
  await expect(card.locator('.wi-gl')).toContainText('110');
  await card.locator('.wi-gl').click();
  await expect(page).toHaveURL(/\/coach$/);
  await expect(page.locator('[data-act="co-goal"]')).toContainText('110');
});

test('a deload session carries a Deload status: in the Logbook, its calendar day, on the session, and found by searching', async ({ page }, info) => {
  const h = benchHistory(), bench = h.exercises[0];
  const dl = { ...session(2, [{ id: 'd1', exId: bench.id, sets: sets(70, 5) }]), deload: true };
  const fake = new FakeSupabase({ exercises: h.exercises, sessions: [...h.sessions, dl] });
  await login(page, fake, 'A');
  await page.goto('/history');
  await expect(page.locator('#view .row[data-act="open"] .st-dl')).toHaveCount(1);
  await expect(page.locator('#view .row[data-act="open"]', { has: page.locator('.st-dl') }).locator('.rw-d b')).toHaveText(String(new Date(dl.started_at).getDate()));
  await page.locator('#view .hsearch input.search').fill('deload');
  if (await page.locator('#sheet').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('#view .row[data-act="open"]')).toHaveCount(1);
  await page.goto('/session/' + dl.id);
  await expect(page.locator('.s-meta .st-dl')).toHaveText('Deload');
  await page.goto('/logbook');
  await expect(page.locator('.lb-d.dl')).toHaveCount(1);
  await expect(page.locator('.lb-d.dl')).toHaveAttribute('aria-label', /deload/);
});
