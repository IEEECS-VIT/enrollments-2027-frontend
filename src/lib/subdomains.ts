import type {
  ConfigResponse,
  DashboardApplication,
  DashboardResponse,
  DomainConfig,
  SubdomainConfig,
} from "@/lib/api";

// Draft copy: each domain lead should confirm their own text.
export const MAX_DOMAINS = 2;

export const CHIPS = [
  { id: "tech", name: "Tech", ink: "#5B3DF5", subs: [
    { id: "web", name: "Web", about: "Build the sites and portals the chapter runs on.", tools: "React, Next.js, APIs" },
    { id: "aiml", name: "AI / ML", about: "Train models and turn data into working features.", tools: "Python, PyTorch, datasets" },
    { id: "cc", name: "CC", about: "Competitive coding: solve, set and discuss problems.", tools: "C++, DSA, contests" },
    { id: "app", name: "App", about: "Ship mobile apps people keep on their phones.", tools: "Flutter, React Native, Kotlin" },
  ] },
  { id: "management", name: "Management", ink: "#FF5A1F", subs: [
    { id: "pnm", name: "PnM", about: "Publicity and media: bring people to what we build.", tools: "Content, social, outreach" },
    { id: "events", name: "Events", about: "Run workshops and hackathons from idea to wrap-up.", tools: "Planning, logistics, hosting" },
  ] },
  { id: "design", name: "Design", ink: "#F0388F", subs: [
    { id: "uiux", name: "UI / UX", about: "Shape how our products look and behave.", tools: "Figma, prototyping" },
    { id: "video", name: "Video editing", about: "Cut reels, teasers and event films.", tools: "Premiere, After Effects, CapCut" },
  ] },
] as const;

/** Picks are stored as "domain:sub". */
export const domainsOf = (picks: readonly string[]) => [...new Set(picks.map((p) => p.split(":")[0]))];

const DOMAIN_ALIASES: Record<string, readonly string[]> = {
  tech: ["tech", "technology"],
  management: ["management", "mgmt"],
  design: ["design"],
};

const SUBDOMAIN_ALIASES: Record<string, readonly string[]> = {
  web: ["web", "webdev", "webdevelopment"],
  aiml: ["aiml", "ai", "ml"],
  cc: ["cc", "competitivecoding"],
  app: ["app", "appdev", "mobile"],
  pnm: ["pnm", "publicityandmedia"],
  events: ["events", "event"],
  uiux: ["uiux", "ui"],
  video: ["video", "videoediting"],
};

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function matchesChipDomain(codeOrName: string, chipDomainId: string): boolean {
  const n = norm(codeOrName);
  const aliases = DOMAIN_ALIASES[chipDomainId] ?? [chipDomainId];
  return aliases.includes(n);
}

export function matchesChipSubdomain(codeOrName: string, chipSubId: string): boolean {
  const n = norm(codeOrName);
  const aliases = SUBDOMAIN_ALIASES[chipSubId] ?? [chipSubId];
  return aliases.includes(n);
}

export function findConfigDomain(config: ConfigResponse | null, chipDomainId: string): DomainConfig | undefined {
  return config?.domains.find(
    (d) => matchesChipDomain(d.code, chipDomainId) || matchesChipDomain(d.name, chipDomainId),
  );
}

export function findConfigSubdomain(
  domain: DomainConfig | undefined,
  chipSubId: string,
): SubdomainConfig | undefined {
  return domain?.subdomains.find(
    (s) => matchesChipSubdomain(s.code, chipSubId) || matchesChipSubdomain(s.name, chipSubId),
  );
}

export function resolveCatalogCodes(
  config: ConfigResponse | null,
  chipDomainId: string,
  chipSubId: string,
): { domain: string; subdomain: string } {
  const cfgDomain = findConfigDomain(config, chipDomainId);
  const cfgSub = findConfigSubdomain(cfgDomain, chipSubId);
  return {
    domain: cfgDomain?.code ?? chipDomainId.toUpperCase(),
    subdomain: cfgSub?.code ?? chipSubId.toUpperCase(),
  };
}

export function currentCycleApplications(
  dashboard: DashboardResponse | null,
  config: ConfigResponse | null,
): DashboardApplication[] {
  if (!dashboard) return [];
  const cycle = config?.current_cycle;
  return cycle == null
    ? dashboard.applications
    : dashboard.applications.filter((app) => app.cycle === cycle);
}
