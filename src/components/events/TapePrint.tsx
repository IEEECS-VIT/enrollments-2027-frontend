"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import gsap from "gsap";
import type { TapeEvent } from "@/components/events/eventsData";

interface TapePrintProps {
  event: TapeEvent;
  tapeNumber: number;
  next: TapeEvent | null;
  wide: boolean;
  reduced: boolean;
  playerSlot: RefObject<HTMLDivElement | null>;
  nowPlaying: ReactNode;
  onChapter: (i: number) => void;
  onEject: () => void;
  onNext: () => void;
}

export interface TapePrintHandle {
  jump: (i: number) => void;
  top: () => number;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function Splice({ label }: { label: string }) {
  return (
    <div aria-hidden="true" className="relative -mx-3 flex h-14 items-center justify-center">
      <span className="tape-splice absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 -rotate-2" />
      <span className="relative font-chip text-[11px] tracking-[0.3em] text-[#15171C]">{label}</span>
    </div>
  );
}

export const TapePrint = forwardRef<TapePrintHandle, TapePrintProps>(function TapePrint(
  { event, tapeNumber, next, wide, reduced, playerSlot, nowPlaying, onChapter, onEject, onNext },
  handle,
) {
  const wrap = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const intro = useRef({ px: 0, goal: 0 });
  const total = event.chapters.length;
  const onChapterRef = useRef(onChapter);
  useEffect(() => {
    onChapterRef.current = onChapter;
  });

  const measure = () => {
    const winH = win.current?.clientHeight ?? 0;
    const contentH = paper.current?.scrollHeight ?? 0;
    const goal = Math.min(winH * 0.62, contentH);
    return { winH, contentH, goal };
  };

  useImperativeHandle(handle, () => ({
    top: () => (wrap.current ? wrap.current.getBoundingClientRect().top + window.scrollY : 0),
    jump: (i: number) => {
      const el = sections.current[i];
      if (!el || !wrap.current) return;
      const { winH, goal } = measure();
      const top = wrap.current.getBoundingClientRect().top + window.scrollY + el.offsetTop + winH * 0.5 - goal + 2;
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "instant" : "smooth" });
    },
  }));

  useEffect(() => {
    const w = wrap.current;
    const p = paper.current;
    if (!w || !p) return;
    let raf = 0;
    let last = 0;
    let bend = 0;
    let current = -1;

    const size = () => {
      const { winH, contentH, goal } = measure();
      intro.current.goal = goal;
      w.style.height = `${Math.max(0, contentH - goal) + window.innerHeight}px`;
      return winH;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(p);
    window.addEventListener("resize", size);

    const tl = gsap.timeline();
    if (reduced) intro.current.px = intro.current.goal;
    else {
      const g = intro.current.goal;
      tl.to(intro.current, { px: g * 0.22, duration: 0.35, ease: "power2.out", delay: 0.35 })
        .to(intro.current, { px: g * 0.5, duration: 0.4, ease: "power2.out" }, "+=0.12")
        .to(intro.current, { px: g, duration: 0.7, ease: "power3.out" }, "+=0.1");
    }

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const winH = win.current?.clientHeight ?? 0;
      const contentH = p.scrollHeight;
      const scrolled = Math.max(0, window.scrollY - (w.getBoundingClientRect().top + window.scrollY));
      const offset = Math.min(contentH, intro.current.px + scrolled);
      const v = offset - last;
      last = offset;
      bend += ((reduced ? 0 : Math.max(-2.2, Math.min(2.2, v * 0.09))) - bend) * 0.12;
      p.style.transform = `translate3d(0, ${winH - offset}px, 0) rotate(${bend}deg)`;

      const mid = offset - winH * 0.5;
      let idx = 0;
      sections.current.forEach((el, i) => {
        if (el && el.offsetTop <= mid) idx = i;
      });
      if (idx !== current) {
        current = idx;
        onChapterRef.current(Math.min(idx, total - 1));
      }
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      tl.kill();
      ro.disconnect();
      window.removeEventListener("resize", size);
    };
  }, [reduced, total]);

  return (
    <div ref={wrap} className="relative">
      <div
        className="sticky top-0 h-[100dvh] w-full [--pw:min(80vw,22rem)] [--pb:6.5rem] md:[--pw:min(38vw,28rem)] md:[--pb:5dvh]"
      >
        <div
          ref={win}
          className="tape-window pointer-events-auto absolute left-1/2 w-[calc(var(--pw)*0.8)] -translate-x-1/2 overflow-hidden"
          style={{ top: "calc(var(--navbar-height) + 12px)", bottom: "calc(var(--pb) + var(--pw) * 0.655 * 1.02)" }}
        >
          <div ref={paper} className="tape-ribbon absolute inset-x-0 top-0 origin-bottom px-6 text-[#EBDDBF] will-change-transform">
            <div className="tape-leader -mx-6 px-6 pb-5 pt-6 text-[#15171C]">
              <p className="font-chip text-[10px] tracking-[0.3em] opacity-70">LEADER · SIDE A</p>
              <p className="mt-1 font-marker text-3xl leading-tight">{event.title}</p>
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
                className="relative"
                aria-label={`Chapter ${i + 1}: ${c.title}`}
              >
                {i > 0 && <Splice label={`SPLICE · CH ${pad(i + 1)}`} />}
                <div className="pb-16 pt-8">
                  <p className="flex justify-between font-chip text-[10px] tracking-[0.3em] text-[#EBDDBF]/60">
                    <span>
                      CH {pad(i + 1)}/{pad(total)}
                    </span>
                    <span>{c.stamp}</span>
                  </p>
                  <h2 className="mt-4 font-display text-[clamp(2.3rem,4vw,3.6rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.04em] [font-variation-settings:'wdth'_75]">
                    {c.title}
                  </h2>
                  <p className="mt-4 font-marker text-lg leading-snug text-[#F2B45A]">&ldquo;{c.caption}&rdquo;</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#EBDDBF]/85">{c.body}</p>
                </div>
              </section>
            ))}

            <section
              ref={(el) => {
                sections.current[total] = el;
              }}
              aria-label="End of tape"
            >
              <Splice label="END OF SIDE A" />
              <div className="tape-leader -mx-6 px-6 pb-7 pt-5 text-[#15171C]">
                <p className="font-display text-[clamp(2rem,3.4vw,3rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] [font-variation-settings:'wdth'_75]">
                  That&apos;s the tape.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onEject}
                    className="inline-flex items-center gap-2 border-2 border-[#15171C] px-3 py-2 font-chip text-[11px] tracking-[0.2em] transition-colors hover:bg-[#15171C] hover:text-[#EFE7D6]"
                  >
                    <span className="font-sans text-base leading-none" aria-hidden="true">
                      &#9167;
                    </span>
                    EJECT
                  </button>
                  {next && (
                    <button
                      type="button"
                      onClick={onNext}
                      className="inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-3 py-2 font-chip text-[11px] tracking-[0.2em] text-[#15171C] transition-transform hover:-translate-y-0.5"
                    >
                      NEXT: {next.title.toUpperCase()} <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>

        <div
          ref={playerSlot}
          className="absolute left-1/2 w-[var(--pw)] -translate-x-1/2"
          style={{ bottom: "var(--pb)", height: "calc(var(--pw) * 0.655)" }}
        />

        {wide && <div className="absolute bottom-[5dvh] left-[max(1.5rem,calc(50%-40rem))]">{nowPlaying}</div>}
      </div>
    </div>
  );
});
