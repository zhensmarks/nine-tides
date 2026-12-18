# nine-tides

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zhensmarks/nine-tides/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zhensmarks/nine-tides/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Nine Tides** — a trick-taking duel of salt and storm, played in the browser against a rival ship.

Thirty-six cards: values one to nine in four suits (Salt, Reef, Gull, Storm). Each side starts with a
twenty-point hull and holds five cards. Both sides play one card a trick, and the higher card takes it —
the difference goes into the loser's hull, capped at nine. A tie is a clash: both hulls take two.

The tide is trump. A card of the tide suit counts three higher, and the tide turns to the next suit
every three tricks, so a held card can go from dead weight to a winning play between one trick and the
next. When both holds and the deck run dry, the fuller hull takes the duel; a level hull is settled by
tricks taken.

The rival is not a dice roll: it answers with the cheapest card that still beats your best, takes a
clash when it cannot win, and throws its lowest card when the trick is already lost.

Every card face is drawn by the game's own code — inline SVG suit marks on CSS card stock, no image
files, no fonts, no network.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` with no build step: a desktop browser opens
`game/index.html` and plays with nothing loaded from the network. `?shot=title|table|win|lose` stages a
scripted frame from a fixed seed; that is how `screenshots/` was taken.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the make.fun game library.

## Layout

```
game/index.html      the three screens: title, table, result
game/src/main.js     wiring, keys, and the scripted screenshot states
game/src/rules.js    the deck, trick resolution, the rival's answer
game/src/view.js     rendering a duel state onto the three screens
game/src/art.js      card faces and suit marks, built from inline SVG
game/src/sea.js      the canvas sea behind the table
game/src/audio.js    WebAudio blips for deal, take and hull hits
game/src/style.css   dark water, ivory cards, brass instruments
```
