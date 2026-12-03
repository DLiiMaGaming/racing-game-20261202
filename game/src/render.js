// Canvas rendering: lagoon grass, the asphalt loop with kerbs and a
// checkered finish line, cars told apart by silhouette, drift smoke,
// skid marks and speed lines — everything the screenshots show.

import { VIEW_W, VIEW_H, TRACK_HALF_WIDTH, CORNER_LABELS, TOTAL_LAPS } from './config.js';
import { pointAt } from './track.js';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const grass = buildGrassPattern(ctx);
  const renderer = {
    ctx,
    // Persistent skid marks, capped so the frame never grows heavy.
    skidMarks: [],
    smoke: [],
    confetti: [],
    addSkid(x, y, angle) {
      this.skidMarks.push({ x, y, angle, life: 1 });
      if (this.skidMarks.length > 420) this.skidMarks.splice(0, 60);
    },
    addSmoke(x, y) {
      this.smoke.push({ x, y, r: 5 + Math.random() * 6, life: 1 });
      if (this.smoke.length > 160) this.smoke.shift();
    },
    addConfetti(x, y) {
      for (let i = 0; i < 90; i++) {
        this.confetti.push({
          x, y,
          vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 260 - 40,
          color: ['#ffd23f', '#19c2b8', '#ff5fa2', '#8b5cf6', '#f5c518'][i % 5],
          life: 1,
        });
      }
    },
    updateParticles(dt) {
      for (const p of this.smoke) { p.life -= dt * 1.6; p.r += dt * 22; }
      this.smoke = this.smoke.filter((p) => p.life > 0);
      for (const p of this.confetti) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt * 0.7;
      }
      this.confetti = this.confetti.filter((p) => p.life > 0 && p.y < VIEW_H + 20);
      for (const m of this.skidMarks) m.life -= dt * 0.02;
    },

    drawWorld(state) {
      const { samples } = state;
      ctx.fillStyle = grass;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      this.drawLagoon();
      this.drawTrack(samples, state);
      this.drawBoostPads(state);
      this.drawSkids();
      this.drawCornerLabels(samples);
      for (const car of state.cars) this.drawCar(car);
      this.drawSmoke();
      this.drawConfetti();
      if (state.playerSpeed > 235) this.drawSpeedLines(state.playerSpeed);
    },

    drawLagoon() {
      // The lagoon the loop wraps around: a blue water-drop in the middle.
      ctx.save();
      ctx.fillStyle = '#2a7f9e';
      ctx.beginPath();
      ctx.ellipse(640, 390, 215, 130, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(600, 355, 150, 70, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8d9a0';
      ctx.beginPath();
      ctx.ellipse(640, 390, 232, 146, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a7f9e';
      ctx.beginPath();
      ctx.ellipse(640, 390, 215, 130, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    drawTrack(samples, state) {
      // Asphalt: wide dark stroke, then a narrower lighter one for depth.
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      strokePath(ctx, samples, TRACK_HALF_WIDTH + 10, '#c9b183');
      strokePath(ctx, samples, TRACK_HALF_WIDTH + 2, '#3a3f4a');
      strokePath(ctx, samples, TRACK_HALF_WIDTH - 6, '#464c59');
      // Centre dashed line.
      ctx.setLineDash([26, 30]);
      strokePath(ctx, samples, 2, '#e8e8e8');
      ctx.setLineDash([]);
      // Red/white kerbs on the outside edge where the corners bite.
      this.drawKerbs(samples);
      // Checkered start/finish line across the start straight.
      this.drawFinishLine(samples);
      // Corner braking boards: "BRAKE" markers before the two hard bends.
      this.drawBrakeBoards(samples);
    },

    drawKerbs(samples) {
      for (let i = 0; i < samples.length; i += 2) {
        const s = samples[i];
        if (s.curve < 0.055) continue;
        const nx = -Math.sin(s.angle);
        const ny = Math.cos(s.angle);
        const side = s.curve > 0 ? 1 : -1;
        ctx.fillStyle = (Math.floor(i / 6) % 2 === 0) ? '#e5484d' : '#f5f5f5';
        ctx.fillRect(
          s.x + nx * side * (TRACK_HALF_WIDTH - 2) - 4,
          s.y + ny * side * (TRACK_HALF_WIDTH - 2) - 4, 8, 8,
        );
      }
    },

    drawFinishLine(samples) {
      const p = pointAt(samples, 0, 0);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle + Math.PI / 2);
      for (let r = -2; r < 2; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
          ctx.fillRect(c * 12 - 48, r * 12, 12, 12);
        }
      }
      ctx.restore();
    },

    drawBrakeBoards(samples) {
      const marks = [0.70, 0.44];
      for (const u of marks) {
        const p = pointAt(samples, u, 0.72);
        ctx.save();
        ctx.translate(p.x, p.y);
        // Keep the text upright whichever way the track runs here.
        ctx.rotate(Math.cos(p.angle) < 0 ? p.angle + Math.PI : p.angle);
        ctx.fillStyle = '#ffcf3f';
        ctx.fillRect(-34, -13, 68, 26);
        ctx.fillStyle = '#111';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BRAKE!', 0, 1);
        ctx.restore();
      }
    },

    drawBoostPads(state) {
      for (const pad of state.boostPads) {
        ctx.save();
        ctx.translate(pad.x, pad.y);
        ctx.rotate(Math.cos(pad.angle) < 0 ? pad.angle + Math.PI : pad.angle);
        ctx.fillStyle = 'rgba(25,194,184,0.85)';
        ctx.fillRect(-26, -20, 52, 40);
        ctx.fillStyle = '#062a28';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOOST', 0, 0);
        ctx.restore();
      }
    },

    drawSkids() {
      ctx.save();
      ctx.strokeStyle = 'rgba(20,20,24,0.4)';
      ctx.lineWidth = 4;
      for (const m of this.skidMarks) {
        ctx.globalAlpha = Math.max(0, m.life * 0.5);
        ctx.beginPath();
        ctx.moveTo(m.x - Math.cos(m.angle) * 7, m.y - Math.sin(m.angle) * 7);
        ctx.lineTo(m.x + Math.cos(m.angle) * 7, m.y + Math.sin(m.angle) * 7);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawCornerLabels(samples) {
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      for (const label of CORNER_LABELS) {
        const p = pointAt(samples, label.at, label.lane ?? -0.95);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillText(label.text, p.x, p.y);
      }
      ctx.restore();
    },

    // One car: a body shape per class (wedge / coupe / longtail), a roof,
    // a spoiler, headlights and a number roundel — readable at a glance.
    drawCar(car) {
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(1, 3, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      const len = car.body === 'longtail' ? 40 : car.body === 'wedge' ? 34 : 36;
      const wid = car.body === 'wedge' ? 17 : 19;
      // Wheels (front pair turns with steering).
      ctx.fillStyle = '#141414';
      const steer = (car.steerVisual || 0) * 0.4;
      drawWheel(ctx, len * 0.32, -wid / 2 - 2, steer);
      drawWheel(ctx, len * 0.32, wid / 2 + 2, steer);
      drawWheel(ctx, -len * 0.32, -wid / 2 - 2, 0);
      drawWheel(ctx, -len * 0.32, wid / 2 + 2, 0);
      // Body.
      ctx.fillStyle = car.color;
      roundRect(ctx, -len / 2, -wid / 2, len, wid, 6);
      ctx.fill();
      ctx.fillStyle = car.dark;
      if (car.body === 'wedge') {
        ctx.beginPath();
        ctx.moveTo(len / 2, 0);
        ctx.lineTo(len * 0.1, -wid / 2 + 2);
        ctx.lineTo(-len * 0.3, -wid / 2 + 2);
        ctx.lineTo(-len * 0.3, wid / 2 - 2);
        ctx.lineTo(len * 0.1, wid / 2 - 2);
        ctx.closePath();
        ctx.fill();
      } else {
        roundRect(ctx, -len * 0.18, -wid / 2 + 3, len * 0.36, wid - 6, 4);
        ctx.fill();
      }
      // Spoiler.
      ctx.fillStyle = car.dark;
      ctx.fillRect(-len / 2 - 2, -wid / 2 - 1, 4, wid + 2);
      // Headlights and taillights.
      ctx.fillStyle = '#fff7c0';
      ctx.fillRect(len / 2 - 2, -wid / 2 + 2, 3, 4);
      ctx.fillRect(len / 2 - 2, wid / 2 - 6, 3, 4);
      ctx.fillStyle = '#ff2e2e';
      ctx.fillRect(-len / 2, -wid / 2 + 2, 3, 4);
      ctx.fillRect(-len / 2, wid / 2 - 6, 3, 4);
      // Boost flame.
      if (car.boostTimer > 0) {
        ctx.fillStyle = '#19c2b8';
        ctx.beginPath();
        ctx.moveTo(-len / 2 - 2, -6);
        ctx.lineTo(-len / 2 - 14 - Math.random() * 8, 0);
        ctx.lineTo(-len / 2 - 2, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Name tag above the car.
      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillText(car.name, car.x + 1, car.y - 20 + 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(car.name, car.x, car.y - 20);
      ctx.restore();
    },

    drawSmoke() {
      ctx.save();
      for (const p of this.smoke) {
        ctx.globalAlpha = p.life * 0.45;
        ctx.fillStyle = '#e8e8e8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawConfetti() {
      ctx.save();
      for (const p of this.confetti) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      }
      ctx.restore();
    },

    // Speed lines streaking past the screen edges at high speed.
    drawSpeedLines(speed) {
      const strength = Math.min(1, (speed - 235) / 110);
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * strength})`;
      ctx.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const y = (i * 73 + (performance.now() / 3) % 73) % VIEW_H;
        const x = i % 2 === 0 ? 14 : VIEW_W - 14;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 34 + strength * 40);
        ctx.stroke();
      }
      ctx.restore();
    },
  };
  return renderer;
}

function strokePath(ctx, samples, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2;
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
  ctx.stroke();
}

function buildGrassPattern(ctx) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#5d9b4a';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  return ctx.createPattern(c, 'repeat');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWheel(ctx, x, y, steer) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer);
  ctx.fillRect(-5, -2.5, 10, 5);
  ctx.restore();
}
