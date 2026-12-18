import type { Metadata } from "next";
import { PnmSchedulerPage } from "@/components/round2/PnmSchedulerPage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Round 2 PnM | ${SITE_META.TITLE}`,
  description: "Open the press-kit drive and book your PnM Round 2 interview slot.",
};

export default function Round2PnmPage() {
  return <PnmSchedulerPage />;
}
