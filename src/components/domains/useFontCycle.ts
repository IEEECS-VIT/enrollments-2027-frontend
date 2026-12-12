"use client";

import { useEffect } from "react";
import type { RefObject } from "react";
import { LETTERING_FONTS } from "@/components/domains/letteringFonts";

const FLICK_MS = 170;

/**
 * While `active`, flick the element's font through the lettering styles, a
 * few frames a second like a hand-animated title; settle back when it stops.
 */
export function useFontCycle(
  ref: RefObject<HTMLElement | SVGElement | null>,
  active: boolean,
  /** The font it rests in when not flicking. */
  base: string = LETTERING_FONTS[0],
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.fontFamily = base;
      return;
    }
    let i = 0;
    const timer = window.setInterval(() => {
      i = (i + 1) % LETTERING_FONTS.length;
      el.style.fontFamily = LETTERING_FONTS[i];
    }, FLICK_MS);
    return () => {
      window.clearInterval(timer);
      el.style.fontFamily = base;
    };
  }, [ref, active, base]);
}
