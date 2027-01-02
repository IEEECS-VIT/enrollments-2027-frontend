import { CHIPS, MAX_DOMAINS, domainCodeToId, subdomainCodeToTrackId } from "@/lib/subdomains";
import { questions } from "@/app/rounds/questions";
import { PortalError, type Application, type Attempt, type Config } from "@/lib/portal";

type Entry = Application & {
  attempts: Record<string, Attempt>;
  timestamps?: Record<string, { created_at: string; last_modified_at: string }>;
  answers: Record<string, Record<string, string>>;
};

const domainCodes = { tech: "TECH", design: "DSGN", management: "MGMT" };
const trackCodes = { web: "WEB", aiml: "AIML", cc: "CC", app: "APP", pnm: "PNM", events: "EVNT", uiux: "UIUX", video: "VID" };
const profile = { username: "sample_student", name: "Sample Student" };
export const getProfile = () => getSession() ? profile : null;
const student = { email: "student@example.com", uid: "lab-student", getIdToken: async () => "local" };
const listeners = new Set<() => void>();
export const getSession = () =>
  typeof window !== "undefined" && sessionStorage.getItem("lab.guest") !== "yes" ? student : null;
export const isSignedIn = () => !!getSession();
export const isUnverified = () => false;
export async function retryVerification() {}
export function subscribeSession(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function session(guest: boolean) {
  sessionStorage.setItem("lab.guest", guest ? "yes" : "no");
  listeners.forEach((fn) => fn());
}
export async function logout() {
  session(true);
}
export async function saveProfile(input: { username: string; mobile: string }) {
  if (!input.username || !input.mobile) throw Error("Complete both fields.");
  session(false);
}
export async function signInWithGoogle() {
  const login = sessionStorage.getItem("lab.login");
  if (login === "rejected") return { status: "not_listed" as const };
  if (login === "new") return { status: "registration_required" as const };
  session(false);
  return { status: "registered" as const, user: { username: "sample_student", name: "Sample Student" } };
}

function entry(domain: string, subdomain: string): Entry {
  return {
    id: crypto.randomUUID(),
    cycle: 2027,
    domain_code: domain,
    subdomain_code: subdomain,
    status: "in_progress",
    attempts: {},
    answers: {},
  };
}
// "Round 1 not cleared" qualifies only the App application, so one student has both outcomes.
// Its CC result is not out yet. The others were not selected.
const isLocked = (app: Entry) => sessionStorage.getItem("lab.mode") === "r2Locked" && app.subdomain_code !== "APP";
const read = (): Entry[] => JSON.parse(sessionStorage.getItem("lab.apps") ?? "[]");
const write = (apps: Entry[]) => sessionStorage.setItem("lab.apps", JSON.stringify(apps));
// Each scenario needs a fresh document so cached layouts and hooks cannot leak across tests.
function startScenario(path: string) {
  location.assign(new URL(path, location.origin));
}
export function choose(mode: string) {
  if (mode === "reset") {
    for (const app of read()) {
      for (const round of [1, 2]) {
        localStorage.removeItem(JSON.stringify(["portal-attempt", student.uid, app.id, round]) + ":warnings");
      }
    }
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("lab.") || key.startsWith('["portal-attempt","lab-student",'))
        sessionStorage.removeItem(key);
    }
    startScenario("/enroll");
    return;
  }
  if (["registered", "new", "rejected"].includes(mode)) {
    session(true);
    sessionStorage.setItem("lab.login", mode);
    startScenario("/login");
    return;
  }
  session(false);
  const isGd = mode === "events" || mode === "pnm";
  sessionStorage.setItem("lab.mode", isGd || mode === "allTracks" ? "r2" : mode);
  const apps = read();
  if (isGd) {
    const code = trackCodes[mode];
    let application = apps.find(app => app.subdomain_code === code);
    if (!application) {
      application = entry(domainCodes.management, code);
      write([...apps, application]);
    }
    startScenario("/round-2/management?applicationId=" + application.id);
    return;
  }
  if (mode === "r2") {
    startScenario("/round-2");
    return;
  }
  if (mode === "allTracks" || mode === "r2Locked") {
    for (const domain of CHIPS) {
      for (const sub of domain.subs) {
        const code = trackCodes[sub.id];
        if (!apps.some(app => app.subdomain_code === code)) apps.push(entry(domainCodes[domain.id], code));
      }
    }
    write(apps);
    startScenario("/round-2");
    return;
  }
  if (["r1", "pending", "passed", "failed"].includes(mode)) {
    if (!apps.length) apps.push(entry(domainCodes.tech, trackCodes.web));
    write(apps);
    startScenario("/rounds?application=" + apps[0].id);
  } else startScenario("/enroll");
}

