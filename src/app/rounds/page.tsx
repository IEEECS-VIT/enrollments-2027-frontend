import Link from "next/link";
import { redirect } from "next/navigation";
import { CHIPS } from "@/lib/subdomains";
import { Round } from "./Round";
import { Sky } from "./Sky";
import s from "./rounds.module.css";

export const metadata = { title: "Round 01 | IEEE-CS VIT" };

// Stub until the rounds API accepts a Firebase ID token as a Bearer token.
function roundOneStatus(): "draft" | "active" | "closed" {
  return process.env.NODE_ENV === "development" ? "active" : "draft";
}

export default async function RoundsPage({ searchParams }: {
  searchParams: Promise<{ domain?: string }>;
}) {
  const { domain } = await searchParams;
  const selected = CHIPS.find(c => c.id === domain);
  if (!selected) redirect("/domains");
  const open = roundOneStatus() === "active";

  return (
    <section className={s.stage}>
      {!open && <Sky />}
      <div className={s.wipe} aria-hidden="true" />
      {open ? (
        <Round key={selected.id} domain={selected} />
      ) : (
        <article className={s.window}>
          <div className={s.bar}>Round 01 / {selected.name}</div>
          <div className={s.body}>
            <h1>Round 01 is unavailable</h1>
            <p>Check back when the round opens for all domains.</p>
            <Link href="/domains" className={s.primary}>Back to domains →</Link>
          </div>
        </article>
      )}
    </section>
  );
}
