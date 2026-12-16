import { redirect } from "next/navigation";
import { API_BASE_URL, ApiError } from "@/lib/api";
import { CHIPS, findChipDomain, normalizeDomainSlug } from "@/lib/subdomains";
import type { ConfigResponse, RoundStatus, RoundStatusResponse } from "@/types/api";
import { Round } from "./Round";
import s from "./rounds.module.css";

export const metadata = { title: "Rounds | IEEE-CS VIT" };

async function fetchRoundStatusServer(roundId: number): Promise<RoundStatus | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/rounds/${roundId}/status`, {
      cache: "no-store",
    });
    if (res.status === 404) return "draft";
    if (!res.ok) return null;
    const data = (await res.json()) as RoundStatusResponse;
    return data.status;
  } catch {
    return null;
  }
}

async function fetchConfigDomainsServer(): Promise<{ code: string; slug: string }[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/config`, { cache: "no-store" });
    if (!res.ok) throw new ApiError(res.status, null);
    const data = (await res.json()) as ConfigResponse;
    if (data.domains.length > 0) {
      return data.domains.map((d) => ({ code: d.code, slug: normalizeDomainSlug(d.code) }));
    }
  } catch {
    // Fall back to static domain list when backend is unreachable during SSR.
  }
  return CHIPS.map((c) => ({ code: c.id, slug: c.slug }));
}

export default async function RoundsPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string; round?: string }>;
}) {
  const { domain, round } = await searchParams;
  const parsedRound = round ? Number.parseInt(round, 10) : 1;
  const roundId = Number.isInteger(parsedRound) && parsedRound >= 1 ? parsedRound : 1;

  const [domains, initialStatus] = await Promise.all([
    fetchConfigDomainsServer(),
    fetchRoundStatusServer(roundId),
  ]);

  const fallbackMatch = findChipDomain(CHIPS, domain);
  const matched =
    domains.find(
      (d) =>
        Boolean(domain) &&
        (d.code === domain ||
          d.code.toLowerCase() === domain?.toLowerCase() ||
          d.slug === normalizeDomainSlug(domain ?? "")),
    ) ?? (fallbackMatch ? { code: fallbackMatch.id, slug: fallbackMatch.slug } : undefined);

  if (!matched) redirect("/domains");

  return (
    <section className={s.stage}>
      <div className={s.wipe} aria-hidden="true" />
      <Round
        key={`${matched.code}:${roundId}`}
        domainSlug={matched.code}
        roundId={roundId}
        initialStatus={initialStatus}
      />
    </section>
  );
}
