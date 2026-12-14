"use client";

import { useEffect, useRef } from "react";
import { GRAFFITI_FONTS } from "@/components/events/graffitiFonts";

const FPS = 12;
const INKS = ["#F26BE0", "#2BD9FF", "#E8B83A", "#EFE7D6"];

export function TapeTag({ title, active }: { title: string; active: boolean }) {
  const pink = useRef<SVGRectElement>(null);
  const cyan = useRef<SVGRectElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const stars = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    if (!active) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    let f = 0;
    const frame = () => {
      const a = rnd(-5, 5);
      const b = rnd(-5, 5);
      pink.current?.setAttribute("transform", `translate(${a} ${b})`);
      cyan.current?.setAttribute("transform", `translate(${-a} ${-b})`);
      stars.current.forEach((s, k) => {
        if (!s) return;
        const on = Math.random() < 0.7;
        s.setAttribute("opacity", on ? "1" : "0");
        s.setAttribute("transform", `translate(${k % 2 ? rnd(300, 340) : rnd(-30, 10)} ${rnd(-20, 190)}) scale(${rnd(0.5, 1.2)})`);
        s.setAttribute("fill", INKS[Math.floor(Math.random() * INKS.length)]);
      });
      if (word.current && f % 2 === 0) {
        word.current.style.fontFamily = GRAFFITI_FONTS[Math.floor(f / 2) % GRAFFITI_FONTS.length];
      }
      f += 1;
    };
    frame();
    if (still) return;
    const id = window.setInterval(frame, 1000 / FPS);
    return () => window.clearInterval(id);
  }, [active]);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute -inset-4 transition-opacity duration-150 ${active ? "opacity-100" : "opacity-0"}`}>
      <svg viewBox="0 0 320 175" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <filter id="spray-edge">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" />
          </filter>
        </defs>
        <g filter="url(#spray-edge)" fill="none" strokeWidth="6" strokeLinejoin="round">
          <rect ref={pink} x="4" y="4" width="312" height="167" rx="14" stroke="#F26BE0" />
          <rect ref={cyan} x="4" y="4" width="312" height="167" rx="14" stroke="#2BD9FF" style={{ mixBlendMode: "screen" }} />
        </g>
        {[0, 1, 2, 3].map((k) => (
          <path
            key={k}
            ref={(el) => {
              stars.current[k] = el;
            }}
            d="M0 -16 Q0 0 9 0 Q0 0 0 16 Q0 0 -9 0 Q0 0 0 -16 Z"
            opacity="0"
          />
        ))}
      </svg>
      <span
        ref={word}
        className="absolute -right-6 -top-10 max-w-[90%] -rotate-6 text-right text-[clamp(2.2rem,4vw,3.4rem)] leading-[0.9] text-[#F26BE0] [paint-order:stroke_fill] [-webkit-text-stroke:6px_#111114] [text-shadow:4px_4px_0_#2BD9FF]"
        style={{ fontFamily: GRAFFITI_FONTS[0] }}
      >
        {title}
      </span>
    </div>
  );
}
