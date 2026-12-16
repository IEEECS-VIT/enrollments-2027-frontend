"use client";

import { Suspense, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { InstantCamera, type CameraRig } from "@/components/about/three/InstantCamera";
import { PRINT, Print } from "@/components/about/three/Print";
import { PHASE } from "@/components/about/phases";

export interface AboutCanvasProps {
  progress: MutableRefObject<number>;
  reduced: boolean;
  onReady: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VIEWS = {
  wide: { pos: new THREE.Vector3(-3.2, 3.6, 7.8), look: new THREE.Vector3(1.2, 0.8, 0) },
  built: { pos: new THREE.Vector3(-1.6, 1.9, 6.6), look: new THREE.Vector3(1.35, 0.8, 0) },
  eject: { pos: new THREE.Vector3(-1.1, 1.75, 6.3), look: new THREE.Vector3(1.4, 0.62, 0.5) },
  final: { pos: new THREE.Vector3(-0.6, 1.6, 7.6), look: new THREE.Vector3(2.15, 0.95, 0.4) },
  final2: { pos: new THREE.Vector3(-0.4, 1.65, 8.5), look: new THREE.Vector3(2.65, 0.95, 0.4) },
  portrait: { pos: new THREE.Vector3(-0.3, 2.3, 8.2), look: new THREE.Vector3(0.6, 0.55, 0.6) },
};

const HELD = {
  team: { pos: new THREE.Vector3(1.55, 1.2, 2.9), tilt: -0.06, twist: -0.45, scale: 1.12 },
  turn: { pos: new THREE.Vector3(2.62, 1.02, 3.15), tilt: 0.07, twist: 0.4, scale: 1.12 },
  teamPortrait: { pos: new THREE.Vector3(-0.05, 0.05, 3.9), tilt: -0.07, twist: -0.4, scale: 1.15 },
  turnPortrait: { pos: new THREE.Vector3(1.0, -0.05, 4.2), tilt: 0.08, twist: 0.4, scale: 1.15 },
};

const YAW = 0.36;
const UP = new THREE.Vector3(0, 1, 0);
const TURN = new THREE.Quaternion().setFromAxisAngle(UP, YAW);

type Held = (typeof HELD)[keyof typeof HELD];

interface Scratch {
  out: THREE.Vector3;
  q: THREE.Quaternion;
  q2: THREE.Quaternion;
  e: THREE.Euler;
  o: THREE.Object3D;
}

function placePrint(pr: THREE.Group, rig: CameraRig, S: Scratch, eject: number, lift: number, dev: number, write: number, held: Held, viewer: THREE.Vector3) {
  const s = rig.slot.center;
  const inside = s.z - PRINT.h / 2 - 0.04;
  const outZ = s.z + PRINT.h / 2 - 0.16;
  S.out.set(s.x, s.y - eject * 0.03, THREE.MathUtils.lerp(inside, outZ, eject)).applyAxisAngle(UP, YAW);
  S.e.set(-Math.PI / 2 + 0.08 * eject, 0, 0);
  S.q.setFromEuler(S.e).premultiply(TURN);
  S.o.position.copy(held.pos);
  S.o.lookAt(viewer);
  S.o.rotateZ(held.tilt);
  S.q2.copy(S.o.quaternion);
  pr.position.lerpVectors(S.out, held.pos, lift);
  pr.position.y += Math.sin(lift * Math.PI) * 0.25;
  pr.quaternion.slerpQuaternions(S.q, S.q2, lift);
  pr.rotateY(Math.sin(lift * Math.PI) * held.twist);
  pr.scale.setScalar(THREE.MathUtils.lerp(1, held.scale, lift));
  pr.visible = eject > 0.001;
  const photo = pr.getObjectByName("photo") as THREE.Mesh | undefined;
  const u = (photo?.material as THREE.ShaderMaterial | undefined)?.userData.u;
  if (u) u.uDev.value = dev;
  const cap = pr.getObjectByName("caption") as THREE.Mesh | undefined;
  if (cap) (cap.material as THREE.MeshBasicMaterial).opacity = write;
}

function Rig({ progress, reduced, onReady }: AboutCanvasProps) {
  const cam = useRef<CameraRig>(null);
  const team = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const ready = useRef(false);
  const tmp = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    viewer: new THREE.Vector3(),
    s: { out: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), e: new THREE.Euler(), o: new THREE.Object3D() },
  });

  useFrame((state) => {
    const rig = cam.current;
    const p1 = team.current;
    const p2 = turn.current;
    if (!rig || !p1 || !p2) return;
    const T = tmp.current;
    const t = state.clock.elapsedTime;
    const p = progress.current;

    const build = span(p, PHASE.build);
    for (const pc of rig.pieces) {
      const local = easeInOut(clamp01((build - pc.start) / 0.42));
      const k = 1 - local;
      pc.pivot.position.lerpVectors(pc.from, pc.home, local);
      pc.pivot.position.y += k * Math.sin(t * 1.3 + pc.start * 20) * 0.04;
      pc.pivot.rotation.set(pc.spin.x * k, pc.spin.y * k, pc.spin.z * k);
    }

    const eject = easeInOut(span(p, PHASE.eject));
    const lift = easeInOut(span(p, PHASE.lift));
    const eject2 = easeInOut(span(p, PHASE.eject2));
    const lift2 = easeInOut(span(p, PHASE.lift2));
    const portrait = size.width < size.height;
    const end = portrait ? VIEWS.portrait : VIEWS.final;
    const end2 = portrait ? VIEWS.portrait : VIEWS.final2;

    T.viewer.copy(end2.pos);
    placePrint(p1, rig, T.s, eject, lift, span(p, PHASE.develop), span(p, PHASE.write), portrait ? HELD.teamPortrait : HELD.team, T.viewer);
    placePrint(p2, rig, T.s, eject2, lift2, span(p, PHASE.develop2), span(p, PHASE.write2), portrait ? HELD.turnPortrait : HELD.turn, T.viewer);

    const b1 = easeInOut(clamp01(build * 1.15));
    T.pos.lerpVectors(VIEWS.wide.pos, VIEWS.built.pos, b1);
    T.look.lerpVectors(VIEWS.wide.look, VIEWS.built.look, b1);
    T.pos.lerp(VIEWS.eject.pos, eject);
    T.look.lerp(VIEWS.eject.look, eject);
    T.pos.lerp(end.pos, lift);
    T.look.lerp(end.look, lift);
    T.pos.lerp(end2.pos, eject2);
    T.look.lerp(end2.look, eject2);
    if (portrait) T.pos.z += 2.2;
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
      <Print ref={team} kind="team" />
      <Print ref={turn} kind="turn" />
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
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={["#ebe6de"]} />
      <fog attach="fog" args={["#ebe6de", 9, 22]} />
      <Lights />
      <ContactShadows position={[0, 0.001, 0]} scale={9} blur={2.6} opacity={0.42} far={3} resolution={512} color="#4a3f33" />
      <Suspense fallback={null}>
        <Rig {...props} />
      </Suspense>
    </Canvas>
  );
}
