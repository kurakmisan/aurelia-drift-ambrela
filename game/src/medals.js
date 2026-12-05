// AURELIA DRIFT — medals. Ten marks a run can earn, judged from the finished
// game's own numbers when the summary opens. Earned medals are remembered
// between runs (main.js keeps the list in localStorage).
export const MEDALS = [
  { id: 'cartographer', name: 'Cartographer', text: 'Enter all 3 sectors', test: (g) => g.sectors.every((s) => s.visited) },
  { id: 'hunter', name: 'Signal Hunter', text: 'Find 12 anomalies', test: (g) => g.discoveries >= 12 },
  { id: 'complete', name: 'Nothing Hidden', text: 'Find all 24 anomalies', test: (g) => g.discoveries >= 24 },
  { id: 'prospector', name: 'Prospector', text: 'Sell 30 ore', test: (g) => g.oreSold >= 30 },
  { id: 'tycoon', name: 'Tycoon', text: 'Bank 1,000 credits', test: (g) => g.credits >= 1000 },
  { id: 'contractor', name: 'Contractor', text: 'Finish 6 contracts', test: (g) => g.contracts.done.length >= 6 },
  { id: 'refit', name: 'Yard Favourite', text: 'Fit 5 upgrades', test: (g) => g.upgrades.length >= 5 },
  { id: 'deep', name: 'Deep Diver', text: 'Dock at Lantern Hold', test: (g) => (g.counters['dock:lantern-hold'] ?? 0) > 0 },
  { id: 'clean', name: 'Clean Hull', text: '2+ jumps, hull above 90%', test: (g) => g.jumps >= 2 && g.ship.hull / g.ship.stats.hullMax >= 0.9 },
  { id: 'home', name: 'Home Before the Storm', text: 'File the log', test: (g) => g.endReason === 'filed' },
];

/** Ids of the medals this finished run earned, in list order. */
export function earnedMedals(game) {
  return MEDALS.filter((medal) => medal.test(game)).map((medal) => medal.id);
}
