import { EnrollBoard } from "@/components/enroll/EnrollBoard";
import { SITE_META } from "@/lib/siteConfig";

export const metadata = { title: "Enroll | " + SITE_META.TITLE };

export default async function EnrollPage({ searchParams }: {
  searchParams: Promise<{ domain?: string; subdomain?: string; preview?: string }>;
}) {
  const { domain, subdomain, preview } = await searchParams;
  const phase = process.env.NODE_ENV === "development" &&
    (preview === "open" || preview === "locked" || preview === "round2") ? preview : undefined;
  return <EnrollBoard key={JSON.stringify([domain, subdomain])} preview={phase} domain={domain} subdomain={subdomain} />;
}
