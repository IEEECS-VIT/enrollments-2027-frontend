"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export type DiskDoodle = "dot" | "sparkle" | "smiley" | "star";

export interface DiskLook {
  /** Plastic colour of the disk. */
  body: string;
  /** Darker edge of the same plastic. */
  edge: string;
  /** Marker ink on the label. */
  ink: string;
  doodle: DiskDoodle;
}

interface FloppyDiskProps {
  id: string;
  label: string;
  look: DiskLook;
  /** Turning this on scribbles the label again, as if written just now. */
  write: boolean;
}

// 3.5" disk in a 300x310 box: chamfered top-right corner, metal shutter,
// paper label, write-protect holes.
const BODY = "M14 4 H270 L296 30 V292 Q296 306 282 306 H18 Q4 306 4 292 V18 Q4 4 14 4 Z";

function Doodle({ kind, ink }: { kind: DiskDoodle; ink: string }) {
  const common = {
    fill: "none",
    stroke: ink,
    strokeWidth: 5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (kind) {
    case "dot":
      return <circle cx="0" cy="0" r="13" fill={ink} />;
    case "sparkle":
      return <path {...common} d="M0 -18 C2 -5 5 -2 18 0 C5 2 2 5 0 18 C-2 5 -5 2 -18 0 C-5 -2 -2 -5 0 -18 Z" />;
    case "smiley":
      return (
        <g {...common}>
          <path d="M-1 -17 C12 -18 18 -8 17 2 C16 13 6 18 -3 17 C-13 16 -18 6 -17 -3 C-16 -11 -9 -17 -1 -17" />
          <path d="M-7 -6 v3 M7 -6 v3" />
          <path d="M-8 5 C-4 11 5 11 9 4" />
        </g>
      );
    case "star":
      return <path {...common} d="M0 -19 L5 -6 L19 -6 L8 3 L12 17 L0 9 L-12 17 L-8 3 L-19 -6 L-5 -6 Z" />;
  }
}

/** A floppy disk with the domain name scribbled on its label in marker. */
export function FloppyDisk({ id, label, look, write }: FloppyDiskProps) {
  const rootRef = useRef<SVGSVGElement>(null);

  // Write the label like a hand would: the word is uncovered left to right,
  // then the underline and doodle are drawn.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const reveal = root.querySelector<SVGRectElement>("[data-reveal]");
      const strokes = root.querySelectorAll<SVGPathElement>("[data-stroke]");
      if (!reveal) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Disks further back just show their label; the one that comes to the
      // front gets it scribbled again.
      if (!write || reduce) {
        gsap.set(reveal, { attr: { width: 220 } });
        gsap.set(strokes, { strokeDashoffset: 0 });
        return;
      }
      gsap
        .timeline()
        .fromTo(reveal, { attr: { width: 0 } }, { attr: { width: 220 }, duration: 0.55, ease: "steps(9)" })
        .fromTo(strokes, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 0.35, ease: "power1.inOut", stagger: 0.12 });
    },
    { dependencies: [write], scope: rootRef },
  );

  const clipId = `disk-write-${id}`;
  const fontSize = label.length > 4 ? 48 : 56;

  return (
    <svg ref={rootRef} viewBox="0 0 300 310" className="block h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`disk-sheen-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id={`disk-metal-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#B9B9B4" />
          <stop offset="0.5" stopColor="#E4E3DE" />
          <stop offset="1" stopColor="#A9A8A2" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect data-reveal x="48" y="150" width="0" height="110" />
        </clipPath>
      </defs>

      {/* Plastic shell with a visible thickness edge. */}
      <path d={BODY} fill={look.edge} transform="translate(6 7)" />
      <path d={BODY} fill={look.body} stroke="#111111" strokeWidth="3" />
      <path d={BODY} fill={`url(#disk-sheen-${id})`} />

      {/* Metal shutter with its window, and the recess it slides in. */}
      <rect x="66" y="4" width="168" height="18" fill={look.edge} />
      <rect x="82" y="4" width="136" height="86" rx="3" fill={`url(#disk-metal-${id})`} stroke="#111111" strokeWidth="2.5" />
      <rect x="168" y="16" width="30" height="60" rx="2" fill="#2A2A2A" stroke="#111111" strokeWidth="2" />
      <path d="M90 14 H160" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />
      <path d="M28 40 l8 -12 l8 12 M36 28 v18" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />

      {/* Paper label. */}
      <rect x="36" y="118" width="228" height="160" rx="6" fill="#FBF6E9" stroke="#111111" strokeWidth="2.5" />
      <path d="M40 126 H258" stroke="#000000" strokeOpacity="0.06" strokeWidth="6" />

      {/* Write-protect and density holes. */}
      <rect x="14" y="282" width="12" height="12" fill="#111111" />
      <rect x="274" y="282" width="12" height="12" fill="#111111" />

      {/* Marker writing, uncovered as if written. */}
      <g clipPath={`url(#${clipId})`}>
        <text
          x="150"
          y="222"
          textAnchor="middle"
          fill={look.ink}
          style={{ fontFamily: "var(--font-marker)", fontSize, letterSpacing: "1px" }}
          transform="rotate(-5 150 210)"
        >
          {label}
        </text>
      </g>
      <path
        data-stroke
        pathLength={100}
        strokeDasharray="100"
        d="M74 246 C110 240 160 238 226 236 M92 256 C130 251 170 250 206 249"
        fill="none"
        stroke={look.ink}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g transform="translate(236 146) rotate(-8) scale(0.8)">
        <g opacity="0.95">
          <Doodle kind={look.doodle} ink={look.ink} />
        </g>
      </g>
    </svg>
  );
}
