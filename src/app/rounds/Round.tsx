"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApplications } from "@/components/enroll/useApplications";
import { useConfig, usePortal } from "@/lib/usePortal";
import { message, PortalError, request, type Attempt, type Result, type RoundInfo, type SavedResponse } from "@/lib/portal";
import { QuizGuard, enterFullscreen, readyForQuiz, supportsFullscreen } from "./QuizGuard";
import { Sky } from "./Sky";
import s from "./rounds.module.css";

const display = (value: string) => value.replaceAll("_", " ");

export function Round({ application, domain }: { application?: string; domain?: string }) {
  const { config, error, loading, refresh } = useConfig();
  const apps = useApplications();
  const choices = apps.current?.dashboard.applications.filter(a => !domain || a.domain_code === domain);
  const selected = choices?.find(a => a.id === application);
  const active = config?.active_round;
  return <>
    <Sky sub={selected?.subdomain_code} />
    <article className={s.window}>
      <header className={s.bar}>IEEE-CS / {selected?.subdomain_code || domain || "Enrollment"} / Rounds</header>
      <div className={s.body}>
        {error || apps.error ? (
          <p role="alert">{error || apps.error}</p>
        ) : !config ? <p role="status">Checking rounds…</p> : !apps.user ? (
          <>
            <h1>{active ? "Round " + active.number : "No active round"}</h1>
            <p>{active ? "Sign in to check your eligibility." : "Check back when the next round opens."}</p>
            <Link className={s.primary} href="/login">Log in</Link>
          </>
        ) : !choices ? <p role="status">Loading applications…</p> : !selected ? (
          <>
            <h1>{choices.length ? "Select an application" : "No applications found"}</h1>
            {choices.map(a => <Link key={a.id} href={"/rounds?application=" + encodeURIComponent(a.id)}
              className="underline">{a.cycle} / {a.domain_code} / {a.subdomain_code}</Link>)}
          </>
        ) : (
          <>
            <p>{selected.cycle} · {selected.domain_code} · {display(selected.status)}</p>
            {!selected.rounds.length && <p>No rounds have been published for this application.</p>}
            {selected.rounds.map(r => (
              <RoundPanel key={[apps.user?.uid, selected.id, r.number].join(":")}
                round={r} application={selected.id} uid={apps.user!.uid}
                eligible={selected.cycle === config.current_cycle && selected.status === "in_progress" &&
                  active?.number === r.number && active.status === "active"} />
            ))}
          </>
        )}
        <footer>
          <Link href="/enroll" className="underline">Back to enrollment</Link>
          <button disabled={apps.busy || loading} onClick={() => { refresh(); if (apps.user) apps.refresh(); }}>
            {apps.busy || loading ? "Updating…" : "Refresh status"}
          </button>
        </footer>
      </div>
    </article>
  </>;
}

interface Progress {
  attempt: Attempt;
  index: number;
  answers: Record<string, string>;
}

function restore(key: string): Progress | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    return value?.attempt?.questions && value.answers && Number.isInteger(value.index) ? value : null;
  } catch { return null; }
}

function toAnswerMap(items: SavedResponse[]): Record<string, string> {
  return Object.fromEntries(items.map(item => [item.question_id, item.response]));
}

