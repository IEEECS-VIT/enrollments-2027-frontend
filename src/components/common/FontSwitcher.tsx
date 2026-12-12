"use client";

import { useEffect, useSyncExternalStore } from "react";

// Fonts being tried out. Each id (other than "default") matches an
// html[data-font=...] rule in globals.css.
const FONTS = [
  { id: "default", label: "DEFAULT" },
  { id: "bricolage", label: "BRICOLAGE" },
  { id: "national-park", label: "NATIONAL PARK" },
] as const;

type FontId = (typeof FONTS)[number]["id"];

const STORAGE_KEY = "font-preview";
const listeners = new Set<() => void>();

const fontStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get(): FontId {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return FONTS.some((f) => f.id === saved) ? (saved as FontId) : "default";
  },
  getServer: (): FontId => "default",
  set(id: FontId) {
    window.localStorage.setItem(STORAGE_KEY, id);
    listeners.forEach((listener) => listener());
  },
};

/** A small floating button that cycles the whole site through candidate fonts. */
export function FontSwitcher() {
  const font = useSyncExternalStore(fontStore.subscribe, fontStore.get, fontStore.getServer);

  useEffect(() => {
    const root = document.documentElement;
    if (font === "default") delete root.dataset.font;
    else root.dataset.font = font;
  }, [font]);

  const next = () => {
    const index = FONTS.findIndex((f) => f.id === font);
    fontStore.set(FONTS[(index + 1) % FONTS.length].id);
  };

  const label = FONTS.find((f) => f.id === font)?.label ?? "DEFAULT";

  return (
    <button
      type="button"
      onClick={next}
      title="Try another font"
      className="fixed bottom-3 left-3 z-[1000] border border-[#111111] bg-[#FAF6F3] px-2.5 py-1 text-[11px] tracking-[0.2em] text-[#111111] hover:bg-[#F5D33F]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
      style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" }}
    >
      FONT: {label} ↻
    </button>
  );
}
