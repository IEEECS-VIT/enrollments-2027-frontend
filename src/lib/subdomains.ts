import {
  ApiError,
  createApplication,
  deleteApplication,
  getApplications,
  getDashboard,
  getPortalConfig,
} from "@/lib/api";
import { resolveAuthSession } from "@/lib/auth";
import type {
  ApplicationOut,
  ConfigFlags,
  ConfigResponse,
  DashboardApplication,
  DomainConfig,
  SubdomainConfig,
} from "@/types/api";

export const MAX_DOMAINS = 2;

export interface ChipSubdomain {
  id: string;
  slug: string;
  name: string;
  about: string;
  tools: string;
}

export interface ChipDomain {
  id: string;
  slug: string;
  name: string;
  ink: string;
  desc: string;
  subs: readonly ChipSubdomain[];
}

// Fallback metadata & UI styling (ink colors, tools copy, board slots).
export const CHIPS: readonly ChipDomain[] = [
  {
    id: "tech",
    slug: "tech",
    name: "Tech",
    ink: "#5B3DF5",
    desc: "",
    subs: [
      { id: "web", slug: "web", name: "Web", about: "Build the sites and portals the chapter runs on.", tools: "React, Next.js, APIs" },
      { id: "aiml", slug: "aiml", name: "AI / ML", about: "Train models and turn data into working features.", tools: "Python, PyTorch, datasets" },
      { id: "cc", slug: "cc", name: "CC", about: "Competitive coding: solve, set and discuss problems.", tools: "C++, DSA, contests" },
      { id: "app", slug: "app", name: "App", about: "Ship mobile apps people keep on their phones.", tools: "Flutter, React Native, Kotlin" },
    ],
  },
  {
    id: "management",
    slug: "management",
    name: "Management",
    ink: "#FF5A1F",
    desc: "",
    subs: [
      { id: "pnm", slug: "pnm", name: "PnM", about: "Publicity and media: bring people to what we build.", tools: "Content, social, outreach" },
      { id: "events", slug: "events", name: "Events", about: "Run workshops and hackathons from idea to wrap-up.", tools: "Planning, logistics, hosting" },
    ],
  },
  {
    id: "design",
    slug: "design",
    name: "Design",
    ink: "#F0388F",
    desc: "",
    subs: [
      { id: "uiux", slug: "uiux", name: "UI / UX", about: "Shape how our products look and behave.", tools: "Figma, prototyping" },
      { id: "video", slug: "video", name: "Video editing", about: "Cut reels, teasers and event films.", tools: "Premiere, After Effects, CapCut" },
    ],
  },
];

const DOMAIN_SLUGS: Record<string, string> = {
  tech: "tech",
  technology: "tech",
  management: "management",
  mgmt: "management",
  design: "design",
};

const SUBDOMAIN_SLUGS: Record<string, string> = {
  web: "web",
  aiml: "aiml",
  ai_ml: "aiml",
  "ai-ml": "aiml",
  "ai/ml": "aiml",
  cc: "cc",
  app: "app",
  pnm: "pnm",
  events: "events",
  uiux: "uiux",
  ui_ux: "uiux",
  "ui-ux": "uiux",
  "ui/ux": "uiux",
  video: "video",
  video_editing: "video",
  "video-editing": "video",
};

const FALLBACK_INKS: Record<string, string> = {
  tech: "#5B3DF5",
  management: "#FF5A1F",
  design: "#F0388F",
};

export function normalizeDomainSlug(codeOrName: string): string {
  const key = codeOrName.trim().toLowerCase();
  return DOMAIN_SLUGS[key] ?? key;
}

export function normalizeSubdomainSlug(codeOrName: string): string {
  const key = codeOrName.trim().toLowerCase().replace(/\s+/g, "_");
  return SUBDOMAIN_SLUGS[key] ?? key;
}

function mapBackendDomains(domains: DomainConfig[]): ChipDomain[] {
  return domains.map((dom: DomainConfig) => {
    const slug = normalizeDomainSlug(dom.code);
    const fallbackDom = CHIPS.find((c) => c.slug === slug);
    return {
      id: dom.code,
      slug,
      name: dom.name || fallbackDom?.name || dom.code,
      ink: fallbackDom?.ink ?? FALLBACK_INKS[slug] ?? "#111111",
      desc: dom.desc,
      subs: dom.subdomains.map((sub: SubdomainConfig) => {
        const subSlug = normalizeSubdomainSlug(sub.code);
        const fallbackSub = fallbackDom?.subs.find((s) => s.slug === subSlug);
        return {
          id: sub.code,
          slug: subSlug,
          name: sub.name || fallbackSub?.name || sub.code,
          about: sub.desc || fallbackSub?.about || "",
          tools: fallbackSub?.tools ?? "",
        };
      }),
    };
  });
}

