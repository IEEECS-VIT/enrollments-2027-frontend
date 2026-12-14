"use client";

// About page: a cassette Walkman on a UK pirate-radio flyer wall.
// Each "track" on the tape is a section of the About copy. Play / skip on
// the Walkman (or the tracklist, or arrow keys) changes what the flyer shows.
// All copy below is placeholder; swap it for the real text.

import { useCallback, useEffect, useState } from "react";

interface Track {
  side: "A" | "B";
  title: string;
  kicker: string;
  body: string[];
  tag: string;
}

const TRACKS: Track[] = [
  {
    side: "A",
    title: "WHO WE ARE",
    kicker: "IEEE Computer Society // VIT Vellore",
    body: [
      "A student chapter of builders, breakers and late-night debuggers.",
      "We run on curiosity, cheap chai and a lot of shared screens.",
    ],
    tag: "est. on campus",
  },
  {
    side: "A",
    title: "WHAT WE DO",
    kicker: "Workshops · Hackathons · Projects",
    body: [
      "We ship real projects, host events people actually turn up to, and teach what we learn.",
      "Every year we hand the decks to a new crew.",
    ],
    tag: "all year round",
  },
  {
    side: "B",
    title: "THE DOMAINS",
    kicker: "Tech · Management · Design",
    body: [
      "Code it, run it or make it look good. Pick the frequency you want to broadcast on.",
      "Each domain has its own rounds, so you only compete where you fit.",
    ],
    tag: "3 frequencies",
  },
  {
    side: "B",
    title: "JOIN THE CREW",
    kicker: "Enrollments 2027 are live",
    body: [
      "No experience needed, just the itch to make things.",
      "Log in, pick your domain and press record.",
    ],
    tag: "tune in now",
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

export function WalkmanAbout() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const track = TRACKS[index];

  const go = useCallback((step: number) => {
    setIndex((i) => (i + step + TRACKS.length) % TRACKS.length);
    setPlaying(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <section className="about-wall relative flex min-h-[calc(100dvh-var(--navbar-height))] flex-1 overflow-hidden bg-[#141414] text-[#F2EEE4]">
      {/* xerox grain + pasted flyer scraps */}
      <div aria-hidden="true" className="about-grain pointer-events-none absolute inset-0" />
      <Scrap className="left-[3%] top-[8%] -rotate-6 bg-[#F2EEE4] text-[#141414]">PIRATE FM 107.9</Scrap>
      <Scrap className="bottom-[5%] left-[38%] rotate-3 bg-[#C6FF3D] text-[#141414]">NO SLEEP TIL SUBMISSION</Scrap>
      <Scrap className="bottom-[4%] right-[16%] rotate-6 bg-[#FF3EA5] text-[#141414]">LIVE FROM VELLORE</Scrap>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-14 lg:px-10">
        <Walkman
          track={track}
          index={index}
          playing={playing}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          onToggle={() => setPlaying((p) => !p)}
        />

        <div className="min-w-0">
          <p className="font-chip text-xs tracking-[0.3em] text-[#C6FF3D]">
            SIDE {track.side} — TRACK {pad(index + 1)}/{pad(TRACKS.length)}
          </p>

          {/* key forces a remount so the flyer re-slaps on every track change */}
          <article key={index} aria-live="polite" className="flyer-slap relative mt-4 bg-[#F2EEE4] p-6 text-[#141414] shadow-[8px_8px_0_#FF3EA5] sm:p-8">
            <span aria-hidden="true" className="absolute -top-3 left-8 h-6 w-20 -rotate-3 bg-[#C6FF3D]/80" />
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.8rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.05em] [font-variation-settings:'wdth'_75]">
              {track.title}
            </h1>
            <p className="mt-3 inline-block bg-[#141414] px-2 py-1 font-chip text-[11px] tracking-[0.15em] text-[#F2EEE4] sm:text-xs">
              {track.kicker}
            </p>
            <div className="mt-5 space-y-3 text-base leading-snug sm:text-lg">
              {track.body.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="mt-6 -rotate-2 font-marker text-lg text-[#E0218A]">↳ {track.tag}</p>
          </article>

          <ol className="mt-8 grid gap-1 font-chip text-sm" aria-label="Tracklist">
            {TRACKS.map((t, i) => (
              <li key={t.title}>
                <button
                  type="button"
                  onClick={() => {
                    setIndex(i);
                    setPlaying(true);
                  }}
                  aria-current={i === index ? "true" : undefined}
                  className={`flex min-h-10 w-full items-center gap-3 px-2 text-left tracking-[0.12em] transition-colors focus-visible:outline-2 focus-visible:outline-[#C6FF3D] ${
                    i === index ? "bg-[#C6FF3D] text-[#141414]" : "text-[#F2EEE4]/70 hover:text-[#F2EEE4]"
                  }`}
                >
                  <span className="w-8">{t.side}{i + 1}</span>
                  <span>{t.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Scrap({ className, children }: { className: string; children: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute hidden px-3 py-1 font-display text-sm font-extrabold tracking-tight lg:block ${className}`}
    >
      {children}
    </span>
  );
}

interface WalkmanProps {
  track: Track;
  index: number;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
}

function Walkman({ track, index, playing, onPrev, onNext, onToggle }: WalkmanProps) {
  // tape winds from the left reel to the right as the tracks go by
  const progress = index / (TRACKS.length - 1);
  const leftR = 34 - progress * 16;
  const rightR = 18 + progress * 16;
  const reel = playing ? "reel-spin" : "";

  return (
    <div className="relative mx-auto w-full max-w-[26rem] -rotate-3">
      <svg viewBox="0 0 320 420" className="block w-full drop-shadow-[10px_12px_0_rgba(0,0,0,0.55)]" role="img" aria-label={`Walkman playing side ${track.side}: ${track.title}`}>
        {/* body */}
        <rect x="8" y="8" width="304" height="404" rx="22" fill="#C9C3B6" stroke="#141414" strokeWidth="5" />
        <rect x="22" y="22" width="276" height="22" rx="4" fill="#141414" />
        <text x="34" y="38" className="fill-[#F2EEE4] font-chip text-[11px]" letterSpacing="3">STEREO CASSETTE</text>
        <circle cx="280" cy="33" r="4" fill={playing ? "#FF3EA5" : "#5A5A5A"} className={playing ? "led-blink" : ""} />

        {/* cassette window */}
        <rect x="30" y="60" width="260" height="170" rx="10" fill="#1E1E1E" stroke="#141414" strokeWidth="4" />
        <rect x="46" y="72" width="228" height="146" rx="6" fill="#FF3EA5" />
        <rect x="58" y="82" width="204" height="30" fill="#F2EEE4" />
        <text x="66" y="102" className="fill-[#141414] font-marker text-[15px]">{track.side}: {track.title.toLowerCase()}</text>
        <rect x="76" y="124" width="168" height="74" rx="37" fill="#141414" />
        {/* tape */}
        <circle cx="118" cy="161" r={leftR} fill="#3A2A20" />
        <circle cx="202" cy="161" r={rightR} fill="#3A2A20" />
        {[118, 202].map((cx) => (
          <g key={cx} className={reel} style={{ transformOrigin: `${cx}px 161px` }}>
            <circle cx={cx} cy="161" r="14" fill="#F2EEE4" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x={cx - 2} y="149" width="4" height="7" fill="#141414" transform={`rotate(${a} ${cx} 161)`} />
            ))}
          </g>
        ))}

        {/* tape counter */}
        <rect x="30" y="246" width="110" height="34" rx="4" fill="#141414" />
        <text x="44" y="269" className="fill-[#C6FF3D] font-chip text-[16px]" letterSpacing="2">
          {String(index + 1).padStart(3, "0")}·{track.side}
        </text>
        {/* volume grille */}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={160 + i * 26} y="250" width="16" height="26" rx="3" fill="#8F897D" />
        ))}

        <text x="30" y="396" className="fill-[#141414] font-display text-[22px] font-extrabold" letterSpacing="-1">IEEE·CS</text>
        <text x="200" y="396" className="fill-[#141414] font-chip text-[10px]" letterSpacing="2">VLR-2027</text>
      </svg>

      {/* real buttons sit over the drawn deck */}
      <div className="absolute inset-x-0 top-[71%] flex justify-center gap-3">
        <DeckButton label="Previous track" onClick={onPrev}>⏮</DeckButton>
        <DeckButton label={playing ? "Pause" : "Play"} onClick={onToggle} pressed={playing} wide>
          {playing ? "❚❚" : "▶"}
        </DeckButton>
        <DeckButton label="Next track" onClick={onNext}>⏭</DeckButton>
      </div>
    </div>
  );
}

function DeckButton({
  label,
  onClick,
  children,
  pressed,
  wide,
}: {
  label: string;
  onClick: () => void;
  children: string;
  pressed?: boolean;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`grid h-11 place-items-center rounded-md border-[3px] border-[#141414] bg-[#E8E2D4] text-lg text-[#141414] shadow-[0_5px_0_#141414] transition-transform active:translate-y-[4px] active:shadow-[0_1px_0_#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6FF3D] ${
        wide ? "w-20" : "w-14"
      }`}
    >
      {children}
    </button>
  );
}
