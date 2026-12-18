// Round 2 API service aligned strictly to the IEEE-CS Enrollments 2027 backend endpoints.
// Pure frontend client: no mock server or testing simulators.

import { apiRequest } from "@/lib/apiClient";
import { PNM_SCHEDULER_CONFIG, type Round2DomainId } from "@/lib/round2Config";
import { classifyOtherLink, formatSlotTime12h } from "@/lib/round2Validators";
import type { SavedOtherLink } from "@/lib/round2Storage";
import type {
  AttemptResponse,
  ConfigResponse,
  DashboardApplication,
  DashboardResponse,
  HealthResponse,
  RespondRequest,
  ResponseOut,
  RoundResultResponse,
} from "@/types/api";

export function fetchHealth() {
  return apiRequest<HealthResponse>("/health", { auth: false, timeoutMs: 4000 });
}

export function fetchConfig() {
  return apiRequest<ConfigResponse>("/config", { auth: false, timeoutMs: 4000 });
}

export function fetchDashboard() {
  return apiRequest<DashboardResponse>("/dashboard", { auth: true, timeoutMs: 6000 });
}

/** Idempotent in Round 2. Requires Round 1 qualified result. */
export function startRound2Attempt(applicationId: string) {
  return apiRequest<AttemptResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/2/attempt`,
    { method: "POST", auth: true },
  );
}

/** First-time submission. Body strictly `{ question_id, response }`. */
export function postRound2Response(applicationId: string, body: RespondRequest) {
  const cleanPayload: RespondRequest = {
    question_id: body.question_id.trim(),
    response: body.response.trim(),
  };
  return apiRequest<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/2/respond`,
    { method: "POST", body: cleanPayload, auth: true },
  );
}

/** Update an existing Round 2 submission while Round 2 remains active. */
export function putRound2Response(applicationId: string, body: RespondRequest) {
  const cleanPayload: RespondRequest = {
    question_id: body.question_id.trim(),
    response: body.response.trim(),
  };
  return apiRequest<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/2/respond`,
    { method: "PUT", body: cleanPayload, auth: true },
  );
}

/** Fetch Round 2 result (returns `{ published: false, result: null }` until published). */
export function fetchRound2Result(applicationId: string) {
  return apiRequest<RoundResultResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/2/result`,
    { method: "GET", auth: true },
  );
}

export function matchApplicationsForBay(
  applications: readonly DashboardApplication[],
  bay: Round2DomainId,
): DashboardApplication[] {
  return applications.filter((app) => {
    const dom = app.domain_code.toUpperCase();
    const sub = app.subdomain_code.toUpperCase();
    if (bay === "tech") return dom === "TECH";
    if (bay === "design") return dom === "DESIGN";
    return (dom === "MANAGEMENT" && sub === "PNM") || dom === "PNM";
  });
}

export function subdomainCodeToTrackId(code: string): string {
  const norm = code.toUpperCase();
  if (norm === "WEB") return "web";
  if (norm === "AIML" || norm === "AI/ML" || norm === "AI_ML") return "aiml";
  if (norm === "CC") return "cc";
  if (norm === "APP") return "app";
  if (norm === "UIUX" || norm === "UI/UX" || norm === "UI_UX") return "uiux";
  if (norm === "VIDEO" || norm === "VIDEO_EDITING") return "video";
  return norm.toLowerCase();
}

export function extractUrlsFromText(
  text: string,
): { label: string; url: string; kind: "PDF" | "DRIVE" | "DOCS" | "LINK" }[] {
  const matches = text.match(/https?:\/\/[^\s)>"']+/gi) ?? [];
  const seen = new Set<string>();
  const out: { label: string; url: string; kind: "PDF" | "DRIVE" | "DOCS" | "LINK" }[] = [];
  for (const raw of matches) {
    const url = raw.replace(/[.,;:]+$/, "");
    if (seen.has(url)) continue;
    seen.add(url);
    const kind = classifyOtherLink(url);
    const mapped: "PDF" | "DRIVE" | "DOCS" | "LINK" =
      kind === "PDF" ? "PDF" : kind === "DRIVE" ? "DRIVE" : kind === "DOCS" ? "DOCS" : "LINK";
    let label =
      mapped === "PDF"
        ? "Task PDF"
        : mapped === "DRIVE"
          ? "Drive Folder"
          : mapped === "DOCS"
            ? "Reference Doc"
            : "Reference Link";
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      label = `${label} (${host})`;
    } catch {
      // Keep default label.
    }
    out.push({ label, url, kind: mapped });
  }
  return out;
}

export interface LinkSubmissionPayload {
  primaryUrl: string;
  otherLinks: SavedOtherLink[];
  notes: string;
}

/**
 * Serializes the primary link, optional Other Links, and Notes cleanly into a single
 * `response` string so it satisfies the backend's strict `{ question_id, response }` schema.
 */
export function serializeLinkSubmission(data: LinkSubmissionPayload): string {
  const primary = data.primaryUrl.trim();
  const extras = data.otherLinks.filter((l) => l.url.trim().length > 0);
  const notes = data.notes.trim();

  if (extras.length === 0 && !notes) {
    return primary;
  }

  const blocks: string[] = [primary];
  if (extras.length > 0) {
    blocks.push(
      `Other Links:\n${extras.map((l) => `- ${l.label || l.kind}: ${l.url.trim()}`).join("\n")}`,
    );
  }
  if (notes) {
    blocks.push(`Notes:\n${notes}`);
  }
  return blocks.join("\n\n");
}

export interface PnmSlotPayload {
  bookingCode: string;
  dateKey: string;
  slotTime: string;
  format: "in-person" | "online";
  timezone: string;
  name: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  notes: string;
}

export function serializePnmBooking(data: PnmSlotPayload): string {
  const location =
    data.format === "in-person"
      ? PNM_SCHEDULER_CONFIG.locationInPerson
      : PNM_SCHEDULER_CONFIG.locationOnline;
  const lines = [
    `PnM Round 2 Interview Slot`,
    `Pass Code: ${data.bookingCode}`,
    `Date: ${data.dateKey}`,
    `Time: ${formatSlotTime12h(data.slotTime)} (${data.slotTime}) · ${data.timezone}`,
    `Format: ${data.format === "in-person" ? "In-Person" : "Online"} · ${location}`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
  ];
  if (data.phone) lines.push(`Mobile: +91 ${data.phone}`);
  if (data.portfolioUrl) lines.push(`Portfolio: ${data.portfolioUrl}`);
  if (data.notes) lines.push(`Notes: ${data.notes}`);
  return lines.join("\n");
}
