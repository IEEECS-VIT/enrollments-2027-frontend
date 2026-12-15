// Client-side cache for Round 2 submissions & PnM interview bookings,
// scoped per application_id so multi-subdomain applicants stay separate.

import type { OtherLinkKind } from "@/lib/round2Validators";

export interface SavedOtherLink {
  id: string;
  label: string;
  url: string;
  kind: OtherLinkKind;
}

export interface Round2SubmissionRecord {
  receiptId: string;
  domain: "tech" | "design";
  applicationId: string;
  questionId: string;
  trackId: string;
  trackLabel: string;
  primaryUrl: string;
  primaryMeta: string;
  otherLinks: SavedOtherLink[];
  notes: string;
  submittedAt: string;
  lastModifiedAt: string;
  rawResponse: string;
}

export interface PnmBookingRecord {
  bookingCode: string;
  applicationId: string;
  questionId: string;
  dateKey: string;
  slotTime: string;
  format: "in-person" | "online";
  timezone: string;
  name: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  notes: string;
  bookedAt: string;
  lastModifiedAt: string;
  rawResponse: string;
}

const KEYS = {
  tech: "ieeecs-r2-tech-submission",
  design: "ieeecs-r2-design-submission",
  pnm: "ieeecs-r2-pnm-booking",
} as const;

function scopedKey(domain: "tech" | "design" | "pnm", applicationId?: string | null): string {
  return applicationId ? `${KEYS[domain]}:${applicationId}` : KEYS[domain];
}

export function makeReceiptId(prefix: "TECH" | "DES" | "PNM"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-2027-${code}`;
}

export function loadSubmission(
  domain: "tech" | "design",
  applicationId?: string | null,
): Round2SubmissionRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      (applicationId ? window.localStorage.getItem(scopedKey(domain, applicationId)) : null) ??
      window.localStorage.getItem(KEYS[domain]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Round2SubmissionRecord>;
    if (!parsed.primaryUrl || !parsed.receiptId) return null;
    return {
      receiptId: parsed.receiptId,
      domain,
      applicationId: parsed.applicationId ?? applicationId ?? "",
      questionId: parsed.questionId ?? (domain === "tech" ? "proj-1" : "design-1"),
      trackId: parsed.trackId ?? (domain === "tech" ? "web" : "uiux"),
      trackLabel: parsed.trackLabel ?? (domain === "tech" ? "Web" : "UI / UX"),
      primaryUrl: parsed.primaryUrl,
      primaryMeta: parsed.primaryMeta ?? "",
      otherLinks: Array.isArray(parsed.otherLinks) ? parsed.otherLinks : [],
      notes: parsed.notes ?? "",
      submittedAt: parsed.submittedAt ?? new Date().toISOString(),
      lastModifiedAt: parsed.lastModifiedAt ?? parsed.submittedAt ?? new Date().toISOString(),
      rawResponse: parsed.rawResponse ?? parsed.primaryUrl,
    };
  } catch {
    return null;
  }
}

export function saveSubmission(record: Round2SubmissionRecord): void {
  if (typeof window === "undefined") return;
  try {
    const json = JSON.stringify(record);
    if (record.applicationId) {
      window.localStorage.setItem(scopedKey(record.domain, record.applicationId), json);
    }
    window.localStorage.setItem(KEYS[record.domain], json);
  } catch {
    // Ignore storage quota errors.
  }
}

export function loadPnmBooking(applicationId?: string | null): PnmBookingRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      (applicationId ? window.localStorage.getItem(scopedKey("pnm", applicationId)) : null) ??
      window.localStorage.getItem(KEYS.pnm);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PnmBookingRecord>;
    if (!parsed.bookingCode || !parsed.dateKey || !parsed.slotTime) return null;
    return {
      bookingCode: parsed.bookingCode,
      applicationId: parsed.applicationId ?? applicationId ?? "",
      questionId: parsed.questionId ?? "pnm-slot-1",
      dateKey: parsed.dateKey,
      slotTime: parsed.slotTime,
      format: parsed.format === "online" ? "online" : "in-person",
      timezone: parsed.timezone ?? "IST (UTC+5:30)",
      name: parsed.name ?? "",
      email: parsed.email ?? "",
      phone: parsed.phone ?? "",
      portfolioUrl: parsed.portfolioUrl ?? "",
      notes: parsed.notes ?? "",
      bookedAt: parsed.bookedAt ?? new Date().toISOString(),
      lastModifiedAt: parsed.lastModifiedAt ?? parsed.bookedAt ?? new Date().toISOString(),
      rawResponse: parsed.rawResponse ?? "",
    };
  } catch {
    return null;
  }
}

export function savePnmBooking(record: PnmBookingRecord): void {
  if (typeof window === "undefined") return;
  try {
    const json = JSON.stringify(record);
    if (record.applicationId) {
      window.localStorage.setItem(scopedKey("pnm", record.applicationId), json);
    }
    window.localStorage.setItem(KEYS.pnm, json);
  } catch {
    // Ignore storage quota errors.
  }
}
