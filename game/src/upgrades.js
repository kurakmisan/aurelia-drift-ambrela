// AURELIA DRIFT — the shipyard. Eight one-time upgrades, each changing one number
// the skiff flies by. Stations fit them for credits while docked; a fitted
// upgrade lasts the run. The ship reads every tunable from `ship.stats`, so an
// upgrade is one assignment here and nothing else has to know.
import {
  CARGO_MAX,
  MINE_SECONDS,
  SCAN_COOLDOWN,
  SCAN_RADIUS,
  SHIP_FUEL_MAX,
  SHIP_HULL_MAX,
  SHIP_THRUST,
} from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';

export const UPGRADES = [
  { id: 'tanks', name: 'Long-Range Tanks', cost: 120, effect: 'Fuel capacity +60%', apply: (s) => { s.fuelMax = SHIP_FUEL_MAX * 1.6; } },
  { id: 'plating', name: 'Ablative Plating', cost: 150, effect: 'Hull capacity +50%', apply: (s) => { s.hullMax = SHIP_HULL_MAX * 1.5; } },
  { id: 'racks', name: 'Cargo Racks', cost: 110, effect: 'Ore hold 12 → 20', apply: (s) => { s.cargoMax = CARGO_MAX + 8; } },
  { id: 'array', name: 'Wide-Band Array', cost: 170, effect: 'Scan radius +45%', apply: (s) => { s.scanRadius = SCAN_RADIUS * 1.45; } },
  { id: 'capacitor', name: 'Fast Capacitor', cost: 190, effect: 'Scan recharge 3 s → 1.5 s', apply: (s) => { s.scanCooldown = SCAN_COOLDOWN / 2; } },
  { id: 'engine', name: 'Vector Engine', cost: 90, effect: 'Thrust +35%', apply: (s) => { s.thrust = SHIP_THRUST * 1.35; } },
  { id: 'drill', name: 'Laser Drill', cost: 220, effect: 'Mining twice as fast', apply: (s) => { s.mineSeconds = MINE_SECONDS / 2; } },
  { id: 'shield', name: 'Storm Shield', cost: 100, effect: 'Belt, squall and star damage halved', apply: (s) => { s.hazardFactor = 0.5; } },
];

/** The stock skiff: every number an upgrade can change, at its factory value. */
export function createShipStats() {
  return {
    fuelMax: SHIP_FUEL_MAX,
    hullMax: SHIP_HULL_MAX,
    cargoMax: CARGO_MAX,
    scanRadius: SCAN_RADIUS,
    scanCooldown: SCAN_COOLDOWN,
    thrust: SHIP_THRUST,
    mineSeconds: MINE_SECONDS,
    hazardFactor: 1,
  };
}

export function findUpgrade(id) {
  return UPGRADES.find((upgrade) => upgrade.id === id) ?? null;
}

/** Fit one upgrade at the docked station. Returns { ok: true, text } or { ok: false, error }. */
export function buyUpgrade(game, id) {
  const upgrade = findUpgrade(id);
  if (!upgrade) return { ok: false, error: `No such upgrade: ${id}.` };
  if (!game.docked) return { ok: false, error: 'Upgrades are fitted at a station — dock first.' };
  if (game.upgrades.includes(id)) return { ok: false, error: `${upgrade.name} is already fitted.` };
  if (game.credits < upgrade.cost) return { ok: false, error: `${upgrade.name} costs ${upgrade.cost} cr — you have ${game.credits} cr.` };
  game.credits -= upgrade.cost;
  game.upgrades.push(id);
  bump(game, 'upgrade');
  const ship = game.ship;
  const fuelBefore = ship.stats.fuelMax;
  const hullBefore = ship.stats.hullMax;
  upgrade.apply(ship.stats);
  // Bigger tanks and thicker plating arrive full: the new capacity is usable at once.
  ship.fuel += ship.stats.fuelMax - fuelBefore;
  ship.hull += ship.stats.hullMax - hullBefore;
  addLog(game.log, game.elapsed, `Fitted ${upgrade.name} at ${game.docked.name} (−${upgrade.cost} cr). ${upgrade.effect}.`, 'trade');
  game.events.push('upgrade');
  return { ok: true, text: `${upgrade.name} fitted.` };
}
