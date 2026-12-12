"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { DOMAINS, ROUTES } from "@/lib/siteConfig";
import { getPaperSound } from "@/utils/paperSound";
import { FloppyDisk, type DiskLook } from "@/components/domains/FloppyDisk";

// All disks are black plastic; each domain has its own marker ink and doodle.
const LOOKS: Record<string, DiskLook & { name: string }> = {
  tech: { name: "Tech", body: "#1A1A1A", edge: "#000000", ink: "#1F4FB0", doodle: "dot" },
  design: { name: "Design", body: "#1A1A1A", edge: "#000000", ink: "#6A2FA8", doodle: "sparkle" },
  events: { name: "Events", body: "#1A1A1A", edge: "#000000", ink: "#22803F", doodle: "smiley" },
  pnm: { name: "PnM", body: "#1A1A1A", edge: "#000000", ink: "#D02A22", doodle: "star" },
};

// The domains are laid out twice round a loop, so a disk always leaves past
// you and comes back in from far away, both off screen: nothing fades.
const SLOTS = DOMAINS.length * 2;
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
  const rootRef = useRef<HTMLElement>(null);
  const diskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  // Motion state lives in a ref: it changes every frame.
  const motion = useRef({ offset: 0, speed: 0, boost: 0, hover: false, steering: false });
  const openRef = useRef<number | null>(null);
  const [front, setFront] = useState(0);
  const [openSlot, setOpenSlot] = useState<number | null>(null);

  // Every frame, slide each disk along the loop.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const m = motion.current;
    const settle = gsap.parseEase("expo.out");
    let lastFront = -1;
    let entered = reduce ? 1 : 0;

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05);
      entered = Math.min(1, entered + dt / 1.2);
      if (!m.steering) {
        const target = reduce || m.hover || openRef.current !== null ? 0 : DRIFT;
        m.speed += (target - m.speed) * Math.min(1, dt * 3);
        m.boost *= Math.exp(-dt * 2.5);
        m.offset += (m.speed + m.boost) * dt;
      }
      // On arrival the disks slide in from the far end of the diagonal.
      const intro = (1 - settle(entered)) * SLOTS * 0.6;

      diskRefs.current.forEach((el, slot) => {
        if (!el || openRef.current === slot) return;
        gsap.set(el, poseAt(depthOf(slot, m.offset) + intro));
      });

      // The front disk is the one closest to the front spot; offset grows as
      // the loop turns, so that is the slot FRONT steps ahead of it.
      const nearest = wrap(Math.round(m.offset) + FRONT);
      if (nearest !== lastFront) {
        lastFront = nearest;
        setFront(nearest);
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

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
    setOpenSlot(slot);
    getPaperSound().open();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(el, {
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
  }, []);

  const closeDisk = useCallback(() => {
    const slot = openRef.current;
    if (slot === null) return;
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
    gsap.to(el, {
      ...poseAt(depthOf(slot, motion.current.offset)),
      duration: reduce ? 0 : 0.5,
      ease: "power3.inOut",
      onComplete: () => {
        openRef.current = null;
        setOpenSlot(null);
      },
    });
  }, []);

  // Scroll, swipe and keys push the loop along; Esc closes an open disk.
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
      if (openRef.current !== null) {
        if (event.key === "Escape") closeDisk();
        return;
      }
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
  const domain = DOMAINS[shownSlot % DOMAINS.length];
  const look = LOOKS[domain.id];

  return (
    <section
      ref={rootRef}
      aria-label="Domains"
      className="relative flex-1 overflow-hidden bg-[#FAF6F3] select-none"
      style={{ minHeight: "calc(100dvh - var(--navbar-height))" }}
    >
      <h1
        className="absolute z-[1000] leading-none font-bold tracking-tight"
        style={{ top: "6%", left: "6%", fontSize: "clamp(28px, 4vw, 56px)" }}
      >
        Domains
      </h1>
      <p
        className="absolute z-[1000] text-[11px] tracking-[0.25em] text-[#111111]/70"
        style={{ top: "6%", right: "6%" }}
      >
        SCROLL TO SPIN · CLICK A DISK
      </p>

      {/* The loop of disks, in one shared 3D space. */}
      <div className="absolute inset-0" style={{ perspective: "1500px", perspectiveOrigin: "40% 45%" }}>
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {Array.from({ length: SLOTS }, (_, slot) => {
            const d = DOMAINS[slot % DOMAINS.length];
            const l = LOOKS[d.id];
            const primary = slot < DOMAINS.length;
            return (
              <div
                key={slot}
                ref={(el) => {
                  diskRefs.current[slot] = el;
                }}
                role={primary ? "button" : undefined}
                tabIndex={primary ? 0 : -1}
                aria-hidden={primary ? undefined : true}
                aria-label={primary ? `Open ${l.name}` : undefined}
                onPointerEnter={() => {
                  motion.current.hover = true;
                }}
                onPointerLeave={() => {
                  motion.current.hover = false;
                }}
                onClick={() => {
                  if (openRef.current !== null) return;
                  if (slot === front) openDisk(slot);
                  else bringToFront(slot);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    bringToFront(slot);
                    gsap.delayedCall(0.75, () => openDisk(slot));
                  }
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer outline-none"
                style={
                  {
                    width: DISK_WIDTH,
                    aspectRatio: "300 / 310",
                    transformStyle: "preserve-3d",
                    "--t": THICKNESS,
                  } as CSSProperties
                }
              >
                <SolidDisk id={`${d.id}-${slot}`} name={l.name} look={l} write={slot === front && openSlot === null} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Click off an open disk to put it back. */}
      {openSlot !== null && (
        <button type="button" aria-label="Close" onClick={closeDisk} className="absolute inset-0 z-[950] cursor-default" />
      )}

      {/* Details for the open disk. */}
      <div
        ref={detailRef}
        aria-hidden={openSlot === null}
        style={{ right: "7%", width: "min(420px, 40vw)" }}
        className="invisible absolute top-1/2 z-[1000] -translate-y-1/2 border-2 border-[#111111] bg-[#FDFBF7] p-7 shadow-[8px_8px_0_#111111]"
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
              <span aria-hidden className="inline-block size-2 rotate-45" style={{ background: look.ink }} />
              {area}
            </li>
          ))}
        </ul>
        <button
          type="button"
          tabIndex={openSlot !== null ? 0 : -1}
          onClick={() => router.push(ROUTES.ENROLL)}
          className="mt-6 inline-block rotate-[-2deg] border-2 border-[#111111] bg-[#8EC5FF] px-4 py-2.5 text-left text-sm font-bold shadow-[0_6px_14px_rgb(0_0_0/0.18)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          apply for {look.name} →
        </button>
      </div>
    </section>
  );
}

/**
 * A disk with real depth: the printed front, a plain back, and plastic edges
 * folded round it in 3D, so turning it shows its sides.
 */
function SolidDisk({ id, name, look, write }: { id: string; name: string; look: DiskLook; write: boolean }) {
  // Matte plastic edges: the seam where the two shell halves meet, and grip
  // ribs moulded into the sides.
  const side = [
    "linear-gradient(90deg, transparent 47%, #000 47% 53%, transparent 53%)",
    "repeating-linear-gradient(0deg, rgb(255 255 255 / 0.05) 0 2px, transparent 2px 6px)",
    "linear-gradient(90deg, #0A0A0A, #2C2C2C 25%, #1A1A1A 50%, #2C2C2C 75%, #0A0A0A)",
  ].join(", ");
  const rim = [
    "linear-gradient(0deg, transparent 47%, #000 47% 53%, transparent 53%)",
    "linear-gradient(0deg, #0A0A0A, #333 30%, #1A1A1A 50%, #2C2C2C 75%, #0A0A0A)",
  ].join(", ");
  const face: CSSProperties = { position: "absolute", backfaceVisibility: "hidden" };
  return (
    <>
      {/* Back. */}
      <div
        style={{
          ...face,
          inset: 0,
          borderRadius: "5%",
          background: "#0E0E0E",
          border: "2px solid #111",
          transform: "translateZ(calc(var(--t) / -2)) rotateY(180deg)",
        }}
      />
      {/* Edges: right, left, top, bottom. */}
      <div style={{ ...face, top: "2%", bottom: "2%", width: "var(--t)", left: "calc(100% - var(--t) / 2)", background: side, transform: "rotateY(90deg)" }} />
      <div style={{ ...face, top: "2%", bottom: "2%", width: "var(--t)", left: "calc(var(--t) / -2)", background: side, transform: "rotateY(-90deg)" }} />
      <div style={{ ...face, left: "2%", right: "10%", height: "var(--t)", top: "calc(var(--t) / -2)", background: rim, transform: "rotateX(90deg)" }} />
      <div style={{ ...face, left: "2%", right: "2%", height: "var(--t)", top: "calc(100% - var(--t) / 2)", background: rim, transform: "rotateX(-90deg)" }} />
      {/* Front, printed. */}
      <div style={{ ...face, inset: 0, transform: "translateZ(calc(var(--t) / 2))" }}>
        <FloppyDisk id={id} label={name} look={look} write={write} />
      </div>
    </>
  );
}
