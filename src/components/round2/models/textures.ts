"use client";

import * as THREE from "three";

function labelFont(size: number) {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage").trim();
  return "750 " + size + "px " + (family || "sans-serif");
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalize(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Anisotropic brushed aluminum grain texture. */
export function makeBrushedMetalTexture(base = "#C6CDD6", streakLight = 0.22, streakDark = 0.14): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const n = Math.sin(y * 12.9898) * 43758.5453;
    const r = n - Math.floor(n);
    if (r > 0.5) {
      ctx.fillStyle = `rgba(255,255,255,${(r - 0.5) * 2 * streakLight})`;
    } else {
      ctx.fillStyle = `rgba(20,24,30,${(0.5 - r) * 2 * streakDark})`;
    }
    ctx.fillRect(0, y, 512, 1);
  }
  // Subtle diagonal studio falloff
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "rgba(255,255,255,0.12)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.0)");
  grad.addColorStop(1, "rgba(0,0,0,0.16)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  return finalize(canvas);
}

/** Concentric mirror aluminum platter texture for the Tech HDD. */
export function makePlatterTexture(accent = "#5B3DF5"): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Base metallic gradient (high contrast silver so it catches light brightly)
  const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, 256);
  base.addColorStop(0, "#B8C2CE");
  base.addColorStop(0.28, "#F2F5F8");
  base.addColorStop(0.65, "#DDE3EC");
  base.addColorStop(1, "#BAC3CE");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Anisotropic light wedges so rotation reads vividly
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const wedge = ctx.createLinearGradient(0, -60, 0, 60);
    wedge.addColorStop(0, "rgba(255,255,255,0)");
    wedge.addColorStop(0.5, i % 2 === 0 ? "rgba(255,255,255,0.34)" : "rgba(20,24,36,0.18)");
    wedge.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wedge;
    ctx.fillRect(0, -60, 260, 120);
    ctx.restore();
  }

  // Concentric servo track grooves
  for (let r = 82; r < 248; r += 4) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 20 === 0 ? "rgba(17,17,17,0.22)" : "rgba(255,255,255,0.16)";
    ctx.lineWidth = r % 20 === 0 ? 1.5 : 0.8;
    ctx.stroke();
  }

  // Subtle violet servo marker arc (matches Tech domain ink)
  ctx.beginPath();
  ctx.arc(cx, cy, 224, -0.4, 1.1);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 224, Math.PI - 0.3, Math.PI + 0.55);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Sector index notch ticks near outer ring
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 4 === 0 ? "#111111" : "rgba(17,17,17,0.4)";
    ctx.fillRect(236, -2, 8, 4);
    ctx.restore();
  }

  return finalize(canvas);
}

/** Printed paper sticker label on the Tech HDD sliding cover. */
export function makeHddLabelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);

  // Cream archival label stock
  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(0, 0, 512, 320);

  // Fine border & top Tech ink bar
  ctx.fillStyle = "#5B3DF5";
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = "#F7F1E3";
  ctx.font = labelFont(14);
  ctx.fillText("IEEE-CS VIT VELLORE  //  DRIVE BAY 01", 18, 18);

  // Ruled faint blue lines
  ctx.strokeStyle = "rgba(120, 145, 180, 0.25)";
  ctx.lineWidth = 1.5;
  for (let y = 78; y < 290; y += 34) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(492, y);
    ctx.stroke();
  }

  // Headline stamp
  ctx.fillStyle = "#111111";
  ctx.font = labelFont(58);
  ctx.fillText("TECH R2", 22, 102);

  // Marker underline
  ctx.fillStyle = "#5B3DF5";
  ctx.fillRect(22, 114, 232, 9);

  // Spec text
  ctx.fillStyle = "#111111";
  ctx.font = labelFont(20);
  ctx.fillText("TASK.BIN  ·  42.8 MB", 22, 158);
  ctx.font = labelFont(16);
  ctx.fillStyle = "rgba(17,17,17,0.72)";
  ctx.fillText("SATA 6Gb/s · 7200 RPM · WEB / AI / CC / APP", 22, 188);
  ctx.fillText("S/N: CS-HDD-2027-01", 22, 218);

  // Crisp black barcode strip
  const bars = [3, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 4, 2, 1, 2, 2, 3, 1];
  let bx = 22;
  ctx.fillStyle = "#111111";
  for (let i = 0; i < bars.length; i++) {
    const w = bars[i] * 3.2;
    if (i % 2 === 0) ctx.fillRect(bx, 244, w, 46);
    bx += w + 2;
  }

  // Right corner stamp pill
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 3;
  ctx.strokeRect(334, 236, 154, 54);
  ctx.fillStyle = "#5B3DF5";
  ctx.fillRect(338, 240, 146, 46);
  ctx.fillStyle = "#FAF6F3";
  ctx.font = labelFont(17);
  ctx.textAlign = "center";
  ctx.fillText("CLICK TO OPEN", 411, 270);
  ctx.textAlign = "left";

  // Border outline
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 314);

  return finalize(canvas);
}

