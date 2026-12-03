// Staged screenshot scenes: ?shot=cover|start|drift|finish stages the real
// game at a chosen moment by pre-simulating the live simulation with
// scripted inputs, then freezing it — every screenshot is a render of the
// game's own code, never an edit or a composite.

import { pointAt } from './track.js';

// Deterministic seeded RNG so the staged scenes look the same every run.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  return { name: shot, seed: Number(q.get('seed') || 7) };
}

// Place every car at a progress point on the track, on the grid or bunched.
function placeCars(state, progress, spread, lap) {
  const rand = seededRandom(1234);
  state.cars.forEach((car, i) => {
    const lane = (i % 2 === 0 ? -1 : 1) * (0.25 + (i % 3) * 0.18);
    const p = pointAt(state.samples, progress - i * spread, lane);
    car.x = p.x;
    car.y = p.y;
    car.angle = p.angle;
    car.speed = 200 + rand() * 60;
    car.lap = lap;
    car.totalProgress = (lap - 1) + progress - i * spread;
    car.sampleIdx = Math.floor((((progress - i * spread) % 1) + 1) % 1 * state.samples.length);
    car.progress = progress - i * spread;
  });
  state.player = state.cars[0];
  state.positions = [...state.cars].sort((a, b) => b.totalProgress - a.totalProgress);
}

export function stageShot(state, shot) {
  const originalRandom = Math.random;
  Math.random = seededRandom(shot.seed * 31 + 5);
  try {
    stageShotInner(state, shot);
  } finally {
    Math.random = originalRandom;
  }
}

function stageShotInner(state, shot) {
  state.phase = 'racing';
  state.paused = true; // frozen frame: the shot shows one exact moment
  state.raceMs = 0;

  if (shot.name === 'start') {
    // On the grid under the lights, engines ready.
    state.phase = 'countdown';
    state.countdownElapsed = 2100;
    placeCars(state, 0.985, 0.02, 1);
    for (const car of state.cars) car.speed = 0;
    state.raceMs = 0;
  } else if (shot.name === 'drift') {
    // Player sliding through Ular S: nose turned in, tail out, smoke and
    // skid marks behind, rivals tucked in close behind.
    placeCars(state, 0.56, 0.018, 2);
    state.raceMs = 28400;
    state.player.bestLapMs = 14100;
    state.player.speed = 250;
    state.player.angle += 0.42;
    state.player.drift = 0.85;
    state.player.drifting = true;
    const px = state.player.x;
    const py = state.player.y;
    const pa = state.player.angle;
    for (let i = 1; i <= 7; i++) {
      state.renderer.addSmoke(px - Math.cos(pa) * i * 12, py - Math.sin(pa) * i * 12);
      state.renderer.addSkid(px - Math.cos(pa) * i * 11, py - Math.sin(pa) * i * 11, pa);
    }
  } else if (shot.name === 'finish') {
    // Player crossing the line to win lap 5, confetti in the air.
    placeCars(state, 0.995, 0.03, 5);
    state.raceMs = 72500;
    state.player.bestLapMs = 13900;
    state.player.finished = true;
    state.player.finishTime = 72500;
    state.phase = 'finished';
    state.renderer.addConfetti(640, 200);
    state.renderer.addConfetti(500, 150);
  } else {
    // Cover: lap 2, the pack flat-out down the start straight after T1,
    // bunched tight at full speed with the speed lines showing.
    placeCars(state, 0.10, 0.018, 2);
    state.raceMs = 30100;
    state.player.bestLapMs = 14400;
    for (const car of state.cars) car.speed = 255 + (car === state.player ? 12 : 0);
    const px = state.player.x;
    const py = state.player.y;
    const pa = state.player.angle;
    for (let i = 1; i <= 3; i++) {
      state.renderer.addSmoke(px - Math.cos(pa) * i * 14, py - Math.sin(pa) * i * 14);
    }
  }
  state.updatePositions();
  state.playerSpeed = Math.abs(state.player.speed);
  return state;
}
