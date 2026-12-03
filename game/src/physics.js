// Car physics: arcade handling with real drift. Steering bites harder at
// low speed, the tail steps out under handbrake or a hard flick, grass and
// sand drag the car down, and boost pads shove it forward.

import { TRACK_HALF_WIDTH } from './config.js';
import { lateralOffset } from './track.js';

export function makeCar(def, x, y, angle) {
  return {
    name: def.name, color: def.color, dark: def.dark, body: def.body || 'coupe',
    x, y, angle, speed: 0,
    accel: def.accel ?? 360, topSpeed: def.topSpeed ?? 330, grip: def.grip ?? 3.0,
    drift: 0,           // 0 = planted, 1 = fully sideways
    drifting: false,
    steerVisual: 0,     // smoothed steering for the drawn wheels
    offTrack: false,
    boostTimer: 0,
    lastBoostMs: -99999,
    smokeTimer: 0,
    lap: 1, progress: 0, totalProgress: 0,
    finished: false, finishTime: 0,
    lapStart: 0, lastLapMs: 0, bestLapMs: 0,
    sampleIdx: 0, lapFlag: false,
    collided: 0,
  };
}

// One fixed step of driving. steer: -1..1, throttle: 0..1, brake: 0..1,
// handbrake: bool. Returns events the main loop turns into smoke/sound.
export function stepCar(car, input, dt, samples) {
  const events = { driftSmoke: false, scrape: false, boosted: false };
  const off = lateralOffset(samples, car.sampleIdx, car.x, car.y);
  car.offTrack = Math.abs(off.dist) > TRACK_HALF_WIDTH;

  const wantDrift = input.handbrake || (Math.abs(input.steer) > 0.85 && car.speed > 140 && input.throttle > 0.3);
  const targetDrift = wantDrift ? 1 : 0;
  car.drift += (targetDrift - car.drift) * Math.min(1, dt * (wantDrift ? 6 : 3.5));
  car.drifting = car.drift > 0.45;

  // Steering: full lock at crawl, gentle at top speed; drift swings the nose.
  const speedFactor = 1 / (1 + car.speed * 0.0042);
  const steerRate = (2.6 + car.grip * 0.35) * speedFactor;
  const driftSwing = car.drift * input.steer * 1.15;
  car.angle += (input.steer * steerRate + driftSwing) * dt * Math.sign(car.speed || 1);
  car.steerVisual += (input.steer - car.steerVisual) * Math.min(1, dt * 10);

  // Throttle, braking, drag and the off-track penalty.
  let top = car.topSpeed;
  if (car.offTrack) top *= 0.52;
  if (car.boostTimer > 0) { top += 130; car.boostTimer -= dt; }
  if (input.throttle > 0) {
    car.speed += car.accel * input.throttle * dt * (1 - Math.max(0, car.speed) / (top * 1.35));
  }
  if (input.brake > 0) car.speed -= (car.drift > 0.4 ? 260 : 520) * input.brake * dt;
  if (input.throttle <= 0 && input.brake <= 0) car.speed -= car.speed * 0.55 * dt;
  if (car.offTrack) car.speed -= car.speed * 0.9 * dt;
  if (car.drifting) car.speed -= car.speed * 0.22 * dt;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
  if (car.speed < 0) car.speed = Math.max(car.speed, -90);

  // Move: mostly along the nose, with a sideways slide while drifting.
  const forward = car.speed * dt;
  const slide = car.drift * car.speed * 0.42 * dt;
  const slideAngle = car.angle + (input.steer >= 0 ? Math.PI / 2 : -Math.PI / 2);
  car.x += Math.cos(car.angle) * forward + Math.cos(slideAngle) * slide;
  car.y += Math.sin(car.angle) * forward + Math.sin(slideAngle) * slide;

  // Smoke while drifting or scraping the edge; scrape sound on the kerb.
  if (car.drifting && Math.abs(car.speed) > 100) {
    car.smokeTimer -= dt;
    if (car.smokeTimer <= 0) { events.driftSmoke = true; car.smokeTimer = 0.03; }
  }
  if (car.offTrack && Math.abs(car.speed) > 110) events.scrape = true;
  return events;
}

// Soft push-apart so cars can rub without stacking on top of each other.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 30;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    const avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.96; b.speed = avg * 0.96;
    a.collided = 0.25; b.collided = 0.25;
  }
}

// Boost pad pickup: once per car per pass (4 s per-car cooldown).
export function checkBoost(car, pads, nowMs) {
  if (nowMs - car.lastBoostMs < 4000) return null;
  for (const pad of pads) {
    const dx = car.x - pad.x;
    const dy = car.y - pad.y;
    if (dx * dx + dy * dy < pad.r * pad.r) {
      car.speed += pad.boost;
      car.boostTimer = 0.9;
      car.lastBoostMs = nowMs;
      return pad;
    }
  }
  return null;
}
