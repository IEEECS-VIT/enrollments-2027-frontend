"use client";

import { Suspense, createRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer, N8AO, Noise, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import gsap from "gsap";
import * as THREE from "three";
import { EVENTS } from "@/components/events/eventsData";
import { Player, PLAYER, type KeyName, type PlayerParts } from "@/components/events/three/Player";
import { TAPE, Tape, type TapeMotion } from "@/components/events/three/Tape";
import { paperTexture } from "@/components/events/three/textures";
import { tapeSound } from "@/utils/tapeSound";

export type StageMode = "browse" | "inserting" | "playing" | "ejecting";

export interface TapeRequest {
  kind: "insert" | "eject";
  index: number;
  id: number;
}

export interface KeyPress {
  key: KeyName;
  id: number;
}

export interface EventsCanvasProps {
  playerSlot: RefObject<HTMLElement | null>;
  tapeSlots: MutableRefObject<(HTMLElement | null)[]>;
  mode: StageMode;
  loaded: number | null;
  focus: number;
  playing: boolean;
  seeking: -1 | 0 | 1;
  chapter: number;
  total: number;
  request: TapeRequest | null;
  press: KeyPress | null;
  backdrop: string;
  reduced: boolean;
  onReady: () => void;
  onTapeClick: (i: number) => void;
  onKey: (k: KeyName) => void;
  onInserted: (i: number) => void;
  onEjected: (i: number) => void;
}

const TILTS = [-0.07, 0.05, -0.035, 0.06, -0.05];
const SQUASH = 0.17;
const DOOR_OPEN = -1.95;

type TapeState = "pile" | "flight" | "seated";

interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: number;
}

const tmp = {
  ndc: new THREE.Vector2(),
  ray: new THREE.Raycaster(),
  plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  a: new THREE.Vector3(),
  b: new THREE.Vector3(),
  c: new THREE.Vector3(),
  m: new THREE.Matrix4(),
  e: new THREE.Euler(0, 0, 0, "YXZ"),
  q: new THREE.Quaternion(),
  v: new THREE.Vector3(),
};

function toGround(x: number, y: number, rect: DOMRect, camera: THREE.Camera, out: THREE.Vector3, h = 0) {
  tmp.ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  tmp.ray.setFromCamera(tmp.ndc, camera);
  tmp.plane.constant = -h;
  return tmp.ray.ray.intersectPlane(tmp.plane, out);
}

function slotPose(el: HTMLElement | null, canvas: DOMRect, camera: THREE.Camera, nativeWidth: number, out: Pose, lift = 0) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const cy = r.top + r.height / 2;
  if (!toGround(r.left + r.width / 2, cy, canvas, camera, out.p)) return false;
  toGround(r.left, cy, canvas, camera, tmp.a);
  toGround(r.right, cy, canvas, camera, tmp.b);
  out.s = tmp.a.distanceTo(tmp.b) / nativeWidth;
  out.p.y += lift;
  return true;
}

