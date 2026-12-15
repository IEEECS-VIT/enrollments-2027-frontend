// Lightweight Web Audio mechanical sounds for the Round 2 storage devices.
// Pure synthesis (no external files), silently ignored until user interaction.

type AudioCtxCtor = typeof AudioContext;

class DriveSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined" || this.muted) return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioCtxCtor }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === "running" ? this.ctx : null;
  }

  private click(freq: number, dur = 0.04, gainPeak = 0.08, type: OscillatorType = "triangle") {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.35), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainPeak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  private burst(dur: number, bpFreq: number, q: number, peak: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = bpFreq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = peak;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  }

  /** Metallic latch click + brief platter spin hum for the Tech HDD. */
  hddOpen() {
    this.click(920, 0.035, 0.07, "square");
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.34);
    g.gain.setValueAtTime(0.0001, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(g).connect(ctx.destination);
    osc.start(t + 0.02);
    osc.stop(t + 0.4);
  }

  /** Crisp acrylic shutter snap + laser read chirp for the Design MiniDisc. */
  discOpen() {
    this.burst(0.045, 2200, 1.8, 0.11);
    this.click(1480, 0.05, 0.045, "sine");
    setTimeout(() => this.click(1980, 0.045, 0.03, "sine"), 55);
  }

  /** Metal swivel detent click for the PnM USB drive. */
  usbFlip() {
    this.click(1150, 0.028, 0.06, "triangle");
    setTimeout(() => this.click(540, 0.04, 0.06, "square"), 48);
  }

  /** Soft mechanical time-card stamp punch. */
  stampPunch() {
    this.click(210, 0.07, 0.12, "square");
    this.burst(0.08, 720, 0.9, 0.12);
    setTimeout(() => this.click(640, 0.03, 0.05, "triangle"), 60);
  }

  /** Subtle key/slot switch tick. */
  tick() {
    this.click(780, 0.02, 0.035, "triangle");
  }

  /** Soft low thud when regex rejects a URL. */
  reject() {
    this.click(170, 0.09, 0.06, "sawtooth");
  }
}

let sharedEngine: DriveSoundEngine | null = null;

export function getDriveSound(): DriveSoundEngine {
  sharedEngine ??= new DriveSoundEngine();
  return sharedEngine;
}
