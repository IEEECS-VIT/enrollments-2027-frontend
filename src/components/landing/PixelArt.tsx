import { useEffect, useRef } from "react";
import { height, printPixels, width } from "./pixelPrints";
import s from "./Vinyl.module.css";

const pitch = 8;
const hash = (n: number) => {
  const seed = Math.sin(n * 64.78 + 1) * 43758.54;
  return seed - Math.floor(seed);
};

// Adjacent stitches lift off in small patches. A few outliers linger between prints.
const stitches = Array.from({ length: width * height }, (_, i) => {
  const x = i % width,
    y = Math.floor(i / width);
  const block = Math.floor(y / 2) * width + Math.floor(x / 3);
  return {
    x,
    y,
    release: 0.56 * hash(block) + 0.27 * hash(i + 12) + (0.17 * y) / height,
    dx: (hash(block + 862) - 0.5) * 7,
    dy: (hash(block + 2412) - 0.5) * 7,
  };
});

export function PixelArt({ active, direction }: { active: number; direction: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef(active);
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const old = previous.current;
    previous.current = active;
    const start = performance.now();
    let timer = 0,
      frame = 0;

    function render(now: number) {
      const elapsed = now - start;
      const p = motion.matches || active === old ? 1 : Math.min(1, elapsed / 650);
      const index = p < 0.5 ? old : active;
      const pixels = printPixels(index, Math.floor(now / 150));
      const scatter = 1 - Math.abs(p * 2 - 1);
      ctx.clearRect(0, 0, width * pitch, height * pitch);
      // The print turns away before swapping, then the next print turns flat.
      const tilt = Math.sin((scatter * Math.PI) / 2);
      const angle = direction * (p < 0.5 ? 1 : -1) * 0.32 * tilt;
      ctx.save();
      ctx.translate((width * pitch) / 2, (height * pitch) / 2);
      ctx.rotate(angle);
      ctx.scale(1 - 0.28 * tilt, 1 - 0.06 * tilt);
      ctx.translate((-width * pitch) / 2, (-height * pitch) / 2);
      pixels.forEach((tone, i) => {
        if (tone < 0) return;
        const { x, y, release, dx, dy } = stitches[i];
        const flight = Math.max(0, (scatter - release * 0.72) * 1.92);
        if (flight >= 1) return;
        const dither = y % 2 ? (x % 2 ? 1 : 3) : x % 2 ? 2 : 0;
        ctx.fillStyle = tone > dither ? "#211b14" : "#f3bc36";
        ctx.fillRect(
          pitch * (x + Math.round(dx * flight)),
          pitch * (y + Math.round(dy * flight)),
          pitch,
          pitch,
        );
      });
      ctx.restore();
      if (motion.matches) return;
      if (p < 1) frame = requestAnimationFrame(render);
      else
        timer = window.setTimeout(() => {
          frame = requestAnimationFrame(render);
        }, 145);
    }
    function restart() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      render(performance.now());
    }
    motion.addEventListener("change", restart);
    restart();
    return () => {
      motion.removeEventListener("change", restart);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [active, direction]);
  return (
    <canvas
      className={s.pixels}
      width={width * pitch}
      height={height * pitch}
      ref={canvas}
      aria-hidden="true"
    />
  );
}
