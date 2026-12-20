import type { Metadata } from "next";
import { ManagementGdPage } from "@/components/round2/ManagementGdPage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Round 2 Management | ${SITE_META.TITLE}`,
  description: "Management Round 2 group discussion details and Calendly booking for PnM and Events.",
};

export default function Round2ManagementPage() {
  return <ManagementGdPage />;
}
