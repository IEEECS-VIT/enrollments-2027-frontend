"use client";

import { useState } from "react";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { Round2AccessNotice, Round2LockedCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { UsbDriveFallback } from "@/components/round2/models/DeviceFallbacks";
import { UsbDriveModel } from "@/components/round2/models/UsbDriveModel";
import { StorageCanvas } from "@/components/round2/models/StorageCanvas";
import { useRound2Session } from "@/hooks/useRound2Session";
import { ROUND2_DOMAINS } from "@/lib/round2Config";
import { extractUrlsFromText, subdomainCodeToTrackId } from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.management;

export function ManagementGdPage() {
  const session = useRound2Session("management");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [manualTrack, setManualTrack] = useState<{ appId: string | null; trackId: string } | null>(null);

  const selectedAppId = session.selectedApp?.id ?? null;
  const selectedSubCode = session.selectedApp?.subdomain_code ?? null;

  const mappedTrackId = selectedSubCode ? subdomainCodeToTrackId(selectedSubCode) : null;
  const defaultTrackId =
    mappedTrackId && CONFIG.tracks.some((t) => t.id === mappedTrackId)
      ? mappedTrackId
      : CONFIG.tracks[0].id;
  const trackId = manualTrack?.appId === selectedAppId ? manualTrack.trackId : defaultTrackId;

  const handleToggleDevice = () => {
    const next = !deviceOpen;
    setDeviceOpen(next);
  };

  const calendlyUrl =
    mappedTrackId === "events"
      ? "https://calendly.com/kapoorsoumil/ieee-cs-enrollments-round-2"
      : mappedTrackId === "pnm"
        ? "https://calendly.com/aniketbhayana/ieee-cs-pnm-r2-clone"
        : session.attemptQuestions
            .flatMap(([, task]) => extractUrlsFromText(task.question))
            .find(({ url }) => /^https:\/\/(?:www\.)?calendly\.com\//i.test(url))?.url ?? CONFIG.externalCalendlyUrl;
  const activeSubLabel = mappedTrackId?.toUpperCase() ?? "PNM & EVENTS";
  const showBookingCard = !session.loading && session.gate === null && !session.result;

  if (!session.selectedApp) {
    return <Round2AccessNotice gate={session.gate} onRetry={session.refreshAll} />;
  }

  return (
    <section
      aria-label="Management Round 2 group discussion"
      className={`${styles.stage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1
              className="relative w-fit font-display text-[clamp(1.75rem,8vw,2.6rem)] lg:text-[clamp(2.6rem,4.4vw,4.2rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              Management R2
              <svg
                aria-hidden="true"
                viewBox="0 0 260 16"
                preserveAspectRatio="none"
                className="mt-1.5 block h-3.5 w-full"
              >
                <path
                  d="M2 11 C64 2 132 14 192 6 S240 10 258 8"
                  fill="none"
                  stroke="#FF5A1F"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
          </div>
          <MediaNavStrip bays={session.bays} active="management" />
        </header>

        <ApplicationSwitcher
          applications={session.applications}
          selectedAppId={selectedAppId}
          onSelect={session.setSelectedAppId}
          accentInk={CONFIG.ink}
        />

        {session.taskVisible && mappedTrackId === "pnm" && (
          <p className="text-lg font-extrabold leading-tight text-[#111111] sm:text-xl">
            <span className="text-[#B83507]">PnM GD</span> &mdash; Log in to Calendly with your personal email address only.
          </p>
        )}

        {session.taskVisible && (
          <TaskDevicePanel
            config={CONFIG}
            open={deviceOpen}
            onToggle={handleToggleDevice}
            activeTrackId={trackId}
            onTrackChange={selectedAppId ? undefined : (next) => setManualTrack({ appId: selectedAppId, trackId: next })}
            verified={Boolean(session.result)}
            actionLabelClosed="SWIVEL USB & READ GD BRIEF"
            actionLabelOpen="CLOSE USB CAP"
            markerPrompt="flip the drive for group discussion details"
            deadlineIso={session.round2?.expires_at ?? null}
            attemptQuestions={session.attemptQuestions}
            attemptLoading={session.attemptLoading}
            attemptStartedAt={session.attempt?.started_at ?? session.round2?.started_at ?? null}
          >
            <StorageCanvas
              ariaLabel={deviceOpen ? "Close Management Round 2 USB drive" : "Open Management Round 2 USB drive"}
              onActivate={() => {
                getDriveSound().usbFlip();
                handleToggleDevice();
              }}
              fallback={<UsbDriveFallback open={deviceOpen} />}
              cameraPosition={[0.15, 0.6, 6.8]}
              fov={34}
              shadowY={-1.15}
            >
              <UsbDriveModel open={deviceOpen} booked={Boolean(session.result)} />
            </StorageCanvas>
          </TaskDevicePanel>
        )}

        {session.loading && (
          <div role="status" className="border-2 border-[#111111] bg-[#FAF6F3] px-6 py-5 font-display text-sm font-bold tracking-wide text-[#111111]/75 shadow-[6px_7px_0_#111111]">
            Loading your Round 2 status...
          </div>
        )}

        {!session.loading && session.result && (
          <Round2ResultCard result={session.result} domainName={CONFIG.name} accentInk={CONFIG.ink} />
        )}

        {!session.loading && !session.result && session.gate && (
          <Round2LockedCard
            application={session.selectedApp}
            applications={session.bays.flatMap((bay) => bay.matching)}
            gate={session.gate}
            errorMessage={session.errorMessage || undefined}
            domainName={CONFIG.name}
            accentInk={CONFIG.ink}
            onRetry={session.refreshAll}
          />
        )}

        {showBookingCard && (
          <div className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] bg-[#18181B] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="inline-block size-3 border border-[#FAF6F3] bg-[#FF5A1F]" aria-hidden="true" />
                <span className="font-display text-sm font-bold tracking-wide">
                  GROUP DISCUSSION · {activeSubLabel}
                </span>
              </div>
              <span className="font-display text-xs font-bold tracking-wide text-[#F7DE55]">
                {calendlyUrl ? "BOOK VIA CALENDLY" : "SLOTS PENDING"}
              </span>
            </div>

            <div className="grid gap-8 p-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:p-8">
              <div className="space-y-5">
                <div>
                  <h2
                    className="mt-1 font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-[#111111]"
                    style={{ fontVariationSettings: '"wdth" 75' }}
                  >
                    Group Discussion Round
                  </h2>
                  <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-[#111111]/85 sm:text-lg">
                    Management Round 2 for <strong>PnM</strong> and <strong>Events</strong> is a live group
                    discussion. There is no file upload or link form to submit here: simply pick your
                    preferred time slot on Calendly and check your invite for the confirmed details.
                  </p>
                </div>

                <ul className="grid gap-3 sm:grid-cols-2">
                  <li className="border-2 border-[#111111] bg-[#FAF6F3] p-4">
                    <p className="font-display text-xs font-bold tracking-wide text-[#FF5A1F]">PNM</p>
                    <p className="mt-1.5 text-base leading-relaxed text-[#111111]/85 sm:text-lg">
                      Outreach strategy, publicity campaigns, social media instincts, and content ideas.
                    </p>
                  </li>
                  <li className="border-2 border-[#111111] bg-[#FAF6F3] p-4">
                    <p className="font-display text-xs font-bold tracking-wide text-[#FF5A1F]">EVENTS</p>
                    <p className="mt-1.5 text-base leading-relaxed text-[#111111]/85 sm:text-lg">
                      Event planning, logistics, on-spot problem solving, and hosting workshops or hackathons.
                    </p>
                  </li>
                </ul>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {calendlyUrl ? (
                    <a
                      href={calendlyUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => getDriveSound().stampPunch()}
                      className="inline-flex cursor-pointer items-center gap-3 border-2 border-[#111111] bg-[#FF5A1F] px-7 py-4 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[5px_5px_0_#111111] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                    >
                      BOOK {activeSubLabel} GD ON CALENDLY <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <div className="border-2 border-dashed border-[#111111] bg-[#FFEBE3] px-5 py-3.5 text-sm font-semibold text-[#111111]">
                      The Calendly booking link will appear here once slots are published.
                    </div>
                  )}
                </div>
              </div>

              <aside className="flex flex-col justify-between gap-5 border-t-2 border-dashed border-[#111111]/35 pt-6 md:border-l-2 md:border-t-0 md:pl-7 md:pt-0">
                <div>
                  <p className="font-display text-base font-bold tracking-wide text-[#111111]/70 sm:text-lg">
                    BEFORE YOU BOOK
                  </p>
                  <ul className="mt-3 space-y-2.5 text-base leading-relaxed text-[#111111]/85 sm:text-lg">
                    <li className="flex items-start gap-2.5">
                      <span className="font-bold text-[#FF5A1F]">+</span>
                      {mappedTrackId === "pnm" ? (
                        <strong>Use only your personal email address for Calendly.</strong>
                      ) : (
                        <span>Book using the same name and @vitstudent.ac.in email from your enrollment.</span>
                      )}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-bold text-[#FF5A1F]">+</span>
                      <span>Your exact date, time, and venue or call link arrive via your Calendly confirmation.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-bold text-[#FF5A1F]">+</span>
                      <span>Pick a slot that does not clash with classes or labs, and arrive a few minutes early.</span>
                    </li>
                  </ul>
                </div>

                <div className="border-2 border-[#111111] bg-[#FFEBE3] p-4">
                  <p className="font-display text-base font-bold tracking-wide text-[#B83507] sm:text-lg">
                    BOTH SUBDOMAINS
                  </p>
                  <p className="mt-1.5 text-base leading-relaxed text-[#111111] sm:text-lg">
                    Applied to both PnM and Events? Switch applications at the top to check each Round 2 status.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
