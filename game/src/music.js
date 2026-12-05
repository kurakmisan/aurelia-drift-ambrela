// AURELIA DRIFT — the score. A slow drone and a wandering five-note figure,
// synthesised at run time from the game's own WebAudio context: no audio file,
// no network. The figure is the Reach's own motif (D minor pentatonic, low and
// sparse), written for this game. It starts with the first run and M mutes it
// with everything else, since it plays through the same master gain.
const MOTIF_HZ = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66];
const MOTIF_ORDER = [0, 2, 4, 3, 1, 5, 2, 0, 3, 4, 1, 2];
const NOTE_SECONDS = 2.4;

function startDrone(ctx, output) {
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  gain.connect(output);
  for (const freq of [73.42, 73.9, 110.0]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
  }
}

function playMotifNote(ctx, output, freq) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.5);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + NOTE_SECONDS * 1.6);
  osc.connect(gain);
  gain.connect(output);
  osc.start(now);
  osc.stop(now + NOTE_SECONDS * 1.7);
}

/** Start the score on `ctx`, playing into `output`. Returns { stop }. */
export function startScore(ctx, output) {
  let step = 0;
  let timer = null;
  try {
    startDrone(ctx, output);
    timer = setInterval(() => {
      if (ctx.state !== 'running') return;
      try {
        playMotifNote(ctx, output, MOTIF_HZ[MOTIF_ORDER[step % MOTIF_ORDER.length]]);
      } catch {
        // Music is garnish; a failed note never breaks the game.
      }
      step += 1;
    }, NOTE_SECONDS * 1000);
  } catch {
    // No score on this browser; the game plays on.
  }
  return {
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
  };
}
