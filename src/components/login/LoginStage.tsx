"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";
import { wipeTo } from "@/components/common/PageWipe";
import { FILM_GRAIN } from "@/components/login/textures";
import { ApiError } from "@/lib/api";
import {
  mobileError,
  normaliseMobile,
  resolveAuthSession,
  saveProfile,
  signInWithGoogle,
  signOutPortal,
  usernameError,
} from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";

// ── Layout ─────────────────────────────────────────────────────────────
// The scene is a fixed 1080×640 board, scaled to fit the space.
const BOARD_W = 1080;
const BOARD_H = 640;

// The turntable photo (tonearm painted out) and where things sit on it,
// in the photo's own pixels.
const PHOTO = { src: "/login/turntable.webp", w: 556, h: 460 }; // file is 2× for sharp screens
const K = 1.1; // photo → board scale
const DECK = { x: 40, y: 78 };
const toBoard = (px: number, py: number) => ({ x: DECK.x + px * K, y: DECK.y + py * K });

const CENTER = toBoard(221, 239); // spindle
const RECORD_R = 201; // covers the slipmat, leaves the strobe rim showing
const LABEL_R = 66;
const PIVOT = toBoard(467, 132); // tonearm pivot
// Stylus position relative to the pivot with the arm at rest, in board px.
const TIP = { x: -33, y: 276 };

/** Angle (deg, clockwise) that puts the stylus on the lead-in groove. */
const DROP_ANGLE = (() => {
  const target = RECORD_R * 0.9;
  let best = 0;
  let bestErr = Infinity;
  for (let a = 0; a <= 60; a += 0.1) {
    const r = (a * Math.PI) / 180;
    const x = PIVOT.x + TIP.x * Math.cos(r) - TIP.y * Math.sin(r);
    const y = PIVOT.y + TIP.x * Math.sin(r) + TIP.y * Math.cos(r);
    const err = Math.abs(Math.hypot(x - CENTER.x, y - CENTER.y) - target);
    if (err < bestErr) {
      bestErr = err;
      best = a;
    }
  }
  return best;
})();

type Phase =
  | "idle" // needle up, waiting
  | "reading" // needle down, record spinning, verifying
  | "rejected" // email not on the list: scratch
  | "welcome" // returning user
  | "sleeve" // first login: fill in the sleeve
  | "saving"
  | "done";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const INK = "#111111";
const PINK = "#F0388F";
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const MARKER: CSSProperties = { fontFamily: "var(--font-marker-hand)" };
const DISPLAY: CSSProperties = {
  fontFamily: "var(--font-bricolage)",
  fontWeight: 800,
  fontVariationSettings: '"wdth" 75',
};

// ── Sound ──────────────────────────────────────────────────────────────
// No music file: the waves follow a built-in 90 bpm pulse. The only sound
// is a synthesised record scratch when the email isn't on the list.
function useTurntableAudio() {
  const ctxRef = useRef<AudioContext | null>(null);
  // Kept for the Waves API; nothing feeds them without a track.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  /** Unlock audio inside the needle-drop gesture so the scratch can play later. */
  const play = useCallback(async () => {
    ctxRef.current ??= new AudioContext();
    await ctxRef.current.resume();
  }, []);

  const fadeOut = useCallback(async () => {}, []);

  /** Record scratch: a noise burst swept through a band-pass. */
  const scratch = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 6;
    const t = ctx.currentTime;
    band.frequency.setValueAtTime(400, t);
    band.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
    band.frequency.exponentialRampToValueAtTime(300, t + 0.3);
    band.frequency.exponentialRampToValueAtTime(1800, t + 0.42);
    const gain = ctx.createGain();
    gain.gain.value = 0.6;
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start();
  }, []);

  useEffect(() => () => void ctxRef.current?.close(), []);

  return { play, fadeOut, scratch, analyserRef, audioRef };
}

// ── Waves ──────────────────────────────────────────────────────────────
/**
 * A circular waveform hugging the record plus rings that ripple out on
 * each beat, drawn on a canvas over the board.
 */
