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

const WALL_INK = ["#F27A1A", "#E5533D", "#2BA3A0", "#F2D14B", "#EFE7D6", "#EFE7D6", "#15171C", "#F3A23A", "#1B2A4A", "#F4B6C2"];
const WALL_WORDS = ["ALL NIGHT", "LIVE", "SOUND SYSTEM", "HACK", "IEEE-CS", "DOC-90", "SIDE A", "NO SLEEP", "VIT", "RIVERSIDE", "BYTE CLUB", "CODE RUSH", "FRESHERS", "TECH TALK", "DESIGN JAM", "TAPE 01", "LOUD", "BUILD", "SHIP IT", "SUBS", "AFTERS", "RSVP"];

function tornRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  const step = 14;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  for (let x = -w / 2; x <= w / 2; x += step) ctx.lineTo(x, -h / 2 + (r() - 0.5) * 6);
  for (let y = -h / 2; y <= h / 2; y += step) ctx.lineTo(w / 2 + (r() - 0.5) * 6, y);
  for (let x = w / 2; x >= -w / 2; x -= step) ctx.lineTo(x, h / 2 + (r() - 0.5) * 9);
  for (let y = h / 2; y >= -h / 2; y -= step) ctx.lineTo(-w / 2 + (r() - 0.5) * 6, y);
  ctx.closePath();
}

function ink(bg: string) {
  return bg === "#15171C" || bg === "#1B2A4A" || bg === "#E5533D" ? "#EFE7D6" : "#15171C";
}

export function wallTexture(size = 2048, seed = 41) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const r = rng(seed);
  const display = fontVar("--font-bricolage", "Arial Black");
  const chip = fontVar("--font-silkscreen", "monospace");
  const marker = fontVar("--font-marker-hand", "cursive");
  ctx.fillStyle = "#2a292d";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const v = 30 + r() * 40;
    ctx.fillStyle = `rgba(${v},${v},${v + 4},0.5)`;
    ctx.fillRect(r() * size, r() * size, 2, 2);
  }
  const draw = (cx: number, cy: number) => {
    const w = 220 + r() * 300;
    const h = w * (1.2 + r() * 0.35);
    const bg = WALL_INK[Math.floor(r() * WALL_INK.length)];
    const fg = ink(bg);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((r() - 0.5) * 0.3);
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    tornRect(ctx, w, h, r);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.save();
    ctx.clip();
    if (r() < 0.55) {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.85;
      const top = -h / 2 + h * 0.34;
      for (let y = top; y < top + h * 0.34; y += 9) for (let x = -w / 2 + 16; x < w / 2 - 16; x += 9) {
        const d = Math.sin(x * 0.02 + seed) * Math.cos(y * 0.025) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 0.5 + d * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const word = WALL_WORDS[Math.floor(r() * WALL_WORDS.length)];
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    let fs = w * 0.24;
    ctx.font = `800 ${fs}px ${display}`;
    while (ctx.measureText(word).width > w * 0.86 && fs > 20) {
      fs -= 4;
      ctx.font = `800 ${fs}px ${display}`;
    }
    ctx.save();
    ctx.translate(-w / 2 + 16, -h / 2 + 18);
    ctx.scale(1, 1.35);
    ctx.fillText(word, 0, 0);
    ctx.restore();
    ctx.font = `${Math.max(12, w * 0.045)}px ${chip}`;
    const lines = ["DOORS 10PM", "FREE ENTRY", "+ GUESTS", "VIT VELLORE", "SAT", "TILL LATE"];
    for (let k = 0; k < 3; k++) ctx.fillText(lines[Math.floor(r() * lines.length)], -w / 2 + 16, h / 2 - 30 - k * w * 0.06);
    if (r() < 0.4) {
      ctx.font = `${w * 0.1}px ${marker}`;
      ctx.fillStyle = "#E5533D";
      ctx.rotate(-0.1);
      ctx.fillText(r() < 0.5 ? "tonight!" : "be there", -w * 0.1, h * 0.05);
    }
    ctx.restore();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + h * r());
    ctx.lineTo(w / 2, -h / 2 + h * r());
    ctx.lineTo(w / 2, -h / 2 + h * r() + 6);
    ctx.lineTo(-w / 2, -h / 2 + h * r() + 6);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = "#e9dfc6";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * w * 0.42, -h / 2);
      ctx.rotate(sx * 0.6 + (r() - 0.5) * 0.3);
      ctx.fillRect(-34, -10, 68, 20);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };
  const cell = 230;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = -cell; y < size + cell; y += cell) {
      for (let x = -cell; x < size + cell; x += cell) {
        if (pass === 1 && r() < 0.5) continue;
        draw(x + (r() - 0.5) * cell, y + (r() - 0.5) * cell);
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.translate(r() * size, r() * size);
    ctx.rotate(r() * Math.PI);
    ctx.fillStyle = "#2a292d";
    tornRect(ctx, 60 + r() * 140, 30 + r() * 90, r);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "rgba(20,18,24,0.18)";
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}
