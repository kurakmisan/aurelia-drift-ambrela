// AURELIA DRIFT — the debrief. When a run ends, this reads the finished game's
// own numbers and says, in plain lines, why it ended the way it did and what
// was left on the table: sectors never entered, anomalies still hidden, ore
// still in the hold, hull lost to rocks and belts, fuel lost to squalls,
// contracts left open. Each line carries a tone the summary colours by.
import { CONTRACTS, findContract } from './contracts.js';
import { UPGRADES } from './upgrades.js';

function endLine(game) {
  if (game.endReason === 'lost') {
    const { strikes, belts } = game.losses;
    const worst = belts > strikes ? `radiation belts took ${Math.round(belts)} hull` : `rocks, planets and the star took ${Math.round(strikes)} hull`;
    if (game.losses.storm > Math.max(strikes, belts)) return { tone: 'bad', text: `Skiff lost behind the storm front: it burned ${Math.round(game.losses.storm)} hull and cost ${game.credits - game.banked} cr. Stay west of the wall.` };
    return { tone: 'bad', text: `Skiff lost: ${worst}. Repair at any station (15 cr a plate) or fit Ablative Plating.` };
  }
  if (game.endReason === 'filed') {
    const spare = Number.isFinite(game.timeLeft) ? `${Math.round(game.timeLeft)} s of clock unused` : 'no storm to beat';
    return { tone: 'good', text: `Filed by choice with ${spare}.` };
  }
  return { tone: 'bad', text: `Storm caught you unfiled: ${game.credits - game.banked} cr of the purse lost. File at Port Aurelia to bank it all.` };
}

function sectorLines(game) {
  const lines = [];
  for (const sector of game.sectors) {
    const hidden = sector.anomalies.filter((a) => !a.discovered && !a.claimed).length;
    if (!sector.visited) lines.push({ tone: 'warn', text: `${sector.name} never entered: 8 anomalies and its contract board untouched. Take a jump gate.` });
    else if (hidden > 0) lines.push({ tone: 'info', text: `${sector.name}: ${hidden} of 8 anomalies still hidden. Relay stations and beacons mark the next one.` });
    else lines.push({ tone: 'good', text: `${sector.name}: fully surveyed, 8 of 8.` });
  }
  return lines;
}

function lossLines(game) {
  const lines = [];
  const { strikes, belts, squalls } = game.losses;
  if (strikes >= 1 || belts >= 1) lines.push({ tone: 'warn', text: `Hull lost: ${Math.round(strikes)} to strikes and star heat, ${Math.round(belts)} to radiation belts.` });
  if (game.losses.storm >= 1 && game.endReason !== 'lost') lines.push({ tone: 'warn', text: `The storm front burned ${Math.round(game.losses.storm)} hull. The wall sweeps east to west: work the far side first.` });
  if (squalls >= 1) lines.push({ tone: 'warn', text: `Ion squalls bled ${Math.round(squalls)} fuel. They drift: check the chart (C) before crossing.` });
  if (game.losses.lampreys >= 1) lines.push({ tone: 'warn', text: `Lamprey drones drank ${Math.round(game.losses.lampreys)} fuel. A scan ping shakes one off and stuns the rest.` });
  if (game.ship.ore > 0) lines.push({ tone: 'bad', text: `${game.ship.ore} ore unsold in the hold — worth up to ${game.ship.ore * 20} cr at Lantern Hold.` });
  return lines;
}

function workLines(game) {
  const lines = [];
  for (const active of game.contracts.active) {
    const contract = findContract(active.id);
    lines.push({ tone: 'warn', text: `Contract left open: ${contract.title} (${contract.reward} cr). ${contract.text}` });
  }
  const unsigned = CONTRACTS.length - game.contracts.done.length - game.contracts.active.length;
  if (unsigned > 0) lines.push({ tone: 'info', text: `${unsigned} contracts never signed. Every station posts its own board.` });
  const cheapest = UPGRADES.filter((u) => !game.upgrades.includes(u.id)).sort((a, b) => a.cost - b.cost)[0];
  if (cheapest && game.credits >= cheapest.cost) lines.push({ tone: 'info', text: `${game.credits} cr banked unspent: ${cheapest.name} (${cheapest.cost} cr) was affordable.` });
  return lines;
}

function rivalDebrief(game) {
  const { claims, jams } = game.rival;
  if (game.discoveries > claims) return { tone: 'good', text: `You out-surveyed the Magpie ${game.discoveries} finds to ${claims}, jamming her ${jams === 1 ? 'once' : `${jams} times`}.` };
  return { tone: 'warn', text: `The Magpie claimed ${claims} ${claims === 1 ? 'signal' : 'signals'} to your ${game.discoveries}. A scan ping that reaches her jams her for 15 s.` };
}

/** The debrief of a finished run: [{ tone: 'good' | 'info' | 'warn' | 'bad', text }]. */
export function analyseRun(game) {
  return [endLine(game), rivalDebrief(game), ...lossLines(game), ...sectorLines(game), ...workLines(game)];
}
