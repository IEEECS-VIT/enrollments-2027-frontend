"use client";

import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

interface ErrorBoundaryState {
  failed: boolean;
}

class CanvasErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

interface StorageCanvasProps {
  ariaLabel: string;
  onActivate: () => void;
  fallback: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  shadowY?: number;
  children: ReactNode;
}

export function StorageCanvas({
  ariaLabel,
  onActivate,
  fallback,
  cameraPosition = [0.6, 2.35, 5.2],
  fov = 34,
  shadowY = -1.65,
  children,
}: StorageCanvasProps) {
  const [hovered, setHovered] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!mounted) {
    return <div className="relative h-full w-full">{fallback}</div>;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        onClick={onActivate}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onActivate();
          }
        }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className={`relative h-full w-full select-none outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
          hovered ? "cursor-pointer" : "cursor-pointer"
        }`}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          className="h-full w-full"
        >
          <ambientLight intensity={0.75} color="#FFF8EE" />
          <directionalLight position={[4.5, 6.5, 5.5]} intensity={1.75} color="#FFF5E6" />
          <directionalLight position={[-5, 2.5, 3]} intensity={0.55} color="#E6EEFF" />
          <directionalLight position={[0, -3, -4]} intensity={0.35} color="#FFE9DC" />

          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.2} position={[4, 5, 5]} scale={[6, 4, 1]} color="#FFF9EE" />
            <Lightformer form="rect" intensity={1.3} position={[-5, 3, 2]} scale={[5, 3, 1]} color="#E6ECFA" />
            <Lightformer form="ring" intensity={0.9} position={[0, 6, -3]} rotation={[Math.PI / 2, 0, 0]} scale={7} color="#FFFFFF" />
            <Lightformer form="rect" intensity={0.7} position={[0, -4, 3]} scale={[8, 4, 1]} color="#EAE0CE" />
          </Environment>

          <Suspense fallback={null}>
            {children}
            <ContactShadows
              position={[0, shadowY, 0]}
              opacity={0.36}
              scale={9}
              blur={2.1}
              far={4.5}
              color="#1A1713"
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
