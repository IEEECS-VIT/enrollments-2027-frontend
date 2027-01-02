"use client";

import { useState, type FormEvent } from "react";
import { AimlTaskBrief } from "@/components/round2/AimlTaskBrief";
import { AppTaskBrief } from "@/components/round2/AppTaskBrief";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { HackerRankUsernameForm } from "@/components/round2/HackerRankUsernameForm";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { OtherLinksField, type OtherLinkDraft } from "@/components/round2/OtherLinksField";
import { Round2AccessNotice, Round2LockedCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { SubmissionReceipt } from "@/components/round2/SubmissionReceipt";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { WebTaskBrief } from "@/components/round2/WebTaskBrief";
import { HddFallback } from "@/components/round2/models/DeviceFallbacks";
import { HddModel } from "@/components/round2/models/HddModel";
import { StorageCanvas } from "@/components/round2/models/StorageCanvas";
import { useRound2Session } from "@/hooks/useRound2Session";
import { getProfile } from "@/lib/auth";
import { message } from "@/lib/portal";
import { CC_CONTEST_URL, ROUND2_DOMAINS } from "@/lib/round2Config";
import { validateGithubRepo, validateOtherLink } from "@/lib/round2Validators";
import {
  parseLinkSubmission,
  serializeLinkSubmission,
  subdomainCodeToTrackId,
  type SavedOtherLink,
} from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.tech;
const CC_CONFIG = {
  ...CONFIG,
  subtitle: "Open the hard drive for the CC brief, then solve and submit your solutions on HackerRank.",
};

export function TechSubmissionPage() {
  const session = useRound2Session("tech");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [manualTrack, setManualTrack] = useState<{ appId: string | null; trackId: string } | null>(null);
  const [draftState, setDraftState] = useState<{
    appId: string | null;
    repoUrl: string;
    repoTouched: boolean;
    otherLinks: OtherLinkDraft[];
    notes: string;
    formError: string | null;
    editing: boolean;
  } | null>(null);
  const [writing, setWriting] = useState(false);
  const [ccDraft, setCcDraft] = useState<{ key: string; username: string | null } | null>(null);

  const selectedAppId = session.selectedApp?.id ?? null;
  const selectedSubCode = session.selectedApp?.subdomain_code ?? null;
  const saved = session.savedPrimary;
  const primaryQuestionId = session.primaryQuestionId;

  const mappedTrackId = selectedSubCode ? subdomainCodeToTrackId(selectedSubCode) : null;
  const isCcContest = mappedTrackId === "cc";
  const ccKey = `${session.user?.uid}:${selectedAppId}`;
  const savedUsername = saved?.response.trim() ?? "";
  const username = (ccDraft?.key === ccKey ? ccDraft.username : null)
    ?? (savedUsername || getProfile()?.username || "");
  const canOpenContest = Boolean(savedUsername && username.trim() === savedUsername);
  const defaultTrackId =
    mappedTrackId && CONFIG.tracks.some((t) => t.id === mappedTrackId)
      ? mappedTrackId
      : CONFIG.tracks[0].id;
  const trackId = manualTrack?.appId === selectedAppId ? manualTrack.trackId : defaultTrackId;
  const assignedTask = trackId === "web" ? <WebTaskBrief />
    : trackId === "app" ? <AppTaskBrief />
    : trackId === "aiml" ? <AimlTaskBrief />
    : undefined;

  const activeDraft = draftState?.appId === selectedAppId ? draftState : null;
  const repoUrl = activeDraft?.repoUrl ?? "";
  const repoTouched = activeDraft?.repoTouched ?? false;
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
              repoUrl: "",
              repoTouched: false,
              otherLinks: [],
              notes: "",
              formError: null,
              editing: false,
            };
      return { ...base, ...patch };
    });
  };

  const repoCheck = validateGithubRepo(repoUrl);
  const showRepoError = (repoTouched || repoUrl.trim().length > 0) && !repoCheck.ok;
  const repoValid = repoCheck.ok;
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
    updateDraft({ repoTouched: true, formError: null });

    if (!session.primaryQuestionId) {
      getDriveSound().reject();
      updateDraft({ formError: "Could not find the Round 2 prompt. Refresh status and try again." });
      return;
    }

    if (!repoCheck.ok) {
      getDriveSound().reject();
      updateDraft({ formError: repoCheck.reason });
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
      primaryUrl: repoCheck.data.normalizedUrl,
      otherLinks: cleanedExtras,
      notes: notes.trim(),
    });

    setWriting(true);
    getDriveSound().hddOpen();

    try {
      await session.submitResponse(session.primaryQuestionId, serialized);
      updateDraft({ editing: false, formError: null });
      getDriveSound().stampPunch();
    } catch (err) {
      getDriveSound().reject();
      updateDraft({ formError: message(err) });
    } finally {
      setWriting(false);
    }
  };

  if (!session.selectedApp) {
    return <Round2AccessNotice gate={session.gate} onRetry={session.refreshAll} />;
  }

  return (
    <section
      aria-label={isCcContest ? "Tech Round 2 CC contest" : "Tech Round 2 submission"}
      className={`${styles.stage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1
              className="relative w-fit whitespace-nowrap font-display text-[clamp(2.4rem,4.6vw,4.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] text-[#111111]"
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
          <MediaNavStrip bays={session.bays} active="tech" />
        </header>

        <ApplicationSwitcher
          applications={session.applications}
          selectedAppId={selectedAppId}
          onSelect={session.setSelectedAppId}
          accentInk={CONFIG.ink}
        />

        {session.taskVisible && (
          <TaskDevicePanel
            config={isCcContest ? CC_CONFIG : CONFIG}
            open={deviceOpen}
            onToggle={handleToggleDevice}
            activeTrackId={trackId}
            assignedTask={assignedTask}
            onTrackChange={selectedAppId ? undefined : (next) => setManualTrack({ appId: selectedAppId, trackId: next })}
            verified={repoValid || Boolean(saved)}
            actionLabelClosed={isCcContest ? "OPEN DRIVE & VIEW CONTEST BRIEF" : "OPEN DRIVE & VIEW TASK"}
            actionLabelOpen="CLOSE DRIVE LID"
            markerPrompt={isCcContest ? "click the hard drive to inspect the contest brief" : "click the hard drive to inspect the task"}
            deadlineIso={session.round2?.expires_at ?? null}
            attemptQuestions={session.attemptQuestions}
            attemptLoading={session.attemptLoading}
            attemptStartedAt={session.attempt?.started_at ?? session.round2?.started_at ?? null}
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
              <HddModel open={deviceOpen} verified={repoValid || Boolean(saved)} />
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

        {!session.loading && isCcContest && session.gate === null && !session.result && (
          <section aria-labelledby="cc-contest-title" className="border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] bg-[#181A1F] px-5 py-3.5 font-display text-sm font-bold tracking-wide text-[#FAF6F3]">
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="size-3 shrink-0 border border-[#FAF6F3] bg-[#5B3DF5]" />
                COMPETITIVE CODING · CC
              </span>
              <span className="text-[#F7DE55]">HACKERRANK CONTEST</span>
            </div>
            <div className="grid gap-8 p-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:p-8">
              <div>
                <h2 id="cc-contest-title" className="font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold uppercase leading-none tracking-[-0.03em] text-[#111111]"
                  style={{ fontVariationSettings: '"wdth" 75' }}>
                  Competitive Programming Round
                </h2>
                <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-[#111111]/85 sm:text-lg">
                  Round 2 for Competitive Coding takes place on HackerRank. Aim for accepted verdicts on as many problems as you can using efficient solutions. Submit your code directly in the contest.
                </p>
                <a
                  href={canOpenContest ? CC_CONTEST_URL : undefined}
                  target="_blank"
                  rel="noreferrer"
                  role={canOpenContest ? undefined : "link"}
                  aria-disabled={canOpenContest ? undefined : true}
                  aria-describedby={canOpenContest ? undefined : "cc-contest-locked"}
                  className={`mt-6 inline-flex items-center gap-3 border-2 px-5 py-3.5 font-display text-sm font-bold ${
                    canOpenContest
                      ? "border-[#111111] bg-[#5B3DF5] text-white shadow-[5px_5px_0_#111111] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]"
                      : "cursor-not-allowed border-[#111111]/35 bg-[#EEE6D8] text-[#111111]/75"
                  }`}
                >
                  OPEN CC CONTEST ON HACKERRANK <span aria-hidden="true">↗</span>
                </a>
                {!canOpenContest && (
                  <p id="cc-contest-locked" className="mt-2 text-sm text-[#111111]/75">
                    Save your HackerRank username below to unlock the contest link.
                  </p>
                )}
              </div>
              <aside className="border-t-2 border-dashed border-[#111111]/35 pt-5 md:border-l-2 md:border-t-0 md:pl-7 md:pt-0">
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#38229E] sm:text-lg">Before you start</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-[#111111]/85 marker:text-[#5B3DF5] sm:text-lg">
                  <li>Sign in to HackerRank and check the contest schedule on the contest page.</li>
                  <li>Read the rules and scoring before you start solving.</li>
                  <li>Read each problem’s constraints and check the verdicts on your submissions.</li>
                </ul>
              </aside>
            </div>
            <div className="border-t-2 border-dashed border-[#111111]/35 p-5 md:px-8 md:py-6">
              {session.canWrite && primaryQuestionId ? (
                <HackerRankUsernameForm
                  key={ccKey}
                  username={username}
                  savedUsername={savedUsername}
                  onChange={(value) => setCcDraft((previous) =>
                    value === null && previous?.key !== ccKey ? previous : { key: ccKey, username: value }
                  )}
                  onSave={(username) => session.submitResponse(primaryQuestionId, username)}
                />
              ) : (
                <p className="text-sm text-[#111111]/75">HackerRank username submission is unavailable right now.</p>
              )}
            </div>
          </section>
        )}

        {!isCcContest && !session.loading && showReceipt && saved && (
          <SubmissionReceipt
            config={CONFIG}
            saved={saved}
            trackLabel={activeTrackLabel}
            primaryFieldLabel="VERIFIED GITHUB REPOSITORY"
            stampText={saved.last_modified_at !== saved.created_at ? "UPDATED" : "SUBMITTED"}
            canEdit={session.canWrite}
            onEdit={() => {
              getDriveSound().tick();
              const parsed = parseLinkSubmission(saved.response);
              updateDraft({
                repoUrl: parsed.primaryUrl,
                otherLinks: parsed.otherLinks.map((l) => ({ id: l.id, label: l.label, url: l.url })),
                notes: parsed.notes,
                editing: true,
                formError: null,
              });
            }}
          />
        )}

        {!isCcContest && !session.loading && session.canWrite && !showReceipt && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111111] bg-[#181A1F] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-bold tracking-wide">
                  {saved ? "UPDATE YOUR SUBMISSION" : "SUBMIT YOUR PROJECT"}
                </span>
                <span className="hidden font-display text-xs font-bold tracking-wide text-[#FAF6F3]/60 sm:inline">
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
                  className="font-display text-xs font-bold tracking-wide"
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
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="tech-github-url"
                      className="font-display text-xs font-bold tracking-wide text-[#111111]"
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
                        updateDraft({ repoUrl: e.target.value, ...(formError ? { formError: null } : {}) });
                      }}
                      onBlur={() => updateDraft({ repoTouched: true })}
                      placeholder="https://github.com/user/repo"
                      aria-invalid={showRepoError ? "true" : undefined}
                      aria-describedby="tech-github-feedback"
                      className={`w-full border-2 bg-white px-4 py-3.5 text-base font-semibold text-[#111111] placeholder:font-normal placeholder:text-[#111111]/60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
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
                        <span className="border border-[#14532D] bg-[#DCFCE7] px-2 py-0.5 font-display text-xs font-bold tracking-wide">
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
                    onChange={(next) => updateDraft({ otherLinks: next })}
                    accentInk={CONFIG.ink}
                    labelHint="Attach your Google Drive folder, live deployment (Vercel/Netlify), Colab notebook, APK, or demo video."
                    urlPlaceholder="https://drive.google.com/... or https://your-app.vercel.app"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tech-notes"
                    className="font-display text-xs font-bold tracking-wide text-[#111111]"
                  >
                    IMPLEMENTATION NOTES (OPTIONAL)
                  </label>
                  <textarea
                    id="tech-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => updateDraft({ notes: e.target.value })}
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
                    <div className="flex justify-between font-display text-xs font-bold tracking-wide text-[#111111]">
                      <span>{saved ? "SAVING CHANGES..." : "SUBMITTING..."}</span>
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
                    className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-7 py-3.5 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[5px_5px_0_#5B3DF5] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5]"
                  >
                    {writing
                      ? saved
                        ? "SAVING..."
                        : "SUBMITTING..."
                      : saved
                        ? "SAVE CHANGES →"
                        : "SUBMIT TECH ROUND 2 →"}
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
                      double-check your repo is public!
                    </span>
                  )}
                </div>
              </div>

              <aside className="flex flex-col justify-between gap-6 border-t-2 border-dashed border-[#111111]/35 pt-6 lg:border-l-2 lg:border-t-0 lg:pl-7 lg:pt-0">
                <div>
                  <p className="font-display text-xs font-bold tracking-wide text-[#111111]/70">
                    SUBMISSION GUIDELINES
                  </p>
                  <p className="mt-2 border-2 border-[#111111] bg-[#181A1F] p-3 font-display text-xs font-bold tracking-wide leading-relaxed text-[#F7DE55]">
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
                  <p className="font-display text-xs font-bold tracking-wide text-[#38229E]">
                    PRO TIP · IEEE-CS
                  </p>
                  <p className="mt-1.5 text-sm leading-snug text-[#111111]">
                    Include screenshots, local setup commands, and a short note on what you would build next.
                  </p>
                </div>
              </aside>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
