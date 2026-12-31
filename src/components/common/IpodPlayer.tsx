"use client";

import { createContext, useContext, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { usePathname } from "next/navigation";
import { PLAYLIST } from "@/lib/music";

type Screen = "now" | "list";

export function PlayPause({ playing }: { playing: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto size-6 fill-current">
      <path d={playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M5 3v18l16-9z"} />
    </svg>
  );
}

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

// A non-CORS stream goes silent when routed through Web Audio.
const canAnalyse = PLAYLIST.every(({ src }) =>
  /^\/(?!\/)/.test(src)
);

function useMusicPulse(active: boolean) {
  const spectrum = useRef(new Float32Array(20));
  const player = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const meter = useRef<{ context: AudioContext; analyser: AnalyserNode } | null>(null);

  function connect(audio: HTMLAudioElement) {
    if (!canAnalyse || !window.AudioContext) return;
    if (!meter.current) {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.35;
      context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
      meter.current = { context, analyser };
    }
    if (meter.current.context.state === "suspended") void meter.current.context.resume();
  }

  useEffect(() => () => {
    void meter.current?.context.close();
    meter.current = null;
  }, []);

  useEffect(() => {
    const node = player.current;
    const glow = backdrop.current;
    const analyser = meter.current?.analyser;
    if (!active || !node || !analyser) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const bins = new Float32Array(analyser.frequencyBinCount);
    const hz = analyser.context.sampleRate / analyser.fftSize;
    // Logarithmic bands preserve detail in the bass and midrange.
    const levels = spectrum.current;
    const edges = Array.from({ length: levels.length + 1 }, (_, i) =>
      Math.min(bins.length, Math.round((45 * Math.pow(200, i / levels.length)) / hz))
    );
    let frame = 0;
    let bass = 0;
    let last = 0;
    const draw = (now: number) => {
      const elapsed = Math.min(now - last, 100);
      last = now;
      analyser.getFloatFrequencyData(bins);
      let low = -100, mid = -100;
      for (let i = Math.ceil(35 / hz); i * hz < 3000; i++) {
        if (i * hz < 160) low = Math.max(low, bins[i]);
        else mid = Math.max(mid, bins[i]);
      }
      // Fast attack and a short decay keep individual kicks distinct.
      bass = Math.max(bass * Math.exp(-elapsed / 115), Math.min(1, (low + 45) / 30));
      const decay = Math.exp(-elapsed / 165);
      for (let band = 0; band < levels.length; band++) {
        const start = edges[band];
        let peak = -100;
        for (let i = start; i < Math.max(start + 1, edges[band + 1]); i++) {
          peak = Math.max(peak, bins[i]);
        }
        const level = Math.min(1, (peak + 62 + band * 0.6) / 42);
        levels[band] = Math.max(levels[band] * decay, level);
      }
      node.style.setProperty("--bass", bass.toFixed(3));
      node.style.setProperty("--sound", Math.max(0, Math.min(1, (mid + 60) / 40)).toFixed(3));
      if (glow) glow.style.opacity = (bass * 0.1).toFixed(3);
      frame = requestAnimationFrame(draw);
    };
    const reset = () => {
      levels.fill(0);
      cancelAnimationFrame(frame);
      node.style.removeProperty("--bass");
      node.style.removeProperty("--sound");
      glow?.style.removeProperty("opacity");
    };
    function sync() {
      reset();
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      reset();
    };
  }, [active]);
  return { player, backdrop, connect, spectrum };
}

export const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

const MusicContext = createContext<{
  spectrum: RefObject<Float32Array>;
  playing: boolean;
  volume: number;
  setVolume: (value: number) => void;
  toggle: () => void;
  pause: () => void;
  skip: (step: number) => void;
  seek: (seconds: number) => void;
  openPlaylist: () => void;
  index: number;
  time: number;
  duration: number;
  failed: boolean;
  repeat: boolean;
  toggleRepeat: () => void;
} | null>(null);

export function useMusic() {
  const music = useContext(MusicContext);
  if (!music) throw new Error("Missing MusicPlayerProvider");
  return music;
}

/**
 * A little iPod Classic that sits in the corner of every page. It lives in the
 * site shell, so the music keeps playing while visitors move between pages.
 * Click it to open; drag around the wheel to scroll or change the volume.
 */
export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const drag = useRef<{ angle: number; travel: number } | null>(null);
  const scrubPosition = useRef<number | null>(null);
  const resumeAfterSeek = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closingAnimation = useRef<Animation | null>(null);
  const restoreLauncherFocus = useRef(false);

  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [discovered, setDiscovered] = useState(false);
  const [failed, setFailed] = useState(false);
  const pathname = usePathname();
  const compact = pathname === "/about" || pathname === "/" || pathname === "/login" || pathname === "/events" || pathname === "/enroll" || pathname === "/round-2";
  const sideHint = pathname.startsWith("/round-2") || pathname === "/contact" || pathname === "/profile" || pathname === "/rounds" || pathname === "/enroll" || pathname === "/events" || pathname === "/login";
  const [screen, setScreen] = useState<Screen>("now");
  const [index, setIndex] = useState(0);
  const [queue, setQueue] = useState(() => PLAYLIST.map((_, trackIndex) => trackIndex));
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { spectrum, player, backdrop, connect } = useMusicPulse(playing);
  const effectCue = useRef<number | null>(null);
  const [effectActive, setEffectActive] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, storeVolume] = useState(0.7);
  function setVolume(value: number) {
    storeVolume(value);
    if (audioRef.current) audioRef.current.volume = value;
  }
  const [showVolume, setShowVolume] = useState(false);
  const volumeTimer = useRef(0);

  const empty = PLAYLIST.length === 0;
  const track = PLAYLIST[index];
  const queuePosition = queue.indexOf(index);

  useEffect(() => {
    listRef.current?.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor, screen, open]);

  function resetEffect(song: (typeof PLAYLIST)[number]) {
    effectCue.current = song.effect === "retro-tv" ? 11 : song.effect ? 3 + Math.random() * 5 : null;
    setEffectActive(false);
  }

  function finishEffect() {
    setEffectActive(false);
    const audio = audioRef.current;
    const chance = track.effectRepeatChance ?? (track.effect === "comic-glitch" ? 0.08 : 0.1);
    if (audio && Math.random() < chance) {
      const start = track.effect === "comic-glitch" ? audio.currentTime : 0;
      effectCue.current = start + 8 + Math.random() * 22;
    }
  }

  const play = (next = index, restart = false) => {
    const audio = audioRef.current;
    if (!audio || empty) return;
    scrubPosition.current = null;
    resumeAfterSeek.current = false;
    try {
      connect(audio);
    } catch {
      // Keep native playback available if the browser blocks Web Audio.
    }
    setFailed(false);
    if (next !== index || restart || !audio.src || audio.error) {
      resetEffect(PLAYLIST[next]);
      setIndex(next);
      setTime(0);
      setDuration(0);
      audio.src = PLAYLIST[next].src;
    }
    audio.volume = volume;
    // Browsers only allow sound after a click, and this always runs from one.
    audio.play().catch((error) => {
      if (error.name !== "AbortError") {
        setPlaying(false);
        setFailed(true);
      }
    });
  };

  function pause() {
    resumeAfterSeek.current = false;
    audioRef.current?.pause();
  }

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio || empty) return;
    if (!audio.paused || resumeAfterSeek.current) pause();
    else play();
  };

  const skip = (step: number) => {
    if (empty) return;
    const audio = audioRef.current;
    // Like the real thing: "back" restarts the song if it's a few seconds in.
    if (step < 0 && audio && audio.currentTime > 3) {
      resetEffect(track);
      seek(0);
      return;
    }
    const nextPosition = ((queuePosition + step) % queue.length + queue.length) % queue.length;
    play(queue[nextPosition]);
  };

  function shuffle() {
    if (empty) return;
    const shuffled = [...queue];
    for (let position = shuffled.length - 1; position > 0; position--) {
      const swap = Math.floor(Math.random() * (position + 1));
      [shuffled[position], shuffled[swap]] = [shuffled[swap], shuffled[position]];
    }
    if (shuffled.length > 1 && audioRef.current?.src && shuffled[0] === index) {
      const swap = 1 + Math.floor(Math.random() * (shuffled.length - 1));
      [shuffled[0], shuffled[swap]] = [shuffled[swap], shuffled[0]];
    }
    setQueue(shuffled);
    setRepeat(false);
    setShowVolume(false);
    setCursor(0);
    setScreen("now");
    play(shuffled[0], true);
  }

  const turn = (steps: number) => {
    if (screen === "list") {
      if (empty) return;
      setCursor((c) => Math.min(PLAYLIST.length - 1, Math.max(0, c + steps)));
      return;
    }
    const next = Math.min(1, Math.max(0, volume + steps * 0.05));
    finishScrub();
    setVolume(next);
    setShowVolume(true);
    window.clearTimeout(volumeTimer.current);
    volumeTimer.current = window.setTimeout(() => setShowVolume(false), 1200);
  };

  const select = () => {
    if (screen === "list") {
      if (!empty) play(queue[cursor]);
      setScreen("now");
    } else toggle();
  };

  const menu = () => {
    finishScrub();
    if (screen === "now") {
      setCursor(queuePosition);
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

  const canSeek = !failed && duration > 0;
  const progress = canSeek ? time / duration : 0;

  function seek(seconds: number) {
    const audio = audioRef.current;
    if (!audio || !canSeek || !Number.isFinite(seconds)) return;
    resumeAfterSeek.current ||= !audio.paused;
    audio.pause();
    audio.currentTime = Math.max(0, Math.min(seconds, duration));
    setTime(audio.currentTime);
    resumeSeekPlayback(audio);
  }

  function resumeSeekPlayback(audio: HTMLAudioElement) {
    if (resumeAfterSeek.current && !audio.seeking && scrubPosition.current === null) play();
  }

  function finishScrub() {
    const position = scrubPosition.current;
    if (position === null) return;
    scrubPosition.current = null;
    seek(position);
  }

  function openPlayer() {
    const animation = closingAnimation.current;
    if (animation) {
      closingAnimation.current = null;
      restoreLauncherFocus.current = false;
      animation.updatePlaybackRate(1);
      animation.play();
      setClosing(false);
    }
    setOpen(true);
    setDiscovered(true);
  }

  function closePlayer() {
    if (closingAnimation.current) return;
    finishScrub();
    const panel = panelRef.current;
    restoreLauncherFocus.current = panel?.contains(document.activeElement) ?? false;
    const animation = panel?.getAnimations()[0];
    if (!animation || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    closingAnimation.current = animation;
    setClosing(true);
    animation.reverse();
    const finishClose = () => {
      if (closingAnimation.current !== animation) return;
      closingAnimation.current = null;
      if (document.activeElement !== document.body && !panel?.contains(document.activeElement)) {
        restoreLauncherFocus.current = false;
      }
      setClosing(false);
      setOpen(false);
    };
    void animation.finished.then(finishClose, finishClose);
  }

  return (
    <MusicContext.Provider value={{
      spectrum, playing, volume, setVolume, toggle, skip, index, time, duration, failed, repeat,
      pause,
      toggleRepeat: () => setRepeat(value => !value),
      openPlaylist: () => { finishScrub(); setCursor(queuePosition); setScreen("list"); openPlayer(); },
      seek,
    }}>
      {children}
    <div
      ref={backdrop}
      aria-hidden="true"
      data-music-backdrop
      className="pointer-events-none fixed inset-0 z-20 opacity-0 motion-reduce:hidden"
      style={{
        background:
          "radial-gradient(ellipse at bottom right, #ffcf65, transparent 62%), radial-gradient(ellipse at top left, #b69af4, transparent 48%)",
      }}
    />
    <div ref={player} data-music-player className="fixed z-[5000] right-5 sm:right-7 select-none" style={{ bottom: compact && !open ? "max(12px, 10.2dvh - 48px, env(safe-area-inset-bottom))" : "max(26px, env(safe-area-inset-bottom))" }}>
      <style>{`
        /* Pulled up out of a pocket: rises from below the screen edge with a
           slight tilt, overshoots a touch, then settles. */
        @keyframes ipod-pull {
          0% { transform: translateY(115%) rotate(7deg) scale(0.92); }
          65% { transform: translateY(-5%) rotate(-1.5deg) scale(1.01); }
          82% { transform: translateY(1.5%) rotate(0.5deg); }
          100% { transform: none; }
        }
        .ipod-pull {
          transform-origin: bottom right;
          scale: clamp(.5, calc((100dvh - 52px) / 380px), 1);
        }
        /* Extend the range by half a thumb so its center follows the fill. */
        .ipod-seek {
          position: absolute;
          top: 50%;
          left: -5px;
          width: calc(100% + 10px);
          height: 32px;
          transform: translateY(-50%);
          appearance: none;
          background: transparent;
          cursor: pointer;
          touch-action: none;
        }
        .ipod-seek::-webkit-slider-thumb {
          appearance: none;
          width: 10px;
          height: 10px;
          border: 1px solid #164880;
          border-radius: 50%;
          background: white;
        }
        .ipod-seek::-moz-range-thumb {
          box-sizing: border-box;
          width: 10px;
          height: 10px;
          border: 1px solid #164880;
          border-radius: 50%;
          background: white;
        }
        .ipod-seek:focus-visible {
          outline: none;
        }
        .ipod-seek:focus-visible::-webkit-slider-thumb {
          outline: 2px solid #164880;
          outline-offset: 1px;
        }
        .ipod-seek:focus-visible::-moz-range-thumb {
          outline: 2px solid #164880;
          outline-offset: 1px;
        }
        @media (prefers-reduced-motion: reduce) {
          [data-music-player] * { animation: none !important; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .ipod-retro-tv, .ipod-comic-glitch {
            position: fixed;
            inset: 0;
            z-index: 2147483647;
            pointer-events: none;
          }
          .ipod-retro-tv {
            backdrop-filter: grayscale(1) contrast(1.08);
            background:
              radial-gradient(ellipse at center, transparent 52%, rgb(0 0 0 / 24%)),
              repeating-linear-gradient(transparent 0 3px, rgb(0 0 0 / 8%) 3px 4px);
            animation: ipod-tv-signal 8s ease-in-out both;
          }
          @keyframes ipod-tv-signal {
            0%, 100% { opacity: 0; }
            10%, 82% { opacity: 1; }
          }
          .ipod-comic-glitch {
            overflow: hidden;
            backdrop-filter: saturate(1.6) contrast(1.15);
            backdrop-filter: url(#ipod-color-split) saturate(1.6) contrast(1.15);
            animation: ipod-glitch 1.4s linear both;
          }
          .ipod-comic-glitch::before, .ipod-comic-glitch::after {
            content: "";
            position: absolute;
            inset: -5%;
          }
          .ipod-comic-glitch::before {
            background: radial-gradient(circle, #230c5044 1px, transparent 1.2px) 0 0 / 5px 5px;
            mask-image: linear-gradient(115deg, black, #0008 50%, black);
          }
          .ipod-comic-glitch::after {
            backdrop-filter: contrast(1.5) hue-rotate(-35deg);
            background: repeating-linear-gradient(115deg, #fe187566 0 2px, transparent 2px 7px),
              linear-gradient(90deg, #00ebff80, transparent 38%, #ff176550);
            clip-path: polygon(0 13%, 100% 9%, 100% 12%, 0 16%,
              0 34%, 100% 27%, 100% 39%, 0 43%,
              0 45%, 100% 41%, 100% 42%, 0 46%,
              0 67%, 100% 61%, 100% 65%, 0 73%,
              0 84%, 100% 80%, 100% 88%, 0 88%);
            animation: ipod-tear .55s steps(1) infinite alternate;
          }
          @keyframes ipod-glitch {
            0%, 100% { opacity: 0; }
            8%, 70% { opacity: 1; }
            86% { opacity: .45; }
          }
          @keyframes ipod-tear {
            0% { transform: translateX(-1.4%); }
            25% { transform: translate(2%, 4%) scaleY(1.2); }
            55% { transform: translate(-3%, -4%) scaleY(-1); }
            85%, 100% { transform: translateX(1%); }
          }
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
                scale: "calc(1 + var(--sound, 0) * .55)",
                translate: "0 calc(var(--sound, 0) * -10px)",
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
        crossOrigin={canAnalyse ? "anonymous" : undefined}
        loop={repeat}
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => { setPlaying(false); setEffectActive(false); }}
        onSeeked={({ currentTarget: audio }) => {
          // Native repeat seeks back to the beginning without firing ended.
          if (audio.loop && !audio.paused && audio.currentTime < 1) resetEffect(track);
          resumeSeekPlayback(audio);
        }}
        onTimeUpdate={({ currentTarget: audio }) => {
          if (scrubPosition.current !== null) return;
          setTime(audio.currentTime);
          if (effectCue.current === null || audio.paused || document.hidden || audio.currentTime < effectCue.current) return;
          effectCue.current = null;
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setEffectActive(true);
        }}
        onDurationChange={({ currentTarget: audio }) => {
          setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
        }}
        onEnded={() => skip(1)}
        onError={() => {
          scrubPosition.current = null;
          resumeAfterSeek.current = false;
          setPlaying(false);
          setFailed(true);
        }}
      />

      {!open ? (
          // Just the click wheel, with a ring that fills as the song plays.
          <button
            ref={(launcher) => {
              if (launcher && restoreLauncherFocus.current) {
                restoreLauncherFocus.current = false;
                launcher.focus({ preventScroll: true });
              }
            }}
            type="button"
            onClick={openPlayer}
            aria-label="Open music player"
            className={`relative block rounded-full text-[#111] motion-safe:transition-transform motion-safe:hover:-translate-y-1 motion-safe:hover:rotate-6 ${compact ? "size-14 sm:size-16 lg:size-20" : "size-[76px] min-[1001px]:size-24"}`}
          >
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true"
              style={{ scale: "calc(1 + var(--bass, 0) * .13)" }}>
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
              style={{ ...BODY_STYLE, boxShadow: `${INK_RING}, 4px 5px 0 #111111`, scale: "calc(1 + var(--bass, 0) * .065)" }}
            >
              <span className="grid size-9 place-items-center rounded-full bg-[#ffdc58] min-[1001px]:size-11"
                style={{ boxShadow: INK_RING, scale: "calc(1 + var(--bass, 0) * .2)" }}>
                <PlayPause playing={playing} />
              </span>
            </span>
            {!discovered && (!compact || pathname === "/") && (
              <span aria-hidden="true" className={`pointer-events-none absolute w-max -rotate-6 whitespace-nowrap bg-[#e4f24a] px-1 py-0.5 font-marker text-xs leading-tight sm:text-[13px] ${
                sideHint ? "right-full top-1/2 mr-2 -translate-y-1/2" : "bottom-full right-0 mb-1"
              }`}>
                Tap for a surprise!
              </span>
            )}
          </button>
      ) : (
        <div
          ref={panelRef}
          role="region"
          aria-label="Music player"
          inert={closing}
          className="ipod-pull relative -rotate-2 rounded-[30px] p-4"
          style={{ width: 232, ...BODY_STYLE, animation: "ipod-pull 0.55s cubic-bezier(0.2, 0.8, 0.3, 1) both" }}
        >
          <span aria-hidden="true" className="absolute -top-3.5 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[6deg] bg-[#F4EBC9]/85" />
          <button
            type="button"
            onClick={closePlayer}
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
                <div className="grid h-[120px] place-items-center text-[13px] font-bold">
                  No songs yet
                </div>
              ) : screen === "list" ? (
                <ul ref={listRef} className="max-h-[122px] overflow-y-auto text-[11px]">
                  {queue.map((trackIndex, position) => (
                    <li key={PLAYLIST[trackIndex].src}>
                      <button type="button"
                        onClick={() => { play(trackIndex); setScreen("now"); }}
                        onFocus={() => setCursor(position)}
                        className={`flex h-[30px] w-full cursor-pointer items-center justify-between px-2 ${
                          position === cursor ? "bg-[#2a64c8] text-white" : ""
                        }`}
                      >
                        <span className="truncate">{PLAYLIST[trackIndex].title}</span>
                        {trackIndex === index && playing && <span className="pl-1">♪</span>}
                      </button>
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
                    <p className="line-clamp-2 font-bold">{track.title}</p>
                    <p className="line-clamp-2 opacity-70">{track.artist}</p>
                    {failed ? <p role="alert" className="text-red-800">Can&apos;t play. Retry or skip.</p> :
                      <p className="mt-1">{queuePosition + 1} of {queue.length}</p>}
                  </div>
                </div>
              )}

              {!empty && screen === "now" && (
                <div aria-live="off" className="absolute inset-x-2 bottom-2 text-[9px]">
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
                      <div className="relative h-[6px] rounded-sm border border-[#789] bg-white">
                        <div className="h-full rounded-sm bg-gradient-to-b from-[#7fb0f5] to-[#2f6fd6]" style={{ width: `${progress * 100}%` }} />
                        <input
                          type="range"
                          aria-label="Seek in song"
                          aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
                          min={0}
                          max={canSeek ? duration : 1}
                          step={1}
                          disabled={!canSeek}
                          value={canSeek ? time : 0}
                          onPointerDown={(event) => {
                            const audio = audioRef.current;
                            if (!audio || !event.isPrimary || event.button !== 0) return;
                            event.currentTarget.setPointerCapture(event.pointerId);
                            scrubPosition.current = audio.currentTime;
                            resumeAfterSeek.current ||= !audio.paused;
                            audio.pause();
                          }}
                          onLostPointerCapture={finishScrub}
                          onChange={(event) => {
                            const position = event.currentTarget.valueAsNumber;
                            if (scrubPosition.current === null) seek(position);
                            else {
                              scrubPosition.current = position;
                              setTime(position);
                            }
                          }}
                          className="ipod-seek disabled:invisible"
                        />
                      </div>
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
            <button type="button" onClick={shuffle} disabled={empty} aria-label="Shuffle and play" className="absolute bottom-1.5 left-1/2 grid h-6 w-9 -translate-x-1/2 place-items-center rounded-full text-[#111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164880]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h2c5 0 7 12 12 12h4m-4-4 4 4-4 4M3 18h2c1.5 0 2.8-1.1 4-2.8m5-6.4C15.2 7.1 16.5 6 18 6h3m-4-4 4 4-4 4" />
              </svg>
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
            >
              <PlayPause playing={screen === "now" && playing} />
            </button>
          </div>
        </div>
      )}
    </div>
      {playing && track?.effect && effectActive && (
        <div aria-hidden="true" className={`ipod-${track.effect}`} onAnimationEnd={finishEffect}>
          {track.effect === "comic-glitch" && (
            <svg width="0" height="0">
              <filter id="ipod-color-split" colorInterpolationFilters="sRGB">
                <feOffset in="SourceGraphic" dx="6" dy="-2" result="shifted" />
                <feColorMatrix in="shifted" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
                <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cyan" />
                <feBlend in="red" in2="cyan" mode="screen" />
              </filter>
            </svg>
          )}
        </div>
      )}
    </MusicContext.Provider>
  );
}
