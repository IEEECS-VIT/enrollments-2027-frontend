"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GoogleGIcon } from "@/components/common";
import { CdDisc } from "@/components/login/CdDisc";
import type { DiscLook } from "@/components/login/CdDisc";
import { ALUMINIUM, BRUSHED, FILM_GRAIN, SPUN_METAL } from "@/components/login/textures";
import {
  mobileError,
  normaliseMobile,
  saveProfile,
  signInWithGoogle,
  usernameError,
} from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";

// The scene is laid out on a fixed 1080×640 board and scaled to fit.
const BOARD_W = 1080;
const BOARD_H = 640;

// Jewel case and deck placement on the board.
const CASE = { x: 50, y: 140, size: 410 };
const DECK = { x: 540, y: 96, w: 510, h: 470 };
const PLATTER = { cx: 205, cy: 212, size: 372 }; // relative to the deck
const PIVOT = { x: 450, y: 74 }; // tonearm pivot, relative to the deck

// Where the loose disc sits: centre x, centre y, size.
const SPOTS = {
  case: { x: CASE.x + CASE.size / 2, y: CASE.y + CASE.size / 2, size: 352 },
  deck: { x: DECK.x + PLATTER.cx, y: DECK.y + PLATTER.cy, size: 336 },
  desk: { x: 540, y: 318, size: 392 },
} as const;

type Phase =
  | "closed" // case shut
  | "open" // case open, disc waiting with its Google sticker
  | "toDeck" // disc travelling to the platter
  | "reading" // tonearm down, verifying
  | "rejected" // email not on the list
  | "welcome" // returning user
  | "label" // first login: username + mobile on the disc
  | "burning"
  | "done";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const MARKER: CSSProperties = { fontFamily: "var(--font-marker-hand)" };
const ENGRAVED: CSSProperties = {
  fontFamily: MONO,
  letterSpacing: "0.18em",
  color: "#4d525b",
  textShadow: "0 1px 0 rgba(255,255,255,0.7)",
};

const CHROME_TEXT: CSSProperties = {
  backgroundImage:
    "linear-gradient(180deg, #ffffff 0%, #e4e8f0 40%, #6f7686 52%, #cfd5e0 62%, #ffffff 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  fontFamily: "var(--font-bricolage)",
  fontWeight: 800,
  fontVariationSettings: '"wdth" 75',
  filter: "drop-shadow(0 0 22px rgba(170,140,255,0.35))",
};

function Glint({ size, style }: { size: number; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} style={style} aria-hidden="true">
      <path d="M10 0 C10.6 8 12 9.4 20 10 C12 10.6 10.6 12 10 20 C9.4 12 8 10.6 0 10 C8 9.4 9.4 8 10 0Z" fill="#fff" />
    </svg>
  );
}

const GLINTS = [
  { x: 7, y: 22, s: 14, d: 0 },
  { x: 44, y: 9, s: 10, d: 1.1 },
  { x: 49, y: 86, s: 12, d: 2.1 },
  { x: 93, y: 10, s: 16, d: 0.5 },
  { x: 96, y: 78, s: 10, d: 1.7 },
];

