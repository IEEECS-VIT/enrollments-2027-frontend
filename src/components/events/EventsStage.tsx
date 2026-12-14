"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { DocScreen } from "@/components/events/DocScreen";
import { EVENTS } from "@/components/events/eventsData";
import type { KeyPress, StageMode, TapeRequest } from "@/components/events/three/EventsCanvas";
import type { KeyName } from "@/components/events/three/Player";
import { tapeSound } from "@/utils/tapeSound";

const EventsCanvas = dynamic(() => import("@/components/events/three/EventsCanvas"), { ssr: false });

const CHAPTER_MS = 9000;
const WHEEL_STEP = 90;
const SEEK_COOLDOWN = 600;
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
  const wide = useMedia(WIDE, true);
  const reduced = useMedia(REDUCE, false);
  const idle = useIdle();

  const playerSlot = useRef<HTMLDivElement>(null);
  const tapeSlots = useRef<(HTMLElement | null)[]>([]);
  const lastSeek = useRef(0);
  const wheelAcc = useRef(0);
  const ids = useRef(0);

  const event = loaded !== null ? EVENTS[loaded] : null;
  const total = event?.chapters.length ?? 0;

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

  const pressKey = useCallback((key: KeyName) => {
    ids.current += 1;
    setPress({ key, id: ids.current });
    tapeSound.key();
  }, []);

  const seek = useCallback(
    (step: -1 | 1) => {
      if (mode !== "playing" || !event) return;
      const now = performance.now();
      if (now - lastSeek.current < SEEK_COOLDOWN) return;
      const next = chapter + step;
      if (next < 0 || next >= total) return;
      lastSeek.current = now;
      tapeSound.whirr(step < 0);
      setSeeking(step);
      setChapter(next);
      setPlaying(true);
      window.setTimeout(() => {
        setSeeking(0);
        tapeSound.chapter();
      }, 520);
    },
    [mode, event, chapter, total],
  );

  useEffect(() => {
    if (mode !== "playing" || !playing || seeking) return;
    const id = window.setTimeout(() => {
      if (chapter + 1 < total) seek(1);
      else setPlaying(false);
    }, CHAPTER_MS);
    return () => window.clearTimeout(id);
  }, [mode, playing, seeking, chapter, total, seek]);

  useEffect(() => {
    tapeSound.motor(mode === "playing" && playing && !seeking);
  }, [mode, playing, seeking]);

  useEffect(() => () => tapeSound.motor(false), []);

  const insert = (i: number) => {
    if (mode !== "browse" || !ready) return;
    ids.current += 1;
    setMode("inserting");
    setFocus(i);
    setRequest({ kind: "insert", index: i, id: ids.current });
  };

  const eject = useCallback(() => {
    if (mode !== "playing" || loaded === null) return;
    pressKey("hold");
    ids.current += 1;
    setMode("ejecting");
    setPlaying(false);
    setSeeking(0);
    setRequest({ kind: "eject", index: loaded, id: ids.current });
  }, [mode, loaded, pressKey]);

  const onKey = (k: KeyName) => {
    if (mode !== "playing") return;
    if (k === "rew") {
      pressKey("rew");
      seek(-1);
    } else if (k === "ff") {
      pressKey("ff");
      seek(1);
    } else if (k === "play") {
      pressKey(k);
      setPlaying((p) => !p);
    } else if (k === "stop" || k === "hold") {
      eject();
    }
  };

  useEffect(() => {
    if (mode === "browse") return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (mode !== "playing") return;
      wheelAcc.current += e.deltaY;
      if (Math.abs(wheelAcc.current) >= WHEEL_STEP) {
        seek(wheelAcc.current > 0 ? 1 : -1);
        wheelAcc.current = 0;
      }
    };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const dy = touchY - e.touches[0].clientY;
      if (Math.abs(dy) > 50) {
        seek(dy > 0 ? 1 : -1);
        touchY = e.touches[0].clientY;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode !== "playing") return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        pressKey("ff");
        seek(1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        pressKey("rew");
        seek(-1);
      } else if (e.key === "Escape") {
        eject();
      } else if (e.key === " ") {
        e.preventDefault();
        pressKey("play");
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mode, seek, eject, pressKey]);

  const showDoc = mode === "playing" && event !== null && loaded !== null;
  const pileOut = mode === "playing" || mode === "inserting";
  const backdrop = event?.label ?? "#2BA3A0";

  return (
    <section className="events-wall relative flex-1 overflow-x-clip bg-[#ECE3D1] text-[#15171C]">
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
                setChapter(0);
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
            className={`pointer-events-none absolute left-6 top-6 font-chip text-[11px] tracking-[0.3em] text-[#15171C]/50 transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
          >
            WARMING UP THE DECK…
          </p>
        </div>
      </div>

      <div className="pointer-events-none relative z-10 mx-auto grid w-full max-w-7xl gap-6 px-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-10 lg:px-10">
        <div className="sticky top-[var(--navbar-height)] z-20 flex items-center justify-center py-4 md:h-[calc(100dvh-var(--navbar-height))] md:py-0">
          <div ref={playerSlot} className="aspect-[1.33/1.75] w-[min(30vw,8rem)] md:w-[min(17vw,calc((100dvh-var(--navbar-height)-10rem)*0.5))]" />
        </div>

        <div className="relative">
          <div
            className={`pb-[38dvh] pt-4 transition-opacity duration-500 ease-out md:pt-[10dvh] ${pileOut ? "opacity-0" : ""}`}
            aria-hidden={pileOut}
          >
            <header className="mb-10 md:mb-16">
              <p className="font-chip text-xs tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE</p>
              <h1 className="font-display text-[clamp(3.4rem,8vw,7rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.06em] [font-variation-settings:'wdth'_75]">
                The tapes
              </h1>
              <p className="mt-3 inline-block -rotate-2 font-marker text-lg text-[#E5533D] md:text-xl">every one&apos;s a documentary. pick one, pop it in ←</p>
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
                  <div className={`mt-3 flex items-center gap-3 font-chip text-[11px] tracking-[0.2em] transition-opacity duration-300 ${i === focus ? "opacity-100" : "opacity-50"}`}>
                    <span className="whitespace-nowrap bg-[#15171C] px-2 py-1 text-[#EFE7D6]">{ev.date}</span>
                    <span className="whitespace-nowrap">{ev.chapters.length} CHAPTERS</span>
                    <span className={`whitespace-nowrap text-[#E5533D] ${i === focus ? "" : "invisible"}`}>{wide ? "CLICK TO INSERT" : "TAP"}</span>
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

            <p className="pointer-events-auto mt-16 max-w-md font-chip text-[10px] leading-relaxed tracking-[0.12em] text-[#15171C]/55">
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

          {showDoc && wide && (
            <div className="absolute inset-0">
              <div className="doc-enter sticky top-[var(--navbar-height)] flex h-[calc(100dvh-var(--navbar-height))] flex-col py-[6dvh]">
                <DocScreen event={event} tapeNumber={loaded + 1} chapter={chapter} playing={playing} seeking={seeking} onEject={eject} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="sr-only">
        <button type="button" disabled={mode !== "playing"} onClick={() => onKey("rew")}>
          Rewind to previous chapter
        </button>
        <button type="button" disabled={mode !== "playing"} onClick={() => onKey("play")}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" disabled={mode !== "playing"} onClick={() => onKey("ff")}>
          Fast forward to next chapter
        </button>
        <button type="button" disabled={mode !== "playing"} onClick={eject}>
          Eject tape
        </button>
      </div>

      {showDoc &&
        !wide &&
        createPortal(
          <div className="doc-sheet fixed inset-x-0 bottom-0 z-[55] h-[60dvh] overflow-y-auto rounded-t-2xl border-t-4 border-[#15171C] bg-[#EFE7D6] p-5 text-[#15171C]">
            <DocScreen event={event} tapeNumber={loaded + 1} chapter={chapter} playing={playing} seeking={seeking} onEject={eject} />
          </div>,
          document.body,
        )}

      <p className="sr-only" aria-live="polite">
        {showDoc && event ? `Playing ${event.title}, chapter ${chapter + 1} of ${total}: ${event.chapters[chapter].title}` : ""}
      </p>
    </section>
  );
}
