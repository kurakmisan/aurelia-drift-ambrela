// AURELIA DRIFT — the flight recorder. It samples where the skiff is twice a
// second and marks each find, dock and jump, so the mission summary can replay
// the whole route on the three sector charts and plot credits against time.
import { RECORDER_INTERVAL, RECORDER_MAX_SAMPLES } from './config.js';

export function createRecorder() {
  return { samples: [], marks: [], nextAt: 0 };
}

/** Take a sample if one is due. `sectorIndex` says which chart the point belongs to. */
export function recordFlight(recorder, elapsed, sectorIndex, ship, credits) {
  if (elapsed < recorder.nextAt || recorder.samples.length >= RECORDER_MAX_SAMPLES) return;
  recorder.nextAt = elapsed + RECORDER_INTERVAL;
  recorder.samples.push({ s: sectorIndex, x: Math.round(ship.x), y: Math.round(ship.y), t: Math.round(elapsed), c: credits });
}

/** Pin an event to the route: kind is 'find', 'dock' or 'jump'. */
export function markFlight(recorder, kind, sectorIndex, ship) {
  recorder.marks.push({ kind, s: sectorIndex, x: Math.round(ship.x), y: Math.round(ship.y), at: recorder.samples.length });
}

/** The samples of one sector split into unbroken legs (a jump ends a leg). */
export function routeLegs(recorder, sectorIndex, upTo) {
  const legs = [];
  let leg = null;
  const limit = Math.min(upTo ?? recorder.samples.length, recorder.samples.length);
  for (let i = 0; i < limit; i += 1) {
    const sample = recorder.samples[i];
    if (sample.s !== sectorIndex) {
      leg = null;
      continue;
    }
    if (!leg) {
      leg = [];
      legs.push(leg);
    }
    leg.push(sample);
  }
  return legs;
}
