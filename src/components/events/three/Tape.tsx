"use client";

import { forwardRef, useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { TapeEvent } from "@/components/events/eventsData";
import { TapeSpill } from "@/components/events/three/TapeSpill";
import { LABEL, WINDOW, labelTexture, plasticTexture, ribTexture } from "@/components/events/three/textures";

export const TAPE = { w: 1.5, h: 0.953, t: 0.18 } as const;
const REEL_X = 0.318;
const REEL_Y = 0.04;

export interface TapeMotion {
  speed: number;
  progress: number;
  spill: number;
}

function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const shared = (() => {
  let cache: ReturnType<typeof build> | null = null;
  function build() {
    const bevel = 0.014;
    const shellGeo = new THREE.ExtrudeGeometry(roundedRectShape(TAPE.w - bevel * 2, TAPE.h - bevel * 2, 0.03), {
      depth: TAPE.t - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 6,
    });
    shellGeo.translate(0, 0, -(TAPE.t - bevel * 2) / 2);
    const lipGeo = new THREE.ExtrudeGeometry(roundedRectShape(TAPE.w * 0.6, 0.16, 0.02), {
      depth: TAPE.t * 0.92,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    lipGeo.translate(0, -TAPE.h / 2 + 0.07, -TAPE.t * 0.46);
    const labelGeo = new THREE.PlaneGeometry(LABEL.x1 - LABEL.x0, LABEL.y1 - LABEL.y0);
    labelGeo.translate((LABEL.x0 + LABEL.x1) / 2, (LABEL.y0 + LABEL.y1) / 2, 0);
    const hubGeo = new THREE.CylinderGeometry(0.105, 0.105, TAPE.t * 0.78, 40, 1, true);
    hubGeo.rotateX(Math.PI / 2);
    const hubCapGeo = new THREE.RingGeometry(0.056, 0.105, 40);
    const holeGeo = new THREE.CylinderGeometry(0.056, 0.056, TAPE.t * 0.79, 32, 1, true);
    holeGeo.rotateX(Math.PI / 2);
    const toothGeo = new THREE.BoxGeometry(0.02, 0.028, TAPE.t * 0.7);
    const packGeo = new THREE.CylinderGeometry(1, 1, TAPE.t * 0.52, 64);
    packGeo.rotateX(Math.PI / 2);
    const rollerGeo = new THREE.CylinderGeometry(0.034, 0.034, TAPE.t * 0.6, 24);
    rollerGeo.rotateX(Math.PI / 2);
    const screwGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.01, 20);
    screwGeo.rotateX(Math.PI / 2);
    const slotGeo = new THREE.BoxGeometry(0.03, 0.005, 0.004);
    const stripGeo = new THREE.BoxGeometry(1, 0.004, TAPE.t * 0.5);
    const padGeo = new THREE.BoxGeometry(0.07, 0.03, TAPE.t * 0.5);

    const grain = plasticTexture();
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#3a3c43",
      map: grain,
      roughness: 0.72,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: 0.35,
      specularIntensity: 0.35,
    });
    const ribs = ribTexture();
    ribs.repeat.set(1, 1);
    const ribMat = new THREE.MeshPhysicalMaterial({ color: "#2f3137", roughness: 0.8, bumpMap: ribs, bumpScale: 1.2, specularIntensity: 0.35 });
    const ribGeo = new THREE.PlaneGeometry(0.62, 0.11);
    const glassMat = new THREE.MeshPhysicalMaterial({ color: "#2b2d33", roughness: 0.8, specularIntensity: 0.3 });
    const windowGeo = new THREE.PlaneGeometry(WINDOW.x1 - WINDOW.x0, WINDOW.y1 - WINDOW.y0);
    windowGeo.translate((WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, 0);
    const capFaceGeo = new THREE.CircleGeometry(0.105, 40);
    const hub = new THREE.MeshPhysicalMaterial({ color: "#efece4", roughness: 0.8, side: THREE.DoubleSide });
    const dark = new THREE.MeshPhysicalMaterial({ color: "#121318", roughness: 0.5, side: THREE.DoubleSide });
    const tape = new THREE.MeshPhysicalMaterial({ color: "#3b2517", roughness: 0.7 });
    const rubber = new THREE.MeshPhysicalMaterial({ color: "#1a1a1d", roughness: 0.75 });
    const screw = new THREE.MeshPhysicalMaterial({ color: "#8d939c", metalness: 0.4, roughness: 0.7 });
    const felt = new THREE.MeshPhysicalMaterial({ color: "#d9cfb8", roughness: 1 });
    return { shellGeo, lipGeo, labelGeo, hubGeo, hubCapGeo, holeGeo, toothGeo, packGeo, rollerGeo, screwGeo, slotGeo, stripGeo, padGeo, windowGeo, capFaceGeo, ribGeo, ribMat, shell, glassMat, hub, dark, tape, rubber, screw, felt };
  }
  return () => (cache ??= build());
})();

interface TapeProps {
  event: TapeEvent;
  seed: number;
  motion: MutableRefObject<TapeMotion>;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

const SCREWS: [number, number][] = [
  [-0.69, 0.425],
  [0.69, 0.425],
  [-0.69, -0.425],
  [0.69, -0.425],
  [0, -0.27],
];

export const Tape = forwardRef<THREE.Group, TapeProps>(function Tape({ event, seed, motion, onClick, onPointerOver, onPointerOut }, ref) {
  const g = shared();
  const reels = useRef<(THREE.Group | null)[]>([]);
  const packs = useRef<(THREE.Mesh | null)[]>([]);

  const labels = useMemo(() => {
    const front = new THREE.MeshPhysicalMaterial({ roughness: 0.78, alphaTest: 0.5, transparent: false });
    const back = front.clone();
    return { front, back };
  }, []);

  useEffect(() => {
    let alive = true;
    const make = () => {
      if (!alive) return;
      labels.front.map = labelTexture(event, "A", seed);
      labels.back.map = labelTexture(event, "B", seed + 1);
      labels.front.needsUpdate = true;
      labels.back.needsUpdate = true;
    };
    if (document.fonts?.ready) document.fonts.ready.then(make);
    else make();
    return () => {
      alive = false;
      labels.front.map?.dispose();
      labels.back.map?.dispose();
    };
  }, [event, seed, labels]);

  useFrame((_, dt) => {
    const m = motion.current;
    const step = Math.min(dt, 0.05) * m.speed;
    reels.current.forEach((r) => {
      if (r) r.rotation.z -= step;
    });
    const p = THREE.MathUtils.clamp(m.progress, 0, 1);
    const left = 0.13 + 0.21 * (1 - p);
    const right = 0.13 + 0.21 * p;
    const [a, b] = packs.current;
    if (a) a.scale.set(left, left, 1);
    if (b) b.scale.set(right, right, 1);
  });

  return (
    <group ref={ref} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <group position={[0.12, -TAPE.h / 2, -(TAPE.t / 2 + 0.22)]} rotation={[Math.PI / 2, 0, 0]}>
        <TapeSpill amount={() => motion.current.spill} shape={{ kind: "ring", rise: TAPE.t / 2 + 0.22, rx: TAPE.w / 2 + 0.4, rz: TAPE.h / 2 + 0.32, cz: -TAPE.h / 2 }} width={0.13} drift={0.045} />
      </group>
      <mesh geometry={g.shellGeo} material={g.shell} />
      <mesh geometry={g.lipGeo} material={g.shell} />
      <mesh geometry={g.labelGeo} material={labels.front} position={[0, 0, TAPE.t / 2 + 0.0015]} />
      <mesh geometry={g.windowGeo} material={g.glassMat} position={[0, 0, TAPE.t / 2 + 0.001]} />
      <mesh geometry={g.ribGeo} material={g.ribMat} position={[0, -0.335, TAPE.t / 2 + 0.0008]} />
      <mesh geometry={g.labelGeo} material={labels.back} position={[0, 0, -TAPE.t / 2 - 0.0015]} rotation={[0, Math.PI, 0]} />
      {[-REEL_X, REEL_X].map((x, i) => (
        <group key={x} position={[x, REEL_Y, 0]}>
          <mesh
            ref={(el) => {
              packs.current[i] = el;
            }}
            geometry={g.packGeo}
            material={g.tape}
          />
          <group
            ref={(el) => {
              reels.current[i] = el;
            }}
          >
            <mesh geometry={g.hubGeo} material={g.hub} />
            <mesh geometry={g.capFaceGeo} material={g.tape} position={[0, 0, TAPE.t / 2 + 0.0011]} scale={1.55} />
            <mesh geometry={g.hubCapGeo} material={g.hub} position={[0, 0, TAPE.t / 2 + 0.0013]} />
            <mesh geometry={g.hubCapGeo} material={g.hub} position={[0, 0, -TAPE.t * 0.39]} rotation={[0, Math.PI, 0]} />
            <mesh geometry={g.holeGeo} material={g.dark} />
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const a = (k / 6) * Math.PI * 2;
              return <mesh key={k} geometry={g.toothGeo} material={g.hub} position={[Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0]} rotation={[0, 0, a + Math.PI / 2]} />;
            })}
          </group>
        </group>
      ))}
      <mesh geometry={g.stripGeo} material={g.tape} position={[0, -0.415, 0]} scale={[0.86, 1, 1]} />
      {[-0.27, 0.27].map((x) => (
        <mesh key={x} geometry={g.rollerGeo} material={g.rubber} position={[x, -0.38, 0]} />
      ))}
      {[-0.43, 0.43].map((x) => (
        <mesh key={x} geometry={g.rollerGeo} material={g.hub} position={[x, -0.39, 0]} scale={[0.7, 0.7, 1]} />
      ))}
      <mesh geometry={g.padGeo} material={g.felt} position={[0, -0.44, 0]} />
      {SCREWS.flatMap(([x, y]) =>
        [1, -1].map((side) => (
          <group key={`${x}-${y}-${side}`} position={[x, y, side * (TAPE.t / 2 + 0.006)]}>
            <mesh geometry={g.screwGeo} material={g.screw} />
            <mesh geometry={g.slotGeo} material={g.dark} position={[0, 0, side * 0.005]} rotation={[0, 0, 0.6 + x]} />
          </group>
        )),
      )}
    </group>
  );
});
