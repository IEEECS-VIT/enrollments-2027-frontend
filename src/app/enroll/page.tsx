import type { Metadata } from "next";
import { EnrollBoard } from "@/components/enroll/EnrollBoard";
import { SITE_META } from "@/lib/siteConfig";
import { CHIPS } from "@/lib/subdomains";

export const metadata: Metadata = {
  title: `Enroll | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default async function EnrollPage({ searchParams }: {
  searchParams: Promise<{ domain?: string | string[]; sub?: string | string[] }>;
}) {
  const { domain, sub } = await searchParams;
  const disc = CHIPS.find((chip) => chip.id === domain);
  const track = disc?.subs.findIndex((item) => item.id === sub) ?? -1;
  const initialTrack = Math.max(0, track);

  return <EnrollBoard key={`${disc?.id ?? "all"}:${initialTrack}`} domain={disc?.id} initialTrack={initialTrack} />;
}
