"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { PLAYLIST } from "@/lib/music";

type Screen = "now" | "list";

// Fine plastic grain, laid over the body so it isn't a flat colour.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

// Glossy white polycarbonate front over a chrome back that shows at the edges.
const BODY_STYLE = {
  backgroundImage: `${GRAIN}, linear-gradient(115deg, rgb(255 255 255 / 0.85) 0%, rgb(255 255 255 / 0) 38%), linear-gradient(160deg, #ffffff 0%, #f3f3f1 45%, #e2e2df 100%)`,
  boxShadow: [
    "inset 0 2px 0 rgb(255 255 255)",
    "inset 0 -3px 6px rgb(0 0 0 / 0.08)",
    "0 0 0 1.5px #b9bcc0",
    "0 0 0 3.5px #e9ebee",
    "0 0 0 4.5px #9da1a6",
    "0 2px 3px rgb(0 0 0 / 0.18)",
    "0 14px 28px rgb(0 0 0 / 0.22)",
    "0 34px 60px rgb(0 0 0 / 0.18)",
  ].join(", "),
};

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
    <div className="fixed right-5 bottom-5 z-[5000] select-none">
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
        // Pocket size: a mini iPod; click to take it out.
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open music player"
          className="group block rounded-[14px] p-1.5 transition-transform hover:-translate-y-1 hover:-rotate-3"
          style={{ width: 62, ...BODY_STYLE }}
        >
          <span className="block h-[38px] overflow-hidden rounded-[4px] border border-[#222] bg-gradient-to-b from-[#eaf3ff] to-[#c8dcf5] px-1 pt-0.5 text-left text-[7px] leading-tight text-[#111]">
            <span className="block truncate font-bold">{empty ? "iPod" : track.title}</span>
            <span className="block truncate opacity-70">{playing ? "▶ Now Playing" : "Music"}</span>
            <span className="mt-1 block h-[3px] rounded bg-[#9fb9db]">
              <span className="block h-full rounded bg-[#2f6fd6]" style={{ width: `${progress * 100}%` }} />
            </span>
          </span>
          <span className="mx-auto mt-1.5 grid h-[34px] w-[34px] place-items-center rounded-full bg-gradient-to-b from-[#f3f3f3] to-[#d9d9d9] shadow-[inset_0_1px_2px_rgb(0_0_0/0.15)]">
            <span className="h-3 w-3 rounded-full bg-gradient-to-b from-white to-[#e6e6e6] shadow-[0_1px_1px_rgb(0_0_0/0.2)]" />
          </span>
        </button>
      ) : (
        <div
          role="region"
          aria-label="Music player"
          className="relative rounded-[30px] p-4"
          style={{ width: 232, ...BODY_STYLE }}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Put the music player away"
            className="absolute -top-2.5 -left-2.5 grid h-7 w-7 place-items-center rounded-full bg-[#111] text-sm leading-none text-white shadow"
          >
            ×
          </button>

          {/* Screen. */}
          <div
            className="rounded-[8px] p-[5px]"
            style={{
              background: "linear-gradient(180deg, #2a2a2a, #0d0d0d)",
              boxShadow: "inset 0 2px 4px rgb(0 0 0 / 0.7), 0 1px 0 rgb(255 255 255 / 0.9), 0 -1px 0 rgb(0 0 0 / 0.12)",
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
                      className={`flex items-center justify-between px-2 py-[3px] ${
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
              // Matte, slightly textured wheel sunk into the face.
              backgroundImage: `${GRAIN}, repeating-radial-gradient(circle at 50% 50%, rgb(0 0 0 / 0.015) 0 1px, transparent 1px 3px), radial-gradient(circle at 50% 30%, #fbfbfb, #e4e4e2 60%, #d3d3d0)`,
              boxShadow:
                "inset 0 2px 4px rgb(0 0 0 / 0.16), inset 0 -2px 3px rgb(255 255 255 / 0.9), 0 1px 0 rgb(255 255 255), 0 -1px 1px rgb(0 0 0 / 0.08)",
            }}
          >
            <button type="button" onClick={menu} aria-label="Menu" className="absolute top-2.5 left-1/2 -translate-x-1/2 px-2 text-[11px] font-bold tracking-wider text-[#9a9a9a]">
              MENU
            </button>
            <button type="button" onClick={() => skip(-1)} aria-label="Previous track" className="absolute top-1/2 left-2.5 -translate-y-1/2 px-1 text-[12px] text-[#9a9a9a]">
              ⏮
            </button>
            <button type="button" onClick={() => skip(1)} aria-label="Next track" className="absolute top-1/2 right-2.5 -translate-y-1/2 px-1 text-[12px] text-[#9a9a9a]">
              ⏭
            </button>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2 text-[11px] text-[#9a9a9a]">
              ▶❚❚
            </button>
            <button
              type="button"
              onClick={select}
              aria-label={screen === "list" ? "Play selected song" : playing ? "Pause" : "Play"}
              className="absolute top-1/2 left-1/2 h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-shadow active:brightness-95"
              style={{
                backgroundImage: `${GRAIN}, radial-gradient(circle at 50% 25%, #ffffff, #f0f0ee 55%, #dcdcd9)`,
                boxShadow:
                  "0 0 0 1px #c9c9c6, 0 2px 3px rgb(0 0 0 / 0.18), 0 6px 10px rgb(0 0 0 / 0.08), inset 0 1px 0 #fff, inset 0 -2px 3px rgb(0 0 0 / 0.06)",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