export function findChipDomain(
  domains: readonly ChipDomain[],
  query?: string | null,
): ChipDomain | undefined {
  if (!query) return undefined;
  const normalized = normalizeDomainSlug(query);
  return domains.find(
    (d) =>
      d.id === query ||
      d.id.toLowerCase() === query.toLowerCase() ||
      d.slug === normalized,
  );
}

/** Picks are stored as "domain_code:subdomain_code". */
export const domainsOf = (picks: readonly string[]) => [
  ...new Set(picks.map((p) => p.split(":")[0])),
];

// ── Config Store (GET /config) ─────────────────────────────────────────
export interface ConfigSnapshot {
  loaded: boolean;
  loading: boolean;
  error: string | null;
  currentCycle: number;
  flags: ConfigFlags;
  domains: readonly ChipDomain[];
  activeRoundNumber: number | null;
}

const DEFAULT_CONFIG: ConfigSnapshot = {
  loaded: false,
  loading: false,
  error: null,
  currentCycle: 2027,
  flags: { enrollment_open: true, domain_selection_enabled: true },
  domains: CHIPS,
  activeRoundNumber: null,
};

let configState: ConfigSnapshot = DEFAULT_CONFIG;
let configPromise: Promise<ConfigSnapshot> | null = null;
const configListeners = new Set<() => void>();

function emitConfig() {
  configListeners.forEach((fn) => fn());
}

export async function refreshPortalConfig(force = false): Promise<ConfigSnapshot> {
  if (configPromise && !force) return configPromise;

  configState = { ...configState, loading: true, error: null };
  emitConfig();

  const run = async (): Promise<ConfigSnapshot> => {
    try {
      const res: ConfigResponse = await getPortalConfig();
      const mapped = res.domains.length > 0 ? mapBackendDomains(res.domains) : CHIPS;
      configState = {
        loaded: true,
        loading: false,
        error: null,
        currentCycle: res.current_cycle ?? 2027,
        flags: res.flags,
        domains: mapped,
        activeRoundNumber: res.active_round?.number ?? null,
      };
    } catch (err) {
      configState = {
        ...configState,
        loaded: true,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load portal configuration.",
      };
    } finally {
      configPromise = null;
      emitConfig();
    }
    return configState;
  };

  configPromise = run();
  return configPromise;
}

export const configStore = {
  subscribe(fn: () => void) {
    configListeners.add(fn);
    return () => void configListeners.delete(fn);
  },
  get(): ConfigSnapshot {
    return configState;
  },
  server: () => DEFAULT_CONFIG,
};

// ── Applications & Picks Store (GET/POST/DELETE /application + GET /dashboard) ──
export type PicksAuthStatus =
  | "loading"
  | "signed_out"
  | "not_listed"
  | "registration_required"
  | "registered";

export interface PicksSnapshot {
  picks: string[];
  applications: ApplicationOut[];
  dashboard: DashboardApplication[];
  authStatus: PicksAuthStatus;
  loading: boolean;
  mutatingKey: string | null;
  error: string | null;
}

const EMPTY_PICKS: string[] = [];
const INITIAL_PICKS_STATE: PicksSnapshot = {
  picks: EMPTY_PICKS,
  applications: [],
  dashboard: [],
  authStatus: "loading",
  loading: false,
  mutatingKey: null,
  error: null,
};

let picksState: PicksSnapshot = INITIAL_PICKS_STATE;
const picksListeners = new Set<() => void>();

function emitPicks() {
  picksListeners.forEach((fn) => fn());
}

function toPickKeys(apps: readonly ApplicationOut[], cycle: number): string[] {
  const current = apps.filter((app) => app.cycle === cycle);
  return current.map((app) => `${app.domain_code}:${app.subdomain_code}`);
}

