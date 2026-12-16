"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { PHASE, TOTAL } from "@/components/about/phases";
import { TEAM_CAPTION, TURN_CAPTION } from "@/components/about/copy";
import { ROUTES } from "@/lib/siteConfig";

const AboutCanvas = dynamic(() => import("@/components/about/three/AboutCanvas"), { ssr: false });

const REDUCE = "(prefers-reduced-motion: reduce)";
const DEVELOP_SECONDS = 15 * 60;

const FACTS = [
  { label: "Founded", value: "Placeholder: year" },
  { label: "Members", value: "Placeholder: count" },
  { label: "Every year", value: "Placeholder: events run" },
];

type Stage = "build" | "print" | "done" | "turn";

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
  const progress = useRef(0);
  const timer = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [replay, setReplay] = useState(0);
  const [stage, setStage] = useState<Stage>("build");

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 20000);
    return () => window.clearTimeout(id);
  }, []);

  const covered = !ready && !timedOut;

  useEffect(() => {
    if (covered) return;
    let raf = 0;
    let last: Stage | null = null;
    const from = performance.now() + 350;
    const tick = (now: number) => {
      const p = reduced ? TOTAL : Math.min(TOTAL, Math.max(0, (now - from) / 1000));
      progress.current = p;
      const dev = clamp01((p - PHASE.develop[0]) / (PHASE.develop[1] - PHASE.develop[0]));
      const secs = Math.round(dev * DEVELOP_SECONDS);
      if (timer.current) timer.current.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
      if (bar.current) bar.current.style.transform = `scaleX(${dev})`;
      const next: Stage = p < PHASE.eject[0] ? "build" : p < PHASE.lift[1] - 0.4 ? "print" : p < PHASE.lift2[1] - 0.2 ? "done" : "turn";
      if (next !== last) {
        last = next;
        setStage(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [covered, reduced, replay]);
  const show = (on: boolean) => `transition-all duration-700 ease-out ${on ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-4 opacity-0"}`;

  return (
    <section className="relative overflow-hidden bg-[#ebe6de] text-[#15171C] md:h-[calc(100lvh-var(--navbar-height))] md:min-h-[34rem]">
      <div className="relative h-[64svh] md:absolute md:inset-0 md:h-auto">
        <AboutCanvas progress={progress} reduced={reduced} onReady={() => setReady(true)} />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-7xl flex-col items-end px-6 pt-6 text-right md:pt-8 lg:px-10">
        <p className="font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE · ABOUT</p>
        <h1 className="mt-2 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.05em] [font-variation-settings:'wdth'_75]">
          Hold still.
        </h1>
        <p className={`mt-3 font-chip text-[11px] tracking-[0.25em] text-[#15171C]/55 ${show(stage === "build")}`}>PUTTING THE CAMERA TOGETHER…</p>
        <p className={`-mt-4 font-chip text-[11px] tracking-[0.25em] text-[#15171C]/55 ${show(stage === "print")}`}>SAY CHEESE…</p>
      </div>

      <div className="relative mx-auto flex max-w-7xl justify-end px-6 pb-12 text-right md:pointer-events-none md:absolute md:inset-x-0 md:top-[12.5rem] md:pb-0 lg:px-10">
        <div className={`w-full md:w-[min(18rem,23vw)] ${show(stage === "done" || stage === "turn")}`}>
          <p className="font-chip text-[11px] tracking-[0.3em] text-[#15171C]/60">DEVELOPING</p>
          <p className="mt-1 font-display text-[clamp(3rem,6vw,5.2rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums [font-variation-settings:'wdth'_75]">
            <span ref={timer}>00:00</span>
          </p>
          <span aria-hidden="true" className="mt-3 block h-1.5 w-full overflow-hidden bg-[#15171C]/10">
            <span ref={bar} className="ml-auto block h-full w-full origin-right bg-[#F27A1A]" style={{ transform: "scaleX(0)" }} />
          </span>
          <h2 className="sr-only">{TEAM_CAPTION.join(". ")}</h2>
          <dl className="mt-6 space-y-2.5 border-t border-[#15171C]/15 pt-4">
            {FACTS.map((f) => (
              <div key={f.label} className="flex items-baseline justify-between gap-4">
                <dt className="font-chip text-[10px] tracking-[0.2em] text-[#15171C]/55">{f.label.toUpperCase()}</dt>
                <dd className="text-sm font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="sr-only">{`Now it's your turn. ${TURN_CAPTION.join(". ")}`}</p>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            {!reduced && (
              <button
                type="button"
                onClick={() => setReplay((r) => r + 1)}
                className="pointer-events-auto inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#EFE7D6] px-4 py-2 font-chip text-xs tracking-[0.2em] shadow-[3px_3px_0_#15171C] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                ↻ SHOOT AGAIN
              </button>
            )}
            <Link
              href={ROUTES.ENROLL}
              tabIndex={stage === "turn" ? undefined : -1}
              aria-hidden={stage !== "turn"}
              className={`pointer-events-auto inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-4 py-2 font-chip text-xs tracking-[0.2em] text-[#15171C] shadow-[3px_3px_0_#15171C] transition-all duration-500 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none ${stage === "turn" ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              ENROLL NOW →
            </Link>
          </div>
        </div>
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
    </section>
  );
}
