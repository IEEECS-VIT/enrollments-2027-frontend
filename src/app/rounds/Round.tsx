"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ApiError,
  startRoundAttempt,
  submitRoundResponse,
  updateRoundResponse,
  type AttemptResponse,
  type DashboardApplication,
  type DashboardRound,
  type QuestionOut,
} from "@/lib/api";
import { useAuthState } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import { refreshDashboard, usePortalData } from "@/lib/portal";
import {
  currentCycleApplications,
  matchesChipDomain,
  matchesChipSubdomain,
} from "@/lib/subdomains";
import { Sky } from "./Sky";
import type { Domain } from "./questions";
import s from "./rounds.module.css";

type Subdomain = Domain["subs"][number];

interface StoredAttempt {
  questions: Record<string, QuestionOut>;
  started_at: string;
  expires_at: string | null;
  index: number;
  answers: Record<string, string>;
  submitted: Record<string, string>;
  finished: boolean;
}

function storageKey(applicationId: string, roundId: number): string {
  return `round-attempt:v1:${applicationId}:${roundId}`;
}

function readStoredAttempt(applicationId: string, roundId: number): StoredAttempt | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(applicationId, roundId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAttempt>;
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.questions &&
      typeof parsed.questions === "object" &&
      typeof parsed.index === "number"
    ) {
      return {
        questions: parsed.questions,
        started_at: parsed.started_at ?? "",
        expires_at: parsed.expires_at ?? null,
        index: parsed.index,
        answers: parsed.answers ?? {},
        submitted: parsed.submitted ?? {},
        finished: Boolean(parsed.finished),
      };
    }
  } catch {
    // Ignore corrupt storage
  }
  return null;
}