export async function refreshApplications(): Promise<PicksSnapshot> {
  picksState = { ...picksState, loading: true, error: null };
  emitPicks();

  try {
    const [cfg, session] = await Promise.all([
      configState.loaded ? Promise.resolve(configState) : refreshPortalConfig(),
      resolveAuthSession(),
    ]);

    if (session.status !== "registered") {
      picksState = {
        picks: EMPTY_PICKS,
        applications: [],
        dashboard: [],
        authStatus: session.status,
        loading: false,
        mutatingKey: null,
        error: session.status === "not_listed" ? (session.reason ?? null) : null,
      };
      emitPicks();
      return picksState;
    }

    const [apps, dash] = await Promise.all([getApplications(), getDashboard()]);
    picksState = {
      picks: toPickKeys(apps, cfg.currentCycle),
      applications: apps,
      dashboard: dash.applications,
      authStatus: "registered",
      loading: false,
      mutatingKey: null,
      error: null,
    };
  } catch (err) {
    picksState = {
      ...picksState,
      loading: false,
      mutatingKey: null,
      error:
        err instanceof ApiError
          ? (err.detail ?? err.message)
          : err instanceof Error
            ? err.message
            : "Could not load applications.",
    };
  }

  emitPicks();
  return picksState;
}

export async function addApplicationPick(
  domainCode: string,
  subdomainCode: string,
): Promise<ApplicationOut> {
  const key = `${domainCode}:${subdomainCode}`;
  picksState = { ...picksState, mutatingKey: key, error: null };
  emitPicks();

  try {
    const created = await createApplication(domainCode, subdomainCode);
    const nextApps = [...picksState.applications, created];
    const cycle = configState.currentCycle;
    let nextDash = picksState.dashboard;
    try {
      const dash = await getDashboard();
      nextDash = dash.applications;
    } catch {
      // Non-fatal: picks already updated from POST /application.
    }
    picksState = {
      ...picksState,
      applications: nextApps,
      dashboard: nextDash,
      picks: toPickKeys(nextApps, cycle),
      mutatingKey: null,
      error: null,
    };
    emitPicks();
    return created;
  } catch (err) {
    picksState = {
      ...picksState,
      mutatingKey: null,
      error: formatApplicationError(err),
    };
    emitPicks();
    throw err;
  }
}

export async function removeApplicationPick(applicationId: string): Promise<void> {
  const target = picksState.applications.find((a) => a.id === applicationId);
  const key = target ? `${target.domain_code}:${target.subdomain_code}` : applicationId;
  picksState = { ...picksState, mutatingKey: key, error: null };
  emitPicks();

  try {
    await deleteApplication(applicationId);
    const nextApps = picksState.applications.filter((a) => a.id !== applicationId);
    const nextDash = picksState.dashboard.filter((a) => a.id !== applicationId);
    picksState = {
      ...picksState,
      applications: nextApps,
      dashboard: nextDash,
      picks: toPickKeys(nextApps, configState.currentCycle),
      mutatingKey: null,
      error: null,
    };
    emitPicks();
  } catch (err) {
    picksState = {
      ...picksState,
      mutatingKey: null,
      error: formatApplicationError(err),
    };
    emitPicks();
    throw err;
  }
}

function formatApplicationError(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.detail) {
      case "domain_limit_exceeded":
        return "You can apply to at most 2 domains.";
      case "application_already_exists":
        return "You have already applied to this subdomain.";
      case "enrollment_closed":
        return "Enrollment is currently closed.";
      case "domain_selection_disabled":
        return "Domain selection is currently disabled.";
      case "application_has_activity":
        return "Cannot remove this subdomain after starting a round.";
      case "application_not_in_progress":
        return "This application is already finalized and cannot be withdrawn.";
      case "registration_required":
        return "Complete your profile on the login page before enrolling.";
      case "not_listed":
        return "Your Google account is not on the enrollment list.";
      case "missing_token":
      case "invalid_token":
        return "Please sign in with Google to save your picks.";
      default:
        return err.detail ?? err.message;
    }
  }
  return err instanceof Error ? err.message : "Could not update your application.";
}

export const picksStateStore = {
  subscribe(fn: () => void) {
    picksListeners.add(fn);
    return () => void picksListeners.delete(fn);
  },
  get(): PicksSnapshot {
    return picksState;
  },
  server: () => INITIAL_PICKS_STATE,
};

export const picksStore = {
  subscribe(fn: () => void) {
    picksListeners.add(fn);
    return () => void picksListeners.delete(fn);
  },
  get(): string[] {
    return picksState.picks;
  },
  server: () => EMPTY_PICKS,
};
