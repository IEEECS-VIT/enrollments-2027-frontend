"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { FlyerReel } from "@/components/events/FlyerReel";
import { EVENTS } from "@/components/events/eventsData";
import type { KeyPress, StageMode, TapeRequest } from "@/components/events/three/EventsCanvas";
import type { KeyName } from "@/components/events/three/Player";
import { tapeSound } from "@/utils/tapeSound";

const EventsCanvas = dynamic(() => import("@/components/events/three/EventsCanvas"), { ssr: false });

const WIDE = "(min-width: 768px)";
const REDUCE = "(prefers-reduced-motion: reduce)";

function useMedia(query: string, server: boolean) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => server,
  );
}

function useIdle() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setIdle(true), 200);
    return () => window.clearTimeout(id);
  }, []);
  return idle;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function EventsStage() {
  const [mode, setMode] = useState<StageMode>("browse");
  const [loaded, setLoaded] = useState<number | null>(null);
  const [focus, setFocus] = useState(0);
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seeking, setSeeking] = useState<-1 | 0 | 1>(0);
  const [request, setRequest] = useState<TapeRequest | null>(null);
  const [press, setPress] = useState<KeyPress | null>(null);
  const [ready, setReady] = useState(false);
  const wide = useMedia(WIDE, true);
  const reduced = useMedia(REDUCE, false);
  const idle = useIdle();

  const playerSlot = useRef<HTMLDivElement>(null);
  const tapeSlots = useRef<(HTMLElement | null)[]>([]);
  const reelTop = useRef<HTMLDivElement>(null);
  const savedScroll = useRef(0);
  const pendingNext = useRef<number | null>(null);
  const chapterRef = useRef(0);
  const seekTimer = useRef(0);
  const ids = useRef(0);

  const event = loaded !== null ? EVENTS[loaded] : null;
  const total = event?.chapters.length ?? 0;
  const showReel = mode === "playing" && event !== null && loaded !== null;
  const showPile = !showReel;

  useEffect(() => {
    if (mode !== "browse") return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = window.innerHeight * (wide ? 0.5 : 0.62);
      let best = 0;
      let bestDist = Infinity;
      tapeSlots.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setFocus(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [mode, wide]);

  useLayoutEffect(() => {
    if (mode === "playing" && reelTop.current) {
      const top = reelTop.current.getBoundingClientRect().top + window.scrollY - (wide ? 0 : 80);
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    }
    if (mode === "ejecting") window.scrollTo({ top: savedScroll.current, behavior: "instant" });
  }, [mode, wide]);

  const pressKey = useCallback((key: KeyName) => {
    ids.current += 1;
    setPress({ key, id: ids.current });
    tapeSound.key();
  }, []);

  const onChapter = useCallback((i: number) => {
    const prev = chapterRef.current;
    if (i === prev) return;
    chapterRef.current = i;
    const dir = i > prev ? 1 : -1;
    tapeSound.whirr(dir < 0);
    setSeeking(dir);
    setChapter(i);
    setPlaying(true);
    window.clearTimeout(seekTimer.current);
    seekTimer.current = window.setTimeout(() => {
      setSeeking(0);
      tapeSound.chapter();
    }, 450);
  }, []);

  const jumpTo = useCallback((i: number) => {
    const el = document.querySelector<HTMLElement>(`[data-index="${i}"]`);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (wide ? 0 : 80) + 2;
    window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
  }, [wide, reduced]);

  useEffect(() => {
    tapeSound.motor(mode === "playing" && playing && !seeking);
  }, [mode, playing, seeking]);

  useEffect(
    () => () => {
      tapeSound.motor(false);
      window.clearTimeout(seekTimer.current);
    },
    [],
  );

  const insert = useCallback(
    (i: number) => {
      if (mode !== "browse" || !ready) return;
      savedScroll.current = window.scrollY;
      ids.current += 1;
      chapterRef.current = 0;
      setChapter(0);
      setMode("inserting");
      setFocus(i);
      setRequest({ kind: "insert", index: i, id: ids.current });
    },
    [mode, ready],
  );

  const eject = useCallback(() => {
    if (mode !== "playing" || loaded === null) return;
    pressKey("hold");
    ids.current += 1;
    setMode("ejecting");
    setPlaying(false);
    setSeeking(0);
    setRequest({ kind: "eject", index: loaded, id: ids.current });
  }, [mode, loaded, pressKey]);

  const playNext = useCallback(() => {
    if (loaded === null) return;
    pendingNext.current = (loaded + 1) % EVENTS.length;
    eject();
  }, [loaded, eject]);

  useEffect(() => {
    if (mode !== "browse" || pendingNext.current === null) return;
    const next = pendingNext.current;
    pendingNext.current = null;
    const id = window.setTimeout(() => insert(next), 250);
    return () => window.clearTimeout(id);
  }, [mode, insert]);

  const onKey = (k: KeyName) => {
    if (mode !== "playing") return;
    if (k === "rew") {
      pressKey("rew");
      jumpTo(Math.max(0, chapter - 1));
    } else if (k === "ff") {
      pressKey("ff");
      jumpTo(Math.min(total, chapter + 1));
    } else if (k === "play") {
      pressKey(k);
      setPlaying((p) => !p);
    } else if (k === "stop" || k === "hold") {
      eject();
    }
  };

  useEffect(() => {
    if (mode !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") eject();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, eject]);

  const backdrop = event?.label ?? "#EFE7D6";

  const nowPlaying = event && loaded !== null && (
    <div className="pointer-events-auto w-full max-w-[19rem] -rotate-1 border-2 border-[#15171C] bg-[#EFE7D6] p-4 text-[#15171C] shadow-[5px_5px_0_#15171C]">
      <p className="flex items-center gap-2 font-chip text-[10px] tracking-[0.25em]">
        <span className={`inline-block size-2 rounded-full bg-[#E5533D] ${playing && !seeking ? "doc-blink" : ""}`} />
        NOW PLAYING · TAPE {pad(loaded + 1)}
      </p>
      <p className="mt-1 font-marker text-2xl leading-tight">{event.title}</p>
      <div className="mt-3 flex items-center gap-2" role="group" aria-label="Chapters">
        {event.chapters.map((c, i) => (
          <button
            key={c.title}
            type="button"
            onClick={() => jumpTo(i)}
            aria-label={`Go to chapter ${i + 1}: ${c.title}`}
            aria-current={i === chapter ? "step" : undefined}
            className={`h-2.5 flex-1 border border-[#15171C] transition-colors ${i <= chapter ? "bg-[#F27A1A]" : "bg-transparent hover:bg-[#15171C]/15"}`}
          />
        ))}
      </div>
      <p className="mt-1 font-chip text-[10px] tracking-[0.2em] text-[#15171C]/70">
        CH {pad(chapter + 1)}/{pad(total)} · {event.chapters[chapter].title.toUpperCase()}
      </p>
      <button
        type="button"
        onClick={eject}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-4 py-2 font-chip text-xs tracking-[0.25em] shadow-[3px_3px_0_#15171C] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
      >
        <span className="font-sans text-base leading-none" aria-hidden="true">&#9167;</span>
        EJECT TAPE
      </button>
      <p className="mt-2 text-center font-chip text-[9px] tracking-[0.2em] text-[#15171C]/55">SCROLL TO PLAY · ESC EJECTS</p>
    </div>
  );

  return (
    <section className="events-wall relative flex-1 overflow-x-clip bg-[#2a292d] text-[#15171C]">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="sticky top-[var(--navbar-height)] h-[calc(100dvh-var(--navbar-height))] w-full">
          {idle && (
            <EventsCanvas
              playerSlot={playerSlot}
              tapeSlots={tapeSlots}
              mode={mode}
              loaded={loaded}
              focus={focus}
              playing={playing}
              seeking={seeking}
              chapter={chapter}
              total={total}
              request={request}
              press={press}
              backdrop={backdrop}
              reduced={reduced}
              onReady={() => setReady(true)}
              onTapeClick={insert}
              onKey={onKey}
              onInserted={(i) => {
                setLoaded(i);
                setPlaying(true);
                setMode("playing");
              }}
              onEjected={() => {
                setLoaded(null);
                setMode("browse");
              }}
            />
          )}
          <p
            className={`pointer-events-none absolute left-6 top-6 bg-[#EFE7D6] px-2 py-1 font-chip text-[11px] tracking-[0.3em] text-[#15171C]/70 transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
          >
            WARMING UP THE DECK…
          </p>
        </div>
      </div>

      <div className="pointer-events-none relative z-10 mx-auto grid w-full max-w-7xl gap-6 px-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10 lg:px-10">
        <div
          className={`${showReel && !wide ? "relative" : "sticky"} top-[var(--navbar-height)] z-20 flex flex-col items-center justify-center gap-6 py-4 md:h-[calc(100dvh-var(--navbar-height))] md:py-0`}
        >
          <div ref={playerSlot} className="aspect-[1.33/1.75] w-[min(34vw,9rem)] md:w-[min(22vw,calc((100dvh-var(--navbar-height)-17rem)*0.62))]" />
          {showReel && wide && nowPlaying}
        </div>

        <div className="relative">
          {showPile && (
            <div className={`pb-[38dvh] pt-4 transition-opacity duration-500 ease-out md:pt-[10dvh] ${mode === "inserting" ? "opacity-0" : ""}`}>
              <header className="mb-10 inline-block -rotate-1 bg-[#EFE7D6] px-5 pb-4 pt-3 shadow-[6px_6px_0_#15171C] md:mb-16">
                <p className="font-chip text-xs tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE</p>
                <h1 className="font-display text-[clamp(3.4rem,8vw,7rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.06em] [font-variation-settings:'wdth'_75]">
                  The tapes
                </h1>
                <p className="mt-2 font-marker text-lg text-[#E5533D] md:text-xl">every one&apos;s a documentary. pick one, pop it in ←</p>
              </header>

              <ul className="flex flex-col items-center gap-10 md:items-start md:gap-12" aria-label="Event tapes">
                {EVENTS.map((ev, i) => (
                  <li key={ev.id} className="w-[min(80vw,24rem)] md:w-[min(30vw,26rem)]" style={{ marginLeft: wide ? `${(i % 2) * 10}%` : undefined }}>
                    <div
                      ref={(el) => {
                        tapeSlots.current[i] = el;
                      }}
                      className="aspect-[1.5/0.82] w-full"
                    />
                    <div
                      className={`mt-3 inline-flex items-center gap-3 bg-[#EFE7D6] px-2 py-1 font-chip text-[11px] tracking-[0.2em] shadow-[3px_3px_0_#15171C] transition-opacity duration-300 ${i === focus ? "opacity-100" : "opacity-70"}`}
                    >
                      <span className="whitespace-nowrap bg-[#15171C] px-2 py-0.5 text-[#EFE7D6]">{ev.date}</span>
                      <span className="whitespace-nowrap">{ev.chapters.length} CHAPTERS</span>
                      {i === focus && <span className="whitespace-nowrap text-[#E5533D]">{wide ? "CLICK TO PLAY" : "TAP TO PLAY"}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => insert(i)}
                      disabled={mode !== "browse" || !ready}
                      className="pointer-events-auto sr-only focus:not-sr-only focus:mt-2 focus:inline-block focus:bg-[#15171C] focus:px-3 focus:py-2 focus:font-chip focus:text-xs focus:text-[#EFE7D6]"
                    >
                      Play the {ev.title} documentary ({ev.date})
                    </button>
                  </li>
                ))}
              </ul>

              <p className="pointer-events-auto mt-16 inline-block max-w-md bg-[#EFE7D6]/90 px-2 py-1 font-chip text-[10px] leading-relaxed tracking-[0.12em] text-[#15171C]/70">
                PLAYER MODEL ADAPTED FROM{" "}
                <a className="underline" href="https://sketchfab.com/3d-models/sony-tps-l2-walkman-465a4367bca54b26ad103d7d9db53625" target="_blank" rel="noreferrer">
                  &ldquo;SONY TPS-L2 WALKMAN&rdquo; BY AVONSAKU
                </a>
                ,{" "}
                <a className="underline" href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>
                . BRANDING REPLACED.
              </p>
            </div>
          )}

          {showReel && (
            <div ref={reelTop} className="pointer-events-auto pt-[4dvh]">
              <FlyerReel
                key={event.id}
                event={event}
                tapeNumber={loaded + 1}
                next={EVENTS[(loaded + 1) % EVENTS.length]}
                onChapter={onChapter}
                onEject={eject}
                onNext={playNext}
              />
            </div>
          )}
        </div>
      </div>

      {showReel &&
        !wide &&
        createPortal(
          <div className="fixed inset-x-3 bottom-3 z-[55] flex items-center gap-3 border-2 border-[#15171C] bg-[#EFE7D6] px-3 py-2 text-[#15171C] shadow-[4px_4px_0_#15171C]">
            <div className="min-w-0 flex-1">
              <p className="truncate font-marker text-lg leading-tight">{event.title}</p>
              <p className="font-chip text-[9px] tracking-[0.2em] text-[#15171C]/70">
                CH {pad(chapter + 1)}/{pad(total)} · SCROLL TO PLAY
              </p>
            </div>
            <button type="button" onClick={eject} className="inline-flex items-center gap-1 border-2 border-[#15171C] bg-[#F27A1A] px-3 py-2 font-chip text-[10px] tracking-[0.2em]">
              <span className="font-sans text-sm leading-none" aria-hidden="true">&#9167;</span>
              EJECT
            </button>
          </div>,
          document.body,
        )}

      <p className="sr-only" aria-live="polite">
        {showReel && event ? `Playing ${event.title}, chapter ${chapter + 1} of ${total}: ${event.chapters[chapter].title}` : ""}
      </p>
    </section>
  );
}
