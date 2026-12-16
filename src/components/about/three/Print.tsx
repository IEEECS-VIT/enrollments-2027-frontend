"use client";

import { forwardRef, useEffect, useMemo } from "react";
import * as THREE from "three";

export const PRINT = { w: 0.92, h: 1.12, photo: 0.78, top: 0.07 };
export const PHOTO_URL: string | null = null;

function placeholder() {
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
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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

export const Print = forwardRef<THREE.Group>(function Print(_, ref) {
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.85, emissive: new THREE.Color("#f4f1ea"), emissiveIntensity: 0.45 }), []);
  const photo = useMemo(() => developMaterial(), []);

  useEffect(() => {
    let alive = true;
    let tex: THREE.Texture | null = null;
    const apply = (t: THREE.Texture) => {
      if (!alive) return t.dispose();
      tex = t;
      photo.userData.u.uPhoto.value = t;
    };
    if (PHOTO_URL) {
      new THREE.TextureLoader().load(PHOTO_URL, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        apply(t);
      });
    } else apply(placeholder());
    return () => {
      alive = false;
      tex?.dispose();
    };
  }, [photo]);

  useEffect(
    () => () => {
      paper.dispose();
      photo.dispose();
    },
    [paper, photo],
  );

  const photoY = PRINT.h / 2 - PRINT.top - PRINT.photo / 2;
  return (
    <group ref={ref} visible={false}>
      <mesh material={paper} castShadow>
        <boxGeometry args={[PRINT.w, PRINT.h, 0.012]} />
      </mesh>
      <mesh name="photo" material={photo} position={[0, photoY, 0.0065]}>
        <planeGeometry args={[PRINT.photo, PRINT.photo]} />
      </mesh>
    </group>
  );
});
