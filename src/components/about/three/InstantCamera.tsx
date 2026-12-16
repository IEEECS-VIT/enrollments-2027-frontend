"use client";

import { forwardRef, useImperativeHandle, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { brandTexture } from "@/components/about/three/cameraTexture";

export const CAMERA_URL = "/models/polaroid.glb";
export const CAMERA_HEIGHT = 1.6;

export interface Piece {
  pivot: THREE.Group;
  home: THREE.Vector3;
  from: THREE.Vector3;
  spin: THREE.Euler;
  start: number;
}

export interface Slot {
  center: THREE.Vector3;
  width: number;
}

export interface CameraRig {
  root: THREE.Group;
  pieces: Piece[];
  slot: Slot;
  size: THREE.Vector3;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function islands(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  const idx = geo.index!;
  const key = new Map<string, number>();
  const weld = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(5)},${pos.getY(i).toFixed(5)},${pos.getZ(i).toFixed(5)}`;
    const hit = key.get(k);
    if (hit === undefined) {
      key.set(k, i);
      weld[i] = i;
    } else weld[i] = hit;
  }
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  const find = (a: number): number => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  for (let t = 0; t < idx.count; t += 3) {
    const a = find(weld[idx.getX(t)]);
    const b = find(weld[idx.getX(t + 1)]);
    const c = find(weld[idx.getX(t + 2)]);
    parent[b] = a;
    parent[find(c)] = a;
  }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < idx.count; t += 3) {
    const r = find(weld[idx.getX(t)]);
    let list = groups.get(r);
    if (!list) groups.set(r, (list = []));
    list.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  }
  return [...groups.values()];
}

function findSlot(root: THREE.Object3D, size: THREE.Vector3): Slot {
  root.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  const dir = new THREE.Vector3(0, 0, -1);
  const front = size.z / 2;
  const rows: { y: number; depth: number }[] = [];
  for (let y = 0.02; y < size.y * 0.35; y += 0.005) {
    rc.set(new THREE.Vector3(0, y, 10), dir);
    const h = rc.intersectObject(root, true)[0];
    rows.push({ y, depth: h ? front - h.point.z : 0 });
  }
  const frontZ = Math.max(...rows.map((r) => front - r.depth));
  let best = { y0: 0, y1: 0 };
  let run: { y0: number; y1: number } | null = null;
  for (const r of rows) {
    const deep = front - r.depth < frontZ - 0.06;
    if (deep) {
      run = run ? { y0: run.y0, y1: r.y } : { y0: r.y, y1: r.y };
      if (run.y1 - run.y0 > best.y1 - best.y0) best = run;
    } else run = null;
  }
  const y = best.y1 > best.y0 ? (best.y0 + best.y1) / 2 : size.y * 0.22;
  let x1 = 0;
  for (let x = 0; x < size.x / 2; x += 0.005) {
    rc.set(new THREE.Vector3(x, y, 10), dir);
    const h = rc.intersectObject(root, true)[0];
    if (!h || h.point.z > frontZ - 0.06) break;
    x1 = x;
  }
  return { center: new THREE.Vector3(0, y, frontZ - 0.08), width: Math.max(0.6, x1 * 2) };
}

const prepared = new WeakMap<THREE.Object3D, CameraRig>();

function prepare(scene: THREE.Object3D): CameraRig {
  const done = prepared.get(scene);
  if (done) return done;
  scene.updateMatrixWorld(true);
  let src: THREE.Mesh | null = null;
  scene.traverse((o) => {
    if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
  });
  const mesh = src as unknown as THREE.Mesh;
  const geo = (mesh.geometry as THREE.BufferGeometry).clone();
  geo.applyMatrix4(mesh.matrixWorld);
  geo.rotateY(Math.PI);
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const raw = box.getSize(new THREE.Vector3());
  const k = CAMERA_HEIGHT / raw.y;
  const c = box.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -box.min.y, -c.z);
  geo.scale(k, k, k);
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());

  const old = mesh.material as THREE.MeshStandardMaterial;
  const mat = new THREE.MeshStandardMaterial({
    map: old.map ? brandTexture(old.map.image as CanvasImageSource) : null,
    normalMap: old.normalMap,
    roughnessMap: old.roughnessMap,
    metalnessMap: old.metalnessMap,
    aoMap: old.aoMap,
    roughness: 1,
    metalness: 1,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    transparent: false,
  });

  const root = new THREE.Group();
  const whole = new THREE.Mesh(geo, mat);
  root.add(whole);
  const slot = findSlot(root, size);
  root.remove(whole);

  const pos = geo.getAttribute("position");
  const center = new THREE.Vector3(0, size.y / 2, 0);
  const rand = rng(7);
  const parts = islands(geo)
    .map((tris) => {
      const g = new THREE.BufferGeometry();
      for (const name of Object.keys(geo.attributes)) g.setAttribute(name, geo.getAttribute(name));
      g.setIndex(tris);
      const cen = new THREE.Vector3();
      const seen = new Set<number>();
      for (const i of tris) {
        if (seen.has(i)) continue;
        seen.add(i);
        cen.x += pos.getX(i);
        cen.y += pos.getY(i);
        cen.z += pos.getZ(i);
      }
      cen.divideScalar(seen.size);
      g.computeBoundingSphere();
      return { g, cen, tris: tris.length / 3 };
    })
    .sort((a, b) => b.tris - a.tris);

  const pieces: Piece[] = parts.map((p, rank) => {
    const pivot = new THREE.Group();
    pivot.position.copy(p.cen);
    const m = new THREE.Mesh(p.g, mat);
    m.position.copy(p.cen).negate();
    m.castShadow = true;
    m.receiveShadow = true;
    pivot.add(m);
    root.add(pivot);
    const d = p.cen.clone().sub(center);
    d.y *= 1.5;
    if (d.lengthSq() < 0.01) d.set(0, 1, 0);
    d.normalize();
    const small = p.tris < 40;
    const reach = rank === 0 ? 0.9 : small ? 1.2 + rand() * 0.6 : 1.5 + rand() * 1.1;
    const from = p.cen.clone().addScaledVector(d, reach);
    if (rank === 0) from.y -= 0.9;
    const spin = new THREE.Euler((rand() - 0.5) * 1.6, (rand() - 0.5) * 1.6, (rand() - 0.5) * 1.2);
    const start = rank === 0 ? 0 : small ? 0.5 + rand() * 0.08 : 0.04 + (rank / parts.length) * 0.42 + rand() * 0.05;
    return { pivot, home: p.cen.clone(), from, spin, start };
  });

  const rig = { root, pieces, slot, size };
  prepared.set(scene, rig);
  return rig;
}

export const InstantCamera = forwardRef<CameraRig>(function InstantCamera(_, ref) {
  const gltf = useGLTF(CAMERA_URL);
  const rig = useMemo(() => prepare(gltf.scene), [gltf.scene]);
  useImperativeHandle(ref, () => rig, [rig]);
  return <primitive object={rig.root} />;
});

useGLTF.preload(CAMERA_URL);
