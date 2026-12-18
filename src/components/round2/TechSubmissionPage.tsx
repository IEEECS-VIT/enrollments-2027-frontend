"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { OtherLinksField, type OtherLinkDraft } from "@/components/round2/OtherLinksField";
import { Round2GateCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { SubmissionReceipt } from "@/components/round2/SubmissionReceipt";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { HddFallback } from "@/components/round2/models/DeviceFallbacks";
import { HddModel } from "@/components/round2/models/HddModel";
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
import { validateGithubRepo, validateOtherLink } from "@/lib/round2Validators";
import { picksStore } from "@/lib/subdomains";
import { serializeLinkSubmission, subdomainCodeToTrackId } from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.tech;

export function TechSubmissionPage() {
  const session = useRound2Session("tech");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [trackId, setTrackId] = useState<string>(CONFIG.tracks[0].id);
  const [repoUrl, setRepoUrl] = useState("");
  const [repoTouched, setRepoTouched] = useState(false);
  const [otherLinks, setOtherLinks] = useState<OtherLinkDraft[]>([]);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [savedRecord, setSavedRecord] = useState<Round2SubmissionRecord | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  const selectedAppId = session.selectedApp?.id ?? null;
  const selectedSubCode = session.selectedApp?.subdomain_code ?? null;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = loadSubmission("tech", selectedAppId);
      if (saved && (!selectedAppId || saved.applicationId === selectedAppId)) {
        setSavedRecord(saved);
        setShowReceipt(true);
        setTrackId(saved.trackId);
        setRepoUrl(saved.primaryUrl);
        setNotes(saved.notes);
        setOtherLinks(saved.otherLinks.map((l) => ({ id: l.id, label: l.label, url: l.url })));
        return;
      }
      setSavedRecord(null);
      setShowReceipt(false);
      setRepoUrl("");
      setNotes("");
      setOtherLinks([]);
      setRepoTouched(false);

      if (selectedSubCode) {
        const mapped = subdomainCodeToTrackId(selectedSubCode);
        if (CONFIG.tracks.some((t) => t.id === mapped)) {
          setTrackId(mapped);
          return;
        }
      }
      const firstTech = picksStore.get().find((p) => p.startsWith("tech:"))?.split(":")[1];
      if (firstTech && CONFIG.tracks.some((t) => t.id === firstTech)) {
        setTrackId(firstTech);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [selectedAppId, selectedSubCode]);

  const repoCheck = validateGithubRepo(repoUrl);
  const showRepoError = (repoTouched || repoUrl.trim().length > 0) && !repoCheck.ok;
  const repoValid = repoCheck.ok;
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
    setRepoTouched(true);
    setFormError(null);

    if (!repoCheck.ok) {
      getDriveSound().reject();
      setFormError(repoCheck.reason);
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
      primaryUrl: repoCheck.data.normalizedUrl,
      otherLinks: cleanedExtras,
      notes: notes.trim(),
    });
    const qId = savedRecord?.questionId ?? session.primaryQuestionId;

    setWriting(true);
    getDriveSound().hddOpen();

    try {
      const outcome = await session.submitResponse(
        qId,
        serialized,
        isEditing,
        savedRecord?.submittedAt ?? null,
      );

      const record: Round2SubmissionRecord = {
        receiptId: savedRecord?.receiptId ?? makeReceiptId("TECH"),
        domain: "tech",
        applicationId: outcome.record.application_id,
        questionId: outcome.record.id,
        trackId: track.id,
        trackLabel: track.label,
        primaryUrl: repoCheck.data.normalizedUrl,
        primaryMeta: `${repoCheck.data.owner}/${repoCheck.data.repo}`,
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
      setWriting(false);
    }
  };

  const handleEdit = () => {
    getDriveSound().tick();
    setShowReceipt(false);
    setFormError(null);
  };

  return (
    <section
      aria-label="Tech Round 2 submission"
      className={`${styles.stage} ${styles.blueprintStage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-chip text-[10px] tracking-[0.2em] text-[#5B3DF5]">
              IEEE-CS VIT · BAY 01
            </p>
            <h1
              className="relative mt-2 w-fit whitespace-nowrap font-display text-[clamp(2.4rem,4.6vw,4.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              Tech Round 2
              <svg
                aria-hidden="true"
                viewBox="0 0 260 16"
                preserveAspectRatio="none"
                className="mt-1.5 block h-3.5 w-full"
              >
                <path
                  d="M2 10 C55 3 120 15 178 7 S235 4 258 9"
                  fill="none"
                  stroke="#5B3DF5"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
          </div>
          <MediaNavStrip active="tech" />
        </header>

        <ApplicationSwitcher
          applications={session.applications}
          selectedAppId={selectedAppId}
          onSelect={session.setSelectedAppId}
          accentInk={CONFIG.ink}
        />

        {/* 1. Interactive 3D Task Storage Device ABOVE all links, PDFs, and submission fields */}
        <TaskDevicePanel
          config={CONFIG}
          open={deviceOpen}
          onToggle={handleToggleDevice}
          activeTrackId={trackId}
          onTrackChange={setTrackId}
          verified={repoValid || Boolean(savedRecord)}
          actionLabelClosed="OPEN DRIVE & VIEW TASK"
          actionLabelOpen="CLOSE DRIVE LID"
          markerPrompt="click the hard drive to inspect the task"
          attemptQuestions={session.attemptQuestions}
          attemptLoading={session.attemptLoading}
          attemptStartedAt={session.attempt?.started_at ?? null}
        >
          <StorageCanvas
            ariaLabel={deviceOpen ? "Close Tech Round 2 task hard drive" : "Open Tech Round 2 task hard drive"}
            onActivate={() => {
              getDriveSound().hddOpen();
              handleToggleDevice();
            }}
            fallback={<HddFallback open={deviceOpen} />}
            cameraPosition={[0.45, 0.2, 6.2]}
            fov={34}
            shadowY={-1.65}
          >
            <HddModel open={deviceOpen} verified={repoValid || Boolean(savedRecord)} />
          </StorageCanvas>
        </TaskDevicePanel>

        {/* 2. Results, Gate, Receipt, or Submission Form */}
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
            primaryFieldLabel="VERIFIED GITHUB REPOSITORY"
            stampText={savedRecord.lastModifiedAt !== savedRecord.submittedAt ? "UPDATED" : "SUBMITTED"}
            canEdit={session.canWrite}
            onEdit={handleEdit}
          />
        ) : session.canWrite ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] bg-[#181A1F] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="font-chip text-xs tracking-[0.18em]">
                  {isEditing ? "UPDATE YOUR SUBMISSION" : "SUBMIT YOUR PROJECT"}
                </span>
                <span className="hidden font-chip text-[10px] tracking-[0.14em] text-[#FAF6F3]/60 sm:inline">
                  / GITHUB REPO ONLY
                </span>
              </div>
              <div className="flex items-center gap-2" aria-live="polite">
                <span className="flex gap-1" aria-hidden="true">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span
                      key={i}
                      className="h-3 w-1.5 border border-[#111111] transition-colors"
                      style={{
                        backgroundColor: repoValid
                          ? "#22C55E"
                          : showRepoError
                            ? "#EF4444"
                            : "#E2B44F",
                      }}
                    />
                  ))}
                </span>
                <span
                  className="font-chip text-[10px] tracking-[0.14em]"
                  style={{
                    color: repoValid ? "#86EFAC" : showRepoError ? "#FCA5A5" : "#F7DE55",
                  }}
                >
                  {repoValid ? "LINK VERIFIED" : showRepoError ? "INVALID LINK" : "AWAITING REPO"}
                </span>
              </div>
            </div>

            <div className="grid gap-8 p-5 md:p-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
              <div className="space-y-6">
                <div>
                  <label className="font-chip text-[11px] tracking-[0.18em] text-[#111111]">
                    TECH TRACK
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
                              ? "-translate-y-0.5 bg-[#5B3DF5] text-[#FAF6F3] shadow-[3px_3px_0_#111111]"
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
                      htmlFor="tech-github-url"
                      className="font-chip text-[11px] tracking-[0.18em] text-[#111111]"
                    >
                      GITHUB REPOSITORY LINK *
                    </label>
                    <span className="font-marker text-sm text-[#5B3DF5]">
                      strictly github.com/owner/repo
                    </span>
                  </div>

                  <div className="mt-2">
                    <input
                      id="tech-github-url"
                      type="url"
                      required
                      value={repoUrl}
                      onChange={(e) => {
                        setRepoUrl(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      onBlur={() => setRepoTouched(true)}
                      placeholder="https://github.com/your-username/your-project-repo"
                      aria-invalid={showRepoError ? "true" : undefined}
                      aria-describedby="tech-github-feedback"
                      className={`w-full border-2 bg-white px-4 py-3.5 text-base font-semibold text-[#111111] placeholder:font-normal placeholder:text-[#111111]/40 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        showRepoError
                          ? "border-[#D7261E] bg-[#FEF2F2] focus-visible:outline-[#D7261E]"
                          : repoValid
                            ? "border-[#15803D] bg-[#F0FDF4] focus-visible:outline-[#15803D]"
                            : "border-[#111111] focus-visible:outline-[#5B3DF5]"
                      }`}
                    />
                  </div>

                  <div id="tech-github-feedback" className="mt-2 min-h-[1.5rem]" aria-live="polite">
                    {repoValid ? (
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#14532D]">
                        <span className="border border-[#14532D] bg-[#DCFCE7] px-2 py-0.5 font-chip text-[10px] tracking-[0.12em]">
                          VERIFIED
                        </span>
                        <span>
                          Repository:{" "}
                          <code className="bg-[#DCFCE7] px-1.5 py-0.5">
                            {repoCheck.data.owner} / {repoCheck.data.repo}
                          </code>
                        </span>
                      </div>
                    ) : showRepoError ? (
                      <div className="space-y-0.5 text-sm text-[#991B1B]">
                        <p className="font-bold">{repoCheck.reason}</p>
                        {repoCheck.hint && <p className="text-xs">{repoCheck.hint}</p>}
                      </div>
                    ) : (
                      <p className="text-xs text-[#111111]/65">
                        Make sure your repository is public and links directly to the repo root.
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t-2 border-dashed border-[#111111]/35 pt-6">
                  <OtherLinksField
                    items={otherLinks}
                    onChange={setOtherLinks}
                    accentInk={CONFIG.ink}
                    labelHint="Attach your Google Drive folder, live deployment (Vercel/Netlify), Colab notebook, APK, or demo video."
                    urlPlaceholder="https://drive.google.com/... or https://your-app.vercel.app"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tech-notes"
                    className="font-chip text-[11px] tracking-[0.18em] text-[#111111]"
                  >
                    IMPLEMENTATION NOTES (OPTIONAL)
                  </label>
                  <textarea
                    id="tech-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={CONFIG.notesPlaceholder}
                    className={`${styles.ruledCard} mt-2 w-full border-2 border-[#111111] px-4 py-2.5 text-sm leading-relaxed text-[#111111] placeholder:text-[#111111]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]`}
                  />
                </div>

                {formError && (
                  <p role="alert" className="border-2 border-[#D7261E] bg-[#FEF2F2] px-4 py-2.5 text-sm font-bold text-[#991B1B]">
                    {formError}
                  </p>
                )}

                {writing && (
                  <div className="space-y-1.5" role="status">
                    <div className="flex justify-between font-chip text-[10px] tracking-[0.16em] text-[#111111]">
                      <span>{isEditing ? "SAVING CHANGES..." : "WRITING TO ARCHIVE..."}</span>
                      <span>SATA 6Gb/s</span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden border-2 border-[#111111] bg-[#EEE6D8]">
                      <div className={`${styles.sectorFill} h-full bg-[#5B3DF5]`} />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={writing}
                    className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-7 py-3.5 font-chip text-xs tracking-[0.18em] text-[#FAF6F3] shadow-[5px_5px_0_#5B3DF5] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]"
                  >
                    {writing
                      ? isEditing
                        ? "SAVING..."
                        : "SUBMITTING..."
                      : isEditing
                        ? "SAVE CHANGES →"
                        : "SUBMIT TECH ROUND 2 →"}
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
                      double-check your repo is public!
                    </span>
                  )}
                </div>
              </div>

              <aside className="flex flex-col justify-between gap-6 border-t-2 border-dashed border-[#111111]/35 pt-6 lg:border-l-2 lg:border-t-0 lg:pl-7 lg:pt-0">
                <div>
                  <p className="font-chip text-[11px] tracking-[0.18em] text-[#111111]/70">
                    SUBMISSION GUIDELINES
                  </p>
                  <p className="mt-2 border-2 border-[#111111] bg-[#181A1F] p-3 font-chip text-[10px] leading-relaxed text-[#F7DE55]">
                    github.com/&lt;owner&gt;/&lt;repo&gt;
                  </p>
                  <ul className="mt-4 space-y-2.5 text-xs leading-snug text-[#111111]/85">
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#15803D]">✓</span>
                      <span><code>https://github.com/alice/smart-notes</code></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#15803D]">✓</span>
                      <span>Public repo with setup instructions in your README</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#B91C1C]">✕</span>
                      <span>Profiles, issue pages, or code-file links in the primary slot</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-bold text-[#B91C1C]">✕</span>
                      <span>Drive, Figma, GitLab, or Bitbucket in the primary slot</span>
                    </li>
                  </ul>
                </div>

                <div className="border-2 border-[#111111] bg-[#EAE6FF] p-4">
                  <p className="font-chip text-[10px] tracking-[0.16em] text-[#38229E]">
                    PRO TIP · IEEE-CS
                  </p>
                  <p className="mt-1.5 text-sm leading-snug text-[#111111]">
                    Include screenshots, local setup commands, and a short note on what you would build next.
                  </p>
                </div>
              </aside>
            </div>
          </form>
        ) : null}
      </div>
    </section>
  );
}
