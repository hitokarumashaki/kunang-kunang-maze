# Kunang-Kunang — Lantern Labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hitokarumashaki/kunang-kunang-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hitokarumashaki/kunang-kunang-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A night-garden maze game for the browser. You are the lantern keeper,
guiding lost fireflies (kunang-kunang) through five hedge labyrinths to
the glowing EXIT gate. Every run is timed and step-counted, and the
explorer's map fills in as you walk.

## How to play

- **WASD / arrow keys** walk, **Shift** sprints.
- **Click** any corridor to pathfind there (hover previews the route).
- **H** — hint thread: a rose thread shows the way to the key or the EXIT (limited charges).
- **B** — break the hedge wall you are facing to carve a shortcut (limited charges).
- **R** restarts the level, **M** mutes the sound.

## The five gardens

1. **Firefly Garden** — learn the corridors, collect fireflies.
2. **Brass Key Hedge** — a locked door blocks the way out; find its key.
3. **Thorn and Portal** — thorn traps steal 5 seconds, violet portals swap
   your place, and a gloom moth patrols the true route.
4. **Lantern Dark** — short lantern light, but the EXIT beacon glows through
   the dark and explored corridors stay lit in memory.
5. **The Grand Kunang Maze** — two keys, two portals, two gloom moths, one
   long night.

Wrong turns cost steps, time and stars: finish under par steps and par
time with fireflies in hand for a three-star rating. Gloom moths drift
along the obvious route from level 3 — a touch steals 5 seconds.

## Running it

Serve the `game/` folder with any static HTTP server and open
`index.html` in a desktop browser. No build step, no network requests,
no dependencies — plain HTML, CSS and ES modules, with all sound
synthesised through WebAudio.

`main.ts` (Node 22, standard library only) hands the entry in: it copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` using the vendored library in `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
