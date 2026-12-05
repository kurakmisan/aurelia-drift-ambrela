// AURELIA DRIFT — drawing the storm front: a ragged wall of plasma across the
// flight view, with everything east of it washed in fire, and the same wall as
// a line on the sector charts.
import { stormFrontX } from './storm-front.js';
import { FONT, REDUCED_MOTION } from './render-kit.js';

const WALL_STEP = 26;

/** The wall's ragged edge at screen height `y`: two slow waves, in pixels. */
function ripple(y, time) {
  if (REDUCED_MOTION) return Math.sin(y * 0.021) * 16 + Math.sin(y * 0.057) * 7;
  return Math.sin(y * 0.021 + time * 1.7) * 16 + Math.sin(y * 0.057 - time * 2.6) * 7;
}

/**
 * The wall in the flight view. `toScreen` maps world to screen; `view` is the
 * unzoomed frame { w, h }. Draws nothing while the wall is off screen to the east.
 */
export function drawStormWall(ctx, view, game, time, toScreen) {
  const frontX = stormFrontX(game);
  if (!Number.isFinite(frontX)) return;
  const edge = toScreen(frontX, 0).x;
  const right = view.w + 200;
  if (edge > right) return;
  const top = -200;
  const bottom = view.h + 200;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(right, top);
  for (let y = top; y <= bottom; y += WALL_STEP) ctx.lineTo(edge + ripple(y, time), y);
  ctx.lineTo(right, bottom);
  ctx.closePath();
  const wash = ctx.createLinearGradient(edge - 20, 0, edge + 520, 0);
  wash.addColorStop(0, 'rgba(255, 196, 92, 0.6)');
  wash.addColorStop(0.12, 'rgba(255, 110, 60, 0.42)');
  wash.addColorStop(1, 'rgba(190, 40, 70, 0.3)');
  ctx.fillStyle = wash;
  ctx.fill();
  // Streamers blowing west to east inside the storm.
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 226, 160, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const y = top + ((i * 97 + time * 40) % (bottom - top));
    const x = edge + ((i * 211 + time * 260) % 900);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 70 + (i % 5) * 18, y + 6);
    ctx.stroke();
  }
  ctx.restore();
  // The bright leading edge.
  ctx.save();
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = top; y <= bottom; y += WALL_STEP) {
    const x = edge + ripple(y, time);
    if (y === top) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(edge - 14, view.h * 0.62);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('◀ STORM FRONT ◀', 0, 0);
  ctx.restore();
}

/** The wall on a sector chart: the swept part shaded, the front as a line. */
export function drawStormOnChart(ctx, game, sector, toMap) {
  const frontX = stormFrontX(game);
  if (!Number.isFinite(frontX) || frontX >= sector.width) return;
  const a = toMap(Math.max(0, frontX), 0);
  const b = toMap(sector.width, sector.height);
  ctx.fillStyle = 'rgba(255, 120, 60, 0.28)';
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(a.x, b.y);
  ctx.stroke();
}
