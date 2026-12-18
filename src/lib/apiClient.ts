// Typed HTTP client for the IEEE-CS Enrollments 2027 backend.
// Set NEXT_PUBLIC_API_BASE_URL in deployment env (e.g. https://api.example.com).
// Once Firebase Google Sign-In is wired, pass `() => user.getIdToken()` to setAuthTokenProvider().

import type { BackendErrorCode } from "@/types/api";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
export const HAS_CONFIGURED_API = API_BASE_URL.length > 0;

const TOKEN_STORAGE_KEY = "firebase_id_token";

type TokenProvider = () => Promise<string | null> | string | null;
let customTokenProvider: TokenProvider | null = null;

/** Register the Firebase ID token getter after Google Sign-In is initialized. */
export function setAuthTokenProvider(provider: TokenProvider | null): void {
  customTokenProvider = provider;
}

export async function getAuthToken(): Promise<string | null> {
  if (customTokenProvider) {
    try {
      const provided = await customTokenProvider();
      if (provided) return provided;
    } catch {
      return null;
    }
  }
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY)?.trim();
    return stored && stored.length > 0 ? stored : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: BackendErrorCode;

  constructor(status: number, detail: BackendErrorCode, message?: string) {
    super(message ?? describeApiError(detail, status));
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

const ERROR_MESSAGES: Record<string, string> = {
  missing_token: "Please sign in with Google to access Round 2.",
  invalid_token: "Your session has expired. Please sign in again.",
  google_sign_in_required: "Please continue using Google Sign-In.",
  email_not_verified: "Please verify your Google email address before continuing.",
  email_domain_not_allowed: "Please sign in with your @vitstudent.ac.in Google account.",
  not_listed: "This Google account is not on the Enrollments 2027 list.",
  registration_required: "Please finish setting up your username and mobile number first.",
  auth_unavailable: "Sign-in is temporarily unavailable. Please try again in a moment.",
  database_unavailable: "Our servers are temporarily busy. Please try again in a moment.",
  application_not_found: "We could not find that application under your account.",
  application_not_in_progress: "This application is no longer accepting submissions.",
  round_not_found: "Round 2 is not open yet for this cycle.",
  round_not_active: "Round 2 is currently closed for submissions.",
  previous_round_not_qualified: "Qualify Round 1 first to unlock Round 2 for this application.",
  no_questions_available: "Your Round 2 task has not been published yet. Please check back soon.",
  attempt_already_started: "This attempt has already started.",
  invalid_mcq_option: "Please pick one of the available choices.",
  empty_response: "Your submission cannot be empty.",
  attempt_not_started: "Please open the task brief first before submitting.",
  question_not_in_attempt: "That task does not match your active application.",
  attempt_expired: "The Round 2 deadline has passed. Submissions are now closed.",
  question_not_found: "That task prompt could not be found.",
  already_answered: "You already have a submission saved. Updating your existing entry instead.",
  edit_only_allowed_in_round_2: "Editing a submission is only available during Round 2.",
  response_not_found: "No previous submission was found.",
  result_not_found: "Your score has not been released yet.",
  inactive_cycle: "This enrollment cycle has ended.",
  network_error: "Unable to reach the enrollment server. Please check your connection and try again.",
};

export function describeApiError(detail: BackendErrorCode, status?: number): string {
  return ERROR_MESSAGES[detail] ?? `Something went wrong (${status ?? "error"}). Please try again.`;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!HAS_CONFIGURED_API) {
    throw new ApiError(0, "network_error", "Backend URL is not configured.");
  }

  const { method = "GET", body, auth = true, timeoutMs = 8000, signal } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = await getAuthToken();
    if (!token) {
      throw new ApiError(401, "missing_token");
    }
    headers["Authorization"] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(0, "network_error", "The server took too long to respond. Please try again.");
    }
    throw new ApiError(0, "network_error");
  } finally {
    clearTimeout(timeout);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? typeof (payload as { detail: unknown }).detail === "string"
          ? ((payload as { detail: string }).detail as BackendErrorCode)
          : `http_${res.status}`
        : `http_${res.status}`;
    throw new ApiError(res.status, detail);
  }

  return payload as T;
}
