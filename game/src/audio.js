// AURELIA DRIFT — synthesised sound. Every effect is built from oscillators and
// a noise buffer at run time, and the score (music.js) the same way; there are
// no audio files, no network, nothing to load. The context only starts after
// the player's first gesture, as browsers require, and M silences everything.
import { startScore } from './music.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustNodes = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      startScore(ctx, master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.05);
    } catch {
      // Sound is garnish; a failure here never breaks the game.
    }
  }

  function noiseBurst(dur, filterFreq, gainValue) {
    if (!ctx || muted) return;
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.value = gainValue;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
    } catch {
      // Sound is garnish; a failure here never breaks the game.
    }
  }

  return {
    ensure,
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = value ? 0 : 0.5;
      if (value) this.setThrust(false);
    },
    isMuted() {
      return muted;
    },
    setThrust(on) {
      if (!ctx || muted) {
        if (thrustNodes) {
          try { thrustNodes.source.stop(); } catch { /* already stopped */ }
          thrustNodes = null;
        }
        return;
      }
      if (on && !thrustNodes) {
        try {
          const length = ctx.sampleRate;
          const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 320;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.12);
          source.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          source.start();
          thrustNodes = { source, gain };
        } catch {
          thrustNodes = null;
        }
      } else if (!on && thrustNodes) {
        const nodes = thrustNodes;
        thrustNodes = null;
        try {
          nodes.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
          nodes.source.stop(ctx.currentTime + 0.2);
        } catch {
          // Already stopped.
        }
      }
    },
    ping() {
      tone(880, 0.7, 'sine', 0.16, 220);
      tone(1320, 0.4, 'sine', 0.07, 660);
    },
    chime() {
      tone(523, 0.18, 'triangle', 0.14);
      setTimeout(() => tone(659, 0.18, 'triangle', 0.14), 90);
      setTimeout(() => tone(784, 0.35, 'triangle', 0.16), 180);
    },
    clank() {
      noiseBurst(0.09, 2400, 0.2);
      tone(190, 0.1, 'square', 0.08, 120);
    },
    dock() {
      tone(220, 0.25, 'sine', 0.16, 110);
      noiseBurst(0.12, 900, 0.14);
    },
    coin() {
      tone(988, 0.12, 'triangle', 0.12);
      setTimeout(() => tone(1319, 0.2, 'triangle', 0.12), 80);
    },
    error() {
      tone(160, 0.18, 'square', 0.1, 110);
    },
    alarm() {
      tone(440, 0.22, 'sawtooth', 0.07, 330);
      setTimeout(() => tone(440, 0.22, 'sawtooth', 0.07, 330), 260);
    },
    jump() {
      tone(180, 0.6, 'sine', 0.14, 1400);
      noiseBurst(0.5, 2400, 0.1);
    },
    click() {
      tone(660, 0.05, 'square', 0.06);
    },
  };
}
