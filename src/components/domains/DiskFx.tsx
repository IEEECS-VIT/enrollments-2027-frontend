"use client";

import { useEffect, useRef } from "react";

// Same outline as the disk shell in FloppyDisk (viewBox 300 x 310).
const SHELL = "M14 4 H270 L296 30 V292 Q296 306 282 306 H18 Q4 306 4 292 V18 Q4 4 14 4 Z";
const COLORS = ["#FF4FA3", "#7A5CFA", "#2FDB8F", "#E4F24A", "#111111", "#2BD9FF"];
const LINES = 18;
const FPS = 12;

export type DiskFxMode = "hover" | "open" | null;

/**
 * Comic-book energy around a disk, on twelve frames a second like Spider-Verse:
 * hovered, it gets a bright neon outline printed slightly off-register;
 * opened, jittery speed lines and glitch slashes burst out around it.
 */
export function DiskFx({ mode }: { mode: DiskFxMode }) {
  const pinkRef = useRef<SVGPathElement>(null);
  const cyanRef = useRef<SVGPathElement>(null);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);

  useEffect(() => {
    if (!mode) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);

    const frame = () => {
      // Misregistered outline: the two inks never sit exactly on top of each other.
      const a = rnd(-4, 4);
      const b = rnd(-4, 4);
      pinkRef.current?.setAttribute("transform", `translate(${a} ${b})`);
      cyanRef.current?.setAttribute("transform", `translate(${-a} ${-b})`);

      lineRefs.current.forEach((line) => {
        if (!line) return;
        if (mode !== "open") {
          line.setAttribute("opacity", "0");
          return;
        }
        // A fresh burst every frame: random direction, distance and length.
        const angle = Math.random() * Math.PI * 2;
        const r0 = rnd(175, 215);
        const len = rnd(25, 110);
        const cx = 150 + Math.cos(angle) * r0;
        const cy = 155 + Math.sin(angle) * r0;
        // Mostly radial, sometimes a slash across the grain.
        const tilt = Math.random() < 0.25 ? angle + Math.PI / 2 : angle;
        line.setAttribute("x1", String(cx));
        line.setAttribute("y1", String(cy));
        line.setAttribute("x2", String(cx + Math.cos(tilt) * len));
        line.setAttribute("y2", String(cy + Math.sin(tilt) * len));
        line.setAttribute("stroke", COLORS[Math.floor(Math.random() * COLORS.length)]);
        line.setAttribute("stroke-width", String(rnd(2, 7)));
        line.setAttribute("opacity", Math.random() < 0.8 ? "1" : "0");
      });
    };

    frame();
    if (still) return;
    const timer = window.setInterval(frame, 1000 / FPS);
    return () => window.clearInterval(timer);
  }, [mode]);

  if (!mode) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="-120 -124 540 558"
      className="pointer-events-none absolute"
      style={{ left: "-40%", top: "-40%", width: "180%", height: "180%", overflow: "visible" }}
    >
      {Array.from({ length: LINES }, (_, i) => (
        <line
          key={i}
          ref={(el) => {
            lineRefs.current[i] = el;
          }}
          strokeLinecap="round"
          opacity="0"
        />
      ))}
      <path ref={cyanRef} d={SHELL} fill="none" stroke="#2BD9FF" strokeWidth="7" strokeLinejoin="round" />
      <path ref={pinkRef} d={SHELL} fill="none" stroke="#FF4FA3" strokeWidth="7" strokeLinejoin="round" />
      <path d={SHELL} fill="none" stroke="#FFF35C" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

const GLITCH_CHECK_MS = 4000;
const GLITCH_CHANCE = 0.03;
const GLITCH_FRAMES = 7;

/**
 * Now and then (rarely) the disk glitches like Miles: it jumps sideways, splits
 * into pink and cyan copies and gets torn by bars, for about half a second.
 */
export function DiskGlitch({ faceRef }: { faceRef: React.RefObject<HTMLDivElement | null> }) {
  const pinkRef = useRef<HTMLDivElement>(null);
  const cyanRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frameTimer = 0;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const reset = () => {
      if (faceRef.current) faceRef.current.style.transform = "";
      for (const el of [pinkRef.current, cyanRef.current, barsRef.current]) if (el) el.style.opacity = "0";
    };
    const glitch = () => {
      let n = 0;
      frameTimer = window.setInterval(() => {
        if (++n > GLITCH_FRAMES) {
          window.clearInterval(frameTimer);
          reset();
          return;
        }
        const dx = rnd(-14, 14);
        if (faceRef.current) faceRef.current.style.transform = `translateX(${dx}px) skewX(${rnd(-6, 6)}deg)`;
        if (pinkRef.current) {
          pinkRef.current.style.opacity = "0.75";
          pinkRef.current.style.transform = `translate(${dx + rnd(6, 16)}px, ${rnd(-4, 4)}px)`;
        }
        if (cyanRef.current) {
          cyanRef.current.style.opacity = "0.75";
          cyanRef.current.style.transform = `translate(${dx - rnd(6, 16)}px, ${rnd(-4, 4)}px)`;
        }
        if (barsRef.current) {
          barsRef.current.style.opacity = "1";
          const colors = ["#111", "#FF4FA3", "#2BD9FF", "#E4F24A"];
          barsRef.current.style.background = Array.from({ length: 3 }, () => {
            const top = rnd(0, 92);
            const h = rnd(2, 9);
            const c = colors[Math.floor(Math.random() * colors.length)];
            return `linear-gradient(${c}, ${c}) ${rnd(-20, 20)}% ${top}% / ${rnd(60, 120)}% ${h}% no-repeat`;
          }).join(", ");
        }
      }, 70);
    };
    const check = window.setInterval(() => {
      if (Math.random() < GLITCH_CHANCE) glitch();
    }, GLITCH_CHECK_MS + Math.random() * 1500);
    return () => {
      window.clearInterval(check);
      window.clearInterval(frameTimer);
      reset();
    };
  }, [faceRef]);

  const ghost = (color: string): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    clipPath: GHOST_SHELL,
    background: color,
    mixBlendMode: "multiply",
    opacity: 0,
    pointerEvents: "none",
  });
  return (
    <>
      <div ref={cyanRef} aria-hidden="true" style={ghost("#2BD9FF")} />
      <div ref={pinkRef} aria-hidden="true" style={ghost("#FF4FA3")} />
      <div ref={barsRef} aria-hidden="true" style={{ ...ghost("transparent"), mixBlendMode: "normal" }} />
    </>
  );
}

const GHOST_SHELL = "polygon(3% 1.3%, 90% 1.3%, 98.7% 9.7%, 98.7% 97%, 97% 98.7%, 3% 98.7%, 1.3% 97%, 1.3% 3%)";
