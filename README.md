# Fossil Storm Rover

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/adeputra403/rover-badai-fosil/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/adeputra403/rover-badai-fosil/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An expedition on planet Kriel: drive a rover across an alien planet's
surface, scan underground to reveal fossils, collect them, then bank them
at the lander before the dust storm hits in 3 minutes. Goal: bank fossils
worth 900 pts.

- **Drive:** WASD or arrow keys (on-screen D-pad works too) — isometric movement in 4 directions
- **Scan:** Space or the SCAN button — 25 energy, recharges slowly (faster near the lander)
- **Collect:** drive over revealed fossils to pick them up
- **Bank:** return to the lander — unbanked fossils are lost when the storm hits

2D canvas browser game in isometric view, in English, all assets drawn
procedurally on canvas (no image files, no network, no build step).

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshots: `shots.json` (`?shot=start|play|scan|end&seed=1`).

## make.fun entry

Entry for the bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
($175, 50 places). `main.ts` submits `game/` + `screenshots/` and
writes `dossier.json` with the vendored make.fun library.
