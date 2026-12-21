# The Tide Ledger — One Room, Three Locks, the Sea Comes Back at Dawn

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/rendyhermawan22222-source/makefun-escape-room-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/rendyhermawan22222-source/makefun-escape-room-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)


A complete escape-room game for the make.fun bounty
[Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600).
Static files, no build step, no network: serve `game/` with any static HTTP
server and open `game/index.html` in desktop Chrome.

## The room

You are locked in the harbour tide-office as the flood comes in. One room in
a single frame, drawn entirely in code on a 1280×640 canvas — arched window
with a sweeping lighthouse, tide table, stopped clock, harbour safe, three
bearing paintings, bookshelf, keeper's desk and ledger, compass-rose rug with
a sleeping cat, tide gauge, and the only door. **Every clue is written on the
room itself.**

## The three chained locks

1. **Keypad safe** — the code is the circled highest-water hour on the tide
   table (the stopped clock keeps the same hour): `04:17`. Inside: a brass
   key and a crank handle.
2. **Chained door** — the brass key opens the padlock and chain.
3. **Tide-wheel dial** — oil it (oil can hidden on the bookshelf), fit the
   crank, then turn her home by the paintings' bearings: gull 045°, anchor
   180°, star 270°.

The tide rises for ten minutes; wrong codes and wrong bearings let the sea
in faster (−30 s). Sixteen searchable hotspots, an inventory, a hint system,
synthesised sound (no audio files), and a score formula on screen:
`seconds left × 10 + locks × 500 − hints × 150 − wrong codes × 100`.

## Layout

- `game/index.html` — HUD (locks, flood clock, tide bar, score), canvas, inventory
- `game/src/art.js` — the whole room drawn in code
- `game/src/main.js` — state, hotspots, keypad/dial/ledger close-ups, timer, score
- `screenshots/` — four real renders (`?shot=cover|keypad|dial|win`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`,
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)

## License

MIT — see `LICENSE`.
