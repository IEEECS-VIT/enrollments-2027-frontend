"use client";

import { useEffect, useRef, useState } from "react";
import { MarkerDoodle, SCATTER_KINDS, type DoodleKind } from "@/components/domains/MarkerDoodles";

// Marker-kit palette: lots of black ink with a few neon highlighters.
export const ACCENTS = ["#FF4FA3", "#7A5CFA", "#2FDB8F", "#E4F24A"] as const;

// The page "boils" like a hand-drawn film: a few frames a second, never smooth.
const FPS = 12;

interface Doodle {
  kind: DoodleKind;
  x: number; // % of width
  y: number; // % of height
  size: number; // px
  rotate: number;
  color: string;
  weight: number;
}

interface Swath {
  x: number;
  y: number;
  width: number; // % of width
  rotate: number;
  color: string;
  wavy: boolean;
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** A fresh scatter every visit: same ingredients, different arrangement. */
function compose() {
  const doodles: Doodle[] = [];
  const cols = 6;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.random() < 0.3) continue;
      // Keep the title (top left) and the hint (top right) readable.
      if (r === 0 && (c < 2 || c > 3 || window.innerWidth < 640)) continue;
      const accent = Math.random() < 0.3;
      doodles.push({
        kind: pick(SCATTER_KINDS),
        x: ((c + between(0.15, 0.85)) / cols) * 100,
        y: ((r + between(0.15, 0.85)) / rows) * 100,
        size: between(44, 104),
        rotate: between(-25, 25),
        color: accent ? pick(ACCENTS) : "#111111",
        weight: between(5, 9),
      });
    }
  }
  const swaths: Swath[] = Array.from({ length: 4 }, () => ({
    x: between(-5, 75),
    y: between(5, 90),
    width: between(18, 34),
    rotate: between(-14, 14),
    color: pick(ACCENTS),
    wavy: Math.random() < 0.35,
  }));
  const scribble = { x: between(55, 80), y: between(55, 80), size: between(320, 460), rotate: between(-20, 20) };
  return { doodles, swaths, scribble, halftoneLeft: Math.random() < 0.5 };
}

/**
 * The Domains page backdrop: warm paper covered in marker doodles and
 * highlighter swaths that wobble and twitch on twelve frames a second,
 * like the hand-drawn look of Spider-Verse.
 */
export default function DomainsBackdrop() {
  const [scene] = useState(compose);
  const boilRef = useRef<SVGFETurbulenceElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const doodleRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const pointer = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove);

    const timer = window.setInterval(() => {
      frame++;
      // Line boil: a new noise seed every frame makes every stroke twitch.
      boilRef.current?.setAttribute("seed", String(frame % 4));
      // Every other frame the doodles hop a little, like they're redrawn.
      if (frame % 2 === 0) {
        doodleRefs.current.forEach((el, i) => {
          if (!el) return;
          const d = scene.doodles[i];
          const jx = (Math.random() - 0.5) * 3;
          const jy = (Math.random() - 0.5) * 3;
          const jr = d.rotate + (Math.random() - 0.5) * 4;
          el.style.transform = `translate(-50%, -50%) translate(${jx}px, ${jy}px) rotate(${jr}deg)`;
        });
      }
      // The whole sheet leans away from the pointer, also in steps.
      if (layerRef.current) {
        layerRef.current.style.transform = `translate(${Math.round(pointer.x * -14)}px, ${Math.round(pointer.y * -10)}px)`;
      }
    }, 1000 / FPS);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pointermove", onMove);
    };
  }, [scene]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: "#EEE6D8" }}>
      <svg className="absolute h-0 w-0">
        <defs>
          <filter id="domains-boil" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence ref={boilRef} type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="0" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="domains-paper" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="4" />
            <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0.16 0" />
          </filter>
        </defs>
      </svg>

      {/* Paper fibre. */}
      <svg className="absolute inset-0 h-full w-full">
        <rect width="100%" height="100%" filter="url(#domains-paper)" />
      </svg>

      {/* Halftone dots fading into one corner, like an old print. */}
      <div
        className="absolute"
        style={{
          [scene.halftoneLeft ? "left" : "right"]: 0,
          bottom: 0,
          width: "38%",
          height: "45%",
          backgroundImage: "radial-gradient(#111 1.6px, transparent 2px)",
          backgroundSize: "12px 12px",
          maskImage: `radial-gradient(circle at ${scene.halftoneLeft ? "0% 100%" : "100% 100%"}, #000 0%, transparent 70%)`,
          opacity: 0.22,
        }}
      />

      <div ref={layerRef} className="absolute -inset-6" style={{ filter: "url(#domains-boil)" }}>
        {/* Big faint scribble cloud. */}
        <div
          className="absolute"
          style={{
            left: `${scene.scribble.x}%`,
            top: `${scene.scribble.y}%`,
            width: scene.scribble.size,
            height: scene.scribble.size,
            transform: `translate(-50%, -50%) rotate(${scene.scribble.rotate}deg)`,
            opacity: 0.1,
          }}
        >
          <MarkerDoodle kind="scribble" weight={22} className="h-full w-full" />
        </div>

        {/* Highlighter swaths. */}
        {scene.swaths.map((s, i) => (
          <div
            key={`swath-${i}`}
            className="absolute"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.width}%`,
              transform: `rotate(${s.rotate}deg)`,
              mixBlendMode: "multiply",
              opacity: 0.75,
            }}
          >
            <svg viewBox="0 0 300 40" className="block h-auto w-full overflow-visible">
              <path
                d={s.wavy ? "M8 22 C40 4 60 38 95 20 S150 4 185 20 S250 38 292 18" : "M6 24 C80 16 200 14 294 18"}
                fill="none"
                stroke={s.color}
                strokeWidth={s.wavy ? 16 : 30}
                strokeLinecap="square"
              />
            </svg>
          </div>
        ))}

        {/* Scattered doodles. */}
        {scene.doodles.map((d, i) => (
          <div
            key={`doodle-${i}`}
            ref={(el) => {
              doodleRefs.current[i] = el;
            }}
            className="absolute"
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: d.size,
              height: d.size,
              transform: `translate(-50%, -50%) rotate(${d.rotate}deg)`,
            }}
          >
            <MarkerDoodle kind={d.kind} color={d.color} weight={d.weight} className="h-full w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
