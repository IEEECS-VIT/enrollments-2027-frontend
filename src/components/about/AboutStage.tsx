"use client";

import { useSceneWheel } from "@/components/common/useSceneWheel";

import { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BUILD_SECONDS, CARD_MOVE, type AboutProgress } from "@/components/about/phases";
import { ABOUT_CARDS } from "@/components/about/copy";
import { TopoBackdrop } from "@/components/about/TopoBackdrop";
import { ROUTES } from "@/lib/siteConfig";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";

const AboutCanvas = dynamic(() => import("@/components/about/three/AboutCanvas"), { ssr: false });

const REDUCE = "(prefers-reduced-motion: reduce)";
const N = ABOUT_CARDS.length;
// Keep the original viewport-based pacing with a slightly shorter travel per card.
const CARD_TRAVEL_DVH = 85;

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

function AboutCards() {
  return (
    <section data-about-cards className="bg-[#ebe6de] px-5 pt-8 pb-36">
      <h1 className="sr-only">About IEEE-CS VIT</h1>
      <div className="mx-auto grid max-w-5xl gap-7 md:grid-cols-2">
        {ABOUT_CARDS.map(card => (
          <article key={card.title} className="border-2 bg-[#f7f3ea] p-6 shadow-[5px_6px_0_#15171C]">
            <h2 className="mb-4 text-4xl font-extrabold uppercase">
              <span style={{ boxShadow: `inset 0 -0.35em ${card.accent}` }}>{card.title}</span>
            </h2>
            <p className="mb-2 font-bold">{card.tagline}</p>
            <p>{card.body}</p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-bold">
              {card.points.map(point => <li key={point}>&rarr; {point}</li>)}
            </ul>
          </article>
        ))}
        <Link href={ROUTES.ENROLL} className="self-center justify-self-center border-2 bg-[#ffc623] px-6 py-3 font-bold shadow-[4px_4px_0_#111]">Enroll now &rarr;</Link>
      </div>
    </section>
  );
}

export class AboutStage extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <AboutCards /> : <CameraStage />; }
}

function CameraStage() {
  const reduced = useReduced();
  const section = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const progress = useRef<AboutProgress>({ build: 0, cards: 0 });
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [focused, setFocused] = useState(-1);
  const [built, setBuilt] = useState(false);

  useEffect(() => {
    const prev = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    return () => {
      history.scrollRestoration = prev;
    };
  }, []);

  useEffect(() => {
    if (ready) return;
    const id = window.setTimeout(() => setTimedOut(true), 20000);
    return () => window.clearTimeout(id);
  }, [ready]);

  useSceneWheel(!reduced && !timedOut);
  const covered = !ready;

  useEffect(() => {
    if (covered) return;
    let raf = 0;
    let last = -2;
    let previous = performance.now();
    let elapsed = -0.35;
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
      previous = now;
      const el = section.current;
      let scroll = 0;
      if (el) {
        const r = el.getBoundingClientRect();
        const nav = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
        scroll = clamp01((nav - r.top) / Math.max(1, r.height - (window.innerHeight - nav)));
      }
      // Scrolling during assembly speeds it up without skipping the first card.
      elapsed += dt * (scroll > 0 ? 3 : 1);
      const build = reduced ? 1 : clamp01(elapsed / BUILD_SECONDS);
      if (build === 1 && progress.current.build < 1) setBuilt(true);
      const target = build < 1 ? 0 : scroll * (N - 1 + CARD_MOVE);
      const gap = target - progress.current.cards;
      const step = Math.min(1.45 * dt, Math.abs(gap) * (1 - Math.exp(-5 * dt)));
      const cards = reduced || Math.abs(gap) < 0.001 ? target : progress.current.cards + Math.sign(gap) * step;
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

  if (timedOut) return <AboutCards />;

  const fade = (on: boolean) => `transition-all duration-700 ease-out ${on ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-3 opacity-0"}`;
  const last = focused === N - 1;

  return (
    <section ref={section} className="relative text-[#15171C]" style={{ height: `calc(100dvh - var(--navbar-height) + ${N * CARD_TRAVEL_DVH}dvh)` }}>
      <div className="sticky top-[var(--navbar-height)] h-[calc(100dvh-var(--navbar-height))] w-full">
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

        <p className={`pointer-events-none absolute bottom-[8%] left-1/2 max-[420px]:left-[39%] max-[420px]:text-sm z-10 flex -translate-x-1/2 -rotate-2 items-center gap-1 whitespace-nowrap bg-[#eee6d8]/90 px-1 font-marker text-base sm:text-lg md:bottom-[16%] md:left-[70%] ${fade(built && focused < 0)}`}>
          <span className="pointer-coarse:hidden">Scroll down for the story</span>
          <span className="hidden pointer-coarse:inline">Swipe up for the story</span>
          <MarkerDoodle kind="loopArrow" weight={3} className="size-8 rotate-90" />
        </p>

        <div className="pointer-events-none absolute inset-x-0 bottom-8 max-[420px]:right-20 flex flex-col items-center gap-3">
          <p className={`font-chip text-[11px] max-[420px]:text-[9px] tracking-[0.3em] text-[#15171C]/60 ${fade(focused >= 0 && !last)}`}>SCROLL FOR THE NEXT ONE ↓</p>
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
          className={`absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))] z-30 flex items-center justify-center bg-[#ebe6de] pt-[var(--navbar-height)] transition-opacity duration-700 ease-out motion-reduce:transition-none ${covered ? "opacity-100" : "pointer-events-none opacity-0"}`}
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
