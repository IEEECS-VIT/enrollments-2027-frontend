import { Round } from "./Round";
import { SITE_META } from "@/lib/siteConfig";
import s from "./rounds.module.css";

export const metadata = { title: "Rounds | " + SITE_META.TITLE };

export default async function RoundsPage({ searchParams }: {
  searchParams: Promise<{ application?: string; domain?: string }>;
}) {
  const { application, domain } = await searchParams;
  return (
    <section className={s.stage}>
      <Round key={application ?? domain} application={application} domain={domain} />
    </section>
  );
}
