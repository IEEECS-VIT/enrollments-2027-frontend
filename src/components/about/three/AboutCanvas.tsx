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
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const VIEWS = {
  wide: { pos: new THREE.Vector3(4.6, 3.9, 7.6), look: new THREE.Vector3(-0.9, 0.9, 0) },
  built: { pos: new THREE.Vector3(2.9, 2.1, 6.2), look: new THREE.Vector3(-0.55, 0.8, 0) },
  eject: { pos: new THREE.Vector3(1.9, 2.4, 5.0), look: new THREE.Vector3(-0.2, 0.45, 0.9) },
  final: { pos: new THREE.Vector3(0.6, 3.05, 6.2), look: new THREE.Vector3(0.6, 2.95, 0) },
  portrait: { pos: new THREE.Vector3(0, 3.4, 7.6), look: new THREE.Vector3(0, 3.25, 0) },
};

function Rig({ progress, reduced, onReady }: AboutCanvasProps) {
  const cam = useRef<CameraRig>(null);
  const print = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const ready = useRef(false);
  const smooth = useRef(-1);
  const tmp = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    out: new THREE.Vector3(),
    held: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    q2: new THREE.Quaternion(),
    e: new THREE.Euler(),
    o: new THREE.Object3D(),
  });

  useFrame((state, dt) => {
    const rig = cam.current;
    const pr = print.current;
    if (!rig || !pr) return;
    const T = tmp.current;
    const target = reduced ? 1 : progress.current;
    smooth.current = smooth.current < 0 ? target : THREE.MathUtils.damp(smooth.current, target, 7, dt);
    const p = smooth.current;
    const t = state.clock.elapsedTime;

    const build = span(p, PHASE.build);
    for (const pc of rig.pieces) {
      const local = easeOut(clamp01((build - pc.start) / 0.42));
      const k = 1 - local;
      pc.pivot.position.lerpVectors(pc.from, pc.home, local);
      pc.pivot.position.y += k * Math.sin(t * 1.3 + pc.start * 20) * 0.04;
      pc.pivot.rotation.set(pc.spin.x * k, pc.spin.y * k, pc.spin.z * k);
    }

    const eject = easeInOut(span(p, PHASE.eject));
    const lift = easeInOut(span(p, PHASE.lift));
    const dev = span(p, PHASE.develop);
    const portrait = size.width < size.height;
    const end = portrait ? VIEWS.portrait : VIEWS.final;

    const s = rig.slot.center;
    const inside = s.z - PRINT.h / 2 - 0.04;
    const outZ = s.z + PRINT.h / 2 - 0.16;
    T.out.set(s.x, s.y - eject * 0.03, THREE.MathUtils.lerp(inside, outZ, eject));
    T.e.set(-Math.PI / 2 + 0.08 * eject, 0, 0);
    T.q.setFromEuler(T.e);

    T.held.set(portrait ? 0 : -0.45, portrait ? 3.65 : 3.0, 1.7);
    T.o.position.copy(T.held);
    T.o.lookAt(end.pos);
    T.o.rotateZ(0.04);
    T.q2.copy(T.o.quaternion);

    pr.position.lerpVectors(T.out, T.held, lift);
    pr.position.y += Math.sin(lift * Math.PI) * 0.25;
    pr.quaternion.slerpQuaternions(T.q, T.q2, lift);
    pr.rotateY(Math.sin(lift * Math.PI) * 0.5);
    pr.visible = eject > 0.001;
    const photo = pr.getObjectByName("photo") as THREE.Mesh | undefined;
    const u = (photo?.material as THREE.ShaderMaterial | undefined)?.userData.u;
    if (u) u.uDev.value = dev;

    const b1 = easeInOut(clamp01(build * 1.15));
    T.pos.lerpVectors(VIEWS.wide.pos, VIEWS.built.pos, b1);
    T.look.lerpVectors(VIEWS.wide.look, VIEWS.built.look, b1);
    T.pos.lerp(VIEWS.eject.pos, eject);
    T.look.lerp(VIEWS.eject.look, eject);
    T.pos.lerp(end.pos, lift);
    T.look.lerp(end.look, lift);
    if (portrait) T.pos.z += 1.6 * (1 - lift);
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
      <InstantCamera ref={cam} />
      <Print ref={print} />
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
