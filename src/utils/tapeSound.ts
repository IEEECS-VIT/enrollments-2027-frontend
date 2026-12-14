import { Howl } from "howler";

type Cue = "key" | "doorOpen" | "doorClose" | "seat" | "eject";

const FILES: Record<Cue, string> = {
  key: "/sounds/key.wav",
  doorOpen: "/sounds/door-open.wav",
  doorClose: "/sounds/door-close.wav",
  seat: "/sounds/seat.wav",
  eject: "/sounds/eject.wav",
};

const VOLUME: Record<Cue, number> = {
  key: 0.5,
  doorOpen: 0.45,
  doorClose: 0.55,
  seat: 0.7,
  eject: 0.55,
};

const cache = new Map<Cue, Howl>();

function howl(cue: Cue): Howl | null {
  if (typeof window === "undefined") return null;
  let h = cache.get(cue);
  if (!h) {
    h = new Howl({ src: [FILES[cue]], volume: VOLUME[cue], preload: true });
    cache.set(cue, h);
  }
  return h;
}

function play(cue: Cue) {
  const h = howl(cue);
  if (!h) return;
  const id = h.play();
  h.rate(0.96 + Math.random() * 0.08, id);
}

export const tapeSound = {
  key: () => play("key"),
  doorOpen: () => play("doorOpen"),
  doorClose: () => play("doorClose"),
  seat: () => play("seat"),
  eject: () => play("eject"),
};
