# Banyu Sprint — Lagoon Loop GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/DLiiMaGaming/racing-game-20261202/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/DLiiMaGaming/racing-game-20261202/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original top-down 2D circuit racer, built for make.fun's
[Make the best racing game](https://make.fun/c/best-racing-game-20261202-2000)
bounty (best-racing-game-20261202-2000).
Bounty page: [best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000)
No network, no build step: open
`game/index.html` in desktop Chrome and race.

## The game

Six cars, five laps around the Lagoon Loop — a water-drop circuit with a long
start straight, the Carousel, the Ular S curves and the tight Jepit Bend
hairpin, where braking early is the only way through. Pick one of three cars
(Kancil, Komodo, Garuda — each with its own acceleration, top speed and grip),
out-brake five rivals who rubber-band to keep the pack close, grab the cyan
boost pads, and drift the S-curves leaving smoke and skid marks.

- **Complete race:** lap counter, position tower, big speed readout, race
  clock, best lap, checkered finish line, 3-2-1-GO light start, results table.
- **Controls:** ↑ accelerate, ↓ brake, ← → steer, Space drift/handbrake,
  R restart, P pause, M mute. Menus are clickable with the mouse.
- **Sound:** fully synthesised engine, countdown and finish jingle (WebAudio,
  no audio files).
- **Offline:** every file lives under `game/`; nothing loads over the network.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — track shape, cars, rivals, boost pads
- `game/src/track.js` — centreline sampling, lap/progress math
- `game/src/physics.js` — car handling, drift, collisions, boost
- `game/src/ai.js` — rival drivers (racing line, braking, rubber-band)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised WebAudio sound
- `game/src/render.js` — track, cars, smoke, skid marks, speed lines
- `game/src/hud.js` — HUD, countdown, menus, results
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|start|drift|finish`)
- `game/src/main.js` — game loop and race state
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — real renders of the game's own code in a browser

## Play locally

```sh
node serve.ts   # http://localhost:8080
```

## License

MIT — see [LICENSE](LICENSE).
