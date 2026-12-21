"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CABINET_FOLDERS } from "@/lib/siteConfig";
import { wipeTo } from "@/components/common/PageWipe";
import { getPaperSound, type PaperSound } from "@/utils/paperSound";
import type { CabinetFolder } from "@/types/navigation";
import { MarkerDoodle } from "@/components/domains/MarkerDoodles";
import { MarkerCircle, randomMarkerLook, type MarkerLook } from "@/components/landing/MarkerCircle";
import { DesktopFolders } from "@/components/landing/DesktopFolders";
import { FlyingCat } from "@/components/landing/FlyingCat";

gsap.registerPlugin(useGSAP);

// Folder artwork is drawn in a 1000 × 640 box; the tab sits on top.
const VIEW_W = 1000;
const VIEW_H = 640;
const TAB_H = 56;
const TAB_W = 250;

// How the stack behind the front folder is laid out.
const MAX_VISIBLE_BEHIND = 5;
const STEP_Y_PERCENT = 10;
const STEP_SCALE = 0.03;
// Files behind lean back a little, like the stack in a real drawer.
const LEAN_BACK = 6;

const FLIP_DURATION = 0.6;
// A scroll "gesture" is a burst of wheel events; each one flips one file.
const WHEEL_THRESHOLD = 25;
// The gesture ends after this long without wheel events...
const GESTURE_IDLE_MS = 140;
// ...or, while scrolling continuously, after this long (steady stepping).
const GESTURE_REPEAT_MS = 650;
const subscribePaperSound = (listener: () => void) => getPaperSound().subscribe(listener);
const getNeedsSoundUnlock = () => getPaperSound().needsUnlock();
const getNeedsSoundUnlockServer = () => false;

const SOUND_KEY = "cabinet-sound";

// The sound on/off choice lives in localStorage, read through a tiny store.
const soundListeners = new Set<() => void>();
const soundStore = {
  subscribe(listener: () => void) {
    soundListeners.add(listener);
    return () => soundListeners.delete(listener);
  },
  get: () => window.localStorage.getItem(SOUND_KEY) !== "off",
  getServer: () => true,
  set(on: boolean) {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    soundListeners.forEach((listener) => listener());
  },
};

function folderPath(tabX: number) {
  const a = tabX;
  const b = tabX + TAB_W;
  const t = TAB_H;
  return [
    `M0 ${t + 18}`,
    `Q0 ${t} 18 ${t}`,
    `H${a}`,
    `L${a + 42} 2`,
    `H${b - 42}`,
    `L${b} ${t}`,
    `H${VIEW_W - 18}`,
    `Q${VIEW_W} ${t} ${VIEW_W} ${t + 18}`,
    `V${VIEW_H}H0Z`,
  ].join("");
}

/** Tab outline on its own, so divider tabs can be filled black. */
function tabPath(tabX: number) {
  const a = tabX;
  const b = tabX + TAB_W;
  const t = TAB_H;
  return `M${a} ${t}L${a + 42} 2H${b - 42}L${b} ${t}Z`;
}

// Manila folder colours: the front file is warm, files further back fade
// toward grey, and the active tab gets a strong marker yellow.
const MANILA_FRONT = [250, 236, 190];
const MANILA_BACK = [214, 210, 200];
const ACTIVE_TAB = "#F5C518";

function folderFill(k: number) {
  const t = Math.min(Math.max(k, 0), MAX_VISIBLE_BEHIND) / MAX_VISIBLE_BEHIND;
  const [r, g, b] = MANILA_FRONT.map((front, c) =>
    Math.round(front + (MANILA_BACK[c] - front) * t),
  );
  return `rgb(${r} ${g} ${b})`;
}

/** A darker shade of the folder colour, for the visible thickness of the card. */
function folderEdge(k: number) {
  const t = Math.min(Math.max(k, 0), MAX_VISIBLE_BEHIND) / MAX_VISIBLE_BEHIND;
  const [r, g, b] = MANILA_FRONT.map((front, c) =>
    Math.round((front + (MANILA_BACK[c] - front) * t) * 0.72),
  );
  return `rgb(${r} ${g} ${b})`;
}

// How fallen files pile up on the drawer: each older one lies a little
// lower and flatter, so the edges of the pile show like real card stock.
const PILE_VISIBLE = 4;

