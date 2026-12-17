"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { picksStore } from "@/lib/subdomains";
import { Sky } from "./Sky";
import { questions, type Domain, type Question } from "./questions";
import s from "./rounds.module.css";

type Attempt = { index: number; end: number | null; answers: string[] };

function deadline(question: Question | undefined, start: number) {
  return question?.timed ? start + question.time_seconds * 1000 : null;
}

// Carry elapsed time across consecutive timed questions, stopping at an untimed one.
function advance(current: Attempt, list: Question[], now: number, next = false) {
  let { index, end } = current;
  if (next && index < list.length) end = Math.min(end ?? now, now);
  while (end !== null && now >= end && index < list.length) {
    index++;
    end = deadline(list[index], end);
  }
  return index === current.index ? current : { ...current, index, end };
}

type Subdomain = Domain["subs"][number];

export function Round({ domain }: { domain: Domain }) {
  const picks = useSyncExternalStore(picksStore.subscribe, picksStore.get, picksStore.server);
  const [choice, setChoice] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [started, setStarted] = useState(false);
  const confirmTitle = useRef<HTMLHeadingElement>(null);
  const applied = (sub: Subdomain) => picks.includes(domain.id + ":" + sub.id);
  const selected = domain.subs.find(sub => sub.id === choice && applied(sub));
  const eligible = domain.subs.some(applied);
  const selectedQuestions = selected ? questions[selected.id] : [];
  const timedCount = selectedQuestions.filter(q => q.timed).length;

  useEffect(() => {
    if (confirming) confirmTitle.current?.focus({ preventScroll: true });
  }, [confirming]);

  return <>
    <Sky sub={selected?.id} />
    {started && selected ? (
      <Quiz key={selected.id} domain={domain} sub={selected} list={selectedQuestions} />
    ) : confirming && selected ? (
      <article className={s.window}>
        <div className={s.bar}>Round 01 / {domain.name} / {selected.name}</div>
        <div className={s.body}>
          <h1 ref={confirmTitle} tabIndex={-1}>Start Round 01 for {selected.name}?</h1>
          <p>
            This round has {selectedQuestions.length} {selectedQuestions.length === 1 ? "question" : "questions"}
            {timedCount > 0 ? ` (${timedCount} timed)` : ""}. Timers begin as soon as you start, and answers lock when you advance.
          </p>
          <footer>
            <button type="button" className="bg-white hover:bg-[#edf6ff]" onClick={() => setConfirming(false)}>
              ← Back
            </button>
            <button type="button" className={s.primary} onClick={() => setStarted(true)}>
              Confirm &amp; start →
            </button>
          </footer>
        </div>
      </article>
    ) : (
      <article className={s.window}>
        <div className={s.bar}>Round 01 / {domain.name}</div>
        <div className={s.body}>
          <h1 id="pick">Choose a subdomain</h1>
          <p>{eligible ? "Choose a subdomain you applied for. Some questions have a time limit."
            : "You haven’t applied to any " + domain.name + " subdomains yet."}</p>
          <fieldset aria-labelledby="pick" className={s.choices}>
            {domain.subs.map(sub => (
              <label key={sub.id}>
                <input type="radio" name="subdomain" disabled={!applied(sub)}
                  checked={selected?.id === sub.id} onChange={() => setChoice(sub.id)} />
                <span>{sub.name}<small>{applied(sub) ? "Applied" : "Not applied"}</small></span>
              </label>
            ))}
          </fieldset>
          <footer>
            <Link className="underline" href="/domains">Back to domains</Link>
            {eligible ? <button type="button" className={s.primary} disabled={!selected} onClick={() => setConfirming(true)}>Start round →</button>
              : <Link className={s.primary} href={`/enroll?domain=${domain.id}`}>Enroll in {domain.name} →</Link>}
          </footer>
        </div>
      </article>
    )}
  </>;
}