export async function request<T>(
  path: string,
  method = "GET",
  data?: object,
  token?: string,
): Promise<T> {
  const mode = sessionStorage.getItem("lab.mode") ?? "open";
  const open = mode === "open";
  const active = mode === "r1" ? 1 : mode === "r2" || mode === "r2Locked" ? 2 : 0;
  const results = ["passed", "failed", "pending"].includes(mode);
  const config: Config = {
    current_cycle: 2027,
    ongoing_cycle: 2027,
    flags: { enrollment_open: open, domain_selection_enabled: open },
    domains:
      mode === "preview"
        ? []
        : CHIPS.map((d) => ({
            code: domainCodes[d.id],
            name: d.name,
            desc: d.name,
            subdomains: d.subs.map((s) => ({ code: trackCodes[s.id], name: s.name, desc: s.about })),
          })),
    active_round: active ? { number: active, status: "active" } : null,
  };
  if (path === "config") return config as T;
  if (path === "rounds/" + active + "/status") return { status: "active" } as T;
  if (!token || !getSession()) throw new PortalError(401, "Sign in again.");
  const apps = read();
  if (path === "applications" && method === "GET") return apps as T;
  if (path === "dashboard")
    return {
      applications: apps.map((a) => ({
        ...a,
        rounds: Array.from({ length: results ? 2 : active }, (_, i) => {
          const number = i + 1;
          const attempt = a.attempts[number];
          const live = number === active;
          return {
            number,
            status: live ? "active" : "closed",
            state: active === 2 && isLocked(a) ? (live ? "locked" : a.subdomain_code === "CC" ? "awaiting_result" : "disqualified")
              : live ? (attempt ? "in_progress" : "available")
              : active === 2 ? "qualified" : "completed",
            result: !live && active === 2 && isLocked(a) && a.subdomain_code !== "CC"
              ? { status: "disqualified", score: 4 } : null,
            started_at: attempt?.started_at,
            expires_at: attempt?.expires_at,
          };
        }),
      })),
    } as T;
  if (method !== "GET" && sessionStorage.getItem("lab.fail")) {
    sessionStorage.removeItem("lab.fail");
    throw new PortalError(503, "Simulated save failure. Try again.");
  }
  if (path === "applications" && method === "POST" && open) {
    const { domain, subdomain } = data as { domain: string; subdomain: string };
    if (
      apps.some((a) => a.subdomain_code === subdomain) ||
      new Set([...apps.map((a) => a.domain_code), domain]).size > MAX_DOMAINS
    )
      throw new PortalError(409, "Duplicate or over the domain limit.");
    const added = entry(domain, subdomain);
    write([...apps, added]);
    return added as T;
  }
  const [, id, , n, action] = path.split("/");
  const app = apps.find((a) => a.id === id);
  if (!app) throw new PortalError(404, "Application not found.");
  if (method === "DELETE" && open && !Object.keys(app.attempts).length) {
    write(apps.filter((a) => a !== app));
    return undefined as T;
  }
  if (action === "result")
    return {
      published: results && mode !== "pending",
      result: !results || mode === "pending" ? null : mode === "failed" ? { status: "disqualified", score: 32 } : { status: "qualified", score: 90 },
    } as T;
  const answers = (app.answers[n] ??= {});
  if (action === "responses")
    return Object.entries(answers).map(([question_id, response]) => ({ question_id, response, ...app.timestamps?.[n + question_id] })) as T;
  if (!active || Number(n) !== active) throw new PortalError(409, "Round closed.");
  if (active === 2 && isLocked(app)) throw new PortalError(403, "previous round not qualified");
  if (action === "attempt") {
    if (app.attempts[n] && active === 1) throw new PortalError(409, "Attempt already started.");
    const bank = questions[subdomainCodeToTrackId(app.subdomain_code) as keyof typeof questions];
    const timed = active === 1;
    const domain = domainCodeToId(app.domain_code);
    const brief = domain === "tech" ? "Submit your GitHub repository with setup instructions."
      : domain === "design" ? "Submit a public Figma link to your work."
      : "Prepare for a group discussion. Calendly is live. Stop before confirming a booking during QA.";
    const practice = timed && sessionStorage.getItem("lab.written");
    const prompts = practice
      ? [{ prompt: "Describe a project you enjoyed working on.", options: undefined, timed: true as const, time_seconds: 15 }]
      : timed ? bank : [{
          prompt: app.subdomain_code === "CC" ? "What is your HackerRank username?" : app.subdomain_code + ": " + brief,
          options: undefined, timed: false as const, time_seconds: null,
        }];
    // Like the backend: the deadline is the sum of the timed questions' seconds.
    const budget = prompts.reduce((sum, q) => sum + (q.timed ? q.time_seconds : 0), 0) * 1000;
    app.attempts[n] ??= {
      started_at: new Date().toISOString(),
      expires_at: budget
        ? new Date(Date.now() + (sessionStorage.getItem("lab.short") ? 5000 : budget)).toISOString()
        : null,
      questions: Object.fromEntries(
        prompts.map((q, i) => [
          "q" + i,
          {
            question: q.prompt,
            type: q.options ? "mcq" : "subjective",
            options: q.options,
            timed: q.timed,
            time_seconds: q.timed ? q.time_seconds : null,
          },
        ]),
      ),
    };
    write(apps);
    return app.attempts[n] as T;
  }
  if (action === "respond" && app.attempts[n]) {
    const { question_id, response } = data as { question_id: string; response: string };
    const end = app.attempts[n].expires_at;
    // Match the student API's default network grace period for timed submissions.
    if (end && app.attempts[n].questions[question_id]?.timed && Date.now() > Date.parse(end) + 15_000)
      throw new PortalError(409, "Time expired.");
    if (answers[question_id] && (active === 1 || method !== "PUT"))
      throw new PortalError(409, "Already answered.");
    if (method === "PUT" && !answers[question_id]) throw new PortalError(404, "Response not found.");
    const timestamps = (app.timestamps ??= {});
    const now = new Date().toISOString();
    const stamp = timestamps[n + question_id] = {
      created_at: timestamps[n + question_id]?.created_at ?? now, last_modified_at: now,
    };
    answers[question_id] = response;
    write(apps);
    return { id: question_id, response, ...stamp } as T;
  }
  throw new PortalError(400, "Unknown test action.");
}
