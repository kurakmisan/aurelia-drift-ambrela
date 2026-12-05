// AURELIA DRIFT — the contract board. Twenty jobs posted across the seven
// stations: surveys, ore runs, fly-bys, couriers and refits. A docked ship can
// hold three at a time. Progress counts only what happens after signing, read
// from the run's counters, and a finished contract pays the moment it is done.
import { addLog } from './captain-log.js';

// goal.keys: every listed counter must rise by goal.need after signing.
export const CONTRACTS = [
  { id: 'first-light', at: 'port-aurelia', title: 'First Light', text: 'Discover 2 anomalies, anywhere.', reward: 40, goal: { keys: ['find'], need: 2 } },
  { id: 'ore-run', at: 'port-aurelia', title: 'Home Ore Run', text: 'Sell 6 ore at Port Aurelia.', reward: 45, goal: { keys: ['sell@port-aurelia'], need: 6 } },
  { id: 'grand-tour', at: 'port-aurelia', title: 'Grand Tour', text: 'Fly by Thalassa, Kestrel Ring and Nix.', reward: 60, goal: { keys: ['flyby:thalassa', 'flyby:kestrel', 'flyby:nix'], need: 1 } },
  { id: 'shakedown', at: 'port-aurelia', title: 'Gate Shakedown', text: 'Jump through any gate.', reward: 50, goal: { keys: ['jump'], need: 1 } },
  { id: 'reach-survey', at: 'relay-k7', title: 'Reach Survey', text: 'Discover 5 anomalies in Vermilion Reach.', reward: 90, goal: { keys: ['find@vermilion'], need: 5 } },
  { id: 'courier-glass', at: 'relay-k7', title: 'Courier to Glasswater', text: 'Dock at Glasswater Dock in Cobalt Shoals.', reward: 80, goal: { keys: ['dock:glasswater'], need: 1 } },
  { id: 'relay-ore', at: 'relay-k7', title: 'Relay Stockpile', text: 'Sell 8 ore at Relay K-7.', reward: 70, goal: { keys: ['sell@relay-k7'], need: 8 } },
  { id: 'shoals-survey', at: 'glasswater', title: 'Shoals Survey', text: 'Discover 5 anomalies in Cobalt Shoals.', reward: 110, goal: { keys: ['find@cobalt'], need: 5 } },
  { id: 'refit', at: 'glasswater', title: 'Yard Trials', text: 'Fit 3 upgrades.', reward: 80, goal: { keys: ['upgrade'], need: 3 } },
  { id: 'ice-haul', at: 'glasswater', title: 'Ice Haul', text: 'Mine 8 ore in Cobalt Shoals.', reward: 85, goal: { keys: ['mine@cobalt'], need: 8 } },
  { id: 'moon-watch', at: 'glasswater', title: 'Moon Watch', text: 'Fly by Halvard and Lowtide.', reward: 70, goal: { keys: ['flyby:halvard', 'flyby:lowtide'], need: 1 } },
  { id: 'dark-run', at: 'buoy-12', title: 'Dark Run', text: 'Dock at Lantern Hold in Umbral Deep.', reward: 120, goal: { keys: ['dock:lantern-hold'], need: 1 } },
  { id: 'signal-chain', at: 'buoy-12', title: 'Signal Chain', text: 'Discover 10 anomalies, anywhere.', reward: 150, goal: { keys: ['find'], need: 10 } },
  { id: 'umbral-survey', at: 'lantern-hold', title: 'Umbral Survey', text: 'Discover 5 anomalies in Umbral Deep.', reward: 160, goal: { keys: ['find@umbral'], need: 5 } },
  { id: 'sable-ore', at: 'lantern-hold', title: 'Deep Ore', text: 'Sell 10 ore at Lantern Hold.', reward: 140, goal: { keys: ['sell@lantern-hold'], need: 10 } },
  { id: 'verge-survey', at: 'kiln-yard', title: 'Verge Survey', text: 'Discover 5 anomalies in Saffron Verge.', reward: 170, goal: { keys: ['find@saffron'], need: 5 } },
  { id: 'kiln-ore', at: 'kiln-yard', title: 'Feed the Kilns', text: 'Sell 8 ore at Kiln Yard.', reward: 130, goal: { keys: ['sell@kiln-yard'], need: 8 } },
  { id: 'lattice-survey', at: 'quiet-anchor', title: 'Lattice Survey', text: 'Discover 5 anomalies in Pale Lattice.', reward: 190, goal: { keys: ['find@lattice'], need: 5 } },
  { id: 'jam-magpie', at: 'quiet-anchor', title: 'Clip Her Wings', text: 'Jam the Magpie with a scan, twice.', reward: 100, goal: { keys: ['jam'], need: 2 } },
  { id: 'report-home', at: 'lantern-hold', title: 'The Report Home', text: 'Carry the Deep\u2019s report to Port Aurelia: dock there.', reward: 180, goal: { keys: ['dock:port-aurelia'], need: 1 } },
];

