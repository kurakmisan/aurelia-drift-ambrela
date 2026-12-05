// AURELIA DRIFT — docking, mining and trade. E docks at a station, starts mining
// at a planet or asteroid, and undocks when docked. Mining runs on its own once
// started and stops when you drift away, the deposit runs dry or the hold is
// full. A docked ship trades ore for credits, buys fuel and patches hull.
import {
  DOCK_RANGE,
  EMERGENCY_FUEL,
  MINE_RANGE,
  REFUEL_FULL_COST,
  REPAIR_UNIT_COST,
  REPAIR_UNIT_HULL,
} from './config.js';
import { addLog } from './captain-log.js';
import { triangulate } from './discoveries.js';
import { bump } from './contracts.js';

function distanceTo(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
}

export function nearestStation(game) {
  let best = null;
  let bestDist = Infinity;
  for (const station of game.sector.stations) {
    const dist = Math.hypot(game.ship.x - station.x, game.ship.y - station.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = station;
    }
  }
  if (!best || bestDist > DOCK_RANGE) return null;
  // Working a body that lies beside the yard: while its ore is nearer than the dock, E mines it.
  const ore = nearestMineable(game);
  if (ore && ore.dist < bestDist - best.radius) return null;
  return { body: best, dist: bestDist };
}

export function nearestMineable(game) {
  let best = null;
  let bestDist = Infinity;
  const bodies = [...game.sector.planets, ...game.sector.asteroids];
  for (const body of bodies) {
    if (body.ore <= 0) continue;
    const dist = distanceTo(game.ship, body);
    if (dist < bestDist) {
      bestDist = dist;
      best = body;
    }
  }
  return best && bestDist <= MINE_RANGE ? { body: best, dist: bestDist } : null;
}

/** The E key (or the ACTION button): dock, undock or start mining. Never silent. */
export function tryInteract(game) {
  if (game.docked) {
    const name = game.docked.name;
    game.docked = null;
    game.events.push('undock');
    addLog(game.log, game.elapsed, `Undocked from ${name}.`, 'info');
    return { ok: true };
  }
  const station = nearestStation(game);
  if (station) {
    game.docked = station.body;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.mining = null;
    game.events.push('docked');
    bump(game, `dock:${station.body.id}`);
    addLog(game.log, game.elapsed, `Docked at ${station.body.name}.`, 'info');
    if (station.body.relay) triangulate(game, station.body, station.body.name);
    return { ok: true };
  }
  const mineable = nearestMineable(game);
  if (mineable) {
    if (game.ship.ore >= game.ship.stats.cargoMax) return { ok: false, error: 'Cargo hold full — sell the ore at a station first.' };
    // A second E on the body already being worked keeps the extractor running:
    // its progress is never thrown away by a nervous key press.
    if (game.mining && game.mining.bodyId === mineable.body.id) return { ok: true };
    game.mining = { bodyId: mineable.body.id, kind: mineable.body.kind, progress: 0 };
    game.events.push('mine-start');
    return { ok: true };
  }
  return { ok: false, error: 'Nothing in range — fly close to a planet, asteroid or station, then press E.' };
}

function findMiningBody(game) {
  if (!game.mining) return null;
  const pools = game.mining.kind === 'planet' ? game.sector.planets : game.sector.asteroids;
  return pools.find((body) => body.id === game.mining.bodyId) ?? null;
}

export function stepMining(game, dt) {
  if (!game.mining) return;
  const body = findMiningBody(game);
  if (!body || body.ore <= 0) {
    if (body && body.ore <= 0) addLog(game.log, game.elapsed, `Deposit depleted at ${body.name ?? 'asteroid'}.`, 'warning');
    game.mining = null;
    return;
  }
  if (distanceTo(game.ship, body) > MINE_RANGE) {
    addLog(game.log, game.elapsed, 'Drifted out of mining range — extraction stopped.', 'warning');
    game.mining = null;
    return;
  }
  game.mining.progress += dt / game.ship.stats.mineSeconds;
  if (game.mining.progress >= 1) {
    game.mining.progress = 0;
    body.ore -= 1;
    game.ship.ore += 1;
    game.events.push('mined');
    bump(game, 'mine');
    bump(game, `mine@${game.sector.id}`);
    if (body.ore <= 0) {
      addLog(game.log, game.elapsed, `Deposit depleted at ${body.name ?? 'asteroid'} — ${game.ship.ore}/${game.ship.stats.cargoMax} ore aboard.`, 'info');
      game.mining = null;
    } else if (game.ship.ore >= game.ship.stats.cargoMax) {
      addLog(game.log, game.elapsed, 'Cargo hold full — sell the ore at a station.', 'warning');
      game.mining = null;
    }
  }
}