function Waves({
  active,
  glitch,
  analyserRef,
  audioRef,
}: {
  active: boolean;
  glitch: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  audioRef: RefObject<HTMLAudioElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ active, glitch });
  useEffect(() => {
    stateRef.current = { active, glitch };
  }, [active, glitch]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_W * dpr;
    canvas.height = BOARD_H * dpr;
    g.scale(dpr, dpr);

    const time = new Uint8Array(1024);
    const freq = new Uint8Array(512);
    const rings: { r: number; a: number; w: number; pink: boolean }[] = [];
    let energy = 0;
    let avgBass = 0;
    let lastBeat = 0;
    let presence = 0;
    let beats = 0;
    let raf = 0;

    const frame = (now: number) => {
      const { active: on, glitch: bad } = stateRef.current;
      presence += ((on || bad ? 1 : 0) - presence) * 0.06;

      const analyser = analyserRef.current;
      const playing = !!audioRef.current && !audioRef.current.paused;
      let bass = 0;
      let level = 0;
      if (analyser && playing) {
        analyser.getByteFrequencyData(freq);
        analyser.getByteTimeDomainData(time);
        for (let i = 1; i < 10; i++) bass += freq[i];
        bass /= 9 * 255;
        for (let i = 0; i < 200; i++) level += freq[i];
        level /= 200 * 255;
      } else {
        // Fake 90 bpm pulse when there's no audio.
        const beat = (now / (60000 / 90)) % 1;
        bass = Math.exp(-beat * 6) * 0.9;
        level = 0.35 + bass * 0.4;
        for (let i = 0; i < time.length; i++) {
          time[i] =
            128 +
            Math.sin(i * 0.11 + now * 0.004) * 40 * level +
            Math.sin(i * 0.43 - now * 0.007) * 18 * bass;
        }
      }
      energy += (level - energy) * 0.2;
      avgBass += (bass - avgBass) * 0.05;

      // A beat: bass jumps clearly above its running average.
      if (on && !reduce && bass > avgBass * 1.18 + 0.04 && now - lastBeat > 260) {
        lastBeat = now;
        beats += 1;
        rings.push({ r: RECORD_R + 30, a: 0.55, w: 1.5 + bass * 3, pink: beats % 3 === 0 });
      }

      g.clearRect(0, 0, BOARD_W, BOARD_H);
      if (presence > 0.01) {
        for (let i = rings.length - 1; i >= 0; i--) {
          const ring = rings[i];
          ring.r += 2.4 + energy * 3;
          ring.a *= 0.975;
          if (ring.a < 0.02 || ring.r > 900) {
            rings.splice(i, 1);
            continue;
          }
          g.beginPath();
          g.arc(CENTER.x, CENTER.y, ring.r, 0, Math.PI * 2);
          g.strokeStyle = ring.pink
            ? `rgba(240,56,143,${ring.a * presence})`
            : `rgba(17,17,17,${ring.a * 0.6 * presence})`;
          g.lineWidth = ring.w;
          g.stroke();
        }

        // Circular waveform just outside the platter rim.
        const base = RECORD_R + 30;
        const draw = (offset: number, color: string) => {
          g.beginPath();
          const n = 180;
          for (let i = 0; i <= n; i++) {
            const t = i / n;
            const v = (time[Math.floor(t * (time.length - 1))] - 128) / 128;
            const amp = (bad ? 26 : 16) * (0.4 + energy * 1.6);
            const ang = t * Math.PI * 2 - Math.PI / 2;
            const r = base + v * amp + (bad ? (Math.random() - 0.5) * 10 : 0);
            const x = CENTER.x + offset + Math.cos(ang) * r;
            const y = CENTER.y + Math.sin(ang) * r;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.strokeStyle = color;
          g.lineWidth = 2;
          g.stroke();
        };
        g.globalAlpha = presence;
        if (bad) {
          draw(-4, "rgba(255,50,160,0.8)");
          draw(4, "rgba(40,220,255,0.8)");
        } else {
          draw(0, "rgba(17,17,17,0.75)");
        }
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [analyserRef, audioRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: BOARD_W, height: BOARD_H, zIndex: 30 }}
    />
  );
}

// ── Record ─────────────────────────────────────────────────────────────
const LABEL_PCT = (LABEL_R / RECORD_R) * 100;
const OFF_LABEL = `radial-gradient(circle closest-side, transparent ${LABEL_PCT}%, #000 ${LABEL_PCT + 1}%)`;

function VinylRecord({ spinning, glitch, name }: { spinning: boolean; glitch: boolean; name: string }) {
  return (
    <div
      className={`absolute rounded-full ${glitch ? "tt-glitch" : ""}`}
      style={{
        left: CENTER.x - RECORD_R,
        top: CENTER.y - RECORD_R,
        width: RECORD_R * 2,
        height: RECORD_R * 2,
        boxShadow: "0 2px 3px rgba(0,0,0,0.45), 0 10px 18px rgba(0,0,0,0.25)",
        filter: glitch ? undefined : "blur(0.35px) contrast(0.92)",
      }}
    >
      {/* Spinning part: grooves and the centre label. */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          animation: "tt-spin 1.8s linear infinite",
          animationPlayState: spinning ? "running" : "paused",
          background: "#0d0d0e",
          backgroundImage:
            "repeating-radial-gradient(circle closest-side, #0d0d0e 0 1.6px, #1b1b1d 1.6px 2.2px, #0d0d0e 2.2px 3px)",
        }}
      >
        {[0.52, 0.64, 0.76, 0.88].map((r) => (
          <div
            key={r}
            className="absolute rounded-full"
            style={{ inset: `${(1 - r) * 50}%`, boxShadow: "0 0 0 1.5px #050505, 0 0 0 2.5px rgba(255,255,255,0.05)" }}
          />
        ))}
        <div className="absolute inset-0 rounded-full" style={{ boxShadow: "inset 0 0 0 2px #2a2a2c, inset 0 0 0 4px #0a0a0a" }} />
        {/* Centre label */}
        <div
          className="absolute overflow-hidden rounded-full"
          style={{
            left: RECORD_R - LABEL_R,
            top: RECORD_R - LABEL_R,
            width: LABEL_R * 2,
            height: LABEL_R * 2,
            background: "radial-gradient(circle at 40% 35%, #f6f1e6, #e8e0cf)",
          }}
        >
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: FILM_GRAIN, mixBlendMode: "multiply" }} />
          <div className="absolute inset-[6px] rounded-full" style={{ boxShadow: `inset 0 0 0 1px ${INK}` }} />
          <span className="absolute inset-x-0 top-[30px] text-center text-[26px] leading-none" style={{ ...DISPLAY, color: INK }}>
            ENROLL
          </span>
          <span className="absolute inset-x-0 bottom-[26px] text-center text-[14px]" style={{ ...MARKER, color: PINK }}>
            {name || "side a"}
          </span>
        </div>
      </div>

      {/* Fixed sheen: light doesn't turn with the record. */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          backgroundImage:
            "conic-gradient(from 0deg, rgba(255,255,255,0) 0deg 25deg, rgba(255,255,255,0.16) 40deg, rgba(255,255,255,0) 58deg 205deg, rgba(255,255,255,0.12) 220deg, rgba(255,255,255,0) 238deg)",
          WebkitMaskImage: OFF_LABEL,
          maskImage: OFF_LABEL,
        }}
      />
      {/* Spindle */}
      <div
        className="absolute rounded-full"
        style={{
          left: RECORD_R - 5,
          top: RECORD_R - 5,
          width: 10,
          height: 10,
          background: "radial-gradient(circle at 35% 30%, #ffffff, #9a9ea6 60%, #5d6168)",
          boxShadow: "0 1px 2px rgba(0,0,0,0.6)",
        }}
      />
    </div>
  );
}

