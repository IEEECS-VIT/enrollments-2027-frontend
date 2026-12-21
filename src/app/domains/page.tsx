import type { Metadata } from "next";
import { DomainsStage } from "@/components/domains";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Domains | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default function DomainsPage() {
  return <DomainsStage />;
}
