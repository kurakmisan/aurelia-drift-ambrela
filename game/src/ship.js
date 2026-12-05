// AURELIA DRIFT — the salvage skiff. Newtonian flight: thrust accelerates, gravity
// pulls, space barely slows you down. Collisions and the star's burn zone cost
// hull; running dry costs you the ability to thrust at all.
import {
  ASTEROID_DAMAGE,
  COLLISION_COOLDOWN,
  SAFE_TOUCH_SPEED,
  COLLISION_DAMAGE,
  RESERVE_THRUST_FRACTION,
  SHIP_DAMPING,
  SHIP_FUEL_BURN,
  SHIP_FUEL_MAX,
  SHIP_HULL_MAX,
  SHIP_MAX_SPEED,
  SHIP_RADIUS,
  STAR_BURN_DAMAGE,
  STAR_BURN_RADIUS,
} from './config.js';
import { createShipStats } from './upgrades.js';

export function createShip(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP_FUEL_MAX,
    hull: SHIP_HULL_MAX,
    ore: 0,
    thrusting: false,
    onReserve: false,
    thrustX: 0,
    thrustY: 0,
    lastHitAt: -10,
    burnFlash: 0,
    fuelWarned: false,
    stats: createShipStats(),
  };
}

function gravityBodies(sector) {
  return [sector.star, ...sector.planets];
}

function solidBodies(sector) {
  return [sector.star, ...sector.planets, ...sector.asteroids];
}

/** What one hull strike costs: a planet or the star hits hard, a tumbling rock only scrapes. */
function strikeDamage(body) {
  return body.kind === 'asteroid' ? ASTEROID_DAMAGE : COLLISION_DAMAGE;
}

/** Advance the ship one fixed step. `thrust` is {x, y} with length 0..1. Returns event names. */
export function stepShip(ship, sector, thrust, dt, elapsed) {
  const events = [];
  const wantThrust = thrust.x !== 0 || thrust.y !== 0;
  ship.thrusting = wantThrust;
  // Dry tanks leave the reserve thrusters: a weak push, so a run is never stuck.
  ship.onReserve = wantThrust && ship.fuel <= 0;
  if (wantThrust) {
    const len = Math.hypot(thrust.x, thrust.y) || 1;
    const power = ship.onReserve ? ship.stats.thrust * RESERVE_THRUST_FRACTION : ship.stats.thrust;
    ship.thrustX = thrust.x / len;
    ship.thrustY = thrust.y / len;
    ship.vx += ship.thrustX * power * dt;
    ship.vy += ship.thrustY * power * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP_FUEL_BURN * dt);
    if (ship.fuel === 0 && !ship.fuelWarned) {
      ship.fuelWarned = true;
      events.push('fuel-empty');
    }
  } else {
    ship.thrustX = 0;
    ship.thrustY = 0;
  }

  for (const body of gravityBodies(sector)) {
    const dx = body.x - ship.x;
    const dy = body.y - ship.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq) || 1;
    let accel = body.gravity / distSq;
    if (accel > 130) accel = 130;
    ship.vx += (dx / dist) * accel * dt;
    ship.vy += (dy / dist) * accel * dt;
  }

  const damp = Math.exp(-SHIP_DAMPING * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP_RADIUS) { ship.x = SHIP_RADIUS; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > sector.width - SHIP_RADIUS) { ship.x = sector.width - SHIP_RADIUS; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < SHIP_RADIUS) { ship.y = SHIP_RADIUS; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > sector.height - SHIP_RADIUS) { ship.y = sector.height - SHIP_RADIUS; ship.vy = -Math.abs(ship.vy) * 0.4; }

  const moving = Math.hypot(ship.vx, ship.vy) > 12;
  if (moving) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, 8 * dt);
  }

  const star = sector.star;
  const starDist = Math.hypot(ship.x - star.x, ship.y - star.y);
  if (starDist < star.radius + STAR_BURN_RADIUS) {
    ship.hull = Math.max(0, ship.hull - STAR_BURN_DAMAGE * ship.stats.hazardFactor * dt);
    ship.burnFlash = 0.4;
    events.push('star-burn');
  }
  if (ship.burnFlash > 0) ship.burnFlash = Math.max(0, ship.burnFlash - dt);

  for (const body of solidBodies(sector)) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy) || 1;
    const minDist = body.radius + SHIP_RADIUS;
    if (dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = body.x + nx * minDist;
      ship.y = body.y + ny * minDist;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.4 * into * nx;
        ship.vy -= 1.4 * into * ny;
      }
      // Only a real impact dents the hull: settling onto a surface to mine is a landing.
      if (into < -SAFE_TOUCH_SPEED && elapsed - ship.lastHitAt > COLLISION_COOLDOWN) {
        ship.lastHitAt = elapsed;
        ship.hull = Math.max(0, ship.hull - strikeDamage(body));
        events.push(`collision:${body.name ?? 'an asteroid'}`);
      }
    }
  }
  return events;
}