// ── Tonearm ────────────────────────────────────────────────────────────
const HEAD = { x: TIP.x + 6, y: TIP.y - 20 };
// Where the hint arrow stops: just below-right of the resting headshell.
const ARROW_END = { x: PIVOT.x + HEAD.x + 12, y: PIVOT.y + HEAD.y + 34 };
const TUBE = `M0 0 L-1 44 C 2 90, 14 120, 14 168 C 14 205, 4 222, -12 240 L ${HEAD.x} ${HEAD.y}`;

function Tonearm({
  angle,
  dragging,
  canDrop,
  skip,
  onActivate,
  onPointerDown,
}: {
  angle: number;
  dragging: boolean;
  canDrop: boolean;
  skip: boolean;
  onActivate: () => void;
  onPointerDown: (e: ReactPointerEvent) => void;
}) {
  return (
    <div
      className={`absolute ${skip ? "tt-skip" : ""}`}
      style={{
        left: PIVOT.x,
        top: PIVOT.y,
        width: 0,
        height: 0,
        zIndex: 20,
        transform: `rotate(${angle}deg)`,
        transition: dragging ? "none" : "transform 0.9s cubic-bezier(0.45, 0, 0.25, 1)",
      }}
    >
      <svg
        width={120}
        height={340}
        viewBox="-60 -30 120 340"
        className="absolute"
        style={{ left: -60, top: -30, overflow: "visible", filter: "blur(0.35px) drop-shadow(6px 9px 4px rgba(0,0,0,0.35))" }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tt-tube" x1="0" x2="1">
            <stop offset="0" stopColor="#7d8189" />
            <stop offset="0.45" stopColor="#f5f6f8" />
            <stop offset="0.75" stopColor="#a6aab2" />
            <stop offset="1" stopColor="#6d7178" />
          </linearGradient>
        </defs>
        <path d={TUBE} fill="none" stroke="#4d5057" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <path d={TUBE} fill="none" stroke="url(#tt-tube)" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
        {/* Headshell + cartridge */}
        <g transform={`translate(${HEAD.x} ${HEAD.y}) rotate(28)`}>
          <rect x={-11} y={-4} width={22} height={34} rx={3} fill="#1b1b1e" stroke="#3b3c41" className={canDrop && angle === 0 ? "tt-head" : undefined} />
          <rect x={-7} y={18} width={14} height={14} rx={2} fill="#2c2d31" />
          <rect x={-1} y={30} width={2} height={5} fill="#c9ccd2" />
          <path d="M10 2 L26 -6" stroke="#b9bdc4" strokeWidth={3} strokeLinecap="round" />
        </g>
        <circle r={11} fill="url(#tt-tube)" stroke="#4d5057" strokeWidth={1.5} />
        <circle r={3.5} fill="#2b2d31" />
      </svg>

      {/* Grab handle on the headshell */}
      <button
        type="button"
        aria-label="Drop the needle to sign in with Google"
        disabled={!canDrop}
        onClick={(event) => { if (event.detail === 0) onActivate(); }}
        onPointerDown={onPointerDown}
        className="absolute rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          left: HEAD.x - 32,
          top: HEAD.y - 30,
          width: 64,
          height: 72,
          cursor: canDrop ? (dragging ? "grabbing" : "grab") : "default",
          touchAction: "none",
          outlineColor: PINK,
        }}
      />
    </div>
  );
}

