// AURELIA DRIFT — the storm front. The solar storm is not only a clock: it is
// a wall of plasma that sweeps every sector from the east edge to the west
// while the clock runs down. Space behind the wall burns the hull, so the far
// stations are lost first and the way home narrows. The wall reaches the west
// edge, where Port Aurelia sits, as the clock hits zero.
import { STORM_FRONT_HULL_DRAIN, STORM_FRONT_LEAD, TOAST_SECONDS } from './config.js';
import { addLog } from './captain-log.js';

/** World x of the wall right now; Infinity when the run has no storm. */
export function stormFrontX(game) {
  if (!Number.isFinite(game.timeLeft) || !Number.isFinite(game.stormSeconds)) return Infinity;
  const left = Math.max(0, game.timeLeft) / game.stormSeconds;
  return game.sector.width * STORM_FRONT_LEAD * left;
}

/** Seconds until the wall enters the current sector's east edge; 0 once it is inside. */
export function stormEntersIn(game) {
  const lead = game.sector.width * STORM_FRONT_LEAD;
  return Math.max(0, ((stormFrontX(game) - game.sector.width) / lead) * game.stormSeconds);
}

/** True when the wall has already crossed the ship. */
export function insideStorm(game) {
  return game.ship.x > stormFrontX(game);
}

/** Burn the hull of a ship caught behind the wall. Logs once per crossing. */
export function stepStormFront(game, dt) {
  const caught = insideStorm(game);
  if (caught) {
    const burn = STORM_FRONT_HULL_DRAIN * game.ship.stats.hazardFactor * dt;
    game.ship.hull = Math.max(0, game.ship.hull - burn);
    game.ship.burnFlash = 0.3;
    game.losses.storm += burn;
  }
  if (caught && !game.inStorm) {
    const text = 'Inside the storm front — hull is burning. Fly west.';
    addLog(game.log, game.elapsed, text, 'warning');
    game.toast = { text, until: game.elapsed + TOAST_SECONDS };
    game.events.push('hazard:storm');
  }
  game.inStorm = caught;
}