function newPose(): Pose {
  return { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
}

function seatPose(parts: PlayerParts, out: Pose) {
  parts.seat.updateWorldMatrix(true, false);
  parts.seat.matrixWorld.decompose(out.p, out.q, tmp.v);
  out.s = tmp.v.x;
  return out;
}

function Backdrop({ color }: { color: string }) {
  const { camera, size } = useThree();
  const paper = useMemo(() => paperTexture(), []);
  const ground = useMemo(() => paperTexture(160), []);
  const mats = useMemo(
    () => ({
      base: new THREE.MeshStandardMaterial({ color: "#EADCC0", roughness: 0.92, roughnessMap: ground, bumpMap: ground, bumpScale: 0.6 }),
      main: new THREE.MeshStandardMaterial({ color: "#2BA3A0", roughness: 0.88, roughnessMap: paper, bumpMap: paper, bumpScale: 0.6 }),
      orange: new THREE.MeshStandardMaterial({ color: "#EE6410", roughness: 0.88, roughnessMap: paper, bumpMap: paper, bumpScale: 0.6 }),
      red: new THREE.MeshStandardMaterial({ color: "#D63B26", roughness: 0.88, roughnessMap: paper, bumpMap: paper, bumpScale: 0.6 }),
    }),
    [paper, ground],
  );
  const target = useMemo(() => new THREE.Color(color), [color]);
  const main = useRef<THREE.Group>(null);
  const orange = useRef<THREE.Group>(null);
  const red = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const rect = new DOMRect(0, 0, size.width, size.height);
    const tl = toGround(0, 0, rect, camera, new THREE.Vector3());
    const br = toGround(size.width, size.height, rect, camera, new THREE.Vector3());
    const bl = toGround(0, size.height, rect, camera, new THREE.Vector3());
    if (!tl || !br || !bl) return;
    const wide = size.width >= 768;
    const left = bl.x;
    const right = br.x;
    const top = tl.z;
    const bottom = br.z;
    const w = right - left;
    const h = bottom - top;
    if (main.current) {
      main.current.position.set(wide ? left + w * 0.2 : left + w * 0.5, 0.024, wide ? top + h * 0.45 : top + h * 0.12);
      main.current.scale.set(wide ? w * 0.62 : w * 1.6, 1, wide ? h * 2.2 : h * 0.5);
      main.current.rotation.y = wide ? -0.14 : -0.06;
    }
    if (orange.current) {
      orange.current.position.set(left + w * 0.06, 0.048, bottom + h * 0.02);
      orange.current.scale.set(w * 0.5, 1, h * 0.36);
      orange.current.rotation.y = 0.24;
    }
    if (red.current) {
      red.current.position.set(right - w * 0.02, 0.0, top + h * 0.02);
      red.current.scale.set(w * 0.28, 1, h * 0.34);
      red.current.rotation.y = -0.3;
    }
  }, [camera, size]);

  useFrame((_, dt) => {
    mats.main.color.lerp(target, 1 - Math.exp(-dt * 4));
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={mats.base} receiveShadow>
        <planeGeometry args={[400, 400]} />
      </mesh>
      {[
        [main, mats.main],
        [orange, mats.orange],
        [red, mats.red],
      ].map(([ref, mat], i) => (
        <group key={i} ref={ref as RefObject<THREE.Group>}>
          <mesh position-y={0.012} material={mat as THREE.Material} castShadow receiveShadow>
            <boxGeometry args={[1, 0.024, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Rig({ playerSlot, tapeSlots, mode, loaded, focus, playing, seeking, chapter, total, request, press, reduced, onReady, onTapeClick, onKey, onInserted, onEjected }: EventsCanvasProps) {
  const { camera, gl, size } = useThree();
  const player = useRef<PlayerParts>(null);
  const playerRoot = useRef<THREE.Group>(null);
  const tapeRefs = useMemo(() => EVENTS.map(() => createRef<THREE.Group>()), []);
  const motions = useMemo(() => EVENTS.map((_, i) => ({ current: { speed: 0, progress: 0.15 + i * 0.12 } }) as MutableRefObject<TapeMotion>), []);
  const states = useRef<TapeState[]>(EVENTS.map(() => "pile"));
  const hover = useRef<number | null>(null);
  const pointer = useRef(new THREE.Vector2());
  const drag = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const live = useRef({ mode, loaded, focus, playing, seeking, chapter, total, reduced });
  useLayoutEffect(() => {
    live.current = { mode, loaded, focus, playing, seeking, chapter, total, reduced };
  });
  const dofTarget = useMemo(() => new THREE.Vector3(), []);
  const ready = useRef(false);

  useLayoutEffect(() => {
    camera.position.set(0, 15.5, 9.2);
    camera.lookAt(0, 0, 0.6);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      const d = drag.current;
      if (d.active) {
        d.yaw = THREE.MathUtils.clamp(d.yaw + (e.clientX - d.x) * 0.012, -1.2, 1.2);
        d.pitch = THREE.MathUtils.clamp(d.pitch + (e.clientY - d.y) * 0.006, -0.35, 0.35);
        d.x = e.clientX;
        d.y = e.clientY;
      }
    };
    const onUp = () => {
      drag.current.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const pileTarget = (i: number, rect: DOMRect, out: Pose) => {
    const el = tapeSlots.current[i];
    const lifted = (i === live.current.focus || i === hover.current) && live.current.mode === "browse";
    if (!slotPose(el, rect, camera, TAPE.w, out)) return false;
    out.s *= 0.86;
    out.p.y += (TAPE.t / 2) * out.s + (lifted ? 0.22 * out.s : 0);
    if (live.current.mode === "playing" || live.current.mode === "inserting") out.p.x += 30;
    const ps = playerSlot.current?.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (ps && r && rect.width < 768 && r.top < ps.bottom) out.p.x -= 30;
    tmp.e.set(-Math.PI / 2 + (lifted ? 0.05 : 0), lifted ? 0 : TILTS[i % TILTS.length], 0, "YXZ");
    out.q.setFromEuler(tmp.e);
    return true;
  };

  const pilePoses = useMemo(() => EVENTS.map(() => newPose()), []);
  const seat = useMemo(() => newPose(), []);
  const playerPose = useMemo(() => newPose(), []);

  useFrame((state, dt) => {
    const parts = player.current;
    const root = playerRoot.current;
    if (!parts || !root) return;
    const rect = gl.domElement.getBoundingClientRect();
    const k = 1 - Math.exp(-dt * 7);
    const L = live.current;

    if (slotPose(playerSlot.current, rect, camera, PLAYER.w, playerPose)) {
      const s = playerPose.s;
      root.scale.setScalar(THREE.MathUtils.lerp(root.scale.x || s, s, k));
      root.position.lerp(tmp.a.set(playerPose.p.x, PLAYER.back * s, playerPose.p.z), k);
      const d = drag.current;
      if (!d.active) {
        d.yaw *= 1 - Math.min(1, dt * 2.5);
        d.pitch *= 1 - Math.min(1, dt * 2.5);
      }
      const tiltX = L.reduced ? 0 : pointer.current.y * 0.08 + d.pitch;
      const tiltY = L.reduced ? 0 : pointer.current.x * 0.12 + d.yaw;
      tmp.e.set(-Math.PI / 2 + tiltX, -0.16 + tiltY, 0, "YXZ");
      tmp.q.setFromEuler(tmp.e);
      root.quaternion.slerp(tmp.q, k);
      dofTarget.copy(root.position);
      if (!ready.current) {
        root.scale.setScalar(s);
        root.position.copy(tmp.a);
        root.quaternion.copy(tmp.q);
        ready.current = true;
        onReady();
      }
    }

    const ledOn = L.mode === "playing" && L.playing;
    const ledMat = parts.led.material;
    ledMat.emissiveIntensity = THREE.MathUtils.lerp(ledMat.emissiveIntensity, ledOn ? 14 : 0.15, k);

    (Object.keys(parts.keys) as KeyName[]).forEach((name) => {
      const rig = parts.keys[name];
      if (name === "play") {
        const held = L.mode === "playing" && L.playing && !L.seeking;
        rig.mesh.position.lerp(held ? rig.down : rig.rest, 1 - Math.exp(-dt * 18));
      }
    });

    EVENTS.forEach((_, i) => {
      const g = tapeRefs[i].current;
      if (!g) return;
      const st = states.current[i];
      const m = motions[i].current;
      if (st === "pile") {
        const pose = pilePoses[i];
        g.visible = !(L.mode === "playing" && g.position.distanceTo(pose.p) < 2);
        if (pileTarget(i, rect, pose)) {
          if (g.userData.placed) {
            g.position.lerp(pose.p, k);
            g.quaternion.slerp(pose.q, k);
            g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, pose.s, k));
          } else {
            g.position.copy(pose.p);
            g.quaternion.copy(pose.q);
            g.scale.setScalar(pose.s);
            g.userData.placed = true;
          }
        }
        const lifted = (i === L.focus || i === hover.current) && L.mode === "browse";
        m.speed = THREE.MathUtils.lerp(m.speed, lifted && !L.reduced ? 1.2 : 0, k);
      } else if (st === "seated") {
        g.visible = true;
        seatPose(parts, seat);
        g.position.copy(seat.p);
        g.quaternion.copy(seat.q);
        g.scale.set(seat.s, seat.s, seat.s * SQUASH);
        const target = L.reduced ? 0 : L.seeking === 1 ? 26 : L.seeking === -1 ? -26 : L.playing ? 2.4 : 0;
        m.speed = THREE.MathUtils.lerp(m.speed, target, 1 - Math.exp(-dt * 5));
        m.progress = THREE.MathUtils.lerp(m.progress, L.total ? (L.chapter + 1) / L.total : 0, 1 - Math.exp(-dt * 2));
      }
    });

    void state;
  });

  const pressKey = (name: KeyName) => {
    const rig = player.current?.keys[name];
    if (!rig || name === "play") return;
    gsap.killTweensOf(rig.mesh.position);
    gsap
      .timeline()
      .to(rig.mesh.position, { x: rig.down.x, y: rig.down.y, z: rig.down.z, duration: 0.07, ease: "power2.out" })
      .to(rig.mesh.position, { x: rig.rest.x, y: rig.rest.y, z: rig.rest.z, duration: 0.16, ease: "power2.inOut" }, "+=0.08");
  };

  useEffect(() => {
    if (press) pressKey(press.key);
  }, [press]);

  useEffect(() => {
    const parts = player.current;
    if (!request || !parts) return;
    const i = request.index;
    const g = tapeRefs[i].current;
    if (!g) return;
    timeline.current?.kill();
    const start: Pose = { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.x };
    const above = newPose();
    const reduced = live.current.reduced;

    const approach = (out: Pose) => {
      seatPose(parts, out);
      tmp.c.set(0, 0, 1).applyQuaternion(out.q);
      out.p.addScaledVector(tmp.c, 1.6 * out.s);
      return out;
    };

    if (request.kind === "insert") {
      states.current[i] = "flight";
      const ap = newPose();
      const st = newPose();
      const f = { a: 0, b: 0, c: 0 };
      const apply = () => {
        approach(ap);
        seatPose(parts, st);
        above.p.copy(start.p).setY(start.p.y + 1.3 * start.s * f.a);
        above.q.copy(start.q);
        above.s = start.s;
        g.position.copy(above.p).lerp(ap.p, f.b);
        g.quaternion.copy(start.q).slerp(ap.q, f.b);
        let s = THREE.MathUtils.lerp(start.s, ap.s, f.b);
        let sz = s;
        if (f.c > 0) {
          g.position.lerp(st.p, f.c);
          g.quaternion.slerp(st.q, f.c);
          s = THREE.MathUtils.lerp(ap.s, st.s, f.c);
          sz = s * THREE.MathUtils.lerp(1, SQUASH, f.c);
        }
        g.scale.set(s, s, sz);
      };
      const finish = () => {
        states.current[i] = "seated";
        parts.cavity.forEach((o) => (o.visible = false));
        onInserted(i);
      };
      if (reduced) {
        parts.door.rotation.y = 0;
        finish();
        return;
      }
      tapeSound.key();
      const tl = gsap.timeline({ onComplete: finish });
      tl.call(() => tapeSound.doorOpen())
        .to(parts.door.rotation, { y: DOOR_OPEN, duration: 0.5, ease: "power3.out" }, 0)
        .to(f, { a: 1, duration: 0.3, ease: "power2.out", onUpdate: apply }, 0)
        .to(f, { b: 1, duration: 0.85, ease: "power3.inOut", onUpdate: apply }, 0.25)
        .call(() => parts.cavity.forEach((o) => (o.visible = false)))
        .to(f, { c: 1, duration: 0.32, ease: "power2.in", onUpdate: apply })
        .call(() => tapeSound.seat())
        .to(parts.door.rotation, { y: 0, duration: 0.38, ease: "back.in(1.4)" }, "+=0.06")
        .call(() => tapeSound.doorClose());
      timeline.current = tl;
    } else {
      states.current[i] = "flight";
      const st = newPose();
      const ap = newPose();
      const home = newPose();
      const f = { c: 1, b: 1, d: 0 };
      const apply = () => {
        seatPose(parts, st);
        approach(ap);
        const rect = gl.domElement.getBoundingClientRect();
        const dest = pileTarget(i, rect, home) ? home : start;
        tmp.a.copy(dest.p);
        tmp.a.y += 1.3 * dest.s;
        g.position.copy(tmp.a).lerp(ap.p, f.b);
        g.quaternion.copy(dest.q).slerp(ap.q, f.b);
        let s = THREE.MathUtils.lerp(dest.s, ap.s, f.b);
        let sz = s;
        if (f.c > 0) {
          g.position.lerp(st.p, f.c);
          g.quaternion.slerp(st.q, f.c);
          s = THREE.MathUtils.lerp(ap.s, st.s, f.c);
          sz = s * THREE.MathUtils.lerp(1, SQUASH, f.c);
        }
        if (f.d > 0) g.position.lerp(dest.p, f.d);
        g.scale.set(s, s, sz);
      };
      const finish = () => {
        states.current[i] = "pile";
        onEjected(i);
      };
      if (reduced) {
        parts.cavity.forEach((o) => (o.visible = true));
        finish();
        return;
      }
      const tl = gsap.timeline({ onComplete: finish });
      tl.call(() => tapeSound.eject())
        .to(parts.door.rotation, { y: DOOR_OPEN, duration: 0.42, ease: "back.out(1.6)" }, 0)
        .to(f, { c: 0, duration: 0.34, ease: "back.out(1.8)", onUpdate: apply }, 0.12)
        .call(() => parts.cavity.forEach((o) => (o.visible = true)))
        .to(f, { b: 0, duration: 0.8, ease: "power3.inOut", onUpdate: apply })
        .to(f, { d: 1, duration: 0.26, ease: "power2.in", onUpdate: apply })
        .call(() => tapeSound.seat())
        .to(parts.door.rotation, { y: 0, duration: 0.36, ease: "power2.in" }, "-=0.6")
        .call(() => tapeSound.doorClose(), undefined, "-=0.25");
      timeline.current = tl;
    }
  }, [request]);

  useEffect(() => () => void timeline.current?.kill(), []);

  return (
    <>
      <group ref={playerRoot}>
        <Player
          ref={player}
          onKey={onKey}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              drag.current.active = true;
              drag.current.x = e.clientX;
              drag.current.y = e.clientY;
            }
          }}
        />
      </group>
      {EVENTS.map((ev, i) => (
        <Tape
          key={ev.id}
          ref={tapeRefs[i]}
          event={ev}
          seed={i * 17 + 3}
          motion={motions[i]}
          onClick={(e) => {
            e.stopPropagation();
            if (states.current[i] === "pile") onTapeClick(i);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover.current = i;
            if (live.current.mode === "browse") document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            if (hover.current === i) hover.current = null;
            document.body.style.cursor = "";
          }}
        />
      ))}
      <Post target={dofTarget} />
    </>
  );
}

function Post({ target }: { target: THREE.Vector3 }) {
  const wide = useThree((s) => s.size.width >= 768);
  const [smooth, setSmooth] = useState(true);
  const fancy = wide && smooth;
  return (
    <>
      <PerformanceMonitor onDecline={() => setSmooth(false)} onIncline={() => setSmooth(true)} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        {wide ? <N8AO halfRes aoRadius={0.55} distanceFalloff={0.55} intensity={1.8} quality="medium" /> : <></>}
        <Bloom mipmapBlur luminanceThreshold={2.2} luminanceSmoothing={0.1} intensity={0.9} radius={0.6} />
        {fancy ? <DepthOfField target={target} focalLength={0.045} bokehScale={1.1} height={480} /> : <></>}
        <Noise premultiply blendFunction={BlendFunction.OVERLAY} opacity={0.06} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <SMAA />
      </EffectComposer>
    </>
  );
}

function Lights() {
  return (
    <>
      <Environment preset="studio" environmentIntensity={0.15} resolution={256}>
        <Lightformer form="rect" intensity={1.4} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} />
        <Lightformer form="rect" intensity={1} position={[-9, 4, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={0.7} position={[9, 3, -4]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="ring" intensity={0.6} position={[2, 6, 8]} scale={3} />
      </Environment>
      <directionalLight
        position={[-9, 12, -5]}
        intensity={1.35}
        color="#fff4e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
      <hemisphereLight args={["#fff7ee", "#c9b89c", 0.08]} />
    </>
  );
}

export default function EventsCanvas(props: EventsCanvasProps) {
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas
      shadows
      flat
      dpr={dpr}
      camera={{ fov: 38, near: 0.5, far: 120, position: [0, 15.5, 9.2] }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      style={{ touchAction: "pan-y" }}
      onPointerMissed={() => {
        document.body.style.cursor = "";
      }}
    >
      <PerformanceMonitor bounds={() => [50, 58]} onIncline={() => setDpr((d) => Math.min(2, d + 0.25))} onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} />
      <Lights />
      <Backdrop color={props.backdrop} />
      <ContactShadows position={[0, 0.04, 0]} scale={40} resolution={1024} far={1.2} blur={2.2} opacity={0.55} frames={Infinity} />
      <Suspense fallback={null}>
        <Rig {...props} />
      </Suspense>
    </Canvas>
  );
}
