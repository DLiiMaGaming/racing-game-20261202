// Rival drivers: each follows the racing line at its own lane offset,
// brakes early for corners that bite, and rubber-bands to keep the field
// close for the whole race — nobody runs away, nobody falls a lap behind.

import { SAMPLE_COUNT } from './track.js';

export function makeRivalDriver(def, car) {
  return {
    def, car,
    lane: def.lane,
    targetIdx: 0,
    aggression: 0.9 + Math.random() * 0.2,
  };
}

// Look ahead along the centreline; the faster the car, the further it looks.
function lookAheadIdx(samples, car, speed) {
  const ahead = Math.floor(18 + speed * 0.16);
  return (car.sampleIdx + ahead) % SAMPLE_COUNT;
}

// Corner speed for the bend ahead: sharp bends demand an early lift.
function cornerSpeed(samples, idx) {
  let worst = 0;
  for (let k = 0; k < 90; k++) {
    const c = samples[(idx + k) % SAMPLE_COUNT].curve;
    if (c > worst) worst = c;
  }
  // curve ~0.02 on straights, ~0.16 in the hairpin.
  return 320 - Math.min(1, worst / 0.16) * 200;
}

export function driveRival(driver, samples, playerCar, dt) {
  const car = driver.car;
  const aheadIdx = lookAheadIdx(samples, car, car.speed);
  const target = samples[aheadIdx];
  const lane = driver.lane * 44;
  const nx = -Math.sin(target.angle);
  const ny = Math.cos(target.angle);
  const tx = target.x + nx * lane;
  const ty = target.y + ny * lane;

  // Steer toward the target point.
  const dx = tx - car.x;
  const dy = ty - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Rubber-band: a rival behind the player finds a little extra pace,
  // one ahead eases off, so the pack stays bunched all race.
  const behind = car.totalProgress < playerCar.totalProgress;
  // Gap-scaled rubber-band (v2): the further the field has split, the
  // harder it pulls back together — a rival far ahead eases off up to
  // 12%, one far behind hunts up to 10% harder, so the race is never
  // decided by lap 3 and the pack stays bunched to the flag.
  const gap = Math.abs(playerCar.totalProgress - car.totalProgress); // laps
  const hunt = behind ? 1 + Math.min(0.10, gap * 0.15) : 1;
  const ease = !behind ? 1 - Math.min(0.12, gap * 0.15) : 1;
  const pace = driver.def.pace * (behind ? 1.045 : 0.975) * driver.aggression * hunt * ease;
  const top = car.topSpeed * pace;
  const wantSpeed = Math.min(top, cornerSpeed(samples, car.sampleIdx));

  const input = { steer, throttle: 0, brake: 0, handbrake: false };
  if (car.speed < wantSpeed) input.throttle = 1;
  else if (car.speed > wantSpeed + 25) input.brake = 1;
  else input.throttle = 0.35;
  return input;
}