/** Where a folder sits, given its distance from the front (k). */
function folderPose(k: number) {
  if (k < 0) {
    // Flipped past: it has fallen forward on its bottom hinge and come to
    // rest inside the drawer, leaning on the drawer front, on top of the
    // files that fell before. Only the top edges peek over the rim.
    const layer = Math.min(-k, PILE_VISIBLE) - 1; // 0 = top of the pile
    return {
      yPercent: -0.5 + 2.4 * layer,
      scale: 0.86 - 0.015 * layer,
      rotateX: -75 - 3 * layer,
      autoAlpha: -k > PILE_VISIBLE ? 0 : 1,
    };
  }
  if (k === 0) return { yPercent: 0, scale: 1, rotateX: 0, autoAlpha: 1 };
  const depth = Math.min(k, MAX_VISIBLE_BEHIND);
  return {
    yPercent: -STEP_Y_PERCENT * depth,
    scale: 1 - STEP_SCALE * depth,
    rotateX: LEAN_BACK,
    autoAlpha: k > MAX_VISIBLE_BEHIND ? 0 : 1,
  };
}

function HomeSheet() {
  return (
    <div className="grid h-full grid-cols-[1.15fr_1fr] gap-[4cqw]">
      <div className="flex flex-col">
        <span className="self-start bg-[#111111] px-[1.6cqw] font-mono text-[6.4cqw] leading-[1.15] font-bold tracking-tight text-[#FAF6F3]">
          IEEE-CS
        </span>
        <span className="mt-[0.6cqw] border-b-2 border-[#111111] pb-[0.4cqw] font-mono text-[2.3cqw] tracking-[0.55em]">
          VIT VELLORE
        </span>
        <span className="relative mt-[2.4cqw] flex-1 border-2 border-[#111111]" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            <line x1="0" y1="0" x2="100" y2="100" stroke="#111111" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <line x1="100" y1="0" x2="0" y2="100" stroke="#111111" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="absolute -left-[1.2cqw] bottom-[18%] h-[4.5cqw] w-[4.5cqw] border-2 border-[#F5D33F]" />
        </span>
      </div>
      <div className="flex flex-col">
        <span className="flex flex-col gap-[1cqw]" aria-hidden="true">
          {[100, 100, 100, 85, 55].map((w, i) => (
            <span key={i} className="block h-px bg-[#111111]" style={{ width: `${w}%` }} />
          ))}
        </span>
        <span className="mt-auto flex flex-col items-start gap-[0.5cqw] font-mono text-[3.4cqw] leading-none font-bold tracking-[0.08em]">
          <span className="bg-[#F5D33F] px-[1cqw] py-[0.4cqw]">COMPUTER</span>
          <span className="bg-[#F5D33F] px-[1cqw] py-[0.4cqw]">SOCIETY</span>
          <span className="bg-[#F5D33F] px-[1cqw] py-[0.4cqw]">CHAPTER</span>
        </span>
        <span className="mt-[1.6cqw] flex items-end justify-between gap-[1cqw] font-mono text-[1.6cqw] leading-snug">
          <span>A community of coders, designers, builders and innovators.</span>
          <span aria-hidden="true" className="text-[2.6cqw] leading-none">→</span>
        </span>
      </div>
    </div>
  );
}

function SectionSheet({ folder }: { folder: CabinetFolder }) {
  return (
    <div className="flex h-full flex-col">
      <span className="font-mono text-[1.5cqw] tracking-[0.3em] text-[#111111]/60">
        FILE / {folder.label}
      </span>
      <span className="mt-[1.6cqw] self-start bg-[#111111] px-[1.6cqw] py-[0.4cqw] font-mono text-[4.6cqw] leading-tight font-bold text-[#FAF6F3]">
        {folder.title}
      </span>
      <span className="mt-[2cqw] max-w-[80%] font-mono text-[2cqw] leading-snug">
        {folder.blurb}
      </span>
      <span className="mt-auto flex items-center justify-between border-t border-dashed border-[#111111] pt-[1.4cqw] font-mono text-[1.7cqw] tracking-[0.2em]">
        <span>OPEN FILE</span>
        <span aria-hidden="true" className="bg-[#F5D33F] px-[1cqw] text-[2.4cqw] leading-tight">→</span>
      </span>
    </div>
  );
}

