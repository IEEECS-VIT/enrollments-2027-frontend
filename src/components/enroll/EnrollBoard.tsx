"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { isWipingTo, wipeTo } from "@/components/common/PageWipe";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import { ApiError } from "@/lib/api";
import { useAuthState } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import {
  enrollSubdomain,
  refreshDashboard,
  removeApplication,
  usePortalData,
} from "@/lib/portal";
import {
  CHIPS,
  MAX_DOMAINS,
  currentCycleApplications,
  matchesChipDomain,
  matchesChipSubdomain,
} from "@/lib/subdomains";
import styles from "./EnrollBoard.module.css";

const Backdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });
const marks = { tech: "bolt", management: "star", design: "heart" } as const;

function formatEnrollError(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return err instanceof Error ? err.message : "Something went wrong. Please try again.";
  }
  switch (err.detail) {
    case "enrollment_closed":
      return "Enrollment is currently closed.";
    case "domain_selection_disabled":
      return "Domain selection is currently disabled.";
    case "invalid_domain":
    case "invalid_subdomain":
      return "This domain or subdomain is not active in the portal catalog yet.";
    case "application_already_exists":
      return "You have already applied to this subdomain.";
    case "domain_limit_exceeded":
      return `Max ${MAX_DOMAINS} domains can be selected.`;
    case "application_has_activity":
    case "application_not_in_progress":
    case "application_changed_or_started":
      return "Cannot withdraw after round activity has started.";
    default:
      return err.detail;
  }
}

