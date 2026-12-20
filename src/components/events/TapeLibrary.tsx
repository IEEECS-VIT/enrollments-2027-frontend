"use client";

import { EventsStage } from "./EventsStage";
import { Component, useRef, useState, type ReactNode } from "react";
import { EVENTS } from "./eventsData";
import { ChapterCard } from "./ChapterCard";
import s from "./TapeLibrary.module.css";



class DeckBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p role="alert" className="p-16 text-center text-white">3D is unavailable here. Open the tape list to read all chapters.</p>
      : this.props.children;
  }
}

export function TapeLibrary() {
  const [deck, setDeck] = useState(true);
  const [index, setIndex] = useState(0);
  const [chapter, setChapter] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const select = (i: number) => {
    setIndex(i);
    setChapter(0);
    dialog.current?.showModal();
  };
  if (deck) return (
    <div className="relative flex flex-1 flex-col bg-[#2a292d] before:absolute before:inset-x-0 before:bottom-full before:h-[var(--navbar-height)] before:bg-[#2a292d]">
      <button className={s.back} onClick={() => {
        document.body.style.cursor = "";
        window.scrollTo(0, 0);
        setDeck(false);
      }}>← Tape list</button>
      <DeckBoundary><EventsStage /></DeckBoundary>
    </div>
  );

  return (
    <section className={s.archive}>
      <div className={s.grid}>
        <div className={s.intro}>
          <p>IEEE-CS / VIT Vellore</p>
          <h1>The tapes</h1>
          <p className="font-marker text-lg text-[#942e1b]">Pick an event to read its story.</p>
          <button onClick={() => { window.scrollTo(0, 0); setDeck(true); }}>Open 3D player ↗</button>
        </div>
        {EVENTS.map((event, i) => (
          <button className={s.tape} key={event.id} onClick={() => select(i)}
            aria-label={`Open ${event.title}, ${event.date}`}>
            <span className={s.label} style={{ backgroundColor: event.label }}>
              <strong>{event.title}</strong>
              <span className={s.reels} />
              <span className={s.details}>{event.date}<span>▶ {event.chapters.length} chapters</span></span>
            </span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} className={s.dialog} aria-label="Event story"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div aria-live="polite">
          <ChapterCard compact event={EVENTS[index]} tapeNumber={index + 1} chapter={chapter}
            playing={false} next={EVENTS[(index + 1) % EVENTS.length]} onJump={setChapter}
            onEject={() => dialog.current?.close()} onNext={() => select((index + 1) % EVENTS.length)} />
        </div>
      </dialog>
    </section>
  );
}