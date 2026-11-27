[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/febry10/not-on-the-menu/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/febry10/not-on-the-menu/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Not on the Menu — A Turkey's Great Escape

A side-scrolling chase game for make.fun's *turkey-run-game-01* bounty.
Wattle the turkey is **not** going to be Thanksgiving dinner. Farmer Hank
is right behind him — and the only way out is 1,500 metres of farmyard,
barnyard gate and kitchen, ending in one leap through the kitchen window.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
visit http://localhost:8080). Static files only: no build step, no network.

- **Space / ↑ / click** — jump; press again mid-air to flap
- **↓** — duck, fast-fall, and **hide** in haystacks, corn rows, pantries
  and under kitchen tables while Hank searches for you
- **P** pause · **M** mute

Jump fences and hay bales, splash through mud (it slows you — and Hank
knows it), grab corn for a sugar-rush speed burst, dodge the carving
knives Hank starts throwing at the gate, time the flaming ovens in the
kitchen, and watch the **HANK-O-METER**: when it pulses red, he is close
enough to grab. Three hearts. Get caught or lose them all and dinner is
back on.

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` out
  and writes `dossier.json` with the vendored `buildDossier`
- `game/js/config.js` — every tuning number
- `game/js/input.js` — keyboard/mouse, press queue for the fixed-step loop
- `game/js/audio.js` — WebAudio-synthesized music and effects (no files)
- `game/js/sprites.js` — all art, drawn procedurally on canvas
- `game/js/world.js` — the three stages and their obstacle set pieces
- `game/js/entities.js` — turkey physics, Hank's chase/search/lunge AI,
  knives, particles
- `game/js/hud.js` — score, hearts, stage banners, the HANK-O-METER
- `game/js/screens.js` — title and end screens
- `game/js/main.js` — state machine, collisions, staged `?shot=` scenes

MIT licensed.
