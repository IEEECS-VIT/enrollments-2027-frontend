"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DOMAINS, ROUTES } from "@/lib/siteConfig";
import { getPaperSound } from "@/utils/paperSound";
import { FloppyDisk, type DiskLook } from "@/components/domains/FloppyDisk";

gsap.registerPlugin(useGSAP);

// All disks are black plastic; each domain has its own marker ink and doodle.
const LOOKS: Record<string, DiskLook & { name: string }> = {
  tech: { name: "Tech", body: "#1A1A1A", edge: "#000000", ink: "#1F4FB0", doodle: "dot" },
  design: { name: "Design", body: "#1A1A1A", edge: "#000000", ink: "#6A2FA8", doodle: "sparkle" },
  events: { name: "Events", body: "#1A1A1A", edge: "#000000", ink: "#22803F", doodle: "smiley" },
  pnm: { name: "PnM", body: "#1A1A1A", edge: "#000000", ink: "#D02A22", doodle: "star" },
};

// The cascade: the front disk sits bottom-left and each disk behind it steps
// up, right and back, all turned to the same angle, like cards on a shelf.
const STEP_X = 20; // % of stage width
const STEP_Y = 9; // % of stage height
const STEP_Z = 160; // px into the screen
const TURN_Y = -32; // deg
const TILT_X = 4; // deg
const WHEEL_THRESHOLD = 25;
const GESTURE_IDLE_MS = 140;
// The stack shuffles by itself every few seconds unless you're using it.
const AUTO_SHUFFLE_S = 2.8;

function pose(depth: number) {
  return {
    xPercent: -50 + 0,
    left: `${22 + depth * STEP_X}%`,
    top: `${58 - depth * STEP_Y}%`,
    z: -depth * STEP_Z,
    rotateY: TURN_Y,
    rotateX: TILT_X,
    autoAlpha: 1,
    zIndex: 100 - depth,
  };
}

