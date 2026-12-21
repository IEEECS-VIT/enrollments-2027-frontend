import type {
  CabinetFolder,
  FolderHotspot,
  NavItem,
  PercentageRect,
  StageDimensions,
} from "@/types/navigation";
import { toStagePercentages } from "@/utils/geometry";
import { CHIPS } from "@/lib/subdomains";

type DomainId = (typeof CHIPS)[number]["id"];
type SubdomainId = (typeof CHIPS)[number]["subs"][number]["id"];

const LANDING_ASSET_BASE =
  process.env.NEXT_PUBLIC_LANDING_ASSETS_PATH ?? "/landingPage";
const LOGIN_ASSET_BASE =
  process.env.NEXT_PUBLIC_LOGIN_ASSETS_PATH ?? "/login";

export const DISCORD_URL = "https://discord.gg/9sYDxSfYc";

export const ROUTES = {
  HOME: "/",
  ABOUT: "/about",
  DOMAINS: "/domains",
  ENROLL: "/enroll",
  ROUND2: "/round-2",
  ROUND2_TECH: "/round-2/tech",
  ROUND2_DESIGN: "/round-2/design",
  ROUND2_MANAGEMENT: "/round-2/management",
  ROUND2_PNM: "/round-2/pnm",
  PROFILE: "/profile",
  CONTACT: "/contact",
  EVENTS: "/events",
  LOGIN: "/login",
} as const;

export const ASSETS = {
  LANDING_HERO: `${LANDING_ASSET_BASE}/image 1.svg`,
  LOGIN_HERO: `${LOGIN_ASSET_BASE}/login.svg`,
  BRAND_LOGO: "/landingPage/ieee-computer-society.png",
  SITE_ICON: "/apple-icon.png",
  APPLE_ICON: "/apple-icon.png",
} as const;

export const SITE_META = {
  TITLE: "IEEE CS VIT Enrollments 2027",
  LOGIN_TITLE: "Login | IEEE CS VIT Enrollments 2027",
  DESCRIPTION:
    "Official society enrollment platform for IEEE Computer Society, VIT Vellore.",
  BRAND_NAME: "IEEE-CS VIT Vellore",
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "home", label: "HOME", href: ROUTES.HOME },
  { id: "about", label: "ABOUT", href: ROUTES.ABOUT },
  { id: "domains", label: "DOMAINS", href: ROUTES.DOMAINS },
  { id: "enroll", label: "ENROLL", href: ROUTES.ENROLL },
  { id: "events", label: "EVENTS", href: ROUTES.EVENTS },
  { id: "contact", label: "CONTACT", href: ROUTES.CONTACT },
];

export const HERO_STAGE_DIMENSIONS: StageDimensions = {
  width: 1448,
  height: 1086,
  cropTop: 105,
  croppedHeight: 981,
};

const SHARED_UPPER_TABS: readonly FolderHotspot[] = [
  {
    id: "tab-contact",
    label: "CONTACT",
    href: ROUTES.CONTACT,
    ariaLabel: "Open Contact section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 657, y: 152, width: 101, height: 27 },
      HERO_STAGE_DIMENSIONS
    ),
  },
  {
    id: "tab-enroll",
    label: "ENROLL",
    href: ROUTES.ENROLL,
    ariaLabel: "Open Enroll section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 676, y: 206, width: 88, height: 27 },
      HERO_STAGE_DIMENSIONS
    ),
  },
  {
    id: "tab-events",
    label: "EVENTS",
    href: ROUTES.EVENTS,
    ariaLabel: "Open Events section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 670, y: 260, width: 89, height: 27 },
      HERO_STAGE_DIMENSIONS
    ),
  },
  {
    id: "tab-domains",
    label: "DOMAINS",
    href: ROUTES.DOMAINS,
    ariaLabel: "Open Domains section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 676, y: 315, width: 105, height: 28 },
      HERO_STAGE_DIMENSIONS
    ),
  },
  {
    id: "tab-about",
    label: "ABOUT",
    href: ROUTES.ABOUT,
    ariaLabel: "Open About section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 708, y: 371, width: 85, height: 30 },
      HERO_STAGE_DIMENSIONS
    ),
  },
];

export const FOLDER_HOTSPOTS: readonly FolderHotspot[] = [
  ...SHARED_UPPER_TABS,
  {
    id: "tab-home",
    label: "HOME",
    href: ROUTES.HOME,
    ariaLabel: "Home section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 474, y: 420, width: 78, height: 33 },
      HERO_STAGE_DIMENSIONS
    ),
  },
  {
    id: "card-cta",
    label: "Explore IEEE-CS VIT Vellore",
    href: ROUTES.LOGIN,
    ariaLabel: "Continue to enrollment login",
    variant: "cta",
    bounds: toStagePercentages(
      { x: 745, y: 825, width: 305, height: 86 },
      HERO_STAGE_DIMENSIONS
    ),
  },
];

