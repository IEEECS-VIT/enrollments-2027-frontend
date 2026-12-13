import type { Metadata } from "next";
import { EnrollBoard } from "@/components/enroll/EnrollBoard";
import { SITE_META } from "@/lib/siteConfig";
import { PowerOnIntro } from "@/components/enroll/PowerOnIntro";


export const metadata: Metadata = {
  title: `Enroll | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default async function EnrollPage({ searchParams }: { searchParams: Promise<{ domain?: string }> }) {
  const { domain } = await searchParams;
  return (
    <PowerOnIntro skip={Boolean(domain)}>
      <EnrollBoard key={domain ?? "all"} domain={domain} />
    </PowerOnIntro>
  );
}