export function DomainsStage() {
  const router = useRouter();
  const count = DOMAINS.length;
  const rootRef = useRef<HTMLElement>(null);
  const diskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef(true);
  const previousRef = useRef(0);
  const activeRef = useRef(0);
  const busyRef = useRef(false);
  const openRef = useRef(false);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const depthOf = (index: number, front: number) => (index - front + count) % count;

  const go = useCallback(
    (step: number, quiet = false) => {
      if (busyRef.current || openRef.current || step === 0) return;
      busyRef.current = true;
      const next = (activeRef.current + step + count) % count;
      activeRef.current = next;
      setActive(next);
      if (!quiet) getPaperSound().flick();
      gsap.delayedCall(0.45, () => {
        busyRef.current = false;
      });
    },
    [count],
  );

  // Lay the disks out along the diagonal whenever the front one changes.
  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const first = firstRef.current;
      firstRef.current = false;
      const previous = previousRef.current;
      previousRef.current = active;

      diskRefs.current.forEach((el, i) => {
        if (!el) return;
        const target = pose(depthOf(i, active));
        const before = depthOf(i, previous);
        const after = depthOf(i, active);

        if (first) {
          gsap.fromTo(
            el,
            { ...target, left: "-20%", top: "110%", autoAlpha: 0 },
            { ...target, duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.15 + (count - after) * 0.08, ease: "expo.out" },
          );
          return;
        }
        // The front disk leaves toward you and comes back in at the far end,
        // so the stack loops like the reference.
        if (before === 0 && after === count - 1) {
          gsap
            .timeline()
            .to(el, { left: "8%", top: "85%", z: 220, autoAlpha: 0, duration: reduce ? 0 : 0.3, ease: "power2.in" })
            .set(el, { ...pose(count), autoAlpha: 0 })
            .to(el, { ...target, duration: reduce ? 0 : 0.45, ease: "power3.out" });
          return;
        }
        if (before === count - 1 && after === 0) {
          gsap
            .timeline()
            .to(el, { ...pose(count), autoAlpha: 0, duration: reduce ? 0 : 0.25, ease: "power2.in" })
            .set(el, { left: "8%", top: "85%", z: 220, rotateY: TURN_Y, rotateX: TILT_X, zIndex: 100 })
            .to(el, { ...target, duration: reduce ? 0 : 0.5, ease: "power3.out" });
          return;
        }
        gsap.to(el, { ...target, duration: reduce ? 0 : 0.6, ease: "expo.out", overwrite: "auto" });
      });
    },
    { scope: rootRef, dependencies: [active], revertOnUpdate: false },
  );

  /** Pull the front disk out of the stack and show its details. */
  const openDisk = useCallback(() => {
    if (busyRef.current || openRef.current) return;
    const el = diskRefs.current[activeRef.current];
    if (!el) return;
    openRef.current = true;
    setOpen(true);
    getPaperSound().open();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const others = diskRefs.current.filter((d, i) => d && i !== activeRef.current);
    gsap
      .timeline()
      .to(others, { autoAlpha: 0, z: "-=200", duration: reduce ? 0 : 0.3 }, 0)
      .to(el, { left: "30%", top: "50%", z: 120, rotateY: 8, rotateX: 0, rotate: -4, duration: reduce ? 0 : 0.55, ease: "back.out(1.4)" }, 0)
      .fromTo(
        detailRef.current,
        { autoAlpha: 0, x: 40, rotate: 4 },
        { autoAlpha: 1, x: 0, rotate: 1.5, duration: reduce ? 0 : 0.45, ease: "power3.out" },
        0.2,
      );
  }, []);

  const closeDisk = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    getPaperSound().flick();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(detailRef.current, { autoAlpha: 0, x: 40, duration: reduce ? 0 : 0.25 });
    diskRefs.current.forEach((el, i) => {
      if (el) gsap.to(el, { ...pose(depthOf(i, activeRef.current)), rotate: 0, duration: reduce ? 0 : 0.5, ease: "expo.out" });
    });
    // depthOf is stable for a given count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the stack moving on its own; hovering it or opening a disk pauses it.
  const hoverRef = useRef(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tick = gsap.delayedCall(AUTO_SHUFFLE_S, function loop() {
      if (!hoverRef.current && !openRef.current && document.visibilityState === "visible") go(1, true);
      tick.restart(true);
    });
    return () => {
      tick.kill();
    };
  }, [go]);

  // Scroll, swipe and keys move along the stack; Esc closes an open disk.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let locked = false;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let touchY: number | null = null;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      clearTimeout(idle);
      idle = setTimeout(() => {
        locked = false;
      }, GESTURE_IDLE_MS);
      if (locked || Math.abs(event.deltaY) < WHEEL_THRESHOLD) return;
      locked = true;
      if (openRef.current) closeDisk();
      else go(Math.sign(event.deltaY));
    };
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - (event.changedTouches[0]?.clientY ?? touchY);
      touchY = null;
      if (Math.abs(dy) > 40 && !openRef.current) go(Math.sign(dy));
    };
    const onKey = (event: KeyboardEvent) => {
      if (openRef.current) {
        if (event.key === "Escape") closeDisk();
        return;
      }
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) {
        event.preventDefault();
        go(1);
      } else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        go(-1);
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", onTouchEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(idle);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, closeDisk]);

  const domain = DOMAINS[active];
  const look = LOOKS[domain.id];

  return (
    <section
      ref={rootRef}
      aria-label="Domains"
      className="relative flex-1 overflow-hidden bg-[#FAF6F3] select-none"
      style={{ minHeight: "calc(100dvh - var(--navbar-height))" }}
    >
      <h1
        className="absolute z-[300] leading-none font-bold tracking-tight"
        style={{ top: "6%", left: "6%", fontSize: "clamp(28px, 4vw, 56px)" }}
      >
        Domains
      </h1>
      <p
        className="absolute z-[300] text-[11px] tracking-[0.25em] text-[#111111]/70"
        style={{ top: "6%", right: "6%" }}
      >
        SCROLL TO SHUFFLE · CLICK TO OPEN
      </p>

      {/* The stack. */}
      <div
        className="absolute inset-0"
        style={{ perspective: "1400px", perspectiveOrigin: "40% 45%" }}
      >
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {DOMAINS.map((d, i) => {
            const isFront = i === active;
            const l = LOOKS[d.id];
            return (
              <div
                key={d.id}
                ref={(el) => {
                  diskRefs.current[i] = el;
                }}
                role="button"
                tabIndex={0}
                onPointerEnter={() => {
                  hoverRef.current = true;
                }}
                onPointerLeave={() => {
                  hoverRef.current = false;
                }}
                aria-label={isFront ? `Open ${l.name}` : `Bring ${l.name} to the front`}
                onClick={() => {
                  if (openRef.current) return;
                  if (isFront) openDisk();
                  else go(depthOf(i, activeRef.current));
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (isFront) openDisk();
                    else go(depthOf(i, activeRef.current));
                  }
                }}
                className="invisible absolute -translate-y-1/2 cursor-pointer outline-none focus-visible:[&_svg]:drop-shadow-[0_0_0_3px_#111]"
                style={{ width: "clamp(200px, 24vw, 340px)", filter: "drop-shadow(0 18px 22px rgb(0 0 0 / 0.22))" }}
              >
                <FloppyDisk id={d.id} label={l.name} look={l} write={isFront} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Click off an open disk to put it back. */}
      {open && (
        <button type="button" aria-label="Close" onClick={closeDisk} className="absolute inset-0 z-[400] cursor-default" />
      )}

      {/* Details for the open disk. */}
      <div
        ref={detailRef}
        aria-hidden={!open}
        style={{ right: "8%", width: "min(420px, 40vw)" }}
        className="invisible absolute top-1/2 z-[500] -translate-y-1/2 border-2 border-[#111111] bg-[#FDFBF7] p-7 shadow-[8px_8px_0_#111111]"
      >
        <span className="text-[10px] tracking-[0.3em] text-[#111111]/60">DISK / {domain.label}</span>
        <h2 className="mt-2 text-4xl leading-none" style={{ fontFamily: "var(--font-marker)", color: look.ink }}>
          {look.name}
        </h2>
        <p className="mt-3 text-lg font-bold">{domain.tagline}</p>
        <p className="mt-2 text-sm leading-relaxed text-[#111111]/80">{domain.description}</p>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {domain.areas.map((area) => (
            <li key={area} className="flex items-center gap-2">
              <span aria-hidden className="inline-block size-2 rotate-45" style={{ background: look.body }} />
              {area}
            </li>
          ))}
        </ul>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => router.push(ROUTES.ENROLL)}
          className="mt-6 inline-block rotate-[-2deg] border-2 border-[#111111] bg-[#8EC5FF] px-4 py-2.5 text-left text-sm font-bold shadow-[0_6px_14px_rgb(0_0_0/0.18)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          apply for {look.name} →
        </button>
      </div>
    </section>
  );
}
