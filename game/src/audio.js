// Procedural sound: a handful of short oscillator blips, no audio files, no
// network. The context is created on the first user gesture; everything is
// guarded, so a browser without audio just plays silent.

export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) {
        enabled = false;
        return null;
      }
      context = new Ctor();
    } catch {
      enabled = false;
      return null;
    }
    return context;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    /** Call from a user gesture so the browser allows sound. */
    unlock() {
      ensure();
    },
    scanTick() {
      blip(880, 0.07, 'sine', 0.05);
    },
    surveyed() {
      blip(523, 0.12, 'sine', 0.09);
      setTimeout(() => blip(784, 0.18, 'sine', 0.09), 110);
    },
    harvest() {
      blip(392, 0.06, 'triangle', 0.05);
    },
    hit() {
      blip(140, 0.25, 'sawtooth', 0.12, 60);
    },
    dock() {
      blip(330, 0.1, 'sine', 0.08);
      setTimeout(() => blip(440, 0.14, 'sine', 0.08), 100);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'sine', 0.09), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'triangle', 0.08), i * 140));
    },
  };
}
