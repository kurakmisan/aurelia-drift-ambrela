// AURELIA DRIFT — the three ways to fly. Each mode is only a storm clock: how
// long before the solar storm ends the run, or no storm at all.
export const MODES = [
  { id: 'storm', name: 'STORM RUN', seconds: 400, text: '6:40 before the solar storm. The scored run.' },
  { id: 'haul', name: 'LONG HAUL', seconds: 800, text: '13:20 — time to work all three sectors.' },
  { id: 'drift', name: 'FREE DRIFT', seconds: Infinity, text: 'No storm. Explore until you file the log.' },
];

export function findMode(id) {
  return MODES.find((mode) => mode.id === id) ?? MODES[0];
}
