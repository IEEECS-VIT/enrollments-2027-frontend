"use client";

import { forwardRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { AboutCard } from "@/components/about/copy";

export const PRINT = { w: 0.92, h: 1.12, photo: 0.8, top: 0.06 };

const CAPTION = { w: 0.86, h: 0.22 };
const INK = "#15171C";
const PAPER = "#F7F3EA";

function cssFont(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function canvasTexture(cv: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > max && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

function markerLoop(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, rand: () => number) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 9;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.globalAlpha = 0.9;
  g.beginPath();
  const start = -2.6 + rand() * 0.3;
  const turns = Math.PI * 2 * 1.12;
  for (let i = 0; i <= 90; i++) {
    const a = start + (i / 90) * turns;
    const wob = 1 + Math.sin(a * 3 + rand() * 0.4) * 0.025 + (i / 90) * 0.06;
    const x = cx + Math.cos(a) * rx * wob;
    const y = cy + Math.sin(a) * ry * wob - (i / 90) * 10;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.restore();
}

function squiggle(g: CanvasRenderingContext2D, x: number, y: number, w: number, color: string) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    g.lineTo(x + t * w, y + Math.sin(t * Math.PI * 4) * 5);
  }
  g.stroke();
  g.restore();
}

function doodle(g: CanvasRenderingContext2D, x: number, y: number, color: string, kind: number) {
  g.save();
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 5;
  g.lineCap = "round";
  if (kind === 0) {
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 1) {
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      g.moveTo(x - Math.cos(a) * 11, y - Math.sin(a) * 11);
      g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
    }
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(x - 12, y);
    g.lineTo(x + 8, y);
    g.moveTo(x + 1, y - 7);
    g.lineTo(x + 9, y);
    g.lineTo(x + 1, y + 7);
    g.stroke();
  }
  g.restore();
}

function cardFace(card: AboutCard, index: number) {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d")!;
  const rand = seeded(31 + index * 17);
  const display = cssFont("--font-bricolage", "Arial Black, sans-serif");
  const body = cssFont("--font-national-park", "Arial, sans-serif");
  const chip = cssFont("--font-silkscreen", "monospace");

  g.fillStyle = PAPER;
  g.fillRect(0, 0, S, S);
  g.globalAlpha = 0.05;
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rand() > 0.5 ? "#000" : "#8a6d3b";
    g.fillRect(rand() * S, rand() * S, 2, 2);
  }
  g.globalAlpha = 1;

  const pad = 78;
  g.fillStyle = INK;
  g.textBaseline = "alphabetic";
  g.font = `400 26px ${chip}`;
  g.fillText(`ABOUT ${String(index + 1).padStart(2, "0")}  →  ${card.kicker.toUpperCase()}`, pad, 112);

  const title = card.title.toUpperCase();
  let size = 250;
  const setTitle = () => {
    g.font = `800 condensed ${size}px ${display}`;
  };
  setTitle();
  while (g.measureText(title).width > S - pad * 2 - 40 && size > 90) {
    size -= 6;
    setTitle();
  }
  const tw = g.measureText(title).width;
  const baseline = 150 + size * 0.92;
  g.save();
  g.translate(pad - 14, baseline - size * 0.42);
  g.rotate(-0.025 + rand() * 0.02);
  g.globalAlpha = 0.85;
  g.globalCompositeOperation = "multiply";
  g.fillStyle = card.accent;
  g.fillRect(0, 0, tw + 28, size * 0.44);
  g.restore();
  g.fillStyle = INK;
  g.fillText(title, pad, baseline);
  markerLoop(g, pad + tw / 2, baseline - size * 0.36, tw / 2 + 46, size * 0.58, card.ink, rand);

  let y = baseline + 118;
  g.font = `700 56px ${body}`;
  g.fillStyle = INK;
  const tag = wrap(g, card.tagline, S - pad * 2)[0];
  g.fillText(tag, pad, y);
  squiggle(g, pad, y + 26, Math.min(S - pad * 2, g.measureText(tag).width), card.ink);

  y += 108;
  g.font = `400 42px ${body}`;
  g.fillStyle = "rgba(21,23,28,0.82)";
  for (const line of wrap(g, card.body, S - pad * 2).slice(0, 3)) {
    g.fillText(line, pad, y);
    y += 56;
  }

  y += 52;
  g.font = `700 42px ${body}`;
  const colW = (S - pad * 2) / 2;
  const columns = card.points.length > 3 ? 2 : 1;
  const rows = Math.ceil(card.points.length / columns);
  const rowGap = Math.min(68, (S - pad - y) / Math.max(1, rows - 1));
  card.points.forEach((pt, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const x = pad + col * colW;
    const yy = y + row * rowGap;
    doodle(g, x + 12, yy - 13, i % 2 === 0 ? INK : card.ink, index % 3);
    g.fillStyle = INK;
    g.fillText(pt, x + 44, yy, colW - 54);
  });

  return canvasTexture(cv);
}

