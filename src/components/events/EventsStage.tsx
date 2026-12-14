"use client";

// Events page: a cassette player pinned on the left and a pile of tapes down
// the right. Every tape is one event's documentary. Pick a tape and it flies
// across and drops into the player; the right side becomes the camcorder
// footage for that event, chapter by chapter. Scroll (or the keys on the
// player) fast-forwards and rewinds through the chapters; eject sends the tape
// back to its place in the pile.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import gsap from "gsap";
import { Cassette, type ReelSpin } from "@/components/events/Cassette";
import { DocScreen } from "@/components/events/DocScreen";
import { Walkman } from "@/components/events/Walkman";
import { EVENTS } from "@/components/events/eventsData";
import { tapeSound } from "@/utils/tapeSound";

type Mode = "browse" | "inserting" | "playing" | "ejecting";

// Each tape in the pile sits at its own slight angle.
const TILTS = [-4, 3, -2, 4, -3];
// How long a chapter plays before the tape rolls on by itself.
const CHAPTER_MS = 9000;
// Scroll distance that counts as one fast-forward / rewind.
const WHEEL_STEP = 90;
const SEEK_COOLDOWN = 600;

// Wide screens show the documentary beside the player; phones get a bottom sheet.
const WIDE = "(min-width: 768px)";
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function EventsStage() {
  const [mode, setMode] = useState<Mode>("browse");
  const [loaded, setLoaded] = useState<number | null>(null);
  const [away, setAway] = useState<number | null>(null); // tape missing from the pile
  const [flyer, setFlyer] = useState<number | null>(null); // tape in mid-air
  const [focus, setFocus] = useState(0);
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seeking, setSeeking] = useState<-1 | 0 | 1>(0);
  const wide = useWide();

  const walkmanRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const tapeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastSeek = useRef(0);
  const wheelAcc = useRef(0);

  const event = loaded !== null ? EVENTS[loaded] : null;
  const total = event?.chapters.length ?? 0;
  const spin: ReelSpin = seeking === 1 ? "ff" : seeking === -1 ? "rew" : playing ? "play" : "off";

  // ---- Browsing: the tape nearest the middle of the screen is "under your finger".
  useEffect(() => {
    if (mode !== "browse") return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      tapeRefs.current.forEach((el, i) => {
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
  }, [mode]);

  // ---- Seeking through chapters.
  const seek = useCallback(
    (step: -1 | 1) => {
      if (mode !== "playing" || !event) return;
      const now = performance.now();
      if (now - lastSeek.current < SEEK_COOLDOWN) return;
      const next = chapter + step;
      if (next < 0 || next >= total) {
        // Nothing further that way: the player just bumps.
        if (walkmanRef.current && !reduceMotion()) {
          gsap.fromTo(walkmanRef.current, { x: 0 }, { x: step * 4, duration: 0.05, yoyo: true, repeat: 3 });
        }
        return;
      }
      lastSeek.current = now;
      tapeSound.whirr(step < 0);
      setSeeking(step);
      setChapter(next);
      setPlaying(true);
      window.setTimeout(() => setSeeking(0), 520);
    },
    [mode, event, chapter, total],
  );

  // While playing, the tape rolls on to the next chapter by itself, and stops at the end.
  useEffect(() => {
    if (mode !== "playing" || !playing || seeking) return;
    const id = window.setTimeout(() => {
      if (chapter + 1 < total) seek(1);
      else setPlaying(false);
    }, CHAPTER_MS);
    return () => window.clearTimeout(id);
  }, [mode, playing, seeking, chapter, total, seek]);

  // ---- Insert: the tape lifts out of the pile, turns on its side and drops in.
  const insert = (i: number) => {
    if (mode !== "browse") return;
    const src = tapeRefs.current[i];
    const win = windowRef.current;
    if (!src || !win) return;
    tapeSound.click();

    const s = src.getBoundingClientRect();
    const tilt = i === focus ? 0 : TILTS[i % TILTS.length];
    flushSync(() => {
      setMode("inserting");
      setFlyer(i);
      setAway(i);
    });
    const fly = flyerRef.current;
    if (!fly) return;

    const land = () => {
      flushSync(() => {
        setFlyer(null);
        setLoaded(i);
        setChapter(0);
        setPlaying(true);
        setMode("playing");
      });
      tapeSound.clunk();
      if (walkmanRef.current && !reduceMotion()) {
        gsap.fromTo(walkmanRef.current, { y: 0, rotate: 0 }, { y: 5, rotate: -0.6, duration: 0.07, yoyo: true, repeat: 1, ease: "power1.out" });
      }
    };

    const w = win.getBoundingClientRect();
    // The cassette is drawn landscape; on its side it is as wide as the window is tall.
    const target = {
      left: w.left + w.width / 2 - w.height / 2,
      top: w.top + w.height / 2 - w.width / 2,
      width: w.height,
      height: w.width,
    };
    gsap.set(fly, { left: s.left, top: s.top, width: s.width, height: s.height, rotate: tilt, x: 0, y: 0, scale: 1 });
    if (reduceMotion()) {
      land();
      return;
    }
    gsap
      .timeline({ onComplete: land })
      .to(fly, { y: -18, scale: 1.05, rotate: 0, duration: 0.18, ease: "power2.out" })
      .to(fly, { ...target, y: 0, scale: 1, rotate: 90, duration: 0.75, ease: "power3.inOut" })
      .to(fly, { y: 6, duration: 0.08, ease: "power2.in" });
  };

  // ---- Eject: the tape springs up out of the player and goes back to its spot.
  const eject = useCallback(() => {
    if (mode !== "playing" || loaded === null) return;
    const i = loaded;
    const win = windowRef.current;
    if (!win) return;
    tapeSound.eject();
    const w = win.getBoundingClientRect();
    flushSync(() => {
      setMode("ejecting");
      setPlaying(false);
      setSeeking(0);
      setLoaded(null);
      setFlyer(i);
    });
    const fly = flyerRef.current;
    const home = () => {
      flushSync(() => {
        setFlyer(null);
        setAway(null);
        setMode("browse");
      });
    };
    if (!fly || reduceMotion()) {
      home();
      return;
    }
    gsap.set(fly, {
      left: w.left + w.width / 2 - w.height / 2,
      top: w.top + w.height / 2 - w.width / 2,
      width: w.height,
      height: w.width,
      rotate: 90,
      x: 0,
      y: 0,
      scale: 1,
    });
    gsap
      .timeline({ onComplete: home })
      .to(fly, { y: -w.height * 0.42, duration: 0.32, ease: "back.out(2.2)" })
      .add(() => {
        // Read the spot now: the pile has slid back in by this point.
        const slot = tapeRefs.current[i]?.getBoundingClientRect();
        if (!slot) return;
        gsap.to(fly, {
          left: slot.left,
          top: slot.top,
          width: slot.width,
          height: slot.height,
          y: 0,
          rotate: 0,
          duration: 0.65,
          ease: "power3.inOut",
        });
      })
      .to({}, { duration: 0.67 });
  }, [mode, loaded]);

  // ---- While a tape plays, scrolling scrubs it instead of moving the page.
  useEffect(() => {
    if (mode !== "playing" && mode !== "inserting" && mode !== "ejecting") return;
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
    const onKey = (e: KeyboardEvent) => {
      if (mode !== "playing") return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        seek(1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        seek(-1);
      } else if (e.key === "Escape") {
        eject();
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, seek, eject]);

  useEffect(() => () => gsap.killTweensOf([flyerRef.current, walkmanRef.current]), []);

  const showDoc = mode === "playing" && event !== null && loaded !== null;
  const pileOut = mode === "playing" || mode === "inserting";
  const backdrop = event?.label ?? "#2BA3A0";

  return (
    <section className="events-wall relative flex-1 overflow-x-clip bg-[#EFE7D6] text-[#15171C]">
      {/* Coloured paper sheets behind everything; the big one takes the colour of the tape that's in. */}
      {/* (Sticky, not fixed: the page wrapper keeps a transform, which breaks fixed.) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="sticky top-[var(--navbar-height)] h-[calc(100dvh-var(--navbar-height))] overflow-hidden">
        <div
          className="absolute -left-[14%] -top-[45%] h-[170%] w-[60%] rotate-[8deg] transition-[background-color] duration-700"
          style={{ backgroundColor: backdrop }}
        />
        <div className="absolute -bottom-[30%] -left-[10%] h-[55%] w-[52%] -rotate-[14deg] bg-[#F27A1A]" />
        <div className="absolute -right-[8%] -top-[14%] h-[30%] w-[26%] rotate-[18deg] bg-[#E5533D]" />
        <div className="events-paper absolute inset-0" />
        </div>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-6 px-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-10 lg:px-10">
        {/* Player: pinned while the page scrolls. */}
        <div className="sticky top-[var(--navbar-height)] z-20 flex items-center justify-center py-4 max-md:-mx-5 max-md:bg-[#EFE7D6]/85 max-md:backdrop-blur-sm md:h-[calc(100dvh-var(--navbar-height))] md:py-0">
          <div
            className="w-[min(34vw,10rem)] md:w-[min(30vw,calc((100dvh-var(--navbar-height)-7rem)*0.68))]"
            style={{ filter: "drop-shadow(14px 18px 0 rgba(21,23,28,0.28))" }}
          >
            <Walkman
              ref={walkmanRef}
              windowRef={windowRef}
              loaded={event}
              progress={total ? (chapter + 1) / total : 0}
              spin={spin}
              playing={playing && mode === "playing"}
              keysEnabled={mode === "playing"}
              onRewind={() => {
                tapeSound.click();
                seek(-1);
              }}
              onForward={() => {
                tapeSound.click();
                seek(1);
              }}
              onPlayPause={() => {
                tapeSound.click();
                setPlaying((p) => !p);
              }}
              onEject={eject}
            />
          </div>
        </div>

        {/* Right side: the pile of tapes, and the documentary when one is in. */}
        <div className="relative">
          <div
            aria-hidden={pileOut}
            className={`pb-[35dvh] pt-6 transition-[opacity,transform] duration-500 ease-out md:pt-[12dvh] ${
              pileOut ? "pointer-events-none translate-x-[12%] opacity-0" : ""
            }`}
          >
            <header className="mb-8 md:mb-12">
              <p className="font-chip text-xs tracking-[0.3em] text-[#15171C]/60">IEEE-CS · VIT VELLORE</p>
              <h1 className="font-display text-[clamp(3.4rem,8vw,7rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.06em] [font-variation-settings:'wdth'_75]">
                The tapes
              </h1>
              <p className="mt-3 inline-block -rotate-2 font-marker text-lg text-[#E5533D] md:text-xl">
                every one&apos;s a documentary. pick one, pop it in →
              </p>
            </header>

            <ul className="flex flex-col items-center gap-6 md:items-start md:gap-4" aria-label="Event tapes">
              {EVENTS.map((ev, i) => {
                const isFocus = i === focus && mode === "browse";
                const tilt = isFocus ? 0 : TILTS[i % TILTS.length];
                return (
                  <li key={ev.id} className="w-[min(86vw,26rem)] md:w-[min(34vw,30rem)]" style={{ marginLeft: `${(i % 2) * 8}%` }}>
                    <button
                      type="button"
                      onClick={() => insert(i)}
                      disabled={mode !== "browse"}
                      aria-label={`Play the ${ev.title} documentary (${ev.date})`}
                      className="group block w-full text-left focus-visible:outline-none"
                    >
                      <div
                        ref={(el) => {
                          tapeRefs.current[i] = el;
                        }}
                        className={`tape-slot relative transition-[transform,filter] duration-300 ease-out group-hover:-translate-x-[4%] group-hover:-translate-y-1 group-focus-visible:-translate-x-[4%] group-focus-visible:ring-4 group-focus-visible:ring-[#F27A1A] ${
                          isFocus ? "-translate-x-[6%] scale-[1.03] drop-shadow-[12px_14px_0_rgba(21,23,28,0.35)]" : "drop-shadow-[6px_8px_0_rgba(21,23,28,0.25)]"
                        } ${away === i ? "invisible" : ""}`}
                        style={{ rotate: `${tilt}deg` }}
                      >
                        <Cassette event={ev} progress={0.15 + i * 0.12} spin={isFocus ? "play" : "off"} />
                      </div>
                      <span
                        className={`mt-2 flex items-center gap-3 font-chip text-[11px] tracking-[0.2em] transition-opacity duration-300 ${
                          isFocus ? "opacity-100" : "opacity-50"
                        }`}
                      >
                        <span className="bg-[#15171C] px-2 py-1 text-[#EFE7D6]">{ev.date}</span>
                        <span>{ev.chapters.length} CHAPTERS</span>
                        <span className={`text-[#E5533D] ${isFocus ? "" : "invisible"}`}>◀ INSERT</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* The documentary, pinned in the same spot the pile was. */}
          {showDoc && wide && (
            <div className="absolute inset-0">
              <div className="doc-enter sticky top-[var(--navbar-height)] flex h-[calc(100dvh-var(--navbar-height))] flex-col py-[6dvh]">
                <DocScreen event={event} tapeNumber={loaded + 1} chapter={chapter} playing={playing} seeking={seeking} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* On phones the documentary is a bottom sheet under the player. */}
      {showDoc &&
        !wide &&
        createPortal(
          <div className="doc-sheet fixed inset-x-0 bottom-0 z-[55] h-[60dvh] overflow-y-auto rounded-t-2xl border-t-4 border-[#15171C] bg-[#EFE7D6] p-5 text-[#15171C]">
            <DocScreen event={event} tapeNumber={loaded + 1} chapter={chapter} playing={playing} seeking={seeking} />
          </div>,
          document.body,
        )}

      {/* The tape while it's in the air between the pile and the player. On
          <body>, so fixed positioning means the screen. */}
      {flyer !== null &&
        createPortal(
          <div ref={flyerRef} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[60] drop-shadow-[14px_18px_0_rgba(21,23,28,0.3)]">
            <Cassette event={EVENTS[flyer]} progress={0.15 + flyer * 0.12} spin={mode === "ejecting" ? "rew" : "off"} />
          </div>,
          document.body,
        )}

      <p className="sr-only" aria-live="polite">
        {showDoc && event ? `Playing ${event.title}, chapter ${chapter + 1} of ${total}: ${event.chapters[chapter].title}` : ""}
      </p>
    </section>
  );
}
