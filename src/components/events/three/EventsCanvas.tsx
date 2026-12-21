"use client";

import { Suspense, createRef, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useEnvironment } from "@react-three/drei";
import { TapeSpill, type Box } from "@/components/events/three/TapeSpill";
import gsap from "gsap";
import * as THREE from "three";
import { EVENTS } from "@/components/events/eventsData";
import { Player, PLAYER, type KeyName, type PlayerParts } from "@/components/events/three/Player";
import { TAPE, Tape, type TapeMotion } from "@/components/events/three/Tape";
import { paperTexture, wallTexture } from "@/components/events/three/textures";
import { tapeSound } from "@/utils/tapeSound";

const studio = "/models/studio_small_03_1k.hdr";
useEnvironment.preload({ files: studio });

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
  spill: MutableRefObject<number>;
  onKey: (k: KeyName) => void;
  onInserted: (i: number) => void;
  onEjected: (i: number) => void;
}

const TILTS = [-0.07, 0.05, -0.035, 0.06, -0.05];
const SQUASH = 0.17;
const DOOR_OPEN = -1.2;
const LIFT = 0.22;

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
  q2: new THREE.Quaternion(),
  v2: new THREE.Vector2(),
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
  // Offscreen slots can cross the camera horizon and project to infinity.
  const cy = THREE.MathUtils.clamp(r.top + r.height / 2, canvas.top - canvas.height * 0.4, canvas.bottom + canvas.height * 0.4);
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

const spot = { uniforms: { uSpot: { value: new THREE.Vector2(0, 0) }, uSpotR: { value: 4.6 }, uSpotOn: { value: 0 } } };

function Backdrop({ color, onLoaded }: { color: string; onLoaded: () => void }) {
  const ground = useMemo(() => paperTexture(160), []);
  const [wall, setWall] = useState<THREE.Texture | null>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const target = useMemo(() => new THREE.Color("#d6d3cc").lerp(new THREE.Color(color), 0.2), [color]);

  useEffect(() => {
    let alive = true;
    let made: THREE.Texture | null = null;
    const make = () => {
      if (!alive) return;
      made = wallTexture();
      made.repeat.set(16, 16);
      setWall(made);
    };
    if (document.fonts?.ready) document.fonts.ready.then(make);
    else make();
    return () => {
      alive = false;
      made?.dispose();
    };
  }, []);

  useEffect(() => {
    if (wall) onLoaded();
  }, [wall, onLoaded]);

  const wallScroll = useRef(0);

  useFrame((_, dt) => {
    const m = mat.current;
    if (!m) return;
    m.color.lerp(target, 1 - Math.exp(-dt * 3));
    wallScroll.current = THREE.MathUtils.damp(wallScroll.current, window.scrollY, 6, Math.min(dt, 0.05));
    if (m.map) m.map.offset.y = -wallScroll.current / 9000;
  });

  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial
        key={wall ? "wall" : "plain"}
        ref={mat}
        onBeforeCompile={(shader) => {
          Object.assign(shader.uniforms, spot.uniforms);
          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vSpotXZ;")
            .replace("#include <project_vertex>", "#include <project_vertex>\nvSpotXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vSpotXZ;\nuniform vec2 uSpot;\nuniform float uSpotR;\nuniform float uSpotOn;")
            .replace(
              "#include <dithering_fragment>",
              `#include <dithering_fragment>
              float spotF = 1.0 - smoothstep(uSpotR * 0.1, uSpotR, distance(vSpotXZ, uSpot));
              float ink = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
              vec3 poster = mix(vec3(ink), gl_FragColor.rgb, 1.25);
              gl_FragColor.rgb = (poster * 1.08 - 0.04) * mix(1.0, mix(0.86, 1.08, spotF), uSpotOn);`,
            );
        }} color="#d6d3cc" map={wall} roughness={0.9} roughnessMap={ground} bumpMap={ground} bumpScale={0.5} />
    </mesh>
  );
}

