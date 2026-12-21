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
    { id: "pnm", name: "PnM", about: "Publicity and media: bring people to what we build.", tools: "Content, social, outreach" },
    { id: "events", name: "Events", about: "Run workshops and hackathons from idea to wrap-up.", tools: "Planning, logistics, hosting" },
  ] },
  { id: "design", name: "Design", ink: "#F0388F", subs: [
    { id: "uiux", name: "UI/UX", about: "Shape how our products look and behave.", tools: "Figma, prototyping" },
    { id: "video", name: "Video Editing", about: "Cut reels, teasers and event films.", tools: "Premiere, After Effects, CapCut" },
  ] },
] as const;


export type DiscInfo = {
  id: string; name: string; ink: string; style: typeof CHIPS[number]["id"];
  subs: readonly {id: string; name: string; about: string; tools: string}[];
};

export function catalogue(config?: Config): DiscInfo[] {
  const domains = config?.domains.filter(d => d.subdomains.length);
  if (!domains?.length) return CHIPS.map(d => ({ ...d, style: d.id }));
  return domains.map((d, i) => {
    const theme = CHIPS.find(c => c.id === d.code.toLowerCase() || c.name.toLowerCase() === d.name.toLowerCase()) ?? CHIPS[i % CHIPS.length];
    return {
      id: d.code, name: d.name, style: theme.id, ink: theme.ink,
      subs: d.subdomains.map(sub => ({
        id: sub.code, name: sub.name, about: sub.desc || d.desc,
        tools: theme.subs.find(item => item.id === sub.code.toLowerCase())?.tools ?? "",
      })),
    };
  });
}
