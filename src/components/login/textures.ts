// Procedural textures (SVG noise as data URIs) for the photo-real login scene.

function svgUrl(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Coloured speckle: the grainy holographic look of a CD's data side. */
export const COLOR_GRAIN = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.15' numOctaves='2' stitchTiles='stitch'/><feComponentTransfer><feFuncA type='table' tableValues='0 1'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
);

/** Grey film grain. */
export const FILM_GRAIN = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
);

/** Horizontal brushed-metal streaks. */
export const BRUSHED = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.003 0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
);

/** Brushed aluminium base: soft studio lighting under the streaks. */
export const ALUMINIUM =
  "linear-gradient(165deg, #f3f4f6 0%, #d9dce1 30%, #c4c8cf 55%, #dfe2e7 80%, #b9bdc4 100%)";

/** Circular-brushed metal, for knobs and platter rims. */
export const SPUN_METAL =
  "conic-gradient(from 0deg, #e9ebee, #9ea3ab 12%, #f6f7f8 25%, #a4a9b1 38%, #eceef1 50%, #9da2aa 62%, #f4f5f7 75%, #a3a8b0 88%, #e9ebee)";
