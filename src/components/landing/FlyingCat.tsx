"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

// Drop the GIF (cat + rainbow trail, cat facing right) at this path.
const SRC = "/landingPage/nyan-cat.gif";
// It's an easter egg: every 20-40 s there is a small chance it shows up, so
// most short visits never see it.
const MIN_WAIT = 20;
const MAX_WAIT = 40;
const CHANCE = 0.08;

/** Once in a while, the cat streaks across the hero at a random height and direction. */
export function FlyingCat() {
  const rootRef = useRef<HTMLDivElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  // A cached image can finish before hydration, so onLoad never fires.
  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const check = () => {
      if (img.complete && img.naturalWidth > 0) setReady(true);
    };
    check();
    img.addEventListener("load", check);
    return () => img.removeEventListener("load", check);
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      const flyer = flyerRef.current;
      if (!ready || !root || !flyer) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      let next: gsap.core.Tween | gsap.core.Timeline | null = null;

      const fly = () => {
        const w = root.clientWidth;
        const h = root.clientHeight;
        const size = flyer.offsetWidth;
        const leftToRight = Math.random() < 0.5;
        const y = gsap.utils.random(h * 0.08, h * 0.75);
        const rise = gsap.utils.random(-h * 0.15, h * 0.15);
        const duration = gsap.utils.random(5, 8);

        gsap.set(flyer, {
          autoAlpha: 1,
          x: leftToRight ? -size : w,
          y,
          scaleX: leftToRight ? 1 : -1,
        });
        next = gsap
          .timeline({ onComplete: schedule })
          .to(flyer, { x: leftToRight ? w : -size, duration, ease: "none" }, 0)
          .to(flyer, { y: y + rise, duration, ease: "sine.inOut" }, 0)
          .set(flyer, { autoAlpha: 0 });
      };

      const schedule = () => {
        next = gsap.delayedCall(gsap.utils.random(MIN_WAIT, MAX_WAIT), () => {
          if (Math.random() < CHANCE) fly();
          else schedule();
        });
      };

      schedule();
      return () => next?.kill();
    },
    { scope: rootRef, dependencies: [ready] },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[240] overflow-hidden"
    >
      <div ref={flyerRef} className="invisible absolute top-0 left-0 w-[clamp(90px,11vw,170px)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- animated GIF, keep it unoptimised */}
        <img
          ref={imgRef}
          src={SRC}
          alt=""
          className="block h-auto w-full [image-rendering:pixelated]"
        />
      </div>
    </div>
  );
}
