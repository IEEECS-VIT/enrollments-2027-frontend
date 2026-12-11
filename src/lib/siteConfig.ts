import type {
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
  CONTACT: "/contact",
  EVENTS: "/events",
  LOGIN: "/login",
} as const;

export const ASSETS = {
  LANDING_HERO: `${LANDING_ASSET_BASE}/image 1.svg`,
  LOGIN_HERO: `${LOGIN_ASSET_BASE}/login.svg`,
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
  { id: "enroll", label: "ENROLL", href: ROUTES.ENROLL },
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
      { x: 605, y: 140, width: 205, height: 46 },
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
      { x: 618, y: 193, width: 207, height: 46 },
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
      { x: 618, y: 248, width: 207, height: 46 },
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
      { x: 625, y: 302, width: 213, height: 46 },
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
      { x: 655, y: 358, width: 210, height: 46 },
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
      { x: 395, y: 403, width: 225, height: 57 },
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
      { x: 745, y: 825, width: 305, height: 83 },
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
      { x: 395, y: 403, width: 225, height: 57 },
      HERO_STAGE_DIMENSIONS
    ),
  },
];

export const LOGIN_CARD_BOUNDS: PercentageRect = toStagePercentages(
  { x: 679, y: 531, width: 402, height: 381 },
  HERO_STAGE_DIMENSIONS
);
