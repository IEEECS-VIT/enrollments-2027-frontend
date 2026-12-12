"use client";

import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";
import { COLOR_GRAIN, FILM_GRAIN } from "@/components/login/textures";

/**
 * holo   — speckled purple/green holographic grain (a fresh disc)
 * glow   — pink-white bloom with sparkle dust (burning)
 * glitch — black with neon glitch smears (rejected)
 */
export type DiscLook = "holo" | "glow" | "glitch";

interface CdDiscProps {
  size: number;
  look?: DiscLook;
  /** How many failed reads this disc has been through. */
  scratches?: number;
  spinning?: boolean;
  shake?: boolean;
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

// The printed/data area is a ring between these radii (as % of the disc).
const DATA_RING =
  "radial-gradient(circle closest-side, transparent 31%, #000 33%, #000 93%, transparent 94%)";
// The whole disc minus its spindle hole.
const DISC_MASK = "radial-gradient(circle closest-side, transparent 15%, #000 15.5%)";

/** Pseudo-random but stable per index. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const HOLO =
  "conic-gradient(from 210deg, #6a3fd0, #3e9fa4, #78c96a, #4f69f2, #b04fd6, #3ab2a2, #8f5df7, #4b5be8, #6a3fd0)";
const GLOW =
  "radial-gradient(circle closest-side, #ffffff 34%, #fbeaf7 48%, #e8c2e6 60%, #b98ab8 74%, #3a2440 94%)";

const GLITCH_COLORS = ["#ff3fd2", "#3ff0ff", "#7a5cff", "#ff4a5e", "#41ff8a", "#ffe14a"];

function DataLayer({ look }: { look: DiscLook }) {
  const glitchBars = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        x: rand(i + 1) * 80 + 5,
        y: rand(i + 40) * 90 + 5,
        w: 4 + rand(i + 80) * 26,
        h: 0.6 + rand(i + 120) * 3.2,
        c: GLITCH_COLORS[Math.floor(rand(i + 160) * GLITCH_COLORS.length)],
        o: 0.55 + rand(i + 200) * 0.45,
      })),
    [],
  );
  const dust = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        a: rand(i + 300) * Math.PI * 2,
        r: 17 + rand(i + 350) * 29,
        s: 0.25 + rand(i + 400) * 0.6,
      })),
    [],
  );

  if (look === "glitch") {
    return (
      <div className="absolute inset-0" style={{ background: "#07060b" }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <filter id="cd-smear" x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="0.5 0.15" />
            </filter>
          </defs>
          <g filter="url(#cd-smear)">
            {glitchBars.map((b, i) => (
              <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.c} opacity={b.o} />
            ))}
          </g>
          {dust.map((d, i) => (
            <circle key={i} cx={50 + Math.cos(d.a) * d.r} cy={50 + Math.sin(d.a) * d.r} r={d.s * 0.35} fill="#fff" />
          ))}
        </svg>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle closest-side, rgba(220,90,255,0.6) 34%, rgba(220,90,255,0) 60%)",
            mixBlendMode: "screen",
          }}
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0" style={{ backgroundImage: look === "holo" ? HOLO : GLOW }}>
      {look === "holo" && (
        // Soft bands so the colour sits in rings, like the reference.
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle closest-side, rgba(140,70,230,0.5) 36%, rgba(60,170,150,0.35) 50%, rgba(150,80,220,0.6) 64%, rgba(70,160,140,0.4) 80%, rgba(120,70,220,0.5) 94%)",
            mixBlendMode: "hard-light",
          }}
        />
      )}
      {/* The grain itself. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: look === "holo" ? COLOR_GRAIN : FILM_GRAIN,
          backgroundSize: "140px 140px",
          mixBlendMode: look === "holo" ? "hard-light" : "multiply",
          opacity: look === "holo" ? 0.75 : 0.35,
        }}
      />
      {look === "glow" && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          {dust.map((d, i) => (
            <circle
              key={i}
              cx={50 + Math.cos(d.a) * d.r}
              cy={50 + Math.sin(d.a) * d.r}
              r={d.s * 0.5}
              fill="#fff"
              opacity={0.85}
            />
          ))}
        </svg>
      )}
    </div>
  );
}

export function CdDisc({
  size,
  look = "holo",
  scratches = 0,
  spinning = false,
  shake = false,
  children,
  style,
  className = "",
}: CdDiscProps) {
  const marks = useMemo(() => {
    const out: { d: string; w: number }[] = [];
    for (let i = 0; i < scratches * 7; i++) {
      const a = rand(i + 1) * Math.PI * 2;
      const r = 18 + rand(i + 7) * 30;
      const len = 0.2 + rand(i + 13) * 0.7;
      const drift = (rand(i + 3) - 0.5) * 8;
      const p = (t: number, dr: number) =>
        `${(50 + Math.cos(a + len * t) * (r + dr)).toFixed(1)} ${(50 + Math.sin(a + len * t) * (r + dr)).toFixed(1)}`;
      out.push({ d: `M${p(0, 0)} Q${p(0.5, 5)} ${p(1, drift)}`, w: 0.12 + rand(i + 21) * 0.3 });
    }
    return out;
  }, [scratches]);

  return (
    <div
      className={`relative rounded-full ${shake ? "cd-shake" : ""} ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{
          WebkitMaskImage: DISC_MASK,
          maskImage: DISC_MASK,
          filter: "drop-shadow(0 18px 22px rgba(0,0,0,0.55))",
        }}
      >
        {/* Spinning part: the clear polycarbonate and the data ring. */}
        <div
          className="absolute inset-0 rounded-full"
          style={{ animation: spinning ? "cd-spin 0.7s linear infinite" : undefined }}
        >
          {/* Clear disc body. */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: "rgba(225,230,240,0.07)",
              boxShadow:
                "inset 0 0 0 1px rgba(255,255,255,0.75), inset 0 0 0 3px rgba(255,255,255,0.08), inset 0 0 0 4px rgba(255,255,255,0.3)",
            }}
          />
          <div className="absolute inset-0" style={{ WebkitMaskImage: DATA_RING, maskImage: DATA_RING }}>
            <DataLayer look={look} />
          </div>
          {/* Fine grooves across the whole disc. */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              backgroundImage:
                "repeating-radial-gradient(circle, rgba(255,255,255,0) 0 2px, rgba(255,255,255,0.07) 2px 2.6px)",
            }}
          />
          {/* Clear hub rings. */}
          {[0.6, 0.5, 0.42, 0.34].map((r) => (
            <div
              key={r}
              className="absolute rounded-full"
              style={{
                inset: `${(1 - r) * 50}%`,
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.55)",
                background: r === 0.34 ? "rgba(255,255,255,0.05)" : undefined,
              }}
            />
          ))}
        </div>

        {/* Fixed reflections: they don't turn with the disc. */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            backgroundImage:
              "conic-gradient(from 0deg, rgba(255,255,255,0) 0deg 55deg, rgba(255,255,255,0.4) 68deg, rgba(255,255,255,0) 82deg 235deg, rgba(255,255,255,0.28) 248deg, rgba(255,255,255,0) 262deg)",
            mixBlendMode: "screen",
          }}
        />
      </div>

      {marks.length > 0 && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {marks.map((m, i) => (
            <path key={i} d={m.d} fill="none" stroke="#ffffff" strokeOpacity={0.8} strokeWidth={m.w} strokeLinecap="round" />
          ))}
        </svg>
      )}

      {children && <div className="absolute inset-0">{children}</div>}
    </div>
  );
}
