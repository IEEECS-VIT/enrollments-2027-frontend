"use client";

import { MarkerDoodle } from "@/components/domains/MarkerDoodles";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ChapterCard } from "@/components/events/ChapterCard";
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
  const [timedOut, setTimedOut] = useState(false);
  const wide = useMedia(WIDE, true);
  const reduced = useMedia(REDUCE, false);
  const idle = useIdle();

  const playerSlot = useRef<HTMLDivElement>(null);
  const tapeSlots = useRef<(HTMLElement | null)[]>([]);
  const reel = useRef<HTMLDivElement>(null);
  const spill = useRef(0);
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

  const stageTop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 20000);
    return () => window.clearTimeout(id);
  }, []);

  const covered = !ready && !timedOut;

  const [lead, setLead] = useState(0);

  useLayoutEffect(() => {
    if (mode === "playing") spill.current = 0;
    if (mode === "ejecting") window.scrollTo({ top: savedScroll.current, behavior: "instant" });
  }, [mode]);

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
    setSeeking(dir);
    setChapter(i);
    setPlaying(true);
    window.clearTimeout(seekTimer.current);
    seekTimer.current = window.setTimeout(() => setSeeking(0), 450);
  }, []);

  const reelRange = () => {
    const el = reel.current;
    if (!el) return null;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { top, span: Math.max(1, el.offsetHeight - window.innerHeight) };
  };

  const jumpTo = useCallback(
    (i: number) => {
      const r = reelRange();
      if (!r || !total) return;
      window.scrollTo({ top: r.top + ((i + 0.5) / total) * r.span, behavior: reduced ? "instant" : "smooth" });
    },
    [total, reduced],
  );

  useEffect(() => {
    if (mode !== "playing" || !total) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = reelRange();
      if (!r) return;
      const p = Math.min(1, Math.max(0, (window.scrollY - r.top) / r.span));
      spill.current = p;
      onChapter(Math.min(total - 1, Math.floor(p * total)));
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
  }, [mode, total, onChapter]);

  useEffect(
    () => () => window.clearTimeout(seekTimer.current),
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

  return (
    <section className="events-wall relative flex-1 overflow-x-clip [overflow-anchor:none] bg-[#2a292d] text-[#15171C]">
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))]">
        <div className="sticky top-0 h-[100lvh] w-full">
          {idle && (
            <EventsCanvas
              spill={spill}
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
                setLead(Math.max(0, -(stageTop.current?.getBoundingClientRect().top ?? 0)));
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
        </div>
      </div>

      <div ref={stageTop} className={`pointer-events-none relative z-10 mx-auto grid w-full max-w-7xl gap-6 px-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10 lg:px-10`}>
        <div
          className={`sticky top-[var(--navbar-height)] z-20 flex flex-col items-center justify-center gap-6 py-4 md:h-[calc(100dvh-var(--navbar-height))] md:py-0`}
        >
          <div ref={playerSlot} className="aspect-[1.33/1.75] w-[min(34vw,9rem)] md:w-[min(22vw,calc((100dvh-var(--navbar-height)-17rem)*0.62))]" />
        </div>

        <div className="relative">
          {showPile && (
            <div className={`pb-[38svh] pt-4 transition-opacity duration-500 ease-out md:pt-[10dvh] ${mode === "inserting" ? "opacity-0" : ""}`}>
              <header className="mb-10 inline-block -rotate-1 bg-[#EFE7D6] px-5 pb-4 pt-3 shadow-[6px_6px_0_#15171C] md:mb-16">
                <p className="font-chip text-xs tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE</p>
                <h1 className="font-display text-[clamp(3.4rem,8vw,7rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.06em] [font-variation-settings:'wdth'_75]">
                  The tapes
                </h1>
                <p className="mt-2 flex items-center gap-1 font-marker text-base text-[#a33122] md:text-lg">
                  <span className="pointer-coarse:hidden">Click a tape to play</span>
                  <span className="hidden pointer-coarse:inline">Tap a tape to play</span>
                  <MarkerDoodle kind="loopArrow" color="currentColor" weight={2.5} className="size-8 rotate-90" />
                </p>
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

            </div>
          )}

          {showReel && event && loaded !== null && (
            <div className="relative" style={{ height: `calc(${lead}px + ${(total + 0.5) * 120}svh)` }}>
              <div ref={reel} aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={{ top: lead, height: `${(total + 0.5) * 120}svh` }} />
              <div className="sticky top-[14rem] flex justify-center pb-6 md:top-[var(--navbar-height)] md:h-[calc(100dvh-var(--navbar-height))] md:items-center md:pb-0">
                <ChapterCard
                  event={event}
                  tapeNumber={loaded + 1}
                  chapter={chapter}
                  playing={playing && !seeking}
                  next={EVENTS[(loaded + 1) % EVENTS.length]}
                  onJump={jumpTo}
                  onEject={eject}
                  onNext={playNext}
                />
              </div>
            </div>
          )}
        </div>
      </div>


      <div
        role="status"
        aria-hidden={!covered}
        className={`absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))] z-30 bg-[#2a292d] transition-opacity duration-700 ease-out ${covered ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <div className="sticky top-0 flex h-[100lvh] items-center justify-center pt-[var(--navbar-height)]">
          <div className="w-[min(80vw,22rem)] -rotate-1 border-2 border-[#15171C] bg-[#EFE7D6] px-6 pb-5 pt-4 text-[#15171C] shadow-[7px_7px_0_#15171C]">
            <p className="font-chip text-[10px] tracking-[0.3em] text-[#15171C]/60">IEEE-CS · EVENTS · DOC-90</p>
            <p className="mt-2 font-display text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] [font-variation-settings:'wdth'_75]">Warming up the deck</p>
            <div className="mt-4 h-2.5 overflow-hidden border border-[#15171C]">
              <div className="load-bar h-full w-1/3 bg-[#F27A1A]" />
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {showReel && event ? `Playing ${event.title}, chapter ${chapter + 1} of ${total}: ${event.chapters[chapter].title}` : ""}
      </p>
    </section>
  );
}
