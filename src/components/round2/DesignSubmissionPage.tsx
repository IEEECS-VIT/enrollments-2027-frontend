"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { OtherLinksField, type OtherLinkDraft } from "@/components/round2/OtherLinksField";
import { Round2GateCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { SubmissionReceipt } from "@/components/round2/SubmissionReceipt";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { MiniDiscFallback } from "@/components/round2/models/DeviceFallbacks";
import { MiniDiscModel } from "@/components/round2/models/MiniDiscModel";
import { StorageCanvas } from "@/components/round2/models/StorageCanvas";
import { useRound2Session } from "@/hooks/useRound2Session";
import { ApiError } from "@/lib/apiClient";
import { ROUND2_DOMAINS } from "@/lib/round2Config";
import {
  loadSubmission,
  makeReceiptId,
  saveSubmission,
  type Round2SubmissionRecord,
  type SavedOtherLink,
} from "@/lib/round2Storage";
import { validateFigmaLink, validateOtherLink } from "@/lib/round2Validators";
import { picksStore } from "@/lib/subdomains";
import { serializeLinkSubmission, subdomainCodeToTrackId } from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.design;

export function DesignSubmissionPage() {
  const session = useRound2Session("design");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [trackId, setTrackId] = useState<string>(CONFIG.tracks[0].id);
  const [figmaUrl, setFigmaUrl] = useState("");
  const [figmaTouched, setFigmaTouched] = useState(false);
  const [otherLinks, setOtherLinks] = useState<OtherLinkDraft[]>([]);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [burning, setBurning] = useState(false);
  const [savedRecord, setSavedRecord] = useState<Round2SubmissionRecord | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  const selectedAppId = session.selectedApp?.id ?? null;
  const selectedSubCode = session.selectedApp?.subdomain_code ?? null;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = loadSubmission("design", selectedAppId);
      if (saved && (!selectedAppId || saved.applicationId === selectedAppId)) {
        setSavedRecord(saved);
        setShowReceipt(true);
        setTrackId(saved.trackId);
        setFigmaUrl(saved.primaryUrl);
        setNotes(saved.notes);
        setOtherLinks(saved.otherLinks.map((l) => ({ id: l.id, label: l.label, url: l.url })));
        return;
      }
      setSavedRecord(null);
      setShowReceipt(false);
      setFigmaUrl("");
      setNotes("");
      setOtherLinks([]);
      setFigmaTouched(false);

      if (selectedSubCode) {
        const mapped = subdomainCodeToTrackId(selectedSubCode);
        if (CONFIG.tracks.some((t) => t.id === mapped)) {
          setTrackId(mapped);
          return;
        }
      }
      const firstDesign = picksStore.get().find((p) => p.startsWith("design:"))?.split(":")[1];
      if (firstDesign && CONFIG.tracks.some((t) => t.id === firstDesign)) {
        setTrackId(firstDesign);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [selectedAppId, selectedSubCode]);

  const figmaCheck = validateFigmaLink(figmaUrl);
  const showFigmaError = (figmaTouched || figmaUrl.trim().length > 0) && !figmaCheck.ok;
  const figmaValid = figmaCheck.ok;
  const isEditing = Boolean(savedRecord);

  const handleToggleDevice = () => {
    const next = !deviceOpen;
    setDeviceOpen(next);
    if (next && !session.attempt && session.canWrite) {
      void session.refreshAttempt();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFigmaTouched(true);
    setFormError(null);

    if (!figmaCheck.ok) {
      getDriveSound().reject();
      setFormError(figmaCheck.reason);
      return;
    }

    const cleanedExtras: SavedOtherLink[] = [];
    for (const row of otherLinks) {
      if (!row.url.trim()) continue;
      const check = validateOtherLink(row.url);
      if (!check.ok) {
        getDriveSound().reject();
        setFormError(`Fix extra link "${row.label || row.url}": ${check.reason}`);
        return;
      }
      cleanedExtras.push({
        id: row.id,
        label: row.label.trim() || check.data.kind,
        url: check.data.normalizedUrl,
        kind: check.data.kind,
      });
    }

    const track = CONFIG.tracks.find((t) => t.id === trackId) ?? CONFIG.tracks[0];
    const serialized = serializeLinkSubmission({
      primaryUrl: figmaCheck.data.normalizedUrl,
      otherLinks: cleanedExtras,
      notes: notes.trim(),
    });
    const qId = savedRecord?.questionId ?? session.primaryQuestionId;

    setBurning(true);
    getDriveSound().discOpen();

    try {
      const outcome = await session.submitResponse(
        qId,
        serialized,
        isEditing,
        savedRecord?.submittedAt ?? null,
      );

      const record: Round2SubmissionRecord = {
        receiptId: savedRecord?.receiptId ?? makeReceiptId("DES"),
        domain: "design",
        applicationId: outcome.record.application_id,
        questionId: outcome.record.id,
        trackId: track.id,
        trackLabel: track.label,
        primaryUrl: figmaCheck.data.normalizedUrl,
        primaryMeta: figmaCheck.data.kind,
        otherLinks: cleanedExtras,
        notes: notes.trim(),
        submittedAt: outcome.record.created_at,
        lastModifiedAt: outcome.record.last_modified_at,
        rawResponse: outcome.record.response,
      };
      saveSubmission(record);
      setSavedRecord(record);
      setShowReceipt(true);
      getDriveSound().stampPunch();
    } catch (err) {
      getDriveSound().reject();
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Could not save your submission. Please try again.",
      );
    } finally {
      setBurning(false);
    }
  };

  const handleEdit = () => {
    getDriveSound().tick();
    setShowReceipt(false);
    setFormError(null);
  };

  return (
    <section
      aria-label="Design Round 2 submission"
      className={`${styles.stage} ${styles.cuttingMatStage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-chip text-[10px] tracking-[0.2em] text-[#F0388F]">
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
          <MediaNavStrip active="design" />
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
          onTrackChange={setTrackId}
          verified={figmaValid || Boolean(savedRecord)}
          actionLabelClosed="SLIDE SHUTTER & VIEW BRIEF"
          actionLabelOpen="CLOSE SHUTTER"
          markerPrompt="slide open the minidisc for your brief"
          attemptQuestions={session.attemptQuestions}
          attemptLoading={session.attemptLoading}
          attemptStartedAt={session.attempt?.started_at ?? null}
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
            <MiniDiscModel open={deviceOpen} verified={figmaValid || Boolean(savedRecord)} />
          </StorageCanvas>
        </TaskDevicePanel>

        {session.resultPublished && session.result && (
          <Round2ResultCard result={session.result} domainName={CONFIG.name} accentInk={CONFIG.ink} />
        )}

        {session.gate && (
          <Round2GateCard
            gate={session.gate}
            apiError={session.apiError}
            domainName={CONFIG.name}
            accentInk={CONFIG.ink}
          />
        )}

        {showReceipt && savedRecord ? (
          <SubmissionReceipt
            config={CONFIG}
            record={savedRecord}
            primaryFieldLabel="VERIFIED FIGMA FILE"
            stampText={savedRecord.lastModifiedAt !== savedRecord.submittedAt ? "UPDATED" : "DISC BURNED"}
            canEdit={session.canWrite}
            onEdit={handleEdit}
          />
        ) : session.canWrite ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] bg-[#18181B] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="font-chip text-xs tracking-[0.18em]">
                  {isEditing ? "UPDATE YOUR SUBMISSION" : "SUBMIT YOUR DESIGN"}
                </span>
                <span className="hidden font-chip text-[10px] tracking-[0.14em] text-[#FAF6F3]/60 sm:inline">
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
                  className="font-chip text-[10px] tracking-[0.14em]"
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
                  <label className="font-chip text-[11px] tracking-[0.18em] text-[#111111]">
                    DESIGN TRACK
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {CONFIG.tracks.map((track) => {
                      const active = track.id === trackId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            getDriveSound().tick();
                            setTrackId(track.id);
                          }}
                          className={`cursor-pointer border-2 border-[#111111] px-4 py-2 font-chip text-[11px] tracking-[0.12em] transition-transform ${
                            active
                              ? "-translate-y-0.5 bg-[#F0388F] text-[#FAF6F3] shadow-[3px_3px_0_#111111]"
                              : "bg-[#FAF6F3] text-[#111111] hover:bg-[#F7DE55]"
                          }`}
                        >
                          {track.label.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="design-figma-url"
                      className="font-chip text-[11px] tracking-[0.18em] text-[#111111]"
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
                        setFigmaUrl(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      onBlur={() => setFigmaTouched(true)}
                      placeholder="https://www.figma.com/design/AbCdEf123456/Project-Name"
                      aria-invalid={showFigmaError ? "true" : undefined}
                      aria-describedby="design-figma-feedback"
                      className={`w-full border-2 bg-white px-4 py-3.5 text-base font-semibold text-[#111111] placeholder:font-normal placeholder:text-[#111111]/40 focus-visible:outline-2 focus-visible:outline-offset-2 ${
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
                        <span className="border border-[#14532D] bg-[#DCFCE7] px-2 py-0.5 font-chip text-[10px] tracking-[0.12em]">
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
                    onChange={setOtherLinks}
                    accentInk={CONFIG.ink}
                    labelHint="Drop your Google Drive export folder, YouTube/Vimeo video reel, Behance case study, Framer preview, or asset PDF."
                    urlPlaceholder="https://drive.google.com/... or https://youtu.be/..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="design-notes"
                    className="font-chip text-[11px] tracking-[0.18em] text-[#111111]"
                  >
                    DESIGN RATIONALE (OPTIONAL)
                  </label>
                  <textarea
                    id="design-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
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
                    <div className="flex justify-between font-chip text-[10px] tracking-[0.16em] text-[#111111]">
                      <span>{isEditing ? "SAVING CHANGES..." : "BURNING TO DISC..."}</span>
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
                    className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-7 py-3.5 font-chip text-xs tracking-[0.18em] text-[#FAF6F3] shadow-[5px_5px_0_#F0388F] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0388F]"
                  >
                    {burning
                      ? isEditing
                        ? "SAVING..."
                        : "BURNING..."
                      : isEditing
                        ? "SAVE CHANGES →"
                        : "SUBMIT DESIGN ROUND 2 →"}
                  </button>
                  {isEditing ? (
                    <button
                      type="button"
                      onClick={() => setShowReceipt(true)}
                      className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-4 py-3 font-chip text-[10px] tracking-[0.14em] hover:bg-[#F7DE55]"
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
                  <p className="font-chip text-[11px] tracking-[0.18em] text-[#111111]/70">
                    ACCEPTED FIGMA ROUTES
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["/design/", "/file/", "/proto/", "/board/", "/slides/", "/community/file/"].map((route) => (
                      <span
                        key={route}
                        className="border-2 border-[#111111] bg-[#FAF6F3] px-2 py-1 font-chip text-[10px] tracking-[0.06em]"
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
                    <p className="font-chip text-[10px] tracking-[0.14em] text-[#111111]">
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
        ) : null}
      </div>
    </section>
  );
}
