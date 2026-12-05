// AURELIA DRIFT — the second opponent. Lampreys are derelict mining drones
// that nest in asteroid fields. One that sees the skiff hunts it, latches on
// to the hull and drinks fuel until it is full, then flies home. A scan ping
// stuns every Lamprey it reaches and shakes off one that has latched, and a
// skiff at full burn outruns them. Unlike the Magpie they never leave their
// field, and they fly round the rocks rather than through them (steer.js),
// so they are a tax on mining the rocks rather than a race. No
// randomness: the same run always meets the same drones.
import { LAMPREY_FUEL_DRAIN, LAMPREY_HOME_SPEED, LAMPREY_LATCH_RANGE, LAMPREY_LATCH_SECONDS, LAMPREY_LEASH, LAMPREY_NEST_ORBIT, LAMPREY_SIGHT, LAMPREY_SPEED, LAMPREY_STUN_SECONDS, TOAST_SECONDS } from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';
import { sectorObstacles, steerAround } from './steer.js';

export const LAMPREY_STATES = {
  nest: 'NESTING',
  hunt: 'HUNTING YOU',
  latch: 'LATCHED · DRINKING FUEL',
  stunned: 'STUNNED BY YOUR SCAN',
  home: 'FULL · HEADING HOME',
};

/** The drones of one sector: one per asteroid cluster after the first. */
export function createLampreys(chart) {
  return chart.clusters.slice(1).map(([x, y], index) => ({
    id: `${chart.id}-lamprey-${index}`,
    nestX: x,
    nestY: y,
    x: x + LAMPREY_NEST_ORBIT,
    y,
    angle: 0,
    phase: index * 2.1,
    state: 'nest',
    timer: 0,
    drunk: 0,
  }));
}

const LAMPREY_CLEARANCE = 16;

/** Move toward a point, round any rock or planet in the way when `obstacles` is given. Returns the distance left. */
function moveToward(drone, x, y, speed, dt, obstacles) {
  const dx = x - drone.x;
  const dy = y - drone.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return 0;
  const step = Math.min(dist, speed * dt);
  const heading = obstacles ? steerAround(drone.x, drone.y, x, y, obstacles) : { x: dx / dist, y: dy / dist };
  drone.x += heading.x * step;
  drone.y += heading.y * step;
  drone.angle = Math.atan2(heading.y, heading.x);
  return Math.hypot(x - drone.x, y - drone.y);
}

function circleNest(drone, dt) {
  drone.phase += dt * 0.5;
  const x = drone.nestX + Math.cos(drone.phase) * LAMPREY_NEST_ORBIT;
  const y = drone.nestY + Math.sin(drone.phase) * LAMPREY_NEST_ORBIT;
  moveToward(drone, x, y, LAMPREY_HOME_SPEED, dt);
}

function latchOn(game, drone) {
  drone.state = 'latch';
  drone.timer = LAMPREY_LATCH_SECONDS;
  const text = 'A Lamprey drone latched on — it is drinking fuel. Scan to shake it off.';
  addLog(game.log, game.elapsed, text, 'warning');
  game.toast = { text, until: game.elapsed + TOAST_SECONDS };
  game.events.push('hazard:lamprey');
  bump(game, 'latched');
}

function stepLatched(game, drone, dt) {
  const ship = game.ship;
  drone.x = ship.x - Math.cos(ship.angle) * 16;
  drone.y = ship.y - Math.sin(ship.angle) * 16;
  drone.angle = ship.angle;
  const drink = Math.min(ship.fuel, LAMPREY_FUEL_DRAIN * ship.stats.hazardFactor * dt);
  ship.fuel -= drink;
  drone.drunk += drink;
  game.losses.lampreys += drink;
  drone.timer -= dt;
  if (drone.timer > 0 && !game.docked) return;
  drone.state = 'home';
  addLog(game.log, game.elapsed, `The Lamprey let go with ${Math.round(drone.drunk)} fuel in its belly.`, 'info');
  drone.drunk = 0;
}

/** One fixed step of every Lamprey in the sector the skiff is flying. */
export function stepLampreys(game, dt) {
  const ship = game.ship;
  // A jump leaves the drones of the old sector behind: any still chasing go home.
  if (game.lampreySector !== game.sector.id) {
    game.lampreySector = game.sector.id;
    for (const drone of game.sector.lampreys) if (drone.state === 'latch' || drone.state === 'hunt') drone.state = 'home';
  }
  const obstacles = sectorObstacles(game.sector, LAMPREY_CLEARANCE, false);
  for (const drone of game.sector.lampreys) {
    const toShip = Math.hypot(ship.x - drone.x, ship.y - drone.y);
    const fromNest = Math.hypot(drone.x - drone.nestX, drone.y - drone.nestY);
    if (drone.state === 'stunned') {
      drone.timer -= dt;
      if (drone.timer <= 0) drone.state = 'home';
    } else if (drone.state === 'latch') {
      stepLatched(game, drone, dt);
    } else if (drone.state === 'home') {
      if (moveToward(drone, drone.nestX + LAMPREY_NEST_ORBIT, drone.nestY, LAMPREY_HOME_SPEED, dt, obstacles) < 4) drone.state = 'nest';
    } else if (drone.state === 'hunt') {
      if (game.docked || fromNest > LAMPREY_LEASH) drone.state = 'home';
      else if (moveToward(drone, ship.x, ship.y, LAMPREY_SPEED, dt, obstacles) <= LAMPREY_LATCH_RANGE) latchOn(game, drone);
    } else {
      circleNest(drone, dt);
      if (!game.docked && toShip < LAMPREY_SIGHT) {
        drone.state = 'hunt';
        game.events.push('lamprey-hunt');
      }
    }
  }
}

/** A scan ring of radius `r` from (x, y) stuns each Lamprey it has reached. Returns how many. */
export function stunLampreys(game, x, y, r) {
  let stunned = 0;
  for (const drone of game.sector.lampreys) {
    // A drone asleep, already stunned or flying home full is no threat: the ping passes it by.
    if (drone.state === 'stunned' || drone.state === 'nest' || drone.state === 'home') continue;
    if (Math.hypot(drone.x - x, drone.y - y) > r) continue;
    const wasLatched = drone.state === 'latch';
    drone.state = 'stunned';
    drone.timer = LAMPREY_STUN_SECONDS;
    drone.drunk = 0;
    stunned += 1;
    bump(game, 'stun');
    const text = wasLatched ? 'Scan shook the Lamprey off the hull.' : `Scan stunned a Lamprey drone for ${LAMPREY_STUN_SECONDS} s.`;
    addLog(game.log, game.elapsed, text, 'info');
    game.toast = { text, until: game.elapsed + TOAST_SECONDS };
    game.events.push('lamprey-stunned');
  }
  return stunned;
}

/** The Lamprey that matters most to the skiff right now, or null: latched first, then hunting. */
export function lampreyThreat(game) {
  const drones = game.sector.lampreys;
  return drones.find((d) => d.state === 'latch') ?? drones.find((d) => d.state === 'hunt') ?? null;
}
