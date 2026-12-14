"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import type { TapeEvent } from "@/components/events/eventsData";

interface TapeRibbonProps {
  event: TapeEvent;
  tapeNumber: number;
  next: TapeEvent | null;
  wide: boolean;
  playerSlot: RefObject<HTMLDivElement | null>;
  onChapter: (i: number) => void;
  onEject: () => void;
  onNext: () => void;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function Splice({ label }: { label: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative -mx-3 my-0 flex h-14 items-center justify-center"
    >
      <span className="tape-splice absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 -rotate-2" />
      <span className="relative font-chip text-[11px] tracking-[0.3em] text-[#15171C]">
        {label}
      </span>
    </div>
  );
}

function Feed({
  ribbon,
  playerSlot,
}: {
  ribbon: RefObject<HTMLDivElement | null>;
  playerSlot: RefObject<HTMLDivElement | null>;
}) {
  const outer = useRef<SVGPathElement>(null);
  const inner = useRef<SVGPathElement>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const p = playerSlot.current?.getBoundingClientRect();
      const r = ribbon.current?.getBoundingClientRect();
      if (!p || !r || !outer.current || !inner.current) return;
      const x0 = p.left + p.width * 0.62;
      const y0 = p.top + p.height * 0.3;
      const x1 = r.left + 18;
      const y1 = Math.max(
        r.top + 30,
        Math.min(window.innerHeight * 0.42, r.bottom - 30),
      );
      const mx = (x0 + x1) / 2;
      const d = `M ${x0} ${y0} C ${mx} ${y0 - 120}, ${mx} ${y1 + 90}, ${x1} ${y1}`;
      outer.current.setAttribute("d", d);
      inner.current.setAttribute("d", d);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [playerSlot, ribbon]);

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] h-full w-full"
    >
      <path
        ref={outer}
        fill="none"
        stroke="#3a2214"
        strokeWidth="20"
        strokeLinecap="butt"
      />
      <path
        ref={inner}
        fill="none"
        stroke="#7a4a2c"
        strokeOpacity="0.55"
        strokeWidth="3"
      />
    </svg>,
    document.body,
  );
}

export function TapeRibbon({
  event,
  tapeNumber,
  next,
  wide,
  playerSlot,
  onChapter,
  onEject,
  onNext,
}: TapeRibbonProps) {
  const sections = useRef<(HTMLElement | null)[]>([]);
  const ribbon = useRef<HTMLDivElement>(null);
  const total = event.chapters.length;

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

  return (
    <div className="relative pb-[30dvh]">
      {wide && <Feed ribbon={ribbon} playerSlot={playerSlot} />}
      <div
        ref={ribbon}
        className="tape-ribbon relative mx-auto w-full max-w-[30rem] px-7 text-[#EBDDBF] md:-rotate-1"
      >
        <div className="tape-leader -mx-7 px-7 pb-6 pt-8 text-[#15171C]">
          <p className="font-chip text-[10px] tracking-[0.3em] opacity-70">
            LEADER · SIDE A
          </p>
          <p className="mt-1 font-marker text-3xl leading-tight">
            {event.title}
          </p>
          <p className="mt-1 font-chip text-[10px] tracking-[0.25em] opacity-70">
            TAPE {pad(tapeNumber)} · {event.date} · DOC-{event.length}
          </p>
        </div>

        {event.chapters.map((c, i) => (
          <section
            key={c.title}
            ref={(el) => {
              sections.current[i] = el;
            }}
            data-index={i}
            className="relative flex min-h-[85dvh] flex-col"
            aria-label={`Chapter ${i + 1}: ${c.title}`}
          >
            {i > 0 && <Splice label={`SPLICE · CH ${pad(i + 1)}`} />}
            <div className="pb-14 pt-10">
              <p className="flex justify-between font-chip text-[10px] tracking-[0.3em] text-[#EBDDBF]/60">
                <span>
                  CH {pad(i + 1)}/{pad(total)}
                </span>
                <span>{c.stamp}</span>
              </p>
              <h2 className="mt-4 font-display text-[clamp(2.6rem,4.8vw,4.4rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.04em] [font-variation-settings:'wdth'_75]">
                {c.title}
              </h2>
              <p className="mt-5 font-marker text-xl leading-snug text-[#F2B45A]">
                &ldquo;{c.caption}&rdquo;
              </p>
              <p className="mt-4 text-[16px] leading-relaxed text-[#EBDDBF]/85">
                {c.body}
              </p>
              <div aria-hidden="true" className="mt-8 flex gap-1.5">
                {Array.from({ length: 22 }, (_, k) => (
                  <span key={k} className="h-1 flex-1 bg-[#EBDDBF]/15" />
                ))}
              </div>
            </div>
          </section>
        ))}

        <section
          data-index={total}
          className="relative"
          aria-label="End of tape"
        >
          <Splice label="END OF SIDE A" />
          <div className="tape-leader -mx-7 px-7 pb-8 pt-6 text-[#15171C]">
            <p className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] [font-variation-settings:'wdth'_75]">
              That&apos;s the tape.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onEject}
                className="inline-flex items-center gap-2 border-2 border-[#15171C] px-4 py-2 font-chip text-xs tracking-[0.2em] transition-colors hover:bg-[#15171C] hover:text-[#EFE7D6]"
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
                  className="inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-4 py-2 font-chip text-xs tracking-[0.2em] text-[#15171C] transition-transform hover:-translate-y-0.5"
                >
                  NEXT TAPE: {next.title.toUpperCase()}{" "}
                  <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
