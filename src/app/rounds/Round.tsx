"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useApplications } from "@/components/enroll/useApplications";
import { catalogue, domainCodeToId } from "@/lib/subdomains";
import { useConfig, usePortal } from "@/lib/usePortal";
import { decided, message, PortalError, request, type Attempt, type Result, type RoundInfo } from "@/lib/portal";
import { CameraPreview, QuizGuard, useQuizCamera, limit, enterFullscreen, readyForQuiz, supportsFullscreen } from "./QuizGuard";
import { ROUND2_DOMAIN_LIST } from "@/lib/round2Config";
import { useMusic } from "@/components/common/IpodPlayer";
import { Briefing } from "./Briefing";
import s from "./rounds.module.css";

const display = (value: string) => value.replaceAll("_", " ");
const displayState = (state: string) => state === "disqualified" ? "not selected" : display(state);

export function Round({ application, domain }: { application?: string; domain?: string }) {
  const { config, error } = useConfig();
  const apps = useApplications();
  const choices = apps.current?.dashboard.applications;
  const selected = choices?.find(a => a.id === application);
  const domains = [...new Set(choices?.map(a => a.domain_code))];
  const current = selected?.domain_code ?? domains.find(code => code === domain) ?? domains[0];
  const discs = catalogue(config);
  const domainName = (code: string) => discs.find(d => d.id === code)?.name ?? display(code);
  const disc = discs.find(d => d.id === current);
  const subName = (code: string) => disc?.subs.find(sub => sub.id === code)?.name ?? display(code);
  const active = config?.active_round;
  const bay = selected && ROUND2_DOMAIN_LIST.find(item => item.id === domainCodeToId(selected.domain_code));
  return <>
    <article className={s.window}>
      <header className={s.bar}>IEEE-CS / {selected ? subName(selected.subdomain_code) : "Enrollment"} / Rounds
        {selected && <span className={s.nowPlaying}>&bull; Now playing &middot; {selected.cycle} {domainName(selected.domain_code)}</span>}
      </header>
      <div className={s.body}>
        {error || apps.error ? (
          <p role="alert">{error || apps.error}</p>
        ) : !config ? <p role="status">Checking rounds…</p> : !apps.user ? (
          <>
            <h1>{active ? "Round " + active.number : "No active round"}</h1>
            <p>{active ? "Sign in to check your eligibility." : "Check back when the next round opens."}</p>
            <Link className={s.primary} href="/login">Log in</Link>
          </>
        ) : !choices ? <p role="status">Loading applications…</p> : !choices.length ? (
          <h1>No applications found</h1>
        ) : !selected ? (
          <>
            <h1>My rounds</h1>
            <nav className={s.domains} aria-label="Rounds by domain">
              {domains.map(code => (
                <Link key={code} href={{ pathname: "/rounds", query: { domain: code } }}
                  aria-current={code === current ? "page" : undefined}>
                  {domainName(code)}
                </Link>
              ))}
            </nav>
            <ul className={s.applications} aria-label={domainName(current) + " applications"}>
              {choices.filter(a => a.domain_code === current).map(a => (
                <li key={a.id}>
                  <Link href={{ pathname: "/rounds", query: { application: a.id } }}>
                    <span>
                      <strong>{subName(a.subdomain_code)}</strong>
                      <span className="ml-3 text-sm">{a.cycle} · {display(a.status)}</span>
                      <span className="mt-1 flex flex-wrap gap-x-4 text-sm">
                        {a.rounds.length ? a.rounds.map(r => (
                          <span key={r.number}>Round {r.number} · {displayState(r.state)}</span>
                        )) : "No rounds published yet"}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-2xl">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p>{selected.cycle} · {domainName(selected.domain_code)} · {display(selected.status)}</p>
            {!selected.rounds.length && <p>No rounds have been published for this application.</p>}
            {selected.rounds.map(r => r.number === 2 ? (
              <Link key={r.number} className={s.primary}
                href={bay ? { pathname: bay.route, query: { applicationId: selected.id } } : "/round-2"}>
                View Round 2 &middot; {subName(selected.subdomain_code)}
              </Link>
            ) : (
              <RoundPanel key={[apps.user?.uid, selected.id, r.number].join(":")}
                details={[selected.cycle, domainName(selected.domain_code), display(selected.status)].join(" \u00b7 ")}
                round={r} application={selected.id} uid={apps.user!.uid}
                eligible={selected.cycle === config.current_cycle && selected.status === "in_progress" &&
                  active?.number === r.number && active.status === "active"} />
            ))}
          </>
        )}
        <footer className="flex-wrap">
          {selected && <Link href={{ pathname: "/rounds", query: { domain: selected.domain_code } }}
            className="underline">All {domainName(selected.domain_code)} rounds</Link>}
          <Link href="/enroll" className="underline">Back to enrollment</Link>
        </footer>
      </div>
    </article>
  </>;
}

interface Progress {
  attempt: Attempt;
  index: number;
  answers: Record<string, string>;
  draft?: string;
}

function restore(key: string): Progress | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    return value?.attempt?.questions && value.answers && Number.isInteger(value.index) ? value : null;
  } catch { return null; }
}

function RoundPanel({ round, application, uid, eligible, details }: {
  details: string;
  round: RoundInfo; application: string; uid: string; eligible: boolean;
}) {
  const { call } = usePortal();
  const { pause } = useMusic();
  const n = round.number;
  const prefix = "applications/" + encodeURIComponent(application) + "/rounds/" + n + "/";
  const key = JSON.stringify(["portal-attempt", uid, application, n]);
  const isQuiz = n === 1;
  const camera = useQuizCamera(isQuiz);
  const warningKey = key + ":warnings";
  const [count, setCount] = useState(() => {
    if (!isQuiz) return 0;
    try { return Number(localStorage.getItem(warningKey)) || 0; }
    catch { return 0; }
  });
  const ended = isQuiz && count >= limit;
  const [progress, setProgress] = useState(() => {
    const cached = restore(key);
    return cached && round.started_at && Date.parse(round.started_at) === Date.parse(cached.attempt.started_at)
      ? cached : null;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [checked, setResult] = useState<Result | null>();
  const result = round.result ?? checked;
  const [draft, setDraft] = useState(progress?.draft ?? "");
  const inFlight = useRef(false);
  const autoSubmitted = useRef<string | null>(null);
  const [now, setNow] = useState(0);
  const answers = progress?.answers ?? {};
  const entries = Object.entries(progress?.attempt.questions ?? {});
  const [id, question] = entries[progress?.index ?? 0] ?? [];
  const expiry = Date.parse(progress?.attempt.expires_at ?? "");
  // The attempt deadline covers timed questions only. Untimed (written) questions
  // stay answerable after it, as the backend allows.
  const timed = isQuiz && question?.timed === true && Number.isFinite(expiry) && !ended;
  const seconds = Math.max(0, Math.ceil((expiry - now) / 1000));
  const clock = timed ? (now ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "…") : "";
  const expired = timed && seconds === 0;
  const written = isQuiz && question?.type === "subjective";
  const pending = written && !!draft.trim();
  const accessible = !ended && eligible && round.status === "active" &&
    (["available", "in_progress"].includes(round.state) || (round.state === "expired" && progress));

  const stopCamera = camera.stop;
  useEffect(() => {
    if (!isQuiz) return;
    function syncWarnings(event: StorageEvent) {
      if (event.key !== warningKey || !event.newValue) return;
      const updated = Number(event.newValue);
      if (updated >= limit) stopCamera();
      setCount(previous => Math.max(previous, updated));
    }
    window.addEventListener("storage", syncWarnings);
    return () => window.removeEventListener("storage", syncWarnings);
  }, [isQuiz, warningKey, stopCamera]);

  const checkDeadline = useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    if (time < expiry || !accessible || !pending || inFlight.current || autoSubmitted.current === id) return;
    autoSubmitted.current = id;
    void run(() => submit(true));
  });

  useEffect(() => {
    if (!timed) return;
    const tick = () => checkDeadline();
    const deadline = setTimeout(tick, Math.max(0, expiry - Date.now()));
    const interval = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(deadline);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timed, expiry, id]);

  function save(value: Progress) {
    setProgress(value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); }
    catch { setWarning("Keep this tab open. This browser cannot save your progress."); }
  }

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    setBusy(true);
    try { await action(); }
    catch (err) { setError(message(err)); }
    finally { inFlight.current = false; setBusy(false); }
  }

  async function start() {
    if (isQuiz) await enterFullscreen();
    const status = await request<{ status: string }>("rounds/" + n + "/status");
    if (status.status !== "active") throw new PortalError(409, "The round is no longer active.");
    if (isQuiz && !readyForQuiz()) {
      throw new PortalError(409, supportsFullscreen()
        ? "Return to fullscreen and try again."
        : "Keep this tab active and try again.");
    }
    if (isQuiz && !camera.live()) throw new PortalError(409, "Start your camera before beginning.");
    const attempt = await call<Attempt>(prefix + "attempt", "POST");
    if (!Object.keys(attempt.questions).length) throw new PortalError(409, "No questions are available.");
    setNow(Date.now());
    setDraft("");
    if (isQuiz) pause();
    save({ attempt, answers: {}, index: 0 });
  }

  function advance(answer?: string) {
    if (!progress) return;
    const nextAnswers = answer ? { ...answers, [id]: answer } : answers;
    const nextIndex = progress.index + 1;
    if (nextIndex >= entries.length) camera.stop();
    save({ attempt: progress.attempt, answers: nextAnswers, index: nextIndex });
    setDraft("");
  }

  async function submit(final = false) {
    if (isQuiz && !final && (!readyForQuiz() || !camera.live())) return;
    if (timed && Date.now() >= expiry && !pending) throw new PortalError(409, "Time has expired.");
    try {
      const saved = await call<{ response: string }>(prefix + "respond", "POST",
        { question_id: id, response: draft.trim() });
      advance(saved.response);
    } catch (err) {
      if (err instanceof PortalError && err.status === 409 && /already answered/i.test(err.message)) {
        advance();
        setWarning("The server already has an answer for that question. It was not changed.");
        return;
      }
      throw err;
    }
  }

  function violation() {
    const next = count + 1;
    setCount(next);
    try { localStorage.setItem(warningKey, String(next)); }
    catch { setWarning("This browser cannot retain warnings after reload."); }
    if (next < limit) return;
    camera.stop();
    // Earlier responses are already submitted. Never invent answers for skipped questions.
    if (!busy && draft.trim() && draft.trim() !== answers[id] && !expired) {
      void run(() => submit(true));
    }
  }

  const editor = progress && question && <>
    <div className={s.progress}>
      Question {progress.index + 1} / {entries.length}
      {timed && <span className={s.clock} data-low={seconds < 30}>{clock}</span>}
    </div>
    <h1 id={"prompt-" + n}>{question.question}</h1>
    {expired && !pending ? <p>Time has expired for this question.</p> :
      question.type === "mcq" ? <fieldset disabled={busy} aria-labelledby={"prompt-" + n}>
        {Object.entries(question.options ?? {}).map(([option, text]) => (
          <label key={option}>
            <input type="radio" name={"choice-" + n} checked={draft === option} onChange={() => setDraft(option)} />
            <b>{option}</b>{text}
          </label>
        ))}
      </fieldset> :
      <textarea aria-labelledby={"prompt-" + n} disabled={busy} readOnly={expired} value={draft} onChange={e => {
        if (timed && Date.now() >= expiry) return;
        const value = e.currentTarget.value;
        setDraft(value);
        if (written) save({ ...progress, draft: value });
      }} />}
    {written && !expired && <p>Drafts are saved in this tab. {timed && "Your answer submits automatically when time runs out."}</p>}
    {expired && pending && error && !busy && <p role="alert">Time expired. Your answer was not confirmed. {error}</p>}
    <button className={s.primary} disabled={busy || (!expired && !draft.trim())}
      onClick={() => expired && !pending ? advance() : run(() => submit(expired))}>
      {busy ? "Saving…" : expired ? pending ? "Retry submission" : "Continue" : "Submit answer"}
    </button>
    {expired && pending && error && !busy && <button type="button" onClick={() => {
      setError("");
      advance();
    }}>Discard unsent draft and continue</button>}
  </>;

  const briefing = isQuiz && accessible && !progress && !round.started_at && round.state !== "in_progress";
  return <section className={briefing ? s.briefing : "grid gap-4 border-t pt-4"} aria-busy={busy}>
    {!briefing && <h2 className="font-bold">Round {n}{!question && " \u00b7 " + displayState(round.state)}</h2>}
    {result ? result.status.toLowerCase() === "disqualified" ? (
      <p><strong>Not selected for Round {n + 1} this time.</strong> Thank you for taking part. We hope you&rsquo;ll keep going and apply again.</p>
    ) : <p>Result: {display(result.status)} · Score {result.score}</p> :
      round.status === "closed" && <div>
        {result === null && <p>Results have not been published yet.</p>}
        <button className={s.primary} disabled={busy} onClick={() => run(async () => {
          const info = await call<{ published: boolean; result?: Result }>(prefix + "result");
          setResult(info.published ? decided(info.result) : null);
        })}>Check result</button>
      </div>}
    {ended && <div role="status">
      <h1>Warning 3 of 3 · Quiz ended</h1>
      <p>{busy ? "Submitting your answer…" : error ? "The last answer could not be confirmed." :
        "Your attempt has ended. Previously submitted answers are retained."}</p>
      {error && !busy && draft.trim() && <button className={s.primary}
        onClick={() => run(() => submit(true))}>Retry final answer</button>}
    </div>}
    {camera.video && !briefing && <CameraPreview stream={camera.video} active={!!question} />}
    {accessible && !progress && (n === 1 && (round.started_at || round.state === "in_progress") ? (
      <p>Round 1 has already started. Continue in the original browser tab. A second attempt is not allowed.</p>
    ) : <>
      <Briefing title={"Round " + n + " \u00b7 " + displayState(round.state)} details={details}>
        <div className={s.rules}>
          <p>One attempt only. Starting locks withdrawal and begins the timer. Keep this tab open. Each submitted answer is final.</p>
          {camera.required && <p>Keep your camera on.</p>}
          <p>Do not switch tabs or exit fullscreen. The timer keeps running during interruptions.</p>
          <p>Do not use the browser back button. Use the on-screen buttons to navigate.</p>
        </div>
      </Briefing>
      {camera.video && <CameraPreview stream={camera.video} active={false} />}
      <div className={s.actions}>
        {camera.setup}
        <button className={s.primary} disabled={busy || (isQuiz && !camera.ready)} onClick={() => run(async () => {
          const entered = isQuiz && !document.fullscreenElement;
          try { await start(); } catch (err) {
            if (entered && document.fullscreenElement) await document.exitFullscreen();
            throw err;
          }
        })}>
          {busy ? "Opening…" : round.started_at ? "Continue round" : "Start round " + n}
        </button>
      </div>
    </>)}
    {accessible && progress && (editor ? (
      isQuiz ? <QuizGuard camera={camera} count={count} onViolation={violation} clock={clock}>
        {editor}
      </QuizGuard> : <div className={s.questions}>{editor}</div>
    ) : <>
      <h1>Round complete</h1>
      <p>{Object.keys(answers).length} of {entries.length} answers confirmed in this tab.</p>
    </>)}
    {busy && <p role="status">Waiting for the enrollment service…</p>}
    {warning && <p role="status">{warning}</p>}
    {error && !(expired && pending) && <p role="alert" className="font-bold text-red-800">{error}</p>}
  </section>;
}
