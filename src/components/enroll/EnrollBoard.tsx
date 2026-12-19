"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useConfig } from "@/lib/usePortal";
import { useEnrollmentPhase, type Phase } from "./useEnrollmentPhase";
import { useApplications } from "./useApplications";
import { isWipingTo, wipeTo } from "@/components/common/PageWipe";
import { ROUTES } from "@/lib/siteConfig";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import { catalogue, MAX_DOMAINS, type DiscInfo } from "@/lib/subdomains";
import styles from "./EnrollBoard.module.css";

const Backdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });
const marks = { tech: "bolt", management: "star", design: "heart" } as const;

function Disc({ disc, index }: { disc: DiscInfo; index: number }) {
  const rim = useId();
  return (
    <span className={styles.disc} aria-hidden="true">
      <span className={styles.silver} />
      <span className={styles.glint} />
      <span className={styles.hub} />
      <span className={styles.label} style={{ fontSize: disc.name.length > 7 ? "8.7cqi" : "14cqi" }}>
        {disc.name}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none">
          <path d="M2 14Q80 -2 198 6Q90 8 38 18L135 10" fill="none" stroke="currentColor" strokeWidth="4" />
        </svg>
      </span>
      <span className={styles.serial}>CD-ROM<br />700 MB</span>
      <MarkerDoodle kind={marks[disc.style]} color={disc.ink} weight={8} className="absolute right-[13%] top-[42%] size-[15%]" />
      <span className={styles.volume}>Disc 0{index + 1}</span>
      <svg viewBox="0 0 300 300" className="absolute inset-0 size-full">
        <path id={rim} d="M20 150a130 130 0 0 0 260 0" fill="none" />
        <text fontSize="9" letterSpacing="2" fontWeight="800">
          <textPath href={"#" + rim} startOffset="50%" textAnchor="middle">
            IEEE-CS VIT • ENROLLMENTS 2027
          </textPath>
        </text>
      </svg>
    </span>
  );
}

