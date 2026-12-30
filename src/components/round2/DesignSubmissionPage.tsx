"use client";

import { useState, type FormEvent } from "react";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { OtherLinksField, type OtherLinkDraft } from "@/components/round2/OtherLinksField";
import { Round2AccessNotice, Round2GateCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { SubmissionReceipt } from "@/components/round2/SubmissionReceipt";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { MiniDiscFallback } from "@/components/round2/models/DeviceFallbacks";
import { MiniDiscModel } from "@/components/round2/models/MiniDiscModel";
import { StorageCanvas } from "@/components/round2/models/StorageCanvas";
import { useRound2Session } from "@/hooks/useRound2Session";
import { message } from "@/lib/portal";
import { ROUND2_DOMAINS } from "@/lib/round2Config";
import { validateFigmaLink, validateOtherLink } from "@/lib/round2Validators";
import {
  parseLinkSubmission,
  serializeLinkSubmission,
  subdomainCodeToTrackId,
  type SavedOtherLink,
} from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.design;

export function DesignSubmissionPage() {
  const session = useRound2Session("design");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [manualTrack, setManualTrack] = useState<{ appId: string | null; trackId: string } | null>(null);
  const [draftState, setDraftState] = useState<{
    appId: string | null;
    figmaUrl: string;
    figmaTouched: boolean;
    otherLinks: OtherLinkDraft[];
    notes: string;
    formError: string | null;
    editing: boolean;
  } | null>(null);
  const [burning, setBurning] = useState(false);

  const selectedAppId = session.selectedApp?.id ?? null;
  const selectedSubCode = session.selectedApp?.subdomain_code ?? null;
  const saved = session.savedPrimary;

  const mappedTrackId = selectedSubCode ? subdomainCodeToTrackId(selectedSubCode) : null;
  const defaultTrackId =
    mappedTrackId && CONFIG.tracks.some((t) => t.id === mappedTrackId)
      ? mappedTrackId
      : CONFIG.tracks[0].id;
  const trackId = manualTrack?.appId === selectedAppId ? manualTrack.trackId : defaultTrackId;

  const activeDraft = draftState?.appId === selectedAppId ? draftState : null;
  const figmaUrl = activeDraft?.figmaUrl ?? "";
  const figmaTouched = activeDraft?.figmaTouched ?? false;
  const otherLinks = activeDraft?.otherLinks ?? [];
  const notes = activeDraft?.notes ?? "";
  const formError = activeDraft?.formError ?? null;
  const editing = activeDraft?.editing ?? false;

  const updateDraft = (patch: Partial<Omit<NonNullable<typeof draftState>, "appId">>) => {
    setDraftState((prev) => {
      const base =
        prev?.appId === selectedAppId
          ? prev
          : {
              appId: selectedAppId,
              figmaUrl: "",
              figmaTouched: false,
              otherLinks: [],
              notes: "",
              formError: null,
              editing: false,
            };
      return { ...base, ...patch };
    });
  };

  const figmaCheck = validateFigmaLink(figmaUrl);
  const showFigmaError = (figmaTouched || figmaUrl.trim().length > 0) && !figmaCheck.ok;
  const figmaValid = figmaCheck.ok;
  const showReceipt = Boolean(saved && !editing);

  const activeTrackLabel =
    CONFIG.tracks.find((t) => t.id === trackId)?.label ??
    selectedSubCode ??
    CONFIG.tracks[0].label;

  const handleToggleDevice = () => {
    const next = !deviceOpen;
    setDeviceOpen(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    updateDraft({ figmaTouched: true, formError: null });

    if (!session.primaryQuestionId) {
      getDriveSound().reject();
      updateDraft({ formError: "Could not find the Round 2 prompt. Refresh status and try again." });
      return;
    }

    if (!figmaCheck.ok) {
      getDriveSound().reject();
      updateDraft({ formError: figmaCheck.reason });
      return;
    }

    const cleanedExtras: SavedOtherLink[] = [];
    for (const row of otherLinks) {
      if (!row.url.trim()) continue;
      const check = validateOtherLink(row.url);
      if (!check.ok) {
        getDriveSound().reject();
        updateDraft({ formError: `Fix extra link "${row.label || row.url}": ${check.reason}` });
        return;
      }
      cleanedExtras.push({
        id: row.id,
        label: row.label.trim() || check.data.kind,
        url: check.data.normalizedUrl,
        kind: check.data.kind,
      });
    }

    const serialized = serializeLinkSubmission({
      primaryUrl: figmaCheck.data.normalizedUrl,
      otherLinks: cleanedExtras,
      notes: notes.trim(),
    });

    setBurning(true);
    getDriveSound().discOpen();

    try {
      await session.submitResponse(session.primaryQuestionId, serialized);
      updateDraft({ editing: false, formError: null });
      getDriveSound().stampPunch();
    } catch (err) {
      getDriveSound().reject();
      updateDraft({ formError: message(err) });
    } finally {
      setBurning(false);
    }
  };

  if (!session.selectedApp) {
    return <Round2AccessNotice gate={session.gate} onRetry={session.refreshAll} />;
  }

  return (
    <section
      aria-label="Design Round 2 submission"
      className={`${styles.stage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-xs font-bold tracking-wide text-[#F0388F]">
              IEEE-CS VIT · BAY 02
            </p>
            <h1
              className="relative mt-2 w-fit whitespace-nowrap font-display text-[clamp(2.4rem,4.6vw,4.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              Design Round 2
              <svg
                aria-hidden="true"
                viewBox="0 0 260 16"
                preserveAspectRatio="none"
                className="mt-1.5 block h-3.5 w-full"
              >
                <path
                  d="M2 8 C48 15 118 2 182 10 S236 12 258 6"
                  fill="none"
                  stroke="#F0388F"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
          </div>
          <MediaNavStrip bays={session.bays} active="design" />
        </header>

        <ApplicationSwitcher
          applications={session.applications}
          selectedAppId={selectedAppId}
          onSelect={session.setSelectedAppId}
          accentInk={CONFIG.ink}
        />

        <TaskDevicePanel
          config={CONFIG}
          open={deviceOpen}
          onToggle={handleToggleDevice}
          activeTrackId={trackId}
          onTrackChange={selectedAppId ? undefined : (next) => setManualTrack({ appId: selectedAppId, trackId: next })}
          verified={figmaValid || Boolean(saved)}
          actionLabelClosed="SLIDE SHUTTER & VIEW BRIEF"
          actionLabelOpen="CLOSE SHUTTER"
          markerPrompt="slide open the minidisc for your brief"
          deadlineIso={session.round2?.expires_at ?? null}
          attemptQuestions={session.attemptQuestions}
          attemptLoading={session.attemptLoading}
          attemptStartedAt={session.attempt?.started_at ?? session.round2?.started_at ?? null}
        >
          <StorageCanvas
            ariaLabel={deviceOpen ? "Close Design Round 2 MiniDisc" : "Open Design Round 2 MiniDisc"}
            onActivate={() => {
              getDriveSound().discOpen();
              handleToggleDevice();
            }}
            fallback={<MiniDiscFallback open={deviceOpen} />}
            cameraPosition={[-0.28, 0.22, 6.0]}
            fov={34}
            shadowY={-1.58}
          >
            <MiniDiscModel open={deviceOpen} verified={figmaValid || Boolean(saved)} />
          </StorageCanvas>
        </TaskDevicePanel>

        {session.loading && (
          <div role="status" className="border-2 border-[#111111] bg-[#FAF6F3] px-6 py-5 font-display text-sm font-bold tracking-wide text-[#111111]/75 shadow-[6px_7px_0_#111111]">
            Loading your Round 2 status...
          </div>
        )}

        {!session.loading && session.result && (
          <Round2ResultCard result={session.result} domainName={CONFIG.name} accentInk={CONFIG.ink} />
        )}

        {!session.loading && !session.result && session.gate && (
          <Round2GateCard
            gate={session.gate}
            errorMessage={session.errorMessage || undefined}
            domainName={CONFIG.name}
            accentInk={CONFIG.ink}
            onRetry={session.refreshAll}
          />
        )}

        {!session.loading && showReceipt && saved && (
          <SubmissionReceipt
            config={CONFIG}
            saved={saved}
            trackLabel={activeTrackLabel}
            primaryFieldLabel="VERIFIED FIGMA FILE"
            stampText={saved.last_modified_at !== saved.created_at ? "UPDATED" : "DISC BURNED"}
            canEdit={session.canWrite}
            onEdit={() => {
              getDriveSound().tick();
              const parsed = parseLinkSubmission(saved.response);
              updateDraft({
                figmaUrl: parsed.primaryUrl,
                otherLinks: parsed.otherLinks.map((l) => ({ id: l.id, label: l.label, url: l.url })),
                notes: parsed.notes,
                editing: true,
                formError: null,
              });
            }}
          />
        )}

        {!session.loading && session.canWrite && !showReceipt && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] bg-[#18181B] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-bold tracking-wide">
                  {saved ? "UPDATE YOUR SUBMISSION" : "SUBMIT YOUR DESIGN"}
                </span>
                <span className="hidden font-display text-xs font-bold tracking-wide text-[#FAF6F3]/60 sm:inline">
                  / FIGMA LINK ONLY
                </span>
              </div>
              <div className="flex items-center gap-2.5" aria-live="polite">
                <span
                  aria-hidden="true"
                  className="inline-block size-3.5 rounded-full border-2 border-[#FAF6F3]"
                  style={{
                    backgroundColor: figmaValid
                      ? "#22C55E"
                      : showFigmaError
                        ? "#EF4444"
                        : "#F0388F",
                  }}
                />
                <span
                  className="font-display text-xs font-bold tracking-wide"
                  style={{
                    color: figmaValid ? "#86EFAC" : showFigmaError ? "#FCA5A5" : "#F7DE55",
                  }}
                >
                  {figmaValid ? `${figmaCheck.data.kind} LOCKED` : showFigmaError ? "INVALID LINK" : "AWAITING FIGMA"}
                </span>
              </div>
            </div>

            <div className="grid gap-8 p-5 md:p-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
              <div className="space-y-6">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="design-figma-url"
                      className="font-display text-xs font-bold tracking-wide text-[#111111]"
                    >
                      FIGMA PROJECT LINK *
                    </label>
                    <span className="font-marker text-sm text-[#F0388F]">
                      only figma.com file / design / proto
                    </span>
                  </div>

                  <div className="mt-2">
                    <input
                      id="design-figma-url"
                      type="url"
                      required
                      value={figmaUrl}
                      onChange={(e) => {
                        updateDraft({ figmaUrl: e.target.value, ...(formError ? { formError: null } : {}) });
                      }}
                      onBlur={() => updateDraft({ figmaTouched: true })}
                      placeholder="https://figma.com/design/..."
                      aria-invalid={showFigmaError ? "true" : undefined}
                      aria-describedby="design-figma-feedback"
                      className={`w-full border-2 bg-white px-4 py-3.5 text-base font-semibold text-[#111111] placeholder:font-normal placeholder:text-[#111111]/60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        showFigmaError
                          ? "border-[#D7261E] bg-[#FEF2F2] focus-visible:outline-[#D7261E]"
                          : figmaValid
                            ? "border-[#15803D] bg-[#F0FDF4] focus-visible:outline-[#15803D]"
                            : "border-[#111111] focus-visible:outline-[#F0388F]"
                      }`}
                    />
                  </div>

                  <div id="design-figma-feedback" className="mt-2 min-h-[1.5rem]" aria-live="polite">
                    {figmaValid ? (
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#14532D]">
                        <span className="border border-[#14532D] bg-[#DCFCE7] px-2 py-0.5 font-display text-xs font-bold tracking-wide">
                          {figmaCheck.data.kind}
                        </span>
                        <span>
                          {figmaCheck.data.title
                            ? `Detected: "${figmaCheck.data.title}"`
                            : `File key verified (${figmaCheck.data.fileKey.slice(0, 8)}...)`}
                        </span>
                      </div>
                    ) : showFigmaError ? (
                      <div className="space-y-0.5 text-sm text-[#991B1B]">
                        <p className="font-bold">{figmaCheck.reason}</p>
                        {figmaCheck.hint && <p className="text-xs">{figmaCheck.hint}</p>}
                      </div>
                    ) : (
                      <p className="text-xs text-[#111111]/65">
                        {trackId === "video"
                          ? "Video track: link your Figma storyboard or title-card board above, and attach your Drive / YouTube cut in Other Links below."
                          : "Supports /design, /file, /proto, /board, /slides, and /community/file links. Set sharing to 'Anyone with the link can view'."}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t-2 border-dashed border-[#111111]/35 pt-6">
                  <OtherLinksField
                    items={otherLinks}
                    onChange={(next) => updateDraft({ otherLinks: next })}
                    accentInk={CONFIG.ink}
                    labelHint="Drop your Google Drive export folder, YouTube/Vimeo video reel, Behance case study, Framer preview, or asset PDF."
                    urlPlaceholder="https://drive.google.com/... or https://youtu.be/..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="design-notes"
                    className="font-display text-xs font-bold tracking-wide text-[#111111]"
                  >
                    DESIGN RATIONALE (OPTIONAL)
                  </label>
                  <textarea
                    id="design-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => updateDraft({ notes: e.target.value })}
                    placeholder={CONFIG.notesPlaceholder}
                    className={`${styles.ruledCard} mt-2 w-full border-2 border-[#111111] px-4 py-2.5 text-sm leading-relaxed text-[#111111] placeholder:text-[#111111]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0388F]`}
                  />
                </div>

                {formError && (
                  <p role="alert" className="border-2 border-[#D7261E] bg-[#FEF2F2] px-4 py-2.5 text-sm font-bold text-[#991B1B]">
                    {formError}
                  </p>
                )}

                {burning && (
                  <div className="space-y-1.5" role="status">
                    <div className="flex justify-between font-display text-xs font-bold tracking-wide text-[#111111]">
                      <span>{saved ? "SAVING CHANGES..." : "BURNING TO DISC..."}</span>
                      <span>74 MIN MD-R</span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden border-2 border-[#111111] bg-[#EEE6D8]">
                      <div className={`${styles.sectorFill} h-full bg-[#F0388F]`} />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={burning}
                    className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-7 py-3.5 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[5px_5px_0_#F0388F] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0388F]"
                  >
                    {burning
                      ? saved
                        ? "SAVING..."
                        : "BURNING..."
                      : saved
                        ? "SAVE CHANGES →"
                        : "SUBMIT DESIGN ROUND 2 →"}
                  </button>
                  {saved ? (
                    <button
                      type="button"
                      onClick={() => updateDraft({ editing: false, formError: null })}
                      className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-4 py-3 font-display text-xs font-bold tracking-wide hover:bg-[#F7DE55]"
                    >
                      CANCEL
                    </button>
                  ) : (
                    <span className="font-marker text-sm text-[#111111]/70">
                      check link view permissions first!
                    </span>
                  )}
                </div>
              </div>

              <aside className="flex flex-col justify-between gap-6 border-t-2 border-dashed border-[#111111]/35 pt-6 lg:border-l-2 lg:border-t-0 lg:pl-7 lg:pt-0">
                <div>
                  <p className="font-display text-xs font-bold tracking-wide text-[#111111]/70">
                    ACCEPTED FIGMA ROUTES
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["/design/", "/file/", "/proto/", "/board/", "/slides/", "/community/file/"].map((route) => (
                      <span
                        key={route}
                        className="border-2 border-[#111111] bg-[#FAF6F3] px-2 py-1 font-display text-xs font-bold tracking-wide"
                      >
                        {route}
                      </span>
                    ))}
                  </div>
                  <ul className="mt-4 space-y-2 text-xs leading-snug text-[#111111]/85">
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#15803D]">✓</span>
                      <span>Copy straight from Figma&apos;s Share → Copy Link button</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#B91C1C]">✕</span>
                      <span>GitHub, Drive, Canva, or Behance in the primary slot</span>
                    </li>
                  </ul>
                </div>

                <div className="border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]">
                  <div className="h-14 border-b-2 border-[#111111] bg-[#F0388F]" />
                  <div className="p-3.5">
                    <p className="font-display text-xs font-bold tracking-wide text-[#111111]">
                      SWATCH #F0388F
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#111111]/80">
                      Show your rough explorations alongside the final polish. We care about why it works, not just glossy mockups.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
