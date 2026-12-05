// AURELIA DRIFT — medals. Twelve marks a run can earn, judged from the finished
// game's own numbers when the summary opens. Earned medals are remembered
// between runs (main.js keeps the list in localStorage).
export const MEDALS = [
  { id: 'cartographer', name: 'Cartographer', text: 'Enter all 5 sectors', short: 'All 5 sectors', test: (g) => g.sectors.every((s) => s.visited) },
  { id: 'hunter', name: 'Signal Hunter', text: 'Find 12 anomalies', short: '12 finds', test: (g) => g.discoveries >= 12 },
  { id: 'complete', name: 'Nothing Hidden', text: 'Find 30 anomalies', short: '30 finds', test: (g) => g.discoveries >= 30 },
  { id: 'prospector', name: 'Prospector', text: 'Sell 30 ore', short: 'Sell 30 ore', test: (g) => g.oreSold >= 30 },
  { id: 'tycoon', name: 'Tycoon', text: 'Bank 1,000 credits', short: 'Bank 1,000 cr', test: (g) => g.banked >= 1000 },
  { id: 'contractor', name: 'Contractor', text: 'Finish 6 contracts', short: '6 contracts', test: (g) => g.contracts.done.length >= 6 },
  { id: 'refit', name: 'Yard Favourite', text: 'Fit 5 upgrades', short: '5 upgrades', test: (g) => g.upgrades.length >= 5 },
  { id: 'deep', name: 'Deep Diver', text: 'Dock at Lantern Hold', short: 'Lantern Hold', test: (g) => (g.counters['dock:lantern-hold'] ?? 0) > 0 },
  { id: 'clean', name: 'Clean Hull', text: '2+ jumps, file hull above 90%', short: 'Hull 90% home', test: (g) => g.jumps >= 2 && g.ship.hull / g.ship.stats.hullMax >= 0.9 },
  { id: 'jammer', name: 'Static', text: 'Jam the Magpie 3 times', short: 'Jam Magpie ×3', test: (g) => g.rival.jams >= 3 },
  { id: 'outpaced', name: 'First Finder', text: '8+ finds, beat the Magpie', short: 'Beat Magpie 8+', test: (g) => g.discoveries >= 8 && g.discoveries > g.rival.claims },
  { id: 'home', name: 'Home Safe', text: 'File the log', short: 'File the log', test: (g) => g.endReason === 'filed' },
];

/** Ids of the medals this finished run earned, in list order. */
export function earnedMedals(game) {
  return MEDALS.filter((medal) => medal.test(game)).map((medal) => medal.id);
}
