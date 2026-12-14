import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CHIPS } from "@/lib/subdomains";
import { questions } from "./questions";
import { Round } from "./Round";
import { Sky } from "./Sky";
import s from "./rounds.module.css";

export const metadata = { title: "Round 01 | IEEE-CS VIT" };

async function canStart(domain: string, demo?: string) {
  const endpoint = process.env.ROUND_ACCESS_URL;
  if (!endpoint) return process.env.NODE_ENV === "development" && demo === "open";

  try {
    const url = new URL(endpoint);
    url.searchParams.set("domain", domain);
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      headers: { cookie: (await headers()).get("cookie") ?? "" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const { allowed, opensAt } = await response.json();
    return allowed === true && typeof opensAt === "string" && Date.parse(opensAt) <= Date.now();
  } catch {
    return false;
  }
}

export default async function RoundsPage({ searchParams }: {
  searchParams: Promise<{ domain?: string; demo?: string }>;
}) {
  const { domain, demo } = await searchParams;
  const selected = CHIPS.find(c => c.id === domain);
  if (!selected) redirect("/domains");
  // Keep the time slot gate in production, but let local development preview the round.
  const open = process.env.NODE_ENV === "development" || await canStart(selected.id, demo);

  return (
    <section className={s.stage}>
      {!open && <Sky />}
      <div className={s.wipe} aria-hidden="true" />
      {open ? (
        <Round key={selected.id} domain={selected} list={questions[selected.id]} />
      ) : (
        <article className={s.window}>
          <div className={s.bar}>Round 01 / {selected.name}</div>
          <div className={s.body}>
            <h1>Coming soon</h1>
            <p>You can’t access this round yet. Check back when your time slot opens.</p>
            <Link href="/domains" className={s.primary}>Back to domains →</Link>
          </div>
        </article>
      )}
    </section>
  );
}
