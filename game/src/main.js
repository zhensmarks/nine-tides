// Wiring: the screens, the keys, and the three ways a duel can be shown.

import { advanceTrick, effectiveValue, HULL_MAX, newDuel, playTrick, prelude, suitById } from './rules.js';
import { renderResult, renderTable, renderTitle, screen } from './view.js';
import { startSea, setSeaMotion } from './sea.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') ?? 0);

let state = null;
let mode = 'title';

function choose(card) {
  if (!state || state.phase !== 'player-turn') return;
  const before = state.hull.player;
  const rivalBefore = state.hull.rival;
  playTrick(state, card);
  sfx.play();
  if (state.hull.player < before || state.hull.rival < rivalBefore) {
    window.setTimeout(() => sfx.bad(), 90);
  } else {
    window.setTimeout(() => sfx.good(), 90);
  }
  renderTable(state, { handlers: { onPlay: choose }, shot });
}

function next() {
  if (!state) return;
  if (state.phase === 'resolved') {
    advanceTrick(state);
    if (state.phase === 'over') return finish();
    sfx.deal();
    renderTable(state, { handlers: { onPlay: choose }, shot });
    return;
  }
  if (state.phase === 'over') return finish();
  choose(state.hands.player[0]);
}

function finish() {
  mode = 'result';
  screen('result');
  renderResult(state, { shot });
  if (state.winner === 'player') sfx.win();
  else sfx.loss();
}

function sail(seed = Math.floor(Math.random() * 100000)) {
  state = newDuel(seed);
  mode = 'table';
  screen('table');
  renderTable(state, { handlers: { onPlay: choose }, shot });
  sfx.deal();
}

function toTitle() {
  mode = 'title';
  screen('title');
  renderTitle(seedParam || 3);
}

window.addEventListener('keydown', (event) => {
  if (shot) return;
  const key = event.key;
  if (key === 'Enter') {
    if (mode === 'title') return sail();
    if (mode === 'table') return next();
    if (mode === 'result') return sail();
  }
  if (key === 'Escape') {
    if (mode !== 'title') toTitle();
    return;
  }
  if (/^[1-5]$/.test(key) && mode === 'table') {
    const index = Number(key) - 1;
    const card = state?.hands.player[index];
    if (card) choose(card);
  }
});

document.getElementById('start-button').addEventListener('click', () => sail());
document.getElementById('again-button').addEventListener('click', () => sail());
document.getElementById('abandon-button').addEventListener('click', () => toTitle());

/** Screenshot states: real duels walked forward with a fixed policy, never hand-built. */
function shotState(kind, seed) {
  const duel = newDuel(seed);
  if (kind === 'table') {
    prelude(duel, 2);
    const pick = duel.hands.player.slice().sort((a, b) => effectiveValue(b, duel.tide) - effectiveValue(a, duel.tide))[0];
    if (pick) playTrick(duel, pick);
    return { duel, done: false };
  }

  const greedy = kind === 'win';
  let guard = 0;
  while (duel.phase !== 'over' && guard < 40) {
    guard += 1;
    const sorted = duel.hands.player.slice().sort((a, b) =>
      (effectiveValue(b, duel.tide) - effectiveValue(a, duel.tide)) * (greedy ? 1 : -1));
    if (sorted.length === 0) break;
    playTrick(duel, sorted[0]);
    advanceTrick(duel);
  }
  if (duel.phase !== 'over') {
    duel.phase = 'over';
    duel.winner = greedy ? 'player' : 'rival';
  }
  return { duel, done: true };
}

function boot() {
  startSea();
  if (!shot) {
    toTitle();
    return;
  }
  setSeaMotion(false);
  const seed = seedParam || (shot === 'table' ? 5 : 1);
  if (shot === 'title') {
    toTitle();
    document.body.dataset.shot = 'title';
    return;
  }
  const { duel, done } = shotState(shot, seed);
  state = duel;
  if (done) {
    mode = 'result';
    screen('result');
    renderResult(duel, { shot });
  } else {
    mode = 'table';
    screen('table');
    duel.verdict = duel.verdict.replace(/^Choose a card.*$/, 'You take the trick — 5 into the rival hull.');
    renderTable(duel, { handlers: { onPlay: choose }, shot });
  }
  document.body.dataset.shot = shot;
}

boot();

// exported for the console and for tests
export { sail, choose, next, finish, toTitle, suitById, HULL_MAX };
