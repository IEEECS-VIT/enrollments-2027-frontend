import type { Metadata } from "next";
import { EventsStage } from "@/components/events/EventsStage";
import { SITE_META } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Events | ${SITE_META.TITLE}`,
  description: SITE_META.DESCRIPTION,
};

export default function EventsPage() {
  return <EventsStage />;
}
