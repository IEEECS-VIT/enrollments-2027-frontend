"use client";

import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { CHIPS, MAX_DOMAINS, domainsOf, picksStore } from "@/lib/subdomains";
import styles from "./EnrollBoard.module.css";

// Tech always sits in the centre.
const SLOT: Record<string, string> = { management: "left", tech: "centre", design: "right" };
const TRACES = ["M0 120H190L260 200H420", "M1000 120H810L740 200H580", "M500 600V430", "M0 480H220L300 400H420", "M1000 480H780L700 400H580"];

export function EnrollBoard({ domain }: { domain?: string }) {
  const arrived = CHIPS.find((c) => c.id === domain);
  // From Apply: stay on that chip. From Enroll: power on, then show every chip.
  const [focus, setFocus] = useState<string | null>(arrived?.id ?? null);
  const [hovered, setHovered] = useState<string | null>(null);
  const pc = useRef<HTMLDivElement>(null);
  const picks = useSyncExternalStore(picksStore.subscribe, picksStore.get, picksStore.server);
  const chosen = domainsOf(picks);
  const chip = CHIPS.find((c) => c.id === focus);
  const sub = chip?.subs.find((s) => s.id === hovered) ?? chip?.subs[0];
  const key = chip && sub ? `${chip.id}:${sub.id}` : "";
  const added = picks.includes(key);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const locked = !!chip && chosen.length >= MAX_DOMAINS && !chosen.includes(chip.id);

  // A short pause, so crossing other cores on the way to the box changes nothing.
  const hover = (id: string) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHovered(id), 140);
  };

  const back = () => {
    setFocus(null);
    setHovered(null);
  };

  // The computer stays put; only its eyes turn towards the pointer.
  const watch = (e: PointerEvent<HTMLElement>) => {
    const el = pc.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - box.top - 50, e.clientX - box.left - box.width / 2);
    el.style.setProperty("--ex", `${Math.cos(angle) * 8}px`);
    el.style.setProperty("--ey", `${Math.sin(angle) * 8}px`);
  };

  return (
    <section onPointerMove={watch} onKeyDown={(e) => e.key === "Escape" && back()}
      className="relative flex-1 overflow-hidden bg-[#EEE6D8] px-5 py-8 max-md:pb-32 md:px-12">
      <h1 className="text-5xl font-extrabold uppercase leading-none md:text-7xl">Enroll</h1>
      <p className="mt-2 font-bold" aria-live="polite">
        {chosen.length}/{MAX_DOMAINS} domains, {picks.length} {picks.length === 1 ? "subdomain" : "subdomains"} picked
      </p>
      {!chip && (
        <p className="mt-2 flex w-fit -rotate-1 items-center gap-1 font-marker text-base">
          Pick a chip to explore
          <MarkerDoodle kind="loopArrow" weight={2.5} className="size-8 rotate-90" />
        </p>
      )}
      <div className={styles.board} data-focus={ !!focus}>
        <svg aria-hidden="true" viewBox="0 0 1000 600" preserveAspectRatio="none" className={styles.traces}>
          {TRACES.map((d) => <path key={d} d={d} />)}
          {( focus) && TRACES.map((d) => <path key={`p${d}`} d={d} pathLength={100} className={styles.current} />)}
        </svg>

        {CHIPS.map((c) => {
          const selected = focus === c.id;
          const faded = !!focus && !selected;
          return (
            <div key={c.id} inert={faded} data-slot={SLOT[c.id]} data-selected={selected} data-faded={faded}
              data-arrived={arrived?.id === c.id} className={styles.chip} style={{ "--ink": c.ink } as CSSProperties}>
              <button type="button" className={styles.label} onClick={() => {
                setFocus(c.id);
                setHovered(null);
              }}>{c.name}</button>
              <div className={styles.cores}>
                {c.subs.map((s, i) => {
                  const key = `${c.id}:${s.id}`;
                  const on = picks.includes(key);
                  return (
                    <button key={s.id} type="button" className={styles.core} data-on={on} data-active={selected && s.id === sub?.id}
                      style={{ animationDelay: `${0.7 + i * 0.25}s` }}
                      onPointerEnter={() => hover(s.id)} onPointerLeave={() => clearTimeout(timer.current)}
                      onFocus={() => setHovered(s.id)}
                      onClick={() => {
                        setFocus(c.id);
                        setHovered(s.id);
                      }}>
                      {s.name}{on ? " ✓" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {chip && sub && (
          <>
            <aside className={styles.sheet} aria-live="polite">
              <p className="font-marker">{chip.name}</p>
              <h2 className="text-3xl font-extrabold uppercase">{sub.name}</h2>
              <p className="mt-2">{sub.about}</p>
              <p className="mt-1 text-sm opacity-75">{sub.tools}</p>
              <button type="button" disabled={locked} aria-pressed={added}
                onClick={() => picksStore.set(added ? picks.filter((p) => p !== key) : [...picks, key])}
                className="mt-4 cursor-pointer bg-[#111] px-5 py-3 text-sm font-extrabold uppercase tracking-[0.18em] text-[#F7F3EA] disabled:cursor-not-allowed disabled:opacity-40">
                {added ? "Remove" : "Add"} {sub.name}
              </button>
              {!locked && !added && !picks.length && (
                <span className="ml-3 inline-flex -rotate-3 items-center gap-1 font-marker text-sm">
                  <MarkerDoodle kind="arrow" weight={2.5} className="size-6 rotate-180" />
                  Start here
                </span>
              )}
              {added && (
                <Link href={`/rounds?domain=${chip.id}`} className="mt-3 flex min-h-11 w-fit -rotate-2 items-center gap-2 font-marker text-lg underline decoration-2 underline-offset-4">
                  Go to Round 01
                  <MarkerDoodle kind="loopArrow" weight={2.5} className="size-8" />
                </Link>
              )}
              {locked && <p className="mt-2 text-sm">Both sockets are full. Remove a domain to add {chip.name}.</p>}
            </aside>
            <div ref={pc} className={styles.pc}>
              <div className={styles.screen} style={{ borderColor: chip.ink }}>
                <div className={styles.eyes} aria-hidden="true"><i /><i /></div>
                <button type="button" onClick={back} className={styles.back}>← All domains</button>
              </div>
              <div className={styles.stand} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
