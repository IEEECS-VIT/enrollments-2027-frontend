// A small integer grid keeps the six prints on the same pixel pitch.
export const width = 64,
  height = 52;
// Ink coverage on a 2×2 ordered dither. The renderer uses only ink and gold.
const black = 4,
  ink = 4,
  graphite = 3,
  wood = 3,
  teal = 3,
  red = 3;
const steel = 2,
  shade = 2,
  amber = 2,
  blue = 1;
const cream = 0,
  paper = 0,
  gold = 0;

export function printPixels(index: number, tick: number) {
  const cells = Array<number>(width * height).fill(-1);
  function dot(x: number, y: number, tone: number) {
    cells[y * width + x] = tone;
  }
  function rect(x: number, y: number, w: number, h: number, c: number, corner = 0) {
    for (let j = 0; j < h; j++) {
      const pad = Math.max(0, corner - Math.min(j, h - 1 - j));
      for (let i = pad; i < w - pad; i++) dot(x + i, y + j, c);
    }
  }
  function circle(x: number, y: number, r: number, c: number) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (i * i + j * j < (r + 0.35) ** 2) dot(x + i, y + j, c);
      }
  }
  function knob(x: number, y: number) {
    circle(x, y, 3, ink);
    circle(x, y, 2, steel);
    circle(x, y - 1, 1, cream);
    rect(x, y - 2, 1, 2, black);
  }
  function glint(x: number, y: number) {
    const r = tick % 5 < 2 ? 1 : 2;
    rect(x - r, y, 2 * r + 1, 1, gold);
    rect(x, y - r, 1, 2 * r + 1, gold);
    dot(x, y, cream);
  }

  if (index === 0) {
    // Portable AM radio, telescoping aerial, punched grille and analogue dial.
    for (let i = 0; i < 17; i++) {
      rect(12 + i, 5 + i, 2, 2, ink);
      dot(12 + i, 6 + i, steel);
    }
    circle(12, 5, 1, black);
    rect(17, 11, 30, 10, ink, 2);
    rect(19, 14, 26, 7, -1, 1);
    rect(21, 12, 22, 1, wood);
    rect(11, 43, 7, 3, ink, 1);
    rect(43, 43, 7, 3, ink, 1);
    rect(39, 16, 5, 3, ink);
    rect(40, 16, 3, 1, red);
    rect(8, 18, 48, 27, ink, 3);
    rect(10, 19, 45, 24, wood, 2);
    rect(12, 20, 42, 22, amber, 1);
    rect(51, 21, 1, 21, wood);
    rect(8, 19, 44, 26, ink, 2);
    rect(9, 20, 42, 24, gold, 2);
    rect(10, 21, 40, 22, cream, 1);
    rect(10, 40, 40, 3, shade, 1);
    rect(11, 22, 38, 19, paper, 1);
    circle(21, 32, 10, ink);
    circle(21, 32, 9, shade);
    circle(21, 32, 8, black);
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        if ((x + y) % 2 === 0 && x * x + y * y < 55) dot(21 + x, 32 + y, y < 1 ? steel : graphite);
      }
    circle(21, 32, 3, ink);
    circle(21, 32, 2, graphite);
    rect(20, 31, 2, 1, steel);
    rect(33, 24, 15, 7, ink, 1);
    rect(34, 25, 13, 5, gold);
    for (let i = 0; i < 7; i++) rect(34 + 2 * i, 25, 1, i % 2 ? 2 : 3, wood);
    rect(39 + Math.round(2 * Math.sin(tick / 3)), 25, 1, 5, red);
    rect(34, 32, 14, 1, shade);
    knob(36, 37);
    knob(45, 37);
    const dy = tick % 8 < 4 ? 0 : -1;
    rect(51, 8 + dy, 6, 2, ink);
    for (const x of [51, 56]) {
      rect(x, 9 + dy, 1, 5, ink);
      rect(x - 2, 13 + dy, 3, 2, ink);
    }
    glint(6, 15);
  } else if (index === 1) {
    // Instant camera with a bellows base and a striped face.
    rect(15, 10, 35, 23, ink, 3);
    rect(12, 11, 35, 22, black, 2);
    rect(13, 12, 33, 20, cream, 2);
    rect(14, 14, 31, 17, paper, 1);
    rect(47, 12, 2, 18, graphite);
    rect(15, 14, 8, 6, ink, 1);
    rect(16, 15, 6, 4, blue);
    for (let i = 0; i < 3; i++) rect(16 + i * 2, 15, 1, 4, cream);
    rect(38, 14, 6, 5, ink, 1);
    rect(39, 15, 4, 3, graphite);
    dot(39, 15, cream);
    circle(18, 26, 3, ink);
    circle(18, 26, 2, red);
    dot(17, 25, cream);
    circle(41, 25, 2, ink);
    circle(41, 25, 1, steel);
    [red, amber, gold, teal].forEach((c, i) => rect(26 + i * 2, 12, 2, 23, c));
    for (let i = 0; i < 6; i++) {
      rect(12 - i, 31 + i, 38 + 2 * i, 1, ink);
      rect(13 - i, 31 + i, 33 + 2 * i, 1, i < 3 ? shade : cream);
    }
    rect(7, 36, 48, 8, black, 1);
    rect(8, 36, 43, 6, graphite);
    rect(11, 37, 37, 3, black);
    rect(13, 38, 33, 1, steel);
    circle(30, 23, 8, ink);
    circle(30, 23, 7, steel);
    circle(30, 23, 6, black);
    circle(30, 23, 4, graphite);
    circle(30, 23, 3, ink);
    rect(27, 20, 3, 2, cream, 1);
    dot(32, 25, blue);
    glint(11, 9);
  } else if (index === 2 || index === 5) {
    const mail = index === 5;
    rect(14, 8, 36, 36, ink, 2);
    rect(15, 9, 34, 33, mail ? teal : graphite, 1);
    rect(15, 10, 1, 30, mail ? blue : steel);
    rect(47, 10, 2, 31, ink);
    rect(20, 9, 22, 14, black, 1);
    rect(24, 9, 17, 13, steel, 1);
    rect(25, 9, 15, 11, paper);
    rect(34, 10, 4, 10, ink);
    rect(18, 24, 27, 19, black, 1);
    rect(19, 25, 25, 18, cream);
    if (mail) {
      for (let i = 0; i < 12; i++) {
        const y = 27 + Math.round(i * 0.76);
        rect(19 + i, y, 2, 2, teal);
        rect(42 - i, y, 2, 2, teal);
        dot(19 + i, 41 - Math.floor(i * 0.65), shade);
        dot(43 - i, 41 - Math.floor(i * 0.65), shade);
      }
      rect(29, 34, 6, 5, red, 1);
    } else {
      rect(19, 25, 25, 4, gold);
      for (let i = 0; i < 3; i++) rect(21, 31 + i * 3, 21, 1, shade);
      rect(19, 41, 25, 2, amber);
    }
    rect(16, 39, 1, 2, cream);
    rect(46, 39, 1, 2, cream);
    glint(52, 11);
  } else if (index === 4) {
    rect(7, 12, 50, 30, black, 2);
    rect(8, 13, 48, 27, graphite, 1);
    rect(9, 14, 46, 23, ink, 1);
    rect(10, 15, 44, 20, cream, 2);
    rect(10, 22, 44, 3, gold);
    rect(10, 25, 44, 3, amber);
    rect(10, 28, 44, 3, red);
    rect(13, 17, 4, 4, black);
    rect(19, 18, 28, 1, shade);
    rect(15, 21, 34, 11, ink, 4);
    rect(27, 24, 10, 5, steel);
    rect(30, 24, 4, 5, black);
    for (const x of [21, 42]) {
      circle(x, 26, 4, cream);
      circle(x, 26, 3, black);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + tick * 0.21;
        dot(x + Math.round(2.8 * Math.sin(a)), 26 + Math.round(2.8 * Math.cos(a)), cream);
      }
    }
    rect(17, 34, 30, 7, black, 3);
    rect(19, 35, 26, 5, graphite, 2);
    for (const x of [22, 28, 35, 41]) circle(x, 38, 1, black);
  } else {
    circle(32, 26, 20, ink);
    circle(32, 26, 19, paper);
    for (let x = -18; x <= 18; x++)
      for (let y = -18; y <= 18; y++) {
        const angle = (Math.atan2(y, x) + Math.PI + tick * 0.045) % Math.PI;
        if (x * x + y * y < 345)
          dot(
            x + 32,
            y + 26,
            [steel, blue, cream, paper, shade, gold, cream, blue, steel][Math.floor((angle * 9) / Math.PI)],
          );
      }
    circle(32, 26, 8, steel);
    circle(32, 26, 7, paper);
    circle(32, 26, 5, ink);
    circle(32, 26, 4, -1);
    glint(48, 12);
    glint(14, 37);
  }
  return cells;
}
