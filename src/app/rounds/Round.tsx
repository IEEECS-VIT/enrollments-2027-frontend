"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ApiError,
  getRoundResult,
  getRoundStatus,
  startRoundAttempt,
  submitRoundResponse,
  updateRoundResponse,
} from "@/lib/api";
import { subscribeAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import {
  type ChipDomain,
  type ChipSubdomain,
  configStore,
  findChipDomain,
  picksStateStore,
  refreshApplications,
  refreshPortalConfig,
} from "@/lib/subdomains";
import type { DashboardRound, ResultResponse, RoundStatus } from "@/types/api";
import { Sky } from "./Sky";
import { mapAttemptQuestions, type Question } from "./questions";
import s from "./rounds.module.css";

interface AttemptState {
  index: number;
  end: number | null;
  answers: string[];
  submitted: boolean[];
}

interface StoredSessionAttempt {
  questions: Question[];
  startedAt: string;
  expiresAt: string | null;
  state: AttemptState;
}

function storageKey(roundId: number, applicationId: string): string {
  return `round-attempt:v1:${roundId}:${applicationId}`;
}

function deadline(
  question: Question | undefined,
  start: number,
  hardExpiresAtMs: number | null,
): number | null {
  if (!question?.timed || !question.time_seconds) return null;
  const qEnd = start + question.time_seconds * 1000;
  return hardExpiresAtMs !== null ? Math.min(qEnd, hardExpiresAtMs) : qEnd;
}

// Carry elapsed time across consecutive timed questions, stopping at an untimed one.
function advance(
  current: AttemptState,
  list: Question[],
  now: number,
  hardExpiresAtMs: number | null,
  next = false,
): AttemptState {
  let { index, end } = current;
  if (next && index < list.length) {
    end = Math.min(end ?? now, now);
  }
  while (end !== null && now >= end && index < list.length) {
    index++;
    end = deadline(list[index], end, hardExpiresAtMs);
  }
  if (hardExpiresAtMs !== null && now >= hardExpiresAtMs && index < list.length) {
    index = list.length;
    end = null;
  }
  return index === current.index ? current : { ...current, index, end };
}

function formatRoundLabel(roundId: number): string {
  return `Round ${String(roundId).padStart(2, "0")}`;
}

function describeState(roundInfo: DashboardRound | undefined, roundStatus: RoundStatus): string {
  if (!roundInfo) {
    return roundStatus === "active" ? "Applied" : "Applied";
  }
  switch (roundInfo.state) {
    case "available":
      return "Ready to start";
    case "in_progress":
      return "Attempt in progress";
    case "expired":
      return "Time expired";
    case "awaiting_result":
      return "Awaiting result";
    case "qualified":
      return roundInfo.result ? `Qualified (${roundInfo.result.score})` : "Qualified";
    case "disqualified":
      return roundInfo.result ? `Disqualified (${roundInfo.result.score})` : "Disqualified";
    case "locked":
      return "Locked";
  }
}

export function Round({
  domainSlug,
  roundId = 1,
  initialStatus,
}: {
  domainSlug: string;
  roundId?: number;
  initialStatus: RoundStatus | null;
}) {
  const config = useSyncExternalStore(configStore.subscribe, configStore.get, configStore.server);
  const picksSnap = useSyncExternalStore(
    picksStateStore.subscribe,
    picksStateStore.get,
    picksStateStore.server,
  );
  const domain: ChipDomain | undefined = findChipDomain(config.domains, domainSlug);

  const [roundStatus, setRoundStatus] = useState<RoundStatus | null>(initialStatus);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [choice, setChoice] = useState<string>();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    applicationId: string;
    sub: ChipSubdomain;
    questions: Question[];
    startedAt: string;
    expiresAt: string | null;
  } | null>(null);

  const [resultPanel, setResultPanel] = useState<{
    applicationId: string;
    loading: boolean;
    data: ResultResponse | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    void refreshPortalConfig();
    void refreshApplications();
    if (initialStatus === null) {
      void getRoundStatus(roundId)
        .then((res) => setRoundStatus(res.status))
        .catch((err) => {
          if (err instanceof ApiError && err.status === 404) {
            setRoundStatus("draft");
          } else {
            setStatusError("Could not reach the backend to verify round status.");
          }
        });
    }
    const unsub = subscribeAuth(() => {
      void refreshApplications();
    });
    return unsub;
  }, [initialStatus, roundId]);

  const roundLabel = formatRoundLabel(roundId);

  if (!domain) {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>{roundLabel}</div>
          <div className={s.body}>
            <h1>Domain not found</h1>
            <p>Pick a domain from the domains page to continue.</p>
            <Link href={ROUTES.DOMAINS} className={s.primary}>
              Back to domains →
            </Link>
          </div>
        </article>
      </>
    );
  }

  if (statusError) {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>
            {roundLabel} / {domain.name}
          </div>
          <div className={s.body}>
            <h1>Could not load round</h1>
            <p>{statusError}</p>
            <Link href={ROUTES.DOMAINS} className={s.primary}>
              Back to domains →
            </Link>
          </div>
        </article>
      </>
    );
  }

  if (roundStatus === null) {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>
            {roundLabel} / {domain.name}
          </div>
          <div className={s.body}>
            <h1>Checking {roundLabel}…</h1>
            <p>Connecting to the recruitment portal.</p>
          </div>
        </article>
      </>
    );
  }

  const resolvedStatus: RoundStatus = roundStatus;

  if (resolvedStatus === "draft") {
    return (
      <>
        <Sky />
        <article className={s.window}>
          <div className={s.bar}>
            {roundLabel} / {domain.name}
          </div>
          <div className={s.body}>
            <h1>{roundLabel} is unavailable</h1>
            <p>Check back when the round opens for all domains.</p>
            <Link href={ROUTES.DOMAINS} className={s.primary}>
              Back to domains →
            </Link>
          </div>
        </article>
      </>
    );
  }

  const currentApps = picksSnap.applications.filter(
    (a) => a.cycle === config.currentCycle && a.domain_code === domain.id,
  );
  const appFor = (sub: ChipSubdomain) =>
    currentApps.find((a) => a.subdomain_code === sub.id);
  const dashFor = (appId: string) =>
    picksSnap.dashboard.find((d) => d.id === appId)?.rounds.find((r) => r.number === roundId);

  const selectedSub = domain.subs.find((sub) => sub.id === choice && Boolean(appFor(sub)));
  const selectedApp = selectedSub ? appFor(selectedSub) : undefined;
  const selectedDash = selectedApp ? dashFor(selectedApp.id) : undefined;
  const eligible = domain.subs.some((sub) => Boolean(appFor(sub)));

  const canAttemptSelected =
    Boolean(selectedApp) &&
    resolvedStatus === "active" &&
    (!selectedDash ||
      selectedDash.state === "available" ||
      selectedDash.state === "in_progress");

  const handleLoadResult = async (applicationId: string) => {
    setResultPanel({ applicationId, loading: true, data: null, error: null });
    try {
      const data = await getRoundResult(applicationId, roundId);
      setResultPanel({ applicationId, loading: false, data, error: null });
    } catch (err) {
      let msg = "Could not load result.";
      if (err instanceof ApiError) {
        if (err.detail === "result_not_found") {
          msg = "No result has been recorded for this application yet.";
        } else {
          msg = err.detail ?? err.message;
        }
      }
      setResultPanel({ applicationId, loading: false, data: null, error: msg });
    }
  };

  const handleStart = async () => {
    if (!selectedSub || !selectedApp || starting) return;
    setStartError(null);
    setStarting(true);

    // Check sessionStorage first so refreshing during an active Round 1 attempt
    // restores the assigned questions instead of failing with 409 attempt_already_started.
    try {
      const raw = sessionStorage.getItem(storageKey(roundId, selectedApp.id));
      if (raw) {
        const stored = JSON.parse(raw) as StoredSessionAttempt;
        if (Array.isArray(stored.questions) && stored.questions.length > 0) {
          setActiveQuiz({
            applicationId: selectedApp.id,
            sub: selectedSub,
            questions: stored.questions,
            startedAt: stored.startedAt,
            expiresAt: stored.expiresAt,
          });
          setStarting(false);
          return;
        }
      }
    } catch {
      // Ignore invalid cached state and request from backend.
    }

    try {
      const res = await startRoundAttempt(selectedApp.id, roundId);
      const list = mapAttemptQuestions(res);
      if (list.length === 0) {
        setStartError("No questions are available for this subdomain yet.");
        setStarting(false);
        return;
      }
      setActiveQuiz({
        applicationId: selectedApp.id,
        sub: selectedSub,
        questions: list,
        startedAt: res.started_at,
        expiresAt: res.expires_at,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.detail) {
          case "attempt_already_started":
            setStartError(
              "You already started this round in another session. Only one attempt is allowed for Round 01.",
            );
            void refreshApplications();
            break;
          case "previous_round_not_qualified":
            setStartError("You must qualify the previous round before starting this one.");
            break;
          case "round_not_active":
            setStartError(`${roundLabel} is no longer active.`);
            setRoundStatus("closed");
            break;
          case "no_questions_available":
            setStartError("No questions are configured for this subdomain yet.");
            break;
          case "application_not_in_progress":
            setStartError("This application is already finalized.");
            break;
          default:
            setStartError(err.detail ?? err.message);
        }
      } else {
        setStartError(err instanceof Error ? err.message : "Could not start the round.");
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <Sky sub={activeQuiz?.sub.id ?? selectedSub?.id} />
      {activeQuiz ? (
        <Quiz
          key={`${roundId}:${activeQuiz.applicationId}`}
          roundId={roundId}
          applicationId={activeQuiz.applicationId}
          domain={domain}
          sub={activeQuiz.sub}
          list={activeQuiz.questions}
          startedAt={activeQuiz.startedAt}
          expiresAt={activeQuiz.expiresAt}
        />
      ) : (
        <article className={s.window}>
          <div className={s.bar}>
            {roundLabel} / {domain.name}
          </div>
          <div className={s.body}>
            {picksSnap.authStatus === "loading" || picksSnap.loading ? (
              <>
                <h1>Loading your applications…</h1>
                <p>Checking your enrollment status for {domain.name}.</p>
              </>
            ) : picksSnap.authStatus === "signed_out" ? (
              <>
                <h1>Sign in to continue</h1>
                <p>Log in with your Google account to view your {domain.name} applications and start {roundLabel}.</p>
                <footer>
                  <Link className="underline" href={ROUTES.DOMAINS}>
                    Back to domains
                  </Link>
                  <Link className={s.primary} href={ROUTES.LOGIN}>
                    Go to login →
                  </Link>
                </footer>
              </>
            ) : picksSnap.authStatus === "registration_required" ? (
              <>
                <h1>Complete your profile</h1>
                <p>Finish adding your username and mobile number on the login page before taking {roundLabel}.</p>
                <footer>
                  <Link className="underline" href={ROUTES.DOMAINS}>
                    Back to domains
                  </Link>
                  <Link className={s.primary} href={ROUTES.LOGIN}>
                    Complete profile →
                  </Link>
                </footer>
              </>
            ) : picksSnap.authStatus === "not_listed" ? (
              <>
                <h1>Account not listed</h1>
                <p>Your Google account is not on the enrollment list for this cycle.</p>
                <Link className={s.primary} href={ROUTES.DOMAINS}>
                  Back to domains →
                </Link>
              </>
            ) : (
              <>
                <h1 id="pick">Choose a subdomain</h1>
                <p>
                  {resolvedStatus === "closed"
                    ? `${roundLabel} is closed. Select an applied subdomain to check your result.`
                    : eligible
                      ? "Choose a subdomain you applied for. Some questions have a time limit."
                      : `You haven’t applied to any ${domain.name} subdomains yet.`}
                </p>

                <fieldset aria-labelledby="pick" className={s.choices}>
                  {domain.subs.map((sub) => {
                    const app = appFor(sub);
                    const rInfo = app ? dashFor(app.id) : undefined;
                    const disabled = !app || rInfo?.state === "locked";
                    return (
                      <label key={sub.id}>
                        <input
                          type="radio"
                          name="subdomain"
                          disabled={disabled}
                          checked={selectedSub?.id === sub.id}
                          onChange={() => {
                            setChoice(sub.id);
                            setStartError(null);
                            setResultPanel(null);
                          }}
                        />
                        <span>
                          {sub.name}
                          <small>{app ? describeState(rInfo, resolvedStatus) : "Not applied"}</small>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                {startError && (
                  <p role="alert" className="text-sm font-semibold text-[#d4145a]">
                    {startError}
                  </p>
                )}

                {selectedApp &&
                  (resolvedStatus === "closed" ||
                    (selectedDash &&
                      selectedDash.state !== "available" &&
                      selectedDash.state !== "in_progress")) && (
                    <div className="rounded-lg border border-[#141725]/25 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">
                          {selectedSub?.name} · {describeState(selectedDash, resolvedStatus)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleLoadResult(selectedApp.id)}
                          className="cursor-pointer underline font-semibold"
                        >
                          {resultPanel?.loading && resultPanel.applicationId === selectedApp.id
                            ? "Checking…"
                            : "Check result"}
                        </button>
                      </div>
                      {resultPanel?.applicationId === selectedApp.id && !resultPanel.loading && (
                        <div className="mt-2 text-sm">
                          {resultPanel.error ? (
                            <p className="text-[#d4145a]">{resultPanel.error}</p>
                          ) : resultPanel.data?.published && resultPanel.data.result ? (
                            <p>
                              Outcome: <b className="uppercase">{resultPanel.data.result.status}</b> · Score:{" "}
                              <b>{resultPanel.data.result.score}</b>
                            </p>
                          ) : (
                            <p>Results are not published yet. Check back soon.</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                <footer>
                  <Link className="underline" href={ROUTES.DOMAINS}>
                    Back to domains
                  </Link>
                  {!eligible ? (
                    <Link className={s.primary} href={`${ROUTES.ENROLL}?domain=${encodeURIComponent(domain.id)}`}>
                      Enroll in {domain.name} →
                    </Link>
                  ) : canAttemptSelected ? (
                    <button
                      className={s.primary}
                      disabled={!selectedSub || starting}
                      onClick={() => void handleStart()}
                    >
                      {starting
                        ? "Starting…"
                        : selectedDash?.state === "in_progress"
                          ? "Resume round →"
                          : "Start round →"}
                    </button>
                  ) : selectedApp ? (
                    <button
                      type="button"
                      className={s.primary}
                      onClick={() => void handleLoadResult(selectedApp.id)}
                    >
                      View result →
                    </button>
                  ) : (
                    <button className={s.primary} disabled>
                      Start round →
                    </button>
                  )}
                </footer>
              </>
            )}
          </div>
        </article>
      )}
    </>
  );
}

function Quiz({
  roundId,
  applicationId,
  domain,
  sub,
  list,
  startedAt,
  expiresAt,
}: {
  roundId: number;
  applicationId: string;
  domain: ChipDomain;
  sub: ChipSubdomain;
  list: Question[];
  startedAt: string;
  expiresAt: string | null;
}) {
  const key = storageKey(roundId, applicationId);
  const hardExpiresAtMs = expiresAt ? Date.parse(expiresAt) : null;
  const validHardExpiry =
    hardExpiresAtMs !== null && Number.isFinite(hardExpiresAtMs) ? hardExpiresAtMs : null;

  const [attempt, setAttempt] = useState<AttemptState>();
  const [now, setNow] = useState(0);
  const [saved, setSaved] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [resultState, setResultState] = useState<{
    loading: boolean;
    data: ResultResponse | null;
    error: string | null;
  }>({ loading: false, data: null, error: null });

  const title = useRef<HTMLHeadingElement>(null);
  const inflightRef = useRef<Set<number>>(new Set());
  const attemptRef = useRef<AttemptState | undefined>(undefined);

  useEffect(() => {
    attemptRef.current = attempt;
  }, [attempt]);

  const index = attempt?.index ?? -1;
  const finished = index === list.length;
  const question = list[index];
  const timed = question?.timed ?? false;
  const roundLabel = formatRoundLabel(roundId);

  const persistResponse = useCallback(
    async (qIndex: number, answerText: string, alreadySubmitted: boolean): Promise<"ok" | "expired" | "error"> => {
      const q = list[qIndex];
      const trimmed = answerText.trim();
      if (!q || !trimmed) return "ok";
      if (inflightRef.current.has(qIndex)) return "ok";
      inflightRef.current.add(qIndex);

      try {
        if (alreadySubmitted && roundId === 2) {
          try {
            await updateRoundResponse(applicationId, roundId, {
              question_id: q.id,
              response: trimmed,
            });
          } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
              await submitRoundResponse(applicationId, roundId, {
                question_id: q.id,
                response: trimmed,
              });
            } else {
              throw err;
            }
          }
        } else if (!alreadySubmitted) {
          await submitRoundResponse(applicationId, roundId, {
            question_id: q.id,
            response: trimmed,
          });
        }
        return "ok";
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 409 && err.detail === "already_answered") {
            return "ok";
          }
          if (err.detail === "attempt_expired") {
            setExpiredNotice(true);
            setSubmitError("Your attempt timer has expired.");
            return "expired";
          }
          setSubmitError(err.detail ?? err.message);
          return "error";
        }
        setSubmitError(err instanceof Error ? err.message : "Could not save response.");
        return "error";
      } finally {
        inflightRef.current.delete(qIndex);
      }
    },
    [applicationId, list, roundId],
  );

  // Initialize or restore attempt state.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nowMs = Date.now();
      const startMs = Date.parse(startedAt);
      const effectiveStart = Number.isFinite(startMs) ? startMs : nowMs;
      let current: AttemptState = {
        index: 0,
        end: deadline(list[0], effectiveStart, validHardExpiry),
        answers: list.map(() => ""),
        submitted: list.map(() => false),
      };
      try {
        const stored = JSON.parse(sessionStorage.getItem(key) ?? "null") as StoredSessionAttempt | null;
        const sState = stored?.state;
        if (
          sState &&
          Number.isInteger(sState.index) &&
          sState.index >= 0 &&
          sState.index <= list.length &&
          Array.isArray(sState.answers) &&
          sState.answers.length === list.length &&
          sState.answers.every((a) => typeof a === "string")
        ) {
          current = {
            index: sState.index,
            end: typeof sState.end === "number" ? sState.end : null,
            answers: sState.answers,
            submitted:
              Array.isArray(sState.submitted) && sState.submitted.length === list.length
                ? sState.submitted.map(Boolean)
                : list.map(() => false),
          };
        }
      } catch {
        setSaved(false);
      }
      setNow(nowMs);
      setAttempt(advance(current, list, nowMs, validHardExpiry));
    });
    return () => cancelAnimationFrame(frame);
  }, [key, list, startedAt, validHardExpiry]);

  // Tick timer for timed questions and auto-submit draft answer if time expires.
  useEffect(() => {
    if (!timed) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      const cur = attemptRef.current;
      if (!cur) return;
      const next = advance(cur, list, time, validHardExpiry);
      if (next !== cur) {
        // Submit any answered timed questions that just expired (within backend grace window).
        for (let i = cur.index; i < next.index; i++) {
          if (cur.answers[i]?.trim() && !cur.submitted[i]) {
            const ans = cur.answers[i];
            void persistResponse(i, ans, false).then((status) => {
              if (status === "ok") {
                setAttempt((prev) =>
                  prev
                    ? {
                        ...prev,
                        submitted: prev.submitted.map((sVal, idx) => (idx === i ? true : sVal)),
                      }
                    : prev,
                );
              }
            });
          }
        }
        setAttempt(next);
      }
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timed, list, validHardExpiry, persistResponse]);

  // Persist attempt to sessionStorage.
  useEffect(() => {
    if (!attempt) return;
    try {
      const payload: StoredSessionAttempt = {
        questions: list,
        startedAt,
        expiresAt,
        state: attempt,
      };
      sessionStorage.setItem(key, JSON.stringify(payload));
    } catch {
      const frame = requestAnimationFrame(() => setSaved(false));
      return () => cancelAnimationFrame(frame);
    }
  }, [attempt, expiresAt, key, list, startedAt]);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index]);

  const fetchFinalResult = useCallback(async () => {
    setResultState({ loading: true, data: null, error: null });
    try {
      const data = await getRoundResult(applicationId, roundId);
      setResultState({ loading: false, data, error: null });
    } catch (err) {
      setResultState({
        loading: false,
        data: null,
        error: err instanceof ApiError ? (err.detail ?? err.message) : "Could not check result.",
      });
    }
  }, [applicationId, roundId]);

  useEffect(() => {
    if (!finished) return;
    const frame = requestAnimationFrame(() => {
      void fetchFinalResult();
      void refreshApplications();
    });
    return () => cancelAnimationFrame(frame);
  }, [finished, fetchFinalResult]);

  if (!attempt) return null;
  const { answers, submitted } = attempt;
  const savedCount = submitted.filter(Boolean).length;
  const seconds = attempt.end === null ? 0 : Math.max(0, Math.ceil((attempt.end - now) / 1000));
  const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");

  function handleAnswer(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const value = event.target.value;
    if (!attempt || (attempt.end !== null && Date.now() >= attempt.end)) return;
    setSubmitError(null);
    setAttempt({
      ...attempt,
      answers: answers.map((a, i) => (i === index ? value : a)),
    });
  }

  async function handleNext() {
    if (!attempt || submitting || index >= list.length) return;
    setSubmitError(null);
    const currentAnswer = answers[index] ?? "";
    const wasSubmitted = submitted[index] ?? false;

    if (currentAnswer.trim() && (!wasSubmitted || roundId === 2)) {
      setSubmitting(true);
      const outcome = await persistResponse(index, currentAnswer, wasSubmitted);
      setSubmitting(false);
      if (outcome === "error") {
        return;
      }
      if (outcome === "expired") {
        setAttempt((cur) => (cur ? { ...cur, index: list.length, end: null } : cur));
        return;
      }
    }

    const clickNow = Date.now();
    setNow(clickNow);
    setAttempt((current) => {
      if (!current || current.index !== index) return current;
      const markedSubmitted = currentAnswer.trim()
        ? current.submitted.map((v, i) => (i === index ? true : v))
        : current.submitted;
      return advance(
        { ...current, submitted: markedSubmitted },
        list,
        clickNow,
        validHardExpiry,
        true,
      );
    });
  }

  return (
    <article className={`${s.window} ${s.quiz}`}>
      <div className={s.bar}>
        <svg width="34" viewBox="0 0 34 26" fill="white" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M8 23a7 7 0 0 1-1-14 10 10 0 0 1 19 1 6.5 6.5 0 0 1 0 13Z" />
          <path d="M17 20V10m-5 5 5-5 5 5" fill="none" />
        </svg>
        {roundLabel} / {domain.name} / {sub.name}
        {timed && (
          <span role="timer" aria-label="Time remaining" className={s.clock} data-low={seconds <= 10}>
            <svg width="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" />
              <path d="M10 4v6l4 2" />
            </svg>
            {time}
          </span>
        )}
      </div>

      <div key={index} className={s.body} data-answered={!!answers[index]?.trim()}>
        {finished ? (
          <>
            <h1 ref={title} tabIndex={-1}>
              {expiredNotice ? "Time expired" : "Round complete"}
            </h1>
            <p>
              You submitted {savedCount} of {list.length} questions.
            </p>
            <div className="rounded-lg border border-[#141725]/25 bg-white p-4 text-sm">
              {resultState.loading ? (
                <p>Checking result status…</p>
              ) : resultState.error ? (
                <p className="text-[#d4145a]">{resultState.error}</p>
              ) : resultState.data?.published && resultState.data.result ? (
                <p>
                  Result: <b className="uppercase">{resultState.data.result.status}</b> · Score:{" "}
                  <b>{resultState.data.result.score}</b>
                </p>
              ) : (
                <p>Results are not published yet. Check back soon.</p>
              )}
            </div>
            <footer>
              <button type="button" className="underline" onClick={() => void fetchFinalResult()}>
                Refresh result
              </button>
              <Link href={ROUTES.DOMAINS} className={s.primary}>
                Back to domains →
              </Link>
            </footer>
          </>
        ) : (
          <>
            <div className={s.progress}>
              Question {String(index + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
              <div>
                {list.map((q, i) => (
                  <i key={q.id} data-active={i <= index} />
                ))}
              </div>
            </div>
            <h1 id="prompt" ref={title} tabIndex={-1}>
              {question.prompt}
            </h1>
            {question.options ? (
              <fieldset aria-labelledby="prompt">
                {Object.entries(question.options).map(([option, text]) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="choice"
                      checked={answers[index] === option}
                      value={option}
                      onChange={handleAnswer}
                    />
                    <b>{option}</b>
                    {text}
                  </label>
                ))}
              </fieldset>
            ) : (
              <div>
                <textarea
                  aria-labelledby="prompt"
                  placeholder="Write your answer here…"
                  maxLength={1000}
                  value={answers[index]}
                  onChange={handleAnswer}
                />
                <p className="text-right text-sm">{answers[index].length} / 1000</p>
              </div>
            )}
            {submitError && (
              <p role="alert" className="text-sm font-semibold text-[#d4145a]">
                {submitError}
              </p>
            )}
            <footer>
              <span className="text-sm">
                {roundId === 1
                  ? `Answers submit and lock when you advance${timed ? " or time runs out" : ""}.`
                  : "Answers save when you advance."}
              </span>
              <button className={s.primary} disabled={submitting} onClick={() => void handleNext()}>
                {submitting ? "Saving…" : index === list.length - 1 ? "Finish →" : "Next →"}
              </button>
            </footer>
          </>
        )}
        {!saved && <p role="alert">Storage unavailable. Reloading may lose local progress.</p>}
      </div>
    </article>
  );
}
