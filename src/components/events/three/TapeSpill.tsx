"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Pt = [number, number];
type Node = { p: THREE.Vector3; w: THREE.Vector3 };

interface Trail {
  spine: Pt[];
  loops: number;
  r: number;
  spin: 1 | -1;
}

interface Wrap {
  angle: number;
  turns: number;
  spin: 1 | -1;
  seed: number;
}

const Z = new THREE.Vector3(0, 0, 1);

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

const TRAILS: Trail[] = [
  { spine: [[0, 0.04], [0.9, 0.3], [1.8, 0.24], [2.7, 0.1]], loops: 7, r: 0.2, spin: 1 },
  { spine: [[0, 0.04], [0.5, 0.38], [1.3, 0.48], [2.1, 0.3], [2.5, 0.05]], loops: 6, r: 0.21, spin: -1 },
  { spine: [[0, 0.04], [-0.45, 0.22], [-0.75, 0.42], [0, 0.5], [1, 0.42], [1.9, 0.26]], loops: 7, r: 0.17, spin: 1 },
  { spine: arc(0.55, 0.28, 0.12, 0.08, 200, 200 + 360 * 1.6, 2.4, 24), loops: 9, r: 0.13, spin: -1 },
  { spine: [[0, 0.04], [0.6, 0.45], [1.3, 0.12], [2, 0.46], [2.6, 0.18]], loops: 5, r: 0.24, spin: 1 },
];

const HOVER_WRAPS: Wrap[] = [
  { angle: 0, turns: 2.2, spin: 1, seed: 1 },
  { angle: 90, turns: 1.6, spin: -1, seed: 2 },
  { angle: 32, turns: 2.4, spin: -1, seed: 3 },
  { angle: -38, turns: 2, spin: 1, seed: 4 },
  { angle: 62, turns: 1.8, spin: 1, seed: 5 },
  { angle: -70, turns: 2.6, spin: -1, seed: 6 },
];

const PLAYER_WRAPS: Wrap[] = [
  { angle: 0, turns: 2, spin: 1, seed: 1 },
  { angle: 24, turns: 1, spin: -1, seed: 2 },
  { angle: -28, turns: 2, spin: 1, seed: 3 },
  { angle: 12, turns: 3, spin: -1, seed: 4 },
  { angle: -14, turns: 1, spin: 1, seed: 5 },
];

function squircle(c: number, s: number, n = 4): [number, number] {
  const e = 2 / n;
  return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e];
}

function wrapNodes(box: { w: number; h: number; t: number }, wrap: Wrap, margin: number, tail: number, count: number): Node[] {
  const a = new THREE.Vector3(Math.cos(THREE.MathUtils.degToRad(wrap.angle)), Math.sin(THREE.MathUtils.degToRad(wrap.angle)), 0);
  const b = new THREE.Vector3(-a.y, a.x, 0);
  const extA = Math.abs(a.x) * (box.w / 2) + Math.abs(a.y) * (box.h / 2);
  const extB = Math.abs(b.x) * (box.w / 2) + Math.abs(b.y) * (box.h / 2);
  const rb = extB + margin;
  const rz = box.t / 2 + margin;
  const exit = new THREE.Vector3(0, -box.h / 2 - 0.01, 0);
  const startA = (a.y > 0.05 ? -1 : a.y < -0.05 ? 1 : -1) * 0.75 * extA;
  const phase0 = b.y >= 0 ? Math.PI : 0;
  const out: Node[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const phi = phase0 + wrap.spin * Math.PI * 2 * wrap.turns * t;
    const along = THREE.MathUtils.lerp(startA, -startA, t);
    const wob = 1 + 0.07 * Math.sin(t * 9 + wrap.seed) + tail * smooth(0.86, 1, t);
    const [cu, sv] = squircle(Math.cos(phi), Math.sin(phi));
    const p = new THREE.Vector3()
      .addScaledVector(a, along)
      .addScaledVector(b, rb * wob * cu)
      .addScaledVector(Z, rz * wob * sv);
    p.lerp(exit, 1 - smooth(0, 0.06, t));
    out.push({ p, w: a.clone() });
  }
  return out;
}

