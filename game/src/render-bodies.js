// AURELIA DRIFT — the solid bodies of a sector: planets lit from their star's
// side, with bands, craters, a night side, rings that pass behind and in front,
// orbiting moons and a name plate; and the ring stations, a turning habitat
// wheel on four spokes with solar wings, a lit hub and docking lights.
// Every function takes the frame `scene` = { ctx, w, h, camera, toScreen }.
import { AMBER, CYAN, FONT } from './render-kit.js';
import { labelHalfWidth, placeLabel } from './render-labels.js';

/** Half of a planet's ring: the far half is drawn before the globe, the near half after. */
function drawRingHalf(ctx, planet, sx, sy, near) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.38);
  ctx.scale(1, 0.3);
  const from = near ? 0 : Math.PI;
  ctx.strokeStyle = `rgba(217, 160, 90, ${near ? 0.65 : 0.5})`;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(0, 0, planet.radius * 1.65, from, from + Math.PI);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 220, 160, ${near ? 0.45 : 0.35})`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, planet.radius * 1.85, from, from + Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The globe: day-side gradient, cloud bands, craters and the night-side shade. `lx, ly` point at the star. */
function drawGlobe(ctx, planet, sx, sy, lx, ly) {
  const r = planet.radius;
  const grad = ctx.createRadialGradient(sx + lx * r * 0.45, sy + ly * r * 0.45, r * 0.1, sx, sy, r);
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, planet.color2);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  for (const band of planet.bands) {
    ctx.fillStyle = `rgba(255, 255, 255, ${band.alpha})`;
    ctx.fillRect(sx - r, sy + band.y * r - (band.h * r) / 2, r * 2, band.h * r);
  }
  for (const crater of planet.craters) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.arc(sx + crater.dx * r, sy + crater.dy * r, crater.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  const shade = ctx.createRadialGradient(sx - lx * r * 0.9, sy - ly * r * 0.9, r * 0.2, sx - lx * r * 0.4, sy - ly * r * 0.4, r * 1.15);
  shade.addColorStop(0, 'rgba(2, 4, 12, 0.55)');
  shade.addColorStop(1, 'rgba(2, 4, 12, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawMoons(ctx, planet, sx, sy, time) {
  for (const moon of planet.moons) {
    const a = moon.angle + time * moon.speed;
    const mx = sx + Math.cos(a) * moon.orbitRadius;
    const my = sy + Math.sin(a) * moon.orbitRadius;
    ctx.fillStyle = moon.color;
    ctx.beginPath();
    ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlanetLabel(ctx, planet, sx, sy) {
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223, 233, 245, 0.85)';
  ctx.fillText(planet.name.toUpperCase(), sx, sy + planet.radius + 20);
  if (planet.ore <= 0) return;
  ctx.fillStyle = 'rgba(255, 195, 87, 0.9)';
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`ORE ${planet.ore}`, sx, sy + planet.radius + 36);
}

/** One planet of `sector`, lit from the sector's star; `label` adds its name and ore. */
export function drawPlanet(scene, sector, planet, time, label) {
  const { ctx, w, h, camera } = scene;
  const sx = planet.x - camera.x + w / 2;
  const sy = planet.y - camera.y + h / 2;
  if (sx < -planet.radius * 2 || sx > w + planet.radius * 2 || sy < -planet.radius * 2 || sy > h + planet.radius * 2) return;
  const lightX = sector.star.x - planet.x;
  const lightY = sector.star.y - planet.y;
  const lightLen = Math.hypot(lightX, lightY) || 1;
  if (planet.ringed) drawRingHalf(ctx, planet, sx, sy, false);
  drawGlobe(ctx, planet, sx, sy, lightX / lightLen, lightY / lightLen);
  if (planet.ringed) drawRingHalf(ctx, planet, sx, sy, true);
  drawMoons(ctx, planet, sx, sy, time);
  if (label) drawPlanetLabel(ctx, planet, sx, sy);
}

/** A ring station. `docked` hides its name plate: the dock panel already names it. */
export function drawStation(scene, station, time, docked) {
  const { ctx, w, h } = scene;
  const p = scene.toScreen(station.x, station.y);
  if (p.x < -160 || p.x > w + 160 || p.y < -160 || p.y > h + 160) return;
  const wheel = station.radius * 1.5;
  const turn = station.armAngle + time * 0.25;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = station.relay ? '#3f7fd6' : '#2c5f8a';
  ctx.strokeStyle = 'rgba(87, 230, 255, 0.7)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    ctx.fillRect(side * (wheel + 10) - (side < 0 ? 44 : 0), -11, 44, 22);
    ctx.strokeRect(side * (wheel + 10) - (side < 0 ? 44 : 0), -11, 44, 22);
  }
  ctx.rotate(turn);
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, wheel, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, wheel + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#6f86a3';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(station.radius * 0.5, 0);
    ctx.lineTo(wheel - 4, 0);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 4 + i) > 0 ? AMBER : 'rgba(255, 195, 87, 0.3)';
    ctx.fillRect(wheel - 5, -4, 10, 8);
  }
  const hub = ctx.createRadialGradient(0, 0, 2, 0, 0, station.radius * 0.6);
  hub.addColorStop(0, '#bff4ff');
  hub.addColorStop(1, '#0d3a57');
  ctx.fillStyle = hub;
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, station.radius * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (docked) return;
  const nameFont = `600 13px ${FONT}`;
  const tradeFont = `11px ${FONT}`;
  const trade = `${station.relay ? 'RELAY · ' : ''}DOCK · ORE ${station.orePrice} cr`;
  // Under the wheel, or over it when the HUD or the frame edge would cut the name (render-labels.js).
  const half = labelHalfWidth(ctx, [[nameFont, station.name.toUpperCase()], [tradeFont, trade]]);
  let at = placeLabel(scene, p.x, p.y, half, wheel + 28, -(wheel + 34));
  // The prompt plate under the skiff (render-hud.js) owns its strip of the screen: a name that
  // would sit behind it goes over the wheel instead.
  const plateY = h / 2 + 96;
  if (at.y + 20 > plateY - 6 && at.y - 14 < plateY + 36 && Math.abs(at.x - w / 2) < half + 190) at = { x: at.x, y: p.y - (wheel + 34) };
  ctx.font = nameFont;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223, 233, 245, 0.95)';
  ctx.fillText(station.name.toUpperCase(), at.x, at.y);
  ctx.fillStyle = CYAN;
  ctx.font = tradeFont;
  ctx.fillText(trade, at.x, at.y + 16);
}
