"use client";

import s from "./rounds.module.css";

import type { Domain } from "./questions";

type Track = Domain["subs"][number]["id"];
const clouds: Record<Track, [string, string]> = {
  web: ["M60 30 22 60 60 90M140 30 178 60 140 90M114 16 86 104", "www"],
  app: ["M76 12H124Q134 12 134 22V98Q134 108 124 108H76Q66 108 66 98V22Q66 12 76 12ZM94 90H106", "app"],
  aiml: ["M44 33 100 18 156 33 100 99 44 33 100 60 156 33M100 18V99M44 33V87L100 99 156 87V33", "AI"],
  cc: ["M65 19H135V46Q135 78 100 78T65 46ZM65 31H39Q39 62 70 62M135 31H161Q161 62 130 62M100 78V102M76 102H124", "C++"],
  pnm: ["M38 43H80L151 15V97L80 69H38ZM80 43V69M53 69 65 101H87L75 69M173 48V64", "PnM"],
  events: ["M42 27H158V103H42ZM42 50H158M72 14V35M128 14V35M81 75 94 87 120 63", "VIP"],
  video: ["M28 21H172V99H28ZM54 21V99M146 21V99M28 48H54M28 73H54M146 48H172M146 73H172M87 42 116 60 87 78Z", "REC"],
  uiux: ["M28 20H172V100H28ZM28 45H172M72 45V100M97 65H145M97 83H125", "UX"],
};

// Sample once per mounted cloud so answering and timer ticks keep the sky steady.
function placeCloud(node: SVGSVGElement | null) {
  if (!node) return;
  node.style.setProperty("--x", String(Math.random()));
  node.style.setProperty("--y", String(Math.random()));
}

export function Sky({ sub }: { sub?: Track }) {
  return (
    <div aria-hidden="true" className={s.sky}>
      <svg className={s.bank} viewBox="0 0 1440 400" preserveAspectRatio="none">
        <defs>
          <filter id="cloudEdges" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="1.1" />
          </filter>
          <path id="bank" d="M-20 18Q110 0 133 122Q220 77 270 185Q383 155 397 259Q510 201 585 300Q670 272 715 350Q752 275 861 291Q914 200 1010 235Q1035 135 1150 164Q1187 49 1307 96Q1352 3 1460 22V430H-20Z" />
        </defs>
        <use href="#bank" fill="#f9ffff" />
        <use href="#bank" y="17" fill="#d5ecff" />
        <use href="#bank" transform="translate(1440 86) scale(-1 .82)" fill="#fffefa" />
        <use href="#bank" transform="translate(1440 110) scale(-1 .82)" fill="#eaf5ff" />
        <use href="#bank" y="194" fill="#fffefa" />
      </svg>
      {sub ? <div key={sub}>
        <svg ref={placeCloud} className={s.symbol} viewBox="0 0 200 120">
          <path filter="url(#cloudEdges)" d={clouds[sub][0]} fill="none" stroke="white" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <svg ref={placeCloud} className={s.word} viewBox="0 0 200 120">
          <text filter="url(#cloudEdges)" x="100" y="86" textAnchor="middle" fill="white" stroke="white" strokeWidth="4" fontFamily="Arial,sans-serif" fontWeight="900" fontSize="72">{clouds[sub][1]}</text>
        </svg>
      </div> : <>
      <svg ref={placeCloud} className={s.aws} viewBox="0 0 200 120">
        <g filter="url(#cloudEdges)" fill="white" stroke="white" strokeLinejoin="round" strokeLinecap="round">
          <text x="100" y="73" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="82" fontWeight="bold" strokeWidth="4">aws</text>
          <path d="M20 80Q90 127 170 84M154 82l22-3-7 19" fill="none" strokeWidth="9" />
        </g>
      </svg>
      <svg ref={placeCloud} className={s.azure} viewBox="0 0 140 112">
        <path filter="url(#cloudEdges)" d="M11 97 50 13H89L128 97H91L62 68H83L69 34 44 97Z" fill="white" stroke="white" strokeWidth="10" strokeLinejoin="round"/>
      </svg>
      </>}
      <svg className={s.plane} viewBox="0 0 300 170" fill="none" stroke="#15223a" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M-5 115C110 200 151 53 91 86S145 185 222 61" strokeDasharray="8 8"/>
        <path d="M196 39 286 9 248 83 229 54Z" fill="#fffdf4"/>
        <path d="M229 54 286 9 218 48 220 73Z" fill="#accff7"/>
        <path d="M220 73 235 63 229 54Z" fill="#15223a"/>
      </svg>
      <svg className={s.wisps} viewBox="0 0 1440 840" preserveAspectRatio="none" fill="white">
        <defs>
          <path id="spark" d="M0-16Q1-1 12 0Q1 1 0 16Q-1 1-12 0Q-1-1 0-16"/>
          <path id="wisp" d="M0 40Q4 26 23 28Q42-11 74 19Q96 12 104 33Q130 29 138 40Z"/>
        </defs>
        <use href="#spark" x="294" y="110"/><use href="#spark" x="1200" y="450"/>
        <use href="#spark" x="1270" y="127"/><use href="#spark" x="169" y="355"/>
        <use href="#wisp" x="-35" y="45"/><use href="#wisp" x="1090" y="66"/>
        <use href="#wisp" x="1290" y="390"/><use href="#wisp" x="236" y="520"/>
      </svg>
    </div>
  );
}