function Disc({ disc, index }: { disc: typeof CHIPS[number]; index: number }) {
  return (
    <span className={styles.disc} aria-hidden="true">
      <span className={styles.silver} />
      <span className={styles.glint} />
      <span className={styles.hub} />
      <span className={styles.label} style={{ fontSize: disc.id === "management" ? "8.7cqi" : "14cqi" }}>
        {disc.name}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none">
          <path d="M2 14Q80 -2 198 6Q90 8 38 18L135 10" fill="none" stroke="currentColor" strokeWidth="4" />
        </svg>
      </span>
      <span className={styles.serial}>CD-ROM<br />700 MB</span>
      <MarkerDoodle kind={marks[disc.id]} color={disc.ink} weight={8} className="absolute right-[13%] top-[42%] size-[15%]" />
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
  const [active, setActive] = useState(CHIPS.findIndex((c) => c.id === domain));
  const [track, setTrack] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const board = useRef<HTMLElement>(null);
  const loaded = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const [arriving, setArriving] = useState(() => isWipingTo(ROUTES.ENROLL));

  const auth = useAuthState();
  const portal = usePortalData();
  const apps = currentCycleApplications(portal.dashboard, portal.config);
  const findApp = (domainId: string, subId: string) =>
    apps.find((a) => matchesChipDomain(a.domain_code, domainId) && matchesChipSubdomain(a.subdomain_code, subId));

  const chosen = CHIPS.filter((c) => apps.some((a) => matchesChipDomain(a.domain_code, c.id))).map((c) => c.id);
  const disc = CHIPS[active];
  const sub = disc?.subs[track];
  const key = disc && sub ? `${disc.id}:${sub.id}` : "";
  const matchedApp = disc && sub ? findApp(disc.id, sub.id) : undefined;
  const added = Boolean(matchedApp);
  const hasActivity = Boolean(matchedApp?.rounds.some((r) => r.started_at !== null || r.result !== null));
  const locked = disc && chosen.length >= MAX_DOMAINS && !chosen.includes(disc.id);

  const enrollmentOpen = portal.config?.flags.enrollment_open ?? true;
  const selectionEnabled = portal.config?.flags.domain_selection_enabled ?? true;
  const canModify = enrollmentOpen && selectionEnabled;
  const activeRoundNumber = portal.config?.active_round?.number ?? 1;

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
    setActionError(null);
    origin.current = board.current?.querySelector(`[data-disc="${index}"]`)?.getBoundingClientRect() ?? null;
    setTrack(0);
    setActive(index);
    requestAnimationFrame(() => {
      board.current?.querySelector<HTMLButtonElement>(index < 0 ? `[data-disc="${active}"]` : '[data-track="0"]')?.focus({ preventScroll: true });
      if (index < 0) board.current?.querySelector(`[data-disc="${active}"]`)?.scrollIntoView({ block: "nearest" });
    });
  }

  async function handleToggle() {
    if (!disc || !sub || busy) return;
    if (auth.status !== "registered") {
      wipeTo(ROUTES.LOGIN);
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      if (matchedApp) {
        await removeApplication(matchedApp.id);
      } else {
        await enrollSubdomain(disc.id, sub.id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.detail === "application_already_exists") {
        await refreshDashboard().catch(() => {});
      } else {
        setActionError(formatEnrollError(err));
      }
    } finally {
      setBusy(false);
    }
  }

  const statusText =
    auth.status === "loading" || portal.dashboardLoading
      ? "Syncing…"
      : auth.status !== "registered"
        ? "Sign in to enroll"
        : apps.length
          ? `${chosen.length}/${MAX_DOMAINS} domains · ${apps.length} picked`
          : "Nothing is selected";

  return (
    <section ref={board} className={styles.board} data-arriving={arriving} onKeyDown={(e) => {
      if (disc && e.key === "Escape") select(-1);
    }}>
      <div className="pointer-events-none absolute inset-0 opacity-55"><Backdrop /></div>
      <Link href={ROUTES.DOMAINS} onNavigate={(event) => {
        event.preventDefault();
        wipeTo(ROUTES.DOMAINS);
      }} className="relative z-10 mb-2 inline-flex min-h-11 w-fit items-center gap-2 px-1 font-marker hover:underline underline-offset-4">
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
          {statusText}
        </p>
      </header>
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
              {disc.subs.map((s, i) => {
                const picked = Boolean(findApp(disc.id, s.id));
                return (
                  <button
                    type="button"
                    key={s.id}
                    data-track={i}
                    aria-pressed={i === track}
                    onClick={() => {
                      setTrack(i);
                      setActionError(null);
                    }}
                  >
                    <span className="font-chip text-xs">0{i + 1}</span> {s.name}
                    {(i === track || picked) && (
                      <svg aria-hidden="true" className={styles.stroke} viewBox="0 0 180 12" preserveAspectRatio="none">
                        <path pathLength="1" d="M3 8Q73 1 177 5L35 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                      </svg>
                    )}
                    {picked && <span className="ml-auto">✓<span className="sr-only"> picked</span></span>}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite" className="my-4 min-h-20">
              <div key={key} className={styles.notes}>
                <p>{sub.about}</p>
                <p className="mt-1 text-sm font-bold">{sub.tools}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {added && (
                <Link href={`/rounds?domain=${disc.id}`}
                  className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap border-2 border-[#111] bg-[#F7DE55] px-5 font-extrabold uppercase text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5">
                  Go to Round {String(activeRoundNumber).padStart(2, "0")} <MarkerDoodle kind="loopArrow" weight={3} className="size-6 shrink-0" />
                </Link>
              )}
              {auth.status !== "registered" && auth.status !== "loading" ? (
                <button
                  type="button"
                  onClick={() => wipeTo(ROUTES.LOGIN)}
                  className="min-h-12 bg-[#111] px-5 font-extrabold uppercase text-[#f7f3ea] hover:bg-[#333]"
                >
                  Sign in to add {sub.name}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy || auth.status === "loading" || (!added && (locked || !canModify)) || (added && (hasActivity || !canModify))}
                  aria-pressed={added}
                  onClick={() => void handleToggle()}
                  className={added
                    ? "flex min-h-11 items-center text-sm font-semibold text-[#111]/70 underline underline-offset-4 hover:text-[#111] disabled:opacity-40"
                    : "min-h-12 bg-[#111] px-5 font-extrabold uppercase text-[#f7f3ea] hover:bg-[#333] disabled:opacity-50"}
                >
                  {busy ? (added ? "Removing…" : "Adding…") : added ? `Remove ${sub.name}` : `Add ${sub.name}`}
                </button>
              )}
            </div>
            {locked && <p className="mt-2 text-sm">Max {MAX_DOMAINS} domains picked. Remove one to add {disc.name}.</p>}
            {added && hasActivity && <p className="mt-2 text-sm text-[#111]/75">Round activity started — application cannot be withdrawn.</p>}
            {!enrollmentOpen && <p className="mt-2 text-sm text-[#d4145a]">Enrollment is currently closed.</p>}
            {enrollmentOpen && !selectionEnabled && <p className="mt-2 text-sm text-[#d4145a]">Domain selection is currently disabled.</p>}
            {actionError && <p role="alert" className="mt-2 text-sm font-semibold text-[#d4145a]">{actionError}</p>}
          </div>
        </div>
      ) : (
        <>
          <p className="relative mx-auto mt-4 flex w-fit -rotate-2 items-center gap-2 bg-[#eee6d8]/95 px-2 font-marker text-lg">
            Pick a disc to explore <MarkerDoodle kind="loopArrow" weight={3} className="size-8 rotate-90" />
          </p>
          <div className={styles.collection}>
            {CHIPS.map((item, i) => (
              <button type="button" key={item.id} data-disc={i} onClick={() => select(i)}
                style={{ "--ink": item.ink } as CSSProperties} aria-label={item.name + (chosen.includes(item.id) ? ", picked" : "")}>
                <Disc disc={item} index={i} />
                {chosen.includes(item.id) && <span className={styles.picked}>✓ Picked</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
