// Tiny synth for the instrument: generated in the browser, nothing downloaded. Silent until the visitor turns sound on.
let ctx: AudioContext | null = null;
export let soundOn = false;
export function setSound(on: boolean) { soundOn = on; if (on && !ctx) ctx = new AudioContext(); if (on) ctx?.resume(); }
// The left fader is the volume: 0 is silent (sound off).
export let volume = 0;
export function setVolume(v: number) { volume = Math.max(0, Math.min(1, v)); setSound(volume > 0.04); }
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]; // C major pentatonic-ish
export function note(i: number, { len = 0.22, type = 'triangle' as OscillatorType, vol = 0.18, detune = 0 } = {}) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length] * (i >= SCALE.length ? 2 : 1); o.detune.value = detune;
  f.type = 'lowpass'; f.frequency.value = 2400;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (volume || 1) * 1.4, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f).connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
export const tick = () => note(7, { len: 0.05, type: 'square', vol: 0.04 });
export const arpeggio = () => [0, 2, 4, 5, 7].forEach((n, k) => setTimeout(() => note(n, { len: 0.3 }), k * 90));
