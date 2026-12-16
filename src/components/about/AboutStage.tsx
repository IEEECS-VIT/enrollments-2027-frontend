"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BUILD_SECONDS, CARD_MOVE, type AboutProgress } from "@/components/about/phases";
import { ABOUT_CARDS } from "@/components/about/copy";
import { TopoBackdrop } from "@/components/about/TopoBackdrop";
import { ROUTES } from "@/lib/siteConfig";

const AboutCanvas = dynamic(() => import("@/components/about/three/AboutCanvas"), { ssr: false });

const REDUCE = "(prefers-reduced-motion: reduce)";
const N = ABOUT_CARDS.length;

function useReduced() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCE);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function AboutStage() {
  const reduced = useReduced();
  const section = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const progress = useRef<AboutProgress>({ build: 0, cards: 0 });
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [focused, setFocused] = useState(-1);
  const [built, setBuilt] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 20000);
    return () => window.clearTimeout(id);
  }, []);

  const covered = !ready && !timedOut;

  useEffect(() => {
    if (covered) return;
    let raf = 0;
    let last = -2;
    const from = performance.now() + 350;
    const tick = (now: number) => {
      const secs = reduced ? 1e6 : Math.max(0, (now - from) / 1000);
      const build = clamp01(secs / BUILD_SECONDS);
      const el = section.current;
      let scroll = 0;
      if (el) {
        const r = el.getBoundingClientRect();
        const nav = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
        scroll = clamp01((nav - r.top) / Math.max(1, r.height - (window.innerHeight - nav)));
      }
      const cards = build < 1 ? 0 : scroll * (N - 1 + CARD_MOVE);
      if (build >= 1) setBuilt(true);
      progress.current.build = build;
      progress.current.cards = cards;
      if (backdrop.current) backdrop.current.style.transform = `translate3d(${-scroll * 2}%, ${-scroll * 4}%, 0)`;
      const f = Math.min(N - 1, Math.floor(cards - CARD_MOVE * 0.8));
      if (f !== last) {
        last = f;
        setFocused(f);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [covered, reduced]);

  const fade = (on: boolean) => `transition-all duration-700 ease-out ${on ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-3 opacity-0"}`;
  const last = focused === N - 1;

  return (
    <section ref={section} className="relative text-[#15171C]" style={{ height: `${(N + 1) * 100}lvh` }}>
      <div className="sticky top-[var(--navbar-height)] h-[calc(100lvh-var(--navbar-height))] w-full overflow-hidden">
        <TopoBackdrop ref={backdrop} />
        <div className="absolute inset-0">
          <AboutCanvas progress={progress} reduced={reduced} onReady={() => setReady(true)} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-6 mx-auto flex max-w-7xl flex-col items-end px-6 text-right lg:px-10">
          <p className="font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE · ABOUT</p>
          <h1
            className={`mt-2 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.05em] [font-variation-settings:'wdth'_75] ${fade(focused < 0)}`}
          >
            Hold still.
          </h1>
          <p className={`mt-3 font-chip text-[11px] tracking-[0.25em] text-[#15171C]/55 ${fade(!built)}`}>PUTTING THE CAMERA TOGETHER…</p>
        </div>

        <div aria-hidden="true" className={`pointer-events-none absolute bottom-[7%] left-1/2 flex -translate-x-1/2 flex-col items-center md:bottom-[16%] md:left-[70%] ${fade(built && focused < 0)}`}>
          <span className="-rotate-3 font-marker text-[clamp(1.3rem,2.2vw,1.9rem)] leading-none text-[#15171C]">scroll down</span>
          {built && (
          <svg viewBox="0 0 80 120" className="about-arrow mt-1 h-[clamp(4.5rem,9vh,6.5rem)] w-auto overflow-visible">
            <path className="about-arrow-draw" pathLength={1} d="M38 6 C 22 30, 58 48, 40 74 C 34 84, 38 96, 40 108" fill="none" stroke="#F27A1A" strokeWidth={7} strokeLinecap="round" />
            <path className="about-arrow-head" pathLength={1} d="M22 92 L 40 110 L 58 90" fill="none" stroke="#F27A1A" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-3">
          <p className={`font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60 ${fade(focused >= 0 && !last)}`}>SCROLL FOR THE NEXT ONE ↓</p>
          <Link
            href={ROUTES.ENROLL}
            tabIndex={last ? undefined : -1}
            aria-hidden={!last}
            className={`pointer-events-auto -mt-8 inline-flex -rotate-2 items-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-5 py-3 font-chip text-xs tracking-[0.2em] text-[#15171C] shadow-[4px_4px_0_#15171C] transition-transform hover:-translate-y-0.5 hover:rotate-0 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none ${fade(last)}`}
          >
            ENROLL NOW →
          </Link>
        </div>

        <ol className="sr-only">
          {ABOUT_CARDS.map((c) => (
            <li key={c.title}>
              <h2>{c.title}</h2>
              <p>{c.tagline}</p>
              <p>{c.body}</p>
              <ul>
                {c.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <div
          role="status"
          aria-hidden={!covered}
          className={`absolute inset-0 z-30 flex items-center justify-center bg-[#ebe6de] transition-opacity duration-700 ease-out ${covered ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <div className="w-[min(80vw,22rem)] -rotate-1 border-2 border-[#15171C] bg-[#EFE7D6] px-6 pb-5 pt-4 shadow-[7px_7px_0_#15171C]">
            <p className="font-chip text-[10px] tracking-[0.3em] text-[#15171C]/60">IEEE-CS · ABOUT</p>
            <p className="mt-2 font-display text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] [font-variation-settings:'wdth'_75]">Loading film</p>
            <div className="mt-4 h-2.5 overflow-hidden border border-[#15171C]">
              <div className="load-bar h-full w-1/3 bg-[#F27A1A]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
