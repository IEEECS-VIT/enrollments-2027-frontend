import * as THREE from "three";
import type { TapeEvent } from "@/components/events/eventsData";

export const LABEL = { x0: -0.63, x1: 0.63, y0: -0.22, y1: 0.43 } as const;
export const WINDOW = { x0: -0.43, x1: 0.43, y0: -0.07, y1: 0.15 } as const;
const PX = 1000;

function fontVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] === 0) continue;
    const n = (r() - 0.5) * amount;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function labelTexture(event: TapeEvent, side: "A" | "B", seed: number) {
  const w = Math.round((LABEL.x1 - LABEL.x0) * PX);
  const h = Math.round((LABEL.y1 - LABEL.y0) * PX);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const marker = fontVar("--font-marker-hand", "cursive");
  const chip = fontVar("--font-silkscreen", "monospace");
  const display = fontVar("--font-bricolage", "sans-serif");
  const sans = fontVar("--font-national-park", "sans-serif");

  roundRect(ctx, 0, 0, w, h, 18);
  ctx.fillStyle = event.label;
  ctx.fill();

  ctx.fillStyle = "#F6F0E2";
  roundRect(ctx, 0, 0, w, 190, 18);
  ctx.fill();
  ctx.fillRect(0, 150, w, 40);
  ctx.strokeStyle = "rgba(27,42,74,0.22)";
  ctx.lineWidth = 2;
  for (const y of [120, 160]) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(w - 40, y);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(52, 112);
  ctx.rotate(-0.025);
  ctx.fillStyle = "#1B2A4A";
  ctx.font = `92px ${marker}`;
  ctx.fillText(side === "A" ? event.title : `${event.title} · b`, 0, 0, w - 200);
  ctx.restore();

  ctx.fillStyle = event.ink;
  ctx.font = `bold 56px ${chip}`;
  ctx.textAlign = "right";
  ctx.fillText(side, w - 46, 70);
  ctx.textAlign = "left";

  const wx = (WINDOW.x0 - LABEL.x0) * PX;
  const wy = (LABEL.y1 - WINDOW.y1) * PX;
  const ww = (WINDOW.x1 - WINDOW.x0) * PX;
  const wh = (WINDOW.y1 - WINDOW.y0) * PX;

  ctx.fillStyle = event.ink;
  ctx.globalAlpha = 0.85;
  ctx.font = `600 30px ${sans}`;
  ctx.fillText("IEEE·CS", 46, wy + 60);
  ctx.font = `26px ${chip}`;
  ctx.fillText(event.date, 46, wy + 104);
  ctx.textAlign = "right";
  ctx.font = `26px ${chip}`;
  ctx.fillText(`${event.chapters.length} CH`, w - 46, wy + 60);
  ctx.fillText(side === "A" ? "PLAY" : "FLIP", w - 46, wy + 104);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;

  ctx.fillStyle = event.ink;
  ctx.font = `26px ${chip}`;
  ctx.fillText(event.subtitle.toUpperCase(), 46, h - 40);
  ctx.textAlign = "right";
  ctx.font = `800 64px ${display}`;
  ctx.fillText(`DOC-${event.length}`, w - 40, h - 30);
  ctx.textAlign = "left";

  ctx.strokeStyle = event.ink;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, h - 92);
  ctx.lineTo(w - 46, h - 92);
  ctx.stroke();
  ctx.globalAlpha = 1;

  grain(ctx, w, h, 16, seed);

  ctx.globalCompositeOperation = "destination-out";
  roundRect(ctx, wx, wy, ww, wh, wh / 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function scratchTexture(size = 1024, seed = 11) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const r = rng(seed);
  ctx.fillStyle = "rgb(70,70,70)";
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 70 + (r() - 0.5) * 26;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.lineCap = "round";
  for (let i = 0; i < 520; i++) {
    const x = r() * size;
    const y = r() * size;
    const len = 6 + r() * (r() < 0.1 ? 120 : 34);
    const a = r() * Math.PI;
    const v = 120 + r() * 110;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.5})`;
    ctx.lineWidth = 0.6 + r() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 1400; i++) {
    const v = 140 + r() * 100;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.2 + r() * 0.4})`;
    ctx.fillRect(r() * size, r() * size, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function paperTexture(repeat = 6, size = 512, seed = 5) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const r = rng(seed);
  const img = ctx.createImageData(size, size);
  const cell = new Float32Array(size * size);
  for (let i = 0; i < cell.length; i++) cell[i] = r();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const fiber = Math.sin(((x * 48 + y * 8) / size) * Math.PI * 2 + cell[i] * 3) * 0.5 + 0.5;
      const v = 150 + (cell[i] - 0.5) * 60 + fiber * 20;
      const p = i * 4;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

export function plasticTexture(size = 512, seed = 23) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const r = rng(seed);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4;
      const v = 128 + (r() - 0.5) * 70;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 260; i++) {
    const v = r() < 0.5 ? 70 : 190;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(r() * size, r() * size, 0.6 + r() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 8;
  return tex;
}

export function ribTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < size; y++) {
    const v = 128 + Math.sin((y / size) * Math.PI * 2 * 24) * 90;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const WALL_WORDS = ["IEEE-CS", "DOC-90", "HACK", "VIT", "SHIP IT", "NO SLEEP", "BYTE", "LOUD", "SIDE A", "CODE", "RUSH", "LIVE", "BUILD", "AFTERS", "RSVP", "TAPES"];
const TAG_INK = ["#E64FD0", "#C93BC0", "#F26BE0", "#2BD9FF", "#EFE7D6", "#E5533D"];

function fam(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const el = document.querySelector(".events-wall") ?? document.documentElement;
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

function tornRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  const step = 14;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  for (let x = -w / 2; x <= w / 2; x += step) ctx.lineTo(x, -h / 2 + (r() - 0.5) * 8);
  for (let y = -h / 2; y <= h / 2; y += step) ctx.lineTo(w / 2 + (r() - 0.5) * 8, y);
  for (let x = w / 2; x >= -w / 2; x -= step) ctx.lineTo(x, h / 2 + (r() - 0.5) * 12);
  for (let y = h / 2; y >= -h / 2; y -= step) ctx.lineTo(-w / 2 + (r() - 0.5) * 8, y);
  ctx.closePath();
}

function mist(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, color: string, r: () => number, n = 260) {
  ctx.fillStyle = color;
  for (let k = 0; k < n; k++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.6) * rad;
    ctx.globalAlpha = 0.25 + r() * 0.5;
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

function drips(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, color: string, r: () => number) {
  ctx.fillStyle = color;
  const n = 2 + Math.floor(r() * 4);
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0);
    const len = 12 + r() * 70;
    const w = 2 + r() * 3;
    ctx.fillRect(x, y, w, len);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + len, w * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s * 0.55, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s * 0.55, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = "#EFE7D6";
  ctx.fill();
}

function fence(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, r(), 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(239,231,214,0.55)";
  ctx.lineWidth = 2;
  const g = 34;
  for (let k = -h; k < w + h; k += g) {
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + k - h, y + h);
    ctx.moveTo(x + k - h, y);
    ctx.lineTo(x + k, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

export function wallTexture(size = 2048, seed = 41) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const r = rng(seed);
  const tag = fam("--font-tag", "cursive");
  const drip = fam("--font-drip", "Impact");
  const bubble = fam("--font-bubble", "Arial Black");
  const spray = fam("--font-spray", "Impact");
  const chip = fontVar("--font-silkscreen", "monospace");
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];

  ctx.fillStyle = "#2b2b2e";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26000; i++) {
    const v = 28 + r() * 34;
    ctx.fillStyle = `rgba(${v},${v},${v + 3},0.55)`;
    ctx.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2);
  }

  for (let i = 0; i < 14; i++) {
    ctx.save();
    ctx.translate(r() * size, r() * size);
    ctx.rotate((r() - 0.5) * 0.25);
    const w = 180 + r() * 240;
    const h = w * 1.3;
    tornRect(ctx, w, h, r);
    ctx.fillStyle = pick(["#d9d0bb", "#c9c1ad", "#b8402f", "#3a3a3e"]);
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#1a1a1d";
    ctx.font = `${w * 0.06}px ${chip}`;
    ctx.fillText(pick(["DOORS 10PM", "FREE ENTRY", "VIT VELLORE", "TILL LATE"]), -w / 2 + 14, h / 2 - 24);
    ctx.font = `${w * 0.2}px ${spray}`;
    ctx.fillText(pick(WALL_WORDS), -w / 2 + 14, -h / 2 + w * 0.24);
    ctx.restore();
  }

  for (let i = 0; i < 4; i++) fence(ctx, r() * size, r() * size, 300 + r() * 300, 260 + r() * 200, r);

  const piece = (x: number, y: number) => {
    const kind = r();
    const word = pick(WALL_WORDS);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((r() - 0.5) * 0.35);
    ctx.textBaseline = "alphabetic";
    if (kind < 0.42) {
      const fs = 70 + r() * 90;
      ctx.font = `${fs}px ${tag}`;
      const ink = pick(TAG_INK);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#9c2f95";
      ctx.fillText(word, 5, 5);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = ink;
      ctx.fillText(word, 0, 0);
    } else if (kind < 0.68) {
      const fs = 80 + r() * 70;
      ctx.font = `${fs}px ${drip}`;
      const ink = pick(["#E5533D", "#EFE7D6", "#E64FD0"]);
      const w = ctx.measureText(word).width;
      mist(ctx, w / 2, -fs * 0.35, w * 0.6, ink, r, 220);
      ctx.fillStyle = ink;
      ctx.fillText(word, 0, 0);
      drips(ctx, 0, w, -fs * 0.05, ink, r);
    } else if (kind < 0.88) {
      const fs = 90 + r() * 70;
      ctx.font = `${fs}px ${bubble}`;
      ctx.lineJoin = "round";
      ctx.lineWidth = 16;
      ctx.strokeStyle = "#111114";
      ctx.strokeText(word, 0, 0);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#EFE7D6";
      ctx.strokeText(word, 0, 0);
      ctx.fillStyle = pick(["#E8B83A", "#3E6FA8", "#E86A6A", "#2BA3A0"]);
      ctx.fillText(word, 0, 0);
    } else {
      sparkle(ctx, 0, 0, 30 + r() * 40);
      if (r() < 0.6) sparkle(ctx, 60 + r() * 40, 40 + r() * 30, 14 + r() * 14);
    }
    ctx.restore();
  };

  const cell = 300;
  for (let y = -cell / 2; y < size + cell; y += cell * 0.75) {
    for (let x = -cell / 2; x < size + cell; x += cell) {
      piece(x + (r() - 0.5) * cell, y + (r() - 0.5) * cell * 0.5);
    }
  }
  for (let i = 0; i < 18; i++) mist(ctx, r() * size, r() * size, 40 + r() * 90, pick(TAG_INK), r, 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}
