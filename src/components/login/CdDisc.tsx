"use client";

import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";

// The rainbow sheen of a CD's data side, as a conic sweep.
const IRIDESCENT =
  "conic-gradient(from 20deg, #eef0f6, #b8f2ff, #f7c4ff, #fff3a8, #c4ffd6, #eef0f6, #b4c6ff, #ffcfe6, #e9fff0, #eef0f6)";

// Cut the spindle hole out of the middle.
const HOLE_MASK = "radial-gradient(circle, transparent 11.5%, #000 12%)";

interface CdDiscProps {
  size: number;
  /** How many failed reads this disc has been through. */
  scratches?: number;
  spinning?: boolean;
  glitch?: boolean;
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

/** Pseudo-random but stable per index, so scratches don't move on re-render. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function CdDisc({
  size,
  scratches = 0,
  spinning = false,
  glitch = false,
  children,
  style,
  className = "",
}: CdDiscProps) {
  // Each failed read adds a handful of scratches.
  const marks = useMemo(() => {
    const out: { d: string; w: number; light: boolean }[] = [];
    for (let i = 0; i < scratches * 6; i++) {
      const a = rand(i + 1) * Math.PI * 2;
      const r = 22 + rand(i + 7) * 24;
      const len = 0.25 + rand(i + 13) * 0.6;
      const x1 = 50 + Math.cos(a) * r;
      const y1 = 50 + Math.sin(a) * r;
      const x2 = 50 + Math.cos(a + len) * (r + (rand(i + 3) - 0.5) * 8);
      const y2 = 50 + Math.sin(a + len) * (r + (rand(i + 3) - 0.5) * 8);
      const cx = 50 + Math.cos(a + len / 2) * (r + 6);
      const cy = 50 + Math.sin(a + len / 2) * (r + 6);
      out.push({
        d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        w: 0.25 + rand(i + 21) * 0.5,
        light: rand(i + 5) > 0.4,
      });
    }
    return out;
  }, [scratches]);

  return (
    <div
      className={`relative rounded-full ${glitch ? "cd-glitch" : ""} ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      {/* The shiny disc itself, which spins. */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          backgroundImage: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95), rgba(255,255,255,0) 34%), ${IRIDESCENT}`,
          WebkitMaskImage: HOLE_MASK,
          maskImage: HOLE_MASK,
          boxShadow: "inset 0 0 0 2.5px #111111",
          animation: spinning ? "cd-spin 0.6s linear infinite" : undefined,
        }}
      >
        {/* Data rings. */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle, rgba(255,255,255,0) 0 3px, rgba(255,255,255,0.22) 3px 4px)",
          }}
        />
        {/* Clear hub ring around the hole. */}
        <div
          className="absolute rounded-full"
          style={{
            inset: "34%",
            background: "rgba(255,255,255,0.55)",
            boxShadow: "inset 0 0 0 2px #111111, 0 0 0 2px #111111",
          }}
        />
        {/* Hole edge. */}
        <div
          className="absolute rounded-full"
          style={{ inset: "38%", boxShadow: "0 0 0 2.5px #111111" }}
        />
      </div>

      {marks.length > 0 && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {marks.map((m, i) => (
            <path
              key={i}
              d={m.d}
              fill="none"
              stroke={m.light ? "#ffffff" : "#2a2a33"}
              strokeOpacity={m.light ? 0.95 : 0.7}
              strokeWidth={m.w}
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}

      {/* Whatever is written or stuck on the disc. */}
      {children && <div className="absolute inset-0">{children}</div>}
    </div>
  );
}
