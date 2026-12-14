"use client";

import { forwardRef, useImperativeHandle, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { scratchTexture } from "@/components/events/three/textures";

export const PLAYER_URL = "/models/player.glb";
export const PLAYER = { w: 1.33, h: 2.03, t: 0.425, back: 0.213 } as const;

export type KeyName = "rew" | "ff" | "play" | "stop" | "hold";

const KEY_MESH: Record<KeyName, string> = {
  rew: "Button2",
  ff: "Button3",
  play: "Button4",
  stop: "Button5",
  hold: "Button1",
};
const KEY_TRAVEL: Record<KeyName, [number, number, number]> = {
  rew: [-0.026, 0, 0],
  ff: [-0.026, 0, 0],
  play: [-0.026, 0, 0],
  stop: [-0.026, 0, 0],
  hold: [0.045, 0, 0],
};
const DOOR_PARTS = ["Walkman3", "Inside11", "Inside12"];
const RAIL_PARTS = ["Walkman1", "Front_panel", "Cap", "Button2", "Button3", "Button4", "Button5", "Slider1", "Slider2", "Slider3", "Minijack", "Cylinder041", "Jack"];
const HIDE_WHEN_LOADED = ["Inside3"];
const GLASS_UV = { u0: 0 / 1024, u1: 268 / 1024, v0: 520 / 1024, v1: 632 / 1024 };
const LED_UV = [247 / 1024, 784 / 1024] as const;
const HINGE = new THREE.Vector3(-0.655, 0, 0.14);
const SEAT = new THREE.Vector3(-0.13, -0.15, 0.084);

export interface KeyRig {
  mesh: THREE.Object3D;
  rest: THREE.Vector3;
  down: THREE.Vector3;
}

export interface PlayerParts {
  model: THREE.Group;
  door: THREE.Group;
  seat: THREE.Object3D;
  keys: Record<KeyName, KeyRig>;
  led: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  cavity: THREE.Object3D[];
}

function baseName(o: THREE.Object3D) {
  return o.name.replace(/_low\.?001.*$/, "").replace(/_Walkman_0$/, "").replace(/\./g, "");
}

function splitGlass(mesh: THREE.Mesh) {
  const geo = mesh.geometry as THREE.BufferGeometry;
  const uv = geo.getAttribute("uv");
  if (!uv) return false;
  const index = geo.index ? Array.from(geo.index.array) : Array.from({ length: geo.getAttribute("position").count }, (_, i) => i);
  const keep: number[] = [];
  const glass: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    let u = 0;
    let v = 0;
    for (let k = 0; k < 3; k++) {
      u += uv.getX(index[i + k]);
      v += uv.getY(index[i + k]);
    }
    u /= 3;
    v /= 3;
    const target = u >= GLASS_UV.u0 && u <= GLASS_UV.u1 && v >= GLASS_UV.v0 && v <= GLASS_UV.v1 ? glass : keep;
    target.push(index[i], index[i + 1], index[i + 2]);
  }
  if (!glass.length) return false;
  geo.setIndex([...keep, ...glass]);
  geo.clearGroups();
  geo.addGroup(0, keep.length, 0);
  geo.addGroup(keep.length, glass.length, 1);
  return true;
}

function findByUV(root: THREE.Object3D, u: number, v: number) {
  const a = new THREE.Vector2();
  const b = new THREE.Vector2();
  const c = new THREE.Vector2();
  const p = new THREE.Vector2(u, v);
  const bary = new THREE.Vector3();
  const tri = new THREE.Triangle();
  let hit: { point: THREE.Vector3; normal: THREE.Vector3 } | null = null;
  root.traverse((o) => {
    if (hit || !(o as THREE.Mesh).isMesh) return;
    const mesh = o as THREE.Mesh;
    const geo = mesh.geometry as THREE.BufferGeometry;
    const uv = geo.getAttribute("uv");
    const pos = geo.getAttribute("position");
    if (!uv) return;
    const idx = geo.index;
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i < count; i += 3) {
      const i0 = idx ? idx.getX(i) : i;
      const i1 = idx ? idx.getX(i + 1) : i + 1;
      const i2 = idx ? idx.getX(i + 2) : i + 2;
      a.fromBufferAttribute(uv as THREE.BufferAttribute, i0);
      b.fromBufferAttribute(uv as THREE.BufferAttribute, i1);
      c.fromBufferAttribute(uv as THREE.BufferAttribute, i2);
      THREE.Triangle.getBarycoord(new THREE.Vector3(p.x, p.y, 0), new THREE.Vector3(a.x, a.y, 0), new THREE.Vector3(b.x, b.y, 0), new THREE.Vector3(c.x, c.y, 0), bary);
      if (bary.x < 0 || bary.y < 0 || bary.z < 0) continue;
      const pa = new THREE.Vector3().fromBufferAttribute(pos as THREE.BufferAttribute, i0).applyMatrix4(mesh.matrixWorld);
      const pb = new THREE.Vector3().fromBufferAttribute(pos as THREE.BufferAttribute, i1).applyMatrix4(mesh.matrixWorld);
      const pc = new THREE.Vector3().fromBufferAttribute(pos as THREE.BufferAttribute, i2).applyMatrix4(mesh.matrixWorld);
      tri.set(pa, pb, pc);
      const point = pa.multiplyScalar(bary.x).add(pb.multiplyScalar(bary.y)).add(pc.multiplyScalar(bary.z));
      hit = { point, normal: tri.getNormal(new THREE.Vector3()) };
      return;
    }
  });
  return hit as { point: THREE.Vector3; normal: THREE.Vector3 } | null;
}

