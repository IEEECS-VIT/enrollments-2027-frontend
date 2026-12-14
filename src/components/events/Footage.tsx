// Stand-in "footage" for a documentary chapter until real photos and clips
// exist: a simple silhouetted scene washed in the event's colour.
// Swap for <Image>/<video> per chapter later.

import type { Chapter } from "@/components/events/eventsData";

interface FootageProps {
  scene: Chapter["scene"];
  tint: string;
  seed: number;
}

/** Small deterministic random so a chapter always looks the same. */
function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function Heads({ seed, y, count, scale, fill }: { seed: number; y: number; count: number; scale: number; fill: string }) {
  const r = rng(seed);
  return (
    <g fill={fill}>
      {Array.from({ length: count }, (_, i) => {
        const x = (i + 0.5) * (420 / count) - 10 + (r() - 0.5) * 18;
        const h = (0.85 + r() * 0.3) * scale;
        return (
          <g key={i}>
            <circle cx={x} cy={y - 34 * h} r={12 * h} />
            <path d={`M${x - 24 * h} ${y + 30} Q${x - 22 * h} ${y - 20 * h} ${x} ${y - 20 * h} Q${x + 22 * h} ${y - 20 * h} ${x + 24 * h} ${y + 30} Z`} />
          </g>
        );
      })}
    </g>
  );
}

export function Footage({ scene, tint, seed }: FootageProps) {
  const r = rng(seed + 3);
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={`fg-glow-${seed}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor={tint} stopOpacity="0.95" />
          <stop offset="1" stopColor="#0A0B10" />
        </radialGradient>
        <linearGradient id={`fg-beam-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6DD" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF6DD" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#fg-glow-${seed})`} />

      {scene === "crowd" && (
        <>
          {[60, 200, 340].map((x) => (
            <path key={x} d={`M${x - 8} 0 L${x + 8} 0 L${x + 70} 300 L${x - 70} 300 Z`} fill={`url(#fg-beam-${seed})`} />
          ))}
          <rect x="70" y="70" width="260" height="70" rx="4" fill="#FFF6DD" opacity="0.18" />
          <Heads seed={seed} y={250} count={9} scale={1.1} fill="#0B0C12" />
          <Heads seed={seed + 1} y={300} count={7} scale={1.5} fill="#050609" />
        </>
      )}

      {scene === "stage" && (
        <>
          <rect x="90" y="40" width="220" height="124" rx="4" fill="#FFF6DD" opacity="0.85" />
          <rect x="104" y="54" width="120" height="10" fill={tint} opacity="0.7" />
          <rect x="104" y="74" width="180" height="6" fill="#0A0B10" opacity="0.25" />
          <rect x="104" y="88" width="150" height="6" fill="#0A0B10" opacity="0.25" />
          <path d="M0 200 H400 V300 H0 Z" fill="#0F1016" />
          {/* speaker at a lectern */}
          <circle cx="330" cy="150" r="13" fill="#0B0C12" />
          <path d="M310 210 Q312 168 330 168 Q348 168 350 210 Z" fill="#0B0C12" />
          <rect x="300" y="190" width="56" height="50" fill="#14151C" />
          <Heads seed={seed} y={305} count={8} scale={1.6} fill="#050609" />
        </>
      )}

      {scene === "laptops" && (
        <>
          <rect width="400" height="300" fill="#07080C" opacity="0.55" />
          {Array.from({ length: 7 }, (_, i) => {
            const x = 20 + i * 56 + r() * 10;
            const y = 120 + (i % 2) * 70 + r() * 10;
            return (
              <g key={i}>
                <path d={`M${x - 30} ${y + 60} L${x} ${y - 10} L${x + 30} ${y + 60} Z`} fill="#FFF6DD" opacity="0.12" />
                <rect x={x - 22} y={y} width="44" height="28" rx="2" fill="#E8F1FF" opacity="0.9" />
                <rect x={x - 26} y={y + 28} width="52" height="5" rx="1" fill="#3A3D46" />
                <circle cx={x} cy={y - 22} r="11" fill="#0B0C12" />
                <path d={`M${x - 20} ${y + 4} Q${x - 18} ${y - 12} ${x} ${y - 12} Q${x + 18} ${y - 12} ${x + 20} ${y + 4} Z`} fill="#0B0C12" />
              </g>
            );
          })}
        </>
      )}

      {scene === "trophy" && (
        <>
          <path d="M200 0 L250 0 L330 300 L70 300 L150 0 Z" fill={`url(#fg-beam-${seed})`} />
          <g fill="#F2C94C" stroke="#8A6512" strokeWidth="2">
            <path d="M170 110 H230 Q232 160 200 172 Q168 160 170 110 Z" />
            <path d="M170 120 Q148 120 152 138 Q156 150 172 150" fill="none" strokeWidth="5" stroke="#F2C94C" />
            <path d="M230 120 Q252 120 248 138 Q244 150 228 150" fill="none" strokeWidth="5" stroke="#F2C94C" />
            <rect x="192" y="172" width="16" height="18" />
            <rect x="176" y="190" width="48" height="12" rx="2" />
          </g>
          {Array.from({ length: 26 }, (_, i) => (
            <rect key={i} x={r() * 400} y={r() * 220} width="5" height="9" fill={["#FFF6DD", "#F27A1A", "#2BA3A0", "#E5533D"][i % 4]} transform={`rotate(${r() * 90} 0 0)`} opacity="0.85" />
          ))}
          <Heads seed={seed} y={310} count={8} scale={1.5} fill="#050609" />
        </>
      )}

      {scene === "night" && (
        <>
          <rect width="400" height="300" fill="#06070B" opacity="0.6" />
          <path d="M0 40 Q100 80 200 50 T400 60" fill="none" stroke="#3A3D46" strokeWidth="1.5" />
          {Array.from({ length: 16 }, (_, i) => {
            const x = i * 26 + 6;
            const y = 40 + Math.sin(i * 0.8) * 14 + 14;
            return <circle key={i} cx={x} cy={y} r="4" fill="#FFE8A3" opacity={0.6 + r() * 0.4} />;
          })}
          <Heads seed={seed} y={270} count={6} scale={1.3} fill="#0B0C12" />
        </>
      )}
    </svg>
  );
}
