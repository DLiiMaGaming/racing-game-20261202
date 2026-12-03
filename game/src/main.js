// Banyu Sprint — Lagoon Loop GP: game loop, race state and lap counting.
// Menu -> countdown -> racing -> finished. The whole circuit fits on one
// screen, so the race is always readable at a glance.

import { VIEW_W, VIEW_H, TOTAL_LAPS, PLAYER_CARS, RIVALS, COUNTDOWN_MS } from './config.js';
import { buildTrack, nearestSample, progressDelta, boostPadPositions, pointAt } from './track.js';
import { makeCar, stepCar, collideCars, checkBoost } from './physics.js';
import { makeRivalDriver, driveRival } from './ai.js';
import { makeInput, drivingInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeRenderer } from './render.js';
import { drawHud, drawCountdown, drawMenu, drawResults, drawPaused } from './hud.js';
import { parseShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const samples = buildTrack();
const renderer = makeRenderer(canvas);
const input = makeInput();
input.attach(canvas);
const audio = makeAudio();

const state = {
  samples,
  renderer,
  phase: 'menu', // menu | countdown | racing | finished
  pickedCar: 1,
  cars: [],
  drivers: new Map(),
  player: null,
  positions: [],
  raceMs: 0,
  countdownElapsed: 0,
  countdownStep: -1,
  boostPads: boostPadPositions(samples),
  playerSpeed: 0,
  paused: false,
  shotMode: null,

  updatePositions() {
    this.positions = [...this.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  },

  // Advance every car's lap/progress bookkeeping after a physics step.
  // Laps derive from total distance travelled, so the finish can never
  // be skipped by a progress wrap.
  updateRaceProgress(dt) {
    for (const car of this.cars) {
      const prev = car.sampleIdx;
      car.sampleIdx = nearestSample(samples, car.x, car.y, car.sampleIdx);
      const d = progressDelta(prev, car.sampleIdx);
      // Ignore teleports (collisions can jump the hint): only count sane steps.
      if (Math.abs(d) < 0.05) {
        car.totalProgress += d;
        car.progress = ((car.totalProgress % 1) + 1) % 1;
      }
      const lap = Math.min(TOTAL_LAPS, Math.floor(car.totalProgress) + 1);
      if (lap > car.lap) {
        const now = this.raceMs;
        car.lastLapMs = now - car.lapStart;
        if (!car.bestLapMs || car.lastLapMs < car.bestLapMs) car.bestLapMs = car.lastLapMs;
        car.lap = lap;
        car.lapStart = now;
      }
      if (car.totalProgress >= TOTAL_LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = this.raceMs;
        if (car === this.player) {
          this.phase = 'finished';
          audio.finishJingle();
          renderer.addConfetti(640, 180);
        }
      }
    }
    this.updatePositions();
  },
};

function buildGrid() {
  state.cars = [];
  state.drivers = new Map();
  const defs = [PLAYER_CARS[state.pickedCar], ...RIVALS.map((r) => ({
    ...r,
    // Rivals share one chassis tune, scaled by their pace so the field
    // stays close without anyone running away.
    accel: 285 + r.pace * 40, topSpeed: 250 + r.pace * 40, grip: 2.7 + r.pace * 0.4,
  }))];
  defs.forEach((def, i) => {
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -0.35 : 0.35;
    const p = pointAt(samples, 0.985 - row * 0.02, side);
    const car = makeCar(def, p.x, p.y, p.angle);
    car.sampleIdx = Math.floor(0.985 * samples.length) - row * 28;
    car.lap = 1;
    car.progress = 0;
    car.totalProgress = 0;
    car.lapStart = 0;
    state.cars.push(car);
    if (i > 0) state.drivers.set(car, makeRivalDriver(def, car));
  });
  state.player = state.cars[0];
  state.raceMs = 0;
  state.countdownElapsed = 0;
  state.countdownStep = -1;
  state.updatePositions();
}

function startRace() {
  audio.ensure();
  buildGrid();
  state.phase = 'countdown';
}

function step(dt) {
  if (state.phase === 'countdown') {
    state.countdownElapsed += dt * 1000;
    const step = Math.floor(state.countdownElapsed / 1000);
    if (step !== state.countdownStep && step < 3) {
      state.countdownStep = step;
      audio.countdownBeep(step);
    }
    if (state.countdownElapsed >= COUNTDOWN_MS) {
      state.phase = 'racing';
      audio.goBeep();
      for (const car of state.cars) car.lapStart = 0;
    }
    return;
  }
  if (state.phase !== 'racing') return;
  state.raceMs += dt * 1000;

  // Player.
  const pEvents = stepCar(state.player, drivingInput(input), dt, samples);
  if (pEvents.driftSmoke) {
    renderer.addSmoke(state.player.x - Math.cos(state.player.angle) * 14, state.player.y - Math.sin(state.player.angle) * 14);
    renderer.addSkid(state.player.x, state.player.y, state.player.angle);
  }
  // Rivals.
  for (const [car, driver] of state.drivers) {
    const rInput = driveRival(driver, samples, state.player, dt);
    const rEvents = stepCar(car, rInput, dt, samples);
    if (rEvents.driftSmoke) renderer.addSmoke(car.x - Math.cos(car.angle) * 14, car.y - Math.sin(car.angle) * 14);
  }
  // Car-to-car contact.
  for (let i = 0; i < state.cars.length; i++) {
    for (let j = i + 1; j < state.cars.length; j++) collideCars(state.cars[i], state.cars[j]);
  }
  // Boost pads.
  for (const car of state.cars) {
    const pad = checkBoost(car, state.boostPads, state.raceMs);
    if (pad) {
      // checkBoost stamps the car's own cooldown, so a pad cannot refire.
    }
  }
  state.updateRaceProgress(dt);
  state.playerSpeed = Math.abs(state.player.speed);
  audio.engine(state.player.speed, state.player.topSpeed, true);
}

function draw() {
  const ctx = renderer.ctx;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.phase === 'menu') {
    renderer.drawWorld(state);
    const hit = drawMenu(ctx, state, input);
    handleMenuClick(hit);
    return;
  }
  renderer.drawWorld(state);
  drawHud(ctx, state);
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  if (state.phase === 'finished') drawResults(ctx, state);
  if (state.paused && !state.shotMode && state.phase === 'racing') drawPaused(ctx);
}

function handleMenuClick(hit) {
  if (!input.consumeClick()) return;
  audio.ensure();
  for (const card of hit.cards) {
    if (input.clickX >= card.x && input.clickX <= card.x + card.w &&
        input.clickY >= card.y && input.clickY <= card.y + card.h) {
      state.pickedCar = card.i;
      return;
    }
  }
  const b = hit.startButton;
  if (input.clickX >= b.x && input.clickX <= b.x + b.w &&
      input.clickY >= b.y && input.clickY <= b.y + b.h) {
    startRace();
  }
}

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(1 / 30, (ts - (loop.last || ts)) / 1000 || 1 / 60);
  loop.last = ts;
  if (state.shotMode) {
    renderer.updateParticles(dt);
    draw();
    return;
  }
  // Menu keys.
  if (state.phase === 'menu') {
    if (input.takePressed('ArrowLeft')) state.pickedCar = (state.pickedCar + 2) % 3;
    if (input.takePressed('ArrowRight')) state.pickedCar = (state.pickedCar + 1) % 3;
    if (input.takePressed('Enter')) startRace();
  }
  if (input.takePressed('p') || input.takePressed('P')) {
    if (state.phase === 'racing') state.paused = !state.paused;
  }
  if (input.takePressed('m') || input.takePressed('M')) audio.toggleMute();
  if (input.takePressed('r') || input.takePressed('R')) {
    if (state.phase === 'racing' || state.phase === 'finished') startRace();
  }
  if (state.phase === 'finished' && input.consumeClick()) startRace();
  if (!state.paused) {
    step(dt);
    renderer.updateParticles(dt);
  }
  draw();
}

// Boot: a real race, or a staged screenshot scene (?shot=...).
buildGrid();
const shot = parseShot();
if (shot) {
  state.shotMode = shot;
  stageShot(state, shot);
} else {
  state.phase = 'menu';
  state.pickedCar = 1;
}
requestAnimationFrame(loop);
