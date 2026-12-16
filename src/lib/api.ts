import { getFirebaseIdToken } from "@/lib/firebase";
import type {
  ApplicationOut,
  AttemptResponse,
  ConfigResponse,
  DashboardResponse,
  LoginResponse,
  RegisterRequest,
  RespondRequest,
  ResponseOut,
  ResultResponse,
  RoundStatusResponse,
} from "@/types/api";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string | null;

  constructor(status: number, detail: string | null, message?: string) {
    super(message ?? detail ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

interface ApiFetchOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  token?: string;
  cache?: RequestCache;
}

function extractErrorDetail(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first && typeof first === "object" && typeof (first as { msg?: unknown }).msg === "string") {
      return (first as { msg: string }).msg;
    }
  }
  return null;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { method = "GET", body, auth = false, token, cache } = options;
  const headers = new Headers();

  if (auth || token) {
    const bearer = token ?? (await getFirebaseIdToken());
    if (!bearer) {
      throw new ApiError(401, "missing_token", "Please sign in to continue.");
    }
    headers.set("Authorization", `Bearer ${bearer}`);
  }

  let encodedBody: string | undefined;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    encodedBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: encodedBody,
    cache,
  });

  if (!res.ok) {
    let detail: string | null = null;
    try {
      const data: unknown = await res.json();
      detail = extractErrorDetail(data);
    } catch {
      detail = null;
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export function postAuthLogin(token: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/login", { method: "POST", token });
}

export function postAuthRegister(
  payload: RegisterRequest,
  token?: string,
): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/register", {
    method: "POST",
    body: payload,
    auth: true,
    token,
  });
}

export function getAuthMe(token?: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/me", { method: "GET", auth: true, token });
}

export function getPortalConfig(): Promise<ConfigResponse> {
  return apiFetch<ConfigResponse>("/config", { method: "GET", cache: "no-store" });
}

export function getApplications(): Promise<ApplicationOut[]> {
  return apiFetch<ApplicationOut[]>("/application", { method: "GET", auth: true, cache: "no-store" });
}

export function createApplication(
  domain: string,
  subdomain: string,
): Promise<ApplicationOut> {
  return apiFetch<ApplicationOut>("/application", {
    method: "POST",
    body: { domain, subdomain },
    auth: true,
  });
}

export function deleteApplication(applicationId: string): Promise<void> {
  return apiFetch<void>(`/application/${encodeURIComponent(applicationId)}`, {
    method: "DELETE",
    auth: true,
  });
}

export function getDashboard(): Promise<DashboardResponse> {
  return apiFetch<DashboardResponse>("/dashboard", {
    method: "GET",
    auth: true,
    cache: "no-store",
  });
}

export function getRoundStatus(roundId: number): Promise<RoundStatusResponse> {
  return apiFetch<RoundStatusResponse>(`/rounds/${roundId}/status`, {
    method: "GET",
    cache: "no-store",
  });
}

export function startRoundAttempt(
  applicationId: string,
  roundId: number,
): Promise<AttemptResponse> {
  return apiFetch<AttemptResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/attempt`,
    { method: "POST", auth: true },
  );
}

export function submitRoundResponse(
  applicationId: string,
  roundId: number,
  payload: RespondRequest,
): Promise<ResponseOut> {
  return apiFetch<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/respond`,
    { method: "POST", body: payload, auth: true },
  );
}

export function updateRoundResponse(
  applicationId: string,
  roundId: number,
  payload: RespondRequest,
): Promise<ResponseOut> {
  return apiFetch<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/respond`,
    { method: "PUT", body: payload, auth: true },
  );
}

export function getRoundResult(
  applicationId: string,
  roundId: number,
): Promise<ResultResponse> {
  return apiFetch<ResultResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/result`,
    { method: "GET", auth: true, cache: "no-store" },
  );
}
