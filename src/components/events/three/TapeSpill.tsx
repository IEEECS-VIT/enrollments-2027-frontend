"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Node = { p: THREE.Vector3; w: THREE.Vector3; o?: THREE.Vector3 };

export interface Box {
  cx: number;
  cy: number;
  cz: number;
  w: number;
  h: number;
  t: number;
}

interface Orbit {
  turns: number;
  spin: 1 | -1;
  gap: number;
  lift: number;
  waves: number;
  loops: number;
  r: number;
  curl: "flat" | "spring";
  seed: number;
}

const Z = new THREE.Vector3(0, 0, 1);

function smooth(a: number, b: number, x: number) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

const HOVER_ORBITS: Orbit[] = [
  { turns: 1.1, spin: 1, gap: 0.18, lift: 0.16, waves: 2, loops: 8, r: 0.19, curl: "flat", seed: 1 },
  { turns: 1.2, spin: -1, gap: 0.2, lift: 0.18, waves: 1.5, loops: 7, r: 0.2, curl: "spring", seed: 2 },
  { turns: 1, spin: 1, gap: 0.16, lift: 0.15, waves: 2.5, loops: 9, r: 0.17, curl: "flat", seed: 3 },
  { turns: 1.3, spin: -1, gap: 0.2, lift: 0.2, waves: 2, loops: 8, r: 0.18, curl: "spring", seed: 4 },
  { turns: 0.95, spin: 1, gap: 0.19, lift: 0.16, waves: 1, loops: 7, r: 0.21, curl: "flat", seed: 5 },
  { turns: 1.15, spin: -1, gap: 0.17, lift: 0.17, waves: 3, loops: 9, r: 0.18, curl: "spring", seed: 6 },
];

const PLAYER_ORBITS: Orbit[] = [
  { turns: 1.05, spin: -1, gap: 0.26, lift: 0.16, waves: 2, loops: 9, r: 0.25, curl: "flat", seed: 1 },
  { turns: 1.2, spin: 1, gap: 0.28, lift: 0.17, waves: 1.5, loops: 8, r: 0.26, curl: "spring", seed: 2 },
  { turns: 0.95, spin: -1, gap: 0.24, lift: 0.15, waves: 2.5, loops: 10, r: 0.23, curl: "flat", seed: 3 },
  { turns: 1.3, spin: 1, gap: 0.3, lift: 0.18, waves: 2, loops: 9, r: 0.24, curl: "spring", seed: 4 },
  { turns: 1.1, spin: -1, gap: 0.27, lift: 0.16, waves: 1, loops: 8, r: 0.27, curl: "flat", seed: 5 },
];

function squircle(c: number, s: number): [number, number] {
  return [Math.sign(c) * Math.sqrt(Math.abs(c)), Math.sign(s) * Math.sqrt(Math.abs(s))];
}

interface OrbitOpts {
  exit: "bottom" | "right";
  width: number;
  floor: number;
  count: number;
}

