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

const KEY = "enroll-picks";
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: string[] | null = null;

export const picksStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  get(): string[] {
    if (cache) return cache;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      cache = Array.isArray(saved) ? saved.filter((p) => typeof p === "string") : [];
    } catch {
      cache = [];
    }
    return cache;
  },
  server: () => EMPTY,
  set(next: string[]) {
    cache = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    listeners.forEach((fn) => fn());
  },
};