const prepared = new WeakMap<THREE.Object3D, PlayerParts>();

function prepare(model: THREE.Group): PlayerParts {
  const done = prepared.get(model);
  if (done) return done;
  model.updateMatrixWorld(true);

  let source: THREE.MeshStandardMaterial | null = null;
  model.traverse((o) => {
    if (!source && (o as THREE.Mesh).isMesh) source = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
  });
  const src = source as unknown as THREE.MeshStandardMaterial;
  const scratches = scratchTexture();
  const common = {
    map: src.map,
    normalMap: src.normalMap,
    normalScale: new THREE.Vector2(1, 1),
    roughnessMap: src.roughnessMap,
    metalnessMap: src.metalnessMap,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    transparent: false,
  };
  const body = new THREE.MeshPhysicalMaterial({
    ...common,
    metalness: 0.75,
    roughness: 0.95,
    clearcoat: 0.3,
    clearcoatRoughness: 0.35,
    clearcoatRoughnessMap: scratches,
    envMapIntensity: 1.05,
  });
  const rail = new THREE.MeshPhysicalMaterial({
    ...common,
    metalness: 1,
    roughness: 0.62,
    anisotropy: 0.85,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 1.25,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#c3cbd8",
    transmission: 0.9,
    thickness: 0.04,
    ior: 1.5,
    roughness: 0.06,
    metalness: 0,
    attenuationColor: "#5a6579",
    attenuationDistance: 0.35,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.FrontSide,
  });

  const byName = new Map<string, THREE.Mesh>();
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const name = baseName(mesh);
    byName.set(name, mesh);
    const isRail = RAIL_PARTS.some((r) => name === r || name.startsWith(r));
    const mat = isRail ? rail : body;
    mesh.material = splitGlass(mesh) ? [mat, glass] : mat;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  const door = new THREE.Group();
  door.name = "door-pivot";
  door.position.copy(HINGE);
  model.add(door);
  door.updateMatrixWorld(true);
  DOOR_PARTS.forEach((n) => {
    const m = byName.get(n);
    if (m) door.attach(m);
  });

  const seat = new THREE.Object3D();
  seat.name = "seat";
  seat.position.copy(SEAT);
  seat.rotation.set(0, 0, Math.PI / 2);
  model.add(seat);

  const keys = {} as Record<KeyName, KeyRig>;
  (Object.keys(KEY_MESH) as KeyName[]).forEach((k) => {
    const mesh = byName.get(KEY_MESH[k])!;
    mesh.userData.key = k;
    const rest = mesh.position.clone();
    const worldRest = mesh.getWorldPosition(new THREE.Vector3());
    const worldDown = worldRest.clone().add(new THREE.Vector3(...KEY_TRAVEL[k]));
    const down = mesh.parent!.worldToLocal(worldDown);
    keys[k] = { mesh, rest, down };
  });

  const ledGeo = new THREE.SphereGeometry(0.009, 16, 12);
  const ledMat = new THREE.MeshStandardMaterial({ color: "#3a0b08", emissive: new THREE.Color("#ff3a24"), emissiveIntensity: 0.2, roughness: 0.3, toneMapped: false });
  const led = new THREE.Mesh(ledGeo, ledMat);
  const ledHit = findByUV(model, LED_UV[0], LED_UV[1]);
  if (ledHit) led.position.copy(ledHit.point).addScaledVector(ledHit.normal, 0.004);
  else led.position.set(-0.45, 0.9, 0.2);
  model.add(led);

  const cavity = HIDE_WHEN_LOADED.map((n) => byName.get(n)).filter(Boolean) as THREE.Object3D[];

  const parts = { model, door, seat, keys, led, cavity };
  prepared.set(model, parts);
  return parts;
}

interface PlayerProps {
  onKey?: (k: KeyName) => void;
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
}

export const Player = forwardRef<PlayerParts, PlayerProps>(function Player({ onKey, onPointerDown }, ref) {
  const gltf = useGLTF(PLAYER_URL);
  const parts = useMemo(() => prepare(gltf.scene as THREE.Group), [gltf.scene]);
  useImperativeHandle(ref, () => parts, [parts]);

  return (
    <primitive
      object={parts.model}
      onPointerDown={onPointerDown}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        const k = e.object.userData.key as KeyName | undefined;
        if (k) {
          e.stopPropagation();
          onKey?.(k);
        }
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (e.object.userData.key) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    />
  );
});

useGLTF.preload(PLAYER_URL);