function Quiz({ domain, sub, list }: { domain: Domain; sub: Subdomain; list: Question[] }) {
  const key = "round-one:v3:" + domain.id + ":" + sub.id;
  const [attempt, setAttempt] = useState<Attempt>();
  const [now, setNow] = useState(0);
  const [saved, setSaved] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  const index = attempt?.index ?? -1;
  const finished = index === list.length;
  const question = list[index];
  const timed = question?.timed;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const start = Date.now();
      let current: Attempt = { index: 0, end: deadline(list[0], start), answers: list.map(() => "") };
      try {
        const stored = JSON.parse(sessionStorage.getItem(key) ?? "null");
        if (Number.isInteger(stored?.index) &&
            stored.index >= 0 && stored.index <= list.length &&
            (list[stored.index]?.timed ? Number.isFinite(stored.end) : stored.end === null) &&
            Array.isArray(stored.answers) &&
            stored.answers.length === list.length && stored.answers.every((a: unknown) => typeof a === "string")) {
          current = stored;
        }
      } catch { setSaved(false); }
      setNow(start);
      setAttempt(advance(current, list, start));
    });
    return () => cancelAnimationFrame(frame);
  }, [key, list]);

  useEffect(() => {
    if (!timed) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      setAttempt(current => current && advance(current, list, time));
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timed, list]);

  useEffect(() => {
    if (!attempt) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(attempt));
    } catch {
      const frame = requestAnimationFrame(() => setSaved(false));
      return () => cancelAnimationFrame(frame);
    }
  }, [attempt, key]);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index]);

  if (!attempt) return null;
  const { answers } = attempt;
  const count = answers.filter(a => a.trim()).length;
  const seconds = attempt.end === null ? 0 : Math.max(0, Math.ceil((attempt.end - now) / 1000));
  const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");

  function handleAnswer(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const value = event.target.value;
    if (!attempt || (attempt.end !== null && Date.now() >= attempt.end)) return;
    setAttempt({ ...attempt, answers: answers.map((a, i) => i === index ? value : a) });
  }

  return (
      <article className={`${s.window} ${s.quiz}`}>
        <div className={s.bar}>
          <svg width="34" viewBox="0 0 34 26" fill="white" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M8 23a7 7 0 0 1-1-14 10 10 0 0 1 19 1 6.5 6.5 0 0 1 0 13Z" />
            <path d="M17 20V10m-5 5 5-5 5 5" fill="none" />
          </svg>
          Round 01 / {domain.name} / {sub.name}
          {timed && <span role="timer" aria-label="Time remaining" className={s.clock} data-low={seconds <= 10}>
            <svg width="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" /><path d="M10 4v6l4 2" />
            </svg>{time}
          </span>}
        </div>
        <div key={index} className={s.body} data-answered={!!answers[index]?.trim()}>
          {finished ? <>
            <h1 ref={title} tabIndex={-1}>Round complete</h1>
            <p>You answered {count} of {list.length} questions. This preview keeps answers in this tab only.</p>
            <Link href="/domains" className={s.primary}>Back to domains →</Link>
          </> : <>
            <div className={s.progress}>
              Question 0{index + 1} / 0{list.length}
              <div>{list.map((q,i) => <i key={q.prompt} data-active={i <= index} />)}</div>
            </div>
            <h1 id="prompt" ref={title} tabIndex={-1}>{question.prompt}</h1>
            {question.image && <div className={s.questionImage}>
              <Image src={question.image} alt={question.image_alt ?? "Question illustration"} fill unoptimized />
            </div>}
            {question.options ? <fieldset aria-labelledby="prompt">
              {Object.entries(question.options).map(([option, text]) => (
                <label key={option}>
                  <input type="radio" name="choice" checked={answers[index] === option} value={option} onChange={handleAnswer} />
                  <b>{option}</b>{text}
                </label>
              ))}
            </fieldset> : <div>
              <textarea aria-labelledby="prompt" placeholder="Write your answer here…" maxLength={1000}
                value={answers[index]} onChange={handleAnswer} />
              <p className="text-right text-sm">{answers[index].length} / 1000</p>
            </div>}
            <footer>
              <span className="text-sm">Answers lock when you advance{timed && " or time runs out"}.</span>
              <button className={s.primary} onClick={() => {
                const now = Date.now();
                setAttempt(current => current?.index === index ? advance(current, list, now, true) : current);
                setNow(now);
              }}>
                {index === list.length - 1 ? "Finish" : "Next"} →
              </button>
            </footer>
          </>}
          {!saved && <p role="alert">Storage unavailable. Reloading will lose your answers.</p>}
        </div>
      </article>
  );
}
