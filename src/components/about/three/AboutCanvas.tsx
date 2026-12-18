"use client";

import { Suspense, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { InstantCamera, type CameraRig } from "@/components/about/three/InstantCamera";
import { PRINT, Print } from "@/components/about/three/Print";
import { CARD_MOVE, type AboutProgress } from "@/components/about/phases";
import { ABOUT_CARDS } from "@/components/about/copy";

export interface AboutCanvasProps {
  progress: MutableRefObject<AboutProgress>;
  reduced: boolean;
  onReady: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VIEWS = {
  wide: { pos: new THREE.Vector3(-3.2, 3.6, 7.8), look: new THREE.Vector3(1.0, 0.8, 0) },
  built: { pos: new THREE.Vector3(-1.4, 1.9, 6.4), look: new THREE.Vector3(0.9, 0.8, 0) },
  eject: { pos: new THREE.Vector3(-0.9, 1.75, 6.2), look: new THREE.Vector3(1.0, 0.7, 0.8) },
  focus: { pos: new THREE.Vector3(0.2, 1.75, 8.1), look: new THREE.Vector3(1.35, 1.35, 3.4) },
  portrait: { pos: new THREE.Vector3(0.7, 3.0, 11.0), look: new THREE.Vector3(0.75, 0.2, 2.6) },
  wideP: { pos: new THREE.Vector3(-2.6, 4.4, 13.5), look: new THREE.Vector3(0.3, 0.9, 0) },
  builtP: { pos: new THREE.Vector3(-0.6, 2.4, 10.5), look: new THREE.Vector3(0.3, 0.9, 0) },
  ejectP: { pos: new THREE.Vector3(-0.2, 2.4, 10.0), look: new THREE.Vector3(0.45, 0.7, 0.8) },
};

const FOCUS = {
  land: { pos: new THREE.Vector3(1.6, 1.42, 3.4), scale: 1.55 },
  portrait: { pos: new THREE.Vector3(0.8, 0.9, 6.0), scale: 1.1 },
};

const YAW = 0.36;
const UP = new THREE.Vector3(0, 1, 0);
const TURN = new THREE.Quaternion().setFromAxisAngle(UP, YAW);

interface Scratch {
  out: THREE.Vector3;
  q: THREE.Quaternion;
  e: THREE.Euler;
  o: THREE.Object3D;
}

function cardMove(c: number, k: number) {
  return clamp01((c - k) / CARD_MOVE);
}

function placeCard(pr: THREE.Group, rig: CameraRig, S: Scratch, a: number, behind: number, focus: { pos: THREE.Vector3; scale: number }, viewer: THREE.Vector3, k: number) {
  const eject = easeInOut(clamp01(a / 0.35));
  const lift = easeInOut(clamp01((a - 0.35) / 0.65));
  const s = rig.slot.center;
  const inside = s.z - PRINT.h / 2 - 0.04;
  const outZ = s.z + PRINT.h / 2 - 0.16;
  S.out.set(s.x, s.y - eject * 0.03, THREE.MathUtils.lerp(inside, outZ, eject)).applyAxisAngle(UP, YAW);
  S.e.set(-Math.PI / 2 + 0.08 * eject, 0, 0);
  S.q.setFromEuler(S.e).premultiply(TURN);

  const m = behind / (1 + 0.3 * behind);
  S.o.position.copy(focus.pos);
  S.o.lookAt(viewer);
  S.o.translateX(0.62 * m);
  S.o.translateY(-0.08 * m);
  S.o.translateZ(-0.16 * behind);
  S.o.rotateZ(-0.05 - 0.16 * m + (k % 2 ? 0.02 : -0.02));

  pr.position.lerpVectors(S.out, S.o.position, lift);
  const arc = Math.sin(lift * Math.PI);
  pr.position.y += arc * 0.3;
  S.out.subVectors(viewer, focus.pos).normalize();
  pr.position.addScaledVector(S.out, arc * 1.1);
  pr.quaternion.slerpQuaternions(S.q, S.o.quaternion, lift);
  pr.rotateY(Math.sin(lift * Math.PI) * -0.4);
  pr.scale.setScalar(THREE.MathUtils.lerp(1, focus.scale * (1 - 0.07 * m), lift));
  pr.visible = eject > 0.001 && behind < 4.5;

  const dev = clamp01((a - 0.45) / 0.55);
  const photo = pr.getObjectByName("photo") as THREE.Mesh | undefined;
  const u = (photo?.material as THREE.ShaderMaterial | undefined)?.userData.u;
  if (u) u.uDev.value = dev;
  const cap = pr.getObjectByName("caption") as THREE.Mesh | undefined;
  if (cap) (cap.material as THREE.MeshBasicMaterial).opacity = clamp01((a - 0.8) / 0.2);
  return lift;
}

function Rig({ progress, reduced, onReady }: AboutCanvasProps) {
  const cam = useRef<CameraRig>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const { camera, size } = useThree();
  const ready = useRef(false);
  const smooth = useRef(-1);
  const tmp = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    s: { out: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), o: new THREE.Object3D() },
  });

  useFrame((state, dt) => {
    const rig = cam.current;
    if (!rig) return;
    const T = tmp.current;
    const t = state.clock.elapsedTime;
    const target = progress.current.cards;
    smooth.current = smooth.current < 0 || reduced ? target : THREE.MathUtils.damp(smooth.current, target, 4.5, dt);
    const c = smooth.current;
    const build = progress.current.build;

    for (const pc of rig.pieces) {
      const local = easeInOut(clamp01((build - pc.start) / 0.42));
      const k = 1 - local;
      pc.pivot.position.lerpVectors(pc.from, pc.home, local);
      pc.pivot.position.y += k * Math.sin(t * 1.3 + pc.start * 20) * 0.04;
      pc.pivot.rotation.set(pc.spin.x * k, pc.spin.y * k, pc.spin.z * k);
    }

    const portrait = size.width < size.height;
    const view = portrait ? VIEWS.portrait : VIEWS.focus;
    const focus = portrait ? FOCUS.portrait : FOCUS.land;
    const n = ABOUT_CARDS.length;
    let firstEject = 0;
    let firstLift = 0;
    for (let k = 0; k < n; k++) {
      const pr = cards.current[k];
      if (!pr) continue;
      const a = cardMove(c, k);
      let behind = 0;
      for (let j = k + 1; j < n; j++) behind += easeInOut(clamp01((cardMove(c, j) - 0.35) / 0.65));
      const lift = placeCard(pr, rig, T.s, a, behind, focus, view.pos, k);
      if (k === 0) {
        firstEject = easeInOut(clamp01(a / 0.35));
        firstLift = lift;
      }
    }

    const wide = portrait ? VIEWS.wideP : VIEWS.wide;
    const built = portrait ? VIEWS.builtP : VIEWS.built;
    const eject = portrait ? VIEWS.ejectP : VIEWS.eject;
    const b1 = easeInOut(clamp01(build * 1.1));
    T.pos.lerpVectors(wide.pos, built.pos, b1);
    T.look.lerpVectors(wide.look, built.look, b1);
    T.pos.lerp(eject.pos, firstEject);
    T.look.lerp(eject.look, firstEject);
    T.pos.lerp(view.pos, firstLift);
    T.look.lerp(view.look, firstLift);
    if (!reduced) {
      T.pos.x += Math.sin(t * 0.35) * 0.06;
      T.pos.y += Math.sin(t * 0.5) * 0.03;
    }
    camera.position.copy(T.pos);
    camera.lookAt(T.look);

    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });

  return (
    <>
      <group rotation-y={YAW}>
        <InstantCamera ref={cam} />
      </group>
      {ABOUT_CARDS.map((card, i) => (
        <Print
          key={card.title}
          ref={(el) => {
            cards.current[i] = el;
          }}
          card={card}
          index={i}
          total={ABOUT_CARDS.length}
        />
      ))}
    </>
  );
}

function Lights() {
  return (
    <>
      <Environment resolution={256} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-6, 3, 3]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[2, 3, 6]} scale={2.5} />
      </Environment>
      <directionalLight position={[-3, 6, 4]} intensity={1.6} color="#fff6ea" />
      <hemisphereLight args={["#fff8f0", "#d8d0c4", 0.35]} />
    </>
  );
}

export default function AboutCanvas(props: AboutCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 32, near: 0.1, far: 60, position: [3.4, 2.9, 5.2] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ touchAction: "pan-y" }}
    >
      <Lights />
      <ContactShadows position={[0, 0.001, 0]} scale={9} blur={2.6} opacity={0.42} far={3} resolution={512} color="#4a3f33" />
      <Suspense fallback={null}>
        <Rig {...props} />
      </Suspense>
    </Canvas>
  );
}
