import type {
  CabinetFolder,
  FolderHotspot,
  NavItem,
  PercentageRect,
  StageDimensions,
} from "@/types/navigation";
import { toStagePercentages } from "@/utils/geometry";

const LANDING_ASSET_BASE =
  process.env.NEXT_PUBLIC_LANDING_ASSETS_PATH ?? "/landingPage";
const LOGIN_ASSET_BASE =
  process.env.NEXT_PUBLIC_LOGIN_ASSETS_PATH ?? "/login";

export const ROUTES = {
  HOME: "/",
  ABOUT: "/about",
  DOMAINS: "/domains",
  ENROLL: "/enroll",
  ROUND2: "/round-2",
  ROUND2_TECH: "/round-2/tech",
  ROUND2_DESIGN: "/round-2/design",
  ROUND2_PNM: "/round-2/pnm",
  CONTACT: "/contact",
  EVENTS: "/events",
  LOGIN: "/login",
} as const;

export const ASSETS = {
  LANDING_HERO: `${LANDING_ASSET_BASE}/image 1.svg`,
  LOGIN_HERO: `${LOGIN_ASSET_BASE}/login.svg`,
  BRAND_LOGO: `${LANDING_ASSET_BASE}/logo.png`,
  BRAND_WORDMARK: `${LANDING_ASSET_BASE}/IEEE-CS VIT VELLORE.svg`,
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
  { id: "events", label: "EVENTS", href: ROUTES.EVENTS },
  { id: "enroll", label: "ENROLL", href: ROUTES.ENROLL },
  { id: "round-2", label: "ROUND 2", href: ROUTES.ROUND2 },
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
    blurb: "The IEEE Computer Society student chapter at VIT Vellore, building together since 2018.",
  },
  {
    id: "domains",
    label: "DOMAINS",
    href: ROUTES.DOMAINS,
    tabX: 110,
    title: "Tech · Design · Management",
    blurb: "Three domains, one chapter. Find the one that fits you.",
  },
  {
    id: "events",
    label: "EVENTS",
    href: ROUTES.EVENTS,
    tabX: 600,
    title: "What we run",
    blurb: "Workshops, hackathons and talks all through the year.",
  },
  {
    id: "enroll",
    label: "ENROLL",
    href: ROUTES.ENROLL,
    tabX: 160,
    title: "Enrollments 2027",
    blurb: "Pick your domains and send in your application.",
  },
  {
    id: "contact",
    label: "CONTACT",
    href: ROUTES.CONTACT,
    tabX: 560,
    title: "Get in touch",
    blurb: "Questions about enrollments? Reach the IEEE-CS VIT team.",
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

export interface DomainInfo {
  id: string;
  label: string;
  tagline: string;
  description: string;
  areas: readonly string[];
}

export const DOMAINS: readonly DomainInfo[] = [
  {
    id: "tech",
    label: "TECH",
    tagline: "Build what others use.",
    description:
      "Web, AI/ML, competitive coding and app work. Ship real projects and take part in hackathons.",
    areas: ["Web", "AI / ML", "CC", "App"],
  },
  {
    id: "management",
    label: "MANAGEMENT",
    tagline: "Run the show.",
    description:
      "Plan and run our events, and bring people to them through publicity and media.",
    areas: ["PnM", "Events"],
  },
  {
    id: "design",
    label: "DESIGN",
    tagline: "Make it look and feel right.",
    description:
      "Design how our products work and cut the videos that show them off.",
    areas: ["UI / UX", "Video editing"],
  },
];
