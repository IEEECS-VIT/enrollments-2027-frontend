"use client";

import Link from "next/link";
import { useApplications } from "@/components/enroll/useApplications";
import {
  HddFallback,
  MiniDiscFallback,
  UsbDriveFallback,
} from "@/components/round2/models/DeviceFallbacks";
import { ROUND2_DOMAIN_LIST, type Round2DomainId } from "@/lib/round2Config";
import { useConfig } from "@/lib/usePortal";
import { matchApplicationsForBay } from "@/services/round2Api";
import styles from "./round2.module.css";

const BAY_COPY: Record<Round2DomainId, { requirement: string; cta: string; tilt: string }> = {
  tech: {
    requirement: "GitHub repository + optional Drive or demo links",
    cta: "OPEN TECH BAY →",
    tilt: "-0.8deg",
  },
  design: {
    requirement: "Figma link + optional Drive, reel, or asset links",
    cta: "OPEN DESIGN BAY →",
    tilt: "0.7deg",
  },
  management: {
    requirement: "PnM & Events group discussion · book on Calendly",
    cta: "OPEN MANAGEMENT BAY →",
    tilt: "-0.5deg",
  },
};

export function Round2Hub() {
  const { config, error: configError } = useConfig();
  const apps = useApplications();

  const cycleBadge = configError
    ? "SERVICE UNAVAILABLE"
    : !config
      ? "CHECKING STATUS..."
      : config.active_round
        ? `ROUND ${config.active_round.number} ${config.active_round.status.toUpperCase()}`
        : "NO ACTIVE ROUND";

  function badgeForBay(domainId: Round2DomainId): string {
    if (apps.error || configError) return "UNAVAILABLE";
    if (!apps.current) return apps.user ? "CHECKING" : "SIGN IN";
    const matching = matchApplicationsForBay(apps.current.dashboard.applications, domainId)
      .filter(app => app.cycle === config?.current_cycle);
    if (!matching.length) return "NOT ENROLLED";
    const states = matching
      .map((app) => app.rounds.find((r) => r.number === 2)?.state)
      .filter((s): s is string => Boolean(s));
    if (states.includes("qualified")) return "QUALIFIED";
    if (states.includes("awaiting_result")) return "SUBMITTED";
    if (states.includes("in_progress") || states.includes("available")) return "OPEN";
    if (states.includes("locked")) return "LOCKED";
    if (states.includes("expired")) return "CLOSED";
    return states[0]?.replaceAll("_", " ").toUpperCase() || "CLOSED";
  }

  return (
    <section
      aria-label="Round 2 domain bays"
      className={`${styles.stage} min-h-[calc(100dvh-var(--navbar-height))] px-4 py-8 sm:px-8 lg:px-12 lg:py-14`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <header className="border-b-2 border-[#111111] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              IEEE-CS VIT · STORAGE ARCHIVE
            </p>
            <span className="-rotate-2 bg-[#e4f24a] px-3 py-1 font-marker text-sm sm:text-lg text-[#111111]">
              {cycleBadge}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1
              className="relative w-fit font-display text-[clamp(3rem,7vw,6rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              Round 2
              <svg
                aria-hidden="true"
                viewBox="0 0 240 16"
                preserveAspectRatio="none"
                className="mt-1.5 block h-3.5 w-full"
              >
                <path
                  d="M2 10 C60 2 128 15 186 7 S224 9 238 8"
                  fill="none"
                  stroke="#F7DE55"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d="M2 10 C60 2 128 15 186 7 S224 9 238 8"
                  fill="none"
                  stroke="#111111"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
            <p className="max-w-[38ch] bg-[#eee6d8]/90 px-2 font-marker text-lg text-[#111111]/85">
              pick your domain bay. crack open the device to read the brief, then continue.
            </p>
          </div>
        </header>

        <div className="grid gap-8 md:grid-cols-3">
          {ROUND2_DOMAIN_LIST.map((domain, index) => {
            const bay = BAY_COPY[domain.id];
            const statusStamp = badgeForBay(domain.id);

            return (
              <Link
                key={domain.id}
                href={domain.route}
                className="group relative flex flex-col border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111] transition-transform duration-200 hover:-translate-y-1.5 hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                style={{ transform: `rotate(${bay.tilt})` }}
              >
                <span
                  aria-hidden="true"
                  className={`${styles.maskingTape} -top-3.5 left-1/2 -translate-x-1/2 ${
                    index === 1 ? "rotate-2" : "-rotate-2"
                  }`}
                />

                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] px-4 py-2.5 text-[#FAF6F3]"
                  style={{ backgroundColor: domain.ink }}
                >
                  <span className="font-display text-xs font-bold tracking-wide">
                    BAY 0{index + 1} · {domain.shortLabel}
                  </span>
                  <span className="border border-[#111111] bg-[#F7DE55] px-2 py-0.5 font-display text-xs font-bold tracking-wide text-[#111111]">
                    {statusStamp}
                  </span>
                </div>

                <div className="flex h-[210px] items-center justify-center border-b-2 border-dashed border-[#111111]/35 bg-[#EEE6D8]/70 p-3 transition-transform duration-200 group-hover:scale-[1.03]">
                  {domain.id === "tech" && <HddFallback open={false} />}
                  {domain.id === "design" && <MiniDiscFallback open={false} />}
                  {domain.id === "management" && <UsbDriveFallback open={false} />}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="font-display text-xs font-bold tracking-wide text-[#111111]/60">
                    {domain.deviceName}
                  </p>
                  <h2
                    className="mt-1 font-display text-3xl font-extrabold uppercase leading-none text-[#111111]"
                    style={{ fontVariationSettings: '"wdth" 75' }}
                  >
                    {domain.name}
                  </h2>
                  <p className="mt-2.5 text-sm leading-snug text-[#111111]/80">
                    {bay.requirement}
                  </p>

                  <span className="mt-auto w-fit pt-5 font-marker text-base text-[#111111] underline decoration-2 underline-offset-4 group-hover:decoration-[#F7DE55]">
                    {bay.cta}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
