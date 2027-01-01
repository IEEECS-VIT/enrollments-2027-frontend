import type { Config } from "./portal";
// Draft copy: each domain lead should confirm their own text.
export const MAX_DOMAINS = 2;

export const CHIPS = [
  { id: "tech", name: "Tech", ink: "#5B3DF5", subs: [
    { id: "web", name: "Web", about: "Build the sites and portals the chapter runs on.", tools: "React, Next.js, APIs" },
    { id: "aiml", name: "AI/ML", about: "Train models and turn data into working features.", tools: "Python, PyTorch, datasets" },
    { id: "cc", name: "CC", about: "Competitive coding: solve, set and discuss problems.", tools: "C++, DSA, contests" },
    { id: "app", name: "App", about: "Ship mobile apps people keep on their phones.", tools: "Flutter, React Native, Kotlin" },
  ] },
  { id: "management", name: "Management", ink: "#FF5A1F", subs: [
    { id: "pnm", name: "PnM", about: "Publicity and Marketing: plan campaigns and get people to our events.", tools: "Content, social, outreach" },
    { id: "events", name: "Events", about: "Run workshops and hackathons from idea to wrap-up.", tools: "Planning, logistics, hosting" },
  ] },
  { id: "design", name: "Design", ink: "#F0388F", subs: [
    { id: "uiux", name: "UI/UX", about: "Shape how our products look and behave.", tools: "Figma, prototyping" },
    { id: "video", name: "Video Editing", about: "Cut reels, teasers and event films.", tools: "Premiere, After Effects, CapCut" },
  ] },
] as const;


export type DiscInfo = {
  id: string; name: string; ink: string; style: typeof CHIPS[number]["id"];
  subs: readonly {id: string; name: string; about: string; tools: string; previewOnly?: boolean}[];
};

export function domainCodeToId(code: string): string {
  const norm = code.toLowerCase();
  if (norm === "dsgn") return "design";
  if (norm === "mgmt") return "management";
  return norm;
}

export function subdomainCodeToTrackId(code: string): string {
  const norm = code.toUpperCase();
  if (norm === "WEB") return "web";
  if (norm === "AIML" || norm === "AI/ML" || norm === "AI_ML") return "aiml";
  if (norm === "CC") return "cc";
  if (norm === "APP") return "app";
  if (norm === "UIUX" || norm === "UI/UX" || norm === "UI_UX") return "uiux";
  if (norm === "VID" || norm === "VIDEO" || norm === "VIDEO_EDITING" || norm === "VIDEOEDITING") return "video";
  if (norm === "PNM") return "pnm";
  if (norm === "EVNT" || norm === "EVENTS") return "events";
  return norm.toLowerCase();
}

export function catalogue(config?: Config): DiscInfo[] {
  const domains = config?.domains.filter(d => d.subdomains.length);
  if (!domains?.length) return CHIPS.map(d => ({ ...d, style: d.id }));
  // Keep the design's order and copy. Only published tracks get live application IDs.
  const remaining = new Set(domains);
  const discs: DiscInfo[] = [];
  for (const chip of CHIPS) {
    const domain = domains.find(d => domainCodeToId(d.code) === chip.id);
    if (!domain) continue;
    remaining.delete(domain);
    const extra = new Set(domain.subdomains);
    const subs: DiscInfo["subs"][number][] = chip.subs.map(track => {
      const live = domain.subdomains.find(s => subdomainCodeToTrackId(s.code) === track.id);
      if (!live) return { ...track, previewOnly: true };
      extra.delete(live);
      return { ...track, id: live.code };
    });
    for (const sub of extra) {
      subs.push({ id: sub.code, name: sub.name, about: sub.desc || domain.desc, tools: "" });
    }
    discs.push({ ...chip, id: domain.code, style: chip.id, subs });
  }
  for (const domain of remaining) {
    const theme = CHIPS[discs.length % CHIPS.length];
    discs.push({
      id: domain.code, name: domain.name, style: theme.id, ink: theme.ink,
      subs: domain.subdomains.map(s => ({ id: s.code, name: s.name, about: s.desc || domain.desc, tools: "" })),
    });
  }
  return discs;
}
