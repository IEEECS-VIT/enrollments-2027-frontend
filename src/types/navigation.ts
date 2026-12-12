export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export interface StageDimensions {
  width: number;
  height: number;
  cropTop: number;
  croppedHeight: number;
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PercentageRect {
  left: string;
  top: string;
  width: string;
  height: string;
}

export interface FolderHotspot {
  id: string;
  label: string;
  href: string;
  ariaLabel: string;
  bounds: PercentageRect;
  variant: "tab" | "cta";
}

export interface CabinetFolder {
  id: string;
  label: string;
  href: string;
  /** Horizontal start of the tab, in folder SVG units (0–1000). */
  tabX: number;
  title: string;
  blurb: string;
}