function captionTexture(card: AboutCard, index: number, total: number) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = Math.round((1024 * CAPTION.h) / CAPTION.w);
  const g = cv.getContext("2d")!;
  const hand = cssFont("--font-marker-hand", "'Comic Sans MS', cursive");
  g.textBaseline = "middle";
  g.fillStyle = "#1A1C22";
  g.font = `400 64px ${hand}`;
  g.save();
  g.translate(60, cv.height * 0.5);
  g.rotate(-0.025);
  g.fillText(card.kicker, 0, 0, 700);
  g.restore();
  g.fillStyle = card.ink;
  g.font = `400 54px ${hand}`;
  g.textAlign = "right";
  g.fillText(`${index + 1}/${total}`, 964, cv.height * 0.52);
  return canvasTexture(cv);
}

function developMaterial() {
  const u = { uPhoto: { value: null as THREE.Texture | null }, uDev: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uPhoto;
      uniform float uDev;
      varying vec2 vUv;
      void main() {
        vec3 p = texture2D(uPhoto, vUv).rgb;
        p = pow(p, vec3(1.0 / 2.2));
        float l = dot(p, vec3(0.299, 0.587, 0.114));
        vec3 blank = vec3(0.17, 0.21, 0.26);
        float edge = smoothstep(0.0, 0.25, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
        float a = smoothstep(0.0, 0.55, uDev);
        float b = smoothstep(0.35, 1.0, uDev);
        vec3 ghost = mix(blank, vec3(l) * vec3(0.7, 0.82, 0.95) + 0.08, a * mix(0.55, 1.0, edge));
        vec3 col = mix(ghost, p, b);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  mat.userData.u = u;
  return mat;
}

interface PrintProps {
  card: AboutCard;
  index: number;
  total: number;
}

export const Print = forwardRef<THREE.Group, PrintProps>(function Print({ card, index, total }, ref) {
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.85, emissive: new THREE.Color("#f4f1ea"), emissiveIntensity: 0.45 }), []);
  const photo = useMemo(() => developMaterial(), []);
  const caption = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);

  useEffect(() => {
    let alive = true;
    const owned: THREE.Texture[] = [];
    const fonts = document.fonts
      ? Promise.all([
          document.fonts.load(`64px ${cssFont("--font-marker-hand", "cursive")}`),
          document.fonts.load(`800 200px ${cssFont("--font-bricolage", "sans-serif")}`),
          document.fonts.load(`700 40px ${cssFont("--font-national-park", "sans-serif")}`),
          document.fonts.load(`26px ${cssFont("--font-silkscreen", "monospace")}`),
        ])
      : Promise.resolve();
    fonts
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        const face = cardFace(card, index);
        const cap = captionTexture(card, index, total);
        owned.push(face, cap);
        photo.userData.u.uPhoto.value = face;
        caption.map = cap;
        caption.needsUpdate = true;
      });
    return () => {
      alive = false;
      owned.forEach((t) => t.dispose());
    };
  }, [card, index, total, photo, caption]);

  useEffect(
    () => () => {
      paper.dispose();
      photo.dispose();
      caption.dispose();
    },
    [paper, photo, caption],
  );

  const photoY = PRINT.h / 2 - PRINT.top - PRINT.photo / 2;
  const captionY = -PRINT.h / 2 + (PRINT.h - PRINT.top - PRINT.photo) / 2;
  return (
    <group ref={ref} visible={false}>
      <mesh material={paper} castShadow>
        <boxGeometry args={[PRINT.w, PRINT.h, 0.012]} />
      </mesh>
      <mesh name="photo" material={photo} position={[0, photoY, 0.0065]}>
        <planeGeometry args={[PRINT.photo, PRINT.photo]} />
      </mesh>
      <mesh name="caption" material={caption} position={[0, captionY, 0.0068]}>
        <planeGeometry args={[CAPTION.w, CAPTION.h]} />
      </mesh>
    </group>
  );
});
