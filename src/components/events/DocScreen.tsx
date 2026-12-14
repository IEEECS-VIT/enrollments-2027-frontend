"use client";

import { useEffect, useState } from "react";
import { Footage } from "@/components/events/Footage";
import type { TapeEvent } from "@/components/events/eventsData";

interface DocScreenProps {
  event: TapeEvent;
  tapeNumber: number;
  chapter: number;
  playing: boolean;
    seeking: -1 | 0 | 1;
    onEject: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function ChapterOverlay({ caption, playing, chapter }: { caption: string; playing: boolean; chapter: number }) {
  const [shown, setShown] = useState(() => (typeof window !== "undefined" && reduce() ? caption.length : 0));
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    if (shown >= caption.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), 32);
    return () => window.clearTimeout(id);
  }, [shown, caption]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <>
      <span className="absolute right-[4%] top-[12%] text-white/80">
        0:{pad(chapter)}:{pad(secs % 60)}
      </span>
      <p className="absolute inset-x-[10%] bottom-[18%] text-center font-sans text-[clamp(12px,1.35vw,19px)] font-semibold leading-snug tracking-normal text-[#FFF6C9] [text-shadow:0_0_2px_#000,1px_1px_0_#000,-1px_-1px_0_#000,1px_-1px_0_#000,-1px_1px_0_#000]">
        {caption.slice(0, shown)}
        <span className="doc-caret">▌</span>
      </p>
    </>
  );
}

export function DocScreen({ event, tapeNumber, chapter, playing, seeking, onEject }: DocScreenProps) {
  const ch = event.chapters[chapter];
  const total = event.chapters.length;
  const mode = seeking === 1 ? "▶▶ FF" : seeking === -1 ? "◀◀ REW" : playing ? "▶ PLAY" : "❚❚ PAUSE";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="font-chip text-[11px] tracking-[0.25em] text-[#1B2A4A]/70">
        TAPE {pad(tapeNumber)} · {event.date} · CHAPTER {pad(chapter + 1)}/{pad(total)}
      </p>

      <div className="relative mt-3 aspect-[4/3] max-h-[44dvh] w-full overflow-hidden rounded-[14px] border-[6px] border-[#15171C] bg-black shadow-[10px_12px_0_rgba(20,23,30,0.35)]">
        <div key={`${event.id}-${chapter}`} className={`absolute inset-0 doc-roll ${seeking ? "doc-seek" : ""}`}>
          <div className="doc-footage absolute inset-0">
            <Footage scene={ch.scene} tint={event.label} seed={tapeNumber * 10 + chapter} />
          </div>
          <span aria-hidden="true" className="doc-band" />
        </div>
        <span aria-hidden="true" className="doc-grain pointer-events-none absolute inset-0" />
        <span aria-hidden="true" className="doc-lines pointer-events-none absolute inset-0" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.75)]" />

        <div className="doc-osd pointer-events-none absolute inset-0 p-[4%] font-chip text-[clamp(9px,1.1vw,15px)] tracking-[0.12em] text-white">
          <span className={`absolute left-[4%] top-[5%] ${playing && !seeking ? "doc-blink" : ""}`}>{mode}</span>
          <span className="absolute right-[4%] top-[5%]">SP</span>
          <span className="absolute bottom-[5%] right-[4%] text-right leading-tight">
            {ch.stamp.split("  ")[0]}
            <br />
            {ch.stamp.split("  ")[1]}
          </span>
          <ChapterOverlay key={`${event.id}-${chapter}`} caption={ch.caption} playing={playing} chapter={chapter} />
        </div>
      </div>

      <div key={`txt-${event.id}-${chapter}`} className="doc-text-in mt-4 min-h-0">
        <h2 className="font-display text-[clamp(2rem,3.6vw,3.4rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] text-[#15171C] [font-variation-settings:'wdth'_75]">
          <span className="mr-3 font-chip text-[0.32em] tracking-[0.2em] align-middle text-[#E5533D]">{pad(chapter + 1)}</span>
          {ch.title}
        </h2>
        <p className="mt-2 max-w-[52ch] text-base leading-snug text-[#15171C]/80 lg:text-lg">{ch.body}</p>
      </div>

      <div className="mt-auto pt-4">
        <div className="relative h-2 rounded-full bg-[#15171C]/15">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[#15171C] transition-[width] duration-500 ease-out"
            style={{ width: `${((chapter + 1) / total) * 100}%` }}
          />
          {event.chapters.map((c, i) => (
            <span
              key={c.title}
              className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#15171C] ${i <= chapter ? "bg-[#F27A1A]" : "bg-[#EFE7D6]"}`}
              style={{ left: `${((i + 1) / total) * 100}%` }}
            />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onEject}
            className="pointer-events-auto group inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#F27A1A] px-4 py-2 font-chip text-xs tracking-[0.25em] text-[#15171C] shadow-[3px_3px_0_#15171C] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            <span className="font-sans text-base leading-none" aria-hidden="true">&#9167;</span>
            EJECT TAPE
          </button>
          <p className="font-chip text-[10px] tracking-[0.25em] text-[#15171C]/60">
            {chapter + 1 < total ? "SCROLL TO FAST-FORWARD · ESC OR ORANGE KEY EJECTS" : "END OF TAPE · ESC OR ORANGE KEY EJECTS"}
          </p>
        </div>
      </div>
    </div>
  );
}