<<<<<<< Updated upstream
/** `domain` opens that disc; `sub` (one of its subdomain ids) selects that track. */
export function EnrollBoard({ domain, sub: initialSub }: { domain?: string; sub?: string }) {
  const [active, setActive] = useState(() => CHIPS.findIndex((c) => c.id === domain));
  const [track, setTrack] = useState(() => {
    const subs: readonly { id: string }[] = CHIPS.find((c) => c.id === domain)?.subs ?? [];
    return Math.max(0, subs.findIndex((s) => s.id === initialSub));
  });
=======
function BrokenDisc({ index, cleared, disc }: { index: number; cleared: boolean; disc: DiscInfo }) {
  const foil = useId();
  return (
    <span aria-hidden="true">
      {cleared && (
        <svg viewBox="0 0 100 100" className={styles.sweep} fill="none">
          <circle cx="50" cy="50" r="48" fill="#fff9e933" strokeWidth="3" strokeDasharray="72 9 34 3 19 41 85 39" />
          <path strokeWidth=".55" d="M3 57A48 48 0 0 1 71 7M95 33A48 48 0 0 1 54 98M12 76Q30 95 51 95"/>
          <path strokeWidth=".35" d="M13 33Q28 72 73 78M11 41Q28 76 64 81M15 53Q31 80 56 83M34 55Q49 69 76 73"/>
        </svg>
      )}
      <span className={styles.broken}>
        {cleared && (
          <>
            <span className={styles.rimChip}><Disc disc={disc} index={index} /></span>
            <span className={styles.hubChip}><span className={styles.hub} /></span>
          </>
        )}
        {!cleared && [styles.left, styles.right].map(side => (
          <span key={side} className={side}>
            <Disc disc={disc} index={index} />
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" fill="none" stroke="#211e25">
              <path strokeWidth="1.2" d="M65 0 54 16 57 19 47 34 52 33 49 45 51 56 44 67 47 69 39 82 41 84 31 100"/>
              <path strokeWidth=".52" d="M47 34 34 38 32 36 17 41M54 16 50 11 43 10 38 1M44 67 57 63 61 66 77 61M39 82 31 79 26 82 13 77"/>
              <path strokeWidth=".24" d="M34 38 29 46 21 50M61 66 68 78 74 80 81 90M57 19 67 21 71 17 89 14M31 79 28 72 19 66"/>
            </svg>
          </span>
        ))}
        <svg viewBox="0 0 100 100" className={styles.debris}>
          <defs>
            <linearGradient id={foil} x2="75%" y2="100%">
              <stop stopColor="#9898ab"/><stop offset=".35" stopColor="#fff"/>
              <stop offset=".5" stopColor="#95e6ef"/><stop offset=".72" stopColor="#fff4af"/>
              <stop offset="1" stopColor="var(--ink)"/>
            </linearGradient>
          </defs>
          <g fill={`url(#${foil})`} stroke="#242128" strokeWidth=".45">
            {cleared && <>
              <path d="M31 79 36 71 35 76 42 80 33 86Z M46 82 49 78 50 81Z M24 75 29 73 28 77Z"/>
              <path d="M60 75 69 70 66 78 63 77 61 81Z M49 66 53 61 55 68Z M17 69 20 68 19 72Z"/>
              <path d="M31 89 35 88 34 91Z M47 72 49 71 49 73Z M55 95 57 92 58 95Z M72 61 76 59 74 64Z"/>
              <path fill="var(--ink)" d="M32 80 36 77 39 80 35 79 33 82Z M63 76 68 72 65 76Z" stroke="none"/>
            </>}
            <path d="M25 91 31 88 29 98Z"/><path d="M37 95 45 89 48 94Q43 96 37 95Z"/>
            <path d="M53 81 58 86 52 88 50 85Z"/><path d="M60 93 64 91 63 94Z"/>
            <path d="M40 74 44 69 43 77Z"/><path d="M52 30 57 25 56 32Z"/>
            <path d="M65 10 70 6 68 12Z"/><path d="M20 84 22 85 19 87Z"/>
          </g>
        </svg>
      </span>
    </span>
  );
}

export function EnrollBoard({ domain, subdomain, preview }: { domain?: string; subdomain?: string; preview?: Phase }) {
  const { config, error, loading, refresh } = useConfig();
  const phase = useEnrollmentPhase(preview);
  const applications = useApplications();
  const discs = catalogue(config);
  const [selected, setSelected] = useState(domain);
  const [subcode, setSubcode] = useState(subdomain);
  const active = discs.findIndex(d => d.id === selected);
  const track = Math.max(0, discs[active]?.subs.findIndex(t => t.id === subcode) ?? 0);
>>>>>>> Stashed changes
  const board = useRef<HTMLElement>(null);
  const loaded = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const [arriving, setArriving] = useState(() => isWipingTo(ROUTES.ENROLL));
  const published = config?.domains.some(d => d.subdomains.length);
  const open = phase === "open" && published && config?.current_cycle != null && config.flags.enrollment_open && config.flags.domain_selection_enabled;
  const list = applications.current?.list.filter(a => a.cycle === config?.current_cycle) ?? [];
  const dashboard = applications.current?.dashboard.applications ?? [];
  const chosen = [...new Set(list.map(a => a.domain_code))];
  const disc = discs[active];
  const sub = disc?.subs[track];
  const key = JSON.stringify([disc?.id, sub?.id]);
  const existing = list.find(a => a.domain_code === disc?.id && a.subdomain_code === sub?.id);
  const added = Boolean(existing);
  const locked = disc && chosen.length >= MAX_DOMAINS && !chosen.includes(disc.id);
  const started = dashboard.find(a => a.id === existing?.id)?.rounds.some(r => r.started_at);
  const writable = open && !error && !loading && applications.current && !applications.error;
  const closed = !!applications.current && published && !open && !loading && !error;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    function schedule() {
      timer = window.setTimeout(() => {
        const glints = board.current?.querySelectorAll<HTMLElement>(`:is(button:enabled, .${styles.loaded}) .${styles.glint}`);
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
    setSubcode(undefined);
    setSelected(discs[index]?.id);
    requestAnimationFrame(() => {
      board.current?.querySelector<HTMLButtonElement>(index < 0 ? `[data-disc="${active}"]` : '[data-track="0"]')?.focus({ preventScroll: true });
      if (index < 0) board.current?.querySelector(`[data-disc="${active}"]`)?.scrollIntoView({ block: "nearest" });
    });
  }

  const hint = error || applications.error || (!config ? "Checking enrollment status..."
    : !published ? "Preview only. No domains are currently open for applications."
    : !open ? "Domain selection is closed."
    : !applications.user ? "Sign in to apply."
    : !applications.current ? "Loading applications..." : "Pick a disc to explore");

  return (
    <>
    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(-1*var(--navbar-height))] bg-[#eee6d8]">
      <div className="absolute inset-0 opacity-55"><Backdrop /></div>
    </div>
    <section ref={board} className={styles.board} data-arriving={arriving} onKeyDown={(e) => {
      if (disc && e.key === "Escape") select(-1);
    }}>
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
          {list.length ? `${chosen.length}/${MAX_DOMAINS} domains / ${list.length} picked` : "Nothing is selected"}
        </p>
      </header>
      <div className="relative mt-3 flex flex-wrap items-center gap-4">
        <button type="button" className="min-h-11 font-bold underline" disabled={applications.busy || loading}
          onClick={() => { refresh(); if (applications.user) applications.refresh(); }}>
          {applications.busy || loading ? "Updating..." : "Refresh status"}
        </button>
        {open && !applications.user && <Link className="font-bold underline" href="/login">Log in to apply</Link>}
        {dashboard.map(a => (
          <Link key={a.id} href={"/rounds?application=" + encodeURIComponent(a.id)}
            className="border-2 bg-[#ffde58] px-3 py-2 font-bold shadow-[3px_3px_0_#111]">
            {a.cycle} / {a.subdomain_code} / {a.status.replaceAll("_", " ")} - View rounds
          </Link>
        ))}
      </div>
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
            <p className="mb-2 font-semibold" role="status">{writable ? "Pick a subdomain" : hint}</p>
            <div className={styles.tracks}>
              {disc.subs.map((s, i) => (
                <button type="button" key={s.id} data-track={i} aria-pressed={i === track} onClick={() => setSubcode(s.id)}>
                  <span className="font-chip text-xs">0{i + 1}</span> {s.name}
                  {(i === track || list.some(a => a.domain_code === disc.id && a.subdomain_code === s.id)) && (
                    <svg aria-hidden="true" className={styles.stroke} viewBox="0 0 180 12" preserveAspectRatio="none">
                      <path pathLength="1" d="M3 8Q73 1 177 5L35 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                  )}
                  {list.some(a => a.domain_code === disc.id && a.subdomain_code === s.id) && <span className="ml-auto">✓<span className="sr-only"> picked</span></span>}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="my-4 min-h-20">
              <div key={key} className={styles.notes}>
                <p>{sub.about}</p>
                <p className="mt-1 text-sm font-bold">{sub.tools}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {existing && (
                <Link href={"/rounds?application=" + encodeURIComponent(existing.id)}
                  className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap border-2 border-[#111] bg-[#F7DE55] px-5 font-extrabold uppercase text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5">
                  View rounds <MarkerDoodle kind="loopArrow" weight={3} className="size-6 shrink-0" />
                </Link>
              )}
              {writable && !started && <button type="button" disabled={locked || applications.busy}
                onClick={() => applications.change(disc.id, sub.id, existing)}
                className={added
                  ? "flex min-h-11 items-center text-sm font-semibold text-[#111]/70 underline underline-offset-4 hover:text-[#111]"
                  : "min-h-12 bg-[#111] px-5 font-extrabold uppercase text-[#f7f3ea] hover:bg-[#333] disabled:opacity-50"}>
                {added ? "Remove" : "Add"} {sub.name}
              </button>}
            </div>
            {writable && locked && <p className="mt-2 text-sm">You’ve picked two domains. Remove all picks from one to add {disc.name}.</p>}
          </div>
        </div>
      ) : (
        <>
          <p className="relative mx-auto mt-4 flex w-fit items-center gap-2 bg-[#eee6d8]/95 px-2 text-center text-base font-semibold">
            <span role="status">{hint}</span> {writable && <MarkerDoodle kind="loopArrow" weight={3} className="size-8 rotate-90" />}
          </p>
          <div className={styles.collection}>
            {discs.map((item, i) => closed && !chosen.includes(item.id) ? (
              <button type="button" disabled key={item.id} aria-label={item.name + ", not enrolled"}
                style={{ "--ink": item.ink } as CSSProperties}>
                <BrokenDisc disc={item} index={i} cleared={phase === "round2" || config?.active_round?.number === 2} />
              </button>
            ) : (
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
    </>
  );
}
