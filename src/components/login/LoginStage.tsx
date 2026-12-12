"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GoogleGIcon } from "@/components/common";
import { CdDisc } from "@/components/login/CdDisc";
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

// Where the loose disc sits in each spot: centre x, centre y, size.
const SPOTS = {
  case: { x: 270, y: 352, size: 262 },
  tray: { x: 780, y: 468, size: 250 },
  desk: { x: 540, y: 330, size: 360 },
} as const;

type Phase =
  | "closed" // jewel case shut
  | "open" // case open, disc waiting with its Google sticker
  | "atTray" // disc lying on the drive tray
  | "reading" // tray shut, drive verifying
  | "rejected" // email not on the list: scratched disc comes back
  | "welcome" // returning user, disc comes back with their name
  | "label" // first login: write username + mobile on the disc
  | "burning" // saving
  | "done";

type TrayDisc = null | "plain" | "named";

const INK = "#111111";
const HARD_SHADOW = "6px 7px 0 #111111";
const MARKER: CSSProperties = { fontFamily: "var(--font-marker-hand)" };

const CHROME_TEXT: CSSProperties = {
  backgroundImage:
    "linear-gradient(180deg, #ffffff 0%, #dfe5f1 38%, #6d7890 50%, #e8edf7 60%, #ffffff 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextStroke: "2px #111111",
  fontFamily: "var(--font-bricolage)",
  fontWeight: 800,
  fontVariationSettings: '"wdth" 75',
  filter: "drop-shadow(4px 5px 0 #111111)",
};

