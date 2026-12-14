"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Path = (t: number, out: THREE.Vector3) => THREE.Vector3;
type Pt = [number, number];

interface Pattern {
  spine: Pt[];
  loops: number;
  r: number;
  spin: 1 | -1;
}

const UP = new THREE.Vector3(0, 1, 0);

function smooth(a: number, b: number, x: number) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function arc(cx: number, cz: number, rx: number, rz: number, from: number, to: number, grow = 0, steps = 10): Pt[] {
  const out: Pt[] = [[0, 0.04]];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const a = THREE.MathUtils.degToRad(from + (to - from) * f);
    const k = 1 + grow * f;
    out.push([rx * k * Math.cos(a) + cx, cz + rz * k * Math.sin(a)]);
  }
  return out;
}

const TRAILS: Pattern[] = [
  { spine: [[0, 0.04], [0.9, 0.3], [1.8, 0.24], [2.7, 0.1]], loops: 7, r: 0.2, spin: 1 },
  { spine: [[0, 0.04], [0.5, 0.38], [1.3, 0.48], [2.1, 0.3], [2.5, 0.05]], loops: 6, r: 0.21, spin: -1 },
  { spine: [[0, 0.04], [-0.45, 0.22], [-0.75, 0.42], [0, 0.5], [1, 0.42], [1.9, 0.26]], loops: 7, r: 0.17, spin: 1 },
  { spine: arc(0.55, 0.28, 0.12, 0.08, 200, 200 + 360 * 1.6, 2.4, 24), loops: 9, r: 0.13, spin: -1 },
  { spine: [[0, 0.04], [0.6, 0.45], [1.3, 0.12], [2, 0.46], [2.6, 0.18]], loops: 5, r: 0.24, spin: 1 },
];

function rings(rx: number, rz: number, cz: number): Pattern[] {
  return [
    { spine: arc(0, cz, rx, rz, 90, 90 + 340), loops: 9, r: 0.11, spin: 1 },
    { spine: arc(0, cz, rx, rz, 90, 90 - 340), loops: 9, r: 0.11, spin: -1 },
    { spine: arc(0, cz, rx, rz, 90, 90 + 400, 0.18, 14), loops: 11, r: 0.1, spin: 1 },
    { spine: arc(0, cz, rx * 1.05, rz, 90, -60), loops: 6, r: 0.14, spin: -1 },
    { spine: arc(0, cz, rx * 1.05, rz, 90, 240), loops: 6, r: 0.14, spin: 1 },
  ];
}

function patternPath(p: Pattern, rise: number, width: number): Path {
  const curve = new THREE.CatmullRomCurve3(
    p.spine.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const s = new THREE.Vector3();
  return (t, out) => {
    curve.getPointAt(t, s);
    const ramp = smooth(0.03, 0.16, t);
    const u = t * Math.PI * 2 * p.loops;
    const r = p.r * (0.8 + 0.25 * Math.sin(t * 23.7) + 0.15 * Math.sin(t * 7.1));
    const x = s.x + ramp * r * p.spin * Math.sin(u);
    const z = s.z + ramp * r * (1 - Math.cos(u));
    const y = width / 2 + 0.012 * Math.sin(u * 0.5) + (rise - width / 2) * (1 - smooth(0, 0.1, t));
    return out.set(x, y, z);
  };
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
  const sides = new Float32Array(samples * 6);
  const along = new Float32Array(samples * 2);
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
    sides.set([side.x, side.y, side.z, side.x, side.y, side.z], i * 6);
    const t = i / (samples - 1);
    along.set([t, t], i * 2);
  }
  const index: number[] = [];
  for (let i = 0; i < samples - 1; i++) {
    const v = i * 2;
    index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSide", new THREE.BufferAttribute(sides, 3));
  geo.setAttribute("aT", new THREE.BufferAttribute(along, 1));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function tapeMaterial() {
  const u = { uTime: { value: 0 }, uAmp: { value: 0 }, uSeed: { value: 0 } };
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#6e4428",
    roughness: 0.3,
    metalness: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.35,
    side: THREE.DoubleSide,
  });
  mat.userData.u = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute vec3 aSide;
attribute float aT;
uniform float uTime;
uniform float uAmp;
uniform float uSeed;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
float ft = smoothstep(0.0, 0.14, aT);
float sway = sin(uTime * 1.1 + aT * 21.0 + uSeed) * 0.6 + sin(uTime * 0.63 + aT * 8.0 + uSeed * 1.7) * 0.4;
transformed += aSide * (sway * uAmp * ft);
transformed.y += max(0.0, sin(uTime * 0.9 + aT * 13.0 + uSeed * 0.6)) * uAmp * 0.6 * ft;`,
      );
  };
  return mat;
}

export type SpillShape = { kind: "trail"; rise: number } | { kind: "ring"; rise: number; rx: number; rz: number; cz: number };

interface TapeSpillProps {
  amount: () => number;
  shape: SpillShape;
  width?: number;
  drift?: number;
  samples?: number;
}

export function TapeSpill({ amount, shape, width = 0.065, drift = 0, samples = 900 }: TapeSpillProps) {
  const key = JSON.stringify(shape);
  const geos = useMemo(() => {
    const s = JSON.parse(key) as SpillShape;
    const list = s.kind === "trail" ? TRAILS : rings(s.rx, s.rz, s.cz);
    return list.map((p) => ribbon(patternPath(p, s.rise, width), width, samples));
  }, [key, width, samples]);
  const mat = useMemo(() => tapeMaterial(), []);
  const mesh = useRef<THREE.Mesh>(null);
  const run = useRef({ on: false, last: -1 });

  useEffect(
    () => () => {
      geos.forEach((g) => g.dispose());
    },
    [geos],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const a = THREE.MathUtils.clamp(amount(), 0, 1);
    const r = run.current;
    const u = (m.material as THREE.Material).userData.u as { uTime: { value: number }; uAmp: { value: number }; uSeed: { value: number } };
    if (a > 0.001 && !r.on) {
      let pick = Math.floor(Math.random() * geos.length);
      if (pick === r.last) pick = (pick + 1 + Math.floor(Math.random() * (geos.length - 1))) % geos.length;
      r.last = pick;
      m.geometry = geos[pick];
      u.uSeed.value = Math.random() * 20;
    }
    r.on = a > 0.001;
    const n = Math.floor(a * (samples - 1));
    m.visible = n > 1;
    m.geometry.setDrawRange(0, n * 6);
    u.uTime.value = state.clock.elapsedTime;
    u.uAmp.value = drift * smooth(0.6, 1, a);
  });

  return <mesh ref={mesh} geometry={geos[0]} material={mat} visible={false} frustumCulled={false} />;
}
