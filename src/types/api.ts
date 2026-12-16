export type LoginStatus = "registered" | "registration_required" | "not_listed";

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

export interface LoginResponse {
  status: LoginStatus;
  user: UserOut | null;
  profile: GoogleProfile | null;
}

export interface RegisterRequest {
  username: string;
  mobile_no: string;
  name?: string | null;
}

export type RoundStatus = "draft" | "active" | "closed";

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

export interface ActiveRoundConfig {
  cycle: number;
  number: number;
  status: RoundStatus;
  created_at: string;
  last_modified_at: string;
}

export interface ConfigFlags {
  enrollment_open: boolean;
  domain_selection_enabled: boolean;
}

export interface ConfigResponse {
  current_cycle: number | null;
  ongoing_cycle: number | null;
  flags: ConfigFlags;
  domains: DomainConfig[];
  active_round: ActiveRoundConfig | null;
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

export type ResultStatus = "qualified" | "disqualified";

export interface RoundResultOut {
  cycle: number;
  round_number: number;
  application_id: string;
  score: number;
  status: ResultStatus;
  created_at: string;
  last_modified_at: string;
}

export type DashboardRoundState =
  | "locked"
  | "available"
  | "in_progress"
  | "expired"
  | "awaiting_result"
  | "qualified"
  | "disqualified";

export interface DashboardRound {
  number: number;
  status: RoundStatus;
  state: DashboardRoundState;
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

export interface QuestionOut {
  type: QuestionType;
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

export interface ResultResponse {
  published: boolean;
  result: RoundResultOut | null;
}

export interface RoundStatusResponse {
  status: RoundStatus;
}
