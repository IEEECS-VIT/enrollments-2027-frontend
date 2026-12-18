"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { isWipingTo, wipeTo } from "@/components/common/PageWipe";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { DOMAINS, ROUTES } from "@/lib/siteConfig";
import { getPaperSound } from "@/utils/paperSound";
import { FloppyDisk, type DiskLook } from "@/components/domains/FloppyDisk";
import { DiskFx, DiskGlitch, type DiskFxMode } from "@/components/domains/DiskFx";
import { ACCENTS } from "@/components/domains/DomainsBackdrop";
import { DomainSheet, type SheetVariant } from "@/components/domains/DomainSheet";
import { MarkerDoodle, type DoodleKind } from "@/components/domains/MarkerDoodles";
import { randomMarkerLook } from "@/components/landing/MarkerCircle";

// The backdrop is different on every visit, so it is drawn in the browser only.
const DomainsBackdrop = dynamic(() => import("@/components/domains/DomainsBackdrop"), { ssr: false });

const BULLETS: DoodleKind[] = ["star", "arrow", "bolt", "heart", "starSolid"];

// All disks are black plastic; each domain has its own marker ink and doodle.
const LOOKS: Record<string, DiskLook> = {
  tech: { body: "#1A1A1A", edge: "#000000", ink: "#5B3DF5", doodle: "dot" },
  management: { body: "#1A1A1A", edge: "#000000", ink: "#FF5A1F", doodle: "star" },
  design: { body: "#1A1A1A", edge: "#000000", ink: "#F0388F", doodle: "sparkle" },
};

// The domains are laid out three times round a loop, so a disk always leaves past
// you and comes back in from far away, both off screen: nothing fades.
const DISKS = DOMAINS.flatMap((domain) => domain.areas.map((area) => ({ domain, area })));
const SLOTS = DISKS.length * 3;
const INTRO_DISTANCE = 5.4;
// Beyond this point the larger loop can bring disks behind the perspective plane.
const NEAR_LIMIT = -4.5;
// Where on the loop the front (readable) disk sits.
const FRONT = 2;

// Each step along the diagonal: right, up and into the screen.
const STEP_X = 16; // % of stage width
const STEP_Y = 9; // % of stage height
const STEP_Z = 150; // px
const TURN_Y = -34; // deg
const TILT_X = 5; // deg

// Drift speed in disks per second, and how a scroll flick adds to it.
const DRIFT = 0.42;
const FLICK = 2.2;

const DISK_WIDTH = "clamp(200px, 24vw, 340px)";
const THICKNESS = `calc(${DISK_WIDTH} * 0.1)`;

/** Where a disk `d` steps behind the front spot sits (negative is in front of it). */
function poseAt(d: number) {
  return {
    left: `${22 + d * STEP_X}%`,
    top: `${58 - d * STEP_Y}%`,
    z: -d * STEP_Z,
    rotateY: TURN_Y,
    rotateX: TILT_X,
    rotate: 0,
    zIndex: Math.round(500 - d * 10),
  };
}

function wrap(value: number) {
  return ((value % SLOTS) + SLOTS) % SLOTS;
}

/** Steps behind the front spot for a slot, given how far the loop has turned. */
function depthOf(slot: number, offset: number) {
  return wrap(slot - offset - FRONT + SLOTS / 2) - SLOTS / 2;
}