export function FolderCabinet() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const folderRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const keepsakeWellRef = useRef<HTMLDivElement>(null);
  const keepsakeRefs = useRef<(HTMLDivElement | null)[]>([]);
  // The open-file animation, kept so closing can play it backwards.
  const openTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const openRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const soundRef = useRef<PaperSound | null>(null);
  const busyRef = useRef(false);
  const wheelRef = useRef(0);
  const firstLayoutRef = useRef(true);
  const previousActiveRef = useRef(0);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const soundOn = useSyncExternalStore(soundStore.subscribe, soundStore.get, soundStore.getServer);
  const needsSoundUnlock = useSyncExternalStore(
    subscribePaperSound,
    getNeedsSoundUnlock,
    getNeedsSoundUnlockServer,
  );
  const [soundPromptDismissed, setSoundPromptDismissed] = useState(false);
  const showSoundPrompt = soundOn && needsSoundUnlock && !soundPromptDismissed;
  const [touched, setTouched] = useState(false);
  // The hand-drawn circle around the active tab gets a new look every flip.
  const [marker, setMarker] = useState<MarkerLook>({ shape: 0, style: 0, rotate: -3, flip: false });

  const count = CABINET_FOLDERS.length;

  // Unlock audio on the first real click, tap or key press.
  useEffect(() => {
    const sound = getPaperSound();
    soundRef.current = sound;
    const unlock = () => sound.unlock();
    const onKeyUnlock = (event: KeyboardEvent) => {
      if (["Tab", "Shift", "Control", "Alt", "Meta", "Escape"].includes(event.key)) return;
      sound.unlock();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", onKeyUnlock);
    window.addEventListener("touchend", unlock);
    window.addEventListener("click", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", onKeyUnlock);
      window.removeEventListener("touchend", unlock);
      window.removeEventListener("click", unlock);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundStore.get();
    soundStore.set(next);
    if (next) {
      soundRef.current?.unlock();
      soundRef.current?.flick();
    }
  };

  const enableSoundFromPrompt = () => {
    soundRef.current?.unlock();
    soundRef.current?.flick();
  };

  const go = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(count - 1, target));
      const steps = Math.abs(next - activeRef.current);
      if (steps === 0 || busyRef.current) return;

      busyRef.current = true;
      setTouched(true);
      setMarker(randomMarkerLook());
      if (soundStore.get()) {
        for (let i = 0; i < Math.min(steps, 3); i++) soundRef.current?.flick(i * 0.07);
      }
      activeRef.current = next;
      setActive(next);
      gsap.delayedCall(FLIP_DURATION * 0.55, () => {
        busyRef.current = false;
      });
    },
    [count],
  );

  const open = useCallback(
    (index: number) => {
      const folder = CABINET_FOLDERS[index];
      const el = folderRefs.current[index];
      if (!folder || !el || busyRef.current) return;

      busyRef.current = true;
      router.prefetch(folder.href);
      if (soundStore.get()) soundRef.current?.open();

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const root = rootRef.current;
      const well = keepsakeWellRef.current;
      const items = keepsakeRefs.current.filter((item): item is HTMLDivElement => item !== null);

      // The keepsakes start inside the file: the well is cut off at the top
      // edge of the folder body, so they rise out of it like a pocket.
      // Where each paper lands, as fractions of the file's width and height.
      let land = { w: 0, h: 0 };
      if (root && well) {
        const rootBox = root.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        const bodyTop = box.top + box.height * ((TAB_H + 20) / VIEW_H) - rootBox.top;
        land = { w: box.width, h: box.height };
        gsap.set(well, { top: 0, height: bodyTop, left: box.left - rootBox.left, width: box.width, overflow: "hidden", autoAlpha: 1 });
      }
      // A different spread each time, like the marker circle.
      const layout = land.w < 480 ? COMPACT_LAYOUT : KEEPSAKE_LAYOUTS[Math.floor(Math.random() * KEEPSAKE_LAYOUTS.length)];
      // ...and the whole spread lands on the left, centre or right.
      const shift = land.w < 480 ? 0 : KEEPSAKE_SHIFTS[Math.floor(Math.random() * KEEPSAKE_SHIFTS.length)];
      items.forEach((item, i) => {
        item.style.zIndex = String(layout[i]?.z ?? i);
      });
      gsap.set(items, { xPercent: -50, yPercent: 0, y: "110%", x: 0, rotate: 0, scale: 1 });

      openRef.current = true;
      setIsOpen(true);
      openTimelineRef.current?.kill();
      openTimelineRef.current = gsap
        .timeline({
          // Closing plays this backwards; once it is back in the drawer the
          // cabinet can be flipped again.
          onReverseComplete: () => {
            gsap.set(well, { autoAlpha: 0 });
            busyRef.current = false;
          },
        })
        // Lift the file a little out of the drawer...
        .to(el, { yPercent: -6, duration: reduce ? 0 : 0.3, ease: "power2.out" })
        // ...the papers inside peek over its edge...
        .to(items, { y: "-28%", duration: reduce ? 0 : 0.45, ease: "back.out(1.6)", stagger: 0.06 }, "<0.1")
        // ...then get pulled out and tossed on the desk, while the file drops away.
        .set(well, { overflow: "visible" })
        .to(el, { yPercent: 70, duration: reduce ? 0 : 0.55, ease: "power2.in" }, ">0.15")
        .to(
          items,
          {
            y: (i: number) => land.h * (layout[i]?.y ?? 0.4),
            x: (i: number) => land.w * ((layout[i]?.x ?? 0) + shift),
            rotate: (i: number) => (layout[i]?.rotate ?? 0) + gsap.utils.random(-3, 3),
            scale: 1.15,
            duration: reduce ? 0 : 0.7,
            ease: "power3.out",
            stagger: 0.07,
          },
          "<",
        );
    },
    [router],
  );

  /** Put the papers back in the file and the file back in the drawer. */
  const close = useCallback(() => {
    const timeline = openTimelineRef.current;
    if (!openRef.current || !timeline) return;
    openRef.current = false;
    setIsOpen(false);
    if (soundStore.get()) soundRef.current?.flick();
    timeline.timeScale(1.6).reverse();
  }, []);

  /** The blue slip: go to the opened file's page, with the card wipe. */
  const follow = useCallback(() => {
    const folder = CABINET_FOLDERS[activeRef.current];
    if (folder) wipeTo(folder.href);
  }, []);

  // Move every folder to its place whenever the front folder changes.
  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const first = firstLayoutRef.current;
      firstLayoutRef.current = false;
      const previous = previousActiveRef.current;
      previousActiveRef.current = active;

      folderRefs.current.forEach((el, i) => {
        if (!el) return;
        const k = i - active;
        // Fallen files sit inside the drawer: above the standing stack but
        // behind the drawer front (z 200), the newest on top.
        el.style.zIndex = String(k < 0 ? 150 + i : 100 - k);
        const pose = folderPose(k);

        if (first && !reduce) {
          // Opening shot: the stack rises out of the drawer, back to front.
          gsap.fromTo(
            el,
            { yPercent: 60, autoAlpha: 0, scale: pose.scale, rotateX: 0 },
            {
              ...pose,
              duration: 0.9,
              delay: 0.15 + (count - i) * 0.07,
              ease: "power3.out",
            },
          );
        } else if (k < 0 && i >= previous && !first && !reduce) {
          // Falling: speeds up like it has weight, slaps flat, settles.
          gsap
            .timeline({ overwrite: "auto" })
            .to(el, { ...pose, rotateX: pose.rotateX - 5, duration: FLIP_DURATION * 0.8, ease: "power2.in" })
            .to(el, { rotateX: pose.rotateX + 4, duration: 0.09, ease: "power1.out" })
            .to(el, { rotateX: pose.rotateX, duration: 0.14, ease: "power1.in" });
        } else {
          gsap.to(el, {
            ...pose,
            duration: first || reduce ? 0 : FLIP_DURATION,
            ease: "expo.out",
            overwrite: "auto",
          });
        }

        const sheet = sheetRefs.current[i];
        if (sheet) {
          gsap.to(sheet, {
            autoAlpha: k === 0 ? 1 : 0,
            duration: reduce ? 0 : 0.25,
            delay: k === 0 && !first ? FLIP_DURATION * 0.45 : 0,
            overwrite: "auto",
          });
        }
      });
    },
    { scope: rootRef, dependencies: [active], revertOnUpdate: false },
  );

  // Scroll, swipe and arrow keys flip through the files.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Trackpads keep sending wheel events long after the fingers lift
    // (momentum). Counting one flip per gesture stops one swipe from
    // racing through several files.
    let gestureLocked = false;
    let lockedAt = 0;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        gestureLocked = false;
        wheelRef.current = 0;
      }, GESTURE_IDLE_MS);

      if (gestureLocked && performance.now() - lockedAt > GESTURE_REPEAT_MS) {
        gestureLocked = false;
        wheelRef.current = 0;
      }
      if (gestureLocked) return;

      wheelRef.current += event.deltaY;
      if (Math.abs(wheelRef.current) >= WHEEL_THRESHOLD) {
        go(activeRef.current + Math.sign(wheelRef.current));
        wheelRef.current = 0;
        gestureLocked = true;
        lockedAt = performance.now();
      }
    };

    let touchStartY: number | null = null;
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (touchStartY !== null) event.preventDefault();
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchStartY === null) return;
      const dy = touchStartY - (event.changedTouches[0]?.clientY ?? touchStartY);
      touchStartY = null;
      if (Math.abs(dy) > 40) {
        soundRef.current?.unlock();
        go(activeRef.current + Math.sign(dy));
      }
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (openRef.current) {
        if (event.key === "Escape") {
          soundRef.current?.unlock();
          close();
        }
        return;
      }
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        soundRef.current?.unlock();
        go(activeRef.current + 1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        soundRef.current?.unlock();
        go(activeRef.current - 1);
      }
    };

    const onWheelWhileOpen = (event: WheelEvent) => {
      if (!openRef.current) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (Math.abs(event.deltaY) > WHEEL_THRESHOLD) close();
    };
    root.addEventListener("wheel", onWheelWhileOpen, { passive: false });
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    root.addEventListener("touchend", onTouchEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(idleTimer);
      root.removeEventListener("wheel", onWheelWhileOpen);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
      root.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, close]);

  const activate = (index: number) => {
    soundRef.current?.unlock();
    if (index === activeRef.current) open(index);
    else go(index);
  };

  const onFolderKey = (event: ReactKeyboardEvent, index: number) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate(index);
    }
  };

  return (
    <section
      aria-label="IEEE-CS VIT Vellore file cabinet"
      className="relative flex flex-1 w-full items-center justify-center overflow-hidden bg-[#FAF6F3]"
    >
      <Decorations />
      <DesktopFolders />
      <FlyingCat />

      {/* Clicking anywhere off the papers puts them away again. */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close file"
          onClick={close}
          className="absolute inset-0 z-[350] cursor-default"
        />
      )}

      {/* Papers that come out of a file when it is opened. */}
      <div ref={keepsakeWellRef} aria-hidden={!isOpen} className="pointer-events-none invisible absolute z-[400]">
        <Keepsakes
          folder={CABINET_FOLDERS[active] ?? CABINET_FOLDERS[0]}
          refs={keepsakeRefs}
          interactive={isOpen}
          onFollow={follow}
        />
      </div>

      <div
        ref={rootRef}
        className="@container relative select-none touch-none"
        style={{
          width: "min(94vw, 980px, calc((100dvh - var(--navbar-height) - 1.5rem) * 1000 / 860))",
          aspectRatio: "1000 / 860",
          perspective: "2200px",
          // View from slightly above, so fallen files read as lying flat.
          perspectiveOrigin: "50% 35%",
          // Anything that would poke out below the drawer is cut off.
          clipPath: "inset(-60% -30% 0 -30%)",
        }}
      >
        {/* Dark inner walls of the drawer, behind the files. */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 1000 860"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="card-sheen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="0.18" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="0.7" stopColor="#000000" stopOpacity="0" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <path d="M80 700 L93 345 L101 345 L101 700 Z" fill="#111111" />
          <path d="M920 700 L907 345 L899 345 L899 700 Z" fill="#111111" />
        </svg>

        {CABINET_FOLDERS.map((folder, i) => {
          const isFront = i === active;
          return (
            <div
              key={folder.id}
              ref={(el) => {
                folderRefs.current[i] = el;
              }}
              role="button"
              tabIndex={0}
              aria-label={isFront ? `Open ${folder.label}` : `Flip to ${folder.label}`}
              aria-current={isFront ? "true" : undefined}
              onClick={() => activate(i)}
              onKeyDown={(event) => onFolderKey(event, i)}
              className="group absolute left-[10%] bottom-[13%] w-[80%] cursor-pointer outline-none focus-visible:[&>svg>path]:stroke-[#F5D33F]"
              style={{
                aspectRatio: `${VIEW_W} / ${VIEW_H}`,
                transformOrigin: "50% 100%",
                visibility: "hidden",
              }}
            >
              <svg
                aria-hidden="true"
                className="absolute inset-0 h-full w-full overflow-visible"
                // Soft shadow cast on the file behind, like stacked card stock.
                style={{ filter: "drop-shadow(0 -3px 5px rgb(0 0 0 / 0.2))" }}
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              >
                {/* The card's thickness: a darker copy peeking out above. */}
                <path
                  d={folderPath(folder.tabX)}
                  transform="translate(0 -7)"
                  fill={folderEdge(i - active)}
                  stroke="#111111"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  className="transition-[fill] duration-300"
                />
                <path
                  d={folderPath(folder.tabX)}
                  fill={folderFill(i - active)}
                  stroke="#111111"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  className="transition-[fill] duration-300"
                />
                {/* Smooth satin sheen: light catches the top, the bottom falls into shade. */}
                <path d={folderPath(folder.tabX)} fill="url(#card-sheen)" />
                {(isFront || i % 2 === 1) && (
                  <path
                    d={tabPath(folder.tabX)}
                    fill={isFront ? ACTIVE_TAB : "#111111"}
                    stroke="#111111"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {isFront && (
                  // Yellow band running on from the tab, same colour, no gap.
                  <rect
                    x={folder.tabX + 2}
                    y={TAB_H}
                    width={VIEW_W - 30 - folder.tabX}
                    height="9"
                    fill={ACTIVE_TAB}
                  />
                )}
                {/* A crisp highlight just inside the top edge, like a pressed card. */}
                <path
                  d={folderPath(folder.tabX)}
                  transform="translate(0 5)"
                  fill="none"
                  stroke="rgb(255 255 255 / 0.55)"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  clipPath={`url(#clip-${folder.id})`}
                />
                <clipPath id={`clip-${folder.id}`}>
                  <path d={folderPath(folder.tabX)} />
                </clipPath>
              </svg>

              {/* Tab label */}
              <span
                className={`absolute isolate z-10 flex items-center justify-center font-mono text-[2.3cqw] font-bold tracking-[0.08em] transition-colors duration-300 ${
                  isFront
                    ? "text-[#111111]"
                    : i % 2 === 1
                      ? "text-[#FAF6F3] group-hover:text-[#F5D33F]"
                      : "text-[#111111] group-hover:text-[#8a7000]"
                }`}
                style={{
                  left: `${((folder.tabX + 40) / VIEW_W) * 100}%`,
                  width: `${((TAB_W - 80) / VIEW_W) * 100}%`,
                  top: 0,
                  height: `${(TAB_H / VIEW_H) * 100}%`,
                }}
              >
                {folder.label}
                {isFront && (
                  <MarkerCircle
                    key={`${active}-${marker.shape}-${marker.style}-${marker.rotate}`}
                    look={marker}
                    delay={touched ? FLIP_DURATION * 0.6 : 1.1}
                  />
                )}
              </span>

              {/* The sheet inside: only visible on the front folder. */}
              <div
                ref={(el) => {
                  sheetRefs.current[i] = el;
                }}
                className="absolute border-2 border-[#111111] bg-[#FDFBF7] p-[3cqw] shadow-[0.6cqw_0.6cqw_0_#111111]"
                style={{
                  left: "5%",
                  right: "5%",
                  top: `${((TAB_H + 34) / VIEW_H) * 100}%`,
                  bottom: "7%",
                  visibility: "hidden",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[1.4cqw] border border-dotted border-[#111111]/70"
                />
                <div className="relative h-full">
                  {folder.id === "home" ? <HomeSheet /> : <SectionSheet folder={folder} />}
                </div>
              </div>
            </div>
          );
        })}

        {/* Drawer front: sits above the files and hides the ones flipped past. */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 z-[200] w-full"
          viewBox="0 0 1000 150"
        >
          <defs>
            <linearGradient id="drawer-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F6F1E8" />
              <stop offset="1" stopColor="#D9D1C2" />
            </linearGradient>
            <linearGradient id="drawer-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E7E0D3" />
              <stop offset="1" stopColor="#FBF8F2" />
            </linearGradient>
            <linearGradient id="drawer-handle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1A1A1A" />
              <stop offset="1" stopColor="#4A4642" />
            </linearGradient>
            <radialGradient id="drawer-shadow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#000000" stopOpacity="0.22" />
              <stop offset="1" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft shadow on the floor. */}
          <ellipse cx="500" cy="146" rx="470" ry="7" fill="url(#drawer-shadow)" />

          {/* Top of the rim, seen from above. */}
          <path
            d="M24 12 H976 L992 24 H8 Z"
            fill="url(#drawer-top)"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Front edge of the rim. */}
          <path
            d="M8 24 H992 V40 H8 Z"
            fill="#EDE6DA"
            stroke="#111111"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          <path d="M12 27.5 H988" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />

          {/* Front panel, lit from above. */}
          <path
            d="M14 40 H986 L930 144 H70 Z"
            fill="url(#drawer-front)"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Shadow cast by the rim onto the panel, and a bevel near the base. */}
          <path d="M16 41 H984 L979 50 H21 Z" fill="#000000" fillOpacity="0.1" />
          <path d="M76 136 H924" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />

          {/* Label slot with a card in it. */}
          <rect x="440" y="56" width="120" height="22" rx="2" fill="#B9B1A3" stroke="#111111" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <rect x="446" y="60" width="108" height="14" fill="#FDFBF6" />
          <text x="500" y="70.5" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" fontSize="9" fontWeight="700" letterSpacing="2" fill="#111111">
            IEEE-CS · 2027
          </text>

          {/* Recessed pull handle: a dark cup with light catching its lower lip. */}
          <rect x="420" y="90" width="160" height="28" rx="14" fill="#000000" fillOpacity="0.12" transform="translate(0 3)" />
          <rect x="420" y="90" width="160" height="28" rx="14" fill="url(#drawer-handle)" stroke="#111111" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          <rect x="432" y="96" width="136" height="10" rx="5" fill="#000000" fillOpacity="0.55" />
          <path d="M434 113 H566" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      {/* Position, hint and sound switch */}
      <div className="pointer-events-none absolute top-[1%] left-1/2 z-[300] -translate-x-1/2 max-sm:top-[6%]">
        {!isOpen && (
          <span className="flex -rotate-2 items-center gap-1 whitespace-nowrap font-marker text-sm sm:text-base">
            <span className="pointer-coarse:hidden">{touched ? "Click the front file" : "Scroll to flip, click to open"}</span>
            <span className="hidden pointer-coarse:inline">{touched ? "Tap the front file" : "Swipe up, tap to open"}</span>
            <MarkerDoodle kind="loopArrow" weight={2.5} className="size-8 rotate-90" />
          </span>
        )}
        {/* Announced to screen readers only. */}
        <span aria-live="polite" className="sr-only">
          {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")} · {CABINET_FOLDERS[active]?.label}
        </span>
      </div>

      <div className="absolute right-[3%] bottom-[3%] z-[300] flex max-w-[calc(100vw-6%)] flex-wrap items-center justify-end gap-2">
        {showSoundPrompt && (
          <div
            role="status"
            className="flex items-center border border-[#111111] bg-[#F5D33F] font-mono text-[11px] tracking-[0.18em] text-[#111111] shadow-[2px_2px_0_#111111]"
          >
            <button
              type="button"
              onClick={enableSoundFromPrompt}
              className="flex cursor-pointer items-center gap-2 px-2.5 py-1 hover:bg-[#111111]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#111111]" />
              TAP FOR SOUND
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setSoundPromptDismissed(true);
              }}
              aria-label="Dismiss sound prompt"
              className="cursor-pointer border-l border-[#111111] px-2 py-1 leading-none hover:bg-[#111111]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              ×
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          className="flex cursor-pointer items-center gap-2 border border-[#111111] bg-[#FAF6F3] px-2.5 py-1 font-mono text-[11px] tracking-[0.2em] hover:bg-[#F5D33F]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          <span aria-hidden="true" className={`h-2 w-2 ${soundOn ? "bg-[#F5D33F] ring-1 ring-[#111111]" : "bg-[#111111]/30"}`} />
          SOUND {soundOn ? "ON" : "OFF"}
        </button>
      </div>
    </section>
  );
}

// Where the details sheet, photo and blue slip land when a file opens, as
// fractions of the file's size from its centre-top. One is picked at random.
// Sideways shift for the whole spread, as a fraction of the file's width.
const KEEPSAKE_SHIFTS = [-0.15, 0, 0.15];
type KeepsakeSpot = { x: number; y: number; rotate: number; z: number };
const COMPACT_LAYOUT: KeepsakeSpot[] = [
  { x: -0.12, y: 0.47, rotate: -3, z: 2 },
  { x: 0.36, y: 0.36, rotate: 7, z: 1 },
  { x: 0.12, y: 0.84, rotate: 3, z: 3 },
];
const KEEPSAKE_LAYOUTS: KeepsakeSpot[][] = [
  // Sheet left, photo right, slip tucked under the sheet.
  [
    { x: -0.14, y: 0.42, rotate: -8, z: 1 },
    { x: 0.24, y: 0.55, rotate: 9, z: 2 },
    { x: -0.3, y: 0.62, rotate: -6, z: 3 },
  ],
  // Photo left on top, sheet right, slip bottom right.
  [
    { x: 0.13, y: 0.4, rotate: 6, z: 1 },
    { x: -0.27, y: 0.5, rotate: -10, z: 2 },
    { x: 0.32, y: 0.66, rotate: 8, z: 3 },
  ],
  // Sheet centred, photo poking out top right, slip on the left.
  [
    { x: 0, y: 0.5, rotate: 3, z: 2 },
    { x: 0.3, y: 0.26, rotate: 12, z: 1 },
    { x: -0.3, y: 0.68, rotate: -9, z: 3 },
  ],
  // Photo bottom left, sheet top right, slip under the photo.
  [
    { x: 0.1, y: 0.32, rotate: -4, z: 1 },
    { x: -0.25, y: 0.62, rotate: 7, z: 2 },
    { x: 0.05, y: 0.74, rotate: -3, z: 3 },
  ],
];

/**
 * What slides out of an opened file: a sheet with the details, a photo, and a
 * small blue slip that takes you to the page.
 */
function Keepsakes({
  folder,
  refs,
  interactive,
  onFollow,
}: {
  folder: CabinetFolder;
  refs: React.RefObject<(HTMLDivElement | null)[]>;
  interactive: boolean;
  onFollow: () => void;
}) {
  const set = (i: number) => (el: HTMLDivElement | null) => {
    refs.current[i] = el;
  };
  return (
    <>
      {/* Details sheet. */}
      <div
        ref={set(0)}
        className="absolute bottom-0 left-1/2 w-[50%] max-sm:w-[64%] border-2 border-[#111111] bg-[#FDFBF7] p-[3.5%] shadow-[0_10px_24px_rgb(0_0_0/0.18)]"
        style={{ aspectRatio: "1.45" }}
      >
        <div className="absolute top-[8%] right-[5%] flex gap-[4px]">
          <span className="h-[18px] w-[15px] border border-[#111111] bg-[#F5C518]" />
          <span className="h-[18px] w-[15px] border border-[#111111] bg-[#111111]" />
        </div>
        <span className="block text-[10px] tracking-[0.25em] text-[#111111]/60">FILE / {folder.label}</span>
        <span className="mt-2 block text-xl leading-tight font-bold">{folder.title}</span>
        <span className="mt-2 block max-w-[85%] text-xs leading-snug text-[#111111]/80">{folder.blurb}</span>
      </div>
      {/* Photo. */}
      <div
        ref={set(1)}
        className="absolute bottom-0 left-1/2 w-[26%] border-2 border-[#111111] bg-white p-[1.6%] pb-[5%] shadow-[0_10px_24px_rgb(0_0_0/0.2)]"
      >
        <div
          className="aspect-square border border-[#111111] bg-cover bg-center"
          style={{
            backgroundImage: `url(/landingPage/photos/${folder.id}.jpg), linear-gradient(170deg, #9EC5E8 0%, #F2B880 55%, #3B3A4A 56%, #22212C 100%)`,
          }}
        />
        <span className="mt-1 block text-center text-[11px] font-bold">{folder.label.toLowerCase()}</span>
      </div>
      {/* Blue slip: the way through to the page. */}
      <div ref={set(2)} className="absolute bottom-0 left-1/2 w-[max(20%,7rem)]">
        <button
          type="button"
          onClick={onFollow}
          tabIndex={interactive ? 0 : -1}
          className={`${interactive ? "pointer-events-auto" : "pointer-events-none"} group block w-full border-2 border-[#111111] bg-[#8EC5FF] px-3 py-3 text-left text-sm leading-tight font-bold text-[#111111] shadow-[0_8px_18px_rgb(0_0_0/0.18)] transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]`}
        >
          <span className="flex items-center justify-between gap-1 font-marker text-sm sm:text-base">
            {folder.id === "home" ? "Log in" : folder.label}
            <MarkerDoodle kind="arrow" weight={2.5} className="size-6 shrink-0" />
          </span>
        </button>
      </div>
    </>
  );
}

/** Corner marks from the design. */
function Decorations() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
      <div className="absolute right-[13%] top-[34%] h-12 w-12 border-2 border-[#F5D33F]">
        <span className="absolute left-1/2 -top-3 h-[calc(100%+24px)] w-px bg-[#111111]" />
      </div>
      <div className="absolute bottom-[8%] right-[12%] flex gap-2">
        <span className="h-3 w-3 bg-[#111111]" />
        <span className="h-3 w-3 bg-[#111111]" />
        <span className="h-3 w-3 bg-[#F5D33F]" />
      </div>
    </div>
  );
}
