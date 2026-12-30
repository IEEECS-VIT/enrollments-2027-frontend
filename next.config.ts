import { existsSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { PLAYLIST } from "./src/lib/music";

// Clickjacking protection and feature limits for every route. Framing is limited
// to this site so a same-origin Round 2 task PDF can still be embedded.
// The camera is used by Round 1 proctoring and fullscreen by the quiz guard.
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), fullscreen=(self), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
  },
];

export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD && process.env.VERCEL_ENV === "production") {
    const missing = PLAYLIST.filter(({ src }) => !existsSync(`public${src}`));
    if (missing.length) {
      throw new Error(`Supply the missing MP3s before deploying: ${missing.map(t => t.src).join(", ")}`);
    }
  }
  return {
    async headers() {
      return [{ source: "/:path*", headers: securityHeaders }];
    },
  };
}
