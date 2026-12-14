"use client";

import { useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const FILM_URL = "/models/film.glb";

interface FilmData {
  dark: THREE.BufferGeometry;
  light: THREE.BufferGeometry;
  top: number;
  bottom: number;
  ox: number;
  oz: number;
}

function useFilm(): FilmData {
  const { scene } = useGLTF(FILM_URL);
  return useMemo(() => {
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    const dark = (meshes.find((m) => /dark/.test(m.name)) ?? meshes[0]).geometry;
    const light = (meshes.find((m) => /light/.test(m.name)) ?? meshes[1] ?? meshes[0]).geometry;
    dark.computeBoundingBox();
    const box = dark.boundingBox!;
    const pos = dark.getAttribute("position");
    let sx = 0;
    let sz = 0;
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > box.max.y - 0.6) {
        sx += pos.getX(i);
        sz += pos.getZ(i);
        n++;
      }
    }
    return { dark, light, top: box.max.y, bottom: box.min.y, ox: n ? sx / n : 0, oz: n ? sz / n : 0 };
  }, [scene]);
}

function filmMaterial(color: string, uniforms: { uCut: { value: number } }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = uniforms.uCut;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vFilmY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFilmY = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFilmY;\nuniform float uCut;")
      .replace("void main() {", "void main() {\n  if (vFilmY < uCut) discard;");
  };
  return m;
}

interface FilmSpillProps {
  amount: () => number;
  length: number;
  flatten?: number;
}

export function FilmSpill({ amount, length, flatten = 0.18 }: FilmSpillProps) {
  const film = useFilm();
  const mats = useMemo(() => {
    const u = { uCut: { value: 1e6 } };
    const dark = filmMaterial("#3a2416", u);
    const light = filmMaterial("#43291a", u);
    dark.userData.cut = u.uCut;
    return { dark, light };
  }, []);
  const darkMesh = useRef<THREE.Mesh>(null);
  const span = film.top - film.bottom;
  const k = length / span;
  const root = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = THREE.MathUtils.clamp(amount(), 0, 1);
    if (root.current) root.current.visible = a > 0.001;
    const cut = (darkMesh.current?.material as THREE.Material | undefined)?.userData.cut as { value: number } | undefined;
    if (cut) cut.value = a <= 0.001 ? film.top + 1 : film.top - a * span;
  });

  return (
    <group ref={root} scale={[k, k, k * flatten]} visible={false}>
      <group position={[-film.ox, -film.top, -film.oz]}>
        <mesh ref={darkMesh} geometry={film.dark} material={mats.dark} />
        <mesh geometry={film.light} material={mats.light} />
      </group>
    </group>
  );
}

useGLTF.preload(FILM_URL);
