"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { PHASE } from "@/components/about/phases";

const AboutCanvas = dynamic(() => import("@/components/about/three/AboutCanvas"), { ssr: false });

const REDUCE = "(prefers-reduced-motion: reduce)";
const DEVELOP_SECONDS = 15 * 60;

const FACTS = [
  { label: "Founded", value: "Placeholder: year" },
  { label: "Members", value: "Placeholder: count" },
  { label: "Every year", value: "Placeholder: events run" },
];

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
  const progress = useRef(0);
  const timer = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [stage, setStage] = useState<"intro" | "build" | "print" | "done">("intro");

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 20000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = reduced ? 1 : clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      progress.current = p;
      const dev = clamp01((p - PHASE.develop[0]) / (PHASE.develop[1] - PHASE.develop[0]));
      const secs = Math.round(dev * DEVELOP_SECONDS);
      if (timer.current) timer.current.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
      if (bar.current) bar.current.style.transform = `scaleX(${dev})`;
      setStage(p < 0.04 ? "intro" : p < PHASE.eject[0] ? "build" : p < PHASE.lift[1] - 0.03 ? "print" : "done");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  const covered = !ready && !timedOut;
  const show = (on: boolean) => `transition-all duration-700 ease-out ${on ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-4 opacity-0"}`;

  return (
    <section ref={section} className="relative bg-[#ebe6de] text-[#15171C]" style={{ height: reduced ? "100lvh" : "520lvh" }}>
      <div className="sticky top-0 h-[100lvh] w-full overflow-hidden">
        <div className="absolute inset-0">
          <AboutCanvas progress={progress} reduced={reduced} onReady={() => setReady(true)} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--navbar-height)+2rem)] mx-auto flex max-w-7xl flex-col px-6 lg:px-10">
          <div className={show(stage === "intro" || stage === "build")}>
            <p className="font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE · ABOUT</p>
            <h1 className="mt-2 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.05em] [font-variation-settings:'wdth'_75]">
              Hold still.
            </h1>
            <p className={`mt-3 font-chip text-[11px] tracking-[0.25em] text-[#15171C]/55 ${stage === "intro" ? "opacity-100" : "opacity-0"} transition-opacity duration-500`}>
              SCROLL TO BUILD THE CAMERA ↓
            </p>
          </div>
        </div>

        <div className={`pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60 ${show(stage === "print")}`}>
          SAY CHEESE…
        </div>

        <div
          className={`absolute inset-x-5 bottom-6 md:inset-x-auto md:bottom-auto md:right-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] md:top-1/2 md:w-[min(30rem,40vw)] md:-translate-y-1/2 ${show(stage === "done")}`}
        >
          <p className="font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60">DEVELOPING</p>
          <p className="mt-1 font-display text-[clamp(3.2rem,7vw,6rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums [font-variation-settings:'wdth'_75]">
            <span ref={timer}>00:00</span>
          </p>
          <span aria-hidden="true" className="mt-3 block h-1.5 w-full overflow-hidden bg-[#15171C]/10">
            <span ref={bar} className="block h-full w-full origin-left bg-[#F27A1A]" style={{ transform: "scaleX(0)" }} />
          </span>
          <h2 className="mt-6 font-display text-[clamp(1.6rem,2.6vw,2.4rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] [font-variation-settings:'wdth'_75]">
            IEEE Computer Society, VIT Vellore
          </h2>
          <p className="mt-3 max-w-[28rem] text-[15px] leading-relaxed text-[#15171C]/75">Placeholder: who we are, what we build, and why people join us.</p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-[#15171C]/15 pt-4">
            {FACTS.map((f) => (
              <div key={f.label}>
                <dt className="font-chip text-[10px] tracking-[0.2em] text-[#15171C]/55">{f.label.toUpperCase()}</dt>
                <dd className="mt-1 text-sm font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>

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
