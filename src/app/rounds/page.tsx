import { redirect } from "next/navigation";
import { CHIPS } from "@/lib/subdomains";
import { Round } from "./Round";
import s from "./rounds.module.css";

export const metadata = { title: "Rounds | IEEE-CS VIT" };

export default async function RoundsPage({ searchParams }: {
  searchParams: Promise<{ domain?: string }>;
}) {
  const { domain } = await searchParams;
  const selected = CHIPS.find(c => c.id === domain);
  if (!selected) redirect("/domains");

  return (
    <section className={s.stage}>
      <div className={s.wipe} aria-hidden="true" />
      <Round key={selected.id} domain={selected} />
    </section>
  );
}
