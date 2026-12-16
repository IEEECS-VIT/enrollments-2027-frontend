"use client";

import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { subscribeAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import {
  MAX_DOMAINS,
  addApplicationPick,
  configStore,
  domainsOf,
  findChipDomain,
  picksStateStore,
  refreshApplications,
  refreshPortalConfig,
  removeApplicationPick,
} from "@/lib/subdomains";
import styles from "./EnrollBoard.module.css";

// Tech always sits in the centre.
const SLOT: Record<string, string> = { management: "left", tech: "centre", design: "right" };
const FALLBACK_SLOTS = ["left", "centre", "right"];
const TRACES = [
  "M0 120H190L260 200H420",
  "M1000 120H810L740 200H580",
  "M500 600V430",
  "M0 480H220L300 400H420",
  "M1000 480H780L700 400H580",
];

function formatRoundState(state: string): string {
  return state.replace(/_/g, " ");
}

export function EnrollBoard({ domain }: { domain?: string }) {
  const config = useSyncExternalStore(configStore.subscribe, configStore.get, configStore.server);
  const picksSnap = useSyncExternalStore(
    picksStateStore.subscribe,
    picksStateStore.get,
    picksStateStore.server,
  );
  const domains = config.domains;
  const arrived = findChipDomain(domains, domain);

  // From Apply: stay on that chip. From Enroll: power on, then show every chip.
  const [focus, setFocus] = useState<string | null>(arrived?.id ?? null);
  const [hovered, setHovered] = useState<string | null>(null);
  const pc = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    void refreshPortalConfig();
    void refreshApplications();
    const unsub = subscribeAuth(() => {
      void refreshApplications();
    });
    return unsub;
  }, []);

  const picks = picksSnap.picks;
  const chosen = domainsOf(picks);
  const chip = findChipDomain(domains, focus) ?? (focus ? findChipDomain(domains, domain) : undefined);
  const sub = chip?.subs.find((s) => s.id === hovered || s.slug === hovered) ?? chip?.subs[0];
  const key = chip && sub ? `${chip.id}:${sub.id}` : "";
  const existingApp = chip && sub
    ? picksSnap.applications.find(
        (a) =>
          a.cycle === config.currentCycle &&
          a.domain_code === chip.id &&
          a.subdomain_code === sub.id,
      )
    : undefined;
  const dashApp = existingApp
    ? picksSnap.dashboard.find((d) => d.id === existingApp.id)
    : undefined;
  const hasRoundActivity = Boolean(
    dashApp?.rounds.some((r) => r.started_at !== null || r.result !== null),
  );
  const added = Boolean(existingApp) || picks.includes(key);
  const locked = !!chip && chosen.length >= MAX_DOMAINS && !chosen.includes(chip.id);
  const selectionClosed = !config.flags.enrollment_open || !config.flags.domain_selection_enabled;
  const isMutating = picksSnap.mutatingKey !== null;
  const notSignedIn = picksSnap.authStatus !== "registered";
  const roundTarget = config.activeRoundNumber ?? 1;

  // A short pause, so crossing other cores on the way to the box changes nothing.
  const hover = (id: string) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHovered(id), 140);
  };

  const back = () => {
    setFocus(null);
    setHovered(null);
  };

  // The computer stays put; only its eyes turn towards the pointer.
  const watch = (e: PointerEvent<HTMLElement>) => {
    const el = pc.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - box.top - 50, e.clientX - box.left - box.width / 2);
    el.style.setProperty("--ex", `${Math.cos(angle) * 8}px`);
    el.style.setProperty("--ey", `${Math.sin(angle) * 8}px`);
  };

  const handleToggle = () => {
    if (!chip || !sub || isMutating || selectionClosed || notSignedIn) return;
    if (existingApp) {
      void removeApplicationPick(existingApp.id).catch(() => {});
    } else {
      void addApplicationPick(chip.id, sub.id).catch(() => {});
    }
  };

  const activeCycleDash = picksSnap.dashboard.filter((a) => a.cycle === config.currentCycle);

  return (
    <section
      onPointerMove={watch}
      onKeyDown={(e) => e.key === "Escape" && back()}
      className="relative flex-1 overflow-hidden bg-[#EEE6D8] px-5 py-8 max-md:pb-32 md:px-12"
    >
      <h1 className="text-5xl font-extrabold uppercase leading-none md:text-7xl">Enroll</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="font-bold" aria-live="polite">
          {chosen.length}/{MAX_DOMAINS} domains, {picks.length}{" "}
          {picks.length === 1 ? "subdomain" : "subdomains"} picked
        </p>
        {picksSnap.loading && <span className="text-sm opacity-70">Syncing…</span>}
        {picksSnap.authStatus === "signed_out" && (
          <Link href={ROUTES.LOGIN} className="font-marker text-sm underline underline-offset-4">
            Log in with Google to save picks →
          </Link>
        )}
        {picksSnap.authStatus === "registration_required" && (
          <Link href={ROUTES.LOGIN} className="font-marker text-sm underline underline-offset-4">
            Complete your profile to enroll →
          </Link>
        )}
        {picksSnap.authStatus === "not_listed" && (
          <span className="text-sm font-semibold text-[#d4145a]">
            Account not on enrollment list.
          </span>
        )}
        {selectionClosed && (
          <span className="text-sm font-semibold text-[#d4145a]">
            {!config.flags.enrollment_open
              ? "Enrollment is currently closed."
              : "Domain selection is currently disabled."}
          </span>
        )}
      </div>

      {picksSnap.error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-[#d4145a]">
          {picksSnap.error}
        </p>
      )}

      {!chip && (
        <p className="mt-2 flex w-fit -rotate-1 items-center gap-1 font-marker text-base">
          Pick a chip to explore
          <MarkerDoodle kind="loopArrow" weight={2.5} className="size-8 rotate-90" />
        </p>
      )}

      <div className={styles.board} data-focus={!!focus}>
        <svg aria-hidden="true" viewBox="0 0 1000 600" preserveAspectRatio="none" className={styles.traces}>
          {TRACES.map((d) => (
            <path key={d} d={d} />
          ))}
          {focus && TRACES.map((d) => <path key={`p${d}`} d={d} pathLength={100} className={styles.current} />)}
        </svg>

        {domains.map((c, idx) => {
          const selected = chip?.id === c.id;
          const faded = !!chip && !selected;
          const slot = SLOT[c.slug] ?? FALLBACK_SLOTS[idx % FALLBACK_SLOTS.length];
          return (
            <div
              key={c.id}
              inert={faded}
              data-slot={slot}
              data-selected={selected}
              data-faded={faded}
              data-arrived={arrived?.id === c.id}
              className={styles.chip}
              style={{ "--ink": c.ink } as CSSProperties}
            >
              <button
                type="button"
                className={styles.label}
                onClick={() => {
                  setFocus(c.id);
                  setHovered(null);
                }}
              >
                {c.name}
              </button>
              <div className={styles.cores}>
                {c.subs.map((s, i) => {
                  const subKey = `${c.id}:${s.id}`;
                  const on = picks.includes(subKey);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={styles.core}
                      data-on={on}
                      data-active={selected && s.id === sub?.id}
                      style={{ animationDelay: `${0.7 + i * 0.25}s` }}
                      onPointerEnter={() => hover(s.id)}
                      onPointerLeave={() => clearTimeout(timer.current)}
                      onFocus={() => setHovered(s.id)}
                      onClick={() => {
                        setFocus(c.id);
                        setHovered(s.id);
                      }}
                    >
                      {s.name}
                      {on ? " ✓" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {chip && sub && (
          <>
            <aside className={styles.sheet} aria-live="polite">
              <p className="font-marker">{chip.name}</p>
              <h2 className="text-3xl font-extrabold uppercase">{sub.name}</h2>
              <p className="mt-2">{sub.about}</p>
              {sub.tools && <p className="mt-1 text-sm opacity-75">{sub.tools}</p>}

              {notSignedIn ? (
                <Link
                  href={ROUTES.LOGIN}
                  className="mt-4 inline-block bg-[#111] px-5 py-3 text-sm font-extrabold uppercase tracking-[0.18em] text-[#F7F3EA]"
                >
                  Log in to Apply →
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={
                    isMutating ||
                    selectionClosed ||
                    (!added && locked) ||
                    (added && hasRoundActivity)
                  }
                  aria-pressed={added}
                  onClick={handleToggle}
                  className="mt-4 cursor-pointer bg-[#111] px-5 py-3 text-sm font-extrabold uppercase tracking-[0.18em] text-[#F7F3EA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {picksSnap.mutatingKey === key
                    ? added
                      ? "Removing…"
                      : "Adding…"
                    : `${added ? "Remove" : "Add"} ${sub.name}`}
                </button>
              )}

              {!notSignedIn && !locked && !added && !picks.length && !selectionClosed && (
                <span className="ml-3 inline-flex -rotate-3 items-center gap-1 font-marker text-sm">
                  <MarkerDoodle kind="arrow" weight={2.5} className="size-6 rotate-180" />
                  Start here
                </span>
              )}

              {added && (
                <div className="mt-3 flex flex-col gap-1">
                  {dashApp?.rounds.map((r) => (
                    <p key={r.number} className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      Round {String(r.number).padStart(2, "0")}: {formatRoundState(r.state)}
                      {r.result ? ` (${r.result.status}, score ${r.result.score})` : ""}
                    </p>
                  ))}
                  {hasRoundActivity && (
                    <p className="text-xs opacity-75">Round started — withdrawal locked.</p>
                  )}
                  <Link
                    href={`/rounds?domain=${encodeURIComponent(chip.id)}&round=${roundTarget}`}
                    className="flex min-h-11 w-fit -rotate-2 items-center gap-2 font-marker text-lg underline decoration-2 underline-offset-4"
                  >
                    Go to Round {String(roundTarget).padStart(2, "0")}
                    <MarkerDoodle kind="loopArrow" weight={2.5} className="size-8" />
                  </Link>
                </div>
              )}

              {locked && !added && (
                <p className="mt-2 text-sm">
                  Both sockets are full. Remove a domain to add {chip.name}.
                </p>
              )}
            </aside>
            <div ref={pc} className={styles.pc}>
              <div className={styles.screen} style={{ borderColor: chip.ink }}>
                <div className={styles.eyes} aria-hidden="true">
                  <i />
                  <i />
                </div>
                <button type="button" onClick={back} className={styles.back}>
                  ← All domains
                </button>
              </div>
              <div className={styles.stand} />
            </div>
          </>
        )}
      </div>

      {!chip && activeCycleDash.length > 0 && (
        <div className="mx-auto mt-4 max-w-[980px] border-2 border-[#111] bg-[#F7F3EA] p-4 shadow-[4px_4px_0_#111]">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em]">
            Your Applications ({config.currentCycle})
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {activeCycleDash.map((app) => {
              const dom = findChipDomain(domains, app.domain_code);
              const subName =
                dom?.subs.find((s) => s.id === app.subdomain_code)?.name ?? app.subdomain_code;
              const activeRound =
                app.rounds.find((r) => r.status === "active") ?? app.rounds[app.rounds.length - 1];
              return (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 border border-[#111]/30 bg-white px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {dom?.name ?? app.domain_code} · {subName}
                    </p>
                    <p className="text-xs opacity-75">
                      {activeRound
                        ? `Round ${String(activeRound.number).padStart(2, "0")}: ${formatRoundState(activeRound.state)}${
                            activeRound.result
                              ? ` · Score ${activeRound.result.score}`
                              : ""
                          }`
                        : `Status: ${app.status.replace(/_/g, " ")}`}
                    </p>
                  </div>
                  <Link
                    href={`/rounds?domain=${encodeURIComponent(app.domain_code)}&round=${activeRound?.number ?? roundTarget}`}
                    className="font-marker text-sm underline underline-offset-4"
                  >
                    Open →
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