function trailNodes(trail: Trail, width: number, count: number, from = 0): Node[] {
  const curve = new THREE.CatmullRomCurve3(
    trail.spine.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const s = new THREE.Vector3();
  const out: Node[] = [];
  for (let i = 0; i < count; i++) {
    const t = THREE.MathUtils.lerp(from, 1, i / (count - 1));
    curve.getPointAt(t, s);
    const ramp = smooth(0.03, 0.16, t);
    const u = t * Math.PI * 2 * trail.loops;
    const r = trail.r * (0.8 + 0.25 * Math.sin(t * 23.7) + 0.15 * Math.sin(t * 7.1));
    const x = s.x + ramp * r * trail.spin * Math.sin(u);
    const z = s.z + ramp * r * (1 - Math.cos(u));
    out.push({ p: new THREE.Vector3(x, width / 2 + 0.012 * Math.sin(u * 0.5), z), w: new THREE.Vector3(0, 1, 0) });
  }
  return out;
}

function playerNodes(box: { w: number; h: number; t: number; floor: number; exitX: number }, wrap: Wrap, trail: Trail, width: number): Node[] {
  const wrapped = wrapNodes(box, wrap, 0.08, 0.15, 1600);
  const toPlayer = (n: Node): Node => ({
    p: new THREE.Vector3(n.p.x + box.exitX, -box.h / 2 - 0.06 - n.p.z, box.floor + n.p.y),
    w: new THREE.Vector3(n.w.x, -n.w.z, n.w.y),
  });
  const floor = trailNodes(trail, width, 1800, 0.06).map(toPlayer);
  const end = wrapped[wrapped.length - 1].p;
  const land = floor[0].p;
  const bridgeCurve = new THREE.CatmullRomCurve3([
    end,
    new THREE.Vector3(end.x, Math.min(end.y, -box.h / 2 - 0.05), end.z),
    new THREE.Vector3((end.x + land.x) / 2, -box.h / 2 - 0.08, (box.floor + width) * 0.5),
    land,
  ]);
  const bridge: Node[] = [];
  for (let i = 1; i < 120; i++) {
    const f = i / 120;
    const w = new THREE.Vector3().lerpVectors(wrapped[wrapped.length - 1].w, Z, smooth(0.2, 0.9, f)).normalize();
    bridge.push({ p: bridgeCurve.getPoint(f), w });
  }
  return [...wrapped, ...bridge, ...floor];
}

function ribbon(nodes: Node[], width: number, samples: number) {
  const lens = [0];
  for (let i = 1; i < nodes.length; i++) lens.push(lens[i - 1] + nodes[i].p.distanceTo(nodes[i - 1].p));
  const total = lens[lens.length - 1];
  const even: Node[] = [];
  let j = 0;
  for (let i = 0; i < samples; i++) {
    const d = (i / (samples - 1)) * total;
    while (j < nodes.length - 2 && lens[j + 1] < d) j++;
    const f = (d - lens[j]) / Math.max(1e-6, lens[j + 1] - lens[j]);
    even.push({ p: nodes[j].p.clone().lerp(nodes[j + 1].p, f), w: nodes[j].w.clone().lerp(nodes[j + 1].w, f).normalize() });
  }

  const pos = new Float32Array(samples * 6);
  const sides = new Float32Array(samples * 6);
  const along = new Float32Array(samples * 2);
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const a = even[Math.max(0, i - 1)].p;
    const b = even[Math.min(samples - 1, i + 1)].p;
    tan.subVectors(b, a).normalize();
    side.crossVectors(tan, even[i].w);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(side, tan).normalize();
    const lean = 0.3 * Math.sin(i * 0.037) * smooth(0.04, 0.2, i / samples);
    up.multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean)).multiplyScalar(width / 2);
    const p = even[i].p;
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
transformed += aSide * (sway * uAmp * ft);`,
      );
  };
  return mat;
}

export type SpillShape =
  | { kind: "player"; w: number; h: number; t: number; floor: number; exitX: number }
  | { kind: "wrap"; w: number; h: number; t: number };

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
    if (s.kind === "player") return PLAYER_WRAPS.map((w, i) => ribbon(playerNodes(s, w, TRAILS[i % TRAILS.length], width), width, samples));
    return HOVER_WRAPS.map((w) => ribbon(wrapNodes(s, w, 0.05, 0.22, 2400), width, samples));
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
