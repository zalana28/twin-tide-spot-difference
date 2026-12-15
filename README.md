# Twin Tide — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zalana28/twin-tide-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zalana28/twin-tide-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Entry for make.fun's
[Best Spot the Difference Game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
bounty ($100, deadline 2026-12-16 04:00 UTC).

Two harbours sit side by side, drawn procedurally on canvas — dusk sky, lighthouse
beam, sailboats, lit windows, market stalls, festival lanterns, gulls, crates, water
glitter. They look identical. They are not: **8–10 differences** hide in each scene.

## Play

Open `game/index.html` in a desktop browser. No build step, no network, no assets —
plain HTML + ES modules + canvas + WebAudio bleeps.

- **3 levels** — Dusk Harbor (10 differences), Dawn Market (9), Night Festival (10),
  each with its own palette, props and subtler tricks as you climb.
- Click **either** harbour to mark a difference; green rings with check badges appear
  on both panels at once.
- Big counter (`4 of 10 found · 6 remain`), progress pips, timer, mistake counter
  (wrong clicks shake the panel and stamp a red ✕), score, and 3 pulsing-ring hints
  per level.
- Keyboard play: arrow-key cursor, `Enter` to mark, `Tab` switches harbour,
  `H` hint, `R` restart, `1`/`2`/`3` jump levels.
- Deterministic seeded rendering: the twins are pixel-identical except for the
  listed differences, so every mark is fair.

## Layout

- `game/index.html` — page, HUD frame, styles
- `game/src/levels.js` — palettes and the difference lists (shared 600×500 space)
- `game/src/scene.js` — the procedural harbour painter
- `game/src/main.js` — game state, markers, timer, screenshot states (`?shot=cover`)
- `game/src/input.js` — pointer + keyboard
- `game/src/hud.js` — counter / pips / overlay DOM
- `game/src/audio.js` — synthesised WebAudio effects
- `main.ts` — Node 22 entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via the vendored make.fun library
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally)
- `screenshots/` — four real browser renders; `1-cover.jpg` is the cover

## License

MIT — see [LICENSE](LICENSE).
