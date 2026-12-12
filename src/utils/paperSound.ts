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

  // Browsers pause the audio engine when the page sits idle or the tab is
  // hidden. Wake it up before playing instead of silently skipping the sound.
  const whenRunning = (play: () => void) => {
    if (!ctx || !noise) return; // never unlocked by a click or key press yet
    if (ctx.state === "running") {
      play();
      return;
    }
    ctx.resume().then(play, () => {});
  };

  // White noise, reused by every sound.
  const makeNoise = (context: AudioContext) => {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  };

  // Everything goes through a gentle low-pass and a quiet master volume,
  // which keeps the sounds soft instead of sharp.
  let output: AudioNode | null = null;
  const out = () => {
    if (!ctx) return null;
    if (!output) {
      const master = ctx.createGain();
      master.gain.value = 0.6;
      const soften = ctx.createBiquadFilter();
      soften.type = "lowpass";
      soften.frequency.value = 2600;
      soften.connect(master).connect(ctx.destination);
      output = soften;
    }
    return output;
  };

  // A swell of filtered noise; the slow fade-in and long tail feel like paper
  // brushing past paper rather than a click.
  const brush = (
    at: number,
    duration: number,
    fromHz: number,
    toHz: number,
    peak: number,
    attack: number,
  ) => {
    const dest = out();
    if (!ctx || !noise || !dest) return;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = 0.7 + Math.random() * 0.2;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(fromHz, at);
    filter.frequency.exponentialRampToValueAtTime(toHz, at + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    source.connect(filter).connect(gain).connect(dest);
    source.start(at, Math.random() * 0.3, duration + 0.05);
  };

  // A very soft, low settle as the file comes to rest.
  const settle = (at: number) => {
    const dest = out();
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(95, at);
    osc.frequency.exponentialRampToValueAtTime(55, at + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.05, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(gain).connect(dest);
    osc.start(at);
    osc.stop(at + 0.22);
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
      whenRunning(() => {
        if (!ctx) return;
        const at = ctx.currentTime + delaySeconds;
        const pitch = 0.9 + Math.random() * 0.2;
        brush(at, 0.34, 1500 * pitch, 650 * pitch, 0.11, 0.03);
        brush(at + 0.04, 0.42, 520, 320, 0.05, 0.06);
        settle(at + 0.22);
      });
    },

    open() {
      whenRunning(() => {
        if (!ctx) return;
        const at = ctx.currentTime;
        brush(at, 0.75, 380, 1700, 0.1, 0.18);
        brush(at + 0.1, 0.6, 1400, 600, 0.05, 0.12);
      });
    },
  };
}

// One shared instance for the whole visit. Moving between pages keeps the
// same audio engine, so it stays unlocked after the first click or key press.
let shared: PaperSound | null = null;

export function getPaperSound(): PaperSound {
  shared ??= createPaperSound();
  return shared;
}
