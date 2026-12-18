"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeBrushedMetalTexture, makePlasticBumpTexture, makeUsbLabelTexture } from "./textures";

interface UsbDriveModelProps {
  open: boolean;
  booked?: boolean;
  hovered?: boolean;
}

/** Procedural industrial swivel metal USB flash drive (signal orange + brushed steel U-cap). */
export function UsbDriveModel({ open, booked = false, hovered = false }: UsbDriveModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Group>(null);
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  const hoverLocal = useRef(false);

  const textures = useMemo(
    () => ({
      metal: makeBrushedMetalTexture("#CFD6DE", 0.25, 0.14),
      label: makeUsbLabelTexture(),
      bump: makePlasticBumpTexture(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isActive = open || hovered || hoverLocal.current;

    if (rootRef.current) {
      const targetRotY = state.pointer.x * 0.24 - 0.1;
      const targetRotX = -state.pointer.y * 0.12 + 0.14;
      const targetRotZ = open ? 0.03 : -0.1;
      const targetPosX = open ? 0.42 : -0.05;
      const targetPosY = Math.sin(t * 1.45) * 0.045;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, delta * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, delta * 5);
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, targetRotZ, delta * 5);
      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetPosX, delta * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetPosY, delta * 4);
    }

    // Swivel steel U-frame cap swings cleanly open 165° on click!
    if (capRef.current) {
      const targetRotY = open ? -Math.PI * 0.92 : isActive ? -0.45 : 0;
      capRef.current.rotation.y = THREE.MathUtils.lerp(capRef.current.rotation.y, targetRotY, delta * 6.5);
    }

    if (ledRef.current) {
      ledRef.current.emissiveIntensity = booked ? 1.8 : open ? 1.3 + Math.sin(t * 11) * 0.65 : 0.7 + Math.sin(t * 2.5) * 0.3;
    }
  });

  return (
    <group
      ref={rootRef}
      scale={0.74}
      position={[-0.05, 0, 0]}
      rotation={[0.14, -0.1, -0.1]}
      onPointerOver={() => (hoverLocal.current = true)}
      onPointerOut={() => (hoverLocal.current = false)}
    >
      {/* Main signal-orange rubberized body */}
      <mesh position={[-0.35, 0, 0]}>
        <boxGeometry args={[2.55, 1.06, 0.54]} />
        <meshStandardMaterial color="#FF5A1F" roughness={0.56} metalness={0.08} bumpMap={textures.bump} bumpScale={0.015} />
      </mesh>

      {/* Dark ink rubberized edge trim */}
      <mesh position={[-1.66, 0, 0]}>
        <boxGeometry args={[0.16, 1.08, 0.56]} />
        <meshStandardMaterial color="#18181B" roughness={0.7} metalness={0.18} />
      </mesh>

      {/* Printed hardware label on front face */}
      <mesh position={[-0.36, 0, 0.278]}>
        <planeGeometry args={[2.32, 0.94]} />
        <meshStandardMaterial map={textures.label} roughness={0.8} metalness={0.02} />
      </mesh>

      {/* Lanyard brass ring protruding from tail */}
      <mesh position={[-1.92, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.24, 0.048, 12, 32]} />
        <meshStandardMaterial color="#D9A84E" roughness={0.28} metalness={0.92} />
      </mesh>

      {/* Shoulder activity LED */}
      <mesh position={[0.72, 0.55, 0]}>
        <boxGeometry args={[0.22, 0.07, 0.14]} />
        <meshStandardMaterial
          ref={ledRef}
          color={booked ? "#22C55E" : "#F7DE55"}
          emissive={booked ? "#22C55E" : "#FF9F1C"}
          emissiveIntensity={1}
          roughness={0.2}
        />
      </mesh>

      {/* Stainless steel USB-A connector plug */}
      <group position={[1.38, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.72, 0.34]} />
          <meshStandardMaterial map={textures.metal} color="#DDE4EC" roughness={0.22} metalness={0.94} />
        </mesh>
        {/* Inner USB 3.0 blue tongue */}
        <mesh position={[0.04, 0, 0.05]}>
          <boxGeometry args={[0.88, 0.58, 0.1]} />
          <meshStandardMaterial color="#2563EB" roughness={0.4} metalness={0.1} />
        </mesh>
        {/* Dark plug cutouts */}
        <mesh position={[0.16, 0.16, 0.174]}>
          <boxGeometry args={[0.2, 0.12, 0.01]} />
          <meshStandardMaterial color="#18181B" roughness={0.8} />
        </mesh>
        <mesh position={[0.16, -0.16, 0.174]}>
          <boxGeometry args={[0.2, 0.12, 0.01]} />
          <meshStandardMaterial color="#18181B" roughness={0.8} />
        </mesh>
        {/* 4 gold contact pins on connector edge */}
        {[-0.2, -0.07, 0.07, 0.2].map((py, i) => (
          <mesh key={i} position={[0.38, py, 0.11]}>
            <boxGeometry args={[0.26, 0.065, 0.03]} />
            <meshStandardMaterial color="#E5B64C" roughness={0.22} metalness={0.96} />
          </mesh>
        ))}
      </group>

      {/* Brushed Steel Swivel U-Frame Cap hinged at pivot rivet */}
      <group ref={capRef} position={[-0.1, 0, 0]}>
        {/* Pivot rivets top & bottom */}
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 24]} />
          <meshStandardMaterial color="#18181B" roughness={0.38} metalness={0.85} />
        </mesh>
        <mesh position={[0, -0.65, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 24]} />
          <meshStandardMaterial color="#18181B" roughness={0.38} metalness={0.85} />
        </mesh>
        {/* Top metal arm (clears the 1.06 tall orange body cleanly) */}
        <mesh position={[1.06, 0.61, 0]}>
          <boxGeometry args={[2.32, 0.1, 0.66]} />
          <meshStandardMaterial map={textures.metal} color="#D4DBE2" roughness={0.26} metalness={0.9} />
        </mesh>
        {/* Bottom metal arm */}
        <mesh position={[1.06, -0.61, 0]}>
          <boxGeometry args={[2.32, 0.1, 0.66]} />
          <meshStandardMaterial map={textures.metal} color="#D4DBE2" roughness={0.26} metalness={0.9} />
        </mesh>
        {/* Front bumper end cap */}
        <mesh position={[2.22, 0, 0]}>
          <boxGeometry args={[0.14, 1.32, 0.66]} />
          <meshStandardMaterial map={textures.metal} color="#C3CBD5" roughness={0.28} metalness={0.88} />
        </mesh>
      </group>
    </group>
  );
}
