import type { Metadata } from "next";
import { EnrollBoard } from "@/components/enroll/EnrollBoard";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Enroll | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default async function EnrollPage({ searchParams }: { searchParams: Promise<{ domain?: string; sub?: string }> }) {
  const { domain, sub } = await searchParams;
  return <EnrollBoard key={`${domain ?? "all"}:${sub ?? ""}`} domain={domain} sub={sub} />;
}
