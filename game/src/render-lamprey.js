// AURELIA DRIFT — drawing the Lamprey drones: a segmented, eel-shaped mining
// drone with a ring of grapple teeth, a red eye that brightens when it hunts,
// a label with its state, the fuel line it runs to the skiff when latched and
// its mark on the sector charts.
import { LAMPREY_STATES } from './lampreys.js';
import { FONT, GREEN, RED } from './render-kit.js';
import { labelHalfWidth, placeLabel } from './render-labels.js';

const SHELL = '#3b4a3a';
const SHELL_LIGHT = '#8fae6a';
const TOOTH = '#e8e2c8';

function drawBody(ctx, drone, time, scale) {
  const sway = drone.state === 'stunned' ? 0 : Math.sin(time * 9 + drone.phase) * 0.35;
  ctx.save();
  ctx.scale(scale, scale);
  // Tail segments trail behind the head and sway as it swims.
  for (let i = 4; i >= 1; i -= 1) {
    const x = -i * 9;
    const y = Math.sin(time * 9 + drone.phase - i * 0.8) * i * (drone.state === 'stunned' ? 0 : 1.6);
    ctx.fillStyle = i % 2 ? SHELL : '#2a362b';
    ctx.strokeStyle = SHELL_LIGHT;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, 7.5 - i * 0.9, 6.5 - i * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Head with the grapple ring.
  ctx.rotate(sway * 0.2);
  ctx.fillStyle = SHELL;
  ctx.strokeStyle = SHELL_LIGHT;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(2, 0, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = TOOTH;
  for (let i = -2; i <= 2; i += 1) {
    const a = i * 0.42;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 11 + 2, Math.sin(a) * 9);
    ctx.lineTo(Math.cos(a) * 18 + 2, Math.sin(a) * 11);
    ctx.lineTo(Math.cos(a + 0.2) * 11 + 2, Math.sin(a + 0.2) * 9);
    ctx.closePath();
    ctx.fill();
  }
  const awake = drone.state === 'hunt' || drone.state === 'latch';
  ctx.fillStyle = drone.state === 'stunned' ? '#5a6470' : RED;
  ctx.shadowColor = RED;
  ctx.shadowBlur = awake ? 12 : 0;
  ctx.beginPath();
  ctx.arc(3, -2, awake ? 3.4 : 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

/** One Lamprey drawn at the origin of the current transform (title screen, legends). */
export function drawLampreyIcon(ctx, time, scale) {
  drawBody(ctx, { state: 'hunt', phase: 0 }, time, scale);
}

/** Every Lamprey of the current sector in the flight view. `toScreen` maps world to screen. */
export function drawLampreys(ctx, game, time, toScreen, scene) {
  for (const drone of game.sector.lampreys) {
    const p = toScreen(drone.x, drone.y);
    if (drone.state === 'latch') {
      const s = toScreen(game.ship.x, game.ship.y);
      ctx.strokeStyle = 'rgba(255, 154, 60, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = time * 50;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (drone.state === 'stunned') {
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(drone.angle);
    drawBody(ctx, drone, time, 1.5);
    ctx.restore();
    const nameFont = `700 11px ${FONT}`;
    const stateFont = `600 10px ${FONT}`;
    // A latched drone sits on the skiff: its label goes under her, clear of the hull.
    const above = drone.state === 'latch' ? null : -40;
    const at = scene ? placeLabel(scene, p.x, p.y, labelHalfWidth(ctx, [[nameFont, 'LAMPREY DRONE'], [stateFont, LAMPREY_STATES[drone.state]]]), above, 44) : { x: p.x, y: p.y - 40 };
    ctx.textAlign = 'center';
    ctx.font = nameFont;
    ctx.fillStyle = drone.state === 'stunned' ? GREEN : drone.state === 'nest' || drone.state === 'home' ? SHELL_LIGHT : RED;
    ctx.fillText('LAMPREY DRONE', at.x, at.y);
    ctx.font = stateFont;
    ctx.fillText(LAMPREY_STATES[drone.state], at.x, at.y + 12);
  }
}

/** The Lampreys of one sector on its chart: a small red-eyed mark at each. */
export function drawLampreysOnChart(ctx, sector, toMap) {
  for (const drone of sector.lampreys) {
    const p = toMap(drone.x, drone.y);
    ctx.fillStyle = SHELL_LIGHT;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(p.x + 0.8, p.y - 0.8, 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The HUD's word on the drones, or null when none is after the skiff. */
export function lampreyLine(drone) {
  if (!drone) return null;
  return drone.state === 'latch' ? 'LAMPREY LATCHED — SCAN IT OFF' : 'LAMPREY HUNTING — SCAN IT';
}
