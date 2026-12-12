/**
 * Paper sounds made with the Web Audio API, so no audio files are needed.
 *
 * Browsers only allow audio after a click, tap or key press, so call
 * `unlock()` from one of those; until then every sound is silently skipped.
 */
export interface PaperSound {
  unlock: () => void;
  /** A short flick, like one file passing another. */
  flick: (delaySeconds?: number) => void;
  /** A longer swoosh, like a file being pulled out. */
  open: () => void;
}

type AudioContextConstructor = typeof AudioContext;

export function createPaperSound(): PaperSound {
  let ctx: AudioContext | null = null;
  let noise: AudioBuffer | null = null;

  const ready = () => ctx !== null && noise !== null && ctx.state === "running";

  // White noise, reused by every sound.
  const makeNoise = (context: AudioContext) => {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  };

  // A burst of filtered noise; the filter sweep gives it a papery rasp.
  const burst = (
    at: number,
    duration: number,
    fromHz: number,
    toHz: number,
    peak: number,
  ) => {
    if (!ctx || !noise) return;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = 0.8 + Math.random() * 0.4;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(fromHz, at);
    filter.frequency.exponentialRampToValueAtTime(toHz, at + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(at, Math.random() * 0.5, duration + 0.05);
  };

  // A soft low knock, like a file settling against the next one.
  const thump = (at: number) => {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(140, at);
    osc.frequency.exponentialRampToValueAtTime(60, at + 0.06);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.08);
  };

  return {
    unlock() {
      if (typeof window === "undefined") return;
      if (!ctx) {
        const Ctor: AudioContextConstructor | undefined =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: AudioContextConstructor })
            .webkitAudioContext;
        if (!Ctor) return;
        ctx = new Ctor();
        noise = makeNoise(ctx);
      }
      if (ctx.state === "suspended") void ctx.resume();
    },

    flick(delaySeconds = 0) {
      if (!ready() || !ctx) return;
      const at = ctx.currentTime + delaySeconds;
      const pitch = 0.85 + Math.random() * 0.3;
      burst(at, 0.11, 3200 * pitch, 1400 * pitch, 0.35);
      thump(at + 0.05);
    },

    open() {
      if (!ready() || !ctx) return;
      const at = ctx.currentTime;
      burst(at, 0.38, 700, 3400, 0.3);
      burst(at + 0.05, 0.25, 2600, 1200, 0.15);
    },
  };
}