/** Brushed pearl/silver optical disc texture for the Design MiniDisc. */
export function makeOpticalDiscTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Pearl brushed base (editorial metallic, no garish neon rainbows)
  const rad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 256);
  rad.addColorStop(0, "#E4E6EB");
  rad.addColorStop(0.24, "#F2F0EC");
  rad.addColorStop(0.28, "#C7CED8");
  rad.addColorStop(0.65, "#DDE2E8");
  rad.addColorStop(0.95, "#B5BDC8");
  rad.addColorStop(1, "#8D96A3");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm & cool metallic sheen wedges
  const slices = [
    { a: 0.2, c: "rgba(255,255,255,0.48)" },
    { a: 1.5, c: "rgba(240,56,143,0.16)" },
    { a: 2.7, c: "rgba(20,24,36,0.15)" },
    { a: 3.4, c: "rgba(255,255,255,0.46)" },
    { a: 4.8, c: "rgba(247,222,85,0.18)" },
    { a: 5.7, c: "rgba(20,24,36,0.14)" },
  ];
  for (const s of slices) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(s.a);
    const g = ctx.createLinearGradient(0, -45, 0, 45);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, s.c);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(68, -45, 190, 90);
    ctx.restore();
  }

  // Fine concentric data tracks
  for (let r = 82; r < 248; r += 3.5) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 21 === 0 ? "rgba(17,17,17,0.18)" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = r % 21 === 0 ? 1.4 : 0.7;
    ctx.stroke();
  }

  // Bold magenta hub ring
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.fillStyle = "#F0388F";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#111111";
  ctx.stroke();

  // Inner metallic hub
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fillStyle = "#D4DAE2";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#111111";
  ctx.stroke();

  // Tiny registration marks on disc face
  ctx.fillStyle = "#111111";
  ctx.font = labelFont(18);
  ctx.textAlign = "center";
  ctx.fillText("DESIGN R2 · 74 MIN", cx, 118);
  ctx.fillText("IEEE-CS VIT 2027", cx, 408);

  return finalize(canvas);
}

