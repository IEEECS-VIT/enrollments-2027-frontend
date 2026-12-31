import type { Metadata } from "next";
import { TechSubmissionPage } from "@/components/round2/TechSubmissionPage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Round 2 Tech | ${SITE_META.TITLE}`,
  description: "Open the hard drive for your Tech Round 2 brief and see how to complete your assigned track.",
};

export default function Round2TechPage() {
  return <TechSubmissionPage />;
}
