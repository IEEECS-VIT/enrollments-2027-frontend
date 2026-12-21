"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/common/Icons";
import { useMusic } from "@/components/common/IpodPlayer";
import { HeaderControls } from "@/components/common/HeaderControls";
import { BrandLogo } from "@/components/common/BrandLogo";
import { DISCORD_URL, NAV_ITEMS, ROUTES } from "@/lib/siteConfig";
import { SignalField } from "./SignalField";
import { PixelArt } from "./PixelArt";
import s from "./Vinyl.module.css";

const editions = [
  {
    color: "#ffd33b",
    heading: ["Find your", "frequency."],
    title: "IEEE-CS",
    sub: "VIT Vellore",
    lines: ["Computer", "Society", "Chapter."],
    copy: "A collective of creators & builders.",
    action: "Enroll now",
  },
  {
    color: "#89c9ec",
    heading: ["Meet the", "chapter."],
    title: "About",
    sub: "IEEE-CS VIT",
    lines: ["The team", "behind", "the work."],
    copy: "Meet the students who make it happen.",
    action: "Get to know us",
  },
  {
    color: "#bdd8b6",
    heading: ["Pick your", "track."],
    title: "Domains",
    sub: "Three ways in",
    lines: ["Tech.", "Design.", "Management."],
    copy: "Find your place in the chapter.",
    action: "Explore domains",
  },
  {
    color: "#ff594b",
    heading: ["Join the", "lineup."],
    title: "Enroll",
    sub: "Class of 2027",
    lines: ["Your turn", "to make", "a mark."],
    copy: "Choose your domains and apply.",
    action: "Start enrollment",
  },
  {
    color: "#ffbf33",
    heading: ["Catch the", "next gig."],
    title: "Events",
    sub: "On campus",
    lines: ["Talks.", "Workshops.", "Hackathons."],
    copy: "See what we’ve been building together.",
    action: "View events",
  },
  {
    color: "#61b9aa",
    heading: ["Stay in", "touch."],
    title: "Contact",
    sub: "IEEE-CS VIT",
    lines: ["Questions", "about", "joining?"],
    copy: "Reach out to the chapter team.",
    action: "Contact us",
  },
];

const count = editions.length;
const number = (index: number) => String(index + 1).padStart(2, "0");
const wrap = (index: number) => (index + count) % count;

