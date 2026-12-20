import { useEffect, useRef, type RefObject } from "react";
import s from "./Vinyl.module.css";

// Print details are painted once per resize, separate from the moving spectrum.
function print(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const scale = Math.min(w / 1450, h / 850);
  ctx.lineWidth = 1;
  for (const [x, y] of [
    [w + 32 * scale, -40 * scale],
    [-11 * scale, h + 40 * scale],
  ]) {
    ctx.strokeStyle = "#96591d59";
    ctx.fillStyle = "#ffd138";
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.arc(x, y, (83 + i * 10) * scale, 0, 2 * Math.PI);
      if (i) ctx.stroke();
      else ctx.fill();
    }
  }
  for (const [x, y] of [
    [0.22, -0.04],
    [1.02, 0.4],
    [-0.02, 0.43],
    [0.98, 1.03],
    [0.11, 1.04],
  ]) {
    for (let i = -11; i <= 11; i++)
      for (let j = -11; j <= 11; j++) {
        const intensity = Math.max(0, 1 - Math.hypot(i, j) / 11);
        if (!intensity) continue;
        ctx.fillStyle = "rgba(235,151,37," + 0.4 * intensity + ")";
        ctx.beginPath();
        ctx.arc(x * w + i * 16 * scale, y * h + j * 16 * scale, (1.2 + intensity) * scale, 0, 2 * Math.PI);
        ctx.fill();
      }
  }
  ctx.strokeStyle = "#25211b88";
  for (const x of [w * 0.025, w * 0.974])
    for (const y of [h * 0.188, h * 0.8]) {
      const r = scale * 12;
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      ctx.stroke();
    }
}

export function SignalField({
  spectrum,
  active,
}: {
  spectrum: RefObject<Float32Array>;
  active: number;
}) {
  const paper = useRef<HTMLCanvasElement>(null);
  const bars = useRef<HTMLCanvasElement>(null);
  const flipTime = useRef(0);
  useEffect(() => {
    flipTime.current = performance.now();
  }, [active]);
  useEffect(() => {
    const canvas = bars.current!;
    const ctx = canvas.getContext("2d")!;
    const segment = (x: number, y: number, width: number, height: number, radius: number) => {
      if (!ctx.roundRect) return ctx.fillRect(x, y, width, height);
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fill();
    };
    const bg = paper.current!.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      pointer = -1,
      fade = 0,
      last = 0,
      frame = 0;
    const energy = new Float32Array(spectrum.current.length);
    function draw(time: number) {
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (time && time - last < 1000 / 60 - 1) return;
      // Resize redraws at time zero. Negative deltas amplify the spectrum until it overflows.
      const dt = Math.max(0, Math.min(100, time - last));
      last = time;
      const t = reduced.matches ? 0 : time / 1000;
      const narrow = w / h <= 1.2;
      const base = Math.round(h * (narrow ? 0.283 : 0.629));
      const step = w / (narrow ? 44 : 80);
      const unit = Math.min(step * 0.51, h / 79);
      for (let i = 0; i < energy.length; i++) {
        const target = reduced.matches ? 0 : spectrum.current[i];
        const speed = target > energy[i] ? 35 : 145;
        energy[i] = reduced.matches ? 0 : target + (energy[i] - target) * Math.exp(-dt / speed);
      }
      ctx.clearRect(0, base - 20 * unit, w, 40 * unit);
      ctx.fillStyle = "#ffc022";
      ctx.fillRect(0, base, w, 1);
      fade *= Math.exp(-dt / 650);
      const ripple = (time - flipTime.current) / 800;
      for (let i = 0; i * step < w; i++) {
        const x = (i + 0.5) * step;
        // Mirror the spectrum so the record sleeve never hides a whole frequency range.
        const band = Math.min(energy.length - 1, Math.floor(Math.min(x, w - x) * 2 / w * energy.length));
        const idle = 4.5 + 1.6 * Math.sin(i * 1.14) + Math.sin(2.47 * i)
          + 1.1 * Math.sin(i * 0.62 + t * 0.85) + 0.6 * Math.sin(i * 1.4 - t * 0.65);
        const hover = fade * Math.exp(-(((pointer - x) / step) ** 2) / 9);
        const wave = !t || ripple > 1 ? 0 : Math.exp(-(((x / w - ripple) * 9) ** 2));
        const height = Math.min(18, idle + energy[band] * 10 + energy[0] * 1.5 + hover * 5 + wave * 3);
        for (let j = 0; j < height; j++) {
          const opacity = (0.16 + (0.64 * j) / 10) * Math.min(1, height - j);
          ctx.globalAlpha = Math.min(1, opacity);
          segment(x - step * 0.4, base - (j + 1.2) * unit, step * 0.8, 0.82 * unit, unit * 0.24);
          ctx.globalAlpha = 0.15 * (1 - j / 19) * Math.min(1, height - j);
          segment(x - step * 0.4, base + (j + 0.42) * unit, step * 0.8, 0.82 * unit, unit * 0.24);
        }
      }
      ctx.globalAlpha = 1;
    }
    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2);
      for (const c of [ctx, bg]) {
        c.canvas.width = w * dpr;
        c.canvas.height = h * dpr;
        c.scale(dpr, dpr);
      }
      print(bg, w, h);
      cancelAnimationFrame(frame);
      draw(0);
    }
    function move(e: PointerEvent) {
      pointer = e.clientX;
      fade = 1;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("pointermove", move);
    reduced.addEventListener("change", resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      reduced.removeEventListener("change", resize);
      cancelAnimationFrame(frame);
    };
  }, [spectrum]);
  return (
    <>
      <div className={s.rings} aria-hidden="true" />
      <canvas className={s.field} ref={paper} aria-hidden="true" />
      <canvas className={s.field} ref={bars} aria-hidden="true" />
    </>
  );
}
