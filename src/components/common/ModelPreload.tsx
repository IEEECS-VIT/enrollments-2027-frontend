"use client";

import { useEffect } from "react";

export function ModelPreload() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    // These modules prime the same Three.js caches used by the route canvases.
    // Leave rendering and GPU allocation to the page that needs them.
    function warm() {
      void import("@/components/events/three/EventsCanvas").catch(() => {});
      void import("@/components/about/three/InstantCamera").catch(() => {});
    }
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 350);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
