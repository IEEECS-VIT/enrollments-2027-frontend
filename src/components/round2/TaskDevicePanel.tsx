"use client";

import { useState, type ReactNode } from "react";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import type { Round2DomainConfig } from "@/lib/round2Config";
import { extractUrlsFromText } from "@/services/round2Api";
import type { AttemptQuestion } from "@/types/api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

interface TaskDevicePanelProps {
  config: Round2DomainConfig;
  open: boolean;
  onToggle: () => void;
  activeTrackId: string;
  onTrackChange: (trackId: string) => void;
  verified?: boolean;
  actionLabelClosed: string;
  actionLabelOpen: string;
  markerPrompt: string;
  attemptQuestions?: [string, AttemptQuestion][];
  attemptLoading?: boolean;
  attemptStartedAt?: string | null;
  children: ReactNode;
}

function downloadBriefDocument(config: Round2DomainConfig, trackIndex: number) {
  const track = config.tracks[trackIndex] ?? config.tracks[0];
  const content = [
    `IEEE-CS VIT VELLORE · ENROLLMENTS 2027`,
    `ROUND 2 BRIEF · ${config.name.toUpperCase()} (${track.label})`,
    `========================================================`,
    ``,
    `Device:   ${config.deviceName} (${config.deviceSerial})`,
    `File:     ${config.taskFileLabel}`,
    `Deadline: ${config.deadlineLabel}`,
    `Estimate: ${track.timeEstimate}`,
    ``,
    `TASK: ${track.title}`,
    ``,
    track.summary,
    ``,
    `DELIVERABLES:`,
    ...track.deliverables.map((item, i) => `  ${i + 1}. ${item}`),
    ``,
    `REFERENCE RESOURCES:`,
    ...track.resources.map((r) => `  - [${r.kind}] ${r.label}: ${r.href}`),
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${config.id}-round2-${track.id}-brief.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Houses the clickable 3D storage device prominently above all links, PDFs, and forms.
 * Clicking opens the mechanical lid, shutter, or cap and unfolds the task brief underneath.
 */
export function TaskDevicePanel({
  config,
  open,
  onToggle,
  activeTrackId,
  onTrackChange,
  verified = false,
  actionLabelClosed,
  actionLabelOpen,
  markerPrompt,
  attemptQuestions = [],
  attemptLoading = false,
  attemptStartedAt = null,
  children,
}: TaskDevicePanelProps) {
  const [pdfExpanded, setPdfExpanded] = useState(false);

  const trackIndex = Math.max(
    0,
    config.tracks.findIndex((t) => t.id === activeTrackId),
  );
  const activeTrack = config.tracks[trackIndex] ?? config.tracks[0];

  const handleToggle = () => {
    const sfx = getDriveSound();
    if (config.id === "tech") sfx.hddOpen();
    else if (config.id === "design") sfx.discOpen();
    else sfx.usbFlip();
    onToggle();
  };

  return (
    <section aria-label={`${config.name} Round 2 task`} className="relative">
      <div className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]">
        <span aria-hidden="true" className={`${styles.maskingTape} -top-3.5 left-8 -rotate-2`} />
        <span
          aria-hidden="true"
          className={`${styles.maskingTape} -top-3.5 right-10 hidden rotate-2 sm:block`}
        />

        {/* Top machined spec bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] px-5 py-3"
          style={{ backgroundColor: config.inkSoft }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-block size-3 shrink-0 border-2 border-[#111111]"
              style={{ backgroundColor: verified ? "#22C55E" : open ? "#F7DE55" : config.ink }}
              aria-hidden="true"
            />
            <span className="font-chip text-[11px] tracking-[0.18em] text-[#111111]">
              {config.deviceCode}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-chip text-[10px] tracking-[0.16em] text-[#111111]/75">
            <span>{config.deviceSize}</span>
            <span className="hidden sm:inline">/</span>
            <span className="hidden sm:inline">{config.deviceSerial}</span>
            <span
              className="border border-[#111111] px-2 py-0.5 font-bold text-[#111111]"
              style={{ backgroundColor: open ? "#F7DE55" : "#FAF6F3" }}
            >
              {open ? "OPEN" : "SEALED"}
            </span>
          </div>
        </div>

        {/* Device display stage */}
        <div className="grid items-center gap-6 p-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:p-8 lg:gap-10">
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-[#111111]/45" />

            <div className="relative h-[270px] w-full sm:h-[310px] md:h-[340px]">
              {children}
            </div>

            <div className="mt-2 flex items-center justify-center gap-2 text-center">
              <span className="font-marker text-sm sm:text-base" style={{ color: config.inkDark }}>
                {open ? "brief extracted. click again to close" : markerPrompt}
              </span>
              <MarkerDoodle
                kind="loopArrow"
                color={config.ink}
                weight={3}
                className="h-6 w-8 shrink-0 -rotate-90"
              />
            </div>
          </div>

          <div className="flex flex-col items-start">
            <p className="font-chip text-[11px] tracking-[0.2em] text-[#111111]/65">
              ROUND 2 TASK BRIEF / {config.parentDomain}
            </p>
            <h2
              className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {config.deviceName}
            </h2>
            <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-[#111111]/85 sm:text-base">
              {config.subtitle}
            </p>

            <dl className="mt-5 grid w-full grid-cols-2 gap-x-6 gap-y-3 border-y-2 border-dashed border-[#111111]/40 py-3.5 text-sm">
              <div>
                <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">FILE</dt>
                <dd className="mt-0.5 text-xs font-semibold text-[#111111] sm:text-sm">
                  {config.taskFileLabel}
                </dd>
              </div>
              <div>
                <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">DEADLINE</dt>
                <dd className="mt-0.5 font-semibold text-[#111111]">{config.deadlineLabel}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={open}
                className="inline-flex cursor-pointer items-center gap-3 border-2 border-[#111111] px-5 py-3 font-chip text-xs tracking-[0.16em] text-[#FAF6F3] shadow-[4px_4px_0_#111111] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                style={{ backgroundColor: open ? "#111111" : config.ink }}
              >
                <span aria-hidden="true" className="text-sm leading-none">
                  {open ? "▲" : "▼"}
                </span>
                {open ? actionLabelOpen : actionLabelClosed}
              </button>

              {open && (
                <button
                  type="button"
                  onClick={() => downloadBriefDocument(config, trackIndex)}
                  className="inline-flex cursor-pointer items-center gap-2 border-2 border-[#111111] bg-[#FAF6F3] px-4 py-3 font-chip text-[11px] tracking-[0.14em] text-[#111111] shadow-[3px_3px_0_#111111] transition-transform hover:-translate-y-0.5 hover:bg-[#F7DE55] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  DOWNLOAD BRIEF
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Unfolded Task Brief */}
        {open && (
          <div className={`${styles.briefSlide} border-t-2 border-[#111111] bg-[#FAF6F3]`}>
            {/* Official task prompt when returned by the backend */}
            {(attemptLoading || attemptQuestions.length > 0) && (
              <div
                className="border-b-2 border-[#111111] px-5 py-4 md:px-8"
                style={{ backgroundColor: config.inkSoft }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]">
                    YOUR ASSIGNED PROMPT
                  </p>
                  {attemptStartedAt && (
                    <span className="font-chip text-[10px] tracking-[0.1em] text-[#111111]/65">
                      OPENED{" "}
                      {new Date(attemptStartedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                {attemptLoading ? (
                  <p className="mt-2 font-chip text-xs text-[#111111]/70">Loading task prompt...</p>
                ) : (
                  <div className="mt-2.5 space-y-2.5">
                    {attemptQuestions.map(([qId, q]) => {
                      const extracted = extractUrlsFromText(q.question);
                      return (
                        <div key={qId} className="border-2 border-[#111111] bg-[#FAF6F3] p-3.5">
                          <p className="text-sm leading-relaxed text-[#111111]">{q.question}</p>
                          {extracted.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {extracted.map((link) => (
                                <a
                                  key={link.url}
                                  href={link.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F7DE55] px-2.5 py-1 font-chip text-[10px] tracking-[0.1em] text-[#111111] hover:bg-[#111111] hover:text-[#F7DE55]"
                                >
                                  <span>{link.kind}</span>
                                  <span>{link.label} ↗</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Track Tabs */}
            <div
              role="tablist"
              aria-label={`${config.name} task tracks`}
              className="flex flex-wrap items-center gap-2 border-b-2 border-[#111111] bg-[#EEE6D8] px-5 py-3"
            >
              <span className="mr-2 font-chip text-[10px] tracking-[0.18em] text-[#111111]/65">
                SELECT TRACK:
              </span>
              {config.tracks.map((track) => {
                const selected = track.id === activeTrack.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      getDriveSound().tick();
                      onTrackChange(track.id);
                    }}
                    className={`cursor-pointer border-2 border-[#111111] px-3.5 py-1.5 font-chip text-[11px] tracking-[0.12em] transition-transform ${
                      selected
                        ? "-translate-y-0.5 bg-[#111111] text-[#F7DE55] shadow-[2px_2px_0_#111111]"
                        : "bg-[#F7F3EA] text-[#111111] hover:bg-[#F7DE55]"
                    }`}
                  >
                    {track.label.toUpperCase()}
                  </button>
                );
              })}
              <span className="ml-auto font-chip text-[10px] tracking-[0.15em] text-[#111111]/65">
                EST. {activeTrack.timeEstimate.toUpperCase()}
              </span>
            </div>

            {/* Brief Content */}
            <div className={`grid gap-8 p-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:p-8 ${styles.ruledCard}`}>
              <div>
                <p className="font-marker text-base" style={{ color: config.inkDark }}>
                  {activeTrack.label} track specification
                </p>
                <h3
                  className="mt-1 font-display text-[clamp(1.6rem,2.6vw,2.3rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.025em] text-[#111111]"
                  style={{ fontVariationSettings: '"wdth" 80' }}
                >
                  {activeTrack.title}
                </h3>
                <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-[#111111]/90">
                  {activeTrack.summary}
                </p>

                <h4 className="mt-6 font-chip text-[11px] tracking-[0.18em] text-[#111111]/70">
                  DELIVERABLES CHECKLIST
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {activeTrack.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-snug text-[#111111]">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center border-2 border-[#111111] text-[10px] font-bold text-[#FAF6F3]"
                        style={{ backgroundColor: config.ink }}
                      >
                        +
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* PDF & Resources */}
              <div className="flex flex-col gap-4 border-t-2 border-dashed border-[#111111]/35 pt-6 md:border-l-2 md:border-t-0 md:pl-7 md:pt-0">
                <div>
                  <p className="font-chip text-[11px] tracking-[0.18em] text-[#111111]/70">
                    ATTACHED PDF &amp; FILES
                  </p>

                  {config.taskPdfUrl ? (
                    <div className="mt-3 border-2 border-[#111111] bg-[#FAF6F3]">
                      <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#111111] px-3 py-2 text-[#FAF6F3]">
                        <span className="font-chip text-[10px] tracking-[0.12em]">
                          {config.taskFileLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPdfExpanded((v) => !v)}
                          className="cursor-pointer font-chip text-[10px] text-[#F7DE55] underline"
                        >
                          {pdfExpanded ? "COMPACT" : "EXPAND"}
                        </button>
                      </div>
                      <iframe
                        src={config.taskPdfUrl}
                        title={`${config.name} Round 2 task PDF`}
                        className={`w-full bg-white ${pdfExpanded ? "h-[520px]" : "h-[240px]"}`}
                      />
                    </div>
                  ) : (
                    <div className="mt-3 border-2 border-[#111111] bg-[#FAF6F3] p-4 shadow-[4px_4px_0_#111111]">
                      <span
                        className="inline-block border border-[#111111] px-2 py-0.5 font-chip text-[10px] tracking-[0.12em] text-[#FAF6F3]"
                        style={{ backgroundColor: config.ink }}
                      >
                        PDF BRIEF
                      </span>
                      <p className="mt-2 font-bold text-sm text-[#111111]">
                        {config.taskFileLabel}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#111111]/75">
                        Keep a local copy for offline reference or open the attached Drive folder for starter files.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => downloadBriefDocument(config, trackIndex)}
                          className="cursor-pointer border-2 border-[#111111] bg-[#F7DE55] px-3 py-1.5 font-chip text-[10px] tracking-[0.12em] text-[#111111] hover:bg-[#111111] hover:text-[#F7DE55]"
                        >
                          SAVE COPY
                        </button>
                        {config.taskExternalUrl && (
                          <a
                            href={config.taskExternalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="border-2 border-[#111111] bg-[#FAF6F3] px-3 py-1.5 font-chip text-[10px] tracking-[0.12em] text-[#111111] hover:bg-[#111111] hover:text-[#FAF6F3]"
                          >
                            OPEN DRIVE ↗
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-chip text-[11px] tracking-[0.18em] text-[#111111]/70">
                    REFERENCE LINKS
                  </p>
                  <ul className="mt-2.5 divide-y divide-dashed divide-[#111111]/30 border-y border-dashed border-[#111111]/30">
                    {activeTrack.resources.map((res) => (
                      <li key={res.label}>
                        <a
                          href={res.href}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-2 px-1 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#F7DE55]/45"
                        >
                          <span className="flex items-center gap-2">
                            <span className="border border-[#111111] bg-[#EEE6D8] px-1.5 py-0.5 font-chip text-[9px] tracking-[0.12em]">
                              {res.kind}
                            </span>
                            {res.label}
                          </span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
