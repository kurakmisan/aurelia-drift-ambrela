// AURELIA DRIFT — the rival. The Magpie is another salvage skiff working the
// same drift. She flies to hidden anomalies and claims them before you can,
// hauls her claims to a station, jumps on when a sector is picked clean and
// runs from the storm front. A scan ping that reaches her jams her for a
// while. She steers round the star, planets, rocks and radiation belts
// (steer.js). She is a small state machine with no randomness: the same run always
// meets the same Magpie.
import { RIVAL_CLAIM_SECONDS, RIVAL_DOCK_SECONDS, RIVAL_HAUL_AT, RIVAL_JAM_SECONDS, RIVAL_SPEED, RIVAL_STORM_MARGIN, TOAST_SECONDS } from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';
import { stormFrontX } from './storm-front.js';
import { sectorObstacles, steerAround } from './steer.js';

export const RIVAL_NAME = 'Magpie';
export const RIVAL_STATES = {
  seek: 'SEEKING A SIGNAL',
  claim: 'CLAIMING',
  haul: 'HAULING TO DOCK',
  docked: 'DOCKED, SELLING',
  jump: 'HEADING FOR A GATE',
  flee: 'FLEEING THE STORM',
  jammed: 'JAMMED BY YOUR SCAN',
  gone: 'LEFT THE DRIFT',
};
// The round she works the sectors in, starting from Cobalt Shoals.
const ROUND = ['cobalt', 'umbral', 'lattice', 'saffron', 'vermilion'];
const ARRIVE = 40;
const RIVAL_FLEE_EXTRA = 90;
const RIVAL_SAFE_EXTRA = 160;

/** The Magpie at the start of a run: in Cobalt Shoals, one jump from the player. */
export function createRival(sectors) {
  const index = sectors.findIndex((sector) => sector.id === ROUND[0]);
  const sector = sectors[index];
  return { sector: index, x: sector.width / 2, y: sector.height - 500, angle: 0, state: 'seek', target: null, timer: 0, claims: 0, hold: 0, jams: 0, detours: 0, resume: 'seek' };
}

/** True when the Magpie is in the sector the player is flying. */
export function rivalHere(game) {
  return game.rival.state !== 'gone' && game.sectors[game.rival.sector] === game.sector;
}

function nearest(list, rival) {
  let best = null;
  let bestDist = Infinity;
  for (const item of list) {
    const dist = Math.hypot(item.x - rival.x, item.y - rival.y);
    if (dist < bestDist) {
      best = item;
      bestDist = dist;
    }
  }
  return best;
}

function openSignals(sector) {
  return sector.anomalies.filter((anomaly) => !anomaly.discovered && !anomaly.claimed);
}

const RIVAL_CLEARANCE = 46;

/** Fly toward the target, round the star, planets, rocks and radiation belts; true on arrival. */
function approach(rival, target, dt, sector) {
  const dx = target.x - rival.x;
  const dy = target.y - rival.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= ARRIVE) return true;
  const step = Math.min(dist, RIVAL_SPEED * dt);
  const heading = steerAround(rival.x, rival.y, target.x, target.y, sectorObstacles(sector, RIVAL_CLEARANCE, true));
  rival.x += heading.x * step;
  rival.y += heading.y * step;
  rival.angle = Math.atan2(heading.y, heading.x);
  if (heading.blocked) rival.detours += step;
  return false;
}

/** True when a point is far enough west of the storm front to be worth flying to. */
function clearOfStorm(game, point) {
  return point.x < stormFrontX(game) - RIVAL_STORM_MARGIN - RIVAL_FLEE_EXTRA - RIVAL_SAFE_EXTRA;
}

function chooseWork(game, rival) {
  const sector = game.sectors[rival.sector];
  // Nothing behind or near the storm front is worth the hull: she only picks work she can reach.
  const stations = sector.stations.filter((station) => clearOfStorm(game, station));
  if (rival.hold >= RIVAL_HAUL_AT && stations.length > 0) {
    rival.state = 'haul';
    rival.target = nearest(stations, rival);
    return;
  }
  const signal = nearest(openSignals(sector).filter((anomaly) => clearOfStorm(game, anomaly)), rival);
  if (signal) {
    rival.state = 'seek';
    rival.target = signal;
    return;
  }
  // Next sector of her round; if the storm has that gate, any gate still clear of it will do.
  const at = ROUND.indexOf(sector.id);
  for (let i = 1; i < ROUND.length; i += 1) {
    const gate = sector.gates.find((g) => g.to === ROUND[(at + i) % ROUND.length]);
    if (!gate || !clearOfStorm(game, gate)) continue;
    rival.state = 'jump';
    rival.target = gate;
    return;
  }
  // The storm has everything she wanted: run west for the edge of the drift.
  rival.state = 'flee';
  rival.target = null;
}

