import * as THREE from "three";

const SIZE = 1024;
const STRIPE = { x0: 748, x1: 864, y: 129, band: 13 };
const STRIPE_COLORS = ["#1D5FA8", "#F27A1A", "#F3C623"];
const BAND = { x0: 492, x1: 540, y0: 0, y1: 236 };
const FILM_LABEL = { x: 8, y: 494, w: 84, h: 14 };

function sample(g: CanvasRenderingContext2D, x: number, y: number) {
  const d = g.getImageData(x, y, 1, 1).data;
  return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
}

export function brandTexture(source: CanvasImageSource) {
  const cv = document.createElement("canvas");
  cv.width = SIZE;
  cv.height = SIZE;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(source, 0, 0, SIZE, SIZE);

  g.fillStyle = sample(g, 516, 200);
  g.fillRect(BAND.x0, BAND.y0, BAND.x1 - BAND.x0, BAND.y1 - BAND.y0);

  g.fillStyle = sample(g, FILM_LABEL.x + FILM_LABEL.w + 20, FILM_LABEL.y + 6);
  g.fillRect(FILM_LABEL.x, FILM_LABEL.y, FILM_LABEL.w, FILM_LABEL.h);

  const half = (STRIPE_COLORS.length * STRIPE.band) / 2;
  STRIPE_COLORS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(STRIPE.x0, STRIPE.y - half + i * STRIPE.band, STRIPE.x1 - STRIPE.x0, STRIPE.band);
  });

  g.save();
  g.translate(517, 18);
  g.rotate(Math.PI / 2);
  g.scale(1, -1);
  g.textBaseline = "middle";
  STRIPE_COLORS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, -9 + i * 6, 5, 6);
  });
  g.fillStyle = "#1A1C22";
  g.font = "700 21px 'Arial Narrow', Arial, sans-serif";
  g.fillText("IEEE·CS", 11, 1);
  g.restore();

  const t = new THREE.CanvasTexture(cv);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
