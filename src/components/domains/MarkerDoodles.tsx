// Hand-drawn marker shapes in a 100x100 box, drawn as thick round strokes so
// they read like a felt-tip. Shared by the Domains backdrop and detail sheet.

export type DoodleKind =
  | "star"
  | "starSolid"
  | "arrow"
  | "loopArrow"
  | "squiggle"
  | "zigzag"
  | "circle"
  | "crown"
  | "bolt"
  | "heart"
  | "eye"
  | "burst"
  | "scribble"
  | "spiral"
  | "smiley"
  | "underline";

const PATHS: Record<DoodleKind, string> = {
  star: "M22 84 L50 12 L76 84 L12 38 L88 40 Z",
  starSolid: "M50 8 L61 37 L92 38 L67 57 L77 89 L50 70 L23 89 L33 57 L8 38 L39 37 Z",
  arrow: "M6 58 C30 50 58 47 88 50 M68 32 L90 50 L68 68",
  loopArrow: "M8 74 C26 24 70 18 62 54 C58 76 34 70 44 48 C54 28 82 32 92 48 M78 34 L92 48 L76 58",
  squiggle: "M4 52 C14 28 24 74 34 50 S54 26 64 50 S84 74 96 48",
  zigzag: "M4 66 L18 34 L32 66 L46 34 L60 66 L74 34 L88 66 L96 48",
  circle: "M54 12 C82 12 96 34 90 58 C84 84 52 94 30 84 C8 74 6 42 22 26 C34 14 52 10 68 16",
  crown: "M12 78 L16 28 L34 54 L50 16 L66 54 L84 28 L88 78 Z",
  bolt: "M60 4 L26 54 L48 54 L36 96 L76 40 L52 40 Z",
  heart: "M50 86 C10 62 6 30 28 22 C40 18 48 28 50 38 C52 28 60 16 74 22 C94 30 90 62 50 86",
  eye: "M6 52 C30 22 70 22 94 52 C70 80 30 80 6 52 Z M38 52 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M28 28 l-6 -12 M50 22 v-14 M72 28 l6 -12",
  burst: "M50 30 V6 M64 36 L82 16 M70 50 H94 M64 64 L82 84 M50 70 V94 M36 64 L18 84 M30 50 H6 M36 36 L18 16",
  scribble:
    "M8 52 C18 18 36 84 48 40 C58 8 74 86 86 44 C94 20 70 26 64 58 C58 88 26 82 32 50 C38 22 16 38 22 66 C28 90 70 90 84 70",
  spiral: "M52 50 C52 44 44 44 44 50 C44 60 58 62 60 50 C62 34 40 30 34 48 C28 68 52 80 68 66 C86 50 74 18 50 18 C24 18 10 44 18 66",
  smiley: "M50 10 C76 10 92 28 90 52 C88 78 66 92 46 90 C22 88 8 70 10 48 C12 26 30 10 50 10 M36 38 v8 M64 38 v8 M30 60 C40 76 62 76 72 58",
  underline: "M6 40 C34 32 66 30 96 32 M14 58 C40 50 70 50 92 52",
};

/** Kinds that look good scattered around the page. */
export const SCATTER_KINDS: DoodleKind[] = [
  "star",
  "starSolid",
  "arrow",
  "loopArrow",
  "squiggle",
  "zigzag",
  "circle",
  "crown",
  "bolt",
  "heart",
  "eye",
  "burst",
  "spiral",
  "smiley",
];

interface MarkerDoodleProps {
  kind: DoodleKind;
  color?: string;
  /** Stroke width in the 100-unit box. */
  weight?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** One marker doodle; solid shapes are filled, the rest are stroked. */
export function MarkerDoodle({ kind, color = "#111111", weight = 7, className, style }: MarkerDoodleProps) {
  const solid = kind === "starSolid" || kind === "bolt";
  return (
    <svg viewBox="0 0 100 100" className={className} style={{ overflow: "visible", ...style }} aria-hidden="true">
      <path
        d={PATHS[kind]}
        fill={solid ? color : "none"}
        stroke={color}
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
