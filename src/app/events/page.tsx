import type { Metadata } from "next";
import { TapeLibrary } from "@/components/events/TapeLibrary";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Events | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default function EventsPage() {
  return <TapeLibrary />;
}
