// Rendering: takes the duel state and paints the three screens.

import { cardElement, playedCard, suitMark, titleFan } from './art.js';
import { HULL_MAX, SUITS, suitById } from './rules.js';

const $ = (id) => document.getElementById(id);

export function renderTitle(seed = 3) {
  const fan = $('title-fan');
  fan.innerHTML = '';
  if (fan.dataset.seeded === String(seed)) return;
  fan.dataset.seeded = String(seed);
  const props = [
    { suit: 'salt', value: 9 },
    { suit: 'storm', value: 7 },
    { suit: 'reef', value: 4 },
  ];
  for (const el of titleFan(props)) fan.appendChild(el);
}

function suitKey(suit) {
  return `<span class="mini-suit" title="${suit.name}">${suitMark(suit.id, 18)}</span>`;
}

export function renderTable(state, options = {}) {
  const { handlers = {}, shot = null } = options;

  $('trick-number').textContent = String(state.trick);
  $('deck-count').textContent = String(state.deck.length);
  $('tide-suit').innerHTML = `${suitMark(state.tide, 22)}<b>${suitById(state.tide).name}</b>`;
  $('tide-turns').textContent = `turns in ${state.tideLeft}`;
  $('tide-suit').style.setProperty('--tide-ink', suitById(state.tide).ink);

  $('player-hull').textContent = String(state.hull.player);
  $('rival-hull').textContent = String(state.hull.rival);
  $('player-hull-fill').style.width = `${(state.hull.player / HULL_MAX) * 100}%`;
  $('rival-hull-fill').style.width = `${(state.hull.rival / HULL_MAX) * 100}%`;
  $('player-hull-fill').classList.toggle('low', state.hull.player <= 6);
  $('rival-hull-fill').classList.toggle('low', state.hull.rival <= 6);

  const playerHand = $('player-hand');
  playerHand.innerHTML = '';
  const myCards = state.hands.player;
  $('player-count').textContent = String(myCards.length);
  myCards.forEach((card, index) => {
    const el = cardElement(card, { playable: state.phase === 'player-turn' });
    el.dataset.hotkey = String(index + 1);
    const key = document.createElement('span');
    key.className = 'hotkey';
    key.textContent = String(index + 1);
    el.appendChild(key);
    el.addEventListener('click', () => handlers.onPlay?.(card));
    playerHand.appendChild(el);
  });
  if (myCards.length === 0) playerHand.innerHTML = '<div class="hand-empty">hold empty — the sea decides</div>';

  const rivalHand = $('rival-hand');
  rivalHand.innerHTML = '';
  $('rival-count').textContent = String(state.hands.rival.length);
  for (const card of state.hands.rival) {
    const el = cardElement(card, { small: true });
    el.classList.add('rival-card');
    rivalHand.appendChild(el);
  }
  if (state.hands.rival.length === 0) rivalHand.innerHTML = '<div class="hand-empty">their hold is empty</div>';

  const slotPlayer = $('slot-player');
  const slotRival = $('slot-rival');
  slotPlayer.innerHTML = '<span class="slot-tag">YOUR PLAY</span>';
  slotRival.innerHTML = '<span class="slot-tag">THEIR PLAY</span>';

  if (state.lastPlay.player) {
    slotPlayer.appendChild(playedCard(state.lastPlay.player, state.tide));
  } else {
    slotPlayer.appendChild(placeholderCard('?'));
  }
  if (state.lastPlay.rival) {
    slotRival.appendChild(playedCard(state.lastPlay.rival, state.tide));
  } else {
    slotRival.appendChild(placeholderCard('?'));
  }

  $('versus').textContent = state.lastPlay.player && state.lastPlay.rival
    ? `${state.lastPlay.player.value + (state.lastPlay.player.suit === state.tide ? 3 : 0)} : ${state.lastPlay.rival.value + (state.lastPlay.rival.suit === state.tide ? 3 : 0)}`
    : 'VS';
  $('versus').classList.toggle('numeric', Boolean(state.lastPlay.player && state.lastPlay.rival));
  const versusLabel = $('versus-label');
  if (versusLabel) versusLabel.textContent = state.lastPlay.player && state.lastPlay.rival ? 'YOU : RIVAL' : '';

  $('verdict').textContent = state.verdict;
  $('verdict').className = 'verdict' + (state.phase === 'resolved' ? ' hot' : '');
  $('tricks-player').textContent = String(state.taken.player);
  $('tricks-rival').textContent = String(state.taken.rival);

  const log = $('ship-log');
  log.innerHTML = '';
  for (const line of state.log.slice(-6)) {
    const item = document.createElement('li');
    item.textContent = line;
    log.appendChild(item);
  }
  log.scrollTop = log.scrollHeight;

  $('prompt').textContent = state.phase === 'resolved'
    ? 'ENTER — next trick'
    : state.phase === 'over'
      ? 'ENTER — see the reckoning'
      : 'Your move: click a card or press 1–5.';

  document.body.dataset.phase = state.phase;
  if (shot) document.body.dataset.shot = shot;
  document.body.dataset.tide = state.tide;
}

function placeholderCard(text) {
  const el = document.createElement('div');
  el.className = 'card placeholder';
  el.innerHTML = `<span class="ghost-mark">${text}</span>`;
  return el;
}

export function renderResult(state, options = {}) {
  const won = state.winner === 'player';
  $('result-word').textContent = won ? 'VICTORY' : 'WRECKED';
  $('result-word').className = 'result-word ' + (won ? 'win' : 'loss');
  $('result-sub').textContent = won
    ? 'The rival hull split at the waterline. The light stays lit.'
    : 'Your deck went under. The tide keeps what it takes.';

  const stats = $('result-stats');
  stats.innerHTML = '';
  const rows = [
    ['TRICKS — YOU / RIVAL', `${state.taken.player} / ${state.taken.rival}`],
    ['YOUR HULL', `${state.hull.player} / ${HULL_MAX}`],
    ['RIVAL HULL', `${state.hull.rival} / ${HULL_MAX}`],
    ['CARDS UNPLAYED', String(state.deck.length + state.hands.player.length + state.hands.rival.length)],
  ];
  for (const [key, value] of rows) {
    const cell = document.createElement('div');
    cell.className = 'stat-cell';
    cell.innerHTML = `<span class="stat-key">${key}</span><span class="stat-value">${value}</span>`;
    stats.appendChild(cell);
  }

  document.body.dataset.result = won ? 'win' : 'loss';
  if (options.shot) document.body.dataset.shot = options.shot;
}

export function renderTideLegend() {
  const host = document.querySelector('.tide-legend');
  if (!host) return;
  host.innerHTML = SUITS.map(suitKey).join('');
}

export function screen(name) {
  for (const id of ['screen-title', 'screen-table', 'screen-result']) {
    $(id).classList.toggle('hidden', id !== `screen-${name}`);
  }
  document.body.dataset.screen = name;
}
