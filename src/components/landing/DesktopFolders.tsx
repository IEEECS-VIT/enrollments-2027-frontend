"use client";

import { useRef } from "react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, Draggable);

type DeskFolder = {
  label: string;
  /** Position as a percentage of the hero, kept to the side gutters. */
  x: number;
  y: number;
  dark?: boolean;
};

// Two loose clusters, one per side, so the cabinet in the middle stays clear.
// The bottom-right corner is left empty for the music player.
const FOLDERS: DeskFolder[] = [
  { label: "folder 58", x: 3, y: 12 },
  { label: "folder 38", x: 9, y: 20 },
  { label: "folder 70", x: 2, y: 31 },
  { label: "important", x: 6, y: 46, dark: true },
  { label: "folder 77", x: 11, y: 58 },
  { label: "folder 45", x: 3, y: 70 },
  { label: "folder 1", x: 10, y: 80 },
  { label: "folder 32", x: 86, y: 10 },
  { label: "folder 8", x: 80, y: 19 },
  { label: "folder 64", x: 88, y: 32 },
  { label: "folder 40", x: 81, y: 44 },
  { label: "folder 75", x: 89, y: 56 },
  { label: "folder 72", x: 82, y: 66 },
];

/** A chunky pixel-art folder: tab, body, bevel and a checkered fill. */
function PixelFolder({ dark }: { dark?: boolean }) {
  const id = dark ? "dither-dark" : "dither";
  const a = dark ? "#1a1a1a" : "#E9DD6A";
  const b = dark ? "#0d0d0d" : "#D2C440";
  return (
    <svg
      viewBox="0 0 34 26"
      className="block h-auto w-full"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <pattern id={id} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill={a} />
          <rect width="1" height="1" fill={b} />
          <rect x="1" y="1" width="1" height="1" fill={b} />
        </pattern>
      </defs>
      {/* drop shadow */}
      <path d="M2 4h11l2 2h18v20H2z" fill="#111111" />
      {/* tab + body outline */}
      <path d="M0 2h11l2 2h18v20H0z" fill={dark ? "#000" : "#8F8F8F"} />
      <path d="M1 3h9l2 2h18v18H1z" fill={`url(#${id})`} />
      {/* highlight bevel along the top and left */}
      {!dark && <path d="M1 6h29v1H2v16H1z" fill="#FFFBD6" />}
    </svg>
  );
}

export function DesktopFolders() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-desk-folder]", root);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let topZ = items.length;

      items.forEach((item, i) => {
        // Three layers so nothing fights: the outer one is dragged, the
        // middle one drifts, the inner one grows while held.
        const drift = item.querySelector<HTMLElement>("[data-float]");
        const lift = item.querySelector<HTMLElement>("[data-lift]");

        // Slow random wander: pick a new spot up or down, glide there, repeat.
        let float: gsap.core.Tween | null = null;
        const wander = () => {
          if (!drift) return;
          float = gsap.to(drift, {
            y: gsap.utils.random(-60, 60),
            rotation: gsap.utils.random(-3, 3),
            duration: gsap.utils.random(6, 11),
            ease: "sine.inOut",
            onComplete: wander,
          });
        };
        if (!reduced) gsap.delayedCall(i * 0.3, wander);

        const grow = () => {
          if (lift) gsap.to(lift, { scale: 1.08, duration: 0.15, overwrite: true });
        };
        const settle = () => {
          if (lift) gsap.to(lift, { scale: 1, duration: 0.3, ease: "back.out(3)", overwrite: true });
          float?.resume();
        };

        // Pop in from the edges on load.
        gsap.from(item, {
          autoAlpha: 0,
          scale: 0.6,
          duration: 0.5,
          ease: "back.out(2)",
          delay: 0.4 + i * 0.05,
        });

        Draggable.create(item, {
          type: "x,y",
          bounds: root,
          zIndexBoost: false,
          onPress() {
            topZ += 1;
            item.style.zIndex = String(topZ);
            float?.pause();
            grow();
          },
          onRelease: settle,
        });
        // A plain click doesn't always reach onRelease, so settle on any pointer release too.
        item.addEventListener("pointerup", settle);
        item.addEventListener("pointercancel", settle);
        item.addEventListener("lostpointercapture", settle);
      });
    },
    { scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[250] hidden md:block"
    >
      {FOLDERS.map((folder) => (
        <div
          key={folder.label}
          data-desk-folder
          className="pointer-events-auto absolute w-[clamp(64px,6.5vw,104px)] cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ left: `${folder.x}%`, top: `${folder.y}%` }}
        >
          <div data-float>
            <div data-lift className="flex flex-col items-center">
              <PixelFolder dark={folder.dark} />
              <span className="mt-1 bg-white px-1 font-mono text-[clamp(10px,0.9vw,14px)] leading-tight whitespace-nowrap text-[#111111]">
                {folder.label}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
