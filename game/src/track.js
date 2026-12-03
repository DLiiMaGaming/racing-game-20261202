// Track geometry: samples the Lagoon Loop centreline once (Catmull-Rom),
// then answers "where am I on the track?" for cars, AI and lap counting.

import { TRACK_POINTS, TRACK_HALF_WIDTH, OFFTRACK_HALF_WIDTH, BOOST_PADS } from './config.js';

export const SAMPLE_COUNT = 1400;

// Catmull-Rom interpolation between four control points.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

// Build the sampled centreline: dense points with heading and curvature.
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const u = (i / SAMPLE_COUNT) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p0 = pts[(seg - 1 + n) % n];
    const p1 = pts[seg];
    const p2 = pts[(seg + 1) % n];
    const p3 = pts[(seg + 2) % n];
    samples.push({
      x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
      y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      angle: 0,
      curve: 0,
    });
  }
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const a = samples[(i - 1 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const b = samples[(i + 1) % SAMPLE_COUNT];
    samples[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  // Curvature: how sharply the heading turns per sample — the AI brakes on it.
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const a = samples[(i - 6 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const b = samples[(i + 6) % SAMPLE_COUNT];
    let d = b.angle - a.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    samples[i].curve = Math.abs(d);
  }
  return samples;
}

// Nearest centreline sample to a point (coarse scan, then local refine).
export function nearestSample(samples, x, y, hint) {
  let best = hint;
  let bestD = Infinity;
  const step = 8;
  for (let i = 0; i < SAMPLE_COUNT; i += step) {
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  for (let k = -step; k <= step; k++) {
    const i = (best + k + SAMPLE_COUNT) % SAMPLE_COUNT;
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

// Signed lateral offset from the centreline and distance to it.
export function lateralOffset(samples, idx, x, y) {
  const s = samples[idx];
  const dx = x - s.x;
  const dy = y - s.y;
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return { lateral: dx * nx + dy * ny, dist: Math.hypot(dx, dy) };
}

export function isOnTrack(samples, idx, x, y) {
  return lateralOffset(samples, idx, x, y).dist <= TRACK_HALF_WIDTH;
}

export function isOffRoad(samples, idx, x, y) {
  return lateralOffset(samples, idx, x, y).dist > OFFTRACK_HALF_WIDTH;
}

// Point on the centreline at progress u (0..1) plus a lateral lane offset.
export function pointAt(samples, u, lane) {
  const f = ((u % 1) + 1) % 1 * SAMPLE_COUNT;
  const i = Math.floor(f) % SAMPLE_COUNT;
  const s = samples[i];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return { x: s.x + nx * lane * TRACK_HALF_WIDTH, y: s.y + ny * lane * TRACK_HALF_WIDTH, angle: s.angle };
}

// Boost pads as world positions, resolved once from their progress.
export function boostPadPositions(samples) {
  return BOOST_PADS.map((p) => {
    const at = pointAt(samples, p.at, p.lane);
    return { x: at.x, y: at.y, angle: at.angle, boost: p.boost, r: 30 };
  });
}

// Progress (0..1) advanced across the start line since last sample index.
export function progressDelta(prevIdx, nextIdx) {
  let d = nextIdx - prevIdx;
  if (d < -SAMPLE_COUNT / 2) d += SAMPLE_COUNT;
  if (d > SAMPLE_COUNT / 2) d -= SAMPLE_COUNT;
  return d / SAMPLE_COUNT;
}
