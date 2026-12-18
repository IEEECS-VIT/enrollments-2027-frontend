"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { usePathname } from "next/navigation";
import { PLAYLIST } from "@/lib/music";

type Screen = "now" | "list";

// Fine plastic grain, laid over the body so it isn't a flat colour.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

// Drawn like everything else on the site: a white body with a thick black
// ink outline and a hard offset shadow, like a sticker or a taped-on cut-out.
const BODY_STYLE = {
  backgroundImage: `${GRAIN}, linear-gradient(160deg, #ffffff 0%, #f6f4ee 60%, #ebe8df 100%)`,
  boxShadow: "0 0 0 2.5px #111111, 7px 8px 0 #111111",
};

const INK_RING = "0 0 0 2px #111111";

// Marker-drawn music notes that float up while a song plays.
const NOTES = [
  { glyph: "♪", left: "-6px", delay: "0s", color: "#FF4FA3" },
  { glyph: "♫", left: "38%", delay: "0.6s", color: "#111111" },
  { glyph: "♪", left: "78%", delay: "1.2s", color: "#7A5CFA" },
];

// One "click" of the wheel, in degrees of finger travel around it.
const WHEEL_STEP = 24;

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

/**
 * A little iPod Classic that sits in the corner of every page. It lives in the
 * site shell, so the music keeps playing while visitors move between pages.
 * Click it to open; drag around the wheel to scroll or change the volume.
 */
