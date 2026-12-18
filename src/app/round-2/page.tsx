import type { Metadata } from "next";
import { Round2Hub } from "@/components/round2/Round2Hub";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Round 2 | ${SITE_META.TITLE}`,
  description: "Round 2 task briefs, domain submission bays, and PnM interview booking.",
};

export default function Round2Page() {
  return <Round2Hub />;
}
