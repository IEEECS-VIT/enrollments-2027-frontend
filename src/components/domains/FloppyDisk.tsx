"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useFontCycle } from "@/components/domains/useFontCycle";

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
  /** While true (hovered), the name flicks through lettering styles. */
  cycle?: boolean;
}

// 3.5" disk in a 300x310 box: chamfered top-right corner, metal shutter,
// paper label, write-protect holes.
const BODY =
  "M14 4 H270 L296 30 V292 Q296 306 282 306 H18 Q4 306 4 292 V18 Q4 4 14 4 Z";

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
      return (
        <path
          {...common}
          d="M0 -18 C2 -5 5 -2 18 0 C5 2 2 5 0 18 C-2 5 -5 2 -18 0 C-5 -2 -2 -5 0 -18 Z"
        />
      );
    case "smiley":
      return (
        <g {...common}>
          <path d="M-1 -17 C12 -18 18 -8 17 2 C16 13 6 18 -3 17 C-13 16 -18 6 -17 -3 C-16 -11 -9 -17 -1 -17" />
          <path d="M-7 -6 v3 M7 -6 v3" />
          <path d="M-8 5 C-4 11 5 11 9 4" />
        </g>
      );
    case "star":
      return (
        <path
          {...common}
          d="M0 -19 L5 -6 L19 -6 L8 3 L12 17 L0 9 L-12 17 L-8 3 L-19 -6 L-5 -6 Z"
        />
      );
  }
}

/** Short disk labels expanded onto multiple lines so they fit inside the paper label. */
const DISK_LABELS: Readonly<Record<string, readonly string[]>> = {
  pnm: ["Publicity", "and", "Marketing"],
};

