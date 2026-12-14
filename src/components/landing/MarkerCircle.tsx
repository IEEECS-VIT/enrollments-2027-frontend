"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/** Loop shapes, each with an overlapping tail like a quick hand-drawn circle. */
const SHAPES = [
  "M70 30 C150 12 262 22 282 58 C300 92 210 116 140 114 C70 112 18 96 22 64 C26 36 90 22 170 20 C210 19 238 24 252 30",
  "M30 70 C26 38 110 16 180 18 C250 20 290 44 282 72 C274 102 196 116 130 112 C66 108 26 92 34 62 C42 40 96 30 140 28",
  "M18 104 C40 90 60 40 150 24 C230 12 286 40 280 74 C274 104 210 120 150 118 C80 116 34 100 40 66 C46 36 120 18 210 26",
];

/** Pen styles, after the reference scans: fine pen, sketchy, brush, crayon. */
const STYLES = [
  { color: "#D7261E", width: 5, passes: [[0, 0], [3, 4]], filter: undefined },
  { color: "#E02424", width: 2.6, passes: [[0, 0], [-3, 2], [4, -2]], filter: undefined },
  { color: "#E5476B", width: 15, passes: [[0, 0]], filter: "marker-brush" },
  { color: "#E8221B", width: 11, passes: [[0, 0], [2, 5]], filter: "marker-crayon" },
] as const;


const DRAW_LENGTH = 100;

export interface MarkerLook {
  shape: number;
  style: number;
  rotate: number;
  flip: boolean;
}

/** Pick a fresh look so the circle isn't the same every time. */
export function randomMarkerLook(): MarkerLook {
  return {
    shape: Math.floor(Math.random() * SHAPES.length),
    style: Math.floor(Math.random() * STYLES.length),
    rotate: Math.round(Math.random() * 12 - 6),
    flip: Math.random() < 0.5,
  };
}

/** A hand-drawn marker circle that draws itself around whatever it sits on. */
export function MarkerCircle({ look, delay = 0, stretch = false }: { look: MarkerLook; delay?: number; stretch?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const shape = SHAPES[look.shape % SHAPES.length];
  const style = STYLES[look.style % STYLES.length];

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const paths = gsap.utils.toArray<SVGPathElement>("path");
      if (reduce) {
        gsap.set(paths, { strokeDashoffset: 0 });
        return;
      }
      // Draw it the way a hand would: one continuous loop that starts slow,
      // whips round the far side and eases off into the tail. Extra passes
      // go round again only after the first one finishes.
      const tl = gsap.timeline({ delay });
      paths.forEach((path, i) => {
        tl.fromTo(
          path,
          // Path length is normalised to 100 so GSAP's whole-pixel rounding
          // gives 100 smooth steps instead of snapping from hidden to drawn.
          { strokeDashoffset: DRAW_LENGTH },
          {
            strokeDashoffset: 0,
            duration: i === 0 ? 0.8 : 0.5,
            ease: i === 0 ? "power1.inOut" : "power2.out",
          },
          i === 0 ? 0 : ">-0.08",
        );
      });
    },
    { scope: ref },
  );

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 300 130"
      preserveAspectRatio={stretch ? "none" : undefined}
      className="pointer-events-none absolute overflow-visible"
      style={{
        left: stretch ? "-14%" : "-26%",
        right: stretch ? "-14%" : "-26%",
        top: "-55%",
        bottom: "-55%",
        width: stretch ? "128%" : "152%",
        height: "210%",
        transform: `rotate(${stretch ? look.rotate / 3 : look.rotate}deg) scaleX(${look.flip ? -1 : 1})`,
      }}
    >
      <defs>
        {/* Uneven, bristly edges for the brush stroke. */}
        <filter id="marker-brush" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
        {/* Grainy, waxy edges for the crayon stroke. */}
        <filter id="marker-crayon" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.5" />
        </filter>
      </defs>
      {style.passes.map(([dx, dy], i) => (
        <path
          key={i}
          d={shape}
          transform={`translate(${dx} ${dy})`}
          fill="none"
          stroke={style.color}
          strokeWidth={style.width}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={i === 0 ? 0.92 : 0.7}
          filter={style.filter ? `url(#${style.filter})` : undefined}
          vectorEffect={stretch ? "non-scaling-stroke" : undefined}
          pathLength={DRAW_LENGTH}
          strokeDasharray={DRAW_LENGTH}
          strokeDashoffset={DRAW_LENGTH}
        />
      ))}
    </svg>
  );
}