/** Top-down clear jewel case with a black tray, like a product shot. */
function JewelCase({ shut, onOpen, dim }: { shut: boolean; onOpen: () => void; dim: boolean }) {
  return (
    <div
      className="absolute transition-[opacity,filter] duration-500"
      style={{
        left: CASE.x,
        top: CASE.y,
        width: CASE.size,
        height: CASE.size,
        opacity: dim ? 0.2 : 1,
        filter: dim ? "blur(2px)" : undefined,
      }}
    >
      {/* Black tray */}
      <div
        className="absolute inset-0 rounded-[18px]"
        style={{
          background: "radial-gradient(circle at 45% 40%, #1a1a1e, #050506 75%)",
          boxShadow: "0 30px 60px rgba(0,0,0,0.65)",
        }}
      >
        <div className="absolute inset-0 rounded-[18px] opacity-[0.18]" style={{ backgroundImage: FILM_GRAIN, mixBlendMode: "screen" }} />
        {/* Hub with four holes */}
        <div
          className="absolute rounded-full"
          style={{
            left: "50%",
            top: "50%",
            width: 128,
            height: 128,
            transform: "translate(-50%,-50%)",
            background: "radial-gradient(circle, #0b0b0d 30%, #19191c 31%, #111113 60%)",
            boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.22), 0 0 0 10px rgba(255,255,255,0.025)",
          }}
        >
          {[45, 135, 225, 315].map((a) => (
            <span
              key={a}
              className="absolute h-[13px] w-[13px] rounded-full bg-black"
              style={{
                left: `calc(50% + ${Math.cos((a * Math.PI) / 180) * 36}px - 6.5px)`,
                top: `calc(50% + ${Math.sin((a * Math.PI) / 180) * 36}px - 6.5px)`,
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            />
          ))}
          <span className="absolute left-1/2 top-1/2 h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" style={{ boxShadow: "0 0 0 1.5px rgba(255,255,255,0.2)" }} />
        </div>
      </div>

      {/* Clear plastic frame: bevelled edges and moulded ridges. */}
      <div
        className="pointer-events-none absolute inset-0 z-[25] rounded-[18px]"
        style={{
          boxShadow:
            "inset 0 0 0 1.5px rgba(255,255,255,0.85), inset 0 0 0 7px rgba(255,255,255,0.07), inset 0 0 0 8.5px rgba(255,255,255,0.45), inset 0 0 0 16px rgba(255,255,255,0.04), inset 0 0 0 17px rgba(255,255,255,0.25)",
        }}
      >
        <div className="absolute left-[28px] right-[90px] top-[22px] h-px bg-white/35" />
        <div className="absolute bottom-[22px] left-[120px] right-[28px] h-px bg-white/30" />
        <div className="absolute bottom-[110px] right-[22px] top-[70px] w-px bg-white/35" />
        <div className="absolute right-[30px] top-[180px] h-[60px] w-[5px] rounded-[2px] border border-white/40" />
        {/* Clip tab on the left edge */}
        <div
          className="absolute rounded-[8px]"
          style={{
            left: 6,
            top: CASE.size / 2 - 52,
            width: 54,
            height: 104,
            background: "linear-gradient(90deg, rgba(255,255,255,0.55), rgba(255,255,255,0.18))",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.8)",
            backdropFilter: "blur(1.5px)",
          }}
        >
          <div className="absolute left-[12px] top-[30px] h-[44px] w-[18px] rounded-[4px] border-2 border-white/70" />
        </div>
      </div>

      {/* Lid: clear plastic over everything until clicked. */}
      <button
        type="button"
        aria-label="Open the CD case"
        disabled={!shut}
        onClick={onOpen}
        className="cd-anim absolute inset-0 z-[30] rounded-[18px]"
        style={{
          cursor: shut ? "pointer" : "default",
          pointerEvents: shut ? "auto" : "none",
          background: "rgba(220,226,236,0.06)",
          backdropFilter: "blur(0.6px)",
          boxShadow:
            "inset 0 0 0 1.5px rgba(255,255,255,0.9), inset 0 0 0 9px rgba(255,255,255,0.05), inset 0 0 0 10px rgba(255,255,255,0.4)",
          transformOrigin: "50% 0%",
          transform: shut ? "perspective(1400px)" : "perspective(1400px) translateY(-70px) rotateX(55deg)",
          opacity: shut ? 1 : 0,
          transition: "transform 0.7s cubic-bezier(0.3, 0.9, 0.3, 1), opacity 0.5s",
        }}
      >
        <span
          className="absolute inset-0 rounded-[18px]"
          style={{
            backgroundImage:
              "linear-gradient(120deg, rgba(255,255,255,0) 22%, rgba(255,255,255,0.32) 30%, rgba(255,255,255,0) 38%, rgba(255,255,255,0) 58%, rgba(255,255,255,0.18) 62%, rgba(255,255,255,0) 66%)",
          }}
        />
      </button>
    </div>
  );
}

