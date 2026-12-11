import type { FolderHotspot, NavItem, StageDimensions } from "@/types/navigation";
import { toStagePercentages } from "@/utils/geometry";

const ASSET_BASE_PATH = process.env.NEXT_PUBLIC_LANDING_ASSETS_PATH ?? "/landingPage";

export const ROUTES = {
  HOME: "/",
  ABOUT: "/about",
  DOMAINS: "/domains",
  ENROLL: "/enroll",
  CONTACT: "/contact",
  EVENTS: "/events",
} as const;

export const ASSETS = {
  LANDING_HERO: `${ASSET_BASE_PATH}/image 1.svg`,
  BRAND_WORDMARK: `${ASSET_BASE_PATH}/IEEE-CS VIT VELLORE.svg`,
  SITE_ICON: "/apple-icon.png",
  APPLE_ICON: "/apple-icon.png",
} as const;

export const SITE_META = {
  TITLE: "IEEE CS VIT Enrollments 2027",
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

export const FOLDER_HOTSPOTS: readonly FolderHotspot[] = [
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
    href: ROUTES.ABOUT,
    ariaLabel: "Learn more about IEEE-CS VIT Vellore",
    variant: "cta",
    bounds: toStagePercentages(
      { x: 745, y: 825, width: 305, height: 83 },
      HERO_STAGE_DIMENSIONS
    ),
  },
];
