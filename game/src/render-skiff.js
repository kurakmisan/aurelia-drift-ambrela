// AURELIA DRIFT — the skiff Aurelia herself. Drawn nose-right around the
// origin: twin engine pods with flames, swept wings with running lights, a
// glass canopy and a hull stripe. Fitted upgrades are bolted on where you can
// see them: tank pods, cargo racks, the scan dish, the drill, the storm shield.
import { AMBER, CYAN, GREEN, RED } from './render-kit.js';

function flame(ctx, x, y, length, width) {
  const grad = ctx.createLinearGradient(x, 0, x - length, 0);
  grad.addColorStop(0, 'rgba(255, 244, 200, 0.98)');
  grad.addColorStop(0.35, 'rgba(255, 170, 70, 0.85)');
  grad.addColorStop(1, 'rgba(255, 80, 50, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - width);
  ctx.quadraticCurveTo(x - length * 0.5, y - width * 0.6, x - length, y);
  ctx.quadraticCurveTo(x - length * 0.5, y + width * 0.6, x, y + width);
  ctx.closePath();
  ctx.fill();
}

function wings(ctx, edge) {
  ctx.fillStyle = '#5d6f8c';
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(6, side * 5);
    ctx.lineTo(-10, side * 24);
    ctx.lineTo(-20, side * 25);
    ctx.lineTo(-15, side * 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = side < 0 ? RED : GREEN;
    ctx.beginPath();
    ctx.arc(-15, side * 24.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6f8c';
  }
}

function fuselage(ctx, edge) {
  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, '#f6f9fd');
  hull.addColorStop(0.5, '#c4d0e0');
  hull.addColorStop(1, '#7687a1');
  ctx.fillStyle = hull;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(14, -9, -6, -9);
  ctx.lineTo(-20, -6);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-6, 9);
  ctx.quadraticCurveTo(14, 9, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.fillRect(-12, -9, 5, 18);
  ctx.fillStyle = '#3a4a63';
  for (const side of [-1, 1]) ctx.fillRect(-27, side * 6 - 3.5, 10, 7);
  const glass = ctx.createLinearGradient(6, -4, 18, 4);
  glass.addColorStop(0, '#0f3344');
  glass.addColorStop(1, '#57e6ff');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(12, 0, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function fittings(ctx, upgrades, time) {
  const has = (id) => upgrades.includes(id);
  if (has('tanks')) {
    ctx.fillStyle = '#ff9a3c';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(-4, side * 13, 9, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (has('racks')) {
    ctx.fillStyle = AMBER;
    for (let i = 0; i < 3; i += 1) ctx.fillRect(-4 + i * 5, -3, 3.5, 6);
  }
  if (has('array')) {
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(22, 0, 9, -1.1, 1.1);
    ctx.stroke();
  }
  if (has('drill')) {
    ctx.fillStyle = AMBER;
    ctx.fillRect(28, -1.2, 9, 2.4);
  }
  if (has('shield')) {
    ctx.strokeStyle = `rgba(176, 140, 255, ${0.55 + 0.25 * Math.sin(time * 3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(2, 0, 40, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Draw the skiff at the origin, nose along +x. `size` scales the whole craft. */
export function drawSkiff(ctx, ship, upgrades, time, size) {
  ctx.save();
  ctx.scale(size, size);
  if (ship.thrusting) {
    const reach = (ship.onReserve ? 10 : 30) + Math.sin(time * 42) * 6;
    flame(ctx, -27, -6, reach, 4);
    flame(ctx, -27, 6, reach, 4);
  }
  const edge = ship.burnFlash > 0 ? '#ff5a3c' : CYAN;
  ctx.shadowColor = ship.burnFlash > 0 ? 'rgba(255, 90, 60, 0.9)' : 'rgba(87, 230, 255, 0.8)';
  ctx.shadowBlur = ship.burnFlash > 0 ? 24 : 12;
  wings(ctx, edge);
  fuselage(ctx, edge);
  ctx.shadowBlur = 0;
  fittings(ctx, upgrades, time);
  ctx.restore();
}
