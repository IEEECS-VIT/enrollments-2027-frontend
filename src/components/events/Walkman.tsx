"use client";

import { forwardRef } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import { Cassette, type ReelSpin } from "@/components/events/Cassette";
import type { TapeEvent } from "@/components/events/eventsData";

// A portrait personal cassette player in a 300x440 box: blue painted body, a
// brushed steel strip down the right with the transport keys, an orange eject
// button on top and a tall window the tape sits behind.
// The keys and window are real HTML laid over the drawing.

const W = 300;
const H = 440;
// Window, in drawing units. Its shape matches a cassette turned on its side.
const WIN = { x: 42, y: 112, w: 128, h: 200 };
// Steel strip.
const STRIP = { x: 236, y: 28, w: 52, h: 384 };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

interface WalkmanProps {
  loaded: TapeEvent | null;
  progress: number;
  spin: ReelSpin;
  playing: boolean;
  /** Keys work only while a tape is in and nothing is moving. */
  keysEnabled: boolean;
  windowRef: Ref<HTMLDivElement>;
  onRewind: () => void;
  onPlayPause: () => void;
  onForward: () => void;
  onEject: () => void;
}

export const Walkman = forwardRef<HTMLDivElement, WalkmanProps>(function Walkman(
  { loaded, progress, spin, playing, keysEnabled, windowRef, onRewind, onPlayPause, onForward, onEject },
  ref,
) {
  return (
    <div ref={ref} className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="wm-paint" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3F67AD" />
            <stop offset="0.55" stopColor="#2C4F8E" />
            <stop offset="1" stopColor="#1D3767" />
          </linearGradient>
          <linearGradient id="wm-cap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4A72B8" />
            <stop offset="1" stopColor="#30548F" />
          </linearGradient>
          <linearGradient id="wm-steel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8C96A3" />
            <stop offset="0.25" stopColor="#D9DEE4" />
            <stop offset="0.6" stopColor="#B4BCC6" />
            <stop offset="1" stopColor="#7D8693" />
          </linearGradient>
          <filter id="wm-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.08 0" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <filter id="wm-brushed" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.006" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.4 -0.1" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <linearGradient id="wm-light" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="0.4" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Headphone lead from the jack, trailing off the top. */}
        <path d="M196 26 C197 -8 160 -16 120 -10 S50 6 -80 -6" fill="none" stroke="#111216" strokeWidth="6" strokeLinecap="round" />
        <rect x="190" y="12" width="12" height="18" rx="3" fill="#15161A" />

        {/* Orange eject key housing (the key itself is HTML). */}
        <rect x="128" y="14" width="40" height="18" rx="3" fill="#1A2F57" />

        {/* Body. */}
        <rect x="10" y="24" width="282" height="396" rx="16" fill="url(#wm-paint)" stroke="#101A2E" strokeWidth="3" />
        <rect x="10" y="24" width="282" height="396" rx="16" fill="url(#wm-paint)" filter="url(#wm-grain)" />
        {/* Top cap and the seam under it. */}
        <path d="M26 24 H220 V86 H10 V40 Q10 24 26 24 Z" fill="url(#wm-cap)" />
        <path d="M10 88 H234" stroke="#16294D" strokeWidth="3" />
        <path d="M10 91 H234" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1.5" />
        {/* Jacks. */}
        {[204, 222].map((x) => (
          <g key={x}>
            <circle cx={x} cy="42" r="6" fill="#0E1A30" />
            <circle cx={x} cy="42" r="3" fill="#2A8F86" />
          </g>
        ))}
        <text x="196" y="62" className="font-chip" fontSize="6" fill="#DCE6F7" fillOpacity="0.7" letterSpacing="1">PHONES A B</text>

        {/* Wordmark on the cap. */}
        <text x="106" y="72" textAnchor="middle" className="font-display" fontSize="30" fontWeight="800" fill="#F4F1EA" letterSpacing="2">
          IEEE·CS
        </text>

        {/* Window bezel. */}
        <rect x={WIN.x - 6} y={WIN.y - 6} width={WIN.w + 12} height={WIN.h + 12} rx="14" fill="#14223F" />
        <rect x={WIN.x - 6} y={WIN.y - 6} width={WIN.w + 12} height={WIN.h + 12} rx="14" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="2" />

        {/* "Insert this way" arrow. */}
        <path d="M198 270 V214 H186 L204 190 L222 214 H210 V270 Z" fill="none" stroke="#F4F1EA" strokeWidth="2.5" strokeLinejoin="round" />

        {/* Model name. */}
        <text x="122" y="384" textAnchor="middle" className="font-display" fontSize="46" fontWeight="800" fontStyle="italic" fill="#F4F1EA" letterSpacing="-1">
          EVENTS
        </text>
        <text x="24" y="404" className="font-chip" fontSize="7" fill="#DCE6F7" fillOpacity="0.6" letterSpacing="2">
          DOCUMENTARY PLAYER · VLR-27
        </text>

        {/* Steel strip, with key slots. */}
        <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={STRIP.h} rx="10" fill="url(#wm-steel)" />
        <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={STRIP.h} rx="10" fill="url(#wm-steel)" filter="url(#wm-brushed)" />
        <path d={`M${STRIP.x + 2} ${STRIP.y + 6} V${STRIP.y + STRIP.h - 6}`} stroke="#5D6673" strokeWidth="2" />
        <text x={STRIP.x + 26} y="390" textAnchor="middle" className="font-chip" fontSize="6" fill="#4A525E" letterSpacing="1" transform={`rotate(-90 ${STRIP.x + 26} 390)`}>
          VOLUME
        </text>
        {[372, 380, 388, 396].map((y) => (
          <path key={y} d={`M${STRIP.x + 14} ${y} H${STRIP.x + 38}`} stroke="#6B7480" strokeWidth="2" />
        ))}

        {/* Paint light. */}
        <rect x="10" y="24" width="226" height="396" rx="16" fill="url(#wm-light)" pointerEvents="none" />
      </svg>

      {/* Power light. */}
      <span
        aria-hidden="true"
        className={`absolute size-[2.4%] rounded-full border border-black/50 ${playing ? "wm-led-on" : "bg-[#3A1212]"}`}
        style={{ left: pct(210, W), top: pct(300, H) }}
      />

      {/* Window: where the tape sits. Sized so a cassette on its side fills it. */}
      <div
        ref={windowRef}
        className="absolute overflow-hidden rounded-[10px] bg-[#0B0D12] [container-type:size]"
        style={{ left: pct(WIN.x, W), top: pct(WIN.y, H), width: pct(WIN.w, W), height: pct(WIN.h, H) }}
      >
        {loaded && (
          <div className="absolute left-1/2 top-1/2 h-[100cqw] w-[100cqh] -translate-x-1/2 -translate-y-1/2 rotate-90">
            <Cassette event={loaded} progress={progress} spin={spin} />
          </div>
        )}
        {!loaded && (
          <p className="absolute inset-0 grid place-items-center px-3 text-center font-chip text-[clamp(7px,1.6cqw+4px,11px)] leading-relaxed tracking-[0.2em] text-[#8EA3C7]/70">
            NO TAPE
          </p>
        )}
        {/* Glass. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0.05)_30%,transparent_55%,rgba(255,255,255,0.08)_80%)]" />
      </div>

      {/* Eject key on top. */}
      <WmKey
        label="Eject tape"
        disabled={!keysEnabled}
        onClick={onEject}
        className="wm-eject rounded-[3px] bg-[#F27A1A] shadow-[inset_0_-3px_0_#B4520A,inset_0_2px_0_#FFB070]"
        style={{ left: pct(131, W), top: pct(4, H), width: pct(34, W), height: pct(20, H) }}
      >
        <span className="font-sans text-[clamp(7px,0.8vw,11px)] font-bold leading-none text-[#5A2604]">⏏</span>
      </WmKey>

      {/* Transport keys on the strip. */}
      {(
        [
          ["Rewind to previous chapter", "◀◀", onRewind, 120],
          [playing ? "Pause" : "Play", playing ? "❚❚" : "▶", onPlayPause, 178],
          ["Fast forward to next chapter", "▶▶", onForward, 236],
        ] as const
      ).map(([label, glyph, onClick, y]) => (
        <WmKey
          key={label}
          label={label}
          disabled={!keysEnabled}
          onClick={onClick}
          pressed={label === "Pause" ? true : label === "Play" ? false : undefined}
          className="wm-key rounded-[5px]"
          style={{ left: pct(STRIP.x + 8, W), top: pct(y, H), width: pct(STRIP.w - 14, W), height: pct(50, H) }}
        >
          <span className="font-chip text-[clamp(7px,0.9vw,12px)] text-[#2B313A]">{glyph}</span>
        </WmKey>
      ))}
    </div>
  );
});

function WmKey({
  label,
  disabled,
  onClick,
  className,
  style,
  pressed,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  className: string;
  style: CSSProperties;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`absolute grid place-items-center transition-[transform,filter] duration-100 enabled:cursor-pointer enabled:active:translate-x-[2px] enabled:active:brightness-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F27A1A] ${className}`}
      style={style}
    >
      {children}
    </button>
  );
}
