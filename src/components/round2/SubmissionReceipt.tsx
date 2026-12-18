"use client";

import { useState } from "react";
import type { Round2DomainConfig } from "@/lib/round2Config";
import type { Round2SubmissionRecord } from "@/lib/round2Storage";
import styles from "./round2.module.css";

interface SubmissionReceiptProps {
  config: Round2DomainConfig;
  record: Round2SubmissionRecord;
  primaryFieldLabel: string;
  stampText: string;
  canEdit?: boolean;
  onEdit: () => void;
}

/** Printed card-stock receipt shown after a Tech or Design Round 2 submission. */
export function SubmissionReceipt({
  config,
  record,
  primaryFieldLabel,
  stampText,
  canEdit = true,
  onEdit,
}: SubmissionReceiptProps) {
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(record.receiptId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formattedCreated = fmt(record.submittedAt);
  const formattedModified = fmt(record.lastModifiedAt);
  const wasEdited = record.lastModifiedAt !== record.submittedAt;

  return (
    <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
      <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/45 pb-5">
          <div>
            <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/65">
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
            className={`${styles.stampIn} inline-block border-4 px-4 py-2 font-chip text-sm font-bold tracking-[0.2em]`}
            style={{ borderColor: config.ink, color: config.ink }}
          >
            {stampText}
          </span>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">REFERENCE CODE</dt>
            <dd className="mt-1 flex items-center gap-2">
              <span className="font-chip text-lg tracking-[0.1em] text-[#111111]">{record.receiptId}</span>
              <button
                type="button"
                onClick={copyId}
                className="cursor-pointer border border-[#111111] bg-[#EEE6D8] px-2 py-0.5 font-chip text-[10px] tracking-[0.12em] hover:bg-[#F7DE55]"
              >
                {copied ? "COPIED" : "COPY"}
              </button>
            </dd>
          </div>
          <div>
            <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">TRACK</dt>
            <dd className="mt-1 text-base font-bold text-[#111111]">
              {config.name} / {record.trackLabel}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">
              {primaryFieldLabel}
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <a
                href={record.primaryUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all font-bold underline decoration-2 underline-offset-4 hover:bg-[#F7DE55]/50"
                style={{ color: config.inkDark }}
              >
                {record.primaryUrl} ↗
              </a>
              <span className="border border-[#111111] bg-[#DCFCE7] px-2 py-0.5 font-chip text-[10px] tracking-[0.1em] text-[#14532D]">
                {record.primaryMeta}
              </span>
            </dd>
          </div>

          {record.otherLinks.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">
                OTHER ATTACHED LINKS ({record.otherLinks.length})
              </dt>
              <dd className="mt-2 space-y-1.5">
                {record.otherLinks.map((lnk) => (
                  <div key={lnk.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="border border-[#111111] bg-[#EEE6D8] px-1.5 py-0.5 font-chip text-[9px]">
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

          {record.notes && (
            <div className="sm:col-span-2">
              <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">NOTES</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#111111]/85">
                {record.notes}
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
                className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-5 py-2.5 font-chip text-xs tracking-[0.16em] text-[#FAF6F3] shadow-[3px_3px_0_#F7DE55] transition-transform hover:-translate-y-0.5"
              >
                EDIT SUBMISSION
              </button>
              <span className="font-marker text-sm text-[#111111]/70">
                you can update your links anytime before the deadline.
              </span>
            </>
          ) : (
            <span className="font-chip text-[10px] tracking-[0.14em] text-[#111111]/65">
              SUBMISSIONS ARE NOW LOCKED
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
