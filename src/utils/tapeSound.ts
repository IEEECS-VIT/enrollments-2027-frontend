import { Howl } from "howler";

type Cue = "key" | "doorOpen" | "doorClose" | "seat" | "eject" | "ff" | "rew" | "motor" | "hover" | "pickup" | "land" | "chapter";

const FILES: Record<Cue, string> = {
  key: "/sounds/key.wav",
  doorOpen: "/sounds/door-open.wav",
  doorClose: "/sounds/door-close.wav",
  seat: "/sounds/seat.wav",
  eject: "/sounds/eject.wav",
  ff: "/sounds/ff.wav",
  rew: "/sounds/rew.wav",
  motor: "/sounds/motor.wav",
  hover: "/sounds/hover.wav",
  pickup: "/sounds/pickup.wav",
  land: "/sounds/land.wav",
  chapter: "/sounds/chapter.wav",
};

const VOLUME: Record<Cue, number> = {
  key: 0.5,
  doorOpen: 0.45,
  doorClose: 0.55,
  seat: 0.7,
  eject: 0.55,
  ff: 0.22,
  rew: 0.22,
  motor: 0.14,
  hover: 0.25,
  pickup: 0.5,
  land: 0.6,
  chapter: 0.3,
};

const cache = new Map<Cue, Howl>();
let motorId: number | null = null;

function howl(cue: Cue): Howl | null {
  if (typeof window === "undefined") return null;
  let h = cache.get(cue);
  if (!h) {
    h = new Howl({ src: [FILES[cue]], volume: VOLUME[cue], loop: cue === "motor", preload: true });
    cache.set(cue, h);
  }
  return h;
}

function play(cue: Cue, rate = 1) {
  const h = howl(cue);
  if (!h) return;
  const id = h.play();
  h.rate(rate * (0.96 + Math.random() * 0.08), id);
}

export const tapeSound = {
  key: () => play("key"),
  doorOpen: () => play("doorOpen"),
  doorClose: () => play("doorClose"),
  seat: () => play("seat"),
  eject: () => play("eject"),
  hover: () => play("hover"),
  pickup: () => play("pickup"),
  land: () => play("land"),
  chapter: () => play("chapter"),
  whirr: (reverse = false) => play(reverse ? "rew" : "ff"),
  motor(on: boolean) {
    const h = howl("motor");
    if (!h) return;
    if (on && motorId === null) {
      motorId = h.play();
      h.fade(0, VOLUME.motor, 250, motorId);
    } else if (!on && motorId !== null) {
      const id = motorId;
      motorId = null;
      h.fade(VOLUME.motor, 0, 200, id);
      window.setTimeout(() => h.stop(id), 220);
    }
  },
};
