// AURELIA DRIFT — jump gates. Each sector has two gates, one to each of the
// other sectors. E at a gate spends jump fuel and puts the skiff beside the
// matching gate on the far side. The storm clock does not stop for a jump.
import { GATE_RANGE, JUMP_FUEL_COST } from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';

export function nearestGate(game) {
  for (const gate of game.sector.gates) {
    if (Math.hypot(game.ship.x - gate.x, game.ship.y - gate.y) <= GATE_RANGE) return gate;
  }
  return null;
}

/** Jump through `gate`. Returns { ok: true } or { ok: false, error }. */
export function tryJump(game, gate) {
  const ship = game.ship;
  if (ship.fuel < JUMP_FUEL_COST) return { ok: false, error: `A jump burns ${JUMP_FUEL_COST}% fuel — you have ${Math.floor(ship.fuel)}%.` };
  const from = game.sector;
  const target = game.sectors.find((sector) => sector.id === gate.to);
  const arrival = target.gates.find((g) => g.to === from.id);
  ship.fuel -= JUMP_FUEL_COST;
  game.sector = target;
  // Arrive just inside the far gate, nudged toward the sector's centre, at rest.
  const towardX = target.width / 2 - arrival.x;
  const towardY = target.height / 2 - arrival.y;
  const len = Math.hypot(towardX, towardY) || 1;
  ship.x = arrival.x + (towardX / len) * 150;
  ship.y = arrival.y + (towardY / len) * 150;
  ship.vx = 0;
  ship.vy = 0;
  game.scan.ping = null;
  game.mining = null;
  game.hazardZone = null;
  game.jumps += 1;
  bump(game, 'jump');
  bump(game, `enter:${target.id}`);
  const first = !target.visited;
  target.visited = true;
  addLog(game.log, game.elapsed, `Jumped ${from.name} → ${target.name}${first ? ' — first arrival. New charts open.' : '.'}`, first ? 'discovery' : 'info');
  game.events.push('jump');
  return { ok: true };
}
