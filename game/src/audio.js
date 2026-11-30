// Synthesised sound with the Web Audio API: no audio files, no network, no assets. Each effect is a
// short oscillator or noise burst with an envelope. The context is created on the first real key
// press, so screenshot mode stays silent and never has to construct one.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (context === null) {
      const Constructor = window.AudioContext || window.webkitAudioContext;
      if (Constructor === undefined) return null;
      try {
        context = new Constructor();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, endFreq, duration, type, gain, delay = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const amplifier = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    amplifier.gain.setValueAtTime(0.0001, start);
    amplifier.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    amplifier.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(amplifier).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(duration, gain, cutoff, delay = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amplifier = ctx.createGain();
    amplifier.gain.setValueAtTime(gain, start);
    amplifier.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(amplifier).connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    hit(power) {
      if (power === 'light') {
        tone(190, 90, 0.11, 'square', 0.10);
        noise(0.08, 0.10, 2400);
      } else {
        tone(150, 46, power === 'special' ? 0.34 : 0.22, 'sawtooth', 0.17);
        tone(280, 120, 0.12, 'square', 0.07);
        noise(0.18, 0.18, 1500);
      }
    },
    block() {
      tone(940, 380, 0.13, 'triangle', 0.10);
      noise(0.07, 0.07, 4200);
    },
    whiff() {
      noise(0.09, 0.035, 900);
    },
    jump() {
      tone(260, 510, 0.13, 'sine', 0.07);
    },
    dash() {
      noise(0.13, 0.07, 1800);
    },
    bell() {
      tone(660, 640, 0.55, 'sine', 0.12);
      tone(990, 960, 0.42, 'sine', 0.06, 0.02);
    },
    cast() {
      tone(780, 280, 0.22, 'triangle', 0.10);
      noise(0.12, 0.06, 3000);
    },
    rise() {
      tone(210, 820, 0.24, 'sawtooth', 0.09);
    },
    ko() {
      tone(130, 38, 0.46, 'sawtooth', 0.20);
      noise(0.32, 0.16, 1100);
      tone(520, 480, 0.6, 'sine', 0.08, 0.06);
    },
    menu() {
      tone(520, 660, 0.09, 'sine', 0.07);
    },
    empty() {
      tone(150, 120, 0.06, 'square', 0.04);
    },
    toggle() {
      return muted ? 'MUTED' : 'SOUND ON';
    },
    get muted() {
      return muted;
    },
    set muted(value) {
      muted = Boolean(value);
    },
  };
}