export function IpodPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ angle: number; travel: number } | null>(null);

  const [open, setOpen] = useState(false);
  // On the landing page, sit a little higher to clear the sound toggle.
  const pathname = usePathname();
  const onDesk = pathname === "/";
  const [screen, setScreen] = useState<Screen>("now");
  const [index, setIndex] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [showVolume, setShowVolume] = useState(false);
  const volumeTimer = useRef(0);

  const empty = PLAYLIST.length === 0;
  const track = PLAYLIST[index];

  const play = (next = index) => {
    const audio = audioRef.current;
    if (!audio || empty) return;
    if (next !== index) {
      setIndex(next);
      setTime(0);
      audio.src = PLAYLIST[next].src;
    } else if (!audio.src) {
      audio.src = PLAYLIST[next].src;
    }
    audio.volume = volume;
    // Browsers only allow sound after a click, and this always runs from one.
    audio.play().catch(() => setPlaying(false));
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio || empty) return;
    if (audio.paused || !audio.src) play();
    else audio.pause();
  };

  const skip = (step: number) => {
    if (empty) return;
    const audio = audioRef.current;
    // Like the real thing: "back" restarts the song if it's a few seconds in.
    if (step < 0 && audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    play((index + step + PLAYLIST.length) % PLAYLIST.length);
  };

  const turn = (steps: number) => {
    if (screen === "list") {
      if (empty) return;
      setCursor((c) => Math.min(PLAYLIST.length - 1, Math.max(0, c + steps)));
      return;
    }
    const next = Math.min(1, Math.max(0, volume + steps * 0.05));
    setVolume(next);
    if (audioRef.current) audioRef.current.volume = next;
    setShowVolume(true);
    window.clearTimeout(volumeTimer.current);
    volumeTimer.current = window.setTimeout(() => setShowVolume(false), 1200);
  };

  const select = () => {
    if (screen === "list") {
      if (!empty) play(cursor);
      setScreen("now");
    } else toggle();
  };

  const menu = () => {
    if (screen === "now") {
      setCursor(index);
      setScreen("list");
    } else setScreen("now");
  };

  // Drag around the wheel: every few degrees is one click.
  const angleAt = (event: ReactPointerEvent) => {
    const box = wheelRef.current!.getBoundingClientRect();
    return (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
  };
  const onWheelDown = (event: ReactPointerEvent) => {
    if ((event.target as HTMLElement).closest("button")) return;
    wheelRef.current?.setPointerCapture(event.pointerId);
    drag.current = { angle: angleAt(event), travel: 0 };
  };
  const onWheelMove = (event: ReactPointerEvent) => {
    if (!drag.current) return;
    const angle = angleAt(event);
    let delta = angle - drag.current.angle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    drag.current.angle = angle;
    drag.current.travel += delta;
    const steps = Math.trunc(drag.current.travel / WHEEL_STEP);
    if (steps !== 0) {
      drag.current.travel -= steps * WHEEL_STEP;
      turn(steps);
    }
  };
  const onWheelUp = () => {
    drag.current = null;
  };
  const onScroll = (event: ReactWheelEvent) => {
    turn(event.deltaY > 0 ? 1 : -1);
  };

  const progress = duration > 0 ? time / duration : 0;

  return (
    <div data-music-player className={`${(pathname === "/rounds" || pathname === "/enroll") && !open ? "absolute min-[1001px]:fixed" : "fixed"} z-[5000] select-none`} style={{ right: 28, bottom: onDesk && !open ? 96 : 26 }}>
      <style>{`
        /* Pulled up out of a pocket: rises from below the screen edge with a
           slight tilt, overshoots a touch, then settles. */
        @keyframes ipod-pull {
          0% { transform: translateY(115%) rotate(7deg) scale(0.92); }
          65% { transform: translateY(-5%) rotate(-1.5deg) scale(1.01); }
          82% { transform: translateY(1.5%) rotate(0.5deg); }
          100% { transform: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ipod-pull { animation: none !important; }
        }
        @keyframes ipod-spin { to { transform: rotate(360deg); } }
        @keyframes ipod-note {
          0% { transform: translate(0, 0) rotate(-10deg); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translate(10px, -70px) rotate(14deg); opacity: 0; }
        }
      `}</style>
      {playing && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-2 h-0">
          {NOTES.map((n) => (
            <span
              key={n.left}
              className="absolute text-2xl"
              style={{
                left: n.left,
                color: n.color,
                fontFamily: "var(--font-marker)",
                // Smooth float: stepped motion here was harsh on the eyes.
                animation: `ipod-note 2.4s ease-out ${n.delay} infinite`,
                opacity: 0,
              }}
            >
              {n.glyph}
            </span>
          ))}
        </div>
      )}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => skip(1)}
        onError={() => setPlaying(false)}
      />

      {!open ? (
          // Just the click wheel, with a ring that fills as the song plays.
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open music player"
            className="relative block h-[84px] w-[84px] transition-transform duration-150 hover:-translate-y-1 hover:rotate-6"
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              {/* Outer dashed marker ring, turning while music plays. */}
              <g style={{ transformOrigin: "50px 50px", animation: playing ? "ipod-spin 6s linear infinite" : undefined }}>
                <circle cx="50" cy="50" r="48" fill="none" stroke="#111" strokeWidth="2.5" strokeDasharray="9 6" strokeLinecap="round" />
              </g>
              {/* Song progress. */}
              <circle
                cx="50"
                cy="50"
                r="48"
                fill="none"
                stroke="#FF4FA3"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${progress * 100} 100`}
                transform="rotate(-90 50 50)"
              />
            </svg>
            <span
              className="absolute inset-[9px] grid place-items-center rounded-full"
              style={{ ...BODY_STYLE, boxShadow: `${INK_RING}, 4px 5px 0 #111111` }}
            >
              <span className="h-[30px] w-[30px] rounded-full bg-white" style={{ boxShadow: INK_RING }} />
            </span>
          </button>
      ) : (
        <div
          role="region"
          aria-label="Music player"
          className="ipod-pull relative -rotate-2 rounded-[30px] p-4"
          style={{ width: 232, ...BODY_STYLE, animation: "ipod-pull 0.55s cubic-bezier(0.2, 0.8, 0.3, 1) both" }}
        >
          <span aria-hidden="true" className="absolute -top-3.5 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[6deg] bg-[#F4EBC9]/85" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Put the music player away"
            className="absolute -top-3 -left-3 z-10 grid h-8 w-8 -rotate-6 place-items-center rounded-full bg-[#FF4FA3] text-base leading-none font-bold text-[#111]"
            style={{ boxShadow: "0 0 0 2px #111, 2px 3px 0 #111" }}
          >
            ×
          </button>

          {/* Screen. */}
          <div
            className="rounded-[8px] p-[5px]"
            style={{
              background: "#111111",
            }}
          >
            <div className="relative h-[146px] overflow-hidden rounded-[4px] bg-white text-[#111]" aria-live="polite">
              {/* Glass: a soft glare across the top and a faint pixel grid. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10"
                style={{
                  background:
                    "linear-gradient(160deg, rgb(255 255 255 / 0.5) 0%, rgb(255 255 255 / 0.12) 30%, transparent 31%), repeating-linear-gradient(0deg, rgb(0 0 0 / 0.025) 0 1px, transparent 1px 2px)",
                  boxShadow: "inset 0 0 8px rgb(0 0 0 / 0.25)",
                }}
              />
              <div className="flex items-center justify-between border-b border-[#9ab] bg-gradient-to-b from-[#f4f8fd] to-[#c9d7ea] px-2 py-[3px] text-[10px] font-bold">
                <span>{playing ? "▶" : "❚❚"}</span>
                <span>{screen === "list" ? "Music" : "Now Playing"}</span>
                <span className="inline-block h-[7px] w-[14px] rounded-[1px] border border-[#333] p-px">
                  <span className="block h-full w-3/4 bg-[#3a3]" />
                </span>
              </div>

              {empty ? (
                <div className="grid h-[120px] place-items-center px-3 text-center text-[11px] leading-snug">
                  <span>
                    <b className="block text-[13px]">No songs yet</b>
                    Add tracks to public/music and list them in src/lib/music.ts
                  </span>
                </div>
              ) : screen === "list" ? (
                <ul className="text-[11px]">
                  {PLAYLIST.map((t, i) => (
                    <li
                      key={t.src}
                      // Click to highlight a song, double-click to play it.
                      onClick={() => setCursor(i)}
                      onDoubleClick={() => {
                        play(i);
                        setScreen("now");
                      }}
                      title="Double-click to play"
                      className={`flex cursor-pointer items-center justify-between px-2 py-[3px] ${
                        i === cursor ? "bg-gradient-to-b from-[#5b9cf2] to-[#2a64c8] text-white" : ""
                      }`}
                    >
                      <span className="truncate">{t.title}</span>
                      {i === index && playing && <span className="pl-1">♪</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex gap-2 px-2 pt-2">
                  <div
                    className="h-[72px] w-[72px] shrink-0 bg-cover bg-center shadow-[0_2px_4px_rgb(0_0_0/0.3)]"
                    style={{
                      backgroundImage: track.cover
                        ? `url("${encodeURI(track.cover)}")`
                        : "linear-gradient(135deg, #FF4FA3, #7A5CFA 55%, #2FDB8F)",
                    }}
                  />
                  <div className="min-w-0 text-[11px] leading-tight">
                    <p className="truncate font-bold">{track.title}</p>
                    <p className="truncate opacity-70">{track.artist}</p>
                    <p className="mt-1 opacity-50">
                      {index + 1} of {PLAYLIST.length}
                    </p>
                  </div>
                </div>
              )}

              {!empty && screen === "now" && (
                <div className="absolute inset-x-2 bottom-2 text-[9px]">
                  {showVolume ? (
                    <div className="flex items-center gap-1">
                      <span>🔈</span>
                      <span className="h-[6px] flex-1 rounded-sm border border-[#789] bg-white">
                        <span className="block h-full bg-[#2f6fd6]" style={{ width: `${volume * 100}%` }} />
                      </span>
                      <span>🔊</span>
                    </div>
                  ) : (
                    <>
                      <span className="block h-[6px] rounded-sm border border-[#789] bg-white">
                        <span className="block h-full bg-gradient-to-b from-[#7fb0f5] to-[#2f6fd6]" style={{ width: `${progress * 100}%` }} />
                      </span>
                      <span className="mt-0.5 flex justify-between tabular-nums">
                        <span>{formatTime(time)}</span>
                        <span>-{formatTime(duration - time)}</span>
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Click wheel. */}
          <div
            ref={wheelRef}
            onPointerDown={onWheelDown}
            onPointerMove={onWheelMove}
            onPointerUp={onWheelUp}
            onPointerCancel={onWheelUp}
            onWheel={onScroll}
            className="relative mx-auto mt-5 h-[160px] w-[160px] touch-none rounded-full"
            style={{
              // Flat wheel inked in, with a little marker hatching for shade.
              backgroundImage: `${GRAIN}, repeating-linear-gradient(-45deg, rgb(0 0 0 / 0.06) 0 2px, transparent 2px 7px)`,
              backgroundColor: "#efede6",
              boxShadow: INK_RING,
            }}
          >
            <button type="button" onClick={menu} aria-label="Menu" className="absolute top-2.5 left-1/2 -translate-x-1/2 px-2 text-[11px] font-bold tracking-wider text-[#111]">
              MENU
            </button>
            <button type="button" onClick={() => skip(-1)} aria-label="Previous track" className="absolute top-1/2 left-2.5 -translate-y-1/2 px-1 text-[12px] text-[#111]">
              ⏮
            </button>
            <button type="button" onClick={() => skip(1)} aria-label="Next track" className="absolute top-1/2 right-2.5 -translate-y-1/2 px-1 text-[12px] text-[#111]">
              ⏭
            </button>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2 text-[11px] text-[#111]">
              ▶❚❚
            </button>
            <button
              type="button"
              onClick={select}
              aria-label={screen === "list" ? "Play selected song" : playing ? "Pause" : "Play"}
              className="absolute top-1/2 left-1/2 h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-shadow active:brightness-95"
              style={{
                backgroundImage: GRAIN,
                backgroundColor: "#ffffff",
                boxShadow: `${INK_RING}, 2px 3px 0 #111111`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