// ── Sleeve ─────────────────────────────────────────────────────────────
interface SleeveProps {
  open: boolean;
  busy: boolean;
  username: string;
  mobile: string;
  errors: { username?: string; mobile?: string; form?: string };
  onUsername: (v: string) => void;
  onMobile: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
}

function Sleeve({ open, busy, username, mobile, errors, onUsername, onMobile, onSubmit }: SleeveProps) {
  const field =
    "w-full border-b-2 bg-transparent pb-[2px] text-[24px] tracking-normal placeholder:text-black/25 focus:outline-none";
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-hidden={!open}
      className="tt-sleeve absolute"
      style={{
        left: 690,
        top: 168,
        width: 350,
        height: 350,
        zIndex: 35,
        transform: open ? "translateX(0) rotate(2deg)" : "translateX(-280px) rotate(0deg)",
        opacity: open ? 1 : 0,
        pointerEvents: open ? "auto" : "none",
        transition: "transform 0.8s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.4s",
      }}
    >
      {/* Card stock with ring wear and grain */}
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(160deg, #f4efe4, #e9e1d0)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7), 0 18px 32px rgba(0,0,0,0.22), 0 3px 6px rgba(0,0,0,0.15)",
        }}
      >
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: FILM_GRAIN, mixBlendMode: "multiply" }} />
        <div
          className="absolute rounded-full"
          style={{ inset: 14, boxShadow: "inset 0 0 0 10px rgba(120,100,70,0.07), inset 0 0 0 11px rgba(120,100,70,0.1)" }}
        />
        <div className="absolute inset-y-0 left-0 w-[6px]" style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.12), rgba(0,0,0,0))" }} />
      </div>

      <div className="relative flex h-full flex-col p-7" style={{ color: INK }}>
        <div className="flex items-baseline justify-between text-[10px] tracking-[0.3em]" style={{ fontFamily: MONO }}>
          <span>SIDE A</span>
          <span>FIRST PRESSING</span>
        </div>
        <h2 className="mt-1 text-[54px] leading-[0.9]" style={DISPLAY}>
          ENROLL &apos;27
        </h2>
        <p className="mt-1 -rotate-2 text-[16px]" style={{ ...MARKER, color: PINK }}>
          Add your details to continue
        </p>

        <div className="mt-4 flex flex-col" style={{ fontFamily: MONO }}>
          <label className="flex items-end gap-3 text-[11px] tracking-[0.2em]">
            <span className="pb-[6px]">01</span>
            <span className="flex flex-1 flex-col">
              <span>USERNAME</span>
              <input
                value={username}
                onChange={(e) => onUsername(e.target.value)}
                maxLength={20}
                placeholder="pick one"
                tabIndex={open ? 0 : -1}
                aria-invalid={!!errors.username}
                className={field}
                style={{ ...MARKER, borderColor: INK }}
              />
            </span>
          </label>
          <span className="h-5 pl-8 text-[12px]" style={{ ...MARKER, color: "#d4145a" }}>
            {errors.username}
          </span>
          <label className="flex items-end gap-3 text-[11px] tracking-[0.2em]">
            <span className="pb-[6px]">02</span>
            <span className="flex flex-1 flex-col">
              <span>MOBILE</span>
              <input
                value={mobile}
                onChange={(e) => onMobile(e.target.value)}
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={14}
                placeholder="98765 43210"
                tabIndex={open ? 0 : -1}
                aria-invalid={!!errors.mobile}
                className={field}
                style={{ ...MARKER, borderColor: INK }}
              />
            </span>
          </label>
          <span className="h-5 pl-8 text-[12px]" style={{ ...MARKER, color: "#d4145a" }}>
            {errors.mobile}
          </span>
        </div>

        <div className="mt-auto flex flex-col gap-1.5">
          {errors.form && (
            <span className="text-[12px]" style={{ ...MARKER, color: "#d4145a" }}>
              {errors.form}
            </span>
          )}
          <button
            type="submit"
            disabled={busy}
            tabIndex={open ? 0 : -1}
            className="flex cursor-pointer items-center justify-center gap-2 self-start rounded-full px-6 py-2.5 text-[12px] font-bold tracking-[0.25em] text-white active:translate-y-[1px] disabled:opacity-60"
            style={{ background: INK, fontFamily: MONO }}
          >
            {busy ? "SAVING…" : "▶ SAVE & CONTINUE"}
          </button>
        </div>
      </div>
    </form>
  );
}

