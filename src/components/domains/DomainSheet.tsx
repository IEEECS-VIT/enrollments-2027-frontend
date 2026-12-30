"use client";

import { useRef, useState } from "react";
import type { DomainArea, DomainInfo } from "@/lib/siteConfig";
import { MarkerCircle, type MarkerLook } from "@/components/landing/MarkerCircle";
import { MarkerDoodle, type DoodleKind } from "@/components/domains/MarkerDoodles";
import { useFontCycle } from "@/components/domains/useFontCycle";
import styles from "./DomainsMobile.module.css";

/** Random choices for one opening of the sheet, so it's never quite the same. */
export interface SheetVariant {
  accent: string;
  tilt: number;
  highlightTilt: number;
  bullet: DoodleKind;
  circle: MarkerLook;
}

interface DomainSheetProps {
  index: number;
  domain: DomainInfo;
  area: DomainArea;
  ink: string;
  variant: SheetVariant;
  interactive: boolean;
  onClose: () => void;
  onApply?: () => void;
}

/**
 * Headings spelled out in full on the sheet, one entry per line, keyed by the
 * disk's short label. Disks keep the short label. Keyed by label, not area id:
 * live tracks the stage can't match to a design template fall back to a
 * generic id, but keep their label.
 */
const SHEET_TITLES: Readonly<Record<string, readonly string[]>> = {
  PnM: ["Publicity and", "Marketing"],
  CC: ["Competitive", "Coding"],
};

/** The marker-kit page that comes out of a disk: loud type, highlighter and scribbles. */
export function DomainSheet({ index, domain, area, ink, variant, interactive, onClose, onApply }: DomainSheetProps) {
  const { name, tagline, description } = area;
  const titleLines = SHEET_TITLES[name] ?? [name];
  const long = titleLines.length > 1 || name.length > 8;
  const titleRef = useRef<HTMLSpanElement>(null);
  const [hovering, setHovering] = useState(false);
  useFontCycle(titleRef, hovering, "var(--font-display)");

  return (
    <div
      className={`${styles.sheet} @container relative border-2 border-[#111111] bg-[#F7F3EA] px-8 pt-9 pb-8 shadow-[10px_12px_0_rgb(17_17_17/0.9)]`}
      style={{ transform: `rotate(${variant.tilt}deg)` }}
    >
      {/* Tape holding it down. */}
      <span
        aria-hidden="true"
        className="absolute -top-4 left-1/2 h-8 w-28 -translate-x-1/2 bg-[#F4EBC9]/80 shadow-sm"
        style={{ transform: `rotate(${-variant.tilt * 2 - 3}deg)` }}
      />

      <div className={`${styles.sheetHeader} flex items-center gap-2 whitespace-nowrap text-[11px] font-bold tracking-[0.15em] sm:tracking-[0.3em]`}>
        <span>DISK {String(index + 1).padStart(2, "0")}</span>
        <MarkerDoodle kind="arrow" weight={3} className="hidden h-5 w-6 @[320px]:block" />
        <span className="hidden @[320px]:inline">{domain.label}</span>
        <button type="button" tabIndex={interactive ? 0 : -1} onClick={onClose}
          className="-my-3 ml-auto min-h-11 cursor-pointer font-marker text-sm font-normal tracking-normal underline underline-offset-4">
          Close
        </button>
      </div>

      <div className={styles.sheetBody}>
      {/* Headline: heavy condensed letters over a highlighter swath, circled in marker. */}
      {/* Fixed height: the lettering fonts all have different sizes, so the
          title must not push the rest of the sheet around while it flicks. */}
      <h2
        className={`${styles.sheetTitle} relative mt-4 block w-fit whitespace-nowrap`}
        style={{
          fontSize: long ? "min(13cqw, clamp(40px, 4.6vw, 70px))" : "clamp(56px, 7vw, 104px)",
          // One 0.9em line, plus 0.85em (the line height) for each extra line.
          height: `${0.9 + (titleLines.length - 1) * 0.85}em`,
        }}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovering(true); }}
        onPointerLeave={() => setHovering(false)}
      >
        <span
          aria-hidden="true"
          className="absolute -inset-x-3 top-[38%] h-[46%] mix-blend-multiply"
          style={{ background: variant.accent, opacity: 0.85, transform: `rotate(${variant.highlightTilt}deg)` }}
        />
        <span
          ref={titleRef}
          className="relative z-10 block uppercase leading-[0.85] text-[#111111]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontVariationSettings: '"wdth" 75',
            fontSize: "1em",
            letterSpacing: "-0.02em",
          }}
        >
          {titleLines.length > 1 ? titleLines.map(line => <span key={line} className="block">{line}</span>) : name}
        </span>
        <MarkerCircle look={variant.circle} delay={0.35} stretch />
      </h2>

      <p className="relative mt-5 inline-block text-xl font-bold">
        {tagline}
        <svg aria-hidden="true" viewBox="0 0 200 14" preserveAspectRatio="none" className="absolute -bottom-3 left-0 h-3 w-full">
          <path d="M2 8 C30 2 50 13 80 7 S140 2 198 8" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </svg>
      </p>
      <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-[#111111]/85">{description}</p>

      <p className="mt-5 flex items-center gap-2 text-sm font-bold uppercase">
        <MarkerDoodle kind={variant.bullet} color={ink} weight={3} className="h-4 w-4 shrink-0" />
        {domain.label}
      </p>

      <div className="mt-7">
        <button
          type="button"
          tabIndex={interactive ? 0 : -1}
          disabled={!onApply}
          onClick={onApply}
          className="-rotate-2 bg-[#111111] px-5 py-3 text-sm font-extrabold tracking-[0.18em] text-[#F7F3EA] transition-transform hover:-translate-y-0.5 hover:-rotate-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
        >
          {onApply ? "APPLY FOR " + name.toUpperCase() : "PREVIEW ONLY"}
        </button>
      </div>
      </div>
    </div>
  );
}
