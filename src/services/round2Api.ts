// Shared Round 2 domain matching & response serialization helpers over src/lib/portal.ts.
// All HTTP calls go through /api/portal/* using the real Firebase session from usePortal().

import type { Round2DomainId } from "@/lib/round2Config";
import { classifyOtherLink, type OtherLinkKind } from "@/lib/round2Validators";
import type { Dashboard, SavedResponse } from "@/lib/portal";

export type DashboardApplication = Dashboard["applications"][number];

export interface SavedOtherLink {
  id: string;
  label: string;
  url: string;
  kind: OtherLinkKind;
}

export interface LinkSubmissionPayload {
  primaryUrl: string;
  otherLinks: SavedOtherLink[];
  notes: string;
}

/** Matches backend applications for each Round 2 bay (Management covers BOTH PnM and Events). */
export function matchApplicationsForBay(
  applications: readonly DashboardApplication[],
  bay: Round2DomainId,
): DashboardApplication[] {
  return applications.filter((app) => {
    const dom = app.domain_code.toUpperCase();
    if (bay === "tech") return dom === "TECH";
    if (bay === "design") return dom === "DESIGN";
    return dom === "MANAGEMENT";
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
  if (norm === "PNM") return "pnm";
  if (norm === "EVENTS") return "events";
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

/**
 * Serializes primary URL + optional Other Links + optional Notes cleanly into one string
 * matching the backend `{ question_id, response }` contract.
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

export function parseLinkSubmission(raw: string): LinkSubmissionPayload {
  const trimmed = raw.trim();
  const parts = trimmed.split(/\n\s*\n/);
  const primaryUrl = (parts[0] ?? "").trim();
  const otherLinks: SavedOtherLink[] = [];
  let notes = "";

  for (let i = 1; i < parts.length; i++) {
    const block = parts[i].trim();
    if (block.startsWith("Other Links:")) {
      const lines = block.replace(/^Other Links:\s*/i, "").split("\n");
      lines.forEach((line, idx) => {
        const clean = line.replace(/^-\s*/, "").trim();
        const sep = clean.indexOf(": http");
        if (sep !== -1) {
          const label = clean.slice(0, sep).trim();
          const url = clean.slice(sep + 2).trim();
          otherLinks.push({ id: `saved-${idx}`, label, url, kind: classifyOtherLink(url) });
        } else if (/^https?:\/\//i.test(clean)) {
          otherLinks.push({
            id: `saved-${idx}`,
            label: classifyOtherLink(clean),
            url: clean,
            kind: classifyOtherLink(clean),
          });
        }
      });
    } else if (block.startsWith("Notes:")) {
      notes = block.replace(/^Notes:\s*/i, "").trim();
    }
  }

  return { primaryUrl, otherLinks, notes };
}

/** Key saved Round 2 responses by `question_id` (matches backend GET /rounds/2/responses). */
export function indexSavedResponses(items: readonly SavedResponse[]): Record<string, SavedResponse> {
  const map: Record<string, SavedResponse> = {};
  for (const item of items) {
    if (item && typeof item.question_id === "string") {
      map[item.question_id] = item;
    }
  }
  return map;
}
