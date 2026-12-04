# The Quiet Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/CriZt89/best-space-exploration-game-20261204-1200-bot/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/CriZt89/best-space-exploration-game-20261204-1200-bot/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A space exploration survey game. You fly the survey ship SSV Kite-9 out of
Kite Station into the Quiet Reach: scan to reveal jungle worlds, lava
worlds, ringed ice giants, derelict arks, nebula vents and shard fields,
dock slow to collect samples and salvage upgrades, and bring the samples
home. Near sites are modest and safe; the far eastern sites pay far more,
but fuel is finite, depots are few, and radiation, asteroids and gravity
wells punish a greedy route. Chart 8 sites and return before fuel, oxygen
or hull runs out.

## How to play

- **WASD / arrow keys** or **hold mouse**: thrust (the ship drifts)
- **SHIFT**: brake before docking
- **SPACE / E**: scan pulse — reveals sites and their sample value
- **F**: dock and collect when slow beside a named site
- **R**: restart the survey

Fuel depots refill you; wrecks hide upgrades (hull plating, a longer tank,
ion sails). Watch the discovery log, star chart and nav computer: they tell
you what you found, where fuel is, and whether the next leg is worth it.

## How to run

Static files, no build step, no network. Serve `game/` with any static
HTTP server and open `game/index.html` in desktop Chrome, for example:

```sh
python3 -m http.server --directory game 8080
```

Then visit the local address it prints. To build the hand-in output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Referral code: `0mvqyv2b`
