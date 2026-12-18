// Card faces, suit marks and the little brass frame around them.
// Everything is drawn from inline SVG and CSS, so the game loads no image files at all.

import { suitById } from './rules.js';

const PATHS = {
  salt: 'M12 2 L22 12 L12 22 L2 12 Z M12 6 L18 12 L12 18 L6 12 Z',
  reef: 'M12 21 C6 21 3 17 3 12 C3 8 6 5 9 5 C11 5 12 7 12 9 C12 7 13 5 15 5 C18 5 21 8 21 12 C21 17 18 21 12 21 Z',
  gull: 'M2 15 C6 15 8 12 12 9 C16 12 18 15 22 15 C19 18 16 18 13 16 C12.6 15.7 12.3 15.7 12 16 C9 18 5 18 2 15 Z',
  storm: 'M2 8 C5 4 8 4 11 8 C14 12 17 12 22 8 L22 12 C17 16 14 16 11 12 C8 8 5 8 2 12 Z M2 15 C5 11 8 11 11 15 C14 19 17 19 22 15 L22 17 C17 21 14 21 11 17 C8 13 5 13 2 17 Z',
};

export function suitMark(suitId, size = 22) {
  const suit = suitById(suitId);
  return `<svg class="suit-mark" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">` +
    `<path d="${PATHS[suit.id] ?? PATHS.salt}" fill="${suit.ink}"></path></svg>`;
}

function pips(value, suitId) {
  const cells = [];
  for (let i = 0; i < value; i += 1) cells.push(suitMark(suitId, 14));
  return `<div class="pip-grid pips-${value}">${cells.join('')}</div>`;
}

/** One card element. faceUp=false draws the waxed card back. */
export function cardElement(card, options = {}) {
  const { faceUp = true, small = false, playable = false, marker = '' } = options;
  const el = document.createElement('button');
  el.className = 'card' + (small ? ' small' : '') + (faceUp ? '' : ' back') + (playable ? ' playable' : '');
  el.type = 'button';

  if (!faceUp) {
    el.innerHTML = '<span class="back-wax"><span class="back-mark">IX</span></span>';
    el.disabled = true;
    return el;
  }

  const suit = suitById(card.suit);
  el.dataset.cardId = card.id;
  el.dataset.suit = card.suit;
  el.style.setProperty('--suit-ink', suit.ink);
  el.style.setProperty('--suit-deep', suit.deep);
  el.innerHTML = `
    <span class="corner top-left"><b>${card.value}</b>${suitMark(card.suit, 13)}</span>
    ${pips(card.value, card.suit)}
    <span class="card-name">${card.value} · ${suit.name}</span>
    ${marker ? `<span class="card-marker">${marker}</span>` : ''}
  `;
  return el;
}

/** A card already on the felt: face up, value and suit as on the hand, no extra chrome. */
export function playedCard(card, tide, options = {}) {
  const el = cardElement(card, { faceUp: true, ...options });
  el.classList.add('on-felt');
  if (card.suit === tide) el.classList.add('tide-card');
  el.disabled = true;
  return el;
}

/** Three cards fanned out on the title screen: fixed, so the cover shot never changes. */
export function titleFan(cards) {
  return cards.map((card, index) => {
    const el = cardElement(card, { faceUp: index !== 1 });
    el.classList.add('fan-card');
    el.style.transform = `rotate(${(index - 1) * 9}deg) translateY(${Math.abs(index - 1) * 8}px)`;
    el.disabled = true;
    return el;
  });
}