function orbitNodes(box: Box, o: Orbit, opts: OrbitOpts): Node[] {
  const c = new THREE.Vector3(box.cx, box.cy, box.cz);
  const hx = box.w / 2;
  const hy = box.h / 2;
  const hz = box.t / 2;
  const m = opts.width * 0.6 + 0.012;
  const rx = hx + o.gap;
  const ry = hy + o.gap;
  const az = hz + o.lift;
  const phi0 = opts.exit === "bottom" ? -Math.PI / 2 : 0.12;
  const exit = opts.exit === "bottom" ? new THREE.Vector3(c.x, c.y - hy - m, c.z) : new THREE.Vector3(c.x + hx + m, c.y + hy * 0.1, c.z);
  const zph = o.seed * 1.7;

  const spine = (t: number, out: THREE.Vector3) => {
    const phi = phi0 + o.spin * Math.PI * 2 * o.turns * t;
    const [sx, sy] = squircle(Math.cos(phi), Math.sin(phi));
    const wob = 1 + 0.08 * Math.sin(t * 5 + o.seed);
    const z = az * (0.35 + 0.65 * Math.sin(Math.PI * 2 * o.waves * t + zph)) * smooth(0, 0.18, t);
    return out.set(c.x + rx * wob * sx, c.y + ry * wob * sy, c.z + z);
  };

  const pts: THREE.Vector3[] = [];
  const curlAxis: THREE.Vector3[] = [];
  const S = new THREE.Vector3();
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const T = new THREE.Vector3();
  const R = new THREE.Vector3();
  for (let i = 0; i < opts.count; i++) {
    const t = i / (opts.count - 1);
    spine(t, S);
    T.subVectors(spine(Math.min(1, t + 1e-3), A), spine(Math.max(0, t - 1e-3), B)).normalize();
    R.set(S.x - c.x, S.y - c.y, 0).normalize();
    const u = Math.PI * 2 * o.loops * t;
    const r = o.r * (0.85 + 0.3 * Math.sin(t * 13 + o.seed)) * smooth(0.03, 0.16, t);
    const bend = o.curl === "flat" ? R.clone().negate() : Z.clone().multiplyScalar(Math.sin(u * 0.13 + o.seed) >= 0 ? 1 : -1);
    const p = S.clone().addScaledVector(T, r * Math.sin(u)).addScaledVector(bend, r * (1 - Math.cos(u)));
    p.lerp(exit, 1 - smooth(0, 0.08, t));
    pts.push(p);
    curlAxis.push(o.curl === "flat" ? Z.clone() : R.clone());
  }

  const normals: (THREE.Vector3 | undefined)[] = [];
  for (const p of pts) {
    if (p.z < opts.floor + opts.width * 0.6) p.z = opts.floor + opts.width * 0.6;
    const q = p.clone().sub(c);
    const ex = hx + m;
    const ey = hy + m;
    const ez = hz + m;
    if (Math.abs(q.x) < ex && Math.abs(q.y) < ey && Math.abs(q.z) < ez) {
      const dx = ex - Math.abs(q.x);
      const dy = ey - Math.abs(q.y);
      const dz = ez - Math.abs(q.z);
      const n = new THREE.Vector3();
      if (dz <= dx && dz <= dy) n.set(0, 0, q.z >= 0 ? 1 : -1);
      else if (dx <= dy) n.set(q.x >= 0 ? 1 : -1, 0, 0);
      else n.set(0, q.y >= 0 ? 1 : -1, 0);
      if (n.z) p.z = c.z + n.z * ez;
      else if (n.x) p.x = c.x + n.x * ex;
      else p.y = c.y + n.y * ey;
      normals.push(n);
    } else normals.push(undefined);
  }

  const raw: THREE.Vector3[] = pts.map((p, i) => {
    const n = normals[i];
    if (!n) return curlAxis[i];
    T.subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]);
    const w = new THREE.Vector3().crossVectors(n, T);
    return w.lengthSq() > 1e-8 ? w.normalize() : curlAxis[i];
  });
  const out: Node[] = [];
  for (let i = 0; i < pts.length; i++) {
    const w = new THREE.Vector3();
    for (let k = -8; k <= 8; k++) {
      const v = raw[THREE.MathUtils.clamp(i + k, 0, raw.length - 1)];
      w.addScaledVector(v, w.lengthSq() > 0 && w.dot(v) < 0 ? -1 : 1);
    }
    out.push({ p: pts[i], w: w.normalize(), o: normals[i] });
  }
  return out;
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
    even.push({ p: nodes[j].p.clone().lerp(nodes[j + 1].p, f), w: nodes[j].w.clone().lerp(nodes[j + 1].w, f).normalize(), o: (f < 0.5 ? nodes[j] : nodes[j + 1]).o });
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
    const facing = even[i].o;
    if (facing && side.dot(facing) < 0) side.negate();
    up.crossVectors(side, tan).normalize();
    const lean = facing ? 0 : 0.3 * Math.sin(i * 0.037) * smooth(0.04, 0.2, i / samples);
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
transformed += aSide * ((0.5 + 0.5 * sway) * uAmp * ft);`,
      );
  };
  return mat;
}

export type SpillShape = { kind: "orbit"; box: Box; exit: "bottom" | "right"; floor: number; set: "player" | "hover" };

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
    const list = s.set === "player" ? PLAYER_ORBITS : HOVER_ORBITS;
    return list.map((o) => ribbon(orbitNodes(s.box, o, { exit: s.exit, width, floor: s.floor, count: 2600 }), width, samples));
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