function writeStoredAttempt(applicationId: string, roundId: number, data: StoredAttempt): boolean {
  if (typeof window === "undefined") return false;
  try {
    sessionStorage.setItem(storageKey(applicationId, roundId), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function formatStateLabel(round: DashboardRound | undefined): string {
  if (!round) return "Applied";
  switch (round.state) {
    case "available":
      return "Applied · Ready";
    case "in_progress":
      return "In progress";
    case "expired":
      return "Expired";
    case "awaiting_result":
      return "Awaiting result";
    case "qualified":
      return round.result ? `Qualified (${round.result.score})` : "Qualified";
    case "disqualified":
      return round.result ? `Not qualified (${round.result.score})` : "Not qualified";
    case "locked":
      return "Locked";
  }
}

function formatRoundError(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return err instanceof Error ? err.message : "Something went wrong. Please try again.";
  }
  switch (err.detail) {
    case "round_not_active":
      return "This round is not currently active.";
    case "previous_round_not_qualified":
      return "You must qualify in the previous round first.";
    case "attempt_already_started":
      return "Your Round 01 attempt was already started.";
    case "no_questions_available":
      return "No questions are configured for this subdomain yet.";
    case "application_not_in_progress":
      return "This application is no longer in progress.";
    case "attempt_expired":
      return "Time for this attempt has expired.";
    case "already_answered":
      return "This question has already been submitted.";
    case "invalid_mcq_option":
      return "Please select a valid option.";
    case "empty_response":
      return "Please enter a response before submitting.";
    default:
      return err.detail;
  }
}

export function Round({ domain }: { domain: Domain }) {
  const auth = useAuthState();
  const portal = usePortalData();

  const [choice, setChoice] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<{
    applicationId: string;
    roundId: number;
    sub: Subdomain;
    initial: StoredAttempt;
  } | null>(null);
  const confirmTitle = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (confirming) confirmTitle.current?.focus({ preventScroll: true });
  }, [confirming]);

  const apps = currentCycleApplications(portal.dashboard, portal.config);
  const findApp = (sub: Subdomain): DashboardApplication | undefined =>
    apps.find((a) => matchesChipDomain(a.domain_code, domain.id) && matchesChipSubdomain(a.subdomain_code, sub.id));

  const activeRound = portal.config?.active_round;
  const roundOpen = activeRound?.status === "active";

  const maxKnownRound = apps.reduce(
    (max, app) => Math.max(max, ...app.rounds.map((r) => r.number), 0),
    0,
  );
  const roundId = activeRound?.number ?? (maxKnownRound > 0 ? maxKnownRound : 1);
  const roundLabel = `Round ${String(roundId).padStart(2, "0")}`;

  const selected = domain.subs.find((sub) => sub.id === choice && findApp(sub));
  const selectedApp = selected ? findApp(selected) : undefined;
  const selectedRound = selectedApp?.rounds.find((r) => r.number === roundId);
  const eligible = domain.subs.some((sub) => Boolean(findApp(sub)));

  if (activeSession) {
    return (
      <>
        <Sky sub={activeSession.sub.id} />
        <Quiz
          key={`${activeSession.applicationId}:${activeSession.roundId}`}
          domain={domain}
          sub={activeSession.sub}
          applicationId={activeSession.applicationId}
          roundId={activeSession.roundId}
          initial={activeSession.initial}
          onExit={() => {
            setActiveSession(null);
            setConfirming(false);
            void refreshDashboard().catch(() => {});
          }}
        />
      </>
    );
  }

  if (auth.status === "loading" || portal.configLoading || (auth.status === "registered" && portal.dashboardLoading && !portal.dashboard)) {
    return (
      <>
        <Sky sub={selected?.id} />
        <article className={s.window}>
          <div className={s.bar}>{roundLabel} / {domain.name}</div>
          <div className={s.body}>
            <h1>Loading {roundLabel}…</h1>
            <p>Checking round status and your applications.</p>
          </div>
        </article>
      </>
    );
  }

  if (auth.status !== "registered") {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>{roundLabel} / {domain.name}</div>
          <div className={s.body}>
            <h1>Sign in to continue</h1>
            <p>Log in with your VIT Google account to view or take {roundLabel}.</p>
            <footer>
              <Link className="underline" href={ROUTES.DOMAINS}>Back to domains</Link>
              <Link href={ROUTES.LOGIN} className={s.primary}>Log in →</Link>
            </footer>
          </div>
        </article>
      </>
    );
  }

  if (!roundOpen && maxKnownRound === 0) {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>{roundLabel} / {domain.name}</div>
          <div className={s.body}>
            <h1>{roundLabel} is unavailable</h1>
            <p>Check back when the round opens.</p>
            <Link href={ROUTES.DOMAINS} className={s.primary}>Back to domains →</Link>
          </div>
        </article>
      </>
    );
  }

  const cachedAttempt =
    selectedApp && selectedRound?.state === "in_progress"
      ? readStoredAttempt(selectedApp.id, roundId)
      : null;

  const canLaunchSelected =
    Boolean(selectedApp && roundOpen) &&
    (selectedRound?.state === "available" ||
      (selectedRound?.state === "in_progress" && (roundId >= 2 || Boolean(cachedAttempt))));

  async function beginAttempt() {
    if (!selected || !selectedApp || starting) return;
    setStartError(null);

    if (selectedRound?.state === "in_progress" && roundId === 1) {
      const cached = readStoredAttempt(selectedApp.id, roundId);
      if (cached) {
        setActiveSession({
          applicationId: selectedApp.id,
          roundId,
          sub: selected,
          initial: cached,
        });
        return;
      }
      setStartError("Round 01 was already started in another session.");
      return;
    }

    setStarting(true);
    try {
      const attempt: AttemptResponse = await startRoundAttempt(selectedApp.id, roundId);
      const existing = readStoredAttempt(selectedApp.id, roundId);
      const stored: StoredAttempt = {
        questions: attempt.questions,
        started_at: attempt.started_at,
        expires_at: attempt.expires_at,
        index: existing?.finished ? 0 : (existing?.index ?? 0),
        answers: existing?.answers ?? {},
        submitted: existing?.submitted ?? {},
        finished: false,
      };
      writeStoredAttempt(selectedApp.id, roundId, stored);
      void refreshDashboard().catch(() => {});
      setActiveSession({
        applicationId: selectedApp.id,
        roundId,
        sub: selected,
        initial: stored,
      });
    } catch (err) {
      setStartError(formatRoundError(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <Sky sub={selected?.id} />
      {confirming && selected && selectedApp ? (
        <article className={s.window}>
          <div className={s.bar}>{roundLabel} / {domain.name} / {selected.name}</div>
          <div className={s.body}>
            <h1 ref={confirmTitle} tabIndex={-1}>Start {roundLabel} for {selected.name}?</h1>
            <p>
              {roundId === 1
                ? "Your timer starts immediately when you confirm, and answers lock as you advance. Round 01 allows one attempt."
                : `You can submit and update your answers while ${roundLabel} remains active.`}
            </p>
            {startError && <p role="alert" className="text-sm font-semibold text-[#d4145a]">{startError}</p>}
            <footer>
              <button
                type="button"
                className="bg-white hover:bg-[#edf6ff]"
                disabled={starting}
                onClick={() => {
                  setStartError(null);
                  setConfirming(false);
                }}
              >
                ← Back
              </button>
              <button
                type="button"
                className={s.primary}
                disabled={starting}
                onClick={() => void beginAttempt()}
              >
                {starting ? "Starting…" : "Confirm & start →"}
              </button>
            </footer>
          </div>
        </article>
      ) : (
        <article className={s.window}>
          <div className={s.bar}>{roundLabel} / {domain.name}</div>
          <div className={s.body}>
            <h1 id="pick">Choose a subdomain</h1>
            <p>
              {eligible
                ? roundOpen
                  ? "Pick an applied subdomain to begin or view your progress."
                  : `${roundLabel} is currently closed. Select an applied subdomain to view its status.`
                : `No ${domain.name} subdomains applied yet.`}
            </p>
            <fieldset aria-labelledby="pick" className={s.choices}>
              {domain.subs.map((sub) => {
                const app = findApp(sub);
                const r = app?.rounds.find((item) => item.number === roundId);
                return (
                  <label key={sub.id}>
                    <input
                      type="radio"
                      name="subdomain"
                      disabled={!app}
                      checked={selected?.id === sub.id}
                      onChange={() => {
                        setChoice(sub.id);
                        setStartError(null);
                      }}
                    />
                    <span>
                      {sub.name}
                      <small>{app ? formatStateLabel(r) : "Not applied"}</small>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            {selectedApp && selectedRound?.state === "in_progress" && roundId === 1 && !cachedAttempt && (
              <p className="text-sm font-medium text-[#d4145a]">
                Your Round 01 attempt was already started in another browser tab or session.
              </p>
            )}
            {selectedRound?.result && (
              <p className="text-sm font-semibold">
                Result: {selectedRound.result.status.toUpperCase()} · Score {selectedRound.result.score}
              </p>
            )}
            {selectedRound?.state === "locked" && roundId > 1 && (() => {
              const prev = selectedApp?.rounds.find((item) => item.number === roundId - 1);
              return prev ? (
                <p className="text-sm font-medium">
                  Round {String(prev.number).padStart(2, "0")}: {formatStateLabel(prev)}
                </p>
              ) : null;
            })()}
            {startError && <p role="alert" className="text-sm font-semibold text-[#d4145a]">{startError}</p>}
            <footer>
              <Link className="underline" href={ROUTES.DOMAINS}>Back to domains</Link>
              {eligible ? (
                <button
                  type="button"
                  className={s.primary}
                  disabled={!canLaunchSelected || starting}
                  onClick={() => {
                    if (selectedRound?.state === "in_progress") {
                      void beginAttempt();
                    } else {
                      setStartError(null);
                      setConfirming(true);
                    }
                  }}
                >
                  {starting
                    ? "Loading…"
                    : selectedRound?.state === "in_progress"
                      ? roundId >= 2 ? "Edit submission →" : "Resume round →"
                      : "Start round →"}
                </button>
              ) : (
                <Link className={s.primary} href={`/enroll?domain=${domain.id}`}>
                  Enroll in {domain.name} →
                </Link>
              )}
            </footer>
          </div>
        </article>
      )}
    </>
  );
}

function Quiz({
  domain,
  sub,
  applicationId,
  roundId,
  initial,
  onExit,
}: {
  domain: Domain;
  sub: Subdomain;
  applicationId: string;
  roundId: number;
  initial: StoredAttempt;
  onExit: () => void;
}) {
  const entries = Object.entries(initial.questions);
  const [index, setIndex] = useState(Math.min(initial.index, entries.length));
  const [answers, setAnswers] = useState<Record<string, string>>(initial.answers);
  const [submitted, setSubmitted] = useState<Record<string, string>>(initial.submitted);
  const [finished, setFinished] = useState(initial.finished || entries.length === 0);
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);

  const expiresMs = initial.expires_at ? Date.parse(initial.expires_at) : null;
  const currentEntry = entries[index];
  const questionId = currentEntry?.[0] ?? "";
  const question = currentEntry?.[1];
  const roundLabel = `Round ${String(roundId).padStart(2, "0")}`;

  useEffect(() => {
    if (expiresMs === null) return;
    function tick() {
      setNow(Date.now());
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [expiresMs]);

  useEffect(() => {
    const ok = writeStoredAttempt(applicationId, roundId, {
      questions: initial.questions,
      started_at: initial.started_at,
      expires_at: initial.expires_at,
      index,
      answers,
      submitted,
      finished,
    });
    if (!ok) {
      const frame = requestAnimationFrame(() => setSaved(false));
      return () => cancelAnimationFrame(frame);
    }
  }, [applicationId, roundId, initial.questions, initial.started_at, initial.expires_at, index, answers, submitted, finished]);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index, finished]);

  const attemptExpired = expiresMs !== null && now >= expiresMs;
  const seconds = expiresMs === null ? 0 : Math.max(0, Math.ceil((expiresMs - now) / 1000));
  const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");

  const currentAnswer = answers[questionId] ?? "";
  const questionLockedByTimer = Boolean(question?.timed && attemptExpired);
  const submittedCount = Object.keys(submitted).length;

  function handleAnswer(value: string) {
    if (questionLockedByTimer || submitting) return;
    setSubmitError(null);
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function submitAndAdvance() {
    if (!question || submitting) return;
    setSubmitError(null);

    const trimmed = currentAnswer.trim();
    const shouldSubmit =
      !questionLockedByTimer &&
      trimmed.length > 0 &&
      (submitted[questionId] === undefined || (roundId === 2 && submitted[questionId] !== currentAnswer));

    let nextSubmitted = submitted;

    if (shouldSubmit) {
      setSubmitting(true);
      try {
        const payload = { question_id: questionId, response: currentAnswer };
        if (submitted[questionId] !== undefined && roundId === 2) {
          await updateRoundResponse(applicationId, roundId, payload);
        } else {
          try {
            await submitRoundResponse(applicationId, roundId, payload);
          } catch (err) {
            if (err instanceof ApiError && err.detail === "already_answered" && roundId === 2) {
              await updateRoundResponse(applicationId, roundId, payload);
            } else {
              throw err;
            }
          }
        }
        nextSubmitted = { ...submitted, [questionId]: currentAnswer };
        setSubmitted(nextSubmitted);
      } catch (err) {
        if (err instanceof ApiError && err.detail === "already_answered") {
          nextSubmitted = { ...submitted, [questionId]: currentAnswer };
          setSubmitted(nextSubmitted);
        } else if (err instanceof ApiError && err.detail === "attempt_expired") {
          setSubmitError("Time expired for this question. Advancing…");
        } else {
          setSubmitError(formatRoundError(err));
          setSubmitting(false);
          return;
        }
      } finally {
        setSubmitting(false);
      }
    }

    if (index >= entries.length - 1) {
      setFinished(true);
      void refreshDashboard().catch(() => {});
    } else {
      setIndex((i) => i + 1);
    }
  }

  return (
    <article className={`${s.window} ${s.quiz}`}>
      <div className={s.bar}>
        <svg width="34" viewBox="0 0 34 26" fill="white" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M8 23a7 7 0 0 1-1-14 10 10 0 0 1 19 1 6.5 6.5 0 0 1 0 13Z" />
          <path d="M17 20V10m-5 5 5-5 5 5" fill="none" />
        </svg>
        {roundLabel} / {domain.name} / {sub.name}
        {expiresMs !== null && (
          <span role="timer" aria-label="Time remaining" className={s.clock} data-low={seconds <= 10}>
            <svg width="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" /><path d="M10 4v6l4 2" />
            </svg>{time}
          </span>
        )}
      </div>
      <div key={finished ? "done" : questionId} className={s.body} data-answered={!!currentAnswer.trim()}>
        {finished ? (
          <>
            <h1 ref={title} tabIndex={-1}>Round complete</h1>
            <p>Submitted {submittedCount} of {entries.length} responses.</p>
            <footer>
              <button type="button" className="bg-white hover:bg-[#edf6ff]" onClick={onExit}>
                Round summary
              </button>
              <Link href={ROUTES.DOMAINS} className={s.primary}>Back to domains →</Link>
            </footer>
          </>
        ) : question ? (
          <>
            <div className={s.progress}>
              Question {String(index + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}
              <div>{entries.map(([qid], i) => <i key={qid} data-active={i <= index} />)}</div>
            </div>
            <h1 id="prompt" ref={title} tabIndex={-1}>{question.question}</h1>
            {question.type === "mcq" && question.options ? (
              <fieldset aria-labelledby="prompt">
                {Object.entries(question.options).map(([option, text]) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="choice"
                      disabled={questionLockedByTimer || submitting}
                      checked={currentAnswer === option}
                      value={option}
                      onChange={(e) => handleAnswer(e.target.value)}
                    />
                    <b>{option}</b>{text}
                  </label>
                ))}
              </fieldset>
            ) : (
              <div>
                <textarea
                  aria-labelledby="prompt"
                  placeholder="Write your answer here…"
                  maxLength={1000}
                  disabled={questionLockedByTimer || submitting}
                  value={currentAnswer}
                  onChange={(e) => handleAnswer(e.target.value)}
                />
                <p className="text-right text-sm">{currentAnswer.length} / 1000</p>
              </div>
            )}
            {questionLockedByTimer && (
              <p role="alert" className="text-sm font-semibold text-[#d4145a]">
                Time expired for timed questions.
              </p>
            )}
            {submitError && (
              <p role="alert" className="text-sm font-semibold text-[#d4145a]">{submitError}</p>
            )}
            <footer>
              <div className="flex items-center gap-3">
                {roundId === 2 && index > 0 && (
                  <button
                    type="button"
                    className="bg-white hover:bg-[#edf6ff]"
                    disabled={submitting}
                    onClick={() => {
                      setSubmitError(null);
                      setIndex((i) => i - 1);
                    }}
                  >
                    ← Back
                  </button>
                )}
                <span className="text-sm">
                  {roundId === 2
                    ? "You can edit Round 02 responses until the round closes."
                    : `Answers lock on submit${question.timed ? " or timeout" : ""}.`}
                </span>
              </div>
              <button
                type="button"
                className={s.primary}
                disabled={submitting}
                onClick={() => void submitAndAdvance()}
              >
                {submitting ? "Saving…" : index === entries.length - 1 ? "Finish →" : "Next →"}
              </button>
            </footer>
          </>
        ) : null}
        {!saved && <p role="alert">Storage unavailable. Reloading may lose local progress.</p>}
      </div>
    </article>
  );
}
