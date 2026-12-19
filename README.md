# Aurora Courier — Island Ring Run

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ekowindi24/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ekowindi24/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A complete flight game for the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200): you fly the dawn mail run over a golden-hour archipelago — take off from Home Isle's lit runway, thread eight glowing delivery rings over pine peaks, a river valley, harbour boats and a lighthouse, then bring the little Aurora Post plane home and land gently before the fuel runs dry.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network requests, every sound synthesised with WebAudio.

- **↑ / ↓** pitch · **← / →** bank and turn · **Q / E** rudder · or drag the mouse to steer
- **Shift / Ctrl** throttle · **Space** brake on the ground
- **F** flaps · **G** landing gear · **C** chase/cockpit camera · **T** air start · **P** pause · **R** restart · **M** mute

## The flight

- Chase view with the aircraft in frame, or a full cockpit with windscreen pillars and spinning prop arc; the instrument panel is always lit — airspeed, altitude, attitude, heading and vertical-speed gauges, throttle lever, and GEAR/FLAP/STALL/FUEL lamps.
- HUD with compass ribbon, altitude/speed/heading readout, fuel bar, mission card with ring pips and score, and a chart minimap plotting islands, rings and the dashed course home.
- A real little flight model: throttle, drag from flaps and gear, stall buffet with warnings, crosswind gusts, fuel burn, G readout, and a landing judged on runway alignment, sink rate and bank.
- Centre a ring for up to 1,000 points; finish all eight and land for the mission bonus. Three missions rotate with stronger crosswinds.
- The world is drawn by a hand-rolled canvas 3D renderer: shaded island terrain with snowcaps and a river valley, sun glitter on the sea, runway threshold bars and edge lights, windsack, control tower, village houses, pines, sailboats, a sweeping lighthouse beam, drifting clouds and birds.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/` split by job: config, world, aircraft physics, 3D renderer, aircraft view, HUD, input, audio, main loop)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover ring run, ridge bank, cockpit, final approach)
- `serve.ts` — tiny static server for play-testing