export function DomainsStage() {
  const router = useRouter();
  const [returning] = useState(() => isWipingTo(ROUTES.DOMAINS));
  const rootRef = useRef<HTMLElement>(null);
  const diskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);

  // Shrink the sheet to fit short screens (laptops) so its bottom never hides.
  useEffect(() => {
    const sheet = fitRef.current;
    const stage = rootRef.current;
    if (!sheet || !stage) return;
    const fit = () => {
      const room = stage.clientHeight - 56;
      const scale = Math.min(1, room / sheet.offsetHeight);
      sheet.style.transform = scale < 1 ? `scale(${scale})` : "";
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(sheet);
    watcher.observe(stage);
    return () => watcher.disconnect();
  }, []);
  // Motion state lives in a ref: it changes every frame.
  const motion = useRef({ offset: 0, speed: 0, boost: 0, hover: false, steering: false });
  const openRef = useRef<number | null>(null);
  const closingRef = useRef(false);
  const [front, setFront] = useState(0);
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const [variant, setVariant] = useState<SheetVariant | null>(null);

  // Every frame, slide each disk along the loop.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const m = motion.current;
    const settle = gsap.parseEase("expo.out");
    let lastFront = -1;
    let entered = reduce || returning ? 1 : 0;

    const tick = (_time: number, deltaMs: number) => {
      if (deltaMs && document.documentElement.dataset.slide) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      entered = Math.min(1, entered + dt / 1.2);
      if (!m.steering) {
        const target = reduce || m.hover || openRef.current !== null ? 0 : DRIFT;
        m.speed += (target - m.speed) * Math.min(1, dt * 3);
        m.boost *= Math.exp(-dt * 2.5);
        m.offset += (m.speed + m.boost) * dt;
      }
      // On arrival the disks slide in from the far end of the diagonal.
      const intro = (1 - settle(entered)) * INTRO_DISTANCE;

      diskRefs.current.forEach((el, slot) => {
        if (!el || openRef.current === slot) return;
        const depth = depthOf(slot, m.offset) + intro;
        const pastViewer = depth < NEAR_LIMIT;
        gsap.set(el, { ...poseAt(depth), opacity: pastViewer ? 0 : 1, pointerEvents: pastViewer ? "none" : "auto" });
      });

      // The front disk is the one closest to the front spot; offset grows as
      // the loop turns, so that is the slot FRONT steps ahead of it.
      const nearest = wrap(Math.round(m.offset) + FRONT);
      if (nearest !== lastFront) {
        lastFront = nearest;
        setFront(nearest);
      }
    };
    if (returning) tick(0, 0);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [returning]);

  const nudge = useCallback((direction: number) => {
    if (openRef.current !== null) return;
    const m = motion.current;
    m.boost = gsap.utils.clamp(-6, 6, m.boost + direction * FLICK);
    getPaperSound().flick();
  }, []);

  /** Glide the loop so `slot` lands on the front spot. */
  const bringToFront = useCallback((slot: number) => {
    const m = motion.current;
    m.steering = true;
    m.boost = 0;
    gsap.to(m, {
      offset: m.offset + depthOf(slot, m.offset),
      duration: 0.7,
      ease: "power3.inOut",
      onComplete: () => {
        m.steering = false;
      },
    });
    getPaperSound().flick();
  }, []);

  /** Pull a disk out of the stack towards you and show its details. */
  const openDisk = useCallback((slot: number) => {
    const el = diskRefs.current[slot];
    if (!el || openRef.current !== null) return;
    openRef.current = slot;
    router.prefetch(ROUTES.ENROLL);
    setOpenSlot(slot);
    setVariant({
      accent: ACCENTS[Math.floor(Math.random() * ACCENTS.length)],
      tilt: gsap.utils.random(-2.5, 2.5),
      highlightTilt: gsap.utils.random(-4, 4),
      bullet: BULLETS[Math.floor(Math.random() * BULLETS.length)],
      circle: randomMarkerLook(),
    });
    getPaperSound().open();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(el, {
      opacity: 1,
      pointerEvents: "auto",
      left: "26%",
      top: "52%",
      z: 260,
      rotateY: 18,
      rotateX: 4,
      rotate: -4,
      zIndex: 900,
      duration: reduce ? 0 : 0.7,
      ease: "back.out(1.3)",
    });
    gsap.fromTo(
      detailRef.current,
      { autoAlpha: 0, x: 60, rotate: 5 },
      { autoAlpha: 1, x: 0, rotate: 1.5, duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.15, ease: "power3.out" },
    );
  }, [router]);

  const closeDisk = useCallback(() => {
    const slot = openRef.current;
    if (slot === null || closingRef.current) return;
    const el = diskRefs.current[slot];
    getPaperSound().flick();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(detailRef.current, { autoAlpha: 0, x: 60, duration: reduce ? 0 : 0.25 });
    if (!el) {
      openRef.current = null;
      setOpenSlot(null);
      return;
    }
    // Fly back into its place in the stack, then hand it back to the loop.
    closingRef.current = true;
    gsap.to(el, {
      ...poseAt(depthOf(slot, motion.current.offset)),
      duration: reduce ? 0 : 0.5,
      ease: "power3.inOut",
      onComplete: () => {
        closingRef.current = false;
        openRef.current = null;
        setOpenSlot(null);
        // All copies of a subdomain share the same accessible disk.
        diskRefs.current[slot % DISKS.length]?.focus({ preventScroll: true });
      },
    });
  }, []);

  useEffect(() => {
    if (openSlot === null) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDisk();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [openSlot, closeDisk]);

  // Scroll, swipe and navigation keys push the loop along.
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
      }, 140);
      if (locked || Math.abs(event.deltaY) < 25) return;
      locked = true;
      if (openRef.current !== null) closeDisk();
      else nudge(Math.sign(event.deltaY));
    };
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - (event.changedTouches[0]?.clientY ?? touchY);
      touchY = null;
      if (Math.abs(dy) > 40) nudge(Math.sign(dy));
    };
    const onKey = (event: KeyboardEvent) => {
      if (openRef.current !== null) return;
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) {
        event.preventDefault();
        nudge(1);
      } else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        nudge(-1);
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
  }, [nudge, closeDisk]);

  const shownSlot = openSlot ?? front;
  const { domain, area } = DISKS[shownSlot % DISKS.length];
  const look = LOOKS[domain.id];

  return (
    <section
      ref={rootRef}
      aria-label="Domains"
      className="relative flex-1 overflow-hidden bg-[#EEE6D8] select-none"
      style={{ minHeight: "calc(100dvh - var(--navbar-height))" }}
    >
      <DomainsBackdrop />

      <h1
        className="pointer-events-none absolute z-[1000] uppercase leading-[0.85]"
        style={{
          top: "5%",
          left: "5%",
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontVariationSettings: '"wdth" 75',
          fontSize: "clamp(48px, 7vw, 112px)",
          letterSpacing: "-0.02em",
        }}
      >
        Domains
        <svg aria-hidden="true" viewBox="0 0 200 20" preserveAspectRatio="none" className="mt-1 block h-4 w-full">
          <path d="M2 10 C40 3 90 16 130 8 S180 4 198 10" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </h1>
      {openSlot === null && (
        <p className="pointer-events-none absolute top-[calc(5%+4rem)] left-[5%] z-[1000] flex -rotate-2 items-center gap-1 bg-[#eee6d8]/90 px-1 font-marker text-sm sm:top-[6%] sm:right-[5%] sm:left-auto sm:text-lg">
          <span className="pointer-coarse:hidden">Scroll to spin, click a disk</span>
          <span className="hidden pointer-coarse:inline">Swipe up, tap a disk</span>
          <MarkerDoodle kind="loopArrow" weight={3} className="size-8 rotate-90" />
        </p>
      )}

      {/* The loop of disks, in one shared 3D space. */}
      {/* The holders let clicks through: disks deeper than the screen plane
          sit behind them in 3D, and would otherwise be unclickable. */}
      <div
        className="pointer-events-none absolute inset-0"
        // While a disk is open, lift the stack over the click-to-close layer so
        // the open disk still reacts to hover (its name keeps flicking fonts).
        style={{ perspective: "1500px", perspectiveOrigin: "40% 45%", zIndex: openSlot !== null ? 960 : undefined }}
      >
        <div className="pointer-events-none absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {Array.from({ length: SLOTS }, (_, slot) => {
            const { domain: category, area: { name: label } } = DISKS[slot % DISKS.length];
            const l = LOOKS[category.id];
            const primary = slot < DISKS.length;
            return (
              <div
                key={slot}
                ref={(el) => {
                  diskRefs.current[slot] = el;
                }}
                role={primary ? "button" : undefined}
                tabIndex={primary ? 0 : -1}
                aria-hidden={primary ? undefined : true}
                aria-label={primary ? `Open ${category.label} / ${label}` : undefined}
                onPointerEnter={() => {
                  motion.current.hover = true;
                  setHoverSlot(slot);
                }}
                onPointerLeave={() => {
                  motion.current.hover = false;
                  setHoverSlot(null);
                }}
                // Open on press, not release: the stack keeps drifting, so by the
                // time the button comes up another disk can be under the pointer
                // and the browser would drop the click.
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  if (!primary) event.preventDefault();
                  if (openRef.current !== null) {
                    if (openRef.current !== slot) closeDisk();
                    return;
                  }
                  // Any disk opens in one click: glide it to the front first if needed.
                  if (slot === front) openDisk(slot);
                  else {
                    bringToFront(slot);
                    gsap.delayedCall(0.72, () => openDisk(slot));
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    bringToFront(slot);
                    gsap.delayedCall(0.75, () => openDisk(slot));
                  }
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer outline-none"
                style={
                  {
                    width: DISK_WIDTH,
                    aspectRatio: "300 / 310",
                    transformStyle: "preserve-3d",
                    "--t": THICKNESS,
                  } as CSSProperties
                }
              >
                <SolidDisk
                  id={`${category.id}-${slot}`}
                  name={label}
                  look={l}
                  write={slot === front && openSlot === null}
                  cycle={hoverSlot === slot}
                  fx={openSlot === slot ? "open" : hoverSlot === slot && openSlot === null ? "hover" : null}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Click off an open disk to put it back. */}
      {openSlot !== null && (
        <button type="button" aria-hidden="true" tabIndex={-1} onClick={closeDisk} className="absolute inset-0 z-[950] cursor-default" />
      )}

      {/* Details for the open disk. */}
      <div
        ref={detailRef}
        aria-hidden={openSlot === null}
        style={{ top: 0, bottom: 0, right: "6%" }}
        className="invisible absolute z-[1000] flex w-[88vw] items-center md:w-[min(480px,44vw)]"
      >
        <div ref={fitRef} className="w-full origin-center md:origin-right">
        {variant && (
          <DomainSheet
            index={shownSlot % DISKS.length}
            domain={domain}
            area={area}
            ink={look.ink}
            variant={variant}
            interactive={openSlot !== null}
            onClose={closeDisk}
            onApply={() => wipeTo(ROUTES.ENROLL)}
          />
        )}
        </div>
      </div>
    </section>
  );
}

