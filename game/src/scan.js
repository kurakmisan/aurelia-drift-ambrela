// AURELIA DRIFT — the scan ping. One ping expands from the ship; when its ring
// crosses a hidden anomaly the anomaly is found, logged and paid. A ping costs a
// little fuel and needs its cooldown, so scanning is a decision, not a reflex.
import { jamRival, rivalHere } from './rival.js';
import { stunLampreys } from './lampreys.js';
import { SCAN_FUEL_COST, SCAN_SPEED } from './config.js';
import { recordDiscovery } from './discoveries.js';

export function createScan() {
  return { ping: null, cooldown: 0 };
}

/** Fire a ping. Returns { ok: true } or { ok: false, error } — never silently. */
export function tryScan(game) {
  const scan = game.scan;
  const ship = game.ship;
  if (scan.ping) return { ok: false, error: 'Scan already sweeping — wait for the ring.' };
  if (scan.cooldown > 0) return { ok: false, error: `Scan recharging — ${scan.cooldown.toFixed(1)}s left.` };
  if (ship.fuel < SCAN_FUEL_COST) return { ok: false, error: 'Not enough fuel to scan — dock to refuel.' };
  ship.fuel = Math.max(0, ship.fuel - SCAN_FUEL_COST);
  scan.ping = { x: ship.x, y: ship.y, r: 0 };
  scan.cooldown = ship.stats.scanCooldown;
  game.events.push('scan');
  return { ok: true };
}

export function stepScan(game, dt) {
  const scan = game.scan;
  if (scan.cooldown > 0) scan.cooldown = Math.max(0, scan.cooldown - dt);
  const ping = scan.ping;
  if (!ping) return;
  ping.r += SCAN_SPEED * dt;
  for (const anomaly of game.sector.anomalies) {
    if (anomaly.discovered || anomaly.claimed) continue;
    const dist = Math.hypot(anomaly.x - ping.x, anomaly.y - ping.y);
    if (dist <= ping.r + anomaly.radius) recordDiscovery(game, anomaly);
  }
  if (!ping.jammed && rivalHere(game) && Math.hypot(game.rival.x - ping.x, game.rival.y - ping.y) <= ping.r) {
    ping.jammed = true;
    jamRival(game);
  }
  stunLampreys(game, ping.x, ping.y, ping.r);
  if (ping.r >= game.ship.stats.scanRadius) scan.ping = null;
}
