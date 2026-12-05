// AURELIA DRIFT — the refit list. Sixteen one-time upgrades in two bays: the
// YARD fits the eight that change how the skiff flies and survives, the LAB
// fits the eight that change what she finds, hauls and earns. Stations fit
// them for credits while docked; a fitted upgrade lasts the run. Every rule
// reads its number from `ship.stats`, so an upgrade is one assignment here.
import {
  CARGO_MAX,
  JUMP_FUEL_COST,
  MAX_ACTIVE_CONTRACTS,
  MINE_SECONDS,
  RESERVE_THRUST_FRACTION,
  SAFE_TOUCH_SPEED,
  SCAN_COOLDOWN,
  SCAN_RADIUS,
  SHIP_FUEL_BURN,
  SHIP_FUEL_MAX,
  SHIP_HULL_MAX,
  SHIP_THRUST,
} from './config.js';
import { addLog } from './captain-log.js';
import { bump } from './contracts.js';

export const UPGRADES = [
  { id: 'tanks', bay: 'yard', name: 'Long-Range Tanks', cost: 120, effect: 'Fuel capacity +60%', apply: (s) => { s.fuelMax = SHIP_FUEL_MAX * 1.6; } },
  { id: 'plating', bay: 'yard', name: 'Ablative Plating', cost: 150, effect: 'Hull capacity +50%', apply: (s) => { s.hullMax = SHIP_HULL_MAX * 1.5; } },
  { id: 'engine', bay: 'yard', name: 'Vector Engine', cost: 90, effect: 'Thrust +35%', apply: (s) => { s.thrust = SHIP_THRUST * 1.35; } },
  { id: 'injectors', bay: 'yard', name: 'Lean Injectors', cost: 130, effect: 'Thrust burns 35% less fuel', apply: (s) => { s.fuelBurn = SHIP_FUEL_BURN * 0.65; } },
  { id: 'shield', bay: 'yard', name: 'Storm Shield', cost: 100, effect: 'Belt, squall, star and storm damage halved', apply: (s) => { s.hazardFactor = 0.5; } },
  { id: 'bumpers', bay: 'yard', name: 'Bumper Frame', cost: 80, effect: 'Safe touch speed doubled', apply: (s) => { s.safeTouch = SAFE_TOUCH_SPEED * 2; } },
  { id: 'keel', bay: 'yard', name: 'Gravity Keel', cost: 140, effect: 'Planets and stars pull half as hard', apply: (s) => { s.gravityFactor = 0.5; } },
  { id: 'cells', bay: 'yard', name: 'Reserve Cells', cost: 70, effect: 'Dry-tank reserve thrust tripled', apply: (s) => { s.reserveFraction = RESERVE_THRUST_FRACTION * 3; } },
  { id: 'array', bay: 'lab', name: 'Wide-Band Array', cost: 170, effect: 'Scan radius +45%', apply: (s) => { s.scanRadius = SCAN_RADIUS * 1.45; } },
  { id: 'capacitor', bay: 'lab', name: 'Fast Capacitor', cost: 190, effect: 'Scan recharge 3 s → 1.5 s', apply: (s) => { s.scanCooldown = SCAN_COOLDOWN / 2; } },
  { id: 'racks', bay: 'lab', name: 'Cargo Racks', cost: 110, effect: 'Ore hold 12 → 20', apply: (s) => { s.cargoMax = CARGO_MAX + 8; } },
  { id: 'drill', bay: 'lab', name: 'Laser Drill', cost: 220, effect: 'Mining twice as fast', apply: (s) => { s.mineSeconds = MINE_SECONDS / 2; } },
  { id: 'assay', bay: 'lab', name: 'Assay Bench', cost: 160, effect: 'Ore sells for 25% more', apply: (s) => { s.oreBonus = 1.25; } },
  { id: 'licence', bay: 'lab', name: 'Survey Licence', cost: 150, effect: 'Discoveries pay 50% more', apply: (s) => { s.findBonus = 1.5; } },
  { id: 'tuner', bay: 'lab', name: 'Gate Tuner', cost: 90, effect: 'A jump burns 5% fuel, not 10%', apply: (s) => { s.jumpFuel = JUMP_FUEL_COST / 2; } },
  { id: 'seal', bay: 'lab', name: 'Broker\'s Seal', cost: 60, effect: 'One more contract at a time', apply: (s) => { s.contractSlots += 1; } },
];

/** The stock skiff: every number an upgrade can change, at its factory value. */
export function createShipStats() {
  return {
    fuelMax: SHIP_FUEL_MAX,
    hullMax: SHIP_HULL_MAX,
    thrust: SHIP_THRUST,
    fuelBurn: SHIP_FUEL_BURN,
    hazardFactor: 1,
    safeTouch: SAFE_TOUCH_SPEED,
    gravityFactor: 1,
    reserveFraction: RESERVE_THRUST_FRACTION,
    scanRadius: SCAN_RADIUS,
    scanCooldown: SCAN_COOLDOWN,
    cargoMax: CARGO_MAX,
    mineSeconds: MINE_SECONDS,
    oreBonus: 1,
    findBonus: 1,
    jumpFuel: JUMP_FUEL_COST,
    contractSlots: MAX_ACTIVE_CONTRACTS,
  };
}

export function findUpgrade(id) {
  return UPGRADES.find((upgrade) => upgrade.id === id) ?? null;
}

/** The upgrades one bay fits, in list order. */
export function upgradesInBay(bay) {
  return UPGRADES.filter((upgrade) => upgrade.bay === bay);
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