/** A floppy disk with the domain name scribbled on its label in marker. */
export function FloppyDisk({
  id,
  label,
  look,
  write,
  cycle = false,
}: FloppyDiskProps) {
  const rootRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<SVGTextElement>(null);
  useFontCycle(nameRef, cycle);

  // Write the label like a hand would: the word is uncovered left to right,
  // then the underline and doodle are drawn.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const reveal = root.querySelector<SVGRectElement>("[data-reveal]");
      if (!reveal) return;
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Disks further back just show their label; the one that comes to the
      // front gets it written again, stroke by stroke from the left.
      if (!write || reduce) {
        gsap.set(reveal, { attr: { width: 240 } });
        return;
      }
      gsap.fromTo(
        reveal,
        { attr: { width: 0 } },
        { attr: { width: 240 }, duration: 0.8, ease: "steps(12)" },
      );
    },
    { dependencies: [write], scope: rootRef },
  );

  const clipId = `disk-write-${id}`;
  const lines = DISK_LABELS[label.trim().toLowerCase()] ?? [label];
  const isMultiline = lines.length > 1;
  const maxLineLength = Math.max(...lines.map((line) => line.length));
  const fontSize = isMultiline
    ? maxLineLength > 9 ? 23 : 28
    : label.length > 8 ? 33 : label.length > 4 ? 48 : 58;
  const f = (name: string) => `${name}-${id}`;

  return (
    <svg
      ref={rootRef}
      viewBox="0 0 300 310"
      className="block h-auto w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {/* Matte plastic: fine grain plus soft light from the top left. */}
        <filter id={f("grain")} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.95"
            numOctaves="2"
            seed="3"
          />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <linearGradient id={f("light")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
        {/* Brushed steel: cool grey with fine horizontal streaks. */}
        <linearGradient id={f("steel")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C9D2DE" />
          <stop offset="0.45" stopColor="#9DA9B9" />
          <stop offset="0.55" stopColor="#B7C1CE" />
          <stop offset="1" stopColor="#7F8B9C" />
        </linearGradient>
        <filter id={f("brushed")} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.004 0.9"
            numOctaves="2"
            seed="7"
          />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.35 -0.08" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        {/* Dry marker: streaky gaps along the stroke and slightly torn edges. */}
        <filter id={f("dry")} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.01 0.3"
            numOctaves="2"
            seed="11"
            result="streaks"
          />
          <feColorMatrix
            in="streaks"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.6 0 0 0 1.62"
            result="mask"
          />
          <feComposite
            in="SourceGraphic"
            in2="mask"
            operator="in"
            result="streaked"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.09"
            numOctaves="1"
            seed="2"
            result="wobble"
          />
          <feDisplacementMap
            in="streaked"
            in2="wobble"
            scale="3.5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <clipPath id={clipId}>
          <rect data-reveal x="30" y="120" width="0" height="160" />
        </clipPath>
        <clipPath id={f("body")}>
          <path d={BODY} />
        </clipPath>
      </defs>

      {/* Matte shell. */}
      <path d={BODY} fill={look.body} />
      <g clipPath={`url(#${f("body")})`}>
        <rect
          width="300"
          height="310"
          fill={look.body}
          filter={`url(#${f("grain")})`}
        />
        <rect width="300" height="310" fill={`url(#${f("light")})`} />
        {/* Corner holes and the raised rim round the face. */}
        <rect x="14" y="280" width="13" height="13" rx="1.5" fill="#000" />
        <rect x="273" y="280" width="13" height="13" rx="1.5" fill="#000" />
        <rect x="273" y="44" width="11" height="11" rx="1.5" fill="#000" />
        <path
          d="M12 300 H288"
          stroke="#FFFFFF"
          strokeOpacity="0.07"
          strokeWidth="2"
        />
      </g>
      <path d={BODY} fill="none" stroke="#000" strokeWidth="3" />
      <path
        d="M16 9 H268"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Recess the shutter slides in. */}
      <rect
        x="60"
        y="4"
        width="196"
        height="96"
        rx="4"
        fill="#000"
        fillOpacity="0.35"
      />
      {/* Brushed steel shutter with its two windows. */}
      <g>
        <rect
          x="76"
          y="4"
          width="160"
          height="88"
          rx="3"
          fill={`url(#${f("steel")})`}
        />
        <rect
          x="76"
          y="4"
          width="160"
          height="88"
          rx="3"
          fill="#FFF"
          filter={`url(#${f("brushed")})`}
        />
        <rect
          x="76"
          y="4"
          width="160"
          height="88"
          rx="3"
          fill="none"
          stroke="#3E4652"
          strokeWidth="2"
        />
        <path
          d="M78 7 H234"
          stroke="#FFF"
          strokeOpacity="0.7"
          strokeWidth="1.5"
        />
        <rect
          x="168"
          y="16"
          width="34"
          height="62"
          rx="2"
          fill="#1C1F24"
          stroke="#3E4652"
          strokeWidth="1.5"
        />
        <rect
          x="171"
          y="19"
          width="28"
          height="8"
          fill="#FFF"
          fillOpacity="0.08"
        />
      </g>
      <path
        d="M26 42 l8 -12 l8 12 M34 30 v17"
        fill="none"
        stroke="#FFF"
        strokeOpacity="0.55"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Paper label with faint ruled lines. */}
      <rect x="34" y="116" width="232" height="164" rx="5" fill="#F7F1E3" />
      {[176, 200, 224, 248].map((y) => (
        <path
          key={y}
          d={`M44 ${y} H256`}
          stroke="#8FA7C8"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
      ))}
      <rect
        x="34"
        y="116"
        width="232"
        height="164"
        rx="5"
        fill="none"
        stroke="#000"
        strokeWidth="2"
      />
      <path
        d="M36 120 H264"
        stroke="#000"
        strokeOpacity="0.08"
        strokeWidth="5"
      />

      {/* Marker writing with a dry-brush texture, uncovered as it is written.
          The texture sits inside the clip, not on the same group: with both on
          one group, Chrome sometimes paints the label blank on the 3D disks. */}
      <g clipPath={`url(#${clipId})`}>
        <g filter={`url(#${f("dry")})`}>
          <text
            ref={nameRef}
            x="150"
            y={isMultiline ? 162 : 220}
            textAnchor="middle"
            fill={look.ink}
            style={{
              fontFamily: "var(--font-marker)",
              fontSize,
              letterSpacing: isMultiline ? "0.5px" : "1px",
            }}
            transform="rotate(-5 150 208)"
          >
            {isMultiline
              ? lines.map((line, i) => (
                  <tspan key={line} x="150" dy={i === 0 ? 0 : 28}>
                    {line}
                  </tspan>
                ))
              : label}
          </text>
          {/* Tapered swoosh underline, thick in the middle and thin at the ends. */}
          <path
            d="M64 250 C110 236 180 232 238 232 C200 238 150 246 120 252 C100 255 80 256 64 250 Z"
            fill={look.ink}
          />
          <path
            d="M92 262 C130 254 175 252 214 251 C180 256 140 262 110 264 Z"
            fill={look.ink}
            opacity="0.85"
          />
          <g transform="translate(238 146) rotate(-8) scale(0.8)">
            <Doodle kind={look.doodle} ink={look.ink} />
          </g>
        </g>
      </g>
    </svg>
  );
}
