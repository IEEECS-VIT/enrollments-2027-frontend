"use client";

import { forwardRef, useEffect, useRef } from "react";

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.1 0 0 0 0 0.09 0 0 0 0 0.08 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function noiseField(seed: number) {
  const size = 64;
  const grid = new Float32Array(size * size);
  let s = seed >>> 0;
  for (let i = 0; i < grid.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    grid[i] = s / 4294967296;
  }
  const at = (x: number, y: number) => grid[((y % size) + size) % size * size + (((x % size) + size) % size)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const value = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smooth(x - xi);
    const fy = smooth(y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
  return (x: number, y: number) => value(x, y) * 0.6 + value(x * 2.1 + 9, y * 2.1 + 3) * 0.28 + value(x * 4.3 + 21, y * 4.3 + 17) * 0.12;
}

function draw(cv: HTMLCanvasElement) {
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext("2d");
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  const field = noiseField(7);
  const step = 7;
  const cols = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  const scale = 1 / 230;
  const v = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) v[j * cols + i] = field(i * step * scale, j * step * scale);

  const levels = 22;
  for (let l = 1; l < levels; l++) {
    const iso = 0.12 + (l / levels) * 0.76;
    const major = l % 5 === 0;
    g.beginPath();
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = v[j * cols + i];
        const b = v[j * cols + i + 1];
        const c = v[(j + 1) * cols + i + 1];
        const d = v[(j + 1) * cols + i];
        const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x = i * step;
        const y = j * step;
        const lerp = (p: number, q: number) => (iso - p) / (q - p);
        const top: [number, number] = [x + step * lerp(a, b), y];
        const right: [number, number] = [x + step, y + step * lerp(b, c)];
        const bottom: [number, number] = [x + step * lerp(d, c), y + step];
        const left: [number, number] = [x, y + step * lerp(a, d)];
        const seg = (p: [number, number], q: [number, number]) => {
          g.moveTo(p[0], p[1]);
          g.lineTo(q[0], q[1]);
        };
        switch (idx) {
          case 1:
          case 14:
            seg(left, bottom);
            break;
          case 2:
          case 13:
            seg(bottom, right);
            break;
          case 3:
          case 12:
            seg(left, right);
            break;
          case 4:
          case 11:
            seg(top, right);
            break;
          case 5:
            seg(left, top);
            seg(bottom, right);
            break;
          case 6:
          case 9:
            seg(top, bottom);
            break;
          case 7:
          case 8:
            seg(left, top);
            break;
          case 10:
            seg(left, bottom);
            seg(top, right);
            break;
        }
      }
    }
    g.strokeStyle = major ? "rgba(21,23,28,0.16)" : "rgba(21,23,28,0.085)";
    g.lineWidth = major ? 1.4 : 1;
    g.stroke();
  }
}

export const TopoBackdrop = forwardRef<HTMLDivElement>(function TopoBackdrop(_, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let id = 0;
    const redraw = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => draw(cv), 120);
    };
    draw(cv);
    const ro = new ResizeObserver(redraw);
    ro.observe(cv);
    return () => {
      window.clearTimeout(id);
      ro.disconnect();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))] overflow-hidden bg-[#ebe6de]">
      <div ref={ref} className="absolute -inset-[6%] will-change-transform">
        <canvas ref={canvas} className="h-full w-full" />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_62%_48%,rgba(255,250,238,0.85),rgba(255,250,238,0)_70%)]" />
      <div className="absolute inset-0 opacity-[0.35] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_55%,rgba(60,48,34,0.18))]" />
    </div>
  );
});
