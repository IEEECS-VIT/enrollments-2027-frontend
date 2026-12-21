import { Kaushan_Script, Lobster, Monoton, Mr_Dafoe, Norican, Sacramento, Yellowtail } from "next/font/google";

// Lettering styles the domain names flick through on hover, like a sheet of
// hand-lettered logos. Only the Domains page imports this, so only it loads them.
const yellowtail = Yellowtail({ subsets: ["latin"], weight: "400", display: "swap" });
const kaushan = Kaushan_Script({ subsets: ["latin"], weight: "400", display: "swap" });
const lobster = Lobster({ subsets: ["latin"], weight: "400", display: "swap" });
const mrDafoe = Mr_Dafoe({ subsets: ["latin"], weight: "400", display: "swap" });
const sacramento = Sacramento({ subsets: ["latin"], weight: "400", display: "swap" });
const norican = Norican({ subsets: ["latin"], weight: "400", display: "swap" });
const monoton = Monoton({ subsets: ["latin"], weight: "400", display: "swap" });

/** The marker hand first, then the lettering styles in the order they flick through. */
export const LETTERING_FONTS: readonly string[] = [
  "var(--font-marker)",
  yellowtail.style.fontFamily,
  kaushan.style.fontFamily,
  monoton.style.fontFamily,
  lobster.style.fontFamily,
  sacramento.style.fontFamily,
  mrDafoe.style.fontFamily,
  norican.style.fontFamily,
];
