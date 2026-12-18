"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { isWipingTo, wipeTo } from "@/components/common/PageWipe";
import { subscribeAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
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
  type ChipDomain,
} from "@/lib/subdomains";
import styles from "./EnrollBoard.module.css";

const Backdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });
const marks = { tech: "bolt", management: "star", design: "heart" } as const;

function formatRoundState(state: string): string {
  return state.replace(/_/g, " ");
}

function Disc({ disc, index }: { disc: ChipDomain; index: number }) {
  const doodle = marks[disc.slug as keyof typeof marks] ?? "bolt";
  return (
    <span className={styles.disc} aria-hidden="true">
      <span className={styles.silver} />
      <span className={styles.glint} />
      <span className={styles.hub} />
      <span
        className={styles.label}
        style={{ fontSize: disc.id === "management" || disc.slug === "management" ? "8.7cqi" : "14cqi" }}
      >
        {disc.name}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none">
          <path d="M2 14Q80 -2 198 6Q90 8 38 18L135 10" fill="none" stroke="currentColor" strokeWidth="4" />
        </svg>
      </span>
      <span className={styles.serial}>CD-ROM<br />700 MB</span>
      <MarkerDoodle kind={doodle} color={disc.ink} weight={8} className="absolute right-[13%] top-[42%] size-[15%]" />
      <span className={styles.volume}>Disc 0{index + 1}</span>
      <svg viewBox="0 0 300 300" className="absolute inset-0 size-full">
        <path id={disc.id + "-rim"} d="M20 150a130 130 0 0 0 260 0" fill="none" />
        <text fontSize="9" letterSpacing="2" fontWeight="800">
          <textPath href={"#" + disc.id + "-rim"} startOffset="50%" textAnchor="middle">
            IEEE-CS VIT • ENROLLMENTS 2027
          </textPath>
        </text>
      </svg>
    </span>
  );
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

  const [active, setActive] = useState(() =>
    arrived ? domains.findIndex((c) => c.id === arrived.id) : -1,
  );
  const [track, setTrack] = useState(0);
  const board = useRef<HTMLElement>(null);
  const loaded = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const [arriving, setArriving] = useState(() => isWipingTo(ROUTES.ENROLL));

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
  const disc = domains[active];
  const sub = disc?.subs[track];
  const key = disc && sub ? `${disc.id}:${sub.id}` : "";
  const existingApp =
    disc && sub
      ? picksSnap.applications.find(
          (a) =>
            a.cycle === config.currentCycle &&
            a.domain_code === disc.id &&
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
  const locked = Boolean(disc && chosen.length >= MAX_DOMAINS && !chosen.includes(disc.id));
  const selectionClosed = !config.flags.enrollment_open || !config.flags.domain_selection_enabled;
  const isMutating = picksSnap.mutatingKey !== null;
  const notSignedIn = picksSnap.authStatus !== "registered";
  const roundTarget = config.activeRoundNumber ?? 1;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    function schedule() {
      timer = window.setTimeout(() => {
        const glints = board.current?.querySelectorAll<HTMLElement>(`.${styles.glint}`);
        if (!motion.matches && !document.hidden && glints?.length) {
          glints[Math.floor(Math.random() * glints.length)].animate([
            { opacity: 0, transform: "scale(0) rotate(-45deg)" },
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0) rotate(45deg)" },
          ], 750);
        }
        schedule();
      }, 3500 + Math.random() * 5000);
    }
    schedule();
    return () => clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    const start = origin.current;
    const target = loaded.current;
    if (!start || !target) return;
    origin.current = null;
    board.current?.scrollIntoView({ block: "start", behavior: "instant" });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = target.getBoundingClientRect();
    const dx = start.left + start.width / 2 - end.left - end.width / 2;
    const dy = start.top + start.height / 2 - end.top - end.height / 2;
    target.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${start.width / end.width}) rotate(8deg)` },
      { transform: "none" },
    ], { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [active]);

  function select(index: number) {
    setArriving(false);
    origin.current = board.current?.querySelector(`[data-disc="${index}"]`)?.getBoundingClientRect() ?? null;
    setTrack(0);
    setActive(index);
    requestAnimationFrame(() => {
      board.current?.querySelector<HTMLButtonElement>(index < 0 ? `[data-disc="${active}"]` : '[data-track="0"]')?.focus({ preventScroll: true });
      if (index < 0) board.current?.querySelector(`[data-disc="${active}"]`)?.scrollIntoView({ block: "nearest" });
    });
  }

  const handleToggle = () => {
    if (!disc || !sub || isMutating || selectionClosed || notSignedIn) return;
    if (existingApp) {
      void removeApplicationPick(existingApp.id).catch(() => {});
    } else {
      void addApplicationPick(disc.id, sub.id).catch(() => {});
    }
  };

  const activeCycleDash = picksSnap.dashboard.filter((a) => a.cycle === config.currentCycle);

  return (
    <section
      ref={board}
      className={styles.board}
      data-arriving={arriving}
      onKeyDown={(e) => {
        if (disc && e.key === "Escape") select(-1);
      }}
    >
      <div className="pointer-events-none absolute inset-0 opacity-55"><Backdrop /></div>
      <Link
        href={ROUTES.DOMAINS}
        onNavigate={(event) => {
          event.preventDefault();
          wipeTo(ROUTES.DOMAINS);
        }}
        className="relative z-10 mb-2 inline-flex min-h-11 w-fit items-center gap-2 px-1 font-marker hover:underline underline-offset-4"
      >
        <MarkerDoodle kind="arrow" weight={3} className="size-7 rotate-180" />
        Back to Domains
      </Link>
      <header className="relative flex flex-wrap items-center justify-between gap-3">
        <h1 className={styles.title}>
          Enroll
          <svg aria-hidden="true" viewBox="0 0 200 20" preserveAspectRatio="none" className="mt-1 block h-4 w-full">
            <path d="M2 10 C40 3 90 16 130 8 S180 4 198 10" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </h1>
        <p aria-live="polite" className="-rotate-2 bg-[#e4f24a] px-3 py-1 font-marker text-sm sm:text-lg">
          {picks.length ? `${chosen.length}/${MAX_DOMAINS} domains · ${picks.length} picked` : "Nothing is selected"}
        </p>
      </header>
      <div className="relative mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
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
        <p role="alert" className="relative mt-2 text-sm font-semibold text-[#d4145a]">
          {picksSnap.error}
        </p>
      )}
      {disc && sub ? (
        <div className={styles.open} style={{ "--ink": disc.ink } as CSSProperties}>
          <button type="button" tabIndex={-1} aria-label="Back to domain selection" className={styles.dismiss} onClick={() => select(-1)} />
          <div ref={loaded} className={styles.loaded}><Disc disc={disc} index={active} /></div>
          <div className={styles.sheet}>
            <div className="flex items-center justify-between">
              <span className="font-chip text-xs">Disc 0{active + 1}</span>
              <button type="button" onClick={() => select(-1)} className="min-h-11 font-marker underline underline-offset-4">All domains</button>
            </div>
            <h2 className={styles.heading}>{disc.name}</h2>
            <p className="mb-2 font-marker">Pick a subdomain</p>
            <div className={styles.tracks}>
              {disc.subs.map((s, i) => (
                <button type="button" key={s.id} data-track={i} aria-pressed={i === track} onClick={() => setTrack(i)}>
                  <span className="font-chip text-xs">0{i + 1}</span> {s.name}
                  {(i === track || picks.includes(`${disc.id}:${s.id}`)) && (
                    <svg aria-hidden="true" className={styles.stroke} viewBox="0 0 180 12" preserveAspectRatio="none">
                      <path pathLength="1" d="M3 8Q73 1 177 5L35 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                  )}
                  {picks.includes(`${disc.id}:${s.id}`) && <span className="ml-auto">✓<span className="sr-only"> picked</span></span>}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="my-4 min-h-20">
              <div key={key} className={styles.notes}>
                <p>{sub.about}</p>
                {sub.tools && <p className="mt-1 text-sm font-bold">{sub.tools}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {added && (
                <Link
                  href={`/rounds?domain=${encodeURIComponent(disc.id)}&round=${roundTarget}`}
                  className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap border-2 border-[#111] bg-[#F7DE55] px-5 font-extrabold uppercase text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5"
                >
                  Go to Round {String(roundTarget).padStart(2, "0")} <MarkerDoodle kind="loopArrow" weight={3} className="size-6 shrink-0" />
                </Link>
              )}
              {notSignedIn ? (
                <Link
                  href={ROUTES.LOGIN}
                  className="inline-flex min-h-12 items-center bg-[#111] px-5 font-extrabold uppercase text-[#f7f3ea] hover:bg-[#333]"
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
                  className={added
                    ? "flex min-h-11 items-center text-sm font-semibold text-[#111]/70 underline underline-offset-4 hover:text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
                    : "min-h-12 bg-[#111] px-5 font-extrabold uppercase text-[#f7f3ea] hover:bg-[#333] disabled:cursor-not-allowed disabled:opacity-50"}
                >
                  {picksSnap.mutatingKey === key
                    ? added
                      ? "Removing…"
                      : "Adding…"
                    : `${added ? "Remove" : "Add"} ${sub.name}`}
                </button>
              )}
            </div>
            {added && dashApp && dashApp.rounds.length > 0 && (
              <div className="mt-3 flex flex-col gap-1">
                {dashApp.rounds.map((r) => (
                  <p key={r.number} className="text-xs font-semibold uppercase tracking-wider opacity-80">
                    Round {String(r.number).padStart(2, "0")}: {formatRoundState(r.state)}
                    {r.result ? ` (${r.result.status}, score ${r.result.score})` : ""}
                  </p>
                ))}
                {hasRoundActivity && (
                  <p className="text-xs opacity-75">Round started — withdrawal locked.</p>
                )}
              </div>
            )}
            {locked && !added && (
              <p className="mt-2 text-sm">Max {MAX_DOMAINS} domains picked. Remove one to add {disc.name}.</p>
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="relative mx-auto mt-4 flex w-fit -rotate-2 items-center gap-2 bg-[#eee6d8]/95 px-2 font-marker text-lg">
            Pick a disc to explore <MarkerDoodle kind="loopArrow" weight={3} className="size-8 rotate-90" />
          </p>
          <div className={styles.collection}>
            {domains.map((item, i) => (
              <button
                type="button"
                key={item.id}
                data-disc={i}
                onClick={() => select(i)}
                style={{ "--ink": item.ink } as CSSProperties}
                aria-label={item.name + (chosen.includes(item.id) ? ", picked" : "")}
              >
                <Disc disc={item} index={i} />
                {chosen.includes(item.id) && <span className={styles.picked}>✓ Picked</span>}
              </button>
            ))}
          </div>
          {activeCycleDash.length > 0 && (
            <div className="relative mx-auto mt-4 w-full max-w-[980px] border-2 border-[#111] bg-[#F7F3EA] p-4 shadow-[4px_4px_0_#111]">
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
        </>
      )}
    </section>
  );
}
