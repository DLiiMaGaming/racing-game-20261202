// HUD and screens, all drawn on the canvas so the screenshots carry them:
// lap counter, position, big speed readout, race timer, position tower,
// countdown lights, menus and the results table. The road stays clear —
// the HUD hugs the screen edges and never covers the track.

import { VIEW_W, VIEW_H, TOTAL_LAPS, PLAYER_CARS } from './config.js';

export function formatTime(ms) {
  if (ms <= 0) return '--:--.---';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const t = Math.floor(ms % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,14,22,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawHud(ctx, state) {
  const player = state.player;
  const pos = state.positions.indexOf(player) + 1;
  // Top-left: lap + position.
  panel(ctx, 14, 12, 218, 64);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 28, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`POS ${pos}/6`, 28, 60);
  // Top-centre: race clock + best lap.
  panel(ctx, VIEW_W / 2 - 130, 12, 260, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(formatTime(state.raceMs), VIEW_W / 2, 34);
  ctx.fillStyle = '#9fe8e2';
  ctx.font = '16px sans-serif';
  ctx.fillText(`BEST ${formatTime(player.bestLapMs)}`, VIEW_W / 2, 60);
  // Top-right: big speed readout.
  panel(ctx, VIEW_W - 232, 12, 218, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${Math.round(Math.abs(player.speed) * 0.9)}`, VIEW_W - 92, 40);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('km/h', VIEW_W - 30, 42);
  // Speed bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(VIEW_W - 218, 62, 190, 6);
  ctx.fillStyle = player.boostTimer > 0 ? '#19c2b8' : '#ffd23f';
  ctx.fillRect(VIEW_W - 218, 62, 190 * Math.min(1, Math.abs(player.speed) / 340), 6);
  // Position tower down the left edge.
  panel(ctx, 14, 92, 132, 6 * 26 + 16);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px sans-serif';
  state.positions.forEach((car, i) => {
    const y = 92 + 20 + i * 26;
    ctx.fillStyle = car === player ? '#ffd23f' : '#fff';
    ctx.fillText(`${i + 1}`, 26, y);
    ctx.fillStyle = car.color;
    ctx.fillRect(44, y - 6, 12, 12);
    ctx.fillStyle = car === player ? '#ffd23f' : '#ddd';
    ctx.fillText(car.name, 62, y);
  });
  // Final-lap flash.
  if (player.lap === TOTAL_LAPS && !player.finished && state.phase === 'racing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('FINAL LAP', VIEW_W / 2, 108);
  }
}

export function drawCountdown(ctx, state) {
  const elapsed = state.countdownElapsed;
  const lit = elapsed < 1000 ? 0 : elapsed < 2000 ? 1 : elapsed < 3000 ? 2 : 3;
  ctx.save();
  ctx.textAlign = 'center';
  if (lit < 3) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i <= lit ? '#ff2e2e' : '#3a3f4a';
      ctx.beginPath();
      ctx.arc(VIEW_W / 2 - 70 + i * 70, 200, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(String(3 - lit), VIEW_W / 2, 290);
  } else {
    ctx.fillStyle = '#3ddc84';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GO!', VIEW_W / 2, 240);
  }
  ctx.restore();
}

export function drawMenu(ctx, state, input) {
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('BANYU SPRINT', VIEW_W / 2, 120);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('LAGOON LOOP GP  ·  5 LAPS  ·  6 CARS', VIEW_W / 2, 162);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Pick your car — then out-brake five rivals around the lagoon loop.', VIEW_W / 2, 196);
  // Car cards (clickable, arrow keys move the pick).
  const cards = [];
  PLAYER_CARS.forEach((car, i) => {
    const x = VIEW_W / 2 - 450 + i * 300;
    const y = 240;
    const w = 270;
    const h = 210;
    const picked = state.pickedCar === i;
    ctx.fillStyle = picked ? 'rgba(255,210,63,0.22)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = picked ? '#ffd23f' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = picked ? 3 : 1;
    ctx.stroke();
    // Mini car drawing.
    ctx.save();
    ctx.translate(x + w / 2, y + 78);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-70, -22, 140, 44, 12);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-30, -14, 60, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#fff7c0';
    ctx.fillRect(66, -16, 6, 10);
    ctx.fillRect(66, 6, 6, 10);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(car.name, x + w / 2, y + 150);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(car.tag, x + w / 2, y + 176);
    cards.push({ x, y, w, h, i });
  });
  // Start button.
  const bx = VIEW_W / 2 - 130;
  const by = 490;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.roundRect(bx, by, 260, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('START RACE', VIEW_W / 2, by + 40);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '16px sans-serif';
  ctx.fillText('Drive: ↑ accelerate · ↓ brake · ← → steer · SPACE drift · R restart · M mute', VIEW_W / 2, 600);
  ctx.fillText('Brake early for Jepit Bend — the hairpin bites. Boost pads glow cyan.', VIEW_W / 2, 628);
  return { cards, startButton: { x: bx, y: by, w: 260, h: 62 } };
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const player = state.player;
  const pos = state.positions.indexOf(player) + 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = pos === 1 ? '#ffd23f' : '#fff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(pos === 1 ? 'YOU WIN!' : `P${pos} — RACE OVER`, VIEW_W / 2, 110);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Lagoon Loop GP · total ${formatTime(state.raceMs)} · best lap ${formatTime(player.bestLapMs)}`, VIEW_W / 2, 150);
  // Results table.
  const x = VIEW_W / 2 - 260;
  let y = 200;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  state.positions.forEach((car, i) => {
    const rowY = y + i * 40;
    if (car === player) {
      ctx.fillStyle = 'rgba(255,210,63,0.18)';
      ctx.fillRect(x - 16, rowY - 26, 552, 34);
    }
    ctx.fillStyle = car === player ? '#ffd23f' : '#fff';
    ctx.fillText(`${i + 1}`, x, rowY);
    ctx.fillStyle = car.color;
    ctx.fillRect(x + 40, rowY - 14, 16, 16);
    ctx.fillStyle = car === player ? '#ffd23f' : '#ddd';
    ctx.fillText(car.name, x + 70, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(car.finished ? formatTime(car.finishTime) : '—', x + 520, rowY);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to race again', VIEW_W / 2, y + 6 * 40 + 40);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,12,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 40);
}
