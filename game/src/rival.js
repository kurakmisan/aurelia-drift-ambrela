// AURELIA DRIFT — the rival. The Magpie is another salvage skiff working the
// same drift. She flies to hidden anomalies and claims them before you can,
// hauls her claims to a station, jumps on when a sector is picked clean and
// runs from the storm front. A scan ping that reaches her jams her for a
// while. She is a small state machine with no randomness: the same run always
// meets the same Magpie.
import { RIVAL_CLAIM_SECONDS, RIVAL_DOCK_SECONDS, RIVAL_HAUL_AT, RIVAL_JAM_SECONDS, RIVAL_SPEED, RIVAL_STORM_MARGIN, TOAST_SECONDS } from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';
import { stormFrontX } from './storm-front.js';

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

/** The Magpie at the start of a run: in Cobalt Shoals, one jump from the player. */
export function createRival(sectors) {
  const index = sectors.findIndex((sector) => sector.id === ROUND[0]);
  const sector = sectors[index];
  return { sector: index, x: sector.width / 2, y: sector.height - 500, angle: 0, state: 'seek', target: null, timer: 0, claims: 0, hold: 0, jams: 0, resume: 'seek' };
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

/** Fly toward the target; true on arrival. */
function approach(rival, target, dt) {
  const dx = target.x - rival.x;
  const dy = target.y - rival.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= ARRIVE) return true;
  const step = Math.min(dist, RIVAL_SPEED * dt);
  rival.x += (dx / dist) * step;
  rival.y += (dy / dist) * step;
  rival.angle = Math.atan2(dy, dx);
  return false;
}

function chooseWork(game, rival) {
  const sector = game.sectors[rival.sector];
  if (rival.hold >= RIVAL_HAUL_AT) {
    rival.state = 'haul';
    rival.target = nearest(sector.stations, rival);
    return;
  }
  const signal = nearest(openSignals(sector), rival);
  if (signal) {
    rival.state = 'seek';
    rival.target = signal;
    return;
  }
  const next = ROUND[(ROUND.indexOf(sector.id) + 1) % ROUND.length];
  rival.state = 'jump';
  rival.target = sector.gates.find((gate) => gate.to === next) ?? sector.gates[0];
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
  if (rival.x > frontX - margin) {
    rival.state = 'flee';
    if (rival.x <= ARRIVE * 2) {
      rival.state = 'gone';
      addLog(game.log, game.elapsed, `The ${RIVAL_NAME} left the drift ahead of the storm with ${rival.claims} ${rival.claims === 1 ? 'claim' : 'claims'}.`, 'info');
      return;
    }
    approach(rival, { x: 0, y: rival.y }, dt * 1.3);
    return;
  }
  if (rival.state === 'flee') chooseWork(game, rival);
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
  if (!approach(rival, rival.target, dt)) return;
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