function finishClaim(game, rival) {
  const anomaly = rival.target;
  const sector = game.sectors[rival.sector];
  anomaly.claimed = true;
  anomaly.hinted = false;
  rival.claims += 1;
  rival.hold += 1;
  const text = `The ${RIVAL_NAME} claimed ${anomaly.name} in ${sector.name}.`;
  addLog(game.log, game.elapsed, text, 'warning');
  if (sector === game.sector) game.toast = { text, until: game.elapsed + TOAST_SECONDS };
  game.events.push('rival-claim');
}

function arriveThroughGate(game, rival) {
  const from = game.sectors[rival.sector];
  const index = game.sectors.findIndex((sector) => sector.id === rival.target.to);
  const arrival = game.sectors[index].gates.find((gate) => gate.to === from.id) ?? game.sectors[index].gates[0];
  rival.sector = index;
  rival.x = arrival.x;
  rival.y = arrival.y;
  if (game.sectors[index] === game.sector) addLog(game.log, game.elapsed, `The ${RIVAL_NAME} jumped into ${game.sector.name}.`, 'warning');
}

/** A scan ping reached the Magpie: she loses her lock and drifts for a while. */
export function jamRival(game) {
  const rival = game.rival;
  if (rival.state === 'gone' || rival.state === 'jammed' || rival.state === 'docked') return false;
  rival.resume = rival.state === 'flee' ? 'flee' : 'seek';
  rival.state = 'jammed';
  rival.timer = RIVAL_JAM_SECONDS;
  rival.jams += 1;
  bump(game, 'jam');
  const text = `Scan jammed the ${RIVAL_NAME} for ${RIVAL_JAM_SECONDS} s.`;
  addLog(game.log, game.elapsed, text, 'info');
  game.toast = { text, until: game.elapsed + TOAST_SECONDS };
  game.events.push('rival-jammed');
  return true;
}

/** One fixed step of the Magpie, wherever she is. */
export function stepRival(game, dt) {
  const rival = game.rival;
  if (rival.state === 'gone') return;
  const sector = game.sectors[rival.sector];
  if (rival.state === 'jammed') {
    rival.timer -= dt;
    if (rival.timer <= 0) chooseWork(game, rival);
    return;
  }
  const frontX = stormFrontX(game);
  // Once she runs she keeps running until she has opened a real gap: no dithering at the margin.
  const margin = rival.state === 'flee' ? RIVAL_STORM_MARGIN + RIVAL_FLEE_EXTRA : RIVAL_STORM_MARGIN;
  if (rival.x > frontX - margin || (rival.state === 'flee' && !rival.target)) {
    rival.state = 'flee';
    rival.target = null;
    if (rival.x <= ARRIVE * 2) {
      rival.state = 'gone';
      addLog(game.log, game.elapsed, `The ${RIVAL_NAME} left the drift ahead of the storm with ${rival.claims} ${rival.claims === 1 ? 'claim' : 'claims'}.`, 'info');
      return;
    }
    approach(rival, { x: 0, y: rival.y }, dt * 1.3, sector);
    // With a real gap opened she looks for work again; chooseWork keeps her running if none is safe.
    if (rival.x <= frontX - RIVAL_STORM_MARGIN - RIVAL_FLEE_EXTRA) chooseWork(game, rival);
    return;
  }
  if (rival.state === 'docked') {
    rival.timer -= dt;
    if (rival.timer <= 0) {
      rival.hold = 0;
      chooseWork(game, rival);
    }
    return;
  }
  if (rival.state === 'claim') {
    if (rival.target.discovered) {
      chooseWork(game, rival);
      return;
    }
    rival.timer -= dt;
    if (rival.timer <= 0) {
      finishClaim(game, rival);
      chooseWork(game, rival);
    }
    return;
  }
  if (rival.state === 'seek' && (!rival.target || rival.target.discovered || rival.target.claimed)) chooseWork(game, rival);
  if (rival.state === 'flee') return;
  if (!approach(rival, rival.target, dt, sector)) return;
  if (rival.state === 'seek') {
    rival.state = 'claim';
    rival.timer = RIVAL_CLAIM_SECONDS;
  } else if (rival.state === 'haul') {
    rival.state = 'docked';
    rival.timer = RIVAL_DOCK_SECONDS;
  } else if (rival.state === 'jump') {
    arriveThroughGate(game, rival);
    chooseWork(game, rival);
  }
  if (sector !== game.sectors[rival.sector]) rival.angle = 0;
}