function RoundPanel({ round, application, uid, eligible }: {
  round: RoundInfo; application: string; uid: string; eligible: boolean;
}) {
  const { call } = usePortal();
  const n = round.number;
  const prefix = "applications/" + encodeURIComponent(application) + "/rounds/" + n + "/";
  const key = JSON.stringify(["portal-attempt", uid, application, n]);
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
  const [replace, setReplace] = useState(false);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(0);
  const [savedAnswers, setSavedAnswers] = useState<Record<string, string>>({});
  const answers = n === 2 ? { ...progress?.answers, ...savedAnswers } : progress?.answers ?? {};
  const entries = Object.entries(progress?.attempt.questions ?? {});
  const [id, question] = entries[progress?.index ?? 0] ?? [];
  const expiry = Date.parse(progress?.attempt.expires_at ?? "");
  const timed = Boolean(question?.timed && Number.isFinite(expiry));
  const seconds = Math.max(0, Math.ceil((expiry - now) / 1000));
  const expired = timed && seconds === 0;
  const editing = n === 2 && (!!answers[id] || replace);

  useEffect(() => {
    if (n !== 2 || !round.started_at) return;
    let active = true;
    call<SavedResponse[]>(prefix + "responses")
      .then(items => {
        if (!active || !Array.isArray(items)) return;
        setSavedAnswers(toAnswerMap(items));
      })
      .catch(err => {
        if (!active || (err instanceof PortalError && err.status === 404)) return;
        setWarning(message(err));
      });
    return () => { active = false; };
  }, [call, n, prefix, round.started_at]);

  useEffect(() => {
    if (!timed) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [timed]);

  function save(value: Progress) {
    setProgress(value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); }
    catch { setWarning("Keep this tab open. This browser cannot save your progress."); }
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setError("");
    setBusy(true);
    try { await action(); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }

  async function start() {
    await enterFullscreen();
    const status = await request<{ status: string }>("rounds/" + n + "/status");
    if (status.status !== "active") throw new PortalError(409, "The round is no longer active. Refresh status.");
    if (!readyForQuiz()) {
      throw new PortalError(409, supportsFullscreen()
        ? "Return to fullscreen and try again."
        : "Keep this tab active and try again.");
    }
    const attempt = await call<Attempt>(prefix + "attempt", "POST");
    if (!Object.keys(attempt.questions).length) throw new PortalError(409, "No questions are available.");
    let restored: Record<string, string> = {};
    if (n === 2) {
      try {
        const items = await call<SavedResponse[]>(prefix + "responses");
        restored = Array.isArray(items) ? toAnswerMap(items) : {};
        setSavedAnswers(restored);
      } catch (err) {
        if (!(err instanceof PortalError && err.status === 404)) throw err;
      }
    }
    const firstId = Object.keys(attempt.questions)[0];
    setNow(Date.now());
    setDraft(n === 2 && firstId ? restored[firstId] ?? "" : "");
    save({ attempt, answers: restored, index: 0 });
  }

  function advance(answer?: string) {
    if (!progress) return;
    const nextAnswers = answer ? { ...answers, [id]: answer } : answers;
    const nextIndex = progress.index + 1;
    const nextId = entries[nextIndex]?.[0];
    save({ ...progress, answers: nextAnswers, index: nextIndex });
    setDraft(n === 2 && nextId ? nextAnswers[nextId] ?? "" : "");
    setReplace(false);
  }

  async function submit() {
    if (!readyForQuiz()) return;
    if (timed && Date.now() >= expiry) throw new PortalError(409, "Time has expired.");
    try {
      const saved = await call<{ response: string }>(prefix + "respond", editing ? "PUT" : "POST",
        { question_id: id, response: draft.trim() });
      if (n === 2) setSavedAnswers(prev => ({ ...prev, [id]: saved.response }));
      advance(saved.response);
    } catch (err) {
      if (err instanceof PortalError && err.status === 409 && /already answered/i.test(err.message)) {
        if (n === 2) {
          setReplace(true);
          throw new PortalError(409, "There is already an answer. Choose Update to replace it.");
        }
        advance();
        setWarning("The server already has an answer for that question. It was not changed.");
        return;
      }
      throw err;
    }
  }

  const accessible = eligible && round.status === "active" &&
    (["available", "in_progress"].includes(round.state) || (round.state === "expired" && progress));
  return <section className="grid gap-4 border-t pt-4" aria-busy={busy}>
    <h2 className="font-bold">Round {n}{!question && " \u00b7 " + display(round.state)}</h2>
    {result ? <p>Result: {display(result.status)} · Score {result.score}</p> :
      round.status === "closed" && <div>
        {result === null && <p>Results have not been published yet.</p>}
        <button className={s.primary} disabled={busy} onClick={() => run(async () => {
          const info = await call<{ published: boolean; result?: Result }>(prefix + "result");
          setResult(info.published ? info.result ?? null : null);
        })}>Check result</button>
      </div>}
    {accessible && !progress && (n === 1 && (round.started_at || round.state === "in_progress") ? (
      <p>Round 1 has already started. Continue in the original browser tab. A second attempt is not allowed.</p>
    ) : <>
      <p>{n === 1 ? "One attempt only. Starting locks withdrawal and begins the timer. Keep this tab open. Each submitted answer is final." : "Starting locks withdrawal. You can update Round 2 responses while it is active."}</p>
      <p>Stay in this tab (and in fullscreen where supported). The timer continues during interruptions. Camera preview is optional and stays on your device.</p>
      <button className={s.primary} disabled={busy} onClick={() => run(async () => {
        const entered = !document.fullscreenElement;
        try { await start(); } catch (err) {
          if (entered && document.fullscreenElement) await document.exitFullscreen();
          throw err;
        }
      })}>
        {busy ? "Opening…" : round.started_at ? "Continue round" : "Start round " + n}
      </button>
    </>)}
    {accessible && progress && (question ? <QuizGuard>
      <div className={s.progress}>
        Question {progress.index + 1} / {entries.length}
        {timed && <span className={s.clock} data-low={seconds < 30}>{now ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "…"}</span>}
      </div>
      <h1 id={"prompt-" + n}>{question.question}</h1>
      {expired ? <p>Time has expired for this question.</p> :
        question.type === "mcq" ? <fieldset disabled={busy} aria-labelledby={"prompt-" + n}>
          {Object.entries(question.options ?? {}).map(([option, text]) => (
            <label key={option}>
              <input type="radio" name={"choice-" + n} checked={draft === option} onChange={() => setDraft(option)} />
              <b>{option}</b>{text}
            </label>
          ))}
        </fieldset> :
        <textarea aria-labelledby={"prompt-" + n} disabled={busy} value={draft} onChange={e => setDraft(e.target.value)} />}
      <button className={s.primary} disabled={busy || (!expired && !draft.trim())}
        onClick={() => expired ? advance() : run(submit)}>
        {busy ? "Saving…" : expired ? "Continue" : editing ? "Update answer" : "Submit answer"}
      </button>
    </QuizGuard> : <>
      <h1>Round complete</h1>
      <p>{Object.keys(answers).length} of {entries.length} answers {n === 2 ? "saved" : "confirmed in this tab"}.</p>
      {n === 2 && entries.map(([qid], index) => <button className={s.primary} key={qid} disabled={busy} onClick={() => run(async () => {
        await enterFullscreen();
        setDraft(answers[qid] ?? "");
        save({ ...progress, answers, index });
      })}>Edit answer {index + 1}</button>)}
    </>)}
    {n === 2 && !question && Object.keys(savedAnswers).length > 0 && (
      <div className="grid gap-2">
        <h3 className="font-bold">Saved answers</h3>
        <dl className="grid gap-2">
          {Object.entries(savedAnswers).map(([qid, value]) => (
            <div key={qid} className="border p-2">
              <dt className="text-sm font-bold">{progress?.attempt.questions[qid]?.question ?? qid}</dt>
              <dd className="whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    )}
    {busy && <p role="status">Waiting for the enrollment service…</p>}
    {warning && <p role="status">{warning}</p>}
    {error && <p role="alert" className="font-bold text-red-800">{error}</p>}
  </section>;
}
