// Original WebAudio sounds: little oscillator chimes for pickups, deliveries
// and coins, a soft putter for the trike, and a gentle harbour ambience of
// slow sine swells. Nothing is loaded; every note is synthesised here.

let context = null;
let master = null;
let muted = false;
let trikeNodes = null;

export function isMuted() {
  return muted;
}

/** Browsers only allow sound after a gesture, so this runs on first input. */
export function wakeAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(context.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, start, length, type = 'sine', volume = 0.16, slideTo = null) {
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  const t0 = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function playCoin() {
  tone(1180, 0, 0.14, 'triangle', 0.12);
  tone(1560, 0.07, 0.2, 'triangle', 0.1);
}

export function playHerb() {
  tone(660, 0, 0.25, 'sine', 0.12, 990);
}

export function playPickup() {
  tone(523, 0, 0.16, 'triangle', 0.14);
  tone(784, 0.1, 0.24, 'triangle', 0.14);
}

export function playDeliver() {
  // A small harbour-bell arpeggio: C E G C.
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.11, 0.5, 'triangle', 0.15));
  tone(262, 0, 0.7, 'sine', 0.1);
}

export function playFanfare() {
  [392, 523, 659, 784, 1046, 784, 1046].forEach((freq, i) => tone(freq, i * 0.16, 0.6, 'triangle', 0.16));
  tone(131, 0, 1.6, 'sine', 0.12);
  tone(196, 0.32, 1.3, 'sine', 0.1);
}

export function playClick() {
  tone(880, 0, 0.07, 'square', 0.05);
}

export function playMount() {
  tone(196, 0, 0.3, 'sawtooth', 0.05, 294);
  tone(98, 0, 0.35, 'square', 0.04, 147);
}

/** The trike's puttering engine, pitched by speed; started and stopped by main. */
export function setTrikeEngine(running, speedRatio) {
  if (!context) return;
  if (running && !trikeNodes) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    gain.gain.value = 0.028;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(master);
    osc.start();
    trikeNodes = { osc, gain };
  }
  if (trikeNodes) {
    if (running) {
      trikeNodes.osc.frequency.setTargetAtTime(62 + speedRatio * 95, context.currentTime, 0.08);
      trikeNodes.gain.gain.setTargetAtTime(0.02 + speedRatio * 0.035, context.currentTime, 0.08);
    } else {
      const { osc, gain } = trikeNodes;
      gain.gain.setTargetAtTime(0, context.currentTime, 0.06);
      window.setTimeout(() => osc.stop(), 260);
      trikeNodes = null;
    }
  }
}

function startAmbience() {
  // Slow overlapping sine swells a fifth apart, like wind over harbour water.
  const notes = [196, 294, 392, 294];
  let index = 0;
  const swell = () => {
    if (!context) return;
    tone(notes[index % notes.length], 0, 4.6, 'sine', 0.022);
    index += 1;
    window.setTimeout(swell, 2300);
  };
  swell();
}
