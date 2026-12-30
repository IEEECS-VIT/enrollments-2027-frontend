export type Area = { code: string; name: string; desc: string };
export type Config = {
  current_cycle: number | null;
  ongoing_cycle: number | null;
  flags: { enrollment_open: boolean; domain_selection_enabled: boolean };
  domains: (Area & { subdomains: Area[] })[];
  active_round: { number: number; status: string } | null;
};
export type Application = {
  id: string; cycle: number; domain_code: string; subdomain_code: string; status: string;
};
export type Result = { score: number; status: string };
export type RoundInfo = {
  number: number; status: string; state: string; result?: Result | null;
  started_at?: string | null; expires_at?: string | null;
};
export type Dashboard = { applications: (Application & { rounds: RoundInfo[] })[] };
export type Attempt = {
  questions: Record<string, {
    question: string; type: "mcq" | "subjective"; options?: Record<string, string> | null;
    timed?: boolean; time_seconds?: number | null;
  }>;
  started_at: string;
  expires_at?: string | null;
};
export type SavedResponse = {
  question_id: string;
  response: string;
  created_at: string;
  last_modified_at: string;
};

// Only a final decision counts as a result. Anything else, such as a result
// still being graded ("pending"), is shown as not published yet.
export function decided(result: Result | null | undefined): Result | null {
  const status = typeof result?.status === "string" ? result.status.toLowerCase() : "";
  return result && (status === "qualified" || status === "disqualified") ? result : null;
}

export function withDecidedResults(dashboard: Dashboard): Dashboard {
  return {
    ...dashboard,
    applications: (dashboard.applications ?? []).map(app => ({
      ...app,
      rounds: (app.rounds ?? []).map(round => ({ ...round, result: decided(round.result) })),
    })),
  };
}

export class PortalError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function message(error: unknown) {
  if (error instanceof PortalError) return error.message;
  return "Could not reach the enrollment service. Check your connection and retry.";
}

export async function request<T>(path: string, method = "GET", data?: object, token?: string): Promise<T> {
  const headers = new Headers();
  if (data) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", "Bearer " + token);
  const response = await fetch("/api/portal/" + path, {
    method, headers, cache: "no-store", body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = payload?.detail;
    const reason = typeof detail === "string" ? detail.replaceAll("_", " ") : detail?.[0]?.msg;
    if (response.status === 404 && path === "applications") {
      throw new PortalError(404, "The enrollment service returned 404 Not Found for /applications. Please retry later.");
    }
    if (response.status === 429) {
      throw new PortalError(429, "Too many requests. Please wait a moment and try again.");
    }
    throw new PortalError(response.status, response.status === 401
      ? "Your session expired. Sign in again." : reason || "The request was declined. Refresh and try again.");
  }
  if (payload === null && method !== "DELETE") throw new PortalError(502, "Invalid response from the enrollment service.");
  return payload as T;
}