// ── Stage ──────────────────────────────────────────────────────────────
const PHOTO_MASK =
  "linear-gradient(90deg, transparent, #000 1.5%, #000 98.5%, transparent), linear-gradient(transparent, #000 2%, #000 98%, transparent)";

export function LoginStage() {
  const boxRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const aliveRef = useRef(true);
  const [scale, setScale] = useState(1);

  const [phase, setPhase] = useState<Phase>("idle");
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [skip, setSkip] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [name, setName] = useState("");
  const [rejectReason, setRejectReason] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [alreadySignedIn, setAlreadySignedIn] = useState(false);

  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [errors, setErrors] = useState<{ username?: string; mobile?: string; form?: string }>({});

  const audio = useTurntableAudio();

  useEffect(() => {
    aliveRef.current = true;
    void resolveAuthSession()
      .then((session) => {
        if (!aliveRef.current) return;
        if (session.status === "registered") {
          setName(session.user.username ?? session.user.email);
          setAngle(DROP_ANGLE);
          setAlreadySignedIn(true);
          setPhase("welcome");
        } else if (session.status === "registration_required") {
          setAngle(DROP_ANGLE);
          setPhase("sleeve");
        }
      })
      .catch(() => {
        // Ignore silent session check failures on initial load.
      });
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      setScale(Math.min(width / BOARD_W, height / BOARD_H, 1.25));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const canDrop = phase === "idle" || phase === "rejected";
  const spinning = phase !== "idle";

  const drop = async () => {
    setRejectReason(null);
    setAuthError(null);
    setAlreadySignedIn(false);
    setAngle(DROP_ANGLE);
    setPhase("reading");
    void audio.play();

    // Trigger Firebase popup immediately inside the user gesture before awaiting animation delays.
    const authPromise = signInWithGoogle();

    try {
      const [result] = await Promise.all([authPromise, wait(2200)]);
      if (!aliveRef.current) return;

      if (result.status === "not_listed") {
        audio.scratch();
        setRejectReason(result.reason ?? null);
        setSkip(true);
        setGlitch(true);
        setPhase("rejected");
        await wait(500);
        if (!aliveRef.current) return;
        setSkip(false);
        setAngle(0);
        await wait(500);
        if (!aliveRef.current) return;
        setGlitch(false);
        return;
      }

      if (result.status === "registered") {
        setName(result.user.username ?? result.user.email);
        setPhase("welcome");
        await wait(2400);
        await audio.fadeOut();
        if (!aliveRef.current) return;
        wipeTo(ROUTES.DOMAINS);
        return;
      }

      setPhase("sleeve");
    } catch (err) {
      if (!aliveRef.current) return;
      setAngle(0);
      setPhase("idle");
      const code = (err as { code?: string } | null)?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setAuthError("Sign-in popup closed. Drop the needle to try again.");
      } else if (err instanceof ApiError) {
        setAuthError(err.detail ?? err.message);
      } else if (err instanceof Error) {
        setAuthError(err.message);
      } else {
        setAuthError("Could not complete Google sign-in.");
      }
    }
  };

  // Drag the arm across and let go past halfway to drop it, or just click it.
  const onArmDown = (e: ReactPointerEvent) => {
    if (!canDrop) return;
    e.preventDefault();
    const board = boardRef.current;
    if (!board) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;
    let current = 0;
    setDragging(true);

    const rest = Math.atan2(TIP.y, TIP.x);
    const toAngle = (cx: number, cy: number) => {
      const rect = board.getBoundingClientRect();
      const x = (cx - rect.left) / scale - PIVOT.x;
      const y = (cy - rect.top) / scale - PIVOT.y;
      const deg = ((Math.atan2(y, x) - rest) * 180) / Math.PI;
      return Math.max(0, Math.min(DROP_ANGLE, deg));
    };

    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) moved = true;
      current = toAngle(ev.clientX, ev.clientY);
      setAngle(current);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
      if (!moved || current > DROP_ANGLE * 0.55) void drop();
      else setAngle(0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const press = async (event: FormEvent) => {
    event.preventDefault();
    const next = {
      username: usernameError(username) ?? undefined,
      mobile: mobileError(mobile) ?? undefined,
    };
    setErrors(next);
    if (next.username || next.mobile) return;
    setPhase("saving");

    const cleanUsername = username.trim().toLowerCase();
    try {
      await Promise.all([
        saveProfile({ username: cleanUsername, mobile: normaliseMobile(mobile) }),
        wait(1200),
      ]);
      if (!aliveRef.current) return;
      setName(cleanUsername);
      setPhase("done");
      await wait(1800);
      await audio.fadeOut();
      if (!aliveRef.current) return;
      wipeTo(ROUTES.DOMAINS);
    } catch (err) {
      if (!aliveRef.current) return;
      setPhase("sleeve");
      if (err instanceof ApiError) {
        if (err.status === 409 && err.detail === "username_taken") {
          setErrors({ username: "username already taken" });
          return;
        }
        if (err.status === 409 && err.detail === "already_registered") {
          setName(cleanUsername);
          setPhase("done");
          await wait(1400);
          if (!aliveRef.current) return;
          wipeTo(ROUTES.DOMAINS);
          return;
        }
        setErrors({ form: err.detail ?? err.message });
        return;
      }
      setErrors({ form: err instanceof Error ? err.message : "Could not save profile." });
    }
  };

  return (
    <section
      aria-label="Log in"
      className="relative flex flex-1 overflow-hidden"
      style={{
        minHeight: "calc(100dvh - 72px)",
        background: "radial-gradient(ellipse at 35% 45%, #fbfbfc 0%, #ececef 55%, #dcdce0 100%)",
      }}
    >
      <style>{`
        @media (max-width: 767px) {
          .tt-sleeve {
            left: 50% !important;
            top: 50% !important;
            translate: -50% -50%;
            scale: min(2.75, calc(0.94 / var(--deck-scale)));
          }
        }
        @keyframes tt-spin { to { transform: rotate(360deg); } }
        @keyframes tt-shake { 0%,100% { translate: 0 0 } 25% { translate: -6px 2px } 50% { translate: 5px -3px } 75% { translate: -3px 2px } }
        @keyframes tt-glow { 0%,100% { fill: #1b1b1e } 50% { fill: #3d3f45 } }
        .tt-head { animation: tt-glow 4s ease-in-out infinite; }
        @keyframes tt-hint { 0%,100% { transform: translate(0,0) } 50% { transform: translate(-4px,2px) } }
        .tt-skip { animation: tt-shake .08s steps(2) 6; }
        .tt-glitch { animation: tt-shake .1s steps(2) 6; filter: drop-shadow(-6px 0 0 rgba(255,50,160,.7)) drop-shadow(6px 0 0 rgba(40,220,255,.7)); }
        @media (prefers-reduced-motion: reduce) {
          .tt-skip, .tt-glitch { animation: none !important; }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.25]"
        style={{ backgroundImage: FILM_GRAIN, mixBlendMode: "multiply" }}
      />

      {canDrop && !dragging && (
        <button type="button" onClick={drop} className="absolute top-[calc(50%+32vw)] left-1/2 z-10 flex min-h-11 -translate-x-1/2 -rotate-2 items-center gap-2 whitespace-nowrap font-marker text-lg underline underline-offset-4 md:hidden">
          Sign in with Google <span aria-hidden="true">↗</span>
        </button>
      )}
      <div ref={boxRef} className="absolute inset-0 flex items-center justify-center p-4">
        <div
          ref={boardRef}
          className="relative shrink-0"
          style={{ width: BOARD_W, height: BOARD_H, transform: `scale(${scale})`, "--deck-scale": scale } as CSSProperties}
        >
          <div className="absolute" style={{ left: 690, top: 40, width: 360, color: INK }}>
            <span className="text-[20px] -rotate-2 inline-block" style={{ ...MARKER, color: PINK }}>
              enrollments &apos;27
            </span>
            <h1 className="text-[104px] leading-[0.85]" style={DISPLAY}>
              LOG IN
            </h1>
          </div>

          <div aria-live="polite" className="absolute" style={{ left: 692, top: 190, width: 340, color: INK }}>
            {phase === "idle" && (
              <div>
                <p className="max-w-[300px] text-[14px] leading-relaxed" style={{ fontFamily: MONO }}>
                  Use the needle to sign in with Google.
                </p>
                {authError && (
                  <p className="mt-2 max-w-[300px] text-[13px] leading-relaxed" style={{ ...MARKER, color: "#d4145a" }}>
                    {authError}
                  </p>
                )}
              </div>
            )}
            {phase === "reading" && (
              <p className="text-[13px] tracking-[0.2em]" style={{ fontFamily: MONO }}>
                READING… CHECKING THE LIST
              </p>
            )}
            {phase === "rejected" && (
              <div>
                <p className="text-[34px] leading-tight" style={{ ...MARKER, color: PINK }}>
                  scratch! not on the list
                </p>
                <p className="mt-2 max-w-[300px] text-[14px] leading-relaxed" style={{ fontFamily: MONO }}>
                  {rejectReason ??
                    "That Google account isn't on the enrollment list. Drop the needle again with the email you enrolled with."}
                </p>
              </div>
            )}
            {phase === "welcome" && (
              <div>
                <p className="text-[36px] leading-tight" style={MARKER}>
                  welcome back, {name} ♪
                </p>
                {alreadySignedIn && (
                  <div className="mt-4 flex flex-wrap items-center gap-3" style={{ fontFamily: MONO }}>
                    <button
                      type="button"
                      onClick={() => wipeTo(ROUTES.DOMAINS)}
                      className="cursor-pointer rounded-full bg-[#111111] px-4 py-2 text-[11px] font-bold tracking-[0.2em] text-white"
                    >
                      DOMAINS →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void signOutPortal().then(() => {
                          if (!aliveRef.current) return;
                          setAlreadySignedIn(false);
                          setName("");
                          setAngle(0);
                          setPhase("idle");
                        });
                      }}
                      className="cursor-pointer text-[11px] underline underline-offset-4"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            )}
            {phase === "done" && (
              <p className="text-[36px] leading-tight" style={MARKER}>
                pressed. you&apos;re in, {name} ♪
              </p>
            )}
          </div>

          <Sleeve
            open={phase === "sleeve" || phase === "saving"}
            busy={phase === "saving"}
            username={username}
            mobile={mobile}
            errors={errors}
            onUsername={setUsername}
            onMobile={setMobile}
            onSubmit={press}
          />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PHOTO.src}
            alt=""
            draggable={false}
            className="absolute select-none"
            style={{
              left: DECK.x,
              top: DECK.y,
              width: PHOTO.w * K,
              height: PHOTO.h * K,
              zIndex: 12,
              filter: "drop-shadow(0 26px 30px rgba(0,0,0,0.22))",
              WebkitMaskImage: PHOTO_MASK,
              WebkitMaskComposite: "source-in",
              maskImage: PHOTO_MASK,
              maskComposite: "intersect",
            }}
          />
          <div className="absolute inset-0" style={{ zIndex: 14, pointerEvents: "none" }}>
            <VinylRecord spinning={spinning} glitch={glitch} name={name} />
          </div>
          <Tonearm angle={angle} dragging={dragging} canDrop={canDrop} skip={skip} onActivate={drop} onPointerDown={onArmDown} />

          {/* Hand-written hint: arrow from the note to the headshell */}
          {phase === "idle" && !dragging && (
            <div className="pointer-events-none absolute inset-0" style={{ zIndex: 25, animation: "tt-hint 1.6s ease-in-out infinite" }}>
              <svg width={BOARD_W} height={BOARD_H} className="absolute left-0 top-0" aria-hidden="true">
                <defs>
                  {/* Rough marker edge, same trick as the Domains doodles */}
                  <filter id="tt-marker" x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="2.2" />
                  </filter>
                </defs>
                {/* Loops under the pitch slider so it never crosses it */}
                {[
                  { stroke: "#ececef", width: 9 },
                  { stroke: PINK, width: 3.5 },
                ].map((s, i) => (
                  <g key={i} filter={i ? "url(#tt-marker)" : undefined} fill="none" stroke={s.stroke} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round">
                    <path d={`M 684 478 C 676 560, 640 600, 590 596 C 556 593, ${ARROW_END.x + 18} ${ARROW_END.y + 46}, ${ARROW_END.x} ${ARROW_END.y}`} />
                    <path d={`M ${ARROW_END.x - 2} ${ARROW_END.y + 18} L ${ARROW_END.x} ${ARROW_END.y} L ${ARROW_END.x + 16} ${ARROW_END.y + 9}`} />
                  </g>
                ))}
              </svg>
              <span className="absolute text-[24px]" style={{ ...MARKER, left: 680, top: 438, color: PINK }}>
                <span className="pointer-coarse:hidden">click or drag the needle</span>
                <span className="hidden pointer-coarse:inline">tap or drag the needle</span>
              </span>
            </div>
          )}

          <Waves
            active={spinning && phase !== "rejected"}
            glitch={glitch}
            analyserRef={audio.analyserRef}
            audioRef={audio.audioRef}
          />
        </div>
      </div>
    </section>
  );
}
