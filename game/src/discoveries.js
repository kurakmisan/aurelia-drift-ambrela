// AURELIA DRIFT — what a discovery is worth. Finding an anomaly pays credits
// that grow with its distance from where the skiff entered the sector, and each find carries one
// salvage boon that changes the next move: spare fuel, hull plating, ore for the
// hold, a few seconds of storm delay, or a bearing on the next hidden signal.
import {
  DISCOVERY_REWARD,
  FAR_FIND_BONUS_PER_1000,
} from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';

/** Credits for one find: the base reward plus a bonus for every 1000 units from the sector's entry point. */
export function discoveryReward(sector, anomaly) {
  const distance = Math.hypot(anomaly.x - sector.spawn.x, anomaly.y - sector.spawn.y);
  return DISCOVERY_REWARD + Math.floor(distance / 1000) * FAR_FIND_BONUS_PER_1000;
}

/** The nearest anomaly still hidden and not yet marked on the map, or null. */
export function nearestHiddenAnomaly(sector, from) {
  let best = null;
  let bestDist = Infinity;
  for (const anomaly of sector.anomalies) {
    if (anomaly.discovered || anomaly.claimed || anomaly.hinted) continue;
    const dist = Math.hypot(anomaly.x - from.x, anomaly.y - from.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = anomaly;
    }
  }
  return best ? { anomaly: best, dist: bestDist } : null;
}

/** Compass bearing in degrees (0 = east, clockwise on screen) from one point to another. */
export function bearingTo(from, to) {
  const degrees = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return Math.round(degrees < 0 ? degrees + 360 : degrees);
}

/** Mark the nearest hidden anomaly on the map and log its bearing. Returns it, or null. */
export function triangulate(game, from, source) {
  const found = nearestHiddenAnomaly(game.sector, from);
  if (!found) return null;
  found.anomaly.hinted = true;
  addLog(
    game.log, game.elapsed,
    `${source}: faint signal at bearing ${bearingTo(from, found.anomaly)}°, ${Math.round(found.dist)} units out. Marked ? on the map.`,
    'discovery',
  );
  game.events.push('relay-hint');
  return found.anomaly;
}

function applyBoon(game, anomaly) {
  const ship = game.ship;
  if (anomaly.boon === 'fuel') {
    ship.fuel = Math.min(ship.stats.fuelMax, ship.fuel + 25);
    ship.fuelWarned = false;
    return 'salvaged fuel +25%';
  }
  if (anomaly.boon === 'hull') {
    ship.hull = Math.min(ship.stats.hullMax, ship.hull + 20);
    return 'hull plating +20%';
  }
  if (anomaly.boon === 'ore') {
    const loaded = Math.min(3, ship.stats.cargoMax - ship.ore);
    ship.ore += loaded;
    return `${loaded} ore loaded`;
  }
  if (anomaly.boon === 'time') {
    game.timeLeft += 15;
    return 'storm delayed 15 s';
  }
  if (anomaly.boon === 'signal') {
    return triangulate(game, anomaly, anomaly.name) ? 'next signal marked' : 'no signals left';
  }
  return '';
}

/** One anomaly found: pay it, apply its boon, write the log entry, raise the event. */
export function recordDiscovery(game, anomaly) {
  const reward = Math.round(discoveryReward(game.sector, anomaly) * game.ship.stats.findBonus);
  anomaly.discovered = true;
  anomaly.hinted = false;
  game.discoveries += 1;
  bump(game, 'find');
  bump(game, `find@${game.sector.id}`);
  game.credits += reward;
  addLog(game.log, game.elapsed, `Found ${anomaly.name} (+${reward} cr). ${anomaly.flavor}`, 'discovery');
  const boon = applyBoon(game, anomaly);
  game.lastFind = { name: anomaly.name, reward, boon, at: game.elapsed };
  game.events.push(`discovered:${anomaly.name}`);
  return reward;
}