export const LOGIN_HOTSPOTS: readonly FolderHotspot[] = [
  ...SHARED_UPPER_TABS,
  {
    id: "tab-login",
    label: "LOGIN",
    href: ROUTES.LOGIN,
    ariaLabel: "Login section",
    variant: "tab",
    bounds: toStagePercentages(
      { x: 467, y: 418, width: 98, height: 36 },
      HERO_STAGE_DIMENSIONS
    ),
  },
];

export const LOGIN_CARD_BOUNDS: PercentageRect = toStagePercentages(
  { x: 678, y: 530, width: 404, height: 383 },
  HERO_STAGE_DIMENSIONS
);

/** Folders in the landing cabinet, front to back. */
export const CABINET_FOLDERS: readonly CabinetFolder[] = [
  {
    id: "home",
    label: "HOME",
    href: ROUTES.LOGIN,
    tabX: 60,
    title: "IEEE-CS",
    blurb: "A community of coders, designers, builders and innovators.",
  },
  {
    id: "about",
    label: "ABOUT",
    href: ROUTES.ABOUT,
    tabX: 640,
    title: "Who we are",
    blurb: "IEEE Computer Society chapter at VIT Vellore, building since 2012.",
  },
  {
    id: "domains",
    label: "DOMAINS",
    href: ROUTES.DOMAINS,
    tabX: 110,
    title: "Tech · Design · Management",
    blurb: "Three domains. Find the one that fits you.",
  },
  {
    id: "events",
    label: "EVENTS",
    href: ROUTES.EVENTS,
    tabX: 600,
    title: "What we run",
    blurb: "Workshops, hackathons and talks all year.",
  },
  {
    id: "enroll",
    label: "ENROLL",
    href: ROUTES.ENROLL,
    tabX: 160,
    title: "Enrollments 2027",
    blurb: "Pick your domains and apply.",
  },
  {
    id: "contact",
    label: "CONTACT",
    href: ROUTES.CONTACT,
    tabX: 560,
    title: "Get in touch",
    blurb: "Questions? Reach the IEEE-CS VIT team.",
  },
];

export const DOMAINS_ASSETS = {
  FOLDER: "/domains/domains-folder.svg",
} as const;

/** Vihaan's "Desktop - 2" frame: 1440 × 1024, content card at (212, 311). */
export const DOMAINS_STAGE = {
  width: 1440,
  height: 1024,
  card: { x: 212, y: 311, width: 1024, height: 503 },
  tab: { x: 562, y: 112, width: 324, height: 56 },
} as const;

export interface DomainArea {
  id: SubdomainId;
  name: string;
  tagline: string;
  description: string;
}

export interface DomainInfo {
  id: DomainId;
  label: string;
  areas: readonly DomainArea[];
}

/**
 * Disk copy for the Domains page, one entry per subdomain. Names, ids and
 * order come from CHIPS in subdomains.ts, so Domains and Enroll can't drift;
 * a subdomain added there fails type-checking here until it has copy.
 */
const AREA_COPY: Record<SubdomainId, Pick<DomainArea, "tagline" | "description">> = {
  web: { tagline: "Build for the browser.", description: "Create chapter websites and portals, from responsive interfaces to the APIs behind them." },
  aiml: { tagline: "Turn data into working features.", description: "Explore datasets, train models, and evaluate how they perform before using them in projects." },
  cc: { tagline: "Solve it before the clock runs out.", description: "Practise algorithms and data structures in C++, compete in contests, and set and discuss problems with the chapter." },
  app: { tagline: "Build for the small screen.", description: "Prototype and build mobile apps with interfaces designed for touch and everyday use." },
  pnm: { tagline: "Bring people to what we build.", description: "Plan publicity, write outreach copy, and connect with students and partners to promote chapter events." },
  events: { tagline: "Run the show.", description: "Plan workshops and hackathons, coordinate logistics, and host events from setup through wrap-up." },
  uiux: { tagline: "Make it look and feel right.", description: "Map user flows, design interfaces, and test prototypes to improve how chapter products work." },
  video: { tagline: "Tell the story in the edit.", description: "Cut footage into reels, teasers, and event recaps using pacing, sound, and motion graphics." },
};

export const DOMAINS: readonly DomainInfo[] = CHIPS.map((chip) => ({
  id: chip.id,
  label: chip.name.toUpperCase(),
  areas: chip.subs.map((sub) => ({ id: sub.id, name: sub.name, ...AREA_COPY[sub.id] })),
}));
