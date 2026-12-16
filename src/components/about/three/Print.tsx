"use client";

import { forwardRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import { TEAM_CAPTION, TURN_CAPTION } from "@/components/about/copy";

export const PRINT = { w: 0.92, h: 1.12, photo: 0.78, top: 0.07 };
export const PHOTO_URL: string | null = null;

export type PrintKind = "team" | "turn";

const CAPTION = { w: 0.86, h: 0.24 };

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

function teamPlaceholder() {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 1024;
  const g = cv.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, "#f2b36b");
  sky.addColorStop(0.55, "#e2674a");
  sky.addColorStop(1, "#3b2d4f");
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "#2a2140";
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 110 + (i % 2) * 18;
    const h = 260 + ((i * 53) % 90);
    g.beginPath();
    g.arc(x, 1024 - h - 40, 44, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x - 58, 1024 - h, 116, h);
  }
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.font = "700 64px Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("YOUR TEAM PHOTO", 512, 200);
  return canvasTexture(cv);
}

function turnCard() {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 1024;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#15171C";
  g.fillRect(0, 0, 1024, 1024);
  const bands = ["#1D5FA8", "#F27A1A", "#F3C623"];
  bands.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(96 + i * 34, 0, 34, 1024);
  });
  const display = cssFont("--font-bricolage", "Arial Black, sans-serif");
  g.fillStyle = "#EFE7D6";
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.font = `800 172px ${display}`;
  g.fillText("NOW IT'S", 250, 400);
  g.font = `800 236px ${display}`;
  g.fillText("YOUR", 246, 620);
  g.fillStyle = "#F27A1A";
  g.fillText("TURN.", 246, 840);
  return canvasTexture(cv);
}

function captionTexture(lines: string[]) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = Math.round((1024 * CAPTION.h) / CAPTION.w);
  const g = cv.getContext("2d")!;
  const hand = cssFont("--font-marker-hand", "'Comic Sans MS', cursive");
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#1A1C22";
  g.font = `400 76px ${hand}`;
  g.save();
  g.translate(512, cv.height * 0.36);
  g.rotate(-0.02);
  g.fillText(lines[0], 0, 0, 940);
  g.restore();
  g.fillStyle = "#3a3d46";
  g.font = `400 44px ${hand}`;
  g.fillText(lines[1] ?? "", 512, cv.height * 0.76, 940);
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
        col = mix(col, col * vec3(1.04, 0.98, 0.9), b * 0.6);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  mat.userData.u = u;
  return mat;
}

export const Print = forwardRef<THREE.Group, { kind: PrintKind }>(function Print({ kind }, ref) {
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.85, emissive: new THREE.Color("#f4f1ea"), emissiveIntensity: 0.45 }), []);
  const photo = useMemo(() => developMaterial(), []);
  const caption = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);

  useEffect(() => {
    let alive = true;
    const owned: THREE.Texture[] = [];
    const keep = (t: THREE.Texture) => {
      if (!alive) {
        t.dispose();
        return null;
      }
      owned.push(t);
      return t;
    };
    const setPhoto = (t: THREE.Texture) => {
      if (keep(t)) photo.userData.u.uPhoto.value = t;
    };
    const fonts = document.fonts ? Promise.all([document.fonts.load(`76px ${cssFont("--font-marker-hand", "cursive")}`), document.fonts.load(`800 172px ${cssFont("--font-bricolage", "sans-serif")}`)]) : Promise.resolve();
    fonts
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        const c = keep(captionTexture(kind === "team" ? TEAM_CAPTION : TURN_CAPTION));
        if (c) {
          caption.map = c;
          caption.needsUpdate = true;
        }
        if (kind === "turn") setPhoto(turnCard());
      });
    if (kind === "team") {
      if (PHOTO_URL) {
        new THREE.TextureLoader().load(PHOTO_URL, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          setPhoto(t);
        });
      } else setPhoto(teamPlaceholder());
    }
    return () => {
      alive = false;
      owned.forEach((t) => t.dispose());
    };
  }, [kind, photo, caption]);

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
