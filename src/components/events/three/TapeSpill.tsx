"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Path = (t: number, out: THREE.Vector3) => THREE.Vector3;

const UP = new THREE.Vector3(0, 1, 0);

function smooth(a: number, b: number, x: number) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function ribbon(path: Path, width: number, samples: number) {
  const dense = 4000;
  const pts: THREE.Vector3[] = [];
  const lens = [0];
  for (let i = 0; i < dense; i++) {
    pts.push(path(i / (dense - 1), new THREE.Vector3()));
    if (i > 0) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  const total = lens[dense - 1];
  const even: THREE.Vector3[] = [];
  let j = 0;
  for (let i = 0; i < samples; i++) {
    const d = (i / (samples - 1)) * total;
    while (j < dense - 2 && lens[j + 1] < d) j++;
    const f = (d - lens[j]) / Math.max(1e-6, lens[j + 1] - lens[j]);
    even.push(pts[j].clone().lerp(pts[j + 1], f));
  }

  const pos = new Float32Array(samples * 6);
  const uv = new Float32Array(samples * 4);
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const a = even[Math.max(0, i - 1)];
    const b = even[Math.min(samples - 1, i + 1)];
    tan.subVectors(b, a).normalize();
    side.crossVectors(tan, UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const lean = 0.32 * Math.sin(i * 0.037) * smooth(0.04, 0.2, i / samples);
    up.copy(UP).multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean)).multiplyScalar(width / 2);
    const p = even[i];
    pos.set([p.x + up.x, p.y + up.y, p.z + up.z, p.x - up.x, p.y - up.y, p.z - up.z], i * 6);
    uv.set([i / (samples - 1), 1, i / (samples - 1), 0], i * 4);
  }
  const index: number[] = [];
  for (let i = 0; i < samples - 1; i++) {
    const v = i * 2;
    index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function trail(rise: number, width: number): Path {
  return (t, out) => {
    const ramp = smooth(0.03, 0.16, t);
    const u = t * Math.PI * 2 * 7;
    const r = 0.2 * (0.8 + 0.25 * Math.sin(t * 23.7) + 0.15 * Math.sin(t * 7.1));
    const x = 2.7 * t + ramp * r * Math.sin(u);
    const z = 0.08 + 0.16 * Math.sin(t * Math.PI) + ramp * r * (1 - Math.cos(u));
    const y = width / 2 + 0.012 * Math.sin(u * 0.5) + (rise - width / 2) * (1 - smooth(0, 0.1, t));
    return out.set(x, y, z);
  };
}

function ring(rise: number, width: number, rx: number, rz: number, cz: number): Path {
  return (t, out) => {
    const lead = smooth(0, 0.08, t);
    const a = Math.PI / 2 + Math.PI * 2 * 0.94 * t;
    const u = t * Math.PI * 2 * 9;
    const r = 0.11 * (0.85 + 0.3 * Math.sin(t * 17.3));
    const ex = rx * Math.cos(a);
    const ez = cz + rz * Math.sin(a);
    const x = lead * (ex + r * Math.sin(u));
    const z = THREE.MathUtils.lerp(0.05, ez + r * (1 - Math.cos(u)), lead);
    const y = width / 2 + 0.008 * Math.sin(u * 0.4) + (rise - width / 2) * (1 - smooth(0, 0.07, t));
    return out.set(x, y, z);
  };
}

export type SpillShape = { kind: "trail"; rise: number } | { kind: "ring"; rise: number; rx: number; rz: number; cz: number };

interface TapeSpillProps {
  amount: () => number;
  shape: SpillShape;
  width?: number;
  samples?: number;
}

export function TapeSpill({ amount, shape, width = 0.065, samples = 900 }: TapeSpillProps) {
  const key = JSON.stringify(shape);
  const geo = useMemo(() => {
    const s = JSON.parse(key) as SpillShape;
    const path = s.kind === "trail" ? trail(s.rise, width) : ring(s.rise, width, s.rx, s.rz, s.cz);
    return ribbon(path, width, samples);
  }, [key, width, samples]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#6e4428",
        roughness: 0.3,
        metalness: 0.25,
        clearcoat: 0.6,
        clearcoatRoughness: 0.35,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const a = THREE.MathUtils.clamp(amount(), 0, 1);
    const n = Math.floor(a * (samples - 1));
    m.visible = n > 1;
    m.geometry.setDrawRange(0, n * 6);
  });

  return <mesh ref={mesh} geometry={geo} material={mat} visible={false} frustumCulled={false} />;
}
