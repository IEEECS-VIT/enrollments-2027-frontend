import { existsSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { PLAYLIST } from "./src/lib/music";

export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD && process.env.VERCEL_ENV === "production") {
    const missing = PLAYLIST.filter(({ src }) => !existsSync(`public${src}`));
    if (missing.length) {
      throw new Error(`Supply the missing MP3s before deploying: ${missing.map(t => t.src).join(", ")}`);
    }
  }
  return {};
}
