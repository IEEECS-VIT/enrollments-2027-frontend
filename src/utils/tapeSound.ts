/**
 * Cassette sounds made with the Web Audio API: the clunk of a tape seating,
 * the click of a key and the whirr of fast-forward.
 *
 * They follow the site's sound switch: nothing plays until the visitor has
 * turned sound on (which unlocks the shared paper-sound engine).
 */
import { getPaperSound } from "@/utils/paperSound";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!getPaperSound().isUnlocked()) return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== "running") void ctx.resume();
  return ctx;
}

function burst(c: AudioContext, at: number, duration: number, type: BiquadFilterType, hz: number, peak: number) {
  if (!noise) return;
  const src = c.createBufferSource();
  src.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hz;
  const gain = c.createGain();
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(at, Math.random() * 0.5, duration + 0.02);
}

function thump(c: AudioContext, at: number, hz: number, peak: number, duration: number) {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(hz * 0.5, at + duration);
  const gain = c.createGain();
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export const tapeSound = {
  /** A key being pressed. */
  click() {
    const c = context();
    if (!c) return;
    burst(c, c.currentTime, 0.03, "highpass", 2500, 0.18);
  },
  /** Tape dropping in and the door snapping shut. */
  clunk() {
    const c = context();
    if (!c) return;
    const t = c.currentTime;
    burst(c, t, 0.05, "bandpass", 1800, 0.25);
    thump(c, t + 0.01, 120, 0.35, 0.12);
    burst(c, t + 0.16, 0.04, "highpass", 2200, 0.2);
  },
  /** Spring of the eject. */
  eject() {
    const c = context();
    if (!c) return;
    const t = c.currentTime;
    burst(c, t, 0.04, "highpass", 2000, 0.22);
    thump(c, t + 0.02, 220, 0.18, 0.09);
  },
  /** Motor spinning up: fast-forward or rewind. */
  whirr(reverse = false) {
    const c = context();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(reverse ? 420 : 160, t);
    osc.frequency.exponentialRampToValueAtTime(reverse ? 160 : 420, t + 0.35);
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(filter).connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.42);
  },
};
