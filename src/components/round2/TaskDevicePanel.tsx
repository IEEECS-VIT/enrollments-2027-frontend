"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import type { Attempt } from "@/lib/portal";
import { ROUND2_SUBMISSION_DEADLINE, type Round2DomainConfig } from "@/lib/round2Config";
import { extractUrlsFromText } from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

interface TaskDevicePanelProps {
  config: Round2DomainConfig;
  open: boolean;
  onToggle: () => void;
  activeTrackId: string;
  onTrackChange?: (trackId: string) => void;
  verified?: boolean;
  actionLabelClosed: string;
  actionLabelOpen: string;
  markerPrompt: string;
  /** Optional real deadline ISO timestamp returned by backend `round2.expires_at`. */
  deadlineIso?: string | null;
  attemptQuestions?: [string, Attempt["questions"][string]][];
  attemptLoading?: boolean;
  attemptStartedAt?: string | null;
  assignedTask?: ReactNode;
  children: ReactNode;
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
  deadlineIso = null,
  attemptQuestions = [],
  attemptLoading = false,
  attemptStartedAt = null,
  assignedTask,
  children,
}: TaskDevicePanelProps) {
  const [pdfExpanded, setPdfExpanded] = useState(false);

  const trackIndex = Math.max(
    0,
    config.tracks.findIndex((t) => t.id === activeTrackId),
  );
  const activeTrack = config.tracks[trackIndex] ?? config.tracks[0];

  const promptLinks = assignedTask ? [] : attemptQuestions.flatMap(([, q]) => extractUrlsFromText(q.question));
  const hasResources =
    Boolean(config.taskPdfUrl) ||
    Boolean(config.taskExternalUrl) ||
    activeTrack.resources.length > 0 ||
    promptLinks.length > 0;

  const formattedDeadline =
    deadlineIso && Number.isFinite(Date.parse(deadlineIso))
      ? new Date(deadlineIso).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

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
            <span className="font-display text-xs font-bold tracking-wide text-[#111111]">
              {config.deviceCode}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-display text-xs font-bold tracking-wide text-[#111111]/75">
            <span>{config.deviceSpec}</span>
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
        <div className="grid grid-cols-1 items-center gap-6 p-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:p-8 lg:gap-10">
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[#111111]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-[#111111]/45" />

            <div className="relative h-[min(270px,68vw)] w-full sm:h-[310px] md:h-[340px]">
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
            <p className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              ROUND 2 BRIEF / {config.parentDomain}
            </p>
            <h2
              className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {config.deviceName}
            </h2>
            <p className="mt-3 max-w-[42ch] font-marker text-base leading-relaxed text-[#111111]/85">
              {config.subtitle}
            </p>

            <dl className="mt-5 grid w-full grid-cols-2 gap-x-6 gap-y-3 border-y-2 border-dashed border-[#111111]/40 py-3.5 text-sm">
              <div>
                <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">LABEL</dt>
                <dd className="mt-0.5 text-xs font-semibold text-[#111111] sm:text-sm">
                  {config.taskFileLabel}
                </dd>
              </div>
              {formattedDeadline ? (
                <div>
                  <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">CLOSES</dt>
                  <dd className="mt-0.5 font-semibold text-[#111111]">{formattedDeadline}</dd>
                </div>
              ) : (
                <div>
                  <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">TRACKS</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-[#111111] sm:text-sm">
                    {config.tracks.map((t) => t.label).join(" · ")}
                  </dd>
                </div>
              )}
              <div className="col-span-2 border-t border-dashed border-[#111111]/25 pt-2.5">
                <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">
                  {config.id === "management" ? "BOOK YOUR SLOT BY" : "LAST DATE OF SUBMISSION"}
                </dt>
                <dd className="mt-1 inline-flex items-center border-2 border-[#111111] bg-[#F7DE55] px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wide text-[#111111] sm:text-sm">
                  {ROUND2_SUBMISSION_DEADLINE}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={open}
                className="inline-flex cursor-pointer items-center gap-3 border-2 border-[#111111] px-5 py-3 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[4px_4px_0_#111111] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                style={{ backgroundColor: open ? "#111111" : config.ink }}
              >
                <span aria-hidden="true" className="text-sm leading-none">
                  {open ? "▲" : "▼"}
                </span>
                {open ? actionLabelOpen : actionLabelClosed}
              </button>
            </div>
          </div>
        </div>

        {/* Unfolded Task Brief */}
        {open && (
          <div className={`${styles.briefSlide} border-t-2 border-[#111111] bg-[#FAF6F3]`}>
            {!assignedTask && (attemptLoading || attemptQuestions.length > 0) && (
              <div
                className="border-b-2 border-[#111111] px-5 py-4 md:px-8"
                style={{ backgroundColor: config.inkSoft }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-xl font-bold leading-tight tracking-wide text-[#111111] sm:text-2xl">
                    YOUR ASSIGNED TASK
                  </p>
                  {attemptStartedAt && Number.isFinite(Date.parse(attemptStartedAt)) && (
                    <span className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
                      OPENED{" "}
                      {new Date(attemptStartedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                {attemptLoading ? (
                  <p className="mt-2 font-display text-sm font-bold tracking-wide text-[#111111]/70">Loading task prompt...</p>
                ) : (
                  <div className="mt-2.5 space-y-2.5">
                    {attemptQuestions.map(([qId, q]) => {
                      const extracted = extractUrlsFromText(q.question);
                      return (
                        <div key={qId} className="border-2 border-[#111111] bg-[#FAF6F3] p-3.5">
                          <p className="whitespace-pre-wrap text-base leading-relaxed text-[#111111] [overflow-wrap:anywhere] sm:text-lg">
                            {q.question}
                          </p>
                          {extracted.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {extracted.map((link) => (
                                <a
                                  key={link.url}
                                  href={link.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F7DE55] px-2.5 py-1 font-display text-xs font-bold tracking-wide text-[#111111] hover:bg-[#111111] hover:text-[#F7DE55]"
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

            {/* Enrolled students switch tracks through ApplicationSwitcher. */}
            {onTrackChange && <div
              role="tablist"
              aria-label={`${config.name} tracks`}
              className="flex flex-wrap items-center gap-2 border-b-2 border-[#111111] bg-[#EEE6D8] px-5 py-3"
            >
              <span className="mr-2 font-display text-xs font-bold tracking-wide text-[#111111]/65">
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
                    className={`cursor-pointer border-2 border-[#111111] px-3.5 py-1.5 font-display text-xs font-bold tracking-wide transition-transform ${
                      selected
                        ? "-translate-y-0.5 bg-[#111111] text-[#F7DE55] shadow-[2px_2px_0_#111111]"
                        : "bg-[#F7F3EA] text-[#111111] hover:bg-[#F7DE55]"
                    }`}
                  >
                    {track.label.toUpperCase()}
                  </button>
                );
              })}
            </div>}

            {/* Brief Content */}
            <div
              className={`grid grid-cols-1 gap-8 p-5 md:p-8 ${
                hasResources ? "md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]" : ""
              } ${styles.ruledCard}`}
            >
              <div>
                <p
                  className={`font-marker leading-tight ${assignedTask || activeTrack.tasks ? "text-xl sm:text-2xl" : "text-base"}`}
                  style={{ color: config.inkDark }}
                >
                  {assignedTask || activeTrack.tasks ? "Your assigned task" : `${activeTrack.label} overview`}
                </p>
                <h3
                  className={`mt-1 font-display text-[clamp(1.75rem,2.8vw,2.5rem)] font-extrabold leading-tight tracking-[-0.025em] text-[#111111] ${
                    assignedTask || activeTrack.tasks ? "" : "uppercase"
                  }`}
                  style={{ fontVariationSettings: '"wdth" 80' }}
                >
                  {activeTrack.title}
                </h3>
                {assignedTask}
                {activeTrack.generalInstructions && (
                  <section className="mt-4 text-base leading-relaxed text-[#111111] sm:text-lg">
                    <h4 className="font-display text-lg font-bold sm:text-xl">General Instructions</h4>
                    <ul className="mt-2 max-w-[65ch] list-disc space-y-1 pl-5">
                      {activeTrack.generalInstructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
                    </ul>
                  </section>
                )}
                {activeTrack.summary && (
                  <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[#111111]/90 sm:text-lg">
                    {activeTrack.summary}
                  </p>
                )}

                {activeTrack.tasks && (
                  <ol role="list" className="mt-6 space-y-7">
                    {activeTrack.tasks.map(({ title, description, focus, references }) => (
                      <li key={title} className="border-t-2 border-dashed border-[#111111]/35 pt-5">
                        <h4 className="font-display text-xl font-bold text-[#111111] sm:text-2xl">
                          {title}
                        </h4>
                        <p className="mt-2 max-w-[65ch] text-base leading-relaxed text-[#111111] sm:text-lg">{description}</p>
                        <p className="mt-2 max-w-[65ch] text-base leading-relaxed text-[#111111] sm:text-lg">{focus}</p>
                        {references && (
                          <figure className="mt-4">
                            <figcaption className="mb-2 max-w-[65ch] text-base font-semibold sm:text-lg" style={{ color: config.inkDark }}>
                              The attached images are provided for reference only. Feel free to explore your own
                              creative direction and bring your unique interpretation to the task. Direct replication
                              of the references should be avoided.
                            </figcaption>
                            <div
                              className={`grid max-w-4xl items-start gap-3 ${
                                references.length > 2 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"
                              }`}
                            >
                              {references.map(({ file, alt, width, height }) => (
                                <Image
                                  key={file}
                                  src={`/round-2/design/${file}`}
                                  alt={alt}
                                  width={width}
                                  height={height}
                                  sizes={references.length > 2 ? "(min-width: 640px) 220px, 42vw" : "(min-width: 960px) 440px, (min-width: 640px) 45vw, 85vw"}
                                  className="h-auto w-full border-2 border-[#111111]"
                                />
                              ))}
                            </div>
                          </figure>
                        )}
                      </li>
                    ))}
                  </ol>
                )}

                {activeTrack.highlights.length > 0 && (
                  <>
                    <h4 className="mt-6 font-display text-base font-bold tracking-wide text-[#111111]/70 sm:text-lg">
                      WHAT TO EXPECT
                    </h4>
                    <ul className="mt-3 space-y-2.5">
                      {activeTrack.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-base leading-relaxed text-[#111111] sm:text-lg">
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
                  </>
                )}
              </div>

              {hasResources && (
                <div className="flex flex-col gap-4 border-t-2 border-dashed border-[#111111]/35 pt-6 md:border-l-2 md:border-t-0 md:pl-7 md:pt-0">
                  {config.taskPdfUrl && (
                    <div className="border-2 border-[#111111] bg-[#FAF6F3]">
                      <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#111111] px-3 py-2 text-[#FAF6F3]">
                        <span className="font-display text-xs font-bold tracking-wide">
                          {config.taskFileLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPdfExpanded((v) => !v)}
                          className="cursor-pointer font-display text-xs font-bold tracking-wide text-[#F7DE55] underline"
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
                  )}

                  {config.taskExternalUrl && (
                    <a
                      href={config.taskExternalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-fit border-2 border-[#111111] bg-[#F7DE55] px-4 py-2 font-display text-xs font-bold tracking-wide text-[#111111] hover:bg-[#111111] hover:text-[#F7DE55]"
                    >
                      OPEN TASK DRIVE ↗
                    </a>
                  )}

                  {(activeTrack.resources.length > 0 || promptLinks.length > 0) && (
                    <div>
                      <p className="font-display text-xs font-bold tracking-wide text-[#111111]/70">
                        ATTACHED LINKS
                      </p>
                      <ul className="mt-2.5 divide-y divide-dashed divide-[#111111]/30 border-y border-dashed border-[#111111]/30">
                        {activeTrack.resources.map((res) => (
                          <li key={res.href + res.label}>
                            <a
                              href={res.href}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between gap-2 px-1 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#F7DE55]/45"
                            >
                              <span className="flex items-center gap-2">
                                <span className="border border-[#111111] bg-[#EEE6D8] px-1.5 py-0.5 font-display text-xs font-bold tracking-wide">
                                  {res.kind}
                                </span>
                                {res.label}
                              </span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </li>
                        ))}
                        {promptLinks.map((res) => (
                          <li key={res.url}>
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-between gap-2 px-1 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#F7DE55]/45"
                            >
                              <span className="flex items-center gap-2">
                                <span className="border border-[#111111] bg-[#EEE6D8] px-1.5 py-0.5 font-display text-xs font-bold tracking-wide">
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
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
