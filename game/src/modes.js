// AURELIA DRIFT — the three ways to fly. A mode sets the storm clock and one
// rule of its own: Storm Run pays a bonus on a filed log, Long Haul lets the
// skiff carry two more contracts, Free Drift has no storm and no score.
export const MODES = [
  {
    id: 'storm', name: 'STORM RUN', seconds: 400, filedBonus: 0.5, extraContracts: 0, scored: true,
    text: '6:40 to the storm. Filed log pays +50%.',
  },
  {
    id: 'haul', name: 'LONG HAUL', seconds: 800, filedBonus: 0, extraContracts: 2, scored: true,
    text: '13:20 to the storm. Carry 5 contracts.',
  },
  {
    id: 'drift', name: 'FREE DRIFT', seconds: Infinity, filedBonus: 0, extraContracts: 0, scored: false,
    text: 'No storm, no score. Chart it all.',
  },
];

export function findMode(id) {
  return MODES.find((mode) => mode.id === id) ?? MODES[0];
}
