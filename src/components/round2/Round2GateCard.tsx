"use client";

import Link from "next/link";
import type { GateReason } from "@/hooks/useRound2Session";
import type { Result } from "@/lib/portal";
import styles from "./round2.module.css";

export function Round2AccessNotice({ gate, onRetry, hub }: { gate: GateReason; onRetry: () => void; hub?: boolean }) {
  return (
    <div role="status" className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center font-display text-xl font-bold">
      {gate === "auth_required" ? (
        <Link className="underline" href="/login">Sign in to see your Round 2 domains</Link>
      ) : gate === "error" ? (
        <>
          <p>We couldn’t load your enrollments.</p>
          <button className="underline" onClick={onRetry}>Try again</button>
        </>
      ) : gate === "no_application" ? (
        <>
          <p>No matching enrollment for this cycle.</p>
          <Link className="underline" href="/enroll">View enrollment</Link>
          {!hub && <Link className="underline" href="/round-2">Back to Round 2</Link>}
        </>
      ) : <p>Checking your enrollments…</p>}
    </div>
  );
}

interface Round2GateCardProps {
  gate: GateReason;
  errorMessage?: string;
  domainName: string;
  accentInk: string;
  onRetry?: () => void;
}

const GATE_COPY: Record<
  Exclude<GateReason, null>,
  { eyebrow: string; title: string; body: string; ctaLabel?: string; ctaHref?: string; stamp: string }
> = {
  auth_required: {
    eyebrow: "SIGN IN REQUIRED",
    title: "Sign In To Continue",
    body: "Sign in with your @vitstudent.ac.in Google account to view your Round 2 status, prompt, and submission.",
    ctaLabel: "GO TO LOGIN →",
    ctaHref: "/login",
    stamp: "SIGN IN",
  },
  no_application: {
    eyebrow: "NO APPLICATION FOUND",
    title: "Not Enrolled In This Domain",
    body: "Your account does not have an application for this domain yet. Choose your domains on the enrollment board.",
    ctaLabel: "PICK DOMAINS →",
    ctaHref: "/enroll",
    stamp: "NOT FOUND",
  },
  locked: {
    eyebrow: "ROUND 2 LOCKED",
    title: "Clear Round 1 To Unlock",
    body: "This Round 2 page unlocks automatically once you qualify Round 1 for this application.",
    ctaLabel: "EXPLORE DOMAINS →",
    ctaHref: "/domains",
    stamp: "LOCKED",
  },
  round_not_active: {
    eyebrow: "SUBMISSIONS CLOSED",
    title: "Round 2 Is Not Open Right Now",
    body: "Round 2 is currently closed. Check back once submissions open.",
    ctaLabel: "BACK TO ROUND 2 →",
    ctaHref: "/round-2",
    stamp: "CLOSED",
  },
  expired: {
    eyebrow: "DEADLINE PASSED",
    title: "Submission Window Closed",
    body: "The deadline for Round 2 has passed. New submissions and edits are now locked.",
    ctaLabel: "BACK TO ROUND 2 →",
    ctaHref: "/round-2",
    stamp: "CLOSED",
  },
  error: {
    eyebrow: "CONNECTION ISSUE",
    title: "Could Not Load Round 2",
    body: "We ran into a problem reaching the enrollment service. Please retry shortly.",
    stamp: "RETRY",
  },
};

export function Round2GateCard({
  gate,
  errorMessage,
  domainName,
  accentInk,
  onRetry,
}: Round2GateCardProps) {
  if (!gate) return null;
  const info = GATE_COPY[gate];

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/40 pb-5">
          <div>
            <p className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              {info.eyebrow} · {domainName.toUpperCase()}
            </p>
            <h2
              className="mt-1 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {info.title}
            </h2>
            <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[#111111]/85">
              {errorMessage || info.body}
            </p>
          </div>
          <span
            className={`${styles.stampIn} inline-block border-4 border-[#111111] bg-[#F7DE55] px-3.5 py-1.5 font-display text-sm font-bold tracking-wide text-[#111111]`}
          >
            {info.stamp}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {info.ctaHref && info.ctaLabel && (
            <Link
              href={info.ctaHref}
              className="inline-flex border-2 border-[#111111] px-5 py-2.5 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[4px_4px_0_#111111] transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: accentInk }}
            >
              {info.ctaLabel}
            </Link>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-5 py-2.5 font-display text-sm font-bold tracking-wide text-[#111111] hover:bg-[#F7DE55]"
            >
              REFRESH STATUS
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface Round2ResultCardProps {
  result: Result;
  domainName: string;
  accentInk: string;
}

export function Round2ResultCard({ result, domainName, accentInk }: Round2ResultCardProps) {
  const qualified = result.status.toLowerCase() === "qualified";

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/40 pb-5">
          <div>
            <p className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              ROUND 2 RESULTS · {domainName.toUpperCase()}
            </p>
            <h2
              className="mt-1 font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {qualified ? "You Made It Through" : "Evaluation Complete"}
            </h2>
          </div>
          <span
            className={`${styles.stampIn} inline-block border-4 px-4 py-2 font-display text-sm font-bold tracking-[0.2em]`}
            style={{
              borderColor: qualified ? "#15803D" : "#B91C1C",
              color: qualified ? "#15803D" : "#B91C1C",
            }}
          >
            {result.status.toUpperCase()}
          </span>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">SCORE</dt>
            <dd
              className="mt-1 font-display text-4xl font-extrabold leading-none"
              style={{ color: accentInk }}
            >
              {Number.isFinite(result.score) ? result.score : "N/A"}
            </dd>
          </div>
          <div>
            <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">STATUS</dt>
            <dd className="mt-1 font-display text-sm uppercase text-[#111111]">
              {result.status.replaceAll("_", " ")}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
