// Nine Tides — deck, trick rules and the rival's small brain.
// Pure functions over a plain state object: the view renders it, main.js drives it.

export const HULL_MAX = 20;
export const HAND_SIZE = 5;
export const TIDE_BONUS = 3;
export const TIDE_TURNS = 3;

export const SUITS = [
  { id: 'salt', name: 'Salt', ink: '#7fb2c9', deep: '#22414f' },
  { id: 'reef', name: 'Reef', ink: '#d9705f', deep: '#4a211d' },
  { id: 'gull', name: 'Gull', ink: '#d8b25e', deep: '#4a3a15' },
  { id: 'storm', name: 'Storm', ink: '#9c8fd8', deep: '#2e2748' },
];

export const suitById = (id) => SUITS.find((s) => s.id === id) ?? SUITS[0];

/** mulberry32: a tiny seeded PRNG, so a screenshot run is reproducible. */
export function makeRandom(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Thirty-six cards: values one to nine in each of the four suits. */
export function makeDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value += 1) {
      deck.push({ id: `${suit.id}-${value}`, suit: suit.id, value });
    }
  }
  return deck;
}

export function shuffle(cards, random) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function effectiveValue(card, tide) {
  return card.value + (card.suit === tide ? TIDE_BONUS : 0);
}

export function newDuel(seed = 1) {
  const random = makeRandom(seed);
  const deck = shuffle(makeDeck(), random);
  const player = deck.splice(0, HAND_SIZE);
  const rival = deck.splice(0, HAND_SIZE);
  const tide = SUITS[Math.floor(random() * SUITS.length)].id;
  return {
    random,
    deck,
    tide,
    tideLeft: TIDE_TURNS,
    trick: 1,
    phase: 'player-turn', // player-turn | resolved | over
    hull: { player: HULL_MAX, rival: HULL_MAX },
    hands: { player, rival },
    taken: { player: 0, rival: 0 },
    lastPlay: { player: null, rival: null },
    log: ['The tide sets to ' + suitById(tide).name + '.'],
    winner: null,
    pendingPlayerCard: null,
    verdict: 'Choose a card to open the trick.',
  };
}

export function playableCards(state) {
  return state.hands.player.slice();
}

/** The player commits a card; the rival answers in the same tick. */
export function playTrick(state, playerCard) {
  if (state.phase !== 'player-turn') return state;
  const hand = state.hands.player;
  const index = hand.findIndex((c) => c.id === playerCard.id);
  if (index === -1) return state;

  hand.splice(index, 1);
  const rivalCard = chooseRivalCard(state);
  state.hands.rival = state.hands.rival.filter((c) => c.id !== rivalCard.id);

  const mine = effectiveValue(playerCard, state.tide);
  const theirs = effectiveValue(rivalCard, state.tide);
  state.lastPlay = { player: playerCard, rival: rivalCard };

  let damage = 0;
  if (mine === theirs) {
    damage = 2;
    state.hull.player = Math.max(0, state.hull.player - damage);
    state.hull.rival = Math.max(0, state.hull.rival - damage);
    state.log.push(`Trick ${state.trick}: clash at ${mine} — both hulls take 2.`);
    state.verdict = `Clash at ${mine}. Both hulls take 2.`;
  } else if (mine > theirs) {
    damage = Math.min(9, mine - theirs);
    state.hull.rival = Math.max(0, state.hull.rival - damage);
    state.taken.player += 1;
    state.log.push(`Trick ${state.trick}: your ${label(playerCard)} (${mine}) beats ${label(rivalCard)} (${theirs}) for ${damage}.`);
    state.verdict = `You take the trick — ${damage} into the rival hull.`;
  } else {
    damage = Math.min(9, theirs - mine);
    state.hull.player = Math.max(0, state.hull.player - damage);
    state.taken.rival += 1;
    state.log.push(`Trick ${state.trick}: their ${label(rivalCard)} (${theirs}) beats ${label(playerCard)} (${mine}) for ${damage}.`);
    state.verdict = `The rival takes the trick — ${damage} into your hull.`;
  }

  state.phase = 'resolved';
  return state;
}

/** Refill both holds and turn the tide where it is due. Called after the reveal. */
export function advanceTrick(state) {
  if (state.phase !== 'resolved') return state;
  for (const side of ['player', 'rival']) {
    while (state.hands[side].length < HAND_SIZE && state.deck.length > 0) {
      state.hands[side].push(state.deck.shift());
    }
  }
  state.trick += 1;
  state.tideLeft -= 1;
  if (state.tideLeft <= 0) {
    const next = SUITS[(SUITS.findIndex((s) => s.id === state.tide) + 1) % SUITS.length].id;
    state.tide = next;
    state.tideLeft = TIDE_TURNS;
    state.log.push(`The tide turns to ${suitById(next).name}.`);
  }

  if (state.hull.player <= 0 || state.hull.rival <= 0) {
    state.phase = 'over';
    state.winner = state.hull.rival <= 0 && state.hull.player <= 0
      ? (state.hull.rival < state.hull.player ? 'player' : state.hull.rival > state.hull.player ? 'rival' : 'rival')
      : state.hull.rival <= 0 ? 'player' : 'rival';
    return state;
  }

  if (state.hands.player.length === 0 && state.hands.rival.length === 0 && state.deck.length === 0) {
    state.phase = 'over';
    state.winner = state.hull.player > state.hull.rival
      ? 'player'
      : state.hull.rival > state.hull.player
        ? 'rival'
        : state.taken.player > state.taken.rival ? 'player' : 'rival';
    return state;
  }

  state.phase = 'player-turn';
  state.pendingPlayerCard = null;
  state.verdict = 'Choose a card for the next trick.';
  return state;
}

export function label(card) {
  return `${card.value} of ${suitById(card.suit).name}`;
}

/** The rival answers with the cheapest card that still wins, or the cheapest card it has. */
export function chooseRivalCard(state) {
  const mine = state.hands.player.length
    ? state.hands.player.map((c) => effectiveValue(c, state.tide))
    : [];
  const bestPlayer = mine.length ? Math.max(...mine) : 0;
  const options = state.hands.rival.map((card) => ({ card, eff: effectiveValue(card, state.tide) }));

  const winners = options.filter((o) => o.eff > bestPlayer);
  if (winners.length > 0) {
    winners.sort((a, b) => a.eff - b.eff);
    return winners[0].card;
  }
  const levellers = options.filter((o) => o.eff === bestPlayer);
  if (levellers.length > 0) return levellers[0].card;
  options.sort((a, b) => a.eff - b.eff);
  return options[0].card;
}

/** A duel walked forward with the rival's own answers, for the ?shot=table state. */
export function prelude(state, tricks) {
  for (let i = 0; i < tricks && state.phase === 'player-turn'; i += 1) {
    const hand = state.hands.player;
    if (hand.length === 0) break;
    const pick = hand[Math.floor(makeRandom(state.trick * 7919 + hand.length)() * hand.length)];
    playTrick(state, pick);
    advanceTrick(state);
  }
  state.verdict = 'Choose a card for the next trick.';
  return state;
}
