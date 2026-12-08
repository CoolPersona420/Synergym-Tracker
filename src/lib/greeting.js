/* Home's greeting, its second line: a push to keep improving, made from what the app knows about you. main.js gathers
   the facts (ctx) and picks one line from the pool a fresh way each time Home opens.
   What goes in the pool:
   - where you are: training today, a light day, a deload, mid-session, a second session, rest, done, no plan yet
   - your own numbers: last time's top set on today's first lift ("Beat 80×8."), this week's sessions against your
     target ("Session 2 of 3."), a streak, a tier close at hand
   - your goal (strength, muscle, fitness, fat loss) and your experience
   - after ten days or more away, a welcome back instead (the true thing first)
   Lines about your own numbers go in twice, so they come up more often. Every line fits one line of the greeting on
   a phone (FIT characters); one that would not, say with a long exercise name, is left out. Plain text: main.js
   escapes it. */
export const FIT = 18;
const fits = t => [...t].length <= FIT;

const GOAL = {
  strength: ['Add a little more.', 'Chase the PR.', 'Lift more today.', 'Beat last time.'],
  muscle: ['Every rep counts.', 'One more set.', 'Own every rep.', 'Feel every rep.'],
  fitness: ['Show up. Level up.', 'Keep moving.', 'Better each time.', 'Keep the habit.'],
  fat_loss: ['Keep the strength.', 'Stay strong.', 'Keep showing up.', 'Strong and lean.']
};
const EXP = {
  beginner: ['Learn it. Own it.', 'Form first.', 'Day by day.'],
  intermediate: ['Keep climbing.', 'Go one better.'],
  advanced: ['Never settle.', 'Sharpen the edge.']
};
const PUSH = ['Keep climbing.', 'Outdo yourself.', 'Keep improving.', 'Try harder today.', 'Go one better.', 'Trust the work.'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/* ctx: { state, goal, exp, week: { done, target }, streak, tier: { next: { tier, weeks } }, lift: { name, w, r },
   gapDays, setsLeft, day } (any part may be missing). w is already in your unit, as text */
export function linePool(ctx = {}) {
  const { state = 'free', goal, exp, week, streak = 0, tier, lift, gapDays, setsLeft, day } = ctx;
  const mine = [], add = (arr, t) => { if (t && fits(t)) arr.push(t); };
  const close = tier && tier.next && tier.next.weeks <= 2 ? `Tier ${ROMAN[tier.next.tier]} is close.` : '';
  const weekLeft = week && week.target > 0 && week.target < 10 ? week.target - week.done : 0;
  const general = [...(GOAL[goal] || []), ...(EXP[exp] || []), ...PUSH];
  switch (state) {
    case 'first': return ['Day one. Go.', 'Start strong.'];
    case 'session': {
      const base = ['Finish strong.', 'Don’t stop now.', 'One more set.', 'Dig deeper.', 'Keep pushing.'];
      if (setsLeft === 1) mine.push('Last set. Own it.', 'Last set. Own it.');
      else if (setsLeft > 1 && setsLeft < 100) mine.push(`${setsLeft} sets to go.`, `${setsLeft} sets to go.`);
      return [...mine, ...base];
    }
    case 'second': return ['Round two. Go.', 'Go again.', 'Twice as strong.'];
    case 'easy': {
      if (gapDays >= 10) return ['Welcome back.', 'Ease back in.', 'Go light today.'];
      const l = ['Go light today.', 'Light day. Go.']; add(l, day && `${day}: go light.`); return l;
    }
    case 'deload': return ['Deload. Ease off.', 'Lighter. Smarter.', 'Recover to grow.'];
    case 'rest': return ['Rest. Then rise.', 'Rest to grow.', 'Recover. Rebuild.'];
    case 'done': {
      if (weekLeft > 0) add(mine, `${weekLeft} more this week.`);
      add(mine, close);
      return [...mine, ...mine, 'Earned it.', 'More next time.', 'That’s a wrap.'];
    }
    default: {
      /* training today, or free to train (no split): your numbers first, then your goal and the rest */
      if (gapDays >= 10) return ['Welcome back.', 'Back at it. Go.', 'Start again today.'];
      if (lift && lift.r > 0) {
        const set = +lift.w > 0 ? `${lift.w}×${lift.r}` : `${lift.r} reps`;
        if (lift.name && fits(`${lift.name}: beat ${set}.`)) mine.push(`${lift.name}: beat ${set}.`); else add(mine, `Beat ${set}.`);
      }
      if (weekLeft > 0) add(mine, `Session ${week.done + 1} of ${week.target}.`);
      if (streak >= 3) add(mine, `${streak} weeks strong.`);
      add(mine, close);
      return [...mine, ...mine, ...(state === 'free' ? ['Ready to lift?', 'Let’s train.'] : []), ...general];
    }
  }
}

/* one line from the pool: n is how many times Home has opened, seed is fixed for the app's run, so the line changes
   with each opening; never the same line twice running when the pool has another */
export function pickLine(pool, n, seed, last) {
  if (!pool.length) return '';
  const h = Math.sin(seed * 9301.7 + n * 12.9898) * 43758.5453;
  let i = Math.floor((h - Math.floor(h)) * pool.length) % pool.length;
  if (pool[i] === last && pool.some(x => x !== last)) { do i = (i + 1) % pool.length; while (pool[i] === last); }
  return pool[i];
}
