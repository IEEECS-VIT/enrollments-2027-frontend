"use client";

function Barcode({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="#111">
      {[0, 4, 8, 15, 18, 24, 29, 33, 40, 45, 49, 56, 60, 63, 70, 74, 80].map((offset, i) => (
        <rect key={offset} x={offset} width={i % 3 === 2 ? 4 : 2} height="13" />
      ))}
    </g>
  );
}

/** Crisp illustrated fallbacks used before WebGL mounts or if a browser disables WebGL. */
export function HddFallback({ open }: { open: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <svg viewBox="0 0 260 320" className="h-full max-h-[290px] w-auto drop-shadow-[8px_10px_0_rgba(17,17,17,0.85)]" aria-hidden="true">
        <rect x="18" y="10" width="224" height="292" rx="12" fill="#1B1D22" stroke="#111111" strokeWidth="5" />
        <rect x="28" y="20" width="204" height="264" rx="8" fill="#C8CFD8" stroke="#111111" strokeWidth="3" />
        <circle cx="130" cy="128" r="82" fill="#181A1F" stroke="#111111" strokeWidth="3" />
        <circle cx="130" cy="128" r="74" fill="#D9E0E8" stroke="#5B3DF5" strokeWidth="4" />
        <circle cx="130" cy="128" r="54" fill="none" stroke="#111111" strokeOpacity="0.2" strokeWidth="2" />
        <circle cx="130" cy="128" r="18" fill="#3A404B" stroke="#111111" strokeWidth="3" />
        <path d="M62 230 L122 142" stroke="#E6ECF3" strokeWidth="10" strokeLinecap="round" />
        <circle cx="62" cy="230" r="12" fill="#D9A84E" stroke="#111111" strokeWidth="3" />
        {[38, 222].flatMap(x => [31, 273].map(y => (
          <g key={x + "-" + y} transform={`translate(${x} ${y})`} stroke="#111" strokeWidth="2">
            <circle r="6" fill="#eef2f6" />
            <path d="M-3 3L3 -3" />
          </g>
        )))}
        <path d="M73 243H194M73 250H194M73 257H194" stroke="#78818c" strokeWidth="3" />
        <g data-part="cover">
          <rect x="44" y={open ? "22" : "100"} width="172" height="110" rx="6" fill="#F7F1E3" stroke="#111111" strokeWidth="3.5" style={{ transition: "all 0.35s ease", transform: open ? "translateX(56px)" : "none", opacity: open ? 0.92 : 1 }} />
          <rect x="44" y={open ? "22" : "100"} width="172" height="18" fill="#5B3DF5" style={{ transition: "all 0.35s ease", transform: open ? "translateX(56px)" : "none", opacity: open ? 0.92 : 1 }} />
          <text x="130" y={open ? "76" : "154"} textAnchor="middle" fill="#111111" fontWeight="900" fontSize="24" style={{ transition: "all 0.35s ease", transform: open ? "translateX(56px)" : "none", opacity: open ? 0.92 : 1 }}>
            TECH R2
          </text>
          {!open && <Barcode x={88} y={177} />}
        </g>
        {[46, 58, 70, 82, 94, 130, 142, 154, 166, 178, 190, 202].map((x) => (
          <rect key={x} x={x} y="294" width="6" height="14" fill="#E2B44F" stroke="#111111" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}

export function MiniDiscFallback({ open }: { open: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <svg viewBox="0 0 300 280" className="h-full max-h-[260px] w-auto drop-shadow-[8px_10px_0_rgba(17,17,17,0.85)]" aria-hidden="true">
        <rect x="14" y="16" width="272" height="248" rx="10" fill="#18181B" stroke="#111111" strokeWidth="5" />
        <rect x="20" y="22" width="260" height="236" rx="6" fill="#32303A" />
        <circle cx="176" cy="140" r="98" fill="#DDE2E8" stroke="#111111" strokeWidth="3" />
        <circle cx="176" cy="140" r="46" fill="#F0388F" stroke="#111111" strokeWidth="3" />
        <circle cx="176" cy="140" r="24" fill="#D4DAE2" stroke="#111111" strokeWidth="2.5" />
        <rect x="28" y="34" width="126" height="212" rx="4" fill="#F7F1E3" stroke="#111111" strokeWidth="3" />
        <rect x="28" y="34" width="126" height="44" fill="#F0388F" />
        <text x="91" y="64" textAnchor="middle" fill="#FAF6F3" fontWeight="900" fontSize="20">DESIGN</text>
        <text x="91" y="132" textAnchor="middle" fill="#111111" fontWeight="900" fontSize="28">R2</text>
        <Barcode x={49} y={209} />
        <path d="M46 157H135M46 169H135M46 181H135" stroke="#99948a" strokeWidth="2" />
        <g data-part="shutter">
          <rect x="172" y={open ? "132" : "30"} width="102" height="220" rx="4" fill="#CFD6DE" stroke="#111111" strokeWidth="3" style={{ transition: "all 0.35s ease", opacity: open ? 0.45 : 1 }} />
          <rect x="196" y={open ? "186" : "130"} width="54" height="20" rx="2" fill="#F0388F" stroke="#111111" strokeWidth="2" style={{ transition: "all 0.35s ease" }} />
          {!open && <path d="M193 48V113M199 48V113M247 169V232M253 169V232" stroke="#9ba5b0" strokeWidth="3" />}
        </g>
      </svg>
    </div>
  );
}

export function UsbDriveFallback({ open }: { open: boolean }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <svg viewBox="0 0 360 150" className="w-full max-w-[330px] drop-shadow-[8px_10px_0_rgba(17,17,17,0.85)]" aria-hidden="true">
        <circle cx="32" cy="75" r="18" fill="none" stroke="#D9A84E" strokeWidth="8" />
        <rect x="46" y="34" width="198" height="82" rx="8" fill="#FF5A1F" stroke="#111111" strokeWidth="5" />
        <rect x="64" y="48" width="162" height="54" rx="4" fill="#F7F1E3" stroke="#111111" strokeWidth="3" />
        <text x="145" y="83" textAnchor="middle" fill="#111111" fontWeight="900" fontSize="22">MGMT R2</text>
        <rect x="244" y="46" width="82" height="58" rx="4" fill="#DDE4EC" stroke="#111111" strokeWidth="4" />
        <rect x="268" y="57" width="46" height="8" fill="#E5B64C" />
        <rect x="268" y="85" width="46" height="8" fill="#E5B64C" />
        <g data-part="swivel">
          <g
            fill="none"
            strokeLinejoin="round"
            style={{
              transformOrigin: "170px 75px",
              transform: open ? "rotate(-155deg)" : "rotate(0deg)",
              transition: "transform 0.4s ease",
            }}
          >
            <path d="M170 28 H332 V122 H170" stroke="#111" strokeWidth="17" />
            <path d="M170 28 H332 V122 H170" stroke="#CFD6DE" strokeWidth="12" />
          </g>
        </g>
      </svg>
    </div>
  );
}
