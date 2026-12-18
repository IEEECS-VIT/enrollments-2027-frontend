// Exact TypeScript contracts transcribed from the IEEE-CS Enrollments 2027
// backend API Request & Response Reference (app/main.py).

export interface HealthResponse {
  status: "ok";
  database: "ok";
}

export interface ConfigFlags {
  enrollment_open: boolean;
  domain_selection_enabled: boolean;
}

export interface ConfigSubdomain {
  code: string;
  name: string;
  desc: string;
}

export interface ConfigDomain {
  code: string;
  name: string;
  desc: string;
  subdomains: ConfigSubdomain[];
}

export type RoundLifecycleStatus = "active" | "closed";

export interface ActiveRound {
  cycle: number;
  number: number;
  status: RoundLifecycleStatus;
  created_at: string;
  last_modified_at: string;
}

export interface ConfigResponse {
  current_cycle: number;
  ongoing_cycle: number | null;
  flags: ConfigFlags;
  domains: ConfigDomain[];
  active_round: ActiveRound | null;
}

export interface UserOut {
  id: string;
  username: string;
  name: string;
  reg_no: string;
  email: string;
  mobile_no: string;
  created_at: string;
  last_modified_at: string;
}

export interface GoogleProfile {
  name: string;
  email: string;
  picture: string | null;
}

export type LoginResponse =
  | { status: "registered"; user: UserOut; profile: null }
  | { status: "registration_required"; user: null; profile: GoogleProfile }
  | { status: "not_listed"; user: null; profile: GoogleProfile };

export interface RegisterRequest {
  username: string;
  mobile_no: string;
  name?: string | null;
}

export interface ApplicationOut {
  id: string;
  cycle: number;
  domain_code: string;
  subdomain_code: string;
  status: string;
  created_at: string;
  last_modified_at: string;
}

export interface CreateApplicationRequest {
  domain: string;
  subdomain: string;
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
  score: number | null;
  status: "qualified" | "disqualified" | string;
  created_at: string;
  last_modified_at: string;
}

export interface DashboardRound {
  number: number;
  status: RoundLifecycleStatus;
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

export type QuestionType = "mcq" | "subjective";

export interface AttemptQuestion {
  type: QuestionType;
  question: string;
  options: Record<string, string> | null;
  timed: boolean;
  time_seconds: number | null;
}

export interface AttemptResponse {
  questions: Record<string, AttemptQuestion>;
  started_at: string;
  expires_at: string | null;
}

/** Strict request payload (`extra="forbid"`, whitespace stripped on backend). */
export interface RespondRequest {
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

export type RoundResultResponse =
  | { published: false; result: null }
  | { published: true; result: RoundResultOut };

export type BackendErrorCode =
  | "missing_token"
  | "invalid_token"
  | "google_sign_in_required"
  | "email_not_verified"
  | "email_domain_not_allowed"
  | "not_listed"
  | "registration_required"
  | "auth_unavailable"
  | "database_unavailable"
  | "user_not_found"
  | "username_taken"
  | "already_registered"
  | "invalid_domain"
  | "invalid_subdomain"
  | "enrollment_closed"
  | "domain_selection_disabled"
  | "application_already_exists"
  | "inactive_cycle"
  | "application_not_found"
  | "application_not_in_progress"
  | "application_has_activity"
  | "application_changed_or_started"
  | "round_not_found"
  | "round_not_active"
  | "previous_round_not_qualified"
  | "no_questions_available"
  | "attempt_already_started"
  | "invalid_mcq_option"
  | "empty_response"
  | "attempt_not_started"
  | "question_not_in_attempt"
  | "attempt_expired"
  | "question_not_found"
  | "already_answered"
  | "edit_only_allowed_in_round_2"
  | "response_not_found"
  | "result_not_found"
  | (string & {});
