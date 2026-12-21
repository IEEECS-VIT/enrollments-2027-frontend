"use client";

import type { SavedResponse } from "@/lib/portal";
import type { Round2DomainConfig } from "@/lib/round2Config";
import { parseLinkSubmission } from "@/services/round2Api";
import styles from "./round2.module.css";

interface SubmissionReceiptProps {
  config: Round2DomainConfig;
  saved: SavedResponse;
  trackLabel: string;
  primaryFieldLabel: string;
  stampText: string;
  canEdit?: boolean;
  onEdit: () => void;
}

/** Server-backed submission receipt populated directly from GET/POST/PUT Round 2 responses. */
export function SubmissionReceipt({
  config,
  saved,
  trackLabel,
  primaryFieldLabel,
  stampText,
  canEdit = true,
  onEdit,
}: SubmissionReceiptProps) {
  const parsed = parseLinkSubmission(saved.response);

  const fmt = (iso: string) =>
    Number.isFinite(Date.parse(iso))
      ? new Date(iso).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : iso;

  const formattedCreated = fmt(saved.created_at);
  const formattedModified = fmt(saved.last_modified_at);
  const wasEdited = saved.last_modified_at !== saved.created_at;

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/45 pb-5">
          <div>
            <p className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              SUBMISSION RECEIPT · IEEE-CS VIT · {config.deviceSerial}
            </p>
            <h3
              className="mt-1 font-display text-[clamp(2rem,3.4vw,3rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              Submission Received
            </h3>
            <p className="mt-1.5 text-sm text-[#111111]/75">
              Submitted {formattedCreated}
              {wasEdited ? ` · Last updated ${formattedModified}` : ""}
            </p>
          </div>
          <span
            className={`${styles.stampIn} inline-block border-4 px-4 py-2 font-display text-sm font-bold tracking-[0.2em]`}
            style={{ borderColor: config.ink, color: config.ink }}
          >
            {stampText}
          </span>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">TRACK</dt>
            <dd className="mt-1 text-base font-bold text-[#111111]">
              {config.name} / {trackLabel}
            </dd>
          </div>
          <div>
            <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">STATUS</dt>
            <dd className="mt-1">
              <span className="border border-[#14532D] bg-[#DCFCE7] px-2 py-0.5 font-display text-xs font-bold tracking-wide text-[#14532D]">
                SAVED ON SERVER
              </span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">
              {primaryFieldLabel}
            </dt>
            <dd className="mt-1">
              {/^https?:\/\//i.test(parsed.primaryUrl) ? (
                <a
                  href={parsed.primaryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-bold underline decoration-2 underline-offset-4 hover:bg-[#F7DE55]/50"
                  style={{ color: config.inkDark }}
                >
                  {parsed.primaryUrl} ↗
                </a>
              ) : (
                <span className="break-words font-semibold text-[#111111]">{parsed.primaryUrl}</span>
              )}
            </dd>
          </div>

          {parsed.otherLinks.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">
                OTHER ATTACHED LINKS ({parsed.otherLinks.length})
              </dt>
              <dd className="mt-2 space-y-1.5">
                {parsed.otherLinks.map((lnk) => (
                  <div key={lnk.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="border border-[#111111] bg-[#EEE6D8] px-1.5 py-0.5 font-display text-xs font-bold tracking-wide">
                      {lnk.kind}
                    </span>
                    <span className="font-semibold text-[#111111]">{lnk.label || "Attachment"}:</span>
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-[#111111]/85 underline underline-offset-2 hover:text-[#111111]"
                    >
                      {lnk.url} ↗
                    </a>
                  </div>
                ))}
              </dd>
            </div>
          )}

          {parsed.notes && (
            <div className="sm:col-span-2">
              <dt className="font-display text-xs font-bold tracking-wide text-[#111111]/60">NOTES</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#111111]/85">
                {parsed.notes}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t-2 border-[#111111] pt-5">
          {canEdit ? (
            <>
              <button
                type="button"
                onClick={onEdit}
                className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-5 py-2.5 font-display text-sm font-bold tracking-wide text-[#FAF6F3] shadow-[3px_3px_0_#F7DE55] transition-transform hover:-translate-y-0.5"
              >
                EDIT SUBMISSION
              </button>
              <span className="font-marker text-sm text-[#111111]/70">
                you can update your links anytime before Round 2 closes.
              </span>
            </>
          ) : (
            <span className="font-display text-xs font-bold tracking-wide text-[#111111]/65">
              SUBMISSIONS ARE NOW LOCKED
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