interface DeckProps {
  armDown: boolean;
  armSkip: boolean;
  powered: boolean;
  spinning: boolean;
  lcd: string;
  lcdTone: "amber" | "red" | "green";
  dim: boolean;
}

/** Brushed-aluminium reading deck with a platter and a tonearm. */
function Deck({ armDown, armSkip, powered, spinning, lcd, lcdTone, dim }: DeckProps) {
  const lcdColor = lcdTone === "red" ? "#ff4d5e" : lcdTone === "green" ? "#5dff9b" : "#ffb347";
  return (
    <div
      className="absolute transition-[opacity,filter] duration-500"
      style={{
        left: DECK.x,
        top: DECK.y,
        width: DECK.w,
        height: DECK.h,
        opacity: dim ? 0.2 : 1,
        filter: dim ? "blur(2px)" : undefined,
      }}
    >
      {/* Body */}
      <div
        className="absolute inset-0 overflow-hidden rounded-[30px]"
        style={{
          backgroundImage: ALUMINIUM,
          boxShadow:
            "inset 0 1.5px 0 rgba(255,255,255,0.9), inset 0 -3px 0 rgba(0,0,0,0.18), 0 2px 0 #8d9199, 0 8px 0 #2a2c30, 0 34px 60px rgba(0,0,0,0.7)",
        }}
      >
        <div className="absolute inset-0" style={{ backgroundImage: BRUSHED, backgroundSize: "600px 300px", mixBlendMode: "overlay", opacity: 0.55 }} />
        <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(115deg, rgba(255,255,255,0.35), rgba(255,255,255,0) 35%, rgba(0,0,0,0.06) 70%, rgba(255,255,255,0.12))" }} />
      </div>

      {/* Platter: spun-metal rim with strobe dots, black grooved mat. */}
      <div
        className="absolute rounded-full"
        style={{
          left: PLATTER.cx - PLATTER.size / 2,
          top: PLATTER.cy - PLATTER.size / 2,
          width: PLATTER.size,
          height: PLATTER.size,
          boxShadow: "0 3px 0 rgba(0,0,0,0.25), 0 10px 24px rgba(0,0,0,0.35)",
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            backgroundImage: `repeating-conic-gradient(#d8dbe0 0 1.5deg, #8b9098 1.5deg 3deg)`,
            animation: spinning ? "cd-spin 0.7s linear infinite" : undefined,
          }}
        />
        <div
          className="absolute rounded-full"
          style={{ inset: 9, backgroundImage: SPUN_METAL, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.35)" }}
        />
        <div
          className="absolute rounded-full"
          style={{
            inset: 16,
            background: "#121214",
            backgroundImage:
              "repeating-radial-gradient(circle, rgba(255,255,255,0) 0 5px, rgba(255,255,255,0.06) 5px 6.5px), radial-gradient(circle at 40% 35%, #2a2a2e, #0c0c0e 70%)",
            boxShadow: "inset 0 2px 6px rgba(0,0,0,0.8)",
          }}
        />
        {/* Spindle */}
        <div
          className="absolute left-1/2 top-1/2 h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ backgroundImage: SPUN_METAL, boxShadow: "0 2px 3px rgba(0,0,0,0.6)" }}
        />
      </div>

      {/* LCD */}
      <div
        className="absolute flex items-center rounded-[6px] px-3"
        style={{
          left: 120,
          top: 412,
          width: 226,
          height: 36,
          background: "linear-gradient(180deg, #0b0c0e, #17191c)",
          boxShadow: "inset 0 2px 4px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.8)",
        }}
      >
        <span
          className="truncate text-[15px] font-bold uppercase"
          style={{
            fontFamily: MONO,
            letterSpacing: "0.16em",
            color: lcdColor,
            textShadow: `0 0 8px ${lcdColor}`,
            opacity: powered ? 1 : 0.35,
          }}
        >
          {lcd}
        </span>
      </div>

      {/* Speed knob */}
      <span className="absolute left-[34px] top-[382px] text-[9px]" style={ENGRAVED}>
        33 · 45
      </span>
      <div
        className="absolute rounded-full"
        style={{
          left: 34,
          top: 398,
          width: 58,
          height: 58,
          backgroundImage: SPUN_METAL,
          boxShadow: "0 0 0 1px rgba(0,0,0,0.25), 0 4px 8px rgba(0,0,0,0.35), inset 0 1px 0 #fff",
        }}
      >
        <span className="absolute left-1/2 top-[6px] h-[14px] w-[3px] -translate-x-1/2 rounded-full bg-[#2b2d31]" />
      </div>

      {/* Red power switch */}
      <span className="absolute left-[372px] top-[382px] text-[9px]" style={ENGRAVED}>
        OFF · ON
      </span>
      <div
        className="absolute rounded-full"
        style={{
          left: 380,
          top: 404,
          width: 48,
          height: 48,
          background: "radial-gradient(circle at 40% 35%, #e9ebee, #b5bac2)",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.25), 0 3px 6px rgba(0,0,0,0.3)",
        }}
      >
        <span
          className="absolute left-1/2 top-1/2 h-[34px] w-[14px] rounded-[7px]"
          style={{
            background: "linear-gradient(90deg, #ff5a4a, #d61f1f 60%, #a31212)",
            boxShadow: "0 3px 5px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.5)",
            transform: `translate(-50%,-50%) rotate(${powered ? 40 : -40}deg)`,
            transition: "transform 0.25s cubic-bezier(0.4, 1.6, 0.5, 1)",
          }}
        />
      </div>
      <span
        className="absolute h-[7px] w-[7px] rounded-full"
        style={{
          left: 446,
          top: 424,
          background: powered ? "#ff3b3b" : "#5a2a2a",
          boxShadow: powered ? "0 0 8px #ff3b3b" : "none",
        }}
      />

      <span className="absolute left-[30px] top-[20px] text-[9px]" style={ENGRAVED}>
        DISC READER · SL-27
      </span>

      {/* Tonearm */}
      <div
        className={`cd-anim absolute ${armSkip ? "cd-arm-skip" : ""}`}
        style={{
          left: PIVOT.x,
          top: PIVOT.y,
          width: 0,
          height: 0,
          zIndex: 50,
          transform: `rotate(${armDown ? 33 : 4}deg)`,
          transition: "transform 0.9s cubic-bezier(0.45, 0, 0.25, 1)",
          filter: "drop-shadow(5px 10px 6px rgba(0,0,0,0.45))",
        }}
      >
        {/* Counterweight */}
        <div
          className="absolute rounded-[6px]"
          style={{
            left: -17,
            top: -78,
            width: 34,
            height: 44,
            background: "repeating-linear-gradient(180deg, #2a2b2f 0 3px, #3d3f44 3px 5px)",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)",
          }}
        />
        {/* Arm tube */}
        <div
          className="absolute rounded-full"
          style={{
            left: -4,
            top: -36,
            width: 8,
            height: 262,
            background: "linear-gradient(90deg, #8e939b, #f6f7f9 45%, #a7acb4 70%, #6c7178)",
          }}
        />
        {/* Headshell */}
        <div
          className="absolute rounded-[4px]"
          style={{
            left: -13,
            top: 214,
            width: 26,
            height: 40,
            background: "linear-gradient(90deg, #2c2d31, #4a4c52 50%, #222326)",
            transform: "rotate(-18deg)",
            transformOrigin: "50% 0%",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.18)",
          }}
        >
          <span className="absolute left-[18px] top-[6px] h-[3px] w-[16px] rounded-full bg-[#b9bdc4]" />
        </div>
        {/* Pivot */}
        <div
          className="absolute rounded-full"
          style={{
            left: -30,
            top: -30,
            width: 60,
            height: 60,
            backgroundImage: SPUN_METAL,
            boxShadow: "0 0 0 1px rgba(0,0,0,0.3), inset 0 0 0 9px rgba(0,0,0,0.08)",
          }}
        />
        <div className="absolute left-[-10px] top-[-10px] h-[20px] w-[20px] rounded-full bg-[#1f2023]" />
      </div>
    </div>
  );
}

