import { Rubik_Bubbles, Rubik_Spray_Paint, Rubik_Wet_Paint, Sedgwick_Ave_Display } from "next/font/google";

const tag = Sedgwick_Ave_Display({ subsets: ["latin"], weight: "400", variable: "--font-tag", display: "swap" });
const drip = Rubik_Wet_Paint({ subsets: ["latin"], weight: "400", variable: "--font-drip", display: "swap" });
const spray = Rubik_Spray_Paint({ subsets: ["latin"], weight: "400", variable: "--font-spray", display: "swap" });
const bubble = Rubik_Bubbles({ subsets: ["latin"], weight: "400", variable: "--font-bubble", display: "swap" });

export const GRAFFITI_VARS = [tag.variable, drip.variable, spray.variable, bubble.variable].join(" ");

export const GRAFFITI_FONTS: readonly string[] = [tag.style.fontFamily, drip.style.fontFamily, bubble.style.fontFamily, spray.style.fontFamily];