/** What a full refuel costs right now: priced by how empty the tanks are. */
export function refuelCost(ship) {
  return Math.max(1, Math.ceil(((ship.stats.fuelMax - ship.fuel) / ship.stats.fuelMax) * REFUEL_FULL_COST));
}

/** What patching the hull costs right now: sold in plates of REPAIR_UNIT_HULL. */
export function repairCost(ship) {
  return Math.ceil((ship.stats.hullMax - ship.hull) / REPAIR_UNIT_HULL) * REPAIR_UNIT_COST;
}

/** Credits for selling the whole hold at `station`. */
export function orePayout(ship, station) {
  return Math.round(ship.ore * station.orePrice * ship.stats.oreBonus);
}

/** One dock trade. Returns { ok: true, text } or { ok: false, error }. */
export function tryDockAction(game, action) {
  const station = game.docked;
  if (!station) return { ok: false, error: 'Not docked — fly to a station and press E.' };
  if (action === 'sell') {
    if (game.ship.ore <= 0) return { ok: false, error: 'No ore to sell — mine a planet or asteroid first.' };
    const earned = orePayout(game.ship, station);
    game.credits += earned;
    game.oreSold += game.ship.ore;
    bump(game, 'sell', game.ship.ore);
    bump(game, `sell@${station.id}`, game.ship.ore);
    addLog(game.log, game.elapsed, `Sold ${game.ship.ore} ore for ${earned} cr at ${station.name}.`, 'trade');
    game.ship.ore = 0;
    game.events.push('sold');
    return { ok: true, text: `Sold ore for ${earned} cr.` };
  }
  if (action === 'refuel') {
    if (game.ship.fuel >= game.ship.stats.fuelMax) return { ok: false, error: 'Fuel tanks already full.' };
    const cost = refuelCost(game.ship);
    if (game.credits < cost) {
      // No station leaves a broke skiff dry: a free ration, enough to reach ore or a gate.
      if (game.ship.fuel >= EMERGENCY_FUEL) return { ok: false, error: `Refuel costs ${cost} cr — you have ${game.credits} cr.` };
      game.ship.fuel = EMERGENCY_FUEL;
      game.ship.fuelWarned = false;
      game.events.push('refuel');
      addLog(game.log, game.elapsed, `${station.name} spared an emergency fuel ration (${EMERGENCY_FUEL} units, free).`, 'trade');
      return { ok: true, text: `Emergency ration: fuel ${EMERGENCY_FUEL}, free.` };
    }
    game.credits -= cost;
    game.ship.fuel = game.ship.stats.fuelMax;
    game.ship.fuelWarned = false;
    game.events.push('refuel');
    addLog(game.log, game.elapsed, `Refuelled to full for ${cost} cr at ${station.name}.`, 'trade');
    return { ok: true, text: `Refuelled for ${cost} cr.` };
  }
  if (action === 'repair') {
    if (game.ship.hull >= game.ship.stats.hullMax) return { ok: false, error: 'Hull already at full integrity.' };
    const cost = repairCost(game.ship);
    const units = cost / REPAIR_UNIT_COST;
    if (game.credits < cost) return { ok: false, error: `Repairs cost ${cost} cr — you have ${game.credits} cr.` };
    game.credits -= cost;
    game.ship.hull = Math.min(game.ship.stats.hullMax, game.ship.hull + units * REPAIR_UNIT_HULL);
    game.events.push('repair');
    addLog(game.log, game.elapsed, `Hull patched to ${Math.round(game.ship.hull)}% for ${cost} cr at ${station.name}.`, 'trade');
    return { ok: true, text: `Hull repaired for ${cost} cr.` };
  }
  return { ok: false, error: `Unknown dock action: ${action}.` };
}