/** Printed J-card paper label for the Design MiniDisc cartridge. */
export function makeMiniDiscLabelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(360, 480);

  // Cream artboard paper stock
  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(0, 0, 360, 480);

  // Faint drafting grid
  ctx.strokeStyle = "rgba(17,17,17,0.06)";
  ctx.lineWidth = 1;
  for (let x = 24; x < 360; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 480);
    ctx.stroke();
  }
  for (let y = 24; y < 480; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(360, y);
    ctx.stroke();
  }

  // Top magenta Pantone block
  ctx.fillStyle = "#F0388F";
  ctx.fillRect(18, 18, 324, 96);
  ctx.fillStyle = "#FAF6F3";
  ctx.font = labelFont(16);
  ctx.fillText("PANTONE R2-MD · 02", 34, 48);
  ctx.font = labelFont(42);
  ctx.fillText("DESIGN", 32, 96);

  // Registration yellow swatch stripe
  ctx.fillStyle = "#F7DE55";
  ctx.fillRect(18, 114, 108, 18);
  ctx.fillStyle = "#111111";
  ctx.fillRect(126, 114, 108, 18);
  ctx.fillStyle = "#D4CFC2";
  ctx.fillRect(234, 114, 108, 18);

  // Big condensed label copy (shifted slightly left so shutter never covers it)
  ctx.fillStyle = "#111111";
  ctx.font = labelFont(48);
  ctx.fillText("BRIEF", 24, 198);
  ctx.fillText("DISC 02", 24, 248);

  // Squiggle underline
  ctx.strokeStyle = "#F0388F";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(26, 280);
  ctx.quadraticCurveTo(95, 264, 165, 280);
  ctx.quadraticCurveTo(235, 296, 320, 274);
  ctx.stroke();

  ctx.fillStyle = "#111111";
  ctx.font = labelFont(18);
  ctx.fillText("UI / UX  +  VIDEO EDIT", 26, 326);
  ctx.font = labelFont(15);
  ctx.fillStyle = "rgba(17,17,17,0.7)";
  ctx.fillText("FIGMA LINK REQUIRED", 26, 356);
  ctx.fillText("S/N: CS-MD-2027-02", 26, 382);

  // Stamp button cue
  ctx.fillStyle = "#111111";
  ctx.fillRect(24, 410, 312, 46);
  ctx.fillStyle = "#F7DE55";
  ctx.font = labelFont(16);
  ctx.textAlign = "center";
  ctx.fillText("SLIDE SHUTTER ↗", 162, 440);
  ctx.textAlign = "left";

  // Registration crop marks in corners
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 354, 474);

  return finalize(canvas);
}

/** Stamped hardware legend texture for the PnM orange USB drive body. */
export function makeUsbLabelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 220);

  // Signal orange anodized shell
  ctx.fillStyle = "#FF5A1F";
  ctx.fillRect(0, 0, 512, 220);

  // Fine matte stipple
  for (let i = 0; i < 4000; i++) {
    const x = (Math.sin(i * 19.7) * 43758.5) % 1;
    const y = (Math.cos(i * 31.3) * 24634.6) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 220;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(px, py, 2, 2);
  }

  // White stamped sticker rectangle
  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(36, 34, 420, 152);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 34, 420, 152);

  // Top dark strip
  ctx.fillStyle = "#111111";
  ctx.fillRect(36, 34, 420, 34);
  ctx.fillStyle = "#F7DE55";
  ctx.font = labelFont(17);
  ctx.fillText("IEEE-CS VIT · GROUP DISCUSSION", 52, 58);

  // Bold title
  ctx.fillStyle = "#111111";
  ctx.font = labelFont(54);
  ctx.fillText("MGMT R2", 52, 128);

  ctx.fillStyle = "#FF5A1F";
  ctx.font = labelFont(18);
  ctx.fillText("PNM + EVENTS · CALENDLY", 52, 162);

  // Mini arrow badge
  ctx.fillStyle = "#111111";
  ctx.fillRect(368, 86, 68, 76);
  ctx.fillStyle = "#F7F1E3";
  ctx.font = labelFont(36);
  ctx.textAlign = "center";
  ctx.fillText("→", 402, 136);
  ctx.textAlign = "left";

  return finalize(canvas);
}

/** Tactile matte noise bump texture for plastic shells. */
export function makePlasticBumpTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = Math.abs(Math.sin(i * 78.233) * 19341.123) % 1;
    const v = 100 + ((i * 29) % 56);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x * 256, y * 256, 2, 2);
  }
  return finalize(canvas, true);
}
