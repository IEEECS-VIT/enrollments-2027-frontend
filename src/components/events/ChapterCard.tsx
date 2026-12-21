"use client";

import type { TapeEvent } from "@/components/events/eventsData";

interface ChapterCardProps {
  event: TapeEvent;
  tapeNumber: number;
  chapter: number;
  playing: boolean;
  compact?: boolean;
  next: TapeEvent | null;
  onJump: (i: number) => void;
  onEject: () => void;
  onNext: () => void;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function ChapterCard({ event, tapeNumber, chapter, playing, compact, next, onJump, onEject, onNext }: ChapterCardProps) {
  const total = event.chapters.length;
  const c = event.chapters[chapter];
  const last = chapter === total - 1;

  return (
    <article className="pointer-events-auto w-full max-w-[30rem] -rotate-1 border-2 border-[#15171C] bg-[#EFE7D6] text-[#15171C] shadow-[7px_7px_0_#15171C]">
      <header className="flex items-center justify-between gap-3 border-b-2 border-[#15171C] px-5 py-3">
        <p className="flex min-w-0 items-center gap-2 font-chip text-[10px] tracking-[0.25em]">
          <span className={`inline-block size-2 shrink-0 rounded-full bg-[#E5533D] ${playing ? "doc-blink" : ""}`} />
          <span className="truncate">
            TAPE {pad(tapeNumber)} · {event.title.toUpperCase()}
          </span>
        </p>
        <p className="shrink-0 font-chip text-[10px] tracking-[0.25em] text-[#15171C]/60">
          {pad(chapter + 1)}/{pad(total)}
        </p>
      </header>

      <div key={`${event.id}-${chapter}`} className="chapter-in px-5 pb-5 pt-4 max-[380px]:py-3">
        <p className="font-chip text-[10px] tracking-[0.25em] text-[#15171C]/55">{c.stamp}</p>
        <h2 className="mt-2 font-display text-[clamp(2.4rem,4.2vw,3.8rem)] font-extrabold uppercase leading-[0.85] tracking-[-0.04em] [font-variation-settings:'wdth'_75]">
          {c.title}
        </h2>
        <p className="mt-3 font-marker text-lg leading-snug text-[#9c3022]">&ldquo;{c.caption}&rdquo;</p>
      </div>

      <div className="flex gap-1.5 px-5" role="group" aria-label="Chapters">
        {event.chapters.map((ch, i) => (
          <button
            key={ch.title}
            type="button"
            onClick={() => onJump(i)}
            aria-label={`Go to chapter ${i + 1}: ${ch.title}`}
            aria-current={i === chapter ? "step" : undefined}
            className={`h-6 flex-1 border border-[#15171C] transition-colors ${i <= chapter ? "bg-[#F27A1A]" : "hover:bg-[#15171C]/15"}`}
          />
        ))}
      </div>

      <footer className="flex flex-wrap items-center gap-2 px-5 py-4 max-[380px]:py-2">
        <button
          type="button"
          onClick={onEject}
          className="inline-flex items-center gap-2 border-2 border-[#15171C] bg-[#a53121] px-4 py-2 text-[#EFE7D6] font-chip text-xs tracking-[0.2em] shadow-[3px_3px_0_#15171C] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          <span className="font-sans text-base leading-none" aria-hidden="true">
            &#9167;
          </span>
          EJECT
        </button>
        {compact && chapter > 0 && <button className="min-h-11 px-2 font-bold underline" onClick={() => onJump(chapter - 1)}>Previous</button>}
        {compact && !last && <button className="min-h-11 px-2 font-bold underline" onClick={() => onJump(chapter + 1)}>Next chapter</button>}
        {last && next && (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 border-2 border-[#15171C] px-4 py-2 font-chip text-xs tracking-[0.2em] transition-colors hover:bg-[#15171C] hover:text-[#EFE7D6]"
          >
            NEXT: {next.title.toUpperCase()} <span aria-hidden="true">→</span>
          </button>
        )}
        {!compact && <p className="ml-auto font-chip text-[9px] max-[380px]:hidden tracking-[0.2em] text-[#15171C]/50">{last ? "END OF SIDE A" : "SCROLL TO PLAY · ESC EJECTS"}</p>}
      </footer>
    </article>
  );
}
