import type { Metadata } from "next";
import { AboutStage } from "@/components/about/AboutStage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `About | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default function AboutPage() {
  return <AboutStage />;
}
