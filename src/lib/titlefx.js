/* How Home's name comes in (style.css: .g-name[data-fx]). Each time Home opens it takes the next card of a shuffled
   deck: every animation plays once before any comes back, and never the same one twice in a row. */
export const TITLE_FX = ['brush', 'neon', 'katana', 'decode'];

/* state: { deck: the ones still to play, last: the one just played }, as kept on the device; returns the next one and
   the new state. rnd is Math.random, or a fixed sequence in tests */
export function nextFx(state, rnd = Math.random) {
  const last = TITLE_FX.includes(state?.last) ? state.last : '';
  let deck = Array.isArray(state?.deck) ? state.deck.filter((f, i, a) => TITLE_FX.includes(f) && a.indexOf(f) === i) : [];
  if (!deck.length) {
    deck = [...TITLE_FX];
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    if (deck[0] === last) deck.push(deck.shift());
  }
  const fx = deck.shift();
  return { fx, state: { deck, last: fx } };
}
