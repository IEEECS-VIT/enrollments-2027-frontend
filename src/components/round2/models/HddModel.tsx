"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  makeBrushedMetalTexture,
  makeHddLabelTexture,
  makePlasticBumpTexture,
  makePlatterTexture,
} from "./textures";

interface HddModelProps {
  open: boolean;
  verified?: boolean;
  hovered?: boolean;
}

/** Procedural 3.5" SATA Hard Disk Drive with sliding lid, spinning platter, actuator arm & gold edge pins. */
export function HddModel({ open, verified = false, hovered = false }: HddModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  const hoverLocal = useRef(false);

  const textures = useMemo(
    () => ({
      metal: makeBrushedMetalTexture("#C4CBD4", 0.22, 0.14),
      label: makeHddLabelTexture(),
      platter: makePlatterTexture("#5B3DF5"),
      bump: makePlasticBumpTexture(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const pinOffsets = useMemo(() => {
    const dataPins = Array.from({ length: 7 }, (_, i) => -0.95 + i * 0.085);
    const powerPins = Array.from({ length: 12 }, (_, i) => -0.18 + i * 0.085);
    return [...dataPins, ...powerPins];
  }, []);

  const screwPositions: [number, number][] = [
    [-1.12, 1.48],
    [1.12, 1.48],
    [-1.12, -1.48],
    [1.12, -1.48],
  ];

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isActive = open || hovered || hoverLocal.current;

    // Gentle presentation float + pointer tilt
    if (rootRef.current) {
      const targetRotY = state.pointer.x * 0.24 - 0.16;
      const targetRotX = -state.pointer.y * 0.14 + (open ? -0.18 : 0.12);
      const targetPosY = Math.sin(t * 1.4) * 0.045;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, delta * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, delta * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetPosY, delta * 4);
    }

    // Actuator read/write arm sweeps across platter tracks
    if (armRef.current) {
      const targetAngle = open
        ? 0.22 + Math.sin(t * 3.8) * 0.22 + Math.sin(t * 9.3) * 0.04
        : isActive
          ? 0.12 + Math.sin(t * 2.2) * 0.1
          : -0.28;
      armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetAngle, delta * 7);
    }

    // Sliding cover lid sits proud on top when closed (z=0.215) and slides clear when opened
    if (lidRef.current) {
      const targetX = open ? 1.18 : isActive ? 0.2 : 0;
      const targetY = open ? 0.22 : isActive ? 0.04 : 0;
      const targetZ = open ? 0.34 : 0.215;
      const targetRotZ = open ? -0.09 : 0;
      lidRef.current.position.x = THREE.MathUtils.lerp(lidRef.current.position.x, targetX, delta * 6.5);
      lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, targetY, delta * 6.5);
      lidRef.current.position.z = THREE.MathUtils.lerp(lidRef.current.position.z, targetZ, delta * 6.5);
      lidRef.current.rotation.z = THREE.MathUtils.lerp(lidRef.current.rotation.z, targetRotZ, delta * 6.5);
    }

    // Activity LED blink
    if (ledRef.current) {
      const pulse = verified ? 1.6 : open ? 1.2 + Math.sin(t * 14) * 0.8 : 0.65 + Math.sin(t * 3) * 0.35;
      ledRef.current.emissiveIntensity = pulse;
    }
  });

  return (
    <group
      ref={rootRef}
      scale={0.78}
      position={[-0.12, 0, 0]}
      rotation={[0.1, -0.14, -0.04]}
      onPointerOver={() => (hoverLocal.current = true)}
      onPointerOut={() => (hoverLocal.current = false)}
    >
      {/* Die-cast charcoal lower housing */}
      <mesh position={[0, 0, -0.1]}>
        <boxGeometry args={[2.56, 3.28, 0.36]} />
        <meshStandardMaterial color="#1B1D22" roughness={0.68} metalness={0.35} bumpMap={textures.bump} bumpScale={0.012} />
      </mesh>

      {/* Brushed aluminum inner perimeter deck */}
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[2.46, 3.18, 0.06]} />
        <meshStandardMaterial map={textures.metal} color="#D4DBE3" roughness={0.34} metalness={0.78} />
      </mesh>

      {/* Dark recessed platter cavity floor */}
      <mesh position={[0, 0.24, 0.112]}>
        <circleGeometry args={[1.08, 48]} />
        <meshStandardMaterial color="#14161A" roughness={0.85} metalness={0.2} />
      </mesh>

      {/* Tech violet side trim strip */}
      <mesh position={[-1.29, 0, -0.06]}>
        <boxGeometry args={[0.04, 2.8, 0.14]} />
        <meshStandardMaterial color="#5B3DF5" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[1.29, 0, -0.06]}>
        <boxGeometry args={[0.04, 2.8, 0.14]} />
        <meshStandardMaterial color="#5B3DF5" roughness={0.45} metalness={0.15} />
      </mesh>

      {/* Solid spinning mirror aluminum platter disc facing +Z */}
      <PlatterDisc texture={textures.platter} open={open} hovered={hovered} hoverRef={hoverLocal} />

      {/* Center spindle clamp hub with 6 micro screws */}
      <group position={[0, 0.26, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.25, 0.25, 0.055, 32]} />
          <meshStandardMaterial color="#3A404B" roughness={0.28} metalness={0.88} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.16, 0.03, Math.sin(a) * 0.16]}>
              <cylinderGeometry args={[0.028, 0.028, 0.015, 12]} />
              <meshStandardMaterial color="#E5EBF2" roughness={0.2} metalness={0.95} />
            </mesh>
          );
        })}
      </group>

      {/* Voice-coil magnet assembly in bottom-left */}
      <mesh position={[-0.78, -0.96, 0.14]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.56, 0.44, 0.06]} />
        <meshStandardMaterial color="#2A2E35" roughness={0.42} metalness={0.8} />
      </mesh>

      {/* Pivoting Read/Write Actuator Arm */}
      <group ref={armRef} position={[-0.66, -0.82, 0.185]}>
        {/* Brass bearing pivot */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 24]} />
          <meshStandardMaterial color="#D9A84E" roughness={0.26} metalness={0.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.045]}>
          <cylinderGeometry args={[0.075, 0.075, 0.02, 16]} />
          <meshStandardMaterial color="#181A1F" roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Main tapered arm beam */}
        <mesh position={[0.28, 0.46, 0.015]} rotation={[0, 0, -0.54]}>
          <boxGeometry args={[0.14, 1.05, 0.032]} />
          <meshStandardMaterial map={textures.metal} color="#E6ECF3" roughness={0.22} metalness={0.92} />
        </mesh>
        {/* Read/write head slider tip */}
        <mesh position={[0.55, 0.9, 0.012]} rotation={[0, 0, -0.54]}>
          <boxGeometry args={[0.07, 0.12, 0.025]} />
          <meshStandardMaterial color="#5B3DF5" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* Back copper coil tab */}
        <mesh position={[-0.14, -0.22, 0.01]} rotation={[0, 0, -0.54]}>
          <boxGeometry args={[0.2, 0.28, 0.028]} />
          <meshStandardMaterial color="#C87533" roughness={0.38} metalness={0.85} />
        </mesh>
      </group>

      {/* PCB green strip peeking at bottom */}
      <mesh position={[0, -1.46, 0.118]}>
        <boxGeometry args={[2.22, 0.28, 0.02]} />
        <meshStandardMaterial color="#1D5A43" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Status LED pip */}
      <mesh position={[0.92, -1.44, 0.14]}>
        <boxGeometry args={[0.16, 0.075, 0.03]} />
        <meshStandardMaterial
          ref={ledRef}
          color={verified ? "#22C55E" : "#5B3DF5"}
          emissive={verified ? "#22C55E" : "#5B3DF5"}
          emissiveIntensity={1}
          roughness={0.2}
        />
      </mesh>

      {/* 4 corner Torx screws */}
      {screwPositions.map(([sx, sy], idx) => (
        <group key={idx} position={[sx, sy, 0.13]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.03, 18]} />
            <meshStandardMaterial color="#E2E7EE" roughness={0.25} metalness={0.92} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <boxGeometry args={[0.06, 0.018, 0.01]} />
            <meshStandardMaterial color="#181B20" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Gold SATA Data + Power edge connector at bottom */}
      <group position={[0, -1.68, -0.06]}>
        <mesh>
          <boxGeometry args={[2.24, 0.12, 0.2]} />
          <meshStandardMaterial color="#111216" roughness={0.7} metalness={0.15} />
        </mesh>
        {pinOffsets.map((px, i) => (
          <mesh key={i} position={[px, -0.055, 0.06]}>
            <boxGeometry args={[0.048, 0.09, 0.025]} />
            <meshStandardMaterial color="#E2B44F" roughness={0.22} metalness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Sliding Top Cover with archival TECH R2 sticker label */}
      <group ref={lidRef} position={[0, 0, 0.215]}>
        <mesh>
          <boxGeometry args={[2.46, 3.16, 0.048]} />
          <meshStandardMaterial map={textures.metal} color="#C8CFD8" roughness={0.34} metalness={0.76} />
        </mesh>
        {/* Top cover bevel trim */}
        <mesh position={[0, 0, 0.027]}>
          <boxGeometry args={[2.24, 2.94, 0.01]} />
          <meshStandardMaterial color="#1A1D22" roughness={0.75} metalness={0.2} />
        </mesh>
      {/* Printed archival label sticker */}
        <mesh position={[0, -0.02, 0.036]}>
          <planeGeometry args={[2.18, 1.38]} />
          <meshStandardMaterial map={textures.label} roughness={0.82} metalness={0.02} />
        </mesh>
        {/* Small metallic grip ridge on right edge */}
        <mesh position={[1.14, 0, 0.04]}>
          <boxGeometry args={[0.1, 0.9, 0.045]} />
          <meshStandardMaterial color="#5B3DF5" roughness={0.42} metalness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Properly oriented spinning platter disk facing +Z. */
function PlatterDisc({
  texture,
  open,
  hovered,
  hoverRef,
}: {
  texture: THREE.CanvasTexture;
  open: boolean;
  hovered: boolean;
  hoverRef: React.RefObject<boolean>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!meshRef.current) return;
    const isHovered = hovered || hoverRef.current;
    const speed = open ? 5.2 : isHovered ? 2.6 : 0.9;
    meshRef.current.rotation.z -= delta * speed;
  });
  return (
    <mesh ref={meshRef} position={[0, 0.26, 0.145]}>
      <circleGeometry args={[0.98, 64]} />
      <meshStandardMaterial map={texture} roughness={0.28} metalness={0.72} />
    </mesh>
  );
}