/** Add to one of the run's counters; contracts and medals read them. */
export function bump(game, key, amount) {
  game.counters[key] = (game.counters[key] ?? 0) + (amount ?? 1);
}

export function findContract(id) {
  return CONTRACTS.find((contract) => contract.id === id) ?? null;
}

/** Contracts a station posts that are neither signed nor done, in board order. */
export function contractsOffered(game, station) {
  return CONTRACTS.filter((c) => c.at === station.id && !game.contracts.done.includes(c.id) && !game.contracts.active.some((a) => a.id === c.id));
}

/** Progress of one signed contract as { have, need }, summed over its counters. */
export function contractProgress(game, active) {
  const contract = findContract(active.id);
  let have = 0;
  for (const key of contract.goal.keys) {
    const gained = (game.counters[key] ?? 0) - (active.base[key] ?? 0);
    have += Math.min(contract.goal.need, gained);
  }
  return { have, need: contract.goal.need * contract.goal.keys.length };
}

/** How many contracts the skiff may carry at once: her stats plus the mode's allowance. */
export function contractSlots(game) {
  return game.ship.stats.contractSlots + game.extraContracts;
}

/** Sign a contract at the docked station. Returns { ok: true, text } or { ok: false, error }. */
export function acceptContract(game, id) {
  const contract = findContract(id);
  if (!contract) return { ok: false, error: `No such contract: ${id}.` };
  if (!game.docked || game.docked.id !== contract.at) return { ok: false, error: 'That contract is posted at another station.' };
  if (game.contracts.done.includes(id)) return { ok: false, error: `${contract.title} is already complete.` };
  if (game.contracts.active.some((a) => a.id === id)) return { ok: false, error: `${contract.title} is already signed.` };
  const slots = contractSlots(game);
  if (game.contracts.active.length >= slots) return { ok: false, error: `Only ${slots} contracts at a time — finish one first.` };
  const base = {};
  for (const key of contract.goal.keys) base[key] = game.counters[key] ?? 0;
  game.contracts.active.push({ id, base });
  addLog(game.log, game.elapsed, `Signed contract: ${contract.title}. ${contract.text} Pays ${contract.reward} cr.`, 'info');
  game.events.push('contract-signed');
  return { ok: true, text: `Signed: ${contract.title}.` };
}

/** Pay every signed contract whose goal is met. Called once per step. */
export function settleContracts(game) {
  for (const active of [...game.contracts.active]) {
    const progress = contractProgress(game, active);
    if (progress.have < progress.need) continue;
    const contract = findContract(active.id);
    game.contracts.active = game.contracts.active.filter((a) => a.id !== active.id);
    game.contracts.done.push(active.id);
    game.credits += contract.reward;
    addLog(game.log, game.elapsed, `Contract complete: ${contract.title} (+${contract.reward} cr).`, 'trade');
    game.events.push(`contract-done:${contract.title}`);
  }
}