// The disk outline as a polygon, matching the drawn shell (chamfered top right).
const SHELL = "polygon(3% 1.3%, 90% 1.3%, 98.7% 9.7%, 98.7% 97%, 97% 98.7%, 3% 98.7%, 1.3% 97%, 1.3% 3%)";
const LAYERS = 9;

/**
 * A disk with real depth: the printed front sits on a stack of shell-shaped
 * slices, so from any angle the sides follow the disk's own outline and stay
 * joined to it, with fine moulding lines where the slices meet.
 */
function SolidDisk({
  id,
  name,
  look,
  write,
  cycle,
  fx,
}: {
  id: string;
  name: string;
  look: DiskLook;
  write: boolean;
  cycle: boolean;
  fx: DiskFxMode;
}) {
  const faceRef = useRef<HTMLDivElement>(null);
  return (
    <>
      {Array.from({ length: LAYERS }, (_, k) => {
        const depth = (k + 1) / LAYERS;
        // Lighter in the middle of the edge, darker at the back: a moulded rim.
        const shade = Math.round(26 + 14 * Math.sin(depth * Math.PI) - 12 * depth);
        return (
          <div
            key={k}
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              clipPath: SHELL,
              background: k === LAYERS - 1 ? "#0B0B0B" : `rgb(${shade} ${shade} ${shade})`,
              transform: `translateZ(calc(var(--t) * ${-depth}))`,
            }}
          />
        );
      })}
      {/* Seam between the two shell halves. */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          clipPath: SHELL,
          background: "#000",
          transform: "translateZ(calc(var(--t) * -0.5)) scale(1.004)",
        }}
      />
      <div ref={faceRef} style={{ position: "absolute", inset: 0 }}>
        <FloppyDisk id={id} label={name} look={look} write={write} cycle={cycle} />
        <DiskGlitch faceRef={faceRef} />
        <DiskFx mode={fx} />
      </div>
    </>
  );
}
