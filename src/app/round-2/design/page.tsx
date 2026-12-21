import type { Metadata } from "next";
import { DesignSubmissionPage } from "@/components/round2/DesignSubmissionPage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Round 2 Design | ${SITE_META.TITLE}`,
  description: "Slide open the MiniDisc for the Design Round 2 brief and submit your Figma link.",
};

export default function Round2DesignPage() {
  return <DesignSubmissionPage />;
}
