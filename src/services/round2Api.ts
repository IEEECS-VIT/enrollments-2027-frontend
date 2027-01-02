// Shared Round 2 domain matching & response serialization helpers over src/lib/portal.ts.
// All HTTP calls go through /api/portal/* using the real Firebase session from usePortal().

import { ROUND2_DOMAIN_LIST } from "@/lib/round2Config";
import { classifyOtherLink, type OtherLinkKind } from "@/lib/round2Validators";
import type { Dashboard, SavedResponse } from "@/lib/portal";
import { CHIPS, domainCodeToId, subdomainCodeToTrackId } from "@/lib/subdomains";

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
export function enrolledBays(applications: readonly DashboardApplication[], cycle: number | null) {
  return ROUND2_DOMAIN_LIST.map((domain) => ({
    domain,
    matching: applications.filter(app =>
      app.cycle === cycle && domainCodeToId(app.domain_code) === domain.id &&
      app.status.toLowerCase() !== "withdrawn"
    ),
  })).filter(bay => bay.matching.length > 0);
}

function roundState(app: DashboardApplication, number: number): string | undefined {
  return app.rounds.find(round => round.number === number)?.state;
}

/**
 * Round 2 briefs are only for applicants who cleared Round 1. Round 2's own state is not enough:
 * once the round closes, the backend reports it as awaiting_result for every applicant.
 */
export function canViewRound2Task(app: DashboardApplication): boolean {
  return roundState(app, 1) === "qualified" && (roundState(app, 2) ?? "locked") !== "locked";
}

/** The backend reports this state only once the Round 1 result is published. */
export function notSelectedInRound1(app: DashboardApplication): boolean {
  return roundState(app, 1) === "disqualified";
}

/** Cleared Round 1 and has no Round 2 decision yet. */
export function stillInRound2(app: DashboardApplication): boolean {
  return canViewRound2Task(app) &&
    ["available", "in_progress", "awaiting_result"].includes(roundState(app, 2) ?? "");
}

export function subdomainLabel(code: string): string {
  const id = subdomainCodeToTrackId(code);
  return CHIPS.flatMap(chip => [...chip.subs]).find(sub => sub.id === id)?.name ?? code;
}

export { subdomainCodeToTrackId } from "@/lib/subdomains";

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
