"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  makeBrushedMetalTexture,
  makeMiniDiscLabelTexture,
  makeOpticalDiscTexture,
  makePlasticBumpTexture,
} from "./textures";

interface MiniDiscModelProps {
  open: boolean;
  verified?: boolean;
  hovered?: boolean;
}

/** Procedural Sony-style Studio MiniDisc cartridge with translucent shell, spinning optical disc & sliding steel shutter. */
export function MiniDiscModel({ open, verified = false, hovered = false }: MiniDiscModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const shutterRef = useRef<THREE.Group>(null);
  const discRef = useRef<THREE.Mesh>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const hoverLocal = useRef(false);

  const textures = useMemo(
    () => ({
      metal: makeBrushedMetalTexture("#CFD6DE", 0.24, 0.12),
      disc: makeOpticalDiscTexture(),
      label: makeMiniDiscLabelTexture(),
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
      const targetRotY = state.pointer.x * 0.24 + 0.14;
      const targetRotX = -state.pointer.y * 0.14 + (open ? -0.1 : 0.1);
      const targetPosY = Math.sin(t * 1.55) * 0.05;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, delta * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, delta * 5);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetPosY, delta * 4);
    }

    // Spin optical disc inside the frosted shell
    if (discRef.current) {
      discRef.current.rotation.z -= delta * (open ? 4.2 : isActive ? 2.1 : 0.65);
    }

    // Slide the brushed steel shutter open to reveal the optical tracks
    if (shutterRef.current) {
      const targetY = open ? -1.18 : isActive ? -0.22 : 0;
      const targetX = open ? 0.12 : 0;
      shutterRef.current.position.y = THREE.MathUtils.lerp(shutterRef.current.position.y, targetY, delta * 7);
      shutterRef.current.position.x = THREE.MathUtils.lerp(shutterRef.current.position.x, targetX, delta * 7);
    }

    // Subtle magenta laser sweep bar when opened
    if (laserRef.current) {
      laserRef.current.position.x = 0.62 + Math.sin(t * 5.2) * 0.28;
      laserRef.current.scale.y = open ? 1 : 0.01;
    }
  });

  return (
    <group
      ref={rootRef}
      scale={0.82}
      rotation={[0.08, 0.12, 0.03]}
      onPointerOver={() => (hoverLocal.current = true)}
      onPointerOut={() => (hoverLocal.current = false)}
    >
      {/* Solid dark charcoal bottom cartridge shell */}
      <mesh position={[0, 0, -0.09]}>
        <boxGeometry args={[2.92, 2.74, 0.16]} />
        <meshStandardMaterial color="#18181B" roughness={0.62} metalness={0.22} bumpMap={textures.bump} bumpScale={0.01} />
      </mesh>

      {/* Recessed inner floor */}
      <mesh position={[0.12, 0, -0.005]}>
        <boxGeometry args={[2.56, 2.48, 0.02]} />
        <meshStandardMaterial color="#232229" roughness={0.8} metalness={0.15} />
      </mesh>

      {/* Spinning optical MiniDisc visible through the frosted window */}
      <mesh ref={discRef} position={[0.24, 0, 0.045]}>
        <circleGeometry args={[1.18, 64]} />
        <meshStandardMaterial map={textures.disc} roughness={0.28} metalness={0.68} />
      </mesh>

      {/* Laser head beam line inside shutter bay */}
      <mesh ref={laserRef} position={[0.62, 0, 0.068]}>
        <boxGeometry args={[0.04, 1.45, 0.02]} />
        <meshStandardMaterial
          color={verified ? "#22C55E" : "#F0388F"}
          emissive={verified ? "#22C55E" : "#F0388F"}
          emissiveIntensity={open ? 2.1 : 0.2}
          roughness={0.1}
        />
      </mesh>

      {/* Translucent frosted polycarbonate top shell */}
      <mesh position={[0, 0, 0.105]}>
        <boxGeometry args={[2.92, 2.74, 0.07]} />
        <meshPhysicalMaterial
          color="#EAE5DC"
          transparent
          opacity={0.34}
          roughness={0.26}
          metalness={0.08}
          reflectivity={0.6}
        />
      </mesh>

      {/* Crisp frame rails around cartridge */}
      <mesh position={[0, 1.33, 0.095]}>
        <boxGeometry args={[2.94, 0.12, 0.12]} />
        <meshStandardMaterial color="#18181B" roughness={0.58} metalness={0.25} />
      </mesh>
      <mesh position={[0, -1.33, 0.095]}>
        <boxGeometry args={[2.94, 0.12, 0.12]} />
        <meshStandardMaterial color="#18181B" roughness={0.58} metalness={0.25} />
      </mesh>
      <mesh position={[-1.42, 0, 0.095]}>
        <boxGeometry args={[0.12, 2.74, 0.12]} />
        <meshStandardMaterial color="#F0388F" roughness={0.42} metalness={0.1} />
      </mesh>
      <mesh position={[1.42, 0, 0.095]}>
        <boxGeometry args={[0.12, 2.74, 0.12]} />
        <meshStandardMaterial color="#18181B" roughness={0.58} metalness={0.25} />
      </mesh>

      {/* Write-protect sliding notch tab (top-left) */}
      <mesh position={[-1.12, 1.38, 0.05]}>
        <boxGeometry args={[0.3, 0.09, 0.14]} />
        <meshStandardMaterial color={verified ? "#22C55E" : "#F7DE55"} roughness={0.45} />
      </mesh>

      {/* Printed J-Card paper label covering left half */}
      <mesh position={[-0.64, 0, 0.155]}>
        <planeGeometry args={[1.42, 2.26]} />
        <meshStandardMaterial map={textures.label} roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Brushed steel sliding shutter door on right side */}
      <group ref={shutterRef} position={[0.8, 0, 0.155]}>
        <mesh>
          <boxGeometry args={[1.14, 2.34, 0.055]} />
          <meshStandardMaterial map={textures.metal} color="#D4DBE2" roughness={0.28} metalness={0.88} />
        </mesh>
        {/* Shutter edge bezel */}
        <mesh position={[-0.58, 0, 0.032]}>
          <boxGeometry args={[0.06, 2.38, 0.025]} />
          <meshStandardMaterial color="#18181B" roughness={0.5} metalness={0.5} />
        </mesh>
        {/* Embossed magenta/green chevron tab on shutter */}
        <mesh position={[0.12, 0, 0.034]}>
          <boxGeometry args={[0.56, 0.18, 0.022]} />
          <meshStandardMaterial
            color={verified ? "#22C55E" : "#F0388F"}
            roughness={0.35}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[0.12, -0.32, 0.034]}>
          <boxGeometry args={[0.56, 0.06, 0.02]} />
          <meshStandardMaterial color="#18181B" roughness={0.6} />
        </mesh>
        <mesh position={[0.12, 0.32, 0.034]}>
          <boxGeometry args={[0.56, 0.06, 0.02]} />
          <meshStandardMaterial color="#18181B" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
