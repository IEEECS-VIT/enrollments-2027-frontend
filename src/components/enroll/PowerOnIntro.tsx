"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CHIPS } from "@/lib/subdomains";
import styles from "./PowerOnIntro.module.css";

const HOLD_MS = 3000;
const EXIT_MS = 450;

// Same left / centre / right order as the board.
const ORDER = ["management", "tech", "design"];
const CENTRES = [250, 550, 850];
// Traces run well past the 1100 x 700 frame so they reach the screen edges.
const TRACES = [
  "M-800 200H40L100 260H130",
  "M1900 200H1060L1000 260H970",
  "M250 1400V500",
  "M550 1400V500",
  "M850 1400V500",
];
const PINS = Array.from({ length: 12 }, (_, i) => 214 + i * 23);

type Phase = "boot" | "leaving" | "done";

/** Plays the power-on screen, then hands over to the enroll page. */
export function PowerOnIntro({ children, skip = false }: { children: ReactNode; skip?: boolean }) {
  // Read once, on arrival: moving between domains later never replays or cuts the boot.
  const [skipped] = useState(skip);
  const [phase, setPhase] = useState<Phase>(skipped ? "done" : "boot");

  useEffect(() => {
    if (skipped) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leave = window.setTimeout(() => setPhase("leaving"), reduce ? 0 : HOLD_MS);
    const done = window.setTimeout(() => setPhase("done"), reduce ? 0 : HOLD_MS + EXIT_MS);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
    };
  }, [skipped]);

  const chips = ORDER.flatMap((id) => CHIPS.filter((c) => c.id === id));
  let switched = 0; // cores light one after another across all three chips

  return (
    <div className="grid flex-1 grid-cols-1">
      {phase !== "boot" && (
        <div className={`${styles.page} col-start-1 row-start-1 flex min-w-0 flex-col`}>{children}</div>
      )}

      {phase !== "done" && (
        <div
          role="status"
          className={`${styles.boot} ${phase === "leaving" ? styles.leaving : ""} relative z-10 col-start-1 row-start-1 min-h-[calc(100dvh-var(--navbar-height))] overflow-hidden motion-reduce:hidden`}
        >
          <span className="sr-only">Loading enrollment</span>
          <svg aria-hidden="true" viewBox="0 0 1100 700" overflow="visible" className="absolute inset-0 h-full w-full">
            {TRACES.map((d) => (
              <g key={d}>
                <path d={d} className={styles.trace} />
                <path d={d} pathLength={100} className={styles.current} />
              </g>
            ))}

            {chips.map((chip, n) => {
              const x = CENTRES[n] - 120;
              const columns = chip.subs.length > 2 ? 2 : 1;
              const width = columns === 2 ? 100 : 212;
              return (
                <g key={chip.id}>
                  {PINS.map((y) => (
                    <g key={y} fill="#8f8a83">
                      <rect x={x - 14} y={y} width="14" height="8" />
                      <rect x={x + 240} y={y} width="14" height="8" />
                    </g>
                  ))}
                  <rect x={x} y="200" width="240" height="300" fill="#1b1b1b" />
                  <rect x={x + 14} y="214" width="212" height="56" fill="#f7f3ec" />
                  <rect x={x + 14} y="214" width="212" height="7" style={{ fill: chip.ink } as CSSProperties} />
                  <text x={x + 120} y="253" textAnchor="middle" fontSize="22" fill="#111" className="font-display font-extrabold uppercase">
                    {chip.name}
                  </text>

                  {chip.subs.map((sub, i) => {
                    const cx = x + 14 + (i % columns) * 112;
                    const cy = 284 + Math.floor(i / columns) * 92;
                    const delay = `${0.6 + switched++ * 0.25}s`;
                    return (
                      <g key={sub.id}>
                        <rect x={cx} y={cy} width={width} height="80" fill="#4a4946" />
                        <g className={styles.lit} style={{ animationDelay: delay }}>
                          <rect x={cx} y={cy} width={width} height="80" fill="#f7f3ec" />
                          <rect x={cx} y={cy + 75} width={width} height="5" fill="#c99a4b" />
                        </g>
                        <text x={cx + width / 2} y={cy + 47} textAnchor="middle" fontSize="20" fill="#111" className="font-display font-extrabold uppercase">
                          {sub.name}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
