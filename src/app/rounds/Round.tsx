"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { picksStore } from "@/lib/subdomains";
import { Sky } from "./Sky";
import type { Domain, Question } from "./questions";
import s from "./rounds.module.css";

type Attempt = { index: number; end: number; answers: string[] };

// Carry elapsed time across questions when a background tab wakes up.
function advance(current: Attempt, list: Question[], now: number, next = false) {
  let { index, end } = current;
  if (next) end = Math.min(end, now);
  while (index < list.length && now >= end) {
    index++;
    if (list[index]) end += list[index].seconds * 1000;
  }
  return index === current.index ? current : { ...current, index, end };
}

type Subdomain = Domain["subs"][number];

export function Round({ domain, list }: { domain: Domain; list: Question[] }) {
  const picks = useSyncExternalStore(picksStore.subscribe, picksStore.get, picksStore.server);
  const [choice, setChoice] = useState<string>();
  const [started, setStarted] = useState(false);
  const applied = (sub: Subdomain) => picks.includes(domain.id + ":" + sub.id);
  const selected = domain.subs.find(sub => sub.id === choice && applied(sub));
  const eligible = domain.subs.some(applied);

  return <>
    <Sky sub={selected?.id} />
    {started && selected ? (
      <Quiz key={selected.id} domain={domain} sub={selected} list={list} />
    ) : (
      <article className={s.window}>
        <div className={s.bar}>Round 01 / {domain.name}</div>
        <div className={s.body}>
          <h1 id="pick">Choose a subdomain</h1>
          <p>{eligible ? "Choose one of your applications. The timer starts when you begin."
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
            {eligible ? <button className={s.primary} disabled={!selected} onClick={() => setStarted(true)}>Start round →</button>
              : <Link className={s.primary} href="/enroll">Enroll →</Link>}
          </footer>
        </div>
      </article>
    )}
  </>;
}

function Quiz({ domain, sub, list }: { domain: Domain; sub: Subdomain; list: Question[] }) {
  const key = "round-one:v2:" + domain.id + ":" + sub.id;
  const [attempt, setAttempt] = useState<Attempt>();
  const [now, setNow] = useState(0);
  const [saved, setSaved] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  const index = attempt?.index ?? -1;
  const finished = index === list.length;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const start = Date.now();
      let current: Attempt = { index: 0, end: start + list[0].seconds * 1000, answers: list.map(() => "") };
      try {
        const stored = JSON.parse(sessionStorage.getItem(key) ?? "null");
        if (Number.isFinite(stored?.end) && Number.isInteger(stored.index) &&
            stored.index >= 0 && stored.index <= list.length && Array.isArray(stored.answers) &&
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
    if (finished) return;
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
  }, [finished, list]);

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
  const question = list[index];
  const seconds = Math.max(0, Math.ceil((attempt.end - now) / 1000));
  const time = "00:" + String(seconds).padStart(2, "0");

  function handleAnswer(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const value = event.target.value;
    if (!attempt || Date.now() >= attempt.end) return;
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
          {!finished && <span role="timer" aria-label="Time remaining" className={s.clock} data-low={seconds <= 10}>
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
            {question.options ? <fieldset aria-labelledby="prompt">
              {question.options.map((option,i) => (
                <label key={option}>
                  <input type="radio" name="choice" checked={answers[index] === option} value={option} onChange={handleAnswer} />
                  <b>{String.fromCharCode(65+i)}</b>{option}
                </label>
              ))}
            </fieldset> : <div>
              <textarea aria-labelledby="prompt" placeholder="Write your answer here…" maxLength={1000}
                value={answers[index]} onChange={handleAnswer} />
              <p className="text-right text-sm">{answers[index].length} / 1000</p>
            </div>}
            <footer>
              <span className="text-sm">Answers lock when you advance or time runs out.</span>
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
