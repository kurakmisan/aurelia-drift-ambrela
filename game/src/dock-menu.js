// AURELIA DRIFT — what a docked ship can do. The dock panel has four tabs:
// TRADE (sell, refuel, repair, file the log), CONTRACTS (the station's board
// and the jobs already signed), YARD and LAB (eight upgrades each). This file turns
// the game state into the rows of the open tab; the renderer draws them and
// the main loop sends a chosen row's action to the simulation.
import { contractProgress, contractSlots, contractsOffered, findContract } from './contracts.js';
import { EMERGENCY_FUEL } from './config.js';
import { findMode } from './modes.js';
import { orePayout, refuelCost, repairCost } from './mining.js';
import { upgradesInBay } from './upgrades.js';

export const DOCK_TABS = [
  { id: 'trade', name: 'TRADE' },
  { id: 'contracts', name: 'CONTRACTS' },
  { id: 'yard', name: 'YARD' },
  { id: 'lab', name: 'LAB' },
];

function fileDetail(game) {
  const bonus = findMode(game.mode).filedBonus;
  return bonus > 0 ? `bank ${Math.round(game.credits * (1 + bonus))} cr` : `bank ${game.credits} cr`;
}

function tradeRows(game) {
  const ship = game.ship;
  const station = game.docked;
  const fuel = refuelCost(ship);
  const hull = repairCost(ship);
  const ration = game.credits < fuel && ship.fuel < EMERGENCY_FUEL;
  const rows = [
    { label: `SELL ${ship.ore} ORE`, detail: `+${orePayout(ship, station)} cr`, action: 'sell', enabled: ship.ore > 0 },
    {
      label: 'REFUEL',
      detail: ration ? 'free ration' : `${fuel} cr`,
      action: 'refuel',
      enabled: ship.fuel < ship.stats.fuelMax && (game.credits >= fuel || ration),
    },
    { label: 'REPAIR HULL', detail: `${hull} cr`, action: 'repair', enabled: ship.hull < ship.stats.hullMax && game.credits >= hull },
  ];
  if (station.id === 'port-aurelia') {
    rows.push({ label: 'FILE THE LOG', detail: fileDetail(game), action: 'file', enabled: true });
  }
  return rows;
}

function contractRows(game) {
  const rows = [];
  const full = game.contracts.active.length >= contractSlots(game);
  for (const contract of contractsOffered(game, game.docked)) {
    rows.push({ label: contract.title, detail: `${contract.reward} cr`, note: contract.text, action: `accept:${contract.id}`, enabled: !full });
  }
  for (const active of game.contracts.active) {
    const contract = findContract(active.id);
    const progress = contractProgress(game, active);
    rows.push({ label: contract.title, detail: `${progress.have}/${progress.need}`, note: contract.text, action: null, enabled: false, signed: true, pending: true });
  }
  return rows;
}

function bayRows(game, bay) {
  return upgradesInBay(bay).map((upgrade) => {
    const fitted = game.upgrades.includes(upgrade.id);
    return {
      label: upgrade.name,
      detail: fitted ? 'FITTED' : `${upgrade.cost} cr`,
      note: upgrade.effect,
      action: fitted ? null : `buy:${upgrade.id}`,
      enabled: !fitted && game.credits >= upgrade.cost,
      signed: fitted,
    };
  });
}

/** Rows of one dock tab: { label, detail, note?, action, enabled, signed? }. */
export function dockRows(game, tab) {
  if (!game.docked) return [];
  if (tab === 'contracts') return contractRows(game);
  if (tab === 'yard' || tab === 'lab') return bayRows(game, tab);
  return tradeRows(game);
}

/** The tab after `tab`, wrapping round. */
export function nextDockTab(tab) {
  const index = DOCK_TABS.findIndex((t) => t.id === tab);
  return DOCK_TABS[(index + 1) % DOCK_TABS.length].id;
}
