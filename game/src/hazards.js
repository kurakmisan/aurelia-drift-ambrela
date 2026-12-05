// AURELIA DRIFT — what space does to the skiff besides rocks and gravity.
// Radiation belts are fixed zones that eat hull while you are inside. Ion
// squalls are drifting storms that drain fuel and shove the ship along their
// path. Both are drawn on the map, so crossing one is a route decision.
import { BELT_HULL_DRAIN, SQUALL_FUEL_DRAIN, SQUALL_PUSH, TOAST_SECONDS } from './config.js';
import { addLog } from './captain-log.js';

function inside(ship, zone) {
  return Math.hypot(ship.x - zone.x, ship.y - zone.y) < zone.radius;
}

/** Drift every squall of a sector along its heading, bouncing off the sector edge. */
export function stepSqualls(sector, dt) {
  for (const squall of sector.squalls) {
    squall.x += squall.vx * dt;
    squall.y += squall.vy * dt;
    if (squall.x < squall.radius || squall.x > sector.width - squall.radius) squall.vx = -squall.vx;
    if (squall.y < squall.radius || squall.y > sector.height - squall.radius) squall.vy = -squall.vy;
  }
}

/** Apply belts and squalls to the ship for one step. Logs each entry once per crossing. */
export function stepHazards(game, dt) {
  const ship = game.ship;
  const sector = game.sector;
  const factor = ship.stats.hazardFactor;
  stepSqualls(sector, dt);
  let zone = null;
  for (const belt of sector.belts) {
    if (!inside(ship, belt)) continue;
    zone = belt;
    ship.hull = Math.max(0, ship.hull - BELT_HULL_DRAIN * factor * dt);
    ship.burnFlash = 0.3;
  }
  for (const squall of sector.squalls) {
    if (!inside(ship, squall)) continue;
    zone = squall;
    ship.fuel = Math.max(0, ship.fuel - SQUALL_FUEL_DRAIN * factor * dt);
    ship.vx += squall.vx * SQUALL_PUSH * dt;
    ship.vy += squall.vy * SQUALL_PUSH * dt;
  }
  const zoneId = zone ? zone.id : null;
  if (zoneId && zoneId !== game.hazardZone) {
    const text = zone.kind === 'belt'
      ? `Radiation in the ${zone.name} — hull is burning. Fly out.`
      : 'Ion squall — fuel is bleeding off. Fly out.';
    addLog(game.log, game.elapsed, text, 'warning');
    game.toast = { text, until: game.elapsed + TOAST_SECONDS };
    game.events.push(`hazard:${zone.kind}`);
  }
  game.hazardZone = zoneId;
}
