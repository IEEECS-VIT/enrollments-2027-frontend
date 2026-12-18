"use client";

import Link from "next/link";
import type { GateReason } from "@/hooks/useRound2Session";
import type { ApiError } from "@/lib/apiClient";
import type { RoundResultOut } from "@/types/api";
import styles from "./round2.module.css";

interface Round2GateCardProps {
  gate: GateReason;
  apiError: ApiError | null;
  domainName: string;
  accentInk: string;
}

const GATE_COPY: Record<
  Exclude<GateReason, null>,
  { eyebrow: string; title: string; body: string; ctaLabel?: string; ctaHref?: string; stamp: string }
> = {
  auth_required: {
    eyebrow: "SIGN IN REQUIRED",
    title: "Sign In To Continue",
    body: "Please sign in with your @vitstudent.ac.in Google account to view your Round 2 task and submit.",
    ctaLabel: "GO TO LOGIN →",
    ctaHref: "/login",
    stamp: "SIGN IN",
  },
  registration_required: {
    eyebrow: "PROFILE INCOMPLETE",
    title: "Finish Your Profile First",
    body: "Add your username and mobile number before opening your Round 2 submission page.",
    ctaLabel: "COMPLETE PROFILE →",
    ctaHref: "/login",
    stamp: "PROFILE",
  },
  not_listed: {
    eyebrow: "ACCESS UNAVAILABLE",
    title: "Email Not On Roster",
    body: "We could not find this Google account in the Enrollments 2027 list. Make sure you are using your @vitstudent.ac.in email.",
    ctaLabel: "SWITCH ACCOUNT →",
    ctaHref: "/login",
    stamp: "UNLISTED",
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
    body: "This submission bay opens automatically once you qualify Round 1 for this application.",
    ctaLabel: "EXPLORE DOMAINS →",
    ctaHref: "/domains",
    stamp: "LOCKED",
  },
  round_not_active: {
    eyebrow: "SUBMISSIONS CLOSED",
    title: "Round 2 Is Not Open Right Now",
    body: "Submissions for this round are currently closed. Check back once Round 2 opens.",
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
    body: "We ran into a problem loading your enrollment details. Please refresh and try again shortly.",
    ctaLabel: "BACK TO ROUND 2 →",
    ctaHref: "/round-2",
    stamp: "RETRY",
  },
};

export function Round2GateCard({ gate, apiError, domainName, accentInk }: Round2GateCardProps) {
  if (!gate) return null;
  const info = GATE_COPY[gate];

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/40 pb-5">
          <div>
            <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/65">
              {info.eyebrow} · {domainName.toUpperCase()}
            </p>
            <h2
              className="mt-1 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {info.title}
            </h2>
            <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[#111111]/85">
              {apiError ? apiError.message : info.body}
            </p>
          </div>
          <span
            className={`${styles.stampIn} inline-block border-4 border-[#111111] bg-[#F7DE55] px-3.5 py-1.5 font-chip text-xs font-bold tracking-[0.2em] text-[#111111]`}
          >
            {info.stamp}
          </span>
        </div>

        {info.ctaHref && info.ctaLabel && (
          <div className="mt-6">
            <Link
              href={info.ctaHref}
              className="inline-flex border-2 border-[#111111] px-5 py-2.5 font-chip text-xs tracking-[0.16em] text-[#FAF6F3] shadow-[4px_4px_0_#111111] transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: accentInk }}
            >
              {info.ctaLabel}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

interface Round2ResultCardProps {
  result: RoundResultOut;
  domainName: string;
  accentInk: string;
}

export function Round2ResultCard({ result, domainName, accentInk }: Round2ResultCardProps) {
  const qualified = result.status.toLowerCase() === "qualified";
  const updated = new Date(result.last_modified_at).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/40 pb-5">
          <div>
            <p className="font-chip text-[10px] tracking-[0.2em] text-[#111111]/65">
              ROUND 2 RESULTS · {domainName.toUpperCase()}
            </p>
            <h2
              className="mt-1 font-display text-[clamp(2rem,3.6vw,3rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              {qualified ? "You Made It Through" : "Evaluation Complete"}
            </h2>
            <p className="mt-1.5 text-sm text-[#111111]/75">
              Published {updated} · Enrollments {result.cycle}
            </p>
          </div>
          <span
            className={`${styles.stampIn} inline-block border-4 px-4 py-2 font-chip text-sm font-bold tracking-[0.2em]`}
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
            <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">SCORE</dt>
            <dd
              className="mt-1 font-display text-4xl font-extrabold leading-none"
              style={{ color: accentInk }}
            >
              {result.score !== null ? result.score : "N/A"}
            </dd>
          </div>
          <div>
            <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">ROUND</dt>
            <dd className="mt-1 font-chip text-sm text-[#111111]">ROUND 0{result.round_number}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