function Rig({ spill, playerSlot, tapeSlots, mode, loaded, focus, playing, seeking, chapter, total, request, press, reduced, onReady, onTapeClick, onKey, onInserted, onEjected }: EventsCanvasProps) {
  const { camera, gl, size } = useThree();
  const player = useRef<PlayerParts>(null);
  const playerRoot = useRef<THREE.Group>(null);
  const tapeRefs = useMemo(() => EVENTS.map(() => createRef<THREE.Group>()), []);
  const motions = useMemo(() => EVENTS.map((_, i) => ({ current: { speed: 0, progress: 0.15 + i * 0.12, spill: 0 } }) as MutableRefObject<TapeMotion>), []);
  const states = useRef<TapeState[]>(EVENTS.map(() => "pile"));
  const hover = useRef<number | null>(null);
  const pointer = useRef(new THREE.Vector2());
  const mouse = useRef({ x: 0, y: 0, seen: false });
  const scrollMemo = useRef(0);
  const look = useMemo(() => new THREE.Vector3(0, 0, 0.6), []);
  const spillAmt = useRef(0);
  const camT = useRef(0);
  const [playerBox, setPlayerBox] = useState<Box>({ cx: 0, cy: 0, cz: 0, w: PLAYER.w, h: PLAYER.h, t: PLAYER.t });

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const root = playerRoot.current;
      if (!root) return;
      root.updateWorldMatrix(true, true);
      const inv = root.matrixWorld.clone().invert();
      const all = new THREE.Box3();
      const one = new THREE.Box3();
      const m = new THREE.Matrix4();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || mesh.geometry.getAttribute("aSide")) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        if (!mesh.geometry.boundingBox) return;
        m.multiplyMatrices(inv, mesh.matrixWorld);
        all.union(one.copy(mesh.geometry.boundingBox).applyMatrix4(m));
      });
      if (all.isEmpty()) return;
      const c = all.getCenter(new THREE.Vector3());
      const size = all.getSize(new THREE.Vector3());
      const r = (v: number) => Math.round(v * 1000) / 1000;
      setPlayerBox({ cx: r(c.x), cy: r(c.y), cz: r(c.z), w: r(size.x), h: r(size.y), t: r(size.z) });
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const spotTarget = useMemo(() => new THREE.Vector3(), []);
  const drag = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const live = useRef({ mode, loaded, focus, playing, seeking, chapter, total, reduced });
  useLayoutEffect(() => {
    live.current = { mode, loaded, focus, playing, seeking, chapter, total, reduced };
  });
  const ready = useRef(false);

  useLayoutEffect(() => {
    camera.position.set(0, 15.5, 9.2);
    camera.lookAt(0, 0, 0.6);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      if (e.pointerType === "mouse") mouse.current = { x: e.clientX, y: e.clientY, seen: true };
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
    if (ps && r && rect.width < 768 && live.current.mode === "browse") {
      out.p.x -= 30 * THREE.MathUtils.smoothstep(ps.bottom - r.top, 0, r.height);
    }
    tmp.e.set(-Math.PI / 2 + (lifted ? 0.05 : 0), lifted ? 0 : TILTS[i % TILTS.length], 0, "YXZ");
    out.q.setFromEuler(tmp.e);
    const mo = mouse.current;
    if (r && i === hover.current && mo.seen && !live.current.reduced && live.current.mode === "browse") {
      const dx = THREE.MathUtils.clamp((mo.x - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      const dy = THREE.MathUtils.clamp((mo.y - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      tmp.e.set(dy * 0.22, 0, -dx * 0.22, "XYZ");
      out.q.premultiply(tmp.q2.setFromEuler(tmp.e));
      out.p.y += 0.12 * out.s;
    }
    return true;
  };

  const pilePoses = useMemo(() => EVENTS.map(() => newPose()), []);
  const seat = useMemo(() => newPose(), []);
  const playerPose = useMemo(() => newPose(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const parts = player.current;
    const root = playerRoot.current;
    if (!parts || !root) return;
    const rect = gl.domElement.getBoundingClientRect();
    const k = 1 - Math.exp(-dt * 7);
    const L = live.current;
    const focused = L.mode === "playing" || L.mode === "inserting";
    camT.current = L.reduced ? (focused ? 1 : 0) : THREE.MathUtils.clamp(camT.current + (focused ? dt : -dt) / 1.3, 0, 1);
    const ct = camT.current;
    const ce = ct < 0.5 ? 4 * ct * ct * ct : 1 - Math.pow(-2 * ct + 2, 3) / 2;
    camera.position.set(THREE.MathUtils.lerp(0, -1.2, ce), THREE.MathUtils.lerp(15.5, 12.6, ce), THREE.MathUtils.lerp(9.2, 13.4, ce));
    look.set(THREE.MathUtils.lerp(0, -0.4, ce), 0, THREE.MathUtils.lerp(0.6, 1.6, ce));
    camera.lookAt(look);
    camera.updateMatrixWorld();

    if (slotPose(playerSlot.current, rect, camera, PLAYER.w, playerPose)) {
      const s = playerPose.s;
      root.scale.setScalar(THREE.MathUtils.lerp(root.scale.x || s, s, k));
      const t = state.clock.elapsedTime;
      const bob = L.reduced ? 0 : Math.sin(t * 1.4) * 0.05 * s;
      root.position.lerp(tmp.a.set(playerPose.p.x, PLAYER.back * s + LIFT * s + bob, playerPose.p.z), k);
      const d = drag.current;
      if (!d.active) {
        d.yaw *= 1 - Math.min(1, dt * 2.5);
        d.pitch *= 1 - Math.min(1, dt * 2.5);
      }
      const tiltX = L.reduced ? 0 : pointer.current.y * 0.08 + d.pitch;
      const tiltY = L.reduced ? 0 : pointer.current.x * 0.12 + d.yaw;
      const sway = L.reduced ? 0 : Math.sin(t * 0.8) * 0.025;
      tmp.e.set(-Math.PI / 2 + tiltX, -0.16 + tiltY, sway, "YXZ");
      tmp.q.setFromEuler(tmp.e);
      root.quaternion.slerp(tmp.q, 1 - Math.exp(-dt * 3.5));
      if (!ready.current) {
        root.scale.setScalar(s);
        root.position.copy(tmp.a);
        root.quaternion.copy(tmp.q);
        ready.current = true;
        onReady();
      }
    }

    const mo = mouse.current;
    let aim = false;
    if (mo.seen) aim = !!toGround(mo.x, mo.y, rect, camera, spotTarget);
    else if (L.mode === "browse" && pilePoses[L.focus]) {
      spotTarget.copy(pilePoses[L.focus].p);
      aim = true;
    } else if (L.mode !== "browse") {
      spotTarget.set(playerPose.p.x, 0, playerPose.p.z);
      aim = true;
    }
    const u = spot.uniforms;
    if (aim) u.uSpot.value.lerp(tmp.v2.set(spotTarget.x, spotTarget.z), 1 - Math.exp(-dt * 6));
    u.uSpotOn.value = THREE.MathUtils.lerp(u.uSpotOn.value, aim ? 1 : 0, 1 - Math.exp(-dt * 3));
    u.uSpotR.value = Math.max(3.2, Math.min(6, rect.width / 260));

    const goal = L.mode === "playing" ? 0.1 + 0.9 * Math.pow(THREE.MathUtils.clamp(spill.current, 0, 1), 1.25) : 0;
    spillAmt.current = L.reduced ? goal : THREE.MathUtils.lerp(spillAmt.current, goal, 1 - Math.exp(-dt * (goal < spillAmt.current ? 4 : 1.6)));

    const ledOn = L.mode === "playing" && L.playing;
    const ledMat = parts.led.material;
    ledMat.emissiveIntensity = THREE.MathUtils.lerp(ledMat.emissiveIntensity, ledOn ? 3 : 0.15, k);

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
      if (st !== "pile") m.spill = 0;
      if (st === "pile") {
        const pose = pilePoses[i];
        g.visible = L.mode !== "playing";
        if (pileTarget(i, rect, pose)) {
          if (g.userData.placed) {
            g.position.lerp(pose.p, L.reduced ? 1 : 1 - Math.exp(-dt * 18));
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
        const spilling = i === hover.current && L.mode === "browse" && mouse.current.seen && !L.reduced;
        m.spill = THREE.MathUtils.lerp(m.spill, spilling ? 1 : 0, 1 - Math.exp(-dt * (spilling ? 2.2 : 6)));
        m.speed = THREE.MathUtils.lerp(m.speed, lifted && !L.reduced ? 1.2 : 0, k);
      } else if (st === "seated") {
        g.visible = true;
        seatPose(parts, seat);
        g.position.copy(seat.p);
        g.quaternion.copy(seat.q);
        g.scale.set(seat.s, seat.s, seat.s * SQUASH);
        const vel = dt > 0 ? (window.scrollY - scrollMemo.current) / dt : 0;
        const pull = THREE.MathUtils.clamp(vel * 0.025, -30, 30);
        const target = L.reduced ? 0 : (L.playing ? 2.4 : 0) + pull;
        m.speed = THREE.MathUtils.lerp(m.speed, target, 1 - Math.exp(-dt * 5));
        m.progress = THREE.MathUtils.lerp(m.progress, L.total ? (L.chapter + 1) / L.total : 0, 1 - Math.exp(-dt * 2));
      }
    });
    scrollMemo.current = window.scrollY;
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

  const runTransition = useEffectEvent((request: TapeRequest) => {
    const parts = player.current;
    if (!parts) return;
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
      out.p.addScaledVector(tmp.c, 1.05 * out.s);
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
        above.p.copy(start.p).setY(start.p.y + 0.7 * start.s * f.a);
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
      const tl = gsap.timeline({ onComplete: finish });
      tl.to(parts.door.rotation, { y: DOOR_OPEN, duration: 0.5, ease: "power3.out" }, 0)
        .to(f, { a: 1, duration: 0.3, ease: "power2.out", onUpdate: apply }, 0)
        .to(f, { b: 1, duration: 0.85, ease: "power3.inOut", onUpdate: apply }, 0.25)
        .call(() => parts.cavity.forEach((o) => (o.visible = false)))
        .to(f, { c: 1, duration: 0.32, ease: "power2.in", onUpdate: apply })
        .call(() => tapeSound.seat())
        .to(parts.door.rotation, { y: 0, duration: 0.38, ease: "back.in(1.4)" }, "+=0.06");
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
        tmp.a.y += 0.7 * dest.s;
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
        .to(parts.door.rotation, { y: 0, duration: 0.36, ease: "power2.in" }, "-=0.6");
      timeline.current = tl;
    }
  });

  useEffect(() => {
    if (request) runTransition(request);
  }, [request]);

  useEffect(() => () => void timeline.current?.kill(), []);

  return (
    <>
      <group ref={playerRoot}>
        <TapeSpill
          amount={() => spillAmt.current}
          shape={{ kind: "orbit", box: playerBox, exit: "right", floor: -(PLAYER.back + LIFT), set: "player" }}
          width={0.065}
          samples={1400}
        />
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
    </>
  );
}

function Lights() {
  return (
    <>
      <Environment files={studio} environmentIntensity={0.2} resolution={128}>
        <Lightformer form="rect" intensity={0.7} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} />
        <Lightformer form="rect" intensity={1} position={[-9, 4, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={0.7} position={[9, 3, -4]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer form="ring" intensity={0.6} position={[2, 6, 8]} scale={3} />
      </Environment>
      <directionalLight
        position={[-9, 12, -5]}
        intensity={1.3}
        color="#fff4e6"
      />
      <hemisphereLight args={["#fff7ee", "#c9b89c", 0.08]} />
    </>
  );
}

export default function EventsCanvas(props: EventsCanvasProps) {
  const { onReady } = props;
  const gate = useRef({ rig: false, wall: false, sent: false });
  const mark = useCallback(
    (k: "rig" | "wall") => {
      const g = gate.current;
      g[k] = true;
      if (g.rig && g.wall && !g.sent) {
        g.sent = true;
        onReady();
      }
    },
    [onReady],
  );
  const rigReady = useCallback(() => mark("rig"), [mark]);
  const wallReady = useCallback(() => mark("wall"), [mark]);
  return (
    <Canvas
      dpr={[1, 1.25]}
      camera={{ fov: 38, near: 0.5, far: 120, position: [0, 15.5, 9.2] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1, powerPreference: "high-performance", stencil: false }}
      style={{ touchAction: "pan-y" }}
      onPointerMissed={() => {
        document.body.style.cursor = "";
      }}
    >
      <Lights />
      <Backdrop color={props.backdrop} onLoaded={wallReady} />
      <Suspense fallback={null}>
        <Rig {...props} onReady={rigReady} />
      </Suspense>
    </Canvas>
  );
}
