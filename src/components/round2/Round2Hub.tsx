"use client";

import Link from "next/link";
import { useApplications } from "@/components/enroll/useApplications";
import {
  HddFallback,
  MiniDiscFallback,
  UsbDriveFallback,
} from "@/components/round2/models/DeviceFallbacks";
import { Round2AccessNotice } from "./Round2GateCard";
import { ROUND2_SUBMISSION_DEADLINE, type Round2DomainId } from "@/lib/round2Config";
import { useConfig } from "@/lib/usePortal";
import { canViewRound2Task, enrolledBays, type DashboardApplication } from "@/services/round2Api";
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
  const { config, error: configError, loading, refresh } = useConfig();
  const apps = useApplications();

  const cycleBadge = configError
    ? "SERVICE UNAVAILABLE"
    : !config
      ? "CHECKING STATUS..."
      : config.active_round
        ? `ROUND ${config.active_round.number} ${config.active_round.status.toUpperCase()}`
        : "NO ACTIVE ROUND";

  const bays = apps.current && config && !apps.error && !configError
    ? enrolledBays(apps.current.dashboard.applications, config.current_cycle)
    : [];
  const showDeadline = bays.some(({ matching }) => matching.some(canViewRound2Task));

  function badgeForBay(matching: DashboardApplication[]): string {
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
      className={`${styles.stage} ${styles.hub} min-h-[calc(100dvh-var(--navbar-height))] overflow-x-clip px-4 pt-8 sm:px-8 lg:px-12`}
    >
      <div className="mx-auto flex w-full max-w-[124rem] flex-col gap-8 lg:[@media(max-height:820px)]:gap-4">
        <header>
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
            {bays.length > 0 && (
              <div className="flex flex-col items-start gap-2 sm:items-end">
                {showDeadline && (
                  <p className="inline-flex border-2 border-[#111111] bg-[#F7DE55] px-3 py-1 font-display text-xs font-bold uppercase tracking-wide text-[#111111] shadow-[3px_3px_0_#111111] sm:text-sm">
                    Last date of submission: {ROUND2_SUBMISSION_DEADLINE}
                  </p>
                )}
                <p className="max-w-[38ch] font-marker text-lg text-[#111111]/85">
                  {bays.length > 1 && "Pick your domain. "}Open the device to read your brief.
                </p>
              </div>
            )}
          </div>
        </header>

        {bays.length === 0 && (
          <Round2AccessNotice
            hub
            gate={configError || apps.error ? "error" : loading ? null : !apps.user ? "auth_required" : apps.current ? "no_application" : null}
            onRetry={() => { refresh(); if (apps.user) apps.refresh(); }}
          />
        )}
        <div className={`grid gap-x-6 gap-y-14 ${bays.length === 3 ? "md:grid-cols-3" : bays.length === 2 ? "md:grid-cols-2" : ""}`}>
          {bays.map(({ domain, matching }) => {
            const bay = BAY_COPY[domain.id];
            const statusStamp = badgeForBay(matching);

            return (
              <Link
                key={domain.id}
                href={domain.route}
                className={styles.bay}
                style={{ "--accent": domain.ink, "--tilt": bay.tilt } as React.CSSProperties}
              >
                <div className="flex items-center justify-center font-display text-xs font-bold tracking-wide xl:text-sm">
                  <span className={styles.status}>{statusStamp}</span>
                </div>
                <div className={styles.device} data-device={domain.id}>
                  {domain.id === "tech" && <HddFallback open={false} />}
                  {domain.id === "design" && <MiniDiscFallback open={false} />}
                  {domain.id === "management" && <UsbDriveFallback open={false} />}
                </div>
                <h2 className="font-display text-[clamp(1.875rem,3.5vw,4rem)] font-extrabold uppercase leading-none tracking-tight">
                  {domain.name}
                </h2>
                <p className="mt-3 max-w-[26ch] text-base font-bold leading-snug xl:text-lg">{bay.requirement}</p>
                <span className={styles.bayAction}>{bay.cta}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
