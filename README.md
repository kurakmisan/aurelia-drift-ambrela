# AURELIA DRIFT — a salvage race across five sectors

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kurakmisan/aurelia-drift-ambrela/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kurakmisan/aurelia-drift-ambrela/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

An entry for the make.fun bounty **[Make the best space exploration game](https://make.fun/c/best-space-exploration-game-20261204-1200)**.

You fly the salvage skiff *Aurelia* out of Port Aurelia. Scan the dark for
hidden anomalies, mine planets and rocks, sell the ore, sign contracts at the
stations, refit the skiff in the yard, jump through the gates to two more
sectors, and file your log at home before the storm front, a wall of plasma
that sweeps every sector from east to west, reaches the port. Everything
you find is written into the Captain's Log.

## What is in it

| Count | What |
| --- | --- |
| 5 sectors | Vermilion Reach, Cobalt Shoals, Umbral Deep (around a dark star), Saffron Verge, Pale Lattice |
| 1 rival | the Magpie, a second salvage skiff with 8 shown states (seeking, claiming, hauling, docked, heading for a gate, fleeing the storm, jammed, gone); she claims hidden signals before you do, and a scan ping that reaches her jams her for 15 s |
| 21 planets, 6 moons | each planet mineable, each with its own gravity |
| 7 stations | each with its own ore price and contract board; three are relays that mark a hidden signal |
| 40 anomalies | 8 hidden per sector, 6 glyph kinds, 5 kinds of boon (fuel, hull, ore, time, signal) |
| 12 jump gates | two or three per sector; a jump burns 10% fuel (5% with the Gate Tuner) |
| 20 contracts | surveys, ore hauls, couriers, fly-bys, yard trials; 3 active at a time (5 in Long Haul, +1 with the Broker's Seal) |
| 16 upgrades | YARD (flight and survival): tanks, plating, vector engine, lean injectors, storm shield, bumper frame, gravity keel, reserve cells. LAB (survey and trade): wide-band array, fast capacitor, cargo racks, laser drill, assay bench, survey licence, gate tuner, broker's seal |
| 1 storm front | a visible wall that crosses each sector as the clock runs down; space behind it burns the hull |
| 11 hazard zones, 45 rocks | 5 radiation belts, 6 ion squalls, 45 asteroids, and 3 stars that burn |
| 12 medals | kept between runs |
| 3 modes | Storm Run (6:40, a filed log pays +50%), Long Haul (13:20, carry 5 contracts), Free Drift (no storm, not scored) |

After a run the summary shows the banked numbers, the medals, a
credits-over-time graph, a debrief that says why the run ended the way it
did and what was left, and a replay of your route across the five sector
charts from the flight recorder.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Thrust (Newtonian: you drift, gravity pulls) |
| Hold left mouse | Steer toward the pointer |
| Space, or the SCAN button | Scan ping: reveals hidden anomalies in range |
| E, or the ACTION button | Dock at a station, mine a planet or rock, jump at a gate, undock |
| Tab (or T) while docked | Switch between TRADE, CONTRACTS, YARD and LAB |
| 1–9 while docked | Pick a row: sell, refuel, repair, file the log, sign a contract, fit an upgrade |
| 1 / 2 / 3 on the title | Choose Storm Run, Long Haul or Free Drift |
| C | Open the sector chart (the flight holds while it is open) |
| P / Esc | Pause |
| R | Restart the run (press twice while flying) |
| M | Mute |

Every panel button can also be clicked.

**The loop.** Thrust burns fuel and gravity bends every route. A scan finds
anomalies (30 cr and up, more the farther from a station, plus a boon). Mine
beside a planet or rock, sell at a station (prices differ), and spend the
credits on fuel, repairs and upgrades. Contracts pay for surveys, hauls and
crossings. Relays mark the nearest hidden signal with a `?` on the chart.
File the log at Port Aurelia to bank the whole purse. If the storm clock runs
out first, or the skiff is lost, only half the purse is banked. The best
banked run is kept per mode.

**Watch out.** Stars burn the hull up close and the dark star pulls hard.
Hitting a planet or rock faster than a gentle touch costs hull. Radiation
belts wear the hull, ion squalls bleed fuel and push you off course. Dry
tanks leave reserve thrusters only; a station gives a broke, dry skiff a
free ration.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open the page in desktop Chrome. No build step, no network requests, no
libraries: plain JavaScript modules and Canvas 2D, with synthesised WebAudio
sound and music. `?seed=N` fixes the layout, `?mode=storm|haul|drift` picks
the mode, `?storm=N` shortens the clock (a testing option) and `?debug=1`
installs a read-only handle the test tools use. An ordinary visit has none.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`.

## Layout

`game/index.html` and `game/style.css` are the page. `game/src/` holds 38
modules, one job each:

| Rules (no DOM) | |
| --- | --- |
| `config.js` | every gameplay number |
| `rng.js` | seeded random numbers |
| `sector-charts.js`, `sector-charts-outer.js` | the five sectors as data |
| `rival.js`, `render-rival.js` | the Magpie: her state machine, and how she is drawn in flight, on the charts and in the HUD |
| `sector.js` | builds a sector from its chart and the seed |
| `simulation.js` | the pure game core the loop and the tests drive |
| `ship.js` | flight, gravity, collisions, fuel, hull |
| `scan.js`, `discoveries.js` | the scan ping, what a find pays |
| `mining.js`, `dock-menu.js` | docking, mining, trade, the dock orders |
| `contracts.js`, `upgrades.js`, `medals.js`, `modes.js` | the 20 contracts, 16 upgrades, 12 medals, 3 modes |
| `jump-gates.js`, `hazards.js`, `storm-front.js` | gates, belts and squalls, the storm wall |
| `captain-log.js`, `flight-recorder.js`, `run-analysis.js` | the log, the route recorder, the debrief |

| Page | |
| --- | --- |
| `main.js`, `input.js` | boot, the fixed-step loop, keyboard and mouse |
| `render.js`, `render-kit.js`, `render-skiff.js` | the world, shared drawing, the skiff |
| `render-hud.js`, `render-chart.js`, `render-dock.js` | flight HUD, sector charts, dock panel |
| `render-refit.js`, `render-storm.js` | the refit board beside the dock panel, the storm wall |
| `render-screens.js`, `render-summary.js` | title, pause, chart screen, mission summary |
| `audio.js`, `music.js` | synthesised effects and score |
| `debug-handle.js` | the read-only test handle behind `?debug=1` |

`screenshots/` holds four unedited frames of one run flown in headless Chrome
with real key presses; `shots.json` says how each was taken.

## Tested

The maker's tools (kept beside this repository, not shipped in the game) run
a pure-simulation autopilot through whole runs (23 checks), a determinism
suite (9 checks) and a live browser suite with real keys and clicks (42
checks, including zero console errors and zero requests outside localhost).

An original game: its own names, art, sounds and sectors. Built for the
make.fun bounty under @ambrela. MIT licensed.
