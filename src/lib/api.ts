import { getFirebaseIdToken } from "@/lib/firebase";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://enrollments-2027-backend.onrender.com"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export interface SubdomainConfig {
  code: string;
  name: string;
  desc: string;
}

export interface DomainConfig {
  code: string;
  name: string;
  desc: string;
  subdomains: SubdomainConfig[];
}

export type RoundStatus = "draft" | "active" | "closed";

export interface ActiveRoundConfig {
  cycle: number;
  number: number;
  status: RoundStatus;
  created_at: string;
  last_modified_at: string;
}

export interface ConfigResponse {
  current_cycle: number | null;
  ongoing_cycle: number | null;
  flags: {
    enrollment_open: boolean;
    domain_selection_enabled: boolean;
  };
  domains: DomainConfig[];
  active_round: ActiveRoundConfig | null;
}

export interface UserOut {
  id: string;
  username: string | null;
  name: string;
  reg_no: string;
  email: string;
  mobile_no: string | null;
  created_at: string;
  last_modified_at: string;
}

export interface GoogleProfile {
  name: string | null;
  email: string;
  picture: string | null;
}

export type LoginStatus = "registered" | "registration_required" | "not_listed";

export interface LoginResponse {
  status: LoginStatus;
  user: UserOut | null;
  profile: GoogleProfile | null;
}

export interface RegisterPayload {
  username: string;
  mobile_no: string;
  name?: string | null;
}

export type ApplicationStatus = "in_progress" | "accepted" | "rejected";

export interface ApplicationOut {
  id: string;
  cycle: number;
  domain_code: string;
  subdomain_code: string;
  status: ApplicationStatus;
  created_at: string;
  last_modified_at: string;
}

export type RoundState =
  | "locked"
  | "available"
  | "in_progress"
  | "expired"
  | "awaiting_result"
  | "qualified"
  | "disqualified";

export interface RoundResultOut {
  cycle: number;
  round_number: number;
  application_id: string;
  score: number;
  status: "qualified" | "disqualified";
  created_at: string;
  last_modified_at: string;
}

export interface DashboardRound {
  number: number;
  status: RoundStatus;
  state: RoundState;
  started_at: string | null;
  expires_at: string | null;
  result: RoundResultOut | null;
}

export interface DashboardApplication extends ApplicationOut {
  rounds: DashboardRound[];
}

export interface DashboardResponse {
  applications: DashboardApplication[];
}

export interface QuestionOut {
  type: "mcq" | "subjective";
  question: string;
  options: Record<string, string> | null;
  timed: boolean;
  time_seconds: number | null;
}

export interface AttemptResponse {
  questions: Record<string, QuestionOut>;
  started_at: string;
  expires_at: string | null;
}

export interface RespondPayload {
  question_id: string;
  response: string;
}

export interface ResponseOut {
  id: string;
  cycle: number;
  round_number: number;
  application_id: string;
  response: string;
  created_at: string;
  last_modified_at: string;
}

export interface ResultResponse {
  published: boolean;
  result: RoundResultOut | null;
}

export interface RoundStatusResponse {
  status: RoundStatus;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  auth?: boolean;
  token?: string;
  body?: unknown;
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object" && "detail" in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === "string") return detail;
      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0];
        if (first && typeof first === "object" && "msg" in first) {
          return String((first as { msg: unknown }).msg);
        }
      }
    }
  } catch {
    // Non-JSON error body
  }
  return `http_${response.status}`;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = false, token: explicitToken, body, headers: extraHeaders, ...init } = options;

  const send = async (bearer: string | null) => {
    const headers = new Headers(extraHeaders);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (bearer) {
      headers.set("Authorization", `Bearer ${bearer}`);
    }
    return fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let token = explicitToken ?? (auth ? await getFirebaseIdToken() : null);
  if (auth && !token) {
    throw new ApiError(401, "missing_token");
  }

  let response = await send(token);
  if (response.status === 401 && auth && !explicitToken) {
    const refreshed = await getFirebaseIdToken(true);
    if (refreshed && refreshed !== token) {
      token = refreshed;
      response = await send(token);
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorDetail(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function fetchConfig(): Promise<ConfigResponse> {
  return request<ConfigResponse>("/config", { cache: "no-store" });
}

export function postAuthLogin(token: string): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/login", { method: "POST", token });
}

export function postAuthRegister(payload: RegisterPayload, token?: string): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/register", {
    method: "POST",
    auth: !token,
    token,
    body: payload,
  });
}

export function fetchAuthMe(): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/me", { auth: true });
}

export function fetchApplications(): Promise<ApplicationOut[]> {
  return request<ApplicationOut[]>("/application", { auth: true });
}

export function createApplication(domain: string, subdomain: string): Promise<ApplicationOut> {
  return request<ApplicationOut>("/application", {
    method: "POST",
    auth: true,
    body: { domain, subdomain },
  });
}

export function withdrawApplication(applicationId: string): Promise<void> {
  return request<void>(`/application/${encodeURIComponent(applicationId)}`, {
    method: "DELETE",
    auth: true,
  });
}

export function fetchDashboard(): Promise<DashboardResponse> {
  return request<DashboardResponse>("/dashboard", { auth: true, cache: "no-store" });
}

export function startRoundAttempt(applicationId: string, roundId: number): Promise<AttemptResponse> {
  return request<AttemptResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/attempt`,
    { method: "POST", auth: true },
  );
}

export function submitRoundResponse(
  applicationId: string,
  roundId: number,
  payload: RespondPayload,
): Promise<ResponseOut> {
  return request<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/respond`,
    { method: "POST", auth: true, body: payload },
  );
}

export function updateRoundResponse(
  applicationId: string,
  roundId: number,
  payload: RespondPayload,
): Promise<ResponseOut> {
  return request<ResponseOut>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/respond`,
    { method: "PUT", auth: true, body: payload },
  );
}

export function fetchRoundResult(applicationId: string, roundId: number): Promise<ResultResponse> {
  return request<ResultResponse>(
    `/applications/${encodeURIComponent(applicationId)}/rounds/${roundId}/result`,
    { auth: true, cache: "no-store" },
  );
}

export function fetchRoundStatus(roundId: number): Promise<RoundStatusResponse> {
  return request<RoundStatusResponse>(`/rounds/${roundId}/status`, { cache: "no-store" });
}