const SILVER: CSSProperties = {
  backgroundImage:
    "linear-gradient(180deg, #fbfcff 0%, #dde2ec 45%, #b9c0cd 52%, #e6eaf2 100%)",
  boxShadow: `0 0 0 2.5px ${INK}, ${HARD_SHADOW}`,
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Twinkly four-point sparkles scattered over the backdrop.
const SPARKLES = [
  { x: 6, y: 18, s: 26, d: 0 },
  { x: 14, y: 78, s: 18, d: 1.2 },
  { x: 38, y: 10, s: 16, d: 0.6 },
  { x: 47, y: 88, s: 22, d: 2 },
  { x: 63, y: 14, s: 14, d: 1.6 },
  { x: 90, y: 12, s: 28, d: 0.3 },
  { x: 95, y: 64, s: 18, d: 2.4 },
  { x: 82, y: 90, s: 14, d: 0.9 },
];

function Sparkle({ size, style }: { size: number; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} style={style} aria-hidden="true">
      <path
        d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z"
        fill="#ffffff"
        stroke={INK}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LoginStage() {
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const [phase, setPhase] = useState<Phase>("closed");
  const [trayOut, setTrayOut] = useState(true);
  const [trayDisc, setTrayDisc] = useState<TrayDisc>(null);
  const [scratches, setScratches] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const [ejectTwitch, setEjectTwitch] = useState(false);

  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [errors, setErrors] = useState<{ username?: string; mobile?: string }>({});
  const [savedName, setSavedName] = useState("");
  const [progress, setProgress] = useState(0);

  // Scale the board to the space under the navbar.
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

  // Fill the status window's bar while the drive is busy.
  const busy = phase === "reading" || phase === "burning";
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setProgress((p) => Math.min(p + 1, 11)), 190);
    return () => {
      clearInterval(id);
      setProgress(0);
    };
  }, [busy]);

  const insert = async () => {
    if (phase !== "open") return;
    setTrayOut(true);
    setPhase("atTray");
    await wait(750);
    setTrayDisc("plain");
    setPhase("reading");
    await wait(80);
    setTrayOut(false);

    const [result] = await Promise.all([signInWithGoogle(), wait(1400)]);

    if (result.status === "not_listed") {
      setScratches((n) => n + 1);
      setTrayOut(true);
      setGlitch(true);
      setPhase("rejected");
      await wait(700);
      setGlitch(false);
      return;
    }

    if (result.user.username) {
      setSavedName(result.user.username);
      setTrayDisc("named");
      setTrayOut(true);
      setPhase("welcome");
      await wait(1800);
      setPhase("done");
      await wait(1200);
      router.push(ROUTES.DOMAINS);
      return;
    }

    // First login: the disc comes back blank to be labelled.
    setTrayOut(true);
    await wait(650);
    setTrayDisc(null);
    setPhase("atTray");
    await wait(60);
    setPhase("label");
  };

  const retry = async () => {
    setTrayDisc(null);
    setPhase("atTray");
    await wait(60);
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
    setPhase("burning");
    await Promise.all([
      saveProfile({ username: username.trim(), mobile: normaliseMobile(mobile) }),
      wait(2000),
    ]);
    setPhase("done");
    await wait(1400);
    router.push(ROUTES.DOMAINS);
  };

  // Where the loose disc is, if it is out at all.
  const loose =
    phase === "closed" || phase === "open"
      ? SPOTS.case
      : phase === "atTray"
        ? SPOTS.tray
        : phase === "label" || phase === "burning" || phase === "done"
          ? SPOTS.desk
          : null;
  const onDesk = phase === "label" || phase === "burning" || (phase === "done" && !trayDisc);

  return (
    <section
      aria-label="Log in"
      className="relative flex flex-1 overflow-hidden"
      style={{
        minHeight: "calc(100dvh - 72px)",
        backgroundImage:
          "radial-gradient(ellipse at 18% 20%, #f6d9ff 0%, rgba(246,217,255,0) 45%), radial-gradient(ellipse at 85% 30%, #c8f4ff 0%, rgba(200,244,255,0) 45%), radial-gradient(ellipse at 60% 95%, #fff2b8 0%, rgba(255,242,184,0) 40%), linear-gradient(160deg, #dfe4ff, #f4ecff 45%, #e3fbff)",
      }}
    >
      <style>{`
        @keyframes cd-spin { to { transform: rotate(360deg); } }
        @keyframes cd-twinkle { 0%,100% { transform: scale(0.6) rotate(0deg); opacity: .5 } 50% { transform: scale(1.1) rotate(45deg); opacity: 1 } }
        @keyframes cd-blink { 0%,100% { opacity: 1 } 50% { opacity: .15 } }
        @keyframes cd-shake { 0%,100% { transform: translate(0,0) } 20% { transform: translate(-6px,2px) skewX(6deg) } 40% { transform: translate(5px,-3px) } 60% { transform: translate(-3px,1px) skewX(-4deg) } 80% { transform: translate(3px,2px) } }
        @keyframes cd-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        @keyframes cd-pop { from { transform: scale(.6) rotate(-8deg); opacity: 0 } to { transform: scale(1) rotate(-3deg); opacity: 1 } }
        .cd-glitch { animation: cd-shake .12s steps(2) 5; filter: drop-shadow(-5px 0 0 #ff3fa4) drop-shadow(5px 0 0 #2fe3ff); }
        @media (prefers-reduced-motion: reduce) {
          .cd-anim, .cd-glitch { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Y2K perspective grid floor. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(122,92,250,0.35) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(122,92,250,0.35) 1.5px, transparent 1.5px)",
          backgroundSize: "60px 60px",
          transform: "perspective(500px) rotateX(58deg)",
          transformOrigin: "bottom",
          maskImage: "linear-gradient(to top, #000 30%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, #000 30%, transparent)",
        }}
      />
      {SPARKLES.map((s, i) => (
        <Sparkle
          key={i}
          size={s.s}
          style={{
            position: "absolute",
            left: `${s.x}%`,
            top: `${s.y}%`,
            animation: `cd-twinkle 2.6s ease-in-out ${s.d}s infinite`,
          }}
        />
      ))}

      <div ref={boxRef} className="absolute inset-0 flex items-center justify-center p-4">
        <div
          className="relative shrink-0"
          style={{ width: BOARD_W, height: BOARD_H, transform: `scale(${scale})` }}
        >
          {/* Title */}
          <h1 className="absolute left-6 top-4 text-[92px] leading-none tracking-tight" style={CHROME_TEXT}>
            LOG IN
          </h1>
          <p className="absolute left-8 top-[112px] -rotate-2 text-[22px]" style={MARKER}>
            {phase === "closed" && "pop open the case ↓"}
            {phase === "open" && "stick it in the drive ↘"}
            {(phase === "atTray" || phase === "reading") && "hold tight…"}
            {phase === "rejected" && "uh oh…"}
            {phase === "welcome" && `welcome back, ${savedName}!`}
            {phase === "label" && "first time? label your disc"}
            {(phase === "burning" || phase === "done") && "burning your disc…"}
          </p>

          {/* ── Jewel case ───────────────────────────── */}
          <div
            className="absolute transition-opacity duration-500"
            style={{
              left: 110,
              top: 190,
              width: 330,
              height: 324,
              perspective: 1200,
              opacity: onDesk ? 0.25 : 1,
            }}
          >
            {/* Base: clear plastic with the black tray. */}
            <div
              className="absolute inset-0 rounded-[10px]"
              style={{
                background: "rgba(255,255,255,0.35)",
                boxShadow: `0 0 0 2.5px ${INK}, ${HARD_SHADOW}`,
              }}
            >
              <div
                className="absolute rounded-[6px]"
                style={{
                  left: 22,
                  top: 14,
                  right: 12,
                  bottom: 12,
                  backgroundImage: "radial-gradient(circle at 50% 50%, #2a2a30, #0d0d10 70%)",
                }}
              />
              {/* Hub teeth */}
              <svg
                viewBox="-50 -50 100 100"
                className="absolute"
                style={{ left: 160 - 34, top: 162 - 34, width: 68, height: 68 }}
                aria-hidden="true"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <path
                    key={i}
                    d="M-4 -12 L0 -44 L4 -12 Z"
                    fill="#55555f"
                    transform={`rotate(${i * 30})`}
                  />
                ))}
                <circle r="12" fill="#77777f" />
              </svg>
              {/* Spine */}
              <div className="absolute inset-y-0 left-0 w-[14px] rounded-l-[10px] bg-[#0d0d10]" />
            </div>

            {/* Lid, hinged on the left. Closed, it shows the cover insert. */}
            <button
              type="button"
              aria-label="Open the CD case"
              disabled={phase !== "closed"}
              onClick={() => setPhase("open")}
              className="cd-anim absolute inset-0 origin-left rounded-[10px] text-left disabled:cursor-default"
              style={{
                transformStyle: "preserve-3d",
                transform: phase === "closed" ? "rotateY(0deg)" : "rotateY(-150deg)",
                transition: "transform 0.9s cubic-bezier(0.3, 1.3, 0.5, 1)",
                cursor: phase === "closed" ? "pointer" : "default",
                pointerEvents: phase === "closed" ? "auto" : "none",
              }}
            >
              {/* Front: cover art behind clear plastic. */}
              <div
                className="absolute inset-0 overflow-hidden rounded-[10px]"
                style={{
                  backfaceVisibility: "hidden",
                  boxShadow: `0 0 0 2.5px ${INK}`,
                  backgroundImage:
                    "linear-gradient(135deg, #7a5cfa, #ff4fa3 50%, #ffd84a)",
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "repeating-radial-gradient(circle at 70% 75%, rgba(255,255,255,0) 0 14px, rgba(255,255,255,0.18) 14px 16px)",
                  }}
                />
                <span className="absolute left-5 top-4 text-[58px] leading-[0.85]" style={CHROME_TEXT}>
                  ENROLL
                  <br />
                  &apos;27
                </span>
                <span className="absolute bottom-4 left-5 text-[18px] text-white" style={MARKER}>
                  IEEE CS · VIT
                </span>
                <Sparkle size={34} style={{ position: "absolute", right: 22, top: 22 }} />
                {/* Plastic glare */}
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.55) 38%, rgba(255,255,255,0) 46%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.3) 64%, rgba(255,255,255,0) 68%)",
                  }}
                />
              </div>
              {/* Back of the lid: just clear plastic. */}
              <div
                className="absolute inset-0 rounded-[10px]"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  background: "rgba(255,255,255,0.4)",
                  boxShadow: `0 0 0 2.5px ${INK}`,
                }}
              />
            </button>
          </div>

          {/* ── Drive ────────────────────────────────── */}
          <div
            className="absolute transition-opacity duration-500"
            style={{ left: 560, top: 170, width: 440, height: 470, opacity: onDesk ? 0.25 : 1 }}
          >
            {/* Tray lives in a clipped strip under the front panel. */}
            <div className="absolute overflow-hidden" style={{ left: 40, top: 100, width: 360, height: 370 }}>
              <div
                className="cd-anim absolute rounded-b-[16px]"
                style={{
                  left: 10,
                  top: 0,
                  width: 340,
                  height: 340,
                  ...SILVER,
                  transform: !trayOut ? "translateY(-350px)" : ejectTwitch ? "translateY(-18px)" : "translateY(0)",
                  transition: "transform 0.55s cubic-bezier(0.5, 0, 0.3, 1.15)",
                }}
              >
                {/* Disc well */}
                <div
                  className="absolute rounded-full"
                  style={{
                    left: 170 - 132,
                    top: 198 - 132,
                    width: 264,
                    height: 264,
                    background: "#c6ccd8",
                    boxShadow: `inset 0 0 0 2px ${INK}, inset 4px 5px 0 rgba(0,0,0,0.12)`,
                  }}
                />
                {trayDisc && (
                  <CdDisc
                    size={SPOTS.tray.size}
                    scratches={scratches}
                    glitch={glitch}
                    style={{ position: "absolute", left: 170 - 125, top: 198 - 125 }}
                  >
                    {trayDisc === "named" && (
                      <span
                        className="absolute inset-x-0 top-[22%] text-center text-[28px] -rotate-6"
                        style={MARKER}
                      >
                        {savedName}
                      </span>
                    )}
                  </CdDisc>
                )}
              </div>
            </div>

            {/* Front panel */}
            <div className="absolute inset-x-0 top-0 h-[104px] rounded-[12px]" style={SILVER}>
              <div className="absolute left-[40px] right-[40px] top-[58px] h-[10px] rounded-full bg-[#2b2d33]" />
              <span className="absolute left-6 top-4 text-[26px] leading-none" style={{ ...CHROME_TEXT, WebkitTextStroke: "1.2px #111", filter: "none" }}>
                DISC READER
              </span>
              <span className="absolute left-[200px] top-[18px] rounded-[4px] border-2 border-[#111] px-1.5 text-[13px] font-bold">
                52X
              </span>
              <span
                aria-hidden="true"
                className="absolute right-[90px] top-[22px] h-3 w-3 rounded-full"
                style={{
                  background: busy ? "#38ff7a" : phase === "rejected" ? "#ff3f5a" : "#2e5a3c",
                  boxShadow: `0 0 0 2px ${INK}${busy ? ", 0 0 12px #38ff7a" : ""}`,
                  animation: busy ? "cd-blink 0.25s steps(1) infinite" : undefined,
                }}
              />
              <button
                type="button"
                aria-label="Eject"
                onClick={() => {
                  setEjectTwitch(true);
                  setTimeout(() => setEjectTwitch(false), 260);
                }}
                className="absolute right-6 top-[14px] h-[30px] w-[50px] cursor-pointer rounded-[6px] bg-[#eef1f6] text-[16px] active:translate-y-[2px]"
                style={{ boxShadow: `0 0 0 2px ${INK}, 2px 3px 0 ${INK}` }}
              >
                ⏏
              </button>
              <div className="absolute bottom-3 left-6 flex gap-1" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className="h-[6px] w-[3px] rounded-full bg-[#111]/40" />
                ))}
              </div>
            </div>

          </div>

          {/* ── The loose disc ───────────────────────── */}
          {loose && (
            <div
              className="cd-anim absolute"
              style={{
                left: loose.x - loose.size / 2,
                top: loose.y - loose.size / 2,
                width: loose.size,
                height: loose.size,
                transition:
                  "left 0.7s cubic-bezier(0.5, 0, 0.2, 1), top 0.7s cubic-bezier(0.5, 0, 0.2, 1), width 0.7s, height 0.7s",
                zIndex: 20,
                opacity: phase === "closed" ? 0 : 1,
                pointerEvents: phase === "closed" ? "none" : "auto",
              }}
            >
              <CdDisc
                size={loose.size}
                scratches={scratches}
                spinning={phase === "burning"}
                style={{ transition: "width 0.7s, height 0.7s" }}
              >
                {phase === "open" && (
                  <button
                    type="button"
                    onClick={insert}
                    className="group absolute left-1/2 top-[8%] flex -translate-x-1/2 -rotate-6 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[15px] font-semibold"
                    style={{
                      boxShadow: `0 0 0 2.5px ${INK}, 3px 4px 0 ${INK}`,
                      animation: "cd-float 2s ease-in-out infinite",
                    }}
                  >
                    <GoogleGIcon className="h-5 w-5" />
                    <span>Sign in with Google</span>
                  </button>
                )}

                {(phase === "burning" || phase === "done") && (
                  <span
                    className="absolute inset-x-0 top-[18%] text-center text-[40px] -rotate-6"
                    style={MARKER}
                  >
                    {savedName}
                  </span>
                )}
              </CdDisc>

              {phase === "label" && (
                <form
                  onSubmit={burn}
                  noValidate
                  className="absolute inset-0 flex flex-col items-center"
                >
                  <label className="absolute left-1/2 top-[12%] flex w-[64%] -translate-x-1/2 -rotate-3 flex-col items-center">
                    <span className="text-[13px] font-bold tracking-[0.2em]">USERNAME</span>
                    <input
                      autoFocus
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      maxLength={20}
                      placeholder="pick one ✎"
                      aria-invalid={!!errors.username}
                      className="w-full border-b-[3px] border-[#111] bg-transparent text-center text-[28px] placeholder:text-[#111]/35 focus:outline-none"
                      style={MARKER}
                    />
                    <span className="h-5 text-[13px] text-[#d4145a]" style={MARKER}>
                      {errors.username}
                    </span>
                  </label>

                  <label className="absolute bottom-[13%] left-1/2 flex w-[62%] -translate-x-1/2 rotate-2 flex-col items-center">
                    <span className="text-[13px] font-bold tracking-[0.2em]">MOBILE</span>
                    <input
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={14}
                      placeholder="98765 43210"
                      aria-invalid={!!errors.mobile}
                      className="w-full border-b-[3px] border-[#111] bg-transparent text-center text-[26px] placeholder:text-[#111]/35 focus:outline-none"
                      style={MARKER}
                    />
                    <span className="h-5 text-[13px] text-[#d4145a]" style={MARKER}>
                      {errors.mobile}
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="absolute -bottom-[78px] left-1/2 -translate-x-1/2 cursor-pointer rounded-[12px] px-10 py-3 text-[28px] tracking-wide active:translate-y-[3px]"
                    style={{ ...SILVER }}
                  >
                    <span style={{ ...CHROME_TEXT, filter: "none", WebkitTextStroke: "1.5px #111" }}>
                      BURN ●
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ── Sticky note when the disc is rejected ── */}
          {phase === "rejected" && (
            <div
              role="alert"
              className="absolute z-30 w-[260px] p-5"
              style={{
                left: 330,
                top: 420,
                background: "#fff27a",
                boxShadow: `0 0 0 2.5px ${INK}, ${HARD_SHADOW}`,
                animation: "cd-pop 0.35s cubic-bezier(0.3, 1.5, 0.5, 1) both",
              }}
            >
              <p className="text-[22px] leading-tight" style={MARKER}>
                disc unreadable!
              </p>
              <p className="mt-1 text-[15px] leading-snug">
                That Google account isn&apos;t on the enrollment list. Try the email you enrolled
                with.
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-3 cursor-pointer rounded-[8px] bg-white px-3 py-1.5 text-[15px] font-semibold active:translate-y-[2px]"
                style={{ boxShadow: `0 0 0 2px ${INK}, 2px 3px 0 ${INK}` }}
              >
                ⏏ eject &amp; try again
              </button>
            </div>
          )}

          {/* ── Status window while the drive works ──── */}
          {(busy || phase === "done") && (
            <div
              role="status"
              className="absolute z-30 w-[300px] overflow-hidden rounded-[10px] bg-white"
              style={{
                right: 0,
                bottom: 0,
                boxShadow: `0 0 0 2.5px ${INK}, ${HARD_SHADOW}`,
                animation: "cd-pop 0.3s ease-out both",
              }}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5 text-[13px] font-bold text-white"
                style={{ backgroundImage: "linear-gradient(90deg, #5b3df5, #ff4fa3)" }}
              >
                <span>{phase === "reading" ? "AUTORUN.EXE" : "BURN.EXE"}</span>
                <span aria-hidden="true">✕</span>
              </div>
              <div className="p-3">
                <p className="text-[14px]">
                  {phase === "reading" && "Reading disc… checking the list"}
                  {phase === "burning" && "Burning your label…"}
                  {phase === "done" && "Disc verified ✓  Loading…"}
                </p>
                <div className="mt-2 flex gap-[3px] rounded-[4px] p-[3px]" style={{ boxShadow: `inset 0 0 0 2px ${INK}` }}>
                  {Array.from({ length: 11 }, (_, i) => (
                    <span
                      key={i}
                      className="h-3 flex-1 rounded-[2px]"
                      style={{
                        background:
                          phase === "done" || i < progress
                            ? "linear-gradient(180deg, #7af0ff, #5b3df5)"
                            : "transparent",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
