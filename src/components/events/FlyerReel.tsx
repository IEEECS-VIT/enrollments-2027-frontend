"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Footage } from "@/components/events/Footage";
import type { TapeEvent } from "@/components/events/eventsData";

interface FlyerReelProps {
  event: TapeEvent;
  tapeNumber: number;
  next: TapeEvent | null;
  onChapter: (i: number) => void;
  onEject: () => void;
  onNext: () => void;
}

const TILT = [-2.2, 1.6, -1.1, 2.4, -1.8];
const SHIFT = [0, 14, -10, 8, -4];

function torn(seed: number) {
  const pts: string[] = [];
  let s = seed;
  const r = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let x = 0; x <= 100; x += 2.5) pts.push(`${x}% ${100 - r() * 2.2}%`);
  return `polygon(0 0, 100% 0, ${pts.reverse().join(", ")})`;
}

function inkOn(bg: string) {
  const n = parseInt(bg.slice(1), 16);
  const l =
    0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return l > 150 ? "#15171C" : "#EFE7D6";
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function FlyerReel({
  event,
  tapeNumber,
  next,
  onChapter,
  onEject,
  onNext,
}: FlyerReelProps) {
  const sections = useRef<(HTMLElement | null)[]>([]);
  const total = event.chapters.length;
  const [pasted, setPasted] = useState<boolean[]>(() =>
    event.chapters.map(() => false),
  );

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.index);
          if (Number.isNaN(i) || i >= total) return;
          setPasted((p) => (p[i] ? p : p.map((v, k) => (k === i ? true : v))));
        });
      },
      { rootMargin: "0px 0px -42% 0px" },
    );
    sections.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [total]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.index);
          if (!Number.isNaN(i)) onChapter(Math.min(i, total - 1));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [onChapter, total]);

  const palettes = [event.label, "#EFE7D6", "#15171C"];

  return (
    <div className="relative">
      {event.chapters.map((c, i) => {
        const bg = palettes[i % palettes.length];
        const fg = inkOn(bg);
        const style: CSSProperties = {
          background: bg,
          color: fg,
          clipPath: torn(i * 31 + tapeNumber),
        };
        const place: CSSProperties = {
          rotate: `${TILT[i % TILT.length]}deg`,
          translate: `${SHIFT[i % SHIFT.length]}px 0`,
        };
        const prev = i > 0 ? palettes[(i - 1) % palettes.length] : null;
        return (
          <section
            key={c.title}
            ref={(el) => {
              sections.current[i] = el;
            }}
            data-index={i}
            className="relative h-[115dvh] first:h-[100dvh]"
            aria-label={`Chapter ${i + 1}: ${c.title}`}
          >
            <div
              className="flyer-stack sticky top-[calc(var(--navbar-height)+4dvh)] mx-auto w-full max-w-[34rem]"
              style={place}
            >
              {prev && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 brightness-[0.72]"
                  style={{
                    background: prev,
                    clipPath: torn(i * 17 + 5),
                    rotate: `${-TILT[i % TILT.length] * 1.6}deg`,
                    translate: "-10px 14px",
                  }}
                />
              )}
              <article
                className="flyer-paste relative px-6 pb-9 pt-5"
                data-pasted={pasted[i] ? "" : undefined}
                style={style}
              >
                <p className="flex justify-between font-chip text-[10px] tracking-[0.25em] opacity-80">
                  <span>IEEE-CS PRESENTS · TAPE {pad(tapeNumber)}</span>
                  <span>
                    {pad(i + 1)}/{pad(total)}
                  </span>
                </p>
                <h2 className="mt-2 font-display text-[clamp(2.8rem,5.4vw,5rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.05em] [font-variation-settings:'wdth'_75]">
                  {c.title}
                </h2>
                <div className="relative mt-4 aspect-[16/10] max-h-[34dvh] w-full overflow-hidden border-[3px] border-current">
                  <div className="absolute inset-0 [filter:grayscale(1)_contrast(1.5)_brightness(1.05)]">
                    <Footage
                      scene={c.scene}
                      tint={event.label}
                      seed={i + tapeNumber * 7}
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 mix-blend-multiply"
                    style={{ background: event.label, opacity: 0.55 }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 opacity-40 mix-blend-multiply [background-image:radial-gradient(#000_1.1px,transparent_1.3px)] [background-size:5px_5px]"
                  />
                </div>
                <p
                  className="mt-4 -rotate-1 font-marker text-xl leading-tight"
                  style={{ color: bg === "#E5533D" ? "#F2D14B" : "#E5533D" }}
                >
                  &ldquo;{c.caption}&rdquo;
                </p>
                <p className="mt-2 text-[15px] leading-snug opacity-85">
                  {c.body}
                </p>
                <p className="mt-4 border-t-2 border-dashed border-current pt-2 font-chip text-[11px] tracking-[0.2em]">
                  {c.stamp}
                </p>
              </article>
              <span
                aria-hidden="true"
                className="flyer-tape absolute -top-2.5 left-6 h-6 w-20 -rotate-6"
              />
              <span
                aria-hidden="true"
                className="flyer-tape absolute -top-2.5 right-6 h-6 w-20 rotate-6"
              />
            </div>
          </section>
        );
      })}

      <section
        data-index={total}
        className="relative h-[100dvh]"
        aria-label="End of tape"
      >
        <article
          className="flyer-in sticky top-[calc(var(--navbar-height)+10dvh)] mx-auto w-full max-w-[30rem] rotate-1 bg-[#15171C] px-6 pb-8 pt-6 text-[#EFE7D6] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
          style={{ clipPath: torn(99) }}
        >
          <p className="font-chip text-[10px] tracking-[0.25em] text-[#EFE7D6]/70">
            END OF SIDE A
          </p>
          <h2 className="mt-2 font-display text-[clamp(2.6rem,5vw,4.4rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.05em] [font-variation-settings:'wdth'_75]">
            That&apos;s the tape.
          </h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onEject}
              className="inline-flex items-center gap-2 border-2 border-[#EFE7D6] px-4 py-2 font-chip text-xs tracking-[0.2em] transition-colors hover:bg-[#EFE7D6] hover:text-[#15171C]"
            >
              <span
                className="font-sans text-base leading-none"
                aria-hidden="true"
              >
                &#9167;
              </span>
              EJECT
            </button>
            {next && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 border-2 border-[#F27A1A] bg-[#F27A1A] px-4 py-2 font-chip text-xs tracking-[0.2em] text-[#15171C] transition-transform hover:-translate-y-0.5"
              >
                NEXT TAPE: {next.title.toUpperCase()}{" "}
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
