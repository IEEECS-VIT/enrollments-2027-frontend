"use client";

import { useId } from "react";
import type { TapeEvent } from "@/components/events/eventsData";

export type ReelSpin = "off" | "play" | "ff" | "rew";

interface CassetteProps {
  event: TapeEvent;
  /** How far through the tape we are, 0-1. Moves tape from the left reel to the right. */
  progress?: number;
  spin?: ReelSpin;
  className?: string;
}

// A compact cassette in a 400x256 box: smoked clear shell, paper label with a
// handwritten title, reels behind a window, the head opening along the bottom.
const SHELL = "M16 4 H384 Q396 4 396 16 V240 Q396 252 384 252 H16 Q4 252 4 240 V16 Q4 4 16 4 Z";
const HEAD = "M96 252 L116 200 H284 L304 252 Z";

const REELS = [148, 252] as const;
const REEL_Y = 118;

function Reel({ cx, spin }: { cx: number; spin: ReelSpin }) {
  return (
    <g className={`tape-reel tape-reel--${spin}`} style={{ transformOrigin: `${cx}px ${REEL_Y}px` }}>
      <circle cx={cx} cy={REEL_Y} r="21" fill="#EDEAE2" />
      <circle cx={cx} cy={REEL_Y} r="21" fill="none" stroke="#BDB8AC" strokeWidth="2" />
      <circle cx={cx} cy={REEL_Y} r="11" fill="#15171C" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect
          key={a}
          x={cx - 2.5}
          y={REEL_Y - 12}
          width="5"
          height="6"
          fill="#EDEAE2"
          transform={`rotate(${a} ${cx} ${REEL_Y})`}
        />
      ))}
    </g>
  );
}

export function Cassette({ event, progress = 0, spin = "off", className }: CassetteProps) {
  const uid = useId().replace(/:/g, "");
  const f = (name: string) => `${name}-${uid}`;
  // Tape packs: the left one empties as the right one fills.
  const p = Math.min(1, Math.max(0, progress));
  const left = 26 + (1 - p) * 22;
  const right = 26 + p * 22;

  return (
    <svg viewBox="0 0 400 256" className={`block h-auto w-full overflow-visible ${className ?? ""}`} aria-hidden="true">
      <defs>
        <linearGradient id={f("shell")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3A4150" stopOpacity="0.92" />
          <stop offset="0.5" stopColor="#20242D" stopOpacity="0.88" />
          <stop offset="1" stopColor="#14171D" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={f("sheen")} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id={f("paper")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.12 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <clipPath id={f("window")}>
          <rect x="112" y="92" width="176" height="52" rx="10" />
        </clipPath>
      </defs>

      {/* Shell, with a moulded inner lip. */}
      <path d={SHELL} fill={`url(#${f("shell")})`} stroke="#0B0C10" strokeWidth="4" />
      <path d="M14 14 H386 V242 H14 Z" fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2" />

      {/* Paper label. */}
      <g>
        <rect x="26" y="20" width="348" height="168" rx="6" fill={event.label} />
        <rect x="26" y="20" width="348" height="168" rx="6" fill={event.label} filter={`url(#${f("paper")})`} />
        <rect x="26" y="20" width="348" height="54" rx="6" fill="#F6F0E2" />
        <path d="M40 56 H360 M40 68 H360" stroke={event.ink} strokeOpacity="0.18" strokeWidth="1.5" />
        <text x="44" y="56" className="font-marker" fontSize="30" fill={event.ink} transform="rotate(-1.5 44 56)">
          {event.title}
        </text>
        <text x="350" y="44" textAnchor="end" className="font-chip" fontSize="16" fill={event.ink} fillOpacity="0.75">
          A
        </text>
        <text x="40" y="176" className="font-chip" fontSize="11" fill={event.ink} letterSpacing="2">
          {event.subtitle.toUpperCase()}
        </text>
        <text x="360" y="176" textAnchor="end" className="font-display" fontSize="20" fontWeight="800" fill={event.ink} letterSpacing="-0.5">
          DOC-{event.length}
        </text>
      </g>

      {/* Window onto the reels. */}
      <rect x="108" y="88" width="184" height="60" rx="12" fill="#0E1015" />
      <g clipPath={`url(#${f("window")})`}>
        <rect x="112" y="92" width="176" height="52" fill="#1A1D24" />
        <circle cx={REELS[0]} cy={REEL_Y} r={left} fill="#4A2F22" />
        <circle cx={REELS[1]} cy={REEL_Y} r={right} fill="#4A2F22" />
        <path d={`M${REELS[0] - left} ${REEL_Y + 20} L200 140 L${REELS[1] + right} ${REEL_Y + 20}`} fill="none" stroke="#3A2419" strokeWidth="2" />
        <path d="M200 96 V140" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1" />
      </g>
      {REELS.map((cx) => (
        <Reel key={cx} cx={cx} spin={spin} />
      ))}

      {/* Head opening and its holes. */}
      <path d={HEAD} fill="#15181F" stroke="#0B0C10" strokeWidth="3" />
      <path d="M120 236 H280" stroke="#4A2F22" strokeWidth="4" />
      {[150, 176, 224, 250].map((x) => (
        <rect key={x} x={x - 6} y="212" width="12" height="12" rx="2" fill="#07080B" />
      ))}

      {/* Screws. */}
      {[
        [20, 20],
        [380, 20],
        [20, 236],
        [380, 236],
        [200, 236],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="6" fill="#2A2E36" stroke="#0B0C10" strokeWidth="1.5" />
          <path d={`M${x - 3.5} ${y} H${x + 3.5} M${x} ${y - 3.5} V${y + 3.5}`} stroke="#0B0C10" strokeWidth="1.5" />
        </g>
      ))}

      {/* Light catching the plastic. */}
      <path d={SHELL} fill={`url(#${f("sheen")})`} pointerEvents="none" />
    </svg>
  );
}
