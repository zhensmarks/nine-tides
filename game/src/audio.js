// Small WebAudio blips: a card leaving the hand, brass taking a hit, the hull giving way.
// No files, no network — every sound is two oscillators and an envelope.

let context = null;
let muted = false;

function audio() {
  if (muted) return null;
  if (!context) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

function tone({ freq = 220, to = null, type = 'triangle', gain = 0.07, attack = 0.006, hold = 0.08, release = 0.16, delay = 0 }) {
  const ctx = audio();
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), at + hold + release);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + attack);
  amp.gain.setValueAtTime(gain, at + attack + hold);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + attack + hold + release + 0.02);
}

function noise({ seconds = 0.22, gain = 0.05, delay = 0 }) {
  const ctx = audio();
  if (!ctx) return;
  const frames = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(ctx.currentTime + delay);
}

export const sfx = {
  deal() {
    noise({ seconds: 0.12, gain: 0.035 });
    tone({ freq: 320, to: 240, type: 'sine', gain: 0.03, hold: 0.02, release: 0.09 });
  },
  play() {
    tone({ freq: 180, to: 120, type: 'square', gain: 0.035, hold: 0.03, release: 0.1 });
    noise({ seconds: 0.09, gain: 0.03 });
  },
  good() {
    tone({ freq: 392, type: 'triangle', gain: 0.06, hold: 0.06, release: 0.18 });
    tone({ freq: 587, type: 'triangle', gain: 0.05, hold: 0.05, release: 0.22, delay: 0.07 });
  },
  bad() {
    tone({ freq: 196, to: 110, type: 'sawtooth', gain: 0.05, hold: 0.05, release: 0.24 });
    noise({ seconds: 0.3, gain: 0.05, delay: 0.02 });
  },
  win() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      tone({ freq, type: 'triangle', gain: 0.055, hold: 0.07, release: 0.28, delay: i * 0.11 });
    });
  },
  loss() {
    [392, 330, 262, 196].forEach((freq, i) => {
      tone({ freq, type: 'sine', gain: 0.055, hold: 0.08, release: 0.3, delay: i * 0.13 });
    });
  },
  mute(on) {
    muted = on;
  },
  get muted() {
    return muted;
  },
};