export function LoginStage() {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const [phase, setPhase] = useState<Phase>("closed");
  const [look, setLook] = useState<DiscLook>("holo");
  const [scratches, setScratches] = useState(0);
  const [shake, setShake] = useState(false);
  const [armDown, setArmDown] = useState(false);
  const [armSkip, setArmSkip] = useState(false);

  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [errors, setErrors] = useState<{ username?: string; mobile?: string }>({});
  const [savedName, setSavedName] = useState("");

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

  const insert = async () => {
    if (phase !== "open") return;
    setPhase("toDeck");
    await wait(820);
    setPhase("reading");
    setArmDown(true);

    const [result] = await Promise.all([signInWithGoogle(), wait(1800)]);

    if (result.status === "not_listed") {
      setArmSkip(true);
      setShake(true);
      setLook("glitch");
      setScratches((n) => n + 1);
      setPhase("rejected");
      await wait(650);
      setArmSkip(false);
      setShake(false);
      setArmDown(false);
      return;
    }

    if (result.user.username) {
      setSavedName(result.user.username);
      setPhase("welcome");
      await wait(2200);
      router.push(ROUTES.DOMAINS);
      return;
    }

    setArmDown(false);
    await wait(700);
    setPhase("label");
  };

  const retry = () => {
    setLook("holo");
    setPhase("open");
  };

  const burn = async (event: FormEvent) => {
    event.preventDefault();
    const next = {
      username: usernameError(username) ?? undefined,
      mobile: mobileError(mobile) ?? undefined,
    };
    setErrors(next);
    if (next.username || next.mobile) return;
    setSavedName(username.trim());
    setLook("glow");
    setPhase("burning");
    await Promise.all([
      saveProfile({ username: username.trim(), mobile: normaliseMobile(mobile) }),
      wait(2200),
    ]);
    setPhase("done");
    await wait(1300);
    router.push(ROUTES.DOMAINS);
  };

  const spot =
    phase === "closed" || phase === "open"
      ? SPOTS.case
      : phase === "label" || phase === "burning" || phase === "done"
        ? SPOTS.desk
        : SPOTS.deck;
  const onDesk = spot === SPOTS.desk;
  const onDeck = spot === SPOTS.deck;
  const spinning = phase === "reading" || phase === "welcome" || phase === "burning";
  const powered = phase !== "closed" && phase !== "open";

  const lcd: Record<Phase, string> = {
    closed: "no disc",
    open: "insert disc",
    toDeck: "loading",
    reading: "reading…",
    rejected: "not on list",
    welcome: `hi ${savedName}`,
    label: "label disc",
    burning: "burning…",
    done: "verified ✓",
  };
  const hint: Record<Phase, string> = {
    closed: "Tap the case to open it",
    open: "Put the disc in the reader",
    toDeck: "Loading disc",
    reading: "Checking you're on the list",
    rejected: "Disc unreadable",
    welcome: `Welcome back, ${savedName}`,
    label: "First time here — label your disc",
    burning: "Burning your disc",
    done: "You're in",
  };

  return (
    <section
      aria-label="Log in"
      className="relative flex flex-1 overflow-hidden"
      style={{
        minHeight: "calc(100dvh - 72px)",
        background: "radial-gradient(ellipse at 50% 40%, #1b1a22 0%, #0b0b0e 55%, #050506 100%)",
      }}
    >
      <style>{`
        @keyframes cd-spin { to { transform: rotate(360deg); } }
        @keyframes cd-twinkle { 0%,100% { transform: scale(0.4); opacity: .3 } 50% { transform: scale(1); opacity: 1 } }
        @keyframes cd-shake-k { 0%,100% { transform: translate(0,0) } 20% { transform: translate(-7px,2px) skewX(5deg) } 40% { transform: translate(6px,-3px) } 60% { transform: translate(-4px,1px) skewX(-4deg) } 80% { transform: translate(3px,2px) } }
        @keyframes cd-arm-skip-k { 0%,100% { translate: 0 0 } 25% { translate: -8px 4px } 50% { translate: 6px -3px } 75% { translate: -3px 2px } }
        @keyframes cd-float { 0%,100% { transform: translate(-50%, 0) rotate(-5deg) } 50% { transform: translate(-50%, -6px) rotate(-5deg) } }
        @keyframes cd-pop { from { transform: translateY(14px) rotate(-6deg); opacity: 0 } to { transform: translateY(0) rotate(-3deg); opacity: 1 } }
        .cd-shake { animation: cd-shake-k .11s steps(2) 6; }
        .cd-arm-skip { animation: cd-arm-skip-k .09s steps(2) 6; }
        @media (prefers-reduced-motion: reduce) {
          .cd-anim, .cd-shake, .cd-arm-skip { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Film grain over the whole scene. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[40] opacity-[0.09]"
        style={{ backgroundImage: FILM_GRAIN, mixBlendMode: "screen" }}
      />
      {GLINTS.map((g, i) => (
        <Glint
          key={i}
          size={g.s}
          style={{
            position: "absolute",
            left: `${g.x}%`,
            top: `${g.y}%`,
            animation: `cd-twinkle 3s ease-in-out ${g.d}s infinite`,
          }}
        />
      ))}

      <div ref={boxRef} className="absolute inset-0 flex items-center justify-center p-4">
        <div
          className="relative shrink-0"
          style={{ width: BOARD_W, height: BOARD_H, transform: `scale(${scale})` }}
        >
          <h1 className="absolute left-[50px] top-[6px] text-[84px] leading-none tracking-tight" style={CHROME_TEXT}>
            LOG IN
          </h1>
          <p
            aria-live="polite"
            className="absolute left-[54px] top-[100px] text-[12px] uppercase text-white/55"
            style={{ fontFamily: MONO, letterSpacing: "0.22em" }}
          >
            {hint[phase]}
          </p>

          <JewelCase shut={phase === "closed"} onOpen={() => setPhase("open")} dim={onDesk} />
          <Deck
            armDown={armDown}
            armSkip={armSkip}
            powered={powered}
            spinning={spinning}
            lcd={lcd[phase]}
            lcdTone={phase === "rejected" ? "red" : phase === "welcome" || phase === "done" ? "green" : "amber"}
            dim={onDesk}
          />

          {/* ── The disc ─────────────────────────────── */}
          <div
            className="cd-anim absolute"
            style={{
              left: spot.x - spot.size / 2,
              top: spot.y - spot.size / 2,
              width: spot.size,
              height: spot.size,
              // Under the case's clear frame, under the tonearm on the deck.
              zIndex: spot === SPOTS.case ? 20 : onDeck && phase !== "toDeck" ? 5 : 35,
              pointerEvents: phase === "closed" ? "none" : "auto",
              transition:
                "left 0.8s cubic-bezier(0.5, 0, 0.2, 1), top 0.8s cubic-bezier(0.5, 0, 0.2, 1), width 0.8s, height 0.8s",
            }}
          >
            <CdDisc
              size={spot.size}
              look={look}
              scratches={scratches}
              spinning={spinning}
              shake={shake}
              style={{ transition: "width 0.8s, height 0.8s" }}
            >
              {phase === "open" && (
                <button
                  type="button"
                  onClick={insert}
                  className="absolute left-1/2 top-[11%] flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white/95 px-4 py-2 text-[14px] font-semibold text-[#1d1d1f]"
                  style={{
                    boxShadow: "0 6px 16px rgba(0,0,0,0.45), inset 0 -2px 0 rgba(0,0,0,0.08)",
                    animation: "cd-float 2.2s ease-in-out infinite",
                  }}
                >
                  <GoogleGIcon className="h-5 w-5" />
                  <span>Sign in with Google</span>
                </button>
              )}

              {(phase === "welcome" || phase === "burning" || phase === "done") && (
                <span
                  className="absolute inset-x-0 top-[17%] -rotate-6 text-center text-white"
                  style={{ ...MARKER, fontSize: spot.size / 9, textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                >
                  {savedName}
                </span>
              )}
            </CdDisc>

            {phase === "label" && (
              <form onSubmit={burn} noValidate className="absolute inset-0">
                <label className="absolute left-1/2 top-[13%] flex w-[60%] -translate-x-1/2 -rotate-3 flex-col items-center text-white">
                  <span className="text-[10px] tracking-[0.3em] text-white/70" style={{ fontFamily: MONO }}>
                    USERNAME
                  </span>
                  <input
                    autoFocus
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={20}
                    placeholder="pick one"
                    aria-invalid={!!errors.username}
                    className="w-full border-b-2 border-white/80 bg-transparent text-center text-[28px] text-white placeholder:text-white/30 focus:outline-none"
                    style={{ ...MARKER, textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                  />
                  <span className="h-5 text-[12px] text-[#ff7a8a]" style={MARKER}>
                    {errors.username}
                  </span>
                </label>

                <label className="absolute bottom-[12%] left-1/2 flex w-[58%] -translate-x-1/2 rotate-2 flex-col items-center text-white">
                  <span className="text-[10px] tracking-[0.3em] text-white/70" style={{ fontFamily: MONO }}>
                    MOBILE
                  </span>
                  <input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={14}
                    placeholder="98765 43210"
                    aria-invalid={!!errors.mobile}
                    className="w-full border-b-2 border-white/80 bg-transparent text-center text-[26px] text-white placeholder:text-white/30 focus:outline-none"
                    style={{ ...MARKER, textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                  />
                  <span className="h-5 text-[12px] text-[#ff7a8a]" style={MARKER}>
                    {errors.mobile}
                  </span>
                </label>

                <button
                  type="submit"
                  className="absolute -bottom-[76px] left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-3 rounded-full px-8 py-3 text-[15px] font-bold tracking-[0.25em] text-[#2a2c30] active:translate-y-[2px]"
                  style={{
                    backgroundImage: ALUMINIUM,
                    boxShadow: "inset 0 1px 0 #fff, 0 3px 0 #6b6f76, 0 12px 24px rgba(0,0,0,0.6)",
                    fontFamily: MONO,
                  }}
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: "radial-gradient(circle at 35% 30%, #ff7a6a, #c81414)", boxShadow: "0 0 8px #ff3b3b" }}
                  />
                  BURN
                </button>
              </form>
            )}
          </div>

          {/* ── Note when the disc is rejected ───────── */}
          {phase === "rejected" && (
            <div
              role="alert"
              className="absolute z-[45] w-[250px] p-5 text-[#26241c]"
              style={{
                left: 330,
                top: 430,
                background: "linear-gradient(170deg, #fff6a3, #f3e47a)",
                boxShadow: "0 18px 30px rgba(0,0,0,0.55), inset 0 -10px 18px rgba(0,0,0,0.05)",
                animation: "cd-pop 0.35s cubic-bezier(0.3, 1.4, 0.5, 1) both",
              }}
            >
              <span
                className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-2"
                style={{ background: "rgba(255,255,255,0.45)", backdropFilter: "blur(1px)" }}
              />
              <p className="text-[22px] leading-tight" style={MARKER}>
                disc unreadable!
              </p>
              <p className="mt-1 text-[14px] leading-snug">
                That Google account isn&apos;t on the enrollment list. Try the email you enrolled with.
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-3 cursor-pointer rounded-full bg-[#1d1d1f] px-4 py-1.5 text-[13px] font-semibold text-white active:translate-y-[1px]"
              >
                ⏏ Eject &amp; try again
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