type Flip = { active: number; previous: number | null; direction: number };
function Deck({ active, previous, direction, select }: Flip & { select: (index: number) => void }) {
  return (
    <div className={s.deck} data-direction={direction} aria-label="Record sleeves" role="group">
      <div className={s.record} aria-hidden="true">
        <div className={s.grooves} />
        <div className={s.label}>
          <b>IEEE-CS</b>
          <i />
          Vol. 2027
        </div>
      </div>
      {editions.map((edition, index) => {
        const slot = wrap(index - active);
        const item = NAV_ITEMS[index];
        const link = index === 0 ? ROUTES.ENROLL : item.href;
        return (
          <div
            className={s.sleeve}
            data-slot={slot}
            data-origin={previous === null ? slot : wrap(index - previous)}
            data-motion={
              previous === null
                ? undefined
                : !slot
                  ? "incoming"
                  : index === previous
                    ? "outgoing"
                    : undefined
            }
            key={item.id}
            style={{ backgroundColor: edition.color }}
          >
            <button
              type="button"
              data-sleeve={index}
              tabIndex={slot ? 0 : -1}
              inert={!slot}
              className={s.tab}
              aria-label={"Bring " + item.label + " forward"}
              onClick={(event) => {
                const link = event.currentTarget.nextElementSibling;
                select(index);
                if (!event.detail && link instanceof HTMLElement) requestAnimationFrame(() => link.focus());
              }}
            >
              <span>{item.label}</span>
            </button>
            <Link
              href={link}
              prefetch={false}
              className={s.art}
              tabIndex={slot ? -1 : 0}
              inert={!!slot}
              aria-label={edition.action}
            >
              <span className={s.edition}>
                {number(index)} / {item.label}
              </span>
              <strong>{edition.title}</strong>
              <span className={s.subtitle}>{edition.sub}</span>
              <svg className={s.graphic} aria-hidden="true" viewBox="0 0 164 164">
                {Array.from({ length: 8 }, (_, i) => (
                  <circle
                    key={i}
                    cx="82"
                    cy="82"
                    r={81 - 10 * i}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                ))}
                <circle cx="82" cy="82" r="8" />
              </svg>
              <span className={s.description} data-section={item.id}>
                <b>
                  {edition.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </b>
                {edition.copy}
              </span>
              <span className={s.band}>
                {index ? (
                  <>
                    {edition.action} <ArrowUpRightIcon />
                  </>
                ) : (
                  <>
                    <span>The recruitment edition</span>
                    <span>
                      Enroll now <ArrowUpRightIcon />
                    </span>
                  </>
                )}
              </span>
            </Link>
          </div>
        );
      })}
    </div>
  );
}

export function HeroStage() {
  const [{ active, previous, direction }, setFlip] = useState<Flip>({
    active: 0,
    previous: null,
    direction: 1,
  });
  const { spectrum, playing } = useMusic();
  const start = useRef<[number, number] | null>(null);
  const select = useCallback((target: number) => {
    setFlip((state) =>
      target === state.active
        ? state
        : {
            active: target,
            previous: state.active,
            direction: wrap(target - state.active) <= count / 2 ? 1 : -1,
          },
    );
  }, []);
  const step = useCallback((delta: number) => {
    setFlip((state) => ({
      active: wrap(state.active + delta),
      previous: state.active,
      direction: delta,
    }));
  }, []);

  useEffect(() => {
    // Ignore inertial trackpad tails so each deliberate scroll gets a clear flip.
    let lastWheel = 0,
      lastFlip = -Infinity,
      distance = 0,
      direction = 0,
      locked = false;
    function wheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        (event.target instanceof Element && event.target.closest("[data-music-player], input")) ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      )
        return;
      const now = performance.now();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 500 : 1);
      if (!delta) return;
      const reverse = Math.sign(delta) !== direction;
      if (reverse || now - lastWheel > 130) {
        locked = false;
        distance = 0;
      }
      lastWheel = now;
      direction = Math.sign(delta);
      if (locked && (now - lastFlip < 650 || Math.abs(delta) < 16)) return;
      distance += delta;
      if (Math.abs(distance) < 28) return;
      lastFlip = now;
      locked = true;
      distance = 0;
      step(direction);
    }
    function keys(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest("[data-music-player], input"))
      )
        return;
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) step(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) step(-1);
      else if (e.key === "Home" || e.key === "End") select(e.key === "Home" ? 0 : count - 1);
      else return;
      e.preventDefault();
    }
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keys);
    };
  }, [step, select]);

  const heading = editions[active].heading;
  return (
    <section
      className={s.stage}
      data-playing={playing}
      aria-label="IEEE-CS VIT enrollments 2027"
      onTouchStart={(e) => {
        const touch = e.touches[0];
        start.current =
          e.touches.length === 1 && !(e.target instanceof HTMLInputElement)
            ? [touch.clientX, touch.clientY]
            : null;
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const dx = start.current[0] - e.changedTouches[0].clientX;
        const dy = start.current[1] - e.changedTouches[0].clientY;
        const change = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        if (Math.abs(change) > 36) {
          e.preventDefault();
          step(Math.sign(change));
        } else if (Math.abs(change) < 12 && e.target instanceof Element) {
          // A moving sleeve can lose the browser-generated click after a swipe.
          const tab = e.target.closest<HTMLButtonElement>("button[data-sleeve]");
          if (tab) {
            e.preventDefault();
            select(Number(tab.dataset.sleeve));
          }
        }
        start.current = null;
      }}
    >
      <SignalField spectrum={spectrum} active={active} />
      <header className={s.header}>
        <BrandLogo />
        <a className={s.invite} href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
          Discord<span className="sr-only"> (opens in a new tab)</span>
        </a>
        <HeaderControls />
      </header>
      <div className={s.intro} aria-live="polite" aria-atomic="true">
        <p>
          Side {String.fromCharCode(65 + active)} / {number(active)}
          <span className="sr-only"> {NAV_ITEMS[active].label}</span>
        </p>
        <h1 key={active}>
          {heading[0]}
          <br />
          <span>{heading[1]}</span>
        </h1>
      </div>
      <PixelArt active={active} direction={direction} />
      <Deck active={active} previous={previous} direction={direction} select={select} />
      <nav className={s.steps} aria-label="Flip through records">
        <button onClick={() => step(-1)} aria-label="Previous sleeve">
          ←
        </button>
        <span>
          <span>Scroll</span>
          <span>Swipe</span> to flip
        </span>
        <button onClick={() => step(1)} aria-label="Next sleeve">
          →
        </button>
      </nav>
    </section>
  );
}
